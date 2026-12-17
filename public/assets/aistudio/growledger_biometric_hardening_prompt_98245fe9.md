# GrowLedger Biometric Hardening Prompt (Points 1 & 2 — 97 → 100/100)

> **Baseline Commit:** `578d843`
> **Goal:** Upgrade Android Biometric Unlock to **hardware-bound `CryptoObject` (`BIOMETRIC_STRONG`)**, add **OEM `handleOnPause()` spinner-hang protection**, and add **smart 1-time auto-popup** on `LockScreen.tsx` when opening or returning to the app.

---

## GLOBAL RULES (DO NOT SKIP)

1. Edit **ONLY** the 3 files listed below (`GrowLedgerBiometricPlugin.java`, `LockScreen.tsx`, `SettingsView.tsx`). Do NOT touch encryption (`src/services/crypto.ts`), `backdrop-blur-*`, or Electron.
2. Do **NOT** run `./gradlew` locally (Android compiles in GitHub Actions). Run `npx tsc -b --noEmit`, `npm run lint`, `npm test -- --run`, `npm run test:node`, and `npm run build` to verify.
3. **Critical Android `BiometricPrompt` Rule:** When using `CryptoObject`, you MUST use `BIOMETRIC_STRONG` only (NEVER `DEVICE_CREDENTIAL`) AND you MUST call `.setNegativeButtonText("Use Master Password")` on `PromptInfo.Builder()`, otherwise Android throws `IllegalArgumentException` at runtime.

---

## TASK 1: Upgrade `android/app/src/main/java/com/khataghar/app/GrowLedgerBiometricPlugin.java`

Apply all 4 upgrades inside `GrowLedgerBiometricPlugin.java`:

### 1A. Switch to Hardware-Bound `BIOMETRIC_STRONG` Keystore Key
- Change constants at Lines `31–37`:
  ```java
  private static final String KEY_ALIAS = "GrowLedgerBioStrongKey";
  private static final String KEYSTORE_PROVIDER = "AndroidKeyStore";
  private static final String PREFS_NAME = "growledger_bio_prefs";
  private static final String TRANSFORMATION = "AES/GCM/NoPadding";
  private static final int GCM_TAG_LENGTH_BITS = 128;
  private static final int AUTHENTICATORS = BiometricManager.Authenticators.BIOMETRIC_STRONG;
  ```
  *(Using a fresh alias `"GrowLedgerBioStrongKey"` avoids colliding with any previously created non-auth-required `"GrowLedgerBioKey"`.)*
- Add imports:
  ```java
  import android.os.Build;
  import android.security.keystore.KeyPermanentlyInvalidatedException;
  ```
- Update `getOrCreateSecretKey()` (Lines `256–276`) so the Android Keystore key requires biometric authentication on every crypto operation and invalidates if new biometrics are enrolled:
  ```java
  private static SecretKey getOrCreateSecretKey() throws Exception {
      KeyStore keyStore = KeyStore.getInstance(KEYSTORE_PROVIDER);
      keyStore.load(null);
      if (keyStore.containsAlias(KEY_ALIAS)) {
          KeyStore.Entry entry = keyStore.getEntry(KEY_ALIAS, null);
          if (entry instanceof KeyStore.SecretKeyEntry) {
              return ((KeyStore.SecretKeyEntry) entry).getSecretKey();
          }
      }
      KeyGenerator keyGenerator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE_PROVIDER);
      KeyGenParameterSpec.Builder builder = new KeyGenParameterSpec.Builder(
          KEY_ALIAS,
          KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
      )
          .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
          .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
          .setKeySize(256)
          .setUserAuthenticationRequired(true);
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
          builder.setInvalidatedByBiometricEnrollment(true);
      }
      keyGenerator.init(builder.build());
      return keyGenerator.generateKey();
  }

  private static void deleteSecretKeyIfExists() {
      try {
          KeyStore keyStore = KeyStore.getInstance(KEYSTORE_PROVIDER);
          keyStore.load(null);
          if (keyStore.containsAlias(KEY_ALIAS)) {
              keyStore.deleteEntry(KEY_ALIAS);
          }
      } catch (Exception ignored) {
          // Best-effort cleanup
      }
  }
  ```

