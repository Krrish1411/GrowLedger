# GrowLedger v2.3 Master Upgrade & Bug-Fix Prompt (For Google AI Studio)

> **Baseline Commit:** `59f6c95` (`v2.2.1` + all 21 Phase 1–3 fixes complete, `public/assets/aistudio/` cleaned).
> **How to use:** Paste this prompt (full or Part-by-Part) into Google AI Studio. Every bug fix and new feature has exact file paths, verified line numbers, data-model rules, and verification commands.

---

## GLOBAL EXECUTION RULES (STRICT — DO NOT SKIP)

1. **Preserve all invariants in `memory/DO_NOT_BREAK.md`.** Never weaken AES-256-GCM encryption, never rename IndexedDB `KhataGharDB`, and never break double-entry accounting math.
2. **Explicit Exclusions (DO NOT TOUCH):**
   - Do **NOT** migrate to or set up Rust / Tauri v2 (keep Electron as-is).
   - Do **NOT** remove or alter any existing `backdrop-blur-*` CSS classes.
   - Do **NOT** run `./gradlew` or `electron-builder` locally (user is on 8 GB RAM Linux PC; Android/Desktop build via GitHub Actions).
3. **Backup Compatibility:** Any new encrypted record type added to Dexie (`split_group`, `custom_reminder`, etc.) MUST also be added to `VaultData` (`src/types/index.ts`), `UniversalBackupCard.tsx`, and `src/services/backup.ts` (`remapVaultDataIds`, `restoreEncryptedBackup`, `restorePortableBackup`).
4. **Verification Gate:** After completing all parts (or each part), run and pass with **0 errors & 0 warnings**:
   ```bash
   npx tsc -b --noEmit
   npm run lint
   npm test -- --run
   npm run test:node
   npm run build
   ```

---

# PART 1: NOTIFICATION & REMINDER AUDIT FIXES + MULTI-REMINDER UPGRADE

### Bugs Found in Live Audit (`59f6c95`) — Fix All 4 First

1. **Bug N-1 (`src/components/settings/NotificationSettingsCard.tsx:94–98`):**
   - **Problem:** `useEffect` only checks `window.Notification.permission`, which is inaccurate on Android Capacitor (`isNativeMobile`), causing wrong `"Prompt Required"` / `"Blocked"` badges.
   - **Fix:** When `isNativeMobile` is true, call `LocalNotifications.checkPermissions()` and map `status.display` (`'granted'`, `'denied'`, `'prompt'` → `'default'`).
2. **Bug N-2 (`src/utils/nativeNotification.ts:105, 178, 301`):**
   - **Problem:** `NotificationSettingsCard.tsx` saves `khataghar_notifications_enabled` in `localStorage`, but `nativeNotification.ts` never checks it — notifications still fire even when the user turns them OFF.
   - **Fix:** Export a helper `areNotificationsEnabled(): boolean` that checks `localStorage.getItem('growledger_notifications_enabled') ?? localStorage.getItem('khataghar_notifications_enabled')` (`!== 'false'`). Guard `sendNativeNotification`, `schedulePlanNotification`, and `checkAndNotifyUpcomingReminders` with `if (!areNotificationsEnabled()) return false;`. Also migrate the key in `NotificationSettingsCard.tsx` to `growledger_notifications_enabled` (reading legacy key as fallback).
