# GrowLedger v2.3.2 — Complete Android UI, Dark Mode, Keyboard Modal, Release Notes, Biometric & Hidden Bugs Master Fix Prompt

**Target Commit Base:** `e38fb0f` (`v2.3.1`) → **Release Target:** `v2.3.2` (`versionCode 13`)  
**Scope:** Fixes all **5 real-device Android bugs** reported during testing PLUS **3 critical hidden bugs** discovered via full codebase audit (`brand-*` invisible buttons/FAB on Android File Manager, nested `max-h-[80dvh]` keyboard clipping across 6 other modals, and orphaned biometric keys on vault deletion).

> **Strict Guardrails (DO NOT VIOLATE):**
> - Preserve `PBKDF2 (600,000 iterations) + AES-256-GCM`, `KhataGharDB`, and hardware-bound Android `BIOMETRIC_STRONG` `CryptoObject` (`GrowLedgerBioStrongKey`) completely unchanged.
> - Do NOT remove or weaken any `backdrop-blur-*` glass styling.
> - Do NOT migrate to Rust/Tauri v2.
> - Do NOT run local Gradle or `electron-builder` builds (only run `npm test` and `npm run build` for verification).

---

## FIX 1: Dark Theme Unreadable Inputs ("Rename Vault" Box) + Invisible `navy-*` & `brand-*` Controls Across the Entire App

### What Was Broken (Root Cause)
1. **`src/components/common/Input.tsx` (lines 45–51):** Uses `bg-white dark:bg-navy-800` and `text-slate-900 dark:text-slate-100`.
2. **`tailwind.config.js` (lines 10–89):** Neither `navy` nor `brand` color scales are defined anywhere in `tailwind.config.js`!
3. Because `dark:bg-navy-800` generates **zero CSS**, `<Input />` stays **pure white (`#ffffff`)** in Dark Mode while its text turns **near-white (`#f1f5f9`)** — making **Rename Vault** (`SettingsView.tsx:591`), **Verify Master Password** (`SettingsView.tsx:1606`), and every `<Input />` unreadable in Dark Mode.
4. Similarly, undefined `bg-brand-500` / `text-brand-600` classes make the **Android File Manager Floating Action Button (`AndroidFileManagerView.tsx:671`)**, **Upload button (`AndroidFileManagerView.tsx:321`)**, **Save Folder button (`DocumentFolderModal.tsx:270`)**, **DriveDesktopWidget button (`DriveDesktopWidget.tsx:255`)**, and **active Tabs (`Tabs.tsx:30, 41`)** render transparent/invisible!

### Exact Changes (Where & How)
1. **File: `src/components/common/Input.tsx` (lines 22–83)**
   - Replace all hardcoded `slate-*`, `white`, `navy-*`, `amber-*`, and `rose-*` classes with Calm Money semantic tokens so every input adapts cleanly to Light, Dark, Pine, Neel, Gulal, and High-Contrast modes:
     - Label (line 25): `block text-xs font-semibold text-ink`
     - Left/right icons (lines 33, 70): `text-muted`
     - `<input>` classes (lines 41–65):
       ```tsx
       'block w-full rounded-xl text-sm font-medium',
       'bg-card2 text-ink placeholder:text-muted/75',
       'border border-line',
       'focus:border-pine focus:ring-2 focus:ring-pine/25 focus:outline-none',
       'shadow-xs py-2.5',
       leftIcon ? 'pl-10' : 'pl-3.5',
       rightIcon ? 'pr-10' : 'pr-3.5',
       'transition-[border-color,box-shadow] duration-120',
       error && 'border-flare focus:border-flare focus:ring-flare/25',
       tabularNums && 'font-mono tracking-tight',
       className
       ```
     - Error text (line 77): `text-xs text-flare-text font-medium`
     - Helper text (line 82): `text-xs text-muted`

