package com.khataghar.app;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "GrowLedgerBiometric")
public class GrowLedgerBiometricPlugin extends Plugin {

    private static final String KEY_ALIAS = "GrowLedgerBioStrongKey";
    private static final String KEYSTORE_PROVIDER = "AndroidKeyStore";
    private static final String PREFS_NAME = "growledger_bio_prefs";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int GCM_TAG_LENGTH_BITS = 128;
    private static final int AUTHENTICATORS = BiometricManager.Authenticators.BIOMETRIC_STRONG;

    private final Object authLock = new Object();
    private PluginCall pendingAuthCall = null;
    private BiometricPrompt activePrompt = null;
    private AtomicBoolean activeCompleted = null;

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

    @PluginMethod
    public void isAvailable(PluginCall call) {
        Context context = getContext();
        if (context == null) {
            JSObject res = new JSObject();
            res.put("available", false);
            call.resolve(res);
            return;
        }
        try {
            int result = BiometricManager.from(context).canAuthenticate(AUTHENTICATORS);
            JSObject res = new JSObject();
            res.put("available", result == BiometricManager.BIOMETRIC_SUCCESS);
            call.resolve(res);
        } catch (Exception ex) {
            JSObject res = new JSObject();
            res.put("available", false);
            call.resolve(res);
        }
    }