3. **Bug N-3 (`src/utils/nativeNotification.ts:178–242` & `src/views/PlansView.tsx:624`):**
   - **Problem:** Hardcodes `₹` (`₹${plan.amount.toLocaleString('en-IN')}`) ignoring vault currency, hardcodes `9:00 AM`, and only allows **1** reminder per bill.
   - **Fix:**
     - Add optional fields to `PlannedExpense` in `src/types/index.ts`:
       ```ts
       reminderOffsets?: number[]; // e.g. [3, 1, 0] for 3 days before, 1 day before, and due day
       reminderTime?: string;      // "HH:mm", default "09:00"
       ```
     - Upgrade `schedulePlanNotification(plan, offsetsOrLegacyDays, currencySymbol = '₹')` to accept `number[]` (backward-compatible with a single `number`), parse `plan.reminderTime || '09:00'`, format currency with the vault's real symbol, cancel all prior offsets (`[0, 1, 2, 3, 5, 7, 14]`) using deterministic IDs `hashStringToInt(\`${plan.id}_d${d}\`)`, and schedule every selected offset with `allowWhileIdle: true`.
     - Update `cancelPlanNotification(planId)` to cancel both the legacy ID `hashStringToInt(planId)` and all offset IDs `hashStringToInt(\`${planId}_d${d}\`)`.
     - In `PlansView.tsx` Add/Edit Plan modal, replace the single reminder dropdown with friction-free **multi-select pill chips** (`Same Day`, `1 Day Before`, `3 Days Before`, `7 Days Before`) + a compact time input (`09:00`), so users can tap 1, 2, or all 4 reminders in one second.
4. **Bug N-4 (`android/app/src/main/AndroidManifest.xml:41–45`):**
   - **Problem:** Missing `RECEIVE_BOOT_COMPLETED` (causes Android scheduled reminders to drop after phone reboot) and `USE_BIOMETRIC` (needed for Part 2).
   - **Fix:** Add:
     ```xml
     <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
     <uses-permission android:name="android.permission.USE_BIOMETRIC" />
     ```

### New Feature 1B: Multiple Custom Reminders in `NotificationSettingsCard.tsx`

- Let users create, toggle, edit, and delete **multiple custom recurring reminders** right inside `NotificationSettingsCard.tsx` (stored in `localStorage` under `growledger_custom_reminders_<vaultId>` or `HouseholdPrefsRecord`):
  - Fields: `id`, `title` (e.g., `"Morning Bill Check"`, `"Evening Cash Count"`, `"Weekend Budget Review"`), `time` (`"HH:mm"`), `days` (`'daily' | 'weekdays' | 'weekends'`), `enabled: boolean`.
  - Pre-seed 2 helpful disabled/toggleable suggestions (1-tap enable) + an **"+ Add Reminder"** inline row (zero modal friction).
  - On `isNativeMobile`, schedule/cancel each enabled reminder via `@capacitor/local-notifications` using `hashStringToInt(\`custom_rem_${vaultId}_${rem.id}\`)`.

---

# PART 2: ANDROID BIOMETRIC LOCK + 1-TAP PRIVACY MODE ON ANDROID/MOBILE

### Part 2A: Fix Missing 1-Tap Privacy Mode on Mobile / Simple Mode

- **Audit Finding:** `AppLayout.tsx:100` hides `Header.tsx` when in Simple Mode, and `SimpleHomeView.tsx:28` reads `isPrivacyMode` without rendering a `togglePrivacy` button! Also `PrivacyContext.tsx:15` always resets `isPrivacyMode` to `false` on reload.
- **Exact Changes:**
  1. In `src/views/SimpleHomeView.tsx`: destructure `{ isPrivacyMode, togglePrivacy }` from `usePrivacy()` and add a prominent 1-tap `Eye` / `EyeOff` button (`min-w-[40px] min-h-[40px]`) in the top-right header bar matching `Header.tsx:274–285`.
  2. In `src/components/layout/Header.tsx:274–285`: ensure the Privacy Mode button has `shrink-0 min-w-[36px] min-h-[36px]` so it is always visible and tappable on narrow Android screens (`360px+`).
  3. In `src/context/PrivacyContext.tsx`: add `startInPrivacyMode: boolean` and `setStartInPrivacyMode(v: boolean)` persisted in `localStorage` (`growledger_start_in_privacy_mode`), initializing `isPrivacyMode` from that preference on boot. Expose a simple **"Auto-hide balances on app launch"** toggle in `SettingsView.tsx` (Security section).

### Part 2B: Native Android Biometric Lock (Fingerprint / Face Unlock)

Build a lightweight, zero-npm-dependency native Capacitor plugin (same pattern as `GrowLedgerFilesPlugin.java`) using hardware-backed Android Keystore so passwords are NEVER stored in plaintext:

1. **`android/app/build.gradle` (dependencies block):**
   Add:
   ```gradle
   implementation "androidx.biometric:biometric:1.1.0"
   ```
2. **`android/app/proguard-rules.pro`:**
   Add:
   ```proguard
   -keep class com.khataghar.app.GrowLedgerBiometricPlugin { *; }
   ```
3. **Create `android/app/src/main/java/com/khataghar/app/GrowLedgerBiometricPlugin.java`:**
   - `@CapacitorPlugin(name = "GrowLedgerBiometric")`
   - `@PluginMethod public void isAvailable(PluginCall call)`: checks `BiometricManager.from(getContext()).canAuthenticate(BIOMETRIC_STRONG | DEVICE_CREDENTIAL) == BIOMETRIC_SUCCESS` and returns `{ available: boolean }`.
   - `@PluginMethod public void saveVaultSecret(PluginCall call)` (`vaultId`, `secret`): generates/fetches an `AES/GCM/NoPadding` key in `AndroidKeyStore` (`GrowLedgerBioKey`), prompts `BiometricPrompt` on main thread (`"Enable Biometric Unlock"`), encrypts `secret` with random 12-byte IV, stores `iv:ciphertext` Base64 in `MODE_PRIVATE` `SharedPreferences` (`growledger_bio_prefs`) keyed by `vault_<vaultId>`.
   - `@PluginMethod public void getVaultSecret(PluginCall call)` (`vaultId`): checks if `vault_<vaultId>` exists, prompts `BiometricPrompt` (`"Unlock GrowLedger Vault"`), decrypts via `AndroidKeyStore` key, and resolves `{ secret }`.
   - `@PluginMethod public void removeVaultSecret(PluginCall call)` (`vaultId`) and `@PluginMethod public void hasVaultSecret(PluginCall call)` (`vaultId`).
4. **`android/app/src/main/java/com/khataghar/app/MainActivity.java`:**
   Register `registerPlugin(GrowLedgerBiometricPlugin.class);` right next to `registerPlugin(GrowLedgerFilesPlugin.class);` before `super.onCreate(savedInstanceState);`.
5. **Create `src/utils/nativeBiometric.ts`:**
   Register plugin via `registerPlugin<GrowLedgerBiometricPlugin>('GrowLedgerBiometric')` from `@capacitor/core`. Gracefully return `{ available: false }` on Web/Electron.
6. **Wire UI in `LockScreen.tsx` & `SettingsView.tsx`:**
   - In `SettingsView.tsx` (Security section, visible when `isBiometricAvailable()` is true & vault is password-protected): add **"Biometric Unlock (Fingerprint / Face)"** toggle. Enabling asks for the current master password once, verifies it, and calls `saveVaultSecret(activeVault.id, password)`. Disabling calls `removeVaultSecret(activeVault.id)`.
   - In `LockScreen.tsx`: when `hasVaultSecret(selectedVault.id)` is true, show a prominent **"Unlock with Biometrics"** button (with `Fingerprint` icon from `lucide-react`) right below the Unlock button that calls `getVaultSecret(selectedVault.id)` and passes the secret directly into `unlockVaultWithPassword(selectedVault.id, secret)`.

---

# PART 3: ACCENT COLOR & READABILITY ENGINE MODAL (CALM MONEY UI UPGRADE)

Upgrade the existing custom color picker in `SettingsView.tsx` (`Lines 727–775`) into a polished, dedicated modal that matches GrowLedger's Calm Money design system:

1. **Upgrade `src/utils/themeColor.ts`:**
   - Export `hslToHex(h: number, s: number, l: number): string` (if not already exported).
   - Update `generateThemeTokens(hex: string, mode: 'light' | 'dark', highContrast: boolean = false)` so when `highContrast === true`, the auto-contrast solver enforces **`>= 6.5:1`** contrast (instead of `4.5:1`) for button text and accent text on surfaces.
   - Export `ACCENT_PRESETS` (6 named pills):
     - `{ id: 'pine', name: 'Botanical Pine', hex: '#0E7C5B' }`
     - `{ id: 'cyan', name: 'Luma Cyan', hex: '#0EA5E9' }`
     - `{ id: 'violet', name: 'Proton Violet', hex: '#7C3AED' }`
     - `{ id: 'indigo', name: 'Linear Indigo', hex: '#4F46E5' }`
     - `{ id: 'amber', name: 'Amber Gold', hex: '#D97706' }`
     - `{ id: 'rose', name: 'Crimson Rose', hex: '#E11D48' }`