2. **File: `tailwind.config.js` (inside `theme.extend.colors`, right after `skyx: { ... }` at line 89)**
   - Add semantic `navy` and `brand` aliases so **every** legacy `dark:bg-navy-*`, `dark:border-navy-*`, `bg-brand-*`, `text-brand-*`, and `border-brand-*` class in `AndroidFileManagerView.tsx`, `DocumentFolderModal.tsx`, `DriveDesktopWidget.tsx`, `Tabs.tsx`, `PeopleEntryModal.tsx`, `SettleModal.tsx`, `EditSettlementModal.tsx`, `RelocateHoldingModal.tsx`, `PrivacyAuthModal.tsx`, `LockScreen.tsx`, `AccountsView.tsx`, `NotesView.tsx`, and `ConfirmModal.tsx` works cleanly in both Light & Dark themes:
     ```js
     // Legacy dark surface aliases mapped to Calm Money semantic tokens
     navy: {
       700: 'var(--line)',
       750: 'var(--card-2)',
       800: 'var(--card-2)',
       900: 'var(--bg)',
     },

     // Legacy brand accent aliases mapped to active primary accent tokens
     brand: {
       DEFAULT: 'var(--pine)',
       50: '#eef7f1',
       100: 'var(--pine-soft)',
       200: '#b3dcc6',
       300: '#86c5a5',
       400: 'var(--pine-text)',
       500: 'var(--pine)',
       600: 'var(--pine)',
       700: 'var(--pine-strong)',
       950: 'var(--pine-soft)',
     },
     ```

---

## FIX 2: Excessive Blank Space at the Top of the Welcome Page (Double Safe-Area Padding on Android)

### What Was Broken (Root Cause)
1. **`android/app/src/main/java/com/khataghar/app/MainActivity.java` (lines 21–29):** Sets `v.setPadding(systemBars.left, systemBars.top, systemBars.right, bottomPadding)` on `android.R.id.content`, **but returns `windowInsets` unconsumed (`return windowInsets;`)**.
2. Because `windowInsets` is not consumed, Android passes the exact same `systemBars.top` inset down into the WebView as CSS `env(safe-area-inset-top)`.
3. **`src/components/welcome/WelcomeLandingView.tsx` (line 632)** then adds `style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}` on `<header>` — applying the status bar / notch height **TWICE (~80–96px blank bar)**! (Same double padding affects `Header.tsx:94` and `AppLayout.tsx:626` on Android.)
4. Additionally, `<main>` in `WelcomeLandingView.tsx` (line 824) adds `py-5` (`20px`) on mobile before the hero pill.

### Exact Changes (Where & How)
1. **File: `android/app/src/main/java/com/khataghar/app/MainActivity.java` (line 28)**
   - Change `return windowInsets;` to:
     ```java
     return WindowInsetsCompat.CONSUMED;
     ```
   - This makes the native Android root view handle status bar, display cutout, navigation bar, and IME padding **once**, so WebView `env(safe-area-inset-*)` resolves cleanly to `0px` on Android while continuing to work natively on iOS Safari / Web PWAs.

2. **File: `src/components/welcome/WelcomeLandingView.tsx` (lines 824 & 827)**
   - Line 824 (`<main>`): change `py-5 sm:py-12` → `pt-3 pb-6 sm:py-10`
   - Line 827 (hero `<section>`): change `pt-1 sm:pt-2` → `pt-0 sm:pt-2`

---

## FIX 3: Android Keyboard Opening Inside `OnboardingModal` (and All Modals) — Blank Middle Screen & Disappearing Popup

### What Was Broken (Root Cause)
1. **`android/app/src/main/AndroidManifest.xml` (lines 12–18):** `.MainActivity` is missing `android:windowSoftInputMode="adjustResize"`.
2. **`src/components/common/Modal.tsx` (lines 143, 152, 167, 177, 227):**
   - Has **nested scrolling** (`overflow-y-auto` on outer `fixed inset-0` AND `overflow-y-auto flex-1 min-h-0` on inner body).
   - Uses **`max-h-[92dvh]`** + **`transform`** + **`animate-in slide-in-from-bottom-4`** + **`overflow-hidden`**.
   - On Android System WebView, when the soft keyboard shrinks the window via `rootView.setPadding(..., ime.bottom)`, `92dvh` + `transform` + nested `overflow-y-auto` triggers a Chromium Android WebView compositor clipping/blank-repaint bug: the form body blanks out / disappears off-screen, leaving only the top header (`Create Enclave Vault` + `"Create an independent, separately encrypted vault..."`).
3. **Nested `max-h-[78dvh]` / `max-h-[80dvh]` / `max-h-[75dvh]` in 6 Other Modals:**
   - `QuickAddModal.tsx:845`, `AssetModal.tsx:358`, `GoalModal.tsx:176`, `LiabilityModal.tsx:243`, `PeopleEntryModal.tsx:243`, and `AccentColorModal.tsx:93` put a second `dvh` height cap inside `Modal.tsx`'s scrollable body, causing the same keyboard clipping in those modals.