    @PluginMethod
    public void authenticateOnly(PluginCall call) {
        final Context context = getContext();
        final Activity activity = getActivity();
        if (context == null || !(activity instanceof FragmentActivity)) {
            call.reject("Biometric prompt requires an active FragmentActivity");
            return;
        }

        if (BiometricManager.from(context).canAuthenticate(AUTHENTICATORS) != BiometricManager.BIOMETRIC_SUCCESS) {
            call.reject("Strong biometric authentication is not available on this device");
            return;
        }

        final FragmentActivity fragmentActivity = (FragmentActivity) activity;
        final AtomicBoolean completed = new AtomicBoolean(false);

        fragmentActivity.runOnUiThread(() -> {
            PluginCall prevCall = null;
            BiometricPrompt prevPrompt = null;
            synchronized (authLock) {
                if (pendingAuthCall != null && activeCompleted != null && activeCompleted.compareAndSet(false, true)) {
                    prevCall = pendingAuthCall;
                    prevPrompt = activePrompt;
                }
                pendingAuthCall = call;
                activeCompleted = completed;
                activePrompt = null;
            }
            if (prevPrompt != null) {
                try {
                    prevPrompt.cancelAuthentication();
                } catch (Exception ignored) {}
            }
            if (prevCall != null) {
                prevCall.reject("Cancelled previous biometric prompt.");
            }

            try {
                Executor executor = ContextCompat.getMainExecutor(context);
                BiometricPrompt prompt = new BiometricPrompt(
                    fragmentActivity,
                    executor,
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                            super.onAuthenticationSucceeded(result);
                            if (!completed.compareAndSet(false, true)) return;
                            clearPendingAuth(call);
                            JSObject res = new JSObject();
                            res.put("verified", true);
                            call.resolve(res);
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                            super.onAuthenticationError(errorCode, errString);
                            if (!completed.compareAndSet(false, true)) return;
                            clearPendingAuth(call);
                            call.reject(errString.toString());
                        }

                        @Override
                        public void onAuthenticationFailed() {
                            super.onAuthenticationFailed();
                            // Android allows retries on the same prompt
                        }
                    }
                );

                synchronized (authLock) {
                    if (completed.get()) {
                        clearPendingAuth(call);
                        return;
                    }
                    activePrompt = prompt;
                }

                String customTitle = call.getString("title");
                String customSubtitle = call.getString("subtitle");
                String customNegative = call.getString("negativeButtonText");

                String promptTitle = (customTitle != null && !customTitle.trim().isEmpty())
                    ? customTitle.trim()
                    : "Verify Biometrics";
                String promptSubtitle = (customSubtitle != null && !customSubtitle.trim().isEmpty())
                    ? customSubtitle.trim()
                    : "Confirm your fingerprint or face to continue";
                String negativeLabel = (customNegative != null && !customNegative.trim().isEmpty())
                    ? customNegative.trim()
                    : "Cancel";

                BiometricPrompt.PromptInfo promptInfo = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(promptTitle)
                    .setSubtitle(promptSubtitle)
                    .setNegativeButtonText(negativeLabel)
                    .setAllowedAuthenticators(AUTHENTICATORS)
                    .build();

                prompt.authenticate(promptInfo);
            } catch (Exception ex) {
                if (completed.compareAndSet(false, true)) {
                    clearPendingAuth(call);
                    call.reject("Could not launch biometric prompt: " + ex.getMessage(), ex);
                }
            }
        });
    }

    @PluginMethod
    public void hasVaultSecret(PluginCall call) {
        String key = buildPrefKey(call.getString("vaultId"));
        Context context = getContext();
        if (key == null || context == null) {
            JSObject res = new JSObject();
            res.put("hasSecret", false);
            call.resolve(res);
            return;
        }
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        JSObject res = new JSObject();
        res.put("hasSecret", prefs.contains(key));
        call.resolve(res);
    }

    @PluginMethod
    public void removeVaultSecret(PluginCall call) {
        String key = buildPrefKey(call.getString("vaultId"));
        Context context = getContext();
        if (key == null || context == null) {
            call.reject("Invalid vault identifier");
            return;
        }
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().remove(key).apply();
        JSObject res = new JSObject();
        res.put("removed", true);
        call.resolve(res);
    }

    @PluginMethod
    public void saveVaultSecret(PluginCall call) {
        final String key = buildPrefKey(call.getString("vaultId"));
        final String secret = call.getString("secret");
        if (key == null || secret == null || secret.isEmpty()) {
            call.reject("Missing vaultId or secret");
            return;
        }

        final Context context = getContext();
        final Activity activity = getActivity();
        if (context == null || !(activity instanceof FragmentActivity)) {
            call.reject("Biometric prompt requires an active FragmentActivity");
            return;
        }

        if (BiometricManager.from(context).canAuthenticate(AUTHENTICATORS) != BiometricManager.BIOMETRIC_SUCCESS) {
            call.reject("Strong biometric authentication is not available on this device");
            return;
        }

        final FragmentActivity fragmentActivity = (FragmentActivity) activity;
        final AtomicBoolean completed = new AtomicBoolean(false);

        fragmentActivity.runOnUiThread(() -> {
            PluginCall prevCall = null;
            BiometricPrompt prevPrompt = null;
            synchronized (authLock) {
                if (pendingAuthCall != null && activeCompleted != null && activeCompleted.compareAndSet(false, true)) {
                    prevCall = pendingAuthCall;
                    prevPrompt = activePrompt;
                }
                pendingAuthCall = call;
                activeCompleted = completed;
                activePrompt = null;
            }
            if (prevPrompt != null) {
                try {
                    prevPrompt.cancelAuthentication();
                } catch (Exception ignored) {}
            }
            if (prevCall != null) {
                prevCall.reject("Cancelled previous biometric prompt.");
            }

            try {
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

                Executor executor = ContextCompat.getMainExecutor(context);
                BiometricPrompt prompt = new BiometricPrompt(
                    fragmentActivity,
                    executor,
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                            super.onAuthenticationSucceeded(result);
                            if (!completed.compareAndSet(false, true)) return;
                            clearPendingAuth(call);
                            try {
                                BiometricPrompt.CryptoObject cryptoObj = result.getCryptoObject();
                                Cipher authedCipher = cryptoObj != null ? cryptoObj.getCipher() : null;
                                if (authedCipher == null) {
                                    call.reject("Hardware cipher unavailable after biometric auth.");
                                    return;
                                }
                                byte[] iv = authedCipher.getIV();
                                byte[] ciphertext = authedCipher.doFinal(secret.getBytes(StandardCharsets.UTF_8));
                                String payload =
                                    Base64.encodeToString(iv, Base64.NO_WRAP) +
                                    ":" +
                                    Base64.encodeToString(ciphertext, Base64.NO_WRAP);

                                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                                prefs.edit().putString(key, payload).apply();

                                JSObject res = new JSObject();
                                res.put("saved", true);
                                call.resolve(res);
                            } catch (Exception ex) {
                                call.reject("Failed to encrypt biometric secret: " + ex.getMessage(), ex);
                            }
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                            super.onAuthenticationError(errorCode, errString);
                            if (!completed.compareAndSet(false, true)) return;
                            clearPendingAuth(call);
                            call.reject(errString.toString());
                        }
                    }
                );

                synchronized (authLock) {
                    if (completed.get()) {
                        clearPendingAuth(call);
                        return;
                    }
                    activePrompt = prompt;
                }

                BiometricPrompt.PromptInfo promptInfo = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Enable Biometric Unlock")
                    .setSubtitle("Verify your fingerprint or face")
                    .setNegativeButtonText("Cancel")
                    .setAllowedAuthenticators(AUTHENTICATORS)
                    .build();

                prompt.authenticate(promptInfo, new BiometricPrompt.CryptoObject(cipher));
            } catch (Exception ex) {
                if (completed.compareAndSet(false, true)) {
                    clearPendingAuth(call);
                    call.reject("Could not launch biometric prompt: " + ex.getMessage(), ex);
                }
            }
        });
    }

    @PluginMethod
    public void getVaultSecret(PluginCall call) {
        final String key = buildPrefKey(call.getString("vaultId"));
        final Context context = getContext();
        final Activity activity = getActivity();
        if (key == null || context == null || !(activity instanceof FragmentActivity)) {
            call.reject("Biometric prompt requires an active FragmentActivity");
            return;
        }

        final SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        final String stored = prefs.getString(key, null);
        if (stored == null || !stored.contains(":")) {
            call.reject("No biometric credential stored for this vault");
            return;
        }

        final String[] parts = stored.split(":", 2);
        if (parts.length != 2) {
            call.reject("Stored biometric credential is malformed");
            return;
        }

        final FragmentActivity fragmentActivity = (FragmentActivity) activity;
        final AtomicBoolean completed = new AtomicBoolean(false);

        fragmentActivity.runOnUiThread(() -> {
            PluginCall prevCall = null;
            BiometricPrompt prevPrompt = null;
            synchronized (authLock) {
                if (pendingAuthCall != null && activeCompleted != null && activeCompleted.compareAndSet(false, true)) {
                    prevCall = pendingAuthCall;
                    prevPrompt = activePrompt;
                }
                pendingAuthCall = call;
                activeCompleted = completed;
                activePrompt = null;
            }
            if (prevPrompt != null) {
                try {
                    prevPrompt.cancelAuthentication();
                } catch (Exception ignored) {}
            }
            if (prevCall != null) {
                prevCall.reject("Cancelled previous biometric prompt.");
            }

            try {
                byte[] iv = Base64.decode(parts[0], Base64.NO_WRAP);
                final byte[] ciphertext = Base64.decode(parts[1], Base64.NO_WRAP);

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

                Executor executor = ContextCompat.getMainExecutor(context);
                BiometricPrompt prompt = new BiometricPrompt(
                    fragmentActivity,
                    executor,
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                            super.onAuthenticationSucceeded(result);
                            if (!completed.compareAndSet(false, true)) return;
                            clearPendingAuth(call);
                            try {
                                BiometricPrompt.CryptoObject cryptoObj = result.getCryptoObject();
                                Cipher authedCipher = cryptoObj != null ? cryptoObj.getCipher() : null;
                                if (authedCipher == null) {
                                    call.reject("Hardware cipher unavailable after biometric auth.");
                                    return;
                                }
                                byte[] plainBytes = authedCipher.doFinal(ciphertext);

                                JSObject res = new JSObject();
                                res.put("secret", new String(plainBytes, StandardCharsets.UTF_8));
                                call.resolve(res);
                            } catch (Exception ex) {
                                prefs.edit().remove(key).apply();
                                call.reject("Biometric decryption failed. Please unlock with your master password and re-enable biometrics in Settings.", ex);
                            }
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                            super.onAuthenticationError(errorCode, errString);
                            if (!completed.compareAndSet(false, true)) return;
                            clearPendingAuth(call);
                            call.reject(errString.toString());
                        }
                    }
                );

                synchronized (authLock) {
                    if (completed.get()) {
                        clearPendingAuth(call);
                        return;
                    }
                    activePrompt = prompt;
                }

                BiometricPrompt.PromptInfo promptInfo = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Unlock GrowLedger Vault")
                    .setSubtitle("Authenticate with fingerprint or face")
                    .setNegativeButtonText("Use Master Password")
                    .setAllowedAuthenticators(AUTHENTICATORS)
                    .build();

                prompt.authenticate(promptInfo, new BiometricPrompt.CryptoObject(cipher));
            } catch (Exception ex) {
                if (completed.compareAndSet(false, true)) {
                    clearPendingAuth(call);
                    call.reject("Could not launch biometric prompt: " + ex.getMessage(), ex);
                }
            }
        });
    }

    private static String buildPrefKey(String rawVaultId) {
        if (rawVaultId == null) return null;
        String clean = rawVaultId.trim().replaceAll("[^a-zA-Z0-9._-]", "_");
        if (clean.isEmpty()) return null;
        return "vault_" + clean;
    }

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
}