2. **Upgrade `src/context/ThemeContext.tsx`:**
   - Add `highContrast: boolean` and `setHighContrast(enabled: boolean)` persisted in `localStorage` (`growledger_high_contrast_mode`).
   - Apply `root.setAttribute('data-high-contrast', highContrast ? 'true' : 'false')` and pass `highContrast` into `generateThemeTokens(customAccentHex, resolvedMode, highContrast)`.
   - In `src/index.css`, add `[data-high-contrast="true"]` rules that sharpen `--line` border contrast and boost `--muted` label legibility in both light and dark modes.
3. **Create `src/components/settings/AccentColorModal.tsx`:**
   - Uses existing `Modal` component (`max-w-lg`, `max-h-[85dvh]`), styled strictly with GrowLedger tokens (`bg-card`, `border-line`, `text-ink`, `text-muted`, `rounded-2xl`).
   - **Header:** `"Accent Color & Readability Engine"` + subtitle `"Pick any accent color. Our contrast engine automatically tunes text, button, and badge luminance so your vault stays crisp and legible."`
   - **Section 1 — QUICK PRESETS:** 2×3 grid of rounded-full pill buttons (`border-line`, active pill highlighted with accent ring) showing a colored circle dot + preset name.
   - **Section 2 — Color Picker Card (`rounded-2xl border border-line bg-card2/40 p-4`):**
     - Top row: clickable native `<input type="color">` swatch box (`w-12 h-9 rounded-xl`) + `"Color Picker"` label + rounded Hex text input (`#0ea5e9`).
     - Middle row (2-column grid): **Hue (`0°–360°`)** range slider with live degree readout, and **Saturation (`0%–100%`)** range slider with live `%` readout. Moving either slider updates the draft hex smoothly via `hslToHex`.
     - Bottom row: **High-Contrast Readability Mode** checkbox/switch row with subtitle `"Boosts border definition, muted label brightness, and enforces ≥ 6.5:1 accent contrast."`
   - **Section 3 — Live Readability Preview Box (`rounded-2xl border-2 p-4`):**
     - Header row: `Sparkles` icon + `"Live Readability Preview"` + live badge (`WCAG AAA · 7.12:1` or `WCAG AA · 4.76:1`) + `"Auto-tuned for legibility"`.
     - Inner rounded preview bar: live-styled `Primary Action` button (using `draftTokens.pine` & `draftTokens.onAccentText`), a tinted status pill (`Vault Encrypted · AES-256` using `draftTokens.pineSoft` & `draftTokens.pineText`), and `"Button contrast X.XX:1"` in mono font.
   - **Footer:** Left `"Reset to Botanical Pine"` button; Right `"Cancel"` + `"✓ Apply Accent"` primary button (applies `setCustomAccentHex(draftHex)`, `setHighContrast(draftHighContrast)`, `setPalette('custom')`).
4. **Wire into `src/views/SettingsView.tsx`:**
   - Clicking the `Custom` palette card (or a `"Customize Accent & Contrast"` button right under the palettes) opens `AccentColorModal`.

---

# PART 4: SUBSCRIPTION & EMI RADAR + 1-CLICK CALENDAR VIEW IN `PlansView.tsx`

1. **1-Click View Toggle in `src/views/PlansView.tsx`:**
   - Add `const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');` with a clean pill toggle (`List` | `Calendar`) right beside the `"Add Planned Bill"` button in the `PlansView` header.