### Exact Changes (Where & How)
1. **File: `android/app/src/main/AndroidManifest.xml` (lines 12–18)**
   - Add `android:windowSoftInputMode="adjustResize"` to the `<activity android:name=".MainActivity" ...>` element.

2. **File: `src/components/common/Modal.tsx` (lines 138–232)**
   - Replace the double-scroll + `dvh` + idle-`transform` layout with a single-scroll, percentage-height container that tracks Android IME resize accurately:
     - **Outer container (`role="dialog"`):**
       ```tsx
       className="fixed inset-0 z-[100] flex flex-col justify-end sm:justify-center sm:items-center p-0 sm:p-4 overflow-hidden modal-contain"
       ```
       *(Remove `overflow-y-auto` from the outer wrapper and remove the intermediate `<div className="flex min-h-full items-end ...">` wrapper completely.)*
     - **Backdrop:** stays `fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity`.
     - **Dialog panel (`ref={modalContainerRef}`):**
       - Only attach `style={{ transform: ... }}` when `swipeToClose && dragY !== 0` (so at rest there is **no CSS `transform` layer** on Android WebView).
       - Replace `className` with:
         ```tsx
         className={cn(
           'relative z-10 w-full flex flex-col text-left overflow-hidden',
           'max-h-[96%] sm:max-h-[90%]',
           'rounded-t-3xl sm:rounded-2xl',
           'bg-card border border-line shadow-card',
           'p-4 sm:p-6',
           maxWidthClasses[maxWidth]
         )}
         ```
         *(Notice: `max-h-[96%]` is a percentage of the resized `fixed inset-0` parent — NEVER `dvh` — and no `transform` or `slide-in-from-bottom-4` lockup on Android WebView.)*
     - **Modal Header (line 189):**
       - Tighten mobile padding so when the keyboard shrinks the screen to ~350px, inputs remain clearly visible below the header:
       - `shrink-0 pb-3 mb-3 sm:pb-4 sm:mb-4 border-b border-line`
       - Description `<p>` (line 210): `text-xs sm:text-sm text-muted mt-1 leading-snug`
     - **Modal Body (line 227):**
       - Add automatic focus scroll-into-view so tapping any input smoothly scrolls it above the Android keyboard:
         ```tsx
         <div
           className="overflow-y-auto overscroll-contain min-h-0 flex-1 -mx-1 px-1 pb-2"
           onFocus={(e) => {
             const target = e.target as HTMLElement;
             if (
               target &&
               (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') &&
               typeof target.scrollIntoView === 'function'
             ) {
               window.setTimeout(() => {
                 target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
               }, 180);
             }
           }}
         >
           {children}
         </div>
         ```

3. **Remove Redundant Nested `dvh` Caps Inside Modal Children:**
   - `src/components/transactions/QuickAddModal.tsx` (line 845): remove `max-h-[78dvh]` from `<form>`
   - `src/components/assets/AssetModal.tsx` (line 358): remove `max-h-[80dvh]` from `<form>`
   - `src/components/budgets/GoalModal.tsx` (line 176): remove `max-h-[80dvh]` from `<form>`
   - `src/components/liabilities/LiabilityModal.tsx` (line 243): remove `max-h-[80dvh]` from `<form>`
   - `src/components/people/PeopleEntryModal.tsx` (line 243): remove `max-h-[80dvh]` from `<form>`
   - `src/components/settings/AccentColorModal.tsx` (line 93): remove `max-h-[75dvh] overflow-y-auto` from inner wrapper (let `Modal.tsx` handle scrolling cleanly)
   - `src/components/welcome/WelcomeLandingView.tsx` (line 2076 — inline Restore Vault modal): ensure the inner card has `max-h-[94%] overflow-y-auto` so the Android keyboard never clips the Restore button.

---

## FIX 4: Release Notes / Update Popup — Always Show Latest Changes & Polish Visual Design