### 1B. Add OEM Spinner-Hang Protection (`pendingCall` + `handleOnPause`)
- Add class fields:
  ```java
  private final Object authLock = new Object();
  private PluginCall pendingAuthCall = null;
  private BiometricPrompt activePrompt = null;
  private AtomicBoolean activeCompleted = null;
  ```
- Add helper `clearPendingAuth(PluginCall call)` and override `handleOnPause()`:
  ```java
  private void clearPendingAuth(PluginCall call) {
      synchronized (authLock) {
          if (pendingAuthCall == call) {
              pendingAuthCall = null;
              activePrompt = null;
              activeCompleted = null;
          }
      }
  }

  @Override
  protected void handleOnPause() {
      super.handleOnPause();
      PluginCall callToReject = null;
      BiometricPrompt promptToCancel = null;
      synchronized (authLock) {
          if (pendingAuthCall != null && activeCompleted != null && activeCompleted.compareAndSet(false, true)) {
              callToReject = pendingAuthCall;
              promptToCancel = activePrompt;
              pendingAuthCall = null;
              activePrompt = null;
              activeCompleted = null;
          }
      }
      if (promptToCancel != null) {
          try {
              promptToCancel.cancelAuthentication();
          } catch (Exception ignored) {}
      }
      if (callToReject != null) {
          callToReject.reject("Biometric prompt cancelled while switching apps.");
      }
  }
  ```
- Before launching a new prompt in `saveVaultSecret` or `getVaultSecret`, if an older `pendingAuthCall` is still active, reject and clear it first so double-taps can never orphan a Promise. Always call `clearPendingAuth(call)` inside `onAuthenticationSucceeded`, `onAuthenticationError`, and `catch`.

### 1C. Bind `CryptoObject` in `saveVaultSecret`
- Inside `fragmentActivity.runOnUiThread(...)`:
  1. Initialize the `Cipher` **before** calling `prompt.authenticate(...)`:
     ```java
     SecretKey secretKey;
     Cipher cipher;
     try {
         secretKey = getOrCreateSecretKey();
         cipher = Cipher.getInstance(TRANSFORMATION);
         cipher.init(Cipher.ENCRYPT_MODE, secretKey);
     } catch (KeyPermanentlyInvalidatedException invEx) {
         // Recreate key once if biometrics were re-enrolled
         deleteSecretKeyIfExists();
         secretKey = getOrCreateSecretKey();
         cipher = Cipher.getInstance(TRANSFORMATION);
         cipher.init(Cipher.ENCRYPT_MODE, secretKey);
     }
     ```
  2. Build `PromptInfo` with `.setAllowedAuthenticators(AUTHENTICATORS)` AND `.setNegativeButtonText("Cancel")`.
  3. Call `prompt.authenticate(promptInfo, new BiometricPrompt.CryptoObject(cipher));`.
  4. In `onAuthenticationSucceeded(result)`, retrieve the authenticated cipher:
     ```java
     BiometricPrompt.CryptoObject cryptoObj = result.getCryptoObject();
     Cipher authedCipher = cryptoObj != null ? cryptoObj.getCipher() : null;
     if (authedCipher == null) {
         call.reject("Hardware cipher unavailable after biometric auth.");
         return;
     }
     byte[] iv = authedCipher.getIV();
     byte[] ciphertext = authedCipher.doFinal(secret.getBytes(StandardCharsets.UTF_8));
     ```
     Save `iv:ciphertext` to `SharedPreferences` and resolve `{ saved: true }`.