2. **Create `src/components/plans/PlansCalendarView.tsx`:**
   - Monthly calendar grid (`Mon`–`Sun`) styled in GrowLedger's Calm Money aesthetic (`bg-card`, `border-line`, `rounded-2xl`).
   - Top bar: `< Prev`, `Month YYYY`, `Next >`, and `Today` button + monthly total due summary.
   - Each date cell displays compact color-coded indicator dots/chips for plans due on that date:
     - Red (`bg-flare-500`): Overdue pending bill
     - Amber (`bg-mari-500`): Pending bill due within 3 days
     - Accent (`bg-pine`): Upcoming pending bill
     - Emerald (`bg-emerald-500`): Paid bill
   - Clicking any day selects it and displays the day's bills in a clean detail panel directly below (mobile) or beside (desktop) with 1-click **"Mark Paid"**, **"Edit"**, and **"+ Add Bill on this Date"** buttons.
3. **Subscription & EMI Radar Summary Strip in `PlansView.tsx`:**
   - Add a compact 3-metric radar bar above the list/calendar showing:
     - **Monthly Recurring Burn** (sum of all active recurring subscriptions + EMIs normalized to monthly cost)
     - **Due Next 7 Days** (count + total amount)
     - **Price Hike Alerts** (compare each recurring plan's current `amount` against the most recent matching paid transaction in `transactions`; if `plan.amount > lastPaidAmount`, show a subtle amber `"↑ +X% hike"` badge on that plan card).

---

# PART 5: GROUP TRIP / ROOMMATE SPLIT SIMPLIFIER (`PeopleLedgerView.tsx`)

1. **Pure Simplifier Domain Engine (`src/domain/splitSimplifier.ts` + Unit Tests):**
   - Create `computeGroupBalances(participants: string[], expenses: GroupSplitExpense[])` returning net balance per person (`+` = owed money, `-` = owes money) using `round2` from `./fx`.
   - Create `simplifyGroupDebts(netBalances: Record<string, number>): Array<{ from: string; to: string; amount: number }>` using a deterministic greedy min-transfers algorithm (matches largest debtor with largest creditor until all balances are `0`).
   - Add unit tests in `src/domain/__tests__/splitSimplifier.test.ts` verifying: 3-person equal split, 4-person unequal trip split, multi-payer settlement, and zero-sum conservation (`sum(netBalances) === 0`).
2. **Data Model & Encrypted Persistence:**
   - In `src/types/index.ts`, add `SplitGroup`, `GroupSplitExpense`, and `splitGroups?: SplitGroup[]` on `VaultData`.
   - In `src/context/VaultContext.tsx`, load/save `type: 'split_group'` encrypted records alongside other vault collections and expose `splitGroups`, `addSplitGroup`, `updateSplitGroup`, `deleteSplitGroup`.
   - Wire `splitGroups` into `UniversalBackupCard.tsx` and `src/services/backup.ts` (`remapVaultDataIds`, `restoreEncryptedBackup`, `restorePortableBackup`).
3. **UI Tab in `src/views/PeopleLedgerView.tsx`:**
   - Add a clean segmented tab switch at the top of `PeopleLedgerView.tsx`: **`Udhar & IOUs`** (existing view, untouched) | **`Groups & Trips`**.
   - In **`Groups & Trips`**:
     - Create Group modal (Group Name e.g. `"Goa Trip"`, Currency, Participants list with `"You"` pre-included).
     - Group Detail view: **"+ Add Group Expense"** (Description, Total Amount, Paid By dropdown, Equal or Custom split across selected members), Expense list, and a highlighted **"Who Owes Whom (Simplified)"** card showing the minimum transfers.
     - For any transfer involving `"You"`, show a 1-click **"Settle & Record in Ledger"** button that marks the group transfer settled and creates the corresponding income/expense transaction in the user's chosen account!

---

## FINAL VERIFICATION GATE

Run all 5 commands and ensure **0 TypeScript errors, 0 ESLint warnings, all tests passing, and clean production build**:
```bash
npx tsc -b --noEmit
npm run lint
npm test -- --run
npm run test:node
npm run build
```
Update `memory/STATE.md` and `memory/CHANGELOG.md` with the completed `v2.3.0` features, and remind the user to push to GitHub so GitHub Actions builds the updated Android APK (with Biometric + ProGuard + IME insets) and Desktop installers.