### What Was Broken (Root Cause)
1. **`.github/workflows/release.yml` (lines 52–57):** Old `v2.2.0` highlights (`12-Digit Desk Calculator`, `Zero-Reload Navigation`, `Visual Reports`) were placed at the **very top** of the GitHub Release body **above** `### 🆕 What's New in v2.3.0`.
2. **`src/services/updater.ts` (lines 174–190):** `parseChangelog(body)` simply grabs the **first 5 `- ` bullets** from the top of the GitHub Release body — so it grabbed the old `v2.2.0` bullets and stopped before reaching the new release notes!
3. **`src/components/common/UpdateModal.tsx` (lines 155–180):**
   - Renders raw Markdown strings (`**🔐 Hardware Android Biometrics:** ...`) with literal `**` asterisks and `` ` `` backticks.
   - Always shows the giant amber `Reinstall Required For Older Android Keys` banner (intended only for `v2.0.0` and older) even when the user is already on `v2.1.0+` / `v2.3.x`.

### Exact Changes (Where & How)
1. **File: `.github/workflows/release.yml` (lines 49–68)**
   - Move `### 🆕 What's New in ${{ github.ref_name }}` to the **very top** of the release `body` (immediately under `# 🏛️ GrowLedger ${{ github.ref_name }} — Count it. Grow it.`), with 5 crisp `v2.3.2` bullets:
     - **🌙 Dark Theme Input & Contrast Fix:** Fixed unreadable white-on-white Rename Vault and form inputs in Dark Mode, plus restored Android File Manager buttons and tabs across all themes.
     - **⌨️ Smooth Android Keyboard & Modal Scrolling:** Fixed the blank screen and clipped modal bug when opening the soft keyboard during vault creation and entry forms.
     - **📐 Clean Android Top Spacing:** Eliminated double status-bar padding on the Welcome page and app headers on Android edge-to-edge displays.
     - **🔐 Biometric Setup During Vault Creation:** Enable Fingerprint / Face Unlock right while creating a new vault, plus manage it anytime in Settings → Security.
     - **✨ Refreshed Release Notes & Updater:** Update popup now always shows the latest release highlights cleanly formatted without raw Markdown or outdated notices.
   - Place a `---` horizontal divider immediately after the `v2.3.2` bullets, then keep `### 📦 Earlier in v2.3.0`, `v2.2.1`, `v2.2.0`, and `v2.1.0` below it (removing the old duplicate v2.2.0 bullets from the top).
   - Keep `<!-- [REINSTALL_REQUIRED] -->` only as an HTML comment for `v2.0.0` legacy clients.

2. **File: `src/services/updater.ts` (lines 174–190 — `parseChangelog`)**
   - Upgrade `parseChangelog(body?: string): string[]`:
     - Split `body` into lines.
     - If any line matches `/^#{2,4}\s+.*what'?s new/i`, start scanning bullets **from the line after that heading**.
     - **Stop scanning** immediately upon hitting a `---` divider or a heading containing `Earlier in` or `Highlights From` so old release notes can never leak into the modal.
     - Collect up to `6` bullets (`- `, `* `, or `• `).

3. **File: `src/components/common/UpdateModal.tsx`**
   - Import `isNewerVersion` from `../../services/updater`.
   - **Conditional Reinstall Banner (line 155):** Only show the old Android v2.0.0 reinstall warning when `data.requiresReinstall && dist === 'android' && isNewerVersion('2.1.0', APP_VERSION)`. (Users already on `v2.1.0+` will see a clean, uncluttered modal.)
   - **Clean Rich Bullet Renderer (lines 173–180):** Add a pure-React helper `renderChangelogBullet(raw: string)` (NO `dangerouslySetInnerHTML`) that strips raw backticks `` ` `` and parses leading `**Title:** Description` (or `Title: Description`) into:
     ```tsx
     <div className="leading-relaxed">
       <span className="font-bold text-ink">{title}</span>
       {description && <span className="text-muted"> — {description}</span>}
     </div>
     ```
     with zero literal `**` or `` ` `` characters visible.
   - Polish the Changelog card (`bg-card2/70 border border-line rounded-2xl p-4 space-y-2.5`) with clean circular emerald dot indicators (`w-1.5 h-1.5 rounded-full bg-pine mt-1.5 shrink-0`).

4. **File: `public/version.json`**
   - Update `version` → `"2.3.2"`, `tagName` → `"v2.3.2"`, `releaseDate` → `"2026-12-17"`, and sync the 5 `changelog` items to match the exact `v2.3.2` highlights above.

---

## FIX 5: Biometric Unlock Option BOTH During Vault Creation (`OnboardingModal`) AND in Settings (`SettingsView`) + Delete Cleanup

### What Was Broken (Root Cause)
1. **`src/components/security/OnboardingModal.tsx` (lines 1–233):** Has no Biometric Unlock opt-in option when creating a new vault (initial setup or enclave vault).
2. **`src/views/SettingsView.tsx` (line 1513):** Biometric card is hidden completely (`!activeVault.passwordless`) when the vault is passwordless, giving Android users no clue where Biometric Unlock is located.
3. **`src/views/SettingsView.tsx` (vault deletion handler):** Deleting a vault does not call `removeVaultBiometricSecret(vaultId)`, leaving orphaned biometric keys in Android `SharedPreferences`.