### 1D. Bind `CryptoObject` + Handle Key Invalidation in `getVaultSecret`
- Inside `fragmentActivity.runOnUiThread(...)`:
  1. Decode `iv` and `ciphertext` from `parts[0]` and `parts[1]`.
  2. Initialize `Cipher` in `DECRYPT_MODE` **before** calling `prompt.authenticate(...)`:
     ```java
     Cipher cipher;
     try {
         SecretKey secretKey = getOrCreateSecretKey();
         cipher = Cipher.getInstance(TRANSFORMATION);
         cipher.init(Cipher.DECRYPT_MODE, secretKey, new GCMParameterSpec(GCM_TAG_LENGTH_BITS, iv));
     } catch (KeyPermanentlyInvalidatedException invEx) {
         deleteSecretKeyIfExists();
         prefs.edit().remove(key).apply();
         if (completed.compareAndSet(false, true)) {
             clearPendingAuth(call);
             call.reject("Biometrics changed on this device. Please unlock with your master password and re-enable Biometric Unlock in Settings.");
         }
         return;
     }
     ```
  3. Build `PromptInfo` with `.setAllowedAuthenticators(AUTHENTICATORS)` AND `.setNegativeButtonText("Use Master Password")`.
  4. Call `prompt.authenticate(promptInfo, new BiometricPrompt.CryptoObject(cipher));`.
  5. In `onAuthenticationSucceeded(result)`, use `result.getCryptoObject().getCipher().doFinal(ciphertext)` and resolve `{ secret }`.

---

## TASK 2: Smart 1-Time Auto-Popup & Double-Tap Guard in `src/components/security/LockScreen.tsx`

1. **Double-tap guard (`handleBiometricUnlock`, Line `59`):**
   - Wrap `handleBiometricUnlock` in `React.useCallback` and guard the top with:
     ```ts
     if (!selectedVault || isSelectedPasswordless || isBioUnlocking || isUnlocking) return;
     ```
   - When the user taps `"Use Master Password"` or cancels (error string contains `cancel` or `Use Master Password` or `paused` case-insensitively), do **NOT** show a scary red error banner — simply leave the password input focused and ready.
2. **Smart 1-Time Auto-Popup on Launch / App-Switch Return:**
   - Add `const autoPromptedVaultRef = React.useRef<string | null>(null);`.
   - Add a `useEffect` that watches `[hasBioSecret, selectedVault?.id, isSelectedPasswordless]`:
     - If `!hasBioSecret || !selectedVault?.id || isSelectedPasswordless`, reset `autoPromptedVaultRef.current = null` and return.
     - If `autoPromptedVaultRef.current === selectedVault.id`, return (prevents any popup loop if user cancelled!).
     - Define `triggerOnce`:
       ```ts
       const triggerOnce = () => {
         if (document.visibilityState !== 'visible') return;
         if (autoPromptedVaultRef.current === selectedVault.id) return;
         autoPromptedVaultRef.current = selectedVault.id;
         void handleBiometricUnlock();
       };
       ```
     - If `document.visibilityState === 'visible'`, call `triggerOnce()` via a short `180ms` `setTimeout` (gives Android Activity transition time to settle).
     - Otherwise, listen to `document.addEventListener('visibilitychange', triggerOnce)` and clean up both the timeout and event listener on unmount.

---

## TASK 3: Clarify Hardware-Bound Biometric Copy in `src/views/SettingsView.tsx`

In the Android Biometric Unlock card inside `SettingsView.tsx`:
- Update the helper description so the user clearly knows:
  *"Uses Android Hardware Keystore (`BIOMETRIC_STRONG`). Requires Fingerprint or Face — automatically resets if new biometrics are enrolled on this device."*

---

## VERIFICATION GATE

Run all 5 commands and confirm **0 errors & 0 warnings**:
```bash
npx tsc -b --noEmit
npm run lint
npm test -- --run
npm run test:node
npm run build
```