### Exact Changes (Where & How)
1. **File: `src/components/security/OnboardingModal.tsx`**
   - Import `useEffect` from `react`, `Fingerprint` from `lucide-react`, `isBiometricAvailable` & `saveVaultBiometricSecret` from `../../utils/nativeBiometric`, and `useToast` from `../../context/ToastContext` (or the app's existing toast hook).
   - Add state:
     ```tsx
     const [bioAvailable, setBioAvailable] = useState(false);
     const [enableBiometric, setEnableBiometric] = useState(false);
     ```
   - Add `useEffect` when `isOpen` changes:
     ```tsx
     useEffect(() => {
       if (!isOpen) return;
       let active = true;
       void isBiometricAvailable().then((avail) => {
         if (active) setBioAvailable(avail);
       });
       return () => { active = false; };
     }, [isOpen]);
     ```
   - When `skipPassword` is checked on, reset `setEnableBiometric(false)`.
   - Inside `{!skipPassword && ( ... )}` right below `Confirm Master Password` (after line 160), render a touch-friendly opt-in card when `bioAvailable` is `true`:
     ```tsx
     {bioAvailable && (
       <label
         htmlFor="onboarding-enable-biometric"
         className="min-h-[48px] flex items-start gap-3 p-3 rounded-xl border border-pine/30 bg-pine-soft/50 cursor-pointer"
       >
         <input
           id="onboarding-enable-biometric"
           type="checkbox"
           checked={enableBiometric}
           onChange={(e) => setEnableBiometric(e.target.checked)}
           className="w-5 h-5 mt-0.5 shrink-0 accent-pine-600 cursor-pointer"
         />
         <div className="space-y-0.5 min-w-0">
           <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
             <Fingerprint className="w-4 h-4 text-pine-600 shrink-0" />
             <span>Enable Fingerprint / Face Unlock</span>
           </span>
           <span className="block text-xs text-muted leading-snug">
             Unlock this vault quickly with Android Hardware Biometrics (BIOMETRIC_STRONG). You can toggle this anytime in Settings → Security.
           </span>
         </div>
       </label>
     )}
     ```
   - In `handleSubmit` (lines 60–72), immediately after `const { vault, key } = await createVault(...)` succeeds:
     ```tsx
     if (bioAvailable && !skipPassword && enableBiometric) {
       try {
         const bioRes = await saveVaultBiometricSecret(vault.id, password);
         if (!bioRes.saved) {
           toast({
             message: 'Vault created! Biometric setup was skipped — you can enable it anytime in Settings → Security.',
           });
         }
       } catch {
         toast({
           message: 'Vault created! You can enable Biometric Unlock anytime in Settings → Security.',
         });
       }
     }
     ```
     *(Never block or abort vault creation if the user cancels the biometric prompt.)*

2. **File: `src/views/SettingsView.tsx`**
   - **Settings → Security Biometric Card (around line 1513):**
     - Keep the full Enable / Disable Biometric Unlock card for password-protected non-demo vaults when `bioAvailable` is true.
     - Directly below it, when `bioAvailable && activeVault && activeVault.passwordless && !activeVault.isDemo`, show a compact info card with the `Fingerprint` icon:
       *"Biometric Unlock requires a Master Password. Set a Master Password above to enable Fingerprint / Face Unlock on this device."*
   - **Vault Deletion Handler:** Call `await removeVaultBiometricSecret(vaultToDelete.id)` (wrapped in `try/catch`) whenever a vault is deleted so no orphaned biometric secret remains on Android.

---

## Version Bump (`2.3.1` → `2.3.2`) & Verification Checklist

1. Bump version consistently across:
   - `package.json` → `"version": "2.3.2"`
   - `src/types/index.ts` (where `APP_VERSION` is defined) → `'2.3.2'`
   - `public/version.json` → `"version": "2.3.2"`, `"tagName": "v2.3.2"`
   - `android/app/build.gradle` → `versionCode 13`, `versionName "2.3.2"`
2. Run verification commands:
   - `npm test` (confirm zero regressions)
   - `npm run build` (confirm clean production TypeScript + Vite + Tailwind bundle)
3. Report a concise summary of every modified file so the user can commit, push, and tag `v2.3.2` to trigger GitHub Actions.
