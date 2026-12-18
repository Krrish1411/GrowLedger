# Memory Changelog — GrowLedger

## 2026-12-18 — v2.3.10 Accent Unification, Platform-Aware Search & Smart Daily Auto-Backup
- Unified all primary accent-filled controls (`bg-pine-700`/`bg-pine-600` -> `bg-pine`) across 47 files so custom accents match seamlessly in Dark Mode.
- Moved `Security Architecture & Cryptography Spec` to the bottom of `SettingsSecurityTab.tsx`, made `CommandPalette.tsx` (`Ctrl+K`) platform-aware (`mobile` vs `desktop`), simplified Smart Daily Auto-Backup (`DEFAULT_AUTO_BACKUP_LIMIT = 7` + Web Browser Storage Notice in `UniversalBackupCard.tsx`), added `Open Daily Life Guide` to `WelcomeModal.tsx`, and removed duplicate footer buttons in `SimpleHomeView.tsx`; fixed `accountLifecycle.node.test.ts` (default 7), `App.tsx` `electronAPI.system` instant Electron close (`800ms` fallback in `electron/main.cjs`), and `--no-daemon` retry in `android-build.yml`; bumped to `v2.3.10` (`versionCode 21`).

## 2026-12-18 — v2.3.9 Surgical Patch: Auto-Backup on Lock, DailyGuideModal, Invalid-File Toast, Notice Cadence & Simple Mode Top Bar
- Wired `stageEncryptedAutoBackup()` and `flushPendingAutoBackup()` in `AppLayout.tsx` and root `App.tsx` `onPrepareClose` so Save-on-Lock and locked Electron close work end-to-end.
- Wired `DailyGuideModal.tsx` into `SettingsView.tsx`, `CommandPalette.tsx` (`openGuide: true`), and `SimpleHomeView.tsx`, and added the Simple Mode top action bar (`Full App ↗`, Privacy, Lock) + `useSlidingPill` language switcher.
- Added visible invalid-file toast + inline banner in `UniversalBackupCard.tsx`, updated `public/notice.json` + `updater.ts` cache-busting, and bumped to `v2.3.9` (`versionCode 20`).

## 2026-12-18 — v2.3.8 Master Audit, Dark-Mode Accent Contrast, Settings Reorganization & Auto-Backup on Lock
- Fixed custom accent dark-mode text contrast (`--on-accent` / `text-on-accent` across 48 files + live `AccentColorModal` Apply button).
- Reorganized `SettingsView` into 5 tabs (`General`, `Customize`, `Security`, `Backups`, `Storage`) with `useSlidingPill` spring animation, mobile scroll chevrons, `Ctrl+K` Settings section indexing (`CommandPalette.tsx`), and `APP_CHANNEL` fix (`UpdateSettingsCard.tsx`).
- Added multi-language `DailyGuideModal.tsx` (`en`/`hi`/`gu`), shortened Android biometric negative button to `"Password"`, fixed `MergeVaultModal` multi-entity toast count, added `isAllowedBackupFile` guard (`backupValidation.ts`), and added `autoBackupQueue.ts` silent auto-backup on vault lock; bumped to `v2.3.8` (`versionCode 19`).

## 2026-12-18 — v2.3.7 Android Backup Picker, File-Picker Auto-Lock Guard, Tap-to-Confirm Presets & Per-Category Account Memory
- Fixed unselectable `.growledger`/`.khataghar`/`.csv` files on Android SAF by omitting `accept` on `isNativeMobile` and resetting `e.target.value = ''` (`LockScreen.tsx`, `WelcomeLandingView.tsx`, `UniversalBackupCard.tsx`, `ImportView.tsx`, `DocumentUploadModal.tsx`).
- Added `src/utils/filePickerGuard.ts` (`markFilePickerOpened`/`markFilePickerClosed`/`isFilePickerActive`) across all 8 file-picker components, guarded `triggerAutoLockIfEnabled` + added Electron `window.blur` Alt+Tab lock (`AuthContext.tsx`), and added 0ms locked Electron close (`App.tsx`).
- Added minimal Tap-to-Confirm/Edit Amount modal with `~` cue (`PresetChips.tsx`), 1-tap amount editing in `TodayEntries.tsx` (`simple.ts` `en`/`hi`/`gu` keys), and automatic per-category account memory in `QuickAddModal.tsx`; bumped to `v2.3.7` (`versionCode 18`).

## 2026-12-17 — v2.3.6 UI Polish, Android Notification Icon R8 Fix & Welcome Lock/Scroll Restore
- Kept `ic_stat_growledger` through Android R8 shrinking (`res/raw/keep.xml`, `MainActivity.java` compile-time reference, `AndroidManifest.xml` default notification icon metadata).
- Improved `NoticeModal.tsx` bullet readability in light/dark themes, aligned `Header.tsx` quick-action buttons (`36x36`) & `.gl-icon-swap`, and fixed `WelcomeLandingView.tsx` hero card overflow on narrow mobile screens.
- Updated `openWelcomePage` (`AuthContext.tsx`, `App.tsx`, `LockScreen.tsx`, `SettingsView.tsx`) to lock the vault cleanly before opening Welcome and restore exact route scroll position (`scrollLock.ts`, `AppLayout.tsx`) on return; bumped to `v2.3.6` (`versionCode 17`).

## 2026-12-17 — v2.3.5 Biometric Amount Reveal, Notifications Icon/Instant Fix, 2-Way Notice Board & Android Audit
- Added Biometric-First Amount Reveal (`PrivacyAuthModal.tsx`, `GrowLedgerBiometricPlugin.authenticateOnly` custom prompt copy, `isNativeBiometricPromptActive()` guard in `nativeBiometric.ts` & `AuthContext.tsx`) strictly using `BIOMETRIC_STRONG` with zero `DEVICE_CREDENTIAL` fallback.
- Created `android/app/src/main/res/drawable/ic_stat_growledger.xml`, set `LocalNotifications` defaults in `capacitor.config.ts`, and removed 500ms `AlarmManager` delay on `sendNativeNotification()` (`nativeNotification.ts`).
- Built 2-way smart Notice Board (`buildUpdateAvailableNotice` + `fetchAllActiveRemoteNotices` in `updater.ts`, `v2.3.5-dev-note` in `public/notice.json`, `AppLayout.tsx` priority), platform-aware Settings copy + Capacitor `appStateChange` auto-lock (`SettingsView.tsx`, `UniversalBackupCard.tsx`, `AuthContext.tsx`), `.growledger` branding (`WelcomeLandingView.tsx`, `UniversalBackupCard.tsx`), and bumped to `v2.3.5` (`versionCode 16`).

## 2026-12-17 — v2.3.4 Capacitor 8 Double-IME Keyboard Fix & Native Biometric Onboarding Verification
- Removed duplicate `ViewCompat.setOnApplyWindowInsetsListener` from `MainActivity.java` and configured `plugins.SystemBars.insetsHandling: 'css'` in `capacitor.config.ts` so Capacitor 8's built-in `SystemBars` handles `systemBars`/`ime` once without a dark-grey gap above Gboard.
- Added `authenticateOnly` in `GrowLedgerBiometricPlugin.java` + `verifyNativeBiometric()` in `nativeBiometric.ts` and wired instant native biometric verification + pre-unmount `saveVaultBiometricSecret()` ordering in `OnboardingModal.tsx`; bumped to `v2.3.4` (`versionCode 15`).

## 2026-12-17 — v2.3.3 Android Double-Keyboard Fix & Calm Money Live Motion
- Fixed Android double-keyboard resize (`AndroidManifest.xml` `adjustNothing` + `MainActivity.java` single `WindowInsetsCompat.Type.ime()` source of truth + `.gl-modal-desc` collapse under `max-height: 500px` in `Modal.tsx` & `index.css`).
- Added Calm Money live motion system (`index.css`), `Tabs.tsx` sliding pill indicator (`ResizeObserver`), `HoldToConfirmButton.tsx` (`SettingsSecurityTab.tsx` vault delete & `ConfirmModal.tsx`), `Button.tsx` `isConfirmed` pulse, `Header.tsx` icon crossfade + `StyledSelect.tsx` origin menu, `.gl-toggle-track` squash, and `DashboardView.tsx` / `WelcomeLandingView.tsx` / `SettingsView.tsx` hero/skeleton handoff; bumped to `v2.3.3` (`versionCode 14`).

## 2026-12-17 — Instant Settings Navigation, GitHub Pages CI Fix & Prompt Cleanup (Pre-Tag)
- Split `SettingsView.tsx` (`280.12 kB` -> `124.96 kB` / `20.43 kB` gzip) and removed route-switch holds (`SettingsSecurityTab.tsx`, `SettingsStorageTab.tsx`, `SettingsCategoryCard.tsx`, `SettingsShortcutsCard.tsx`, lazy modals/tabs, staggered `AppLayout.tsx` preloads, theme-only `configureStatusBar`, warm `Sidebar.tsx` prefetch, lightweight `.gl-page-enter`).
- Fixed GitHub Pages deploy race condition in `.github/workflows/ci.yml` by moving `configure-pages@v5` and `upload-pages-artifact@v4` into the `build` job (`main` push only) and keeping `deploy-pages` strictly for `deploy-pages@v4`, eliminating redundant `dist-*` artifacts.
- Removed bundled prompt `.md` files from `public/assets/aistudio/` and added `public/assets/aistudio/` to `.gitignore`, verified clean `npm run build` with zero `dist/assets/aistudio` output.

## 2026-12-17 — v2.3.2 Android UI, Dark Mode, Keyboard Modals, Release Notes & Biometric Onboarding Fixes
- Fixed unreadable Dark Mode `<Input />` boxes and invisible `navy-*`/`brand-*` controls (`Input.tsx`, `tailwind.config.js`), consumed Android `WindowInsetsCompat.CONSUMED` to remove double Welcome top safe-area padding (`MainActivity.java`, `WelcomeLandingView.tsx`), and fixed Android soft-keyboard modal clipping (`AndroidManifest.xml` `adjustResize`, single-scroll percentage `Modal.tsx` without idle transforms, focus `scrollIntoView`, and removing nested `max-h-[*dvh]` across 6 child modals + Restore modal).
- Updated `release.yml`, `public/version.json`, `updater.ts` (`parseChangelog`), and `UpdateModal.tsx` so latest `What's New` notes always appear cleanly formatted without raw Markdown or pre-v2.1.0 reinstall banners on modern clients; added Fingerprint/Face opt-in in `OnboardingModal.tsx`, passwordless biometric guidance & delete-time `removeVaultBiometricSecret` cleanup in `SettingsView.tsx`, and bumped to `v2.3.2` (`versionCode 13`, `114/114` Vitest, `10/10` Node tests, `0` TS/ESLint warnings, clean build).

## 2026-12-17 — Mobile UI & Overflow Fix Release v2.3.1
- Fixed `WelcomeLandingView.tsx` mobile header overflow (`360px–412px`) so `Create` button never clips off-screen; made `Modal.tsx` vertically scroll-safe (`max-h-[92dvh] flex flex-col` + scrollable body); fixed `GroupTripsTab.tsx` friend input overflow (`min-w-0` + `shrink-0`), `UpdateModal.tsx` mobile wrapping, `PlansCalendarView.tsx` month header width, and `AppLayout.tsx` Demo `"Create Vault"` wrapping; bumped to `v2.3.1` (`versionCode 12`).

## 2026-12-17 — Release v2.3.0 & UpdateModal Calm Money UI Polish
- Polished `src/components/common/UpdateModal.tsx` header ribbon (`bg-pine-soft/70`, `v{APP_VERSION} → {data.tagName}` pill) and changelog card to match GrowLedger's Calm Money UI.
- Bumped version targets to `2.3.0` (`package.json`, `src/types/updater.ts`, `android/app/build.gradle` `versionCode 11`, `public/version.json`, `public/notice.json`, `CHANGELOG.md`, `.github/workflows/release.yml`, `.github/workflows/android-build.yml`) and tagged `v2.3.0`.

## 2026-12-16 — Daily GitHub Actions Workflow Run & Artifact Cleanup (Repo-Wide Cap)
- Updated `.github/workflows/cleanup-runs.yml` (`0 3 * * *` UTC / 8:30 AM IST + `workflow_dispatch`) to use `actions/github-script@v7` and enforce a **global repository-wide cap** of at most `10` workflow runs and `10` artifacts total (instead of 10 per workflow), deleting older runs across all workflows, previous cleanup runs, and any excess/expired artifacts.
- Left all existing workflows (`ci.yml`, `android-build.yml`, `desktop-build.yml`, `release.yml`, `dependency-review.yml`) and app source files completely untouched.

## 2026-12-16 — v2.3.0 Master Upgrade: Notifications, 1-Tap Privacy + Hardware Biometrics, High-Contrast Accent Engine, Plans Calendar + EMI Radar & Group Trip Split Simplifier
- Fixed notification permission checks & storage keys (`nativeNotification.ts`, `NotificationSettingsCard.tsx`), added multi-offset + custom-time bill reminders (`PlansView.tsx`), and added inline multiple custom recurring reminders (`Daily`/`Weekdays`/`Weekends`).
- Added 1-tap `Eye`/`EyeOff` Privacy Shield in Simple Mode (`SimpleHomeView.tsx`), `startInPrivacyMode` preference (`PrivacyContext.tsx`, `SettingsView.tsx`), hardware-bound Android KeyStore `CryptoObject` (`BIOMETRIC_STRONG` + `setInvalidatedByBiometricEnrollment(true)`) unlock with OEM `handleOnPause()` cancel protection & 1-time `LockScreen` auto-popup (`GrowLedgerBiometricPlugin.java`, `nativeBiometric.ts`, `LockScreen.tsx`), `ACCENT_PRESETS` + `>= 6.5:1` High-Contrast engine (`themeColor.ts`, `ThemeContext.tsx`, `AccentColorModal.tsx`), `PlansCalendarView.tsx` + Subscription & EMI Radar + price hike alerts (`PlansView.tsx`), and `splitSimplifier.ts` + `GroupTripsTab.tsx` in `PeopleLedgerView.tsx` with 1-click **"Settle & Record in Ledger"** (`113/113` Vitest, `10/10` Node tests, `0` TS/ESLint issues, clean Vite build).

## 2026-12-16 — Phases 1–3 Security, Ledger Integrity, Android R8/IME, FX Health Score & Zero-Warning Cleanups
- Fixed all 10 Phase 1 data-integrity & security bugs (`computeAccountLedgerDeltas` single source of truth removing double-counted settlements & friend-paid drift, `remapVaultDataIds` + atomic restore + `doc_payload` preservation, CSV formula neutralization, structured allowlisted Electron SQLite IPC, atomic `bulkSaveEncryptedRecords`, `updateSettlement`/`deleteSettlement`/`deletePeopleEntry` tx sync, FX/CC Balance Sheet PDF parity, split edit/delete cascade cleanup, and historical Net Worth friend-paid rollback guard) with 4 new regression test suites.
- Completed all 8 Phase 2 hardening updates: Android R8 minification & ProGuard rules, Android soft-keyboard IME insets, `dvh` modals (keeping all `backdrop-blur-*` intact), strict `Boolean(isDemo)` detection, CI `npm ci` + `SHA256SUMS.txt`, IEEE-754 `round2` negative-midpoint precision (`fx.ts`), Workbox precache trimming (`6091 KiB` -> `4172 KiB`) + lazy `WelcomeLandingView`/`QuickAddModal`, and real multi-currency `computeHealthScore` simulation.
- Completed Phase 3 cleanup: removed `progress.md`, hardened `.gitignore`, fixed Electron close listener leak & desktop copy, enabled `npm run test:node` (`vite-node`), and resolved all `19` ESLint `react-hooks/exhaustive-deps` warnings (`0` errors, `0` warnings, `109/109` Vitest + `10/10` Node tests passing).

## 2026-12-16 — Deep Vault Merge, Passwordless Restore, Checklist UI, Notch/Toast Fixes, Close Auto-Backup & Release v2.2.1
- Fixed `ci.yml` Pages deploy (`upload-pages-artifact@v4` & `deploy-pages@v4` using standard default `github-pages` artifact name without custom run/attempt suffix).
- Fixed `checkDailyUpdate` & `isAutoUpdateEnabled` in `src/services/updater.ts` (runs once per fresh app launch + 1h repeat cap across all platforms, no offline lockout) and bumped all version targets to `2.2.1` (`package.json`, `src/types/updater.ts`, `android/app/build.gradle` `versionCode 10`, `public/version.json`, `public/notice.json`, `CHANGELOG.md`, `.github/workflows/release.yml`, `.github/workflows/android-build.yml`).
- Built `src/domain/vaultMerge.ts` + `MergeVaultModal.tsx` + `VaultContext.mergeVaultData`: Settings Import now offers **Merge into current vault** (interactive Account & Category matching dropdowns, 2-tier duplicate skipping, full 14-type FK remapping, and balance preview) or **Create a new vault** (pre-filled name + optional passwordless), while `LockScreen` and `WelcomeLandingView` also allow Passwordless restore and show the unified `<PasswordRequirementsList />` (`10+ chars`, `A-Z`, `a-z`, `0-9`, symbol).
- Added Master Password verification to Settings Delete Vault (`SettingsView.tsx`), a **Developer Notice** button (`FeedbackSupportCard.tsx`), independent `demo` vs `real_vault` notice triggers (`updater.ts`, `AppLayout.tsx`), and empty-vault/empty-period accuracy guards on Retrospective Audit (`ReportsView.tsx`) and Health Score (`HealthScoreView.tsx`).
- Fixed Android 15/16 camera notch/status-bar overlap (`MainActivity.java` `WindowInsetsCompat` + `AppLayout.tsx`/`Header.tsx`), wrapped long backup filenames beside `Share` (`Toast.tsx`), added platform-specific backup paths + **Open Backup Folder** (`GrowLedgerFilesPlugin.java`, `electron/main.cjs`, `fileSaver.ts`, `UniversalBackupCard.tsx`), and fixed Desktop close auto-backup flush via `app-prepare-close`/`app-close-ready` IPC (`23` test files, `104/104` Vitest passing).

## 2026-12-16 — Tagged Release v2.2.0, Configured Instagram Support & Cleaned Remote Notices
- Updated `src/config/support.ts` with `SUPPORT_INSTAGRAM_HANDLE = 'krrish_1411'` (leaving email placeholder hidden until configured later).
- Cleaned `public/version.json` (`releaseDate: 2026-12-16`), `public/notice.json` (kept `v2.1.0-android-key-upgrade` scoped to `maxVersion: 2.0.99` pointing to `v2.2.0`, bumped `v2.2.0-feedback-welcome` with casual feedback note + Instagram link), and updated `.github/workflows/android-build.yml` fallback tag to `v2.2.0`.
- Refreshed `CHANGELOG.md` and `.github/workflows/release.yml` with accurate `v2.1.0 → v2.2.0` release notes before tagging and pushing `v2.2.0`.

## 2026-12-15 — Fixed Welcome Header Overlap, Multi-Vault & Demo Passwordless Lock/Unlock & Direct Welcome Shortcuts
- Fixed `WelcomeLandingView.tsx` sticky header overflow when `Back to Vault` is displayed so navigation links (`Philosophy`, `Downloads`) never collide behind the theme palette dots across `xl`/`2xl` viewports.
- Made Demo enclaves passwordless (`WelcomeLandingView.tsx`, `passwordless.ts`, `PasswordProtectionCard.tsx`) and enabled manual Lock + 1-click password-free unlock/switch (`AuthContext.tsx`, `LockScreen.tsx`, `Header.tsx`, `FamilyOverviewView.tsx`, `MergedVaultModal.tsx`, `SyncMergedVaultModal.tsx`) for both Demo and passwordless vaults alongside password-protected vaults (`99/99` Vitest).
- Added direct 1-click **Welcome Page & Guide** shortcuts in `Sidebar.tsx`, `Header.tsx` vault menu, and `SimpleHomeView.tsx` footer so users no longer have to open Settings to visit the Welcome Page.

## 2026-12-15 — Fixed Duplicate GitHub Pages Artifact Error on CI Re-runs
- Updated `.github/workflows/ci.yml` so `upload-pages-artifact@v4` and `deploy-pages@v4` share a unique per-attempt artifact name (`github-pages-${{ github.run_id }}-${{ github.run_attempt }}`), eliminating `"Multiple artifacts named github-pages"` failures when re-running jobs.
- Added `overwrite: true` on `dist-${{ github.sha }}` uploads and protected `main` Pages deployments from being canceled mid-flight (`cancel-in-progress: false` on `github-pages`).

## 2026-12-15 — Drag-and-Drop Accounts, Visual Ratio Tiles, Calculator Rebrand & Cross-View Highlight Navigation
- Added mouse drag-and-drop account reordering (`AccountsView`), simplified zero-entry `DeleteAccountModal` confirmations, unlocked non-destructive `WelcomeLandingView` preview return (`AuthContext`, `SettingsView`, `App`), and native proportional `LockScreen` sizing replacing `style={{ zoom: 1.15 }}`.
- Widened `AssetModal`/`LiabilityModal` (`StyledDatePicker` aligned side-by-side), rebranded `Calculator & Tools` (removed Casio branding, unlocked unlimited Check & Correct tape steps, dynamic tab header, URL deep-linking), and upgraded `ReportsView` into visual KPI delta cards, runway cards, and color-coded Ratio diagnostic tiles with tone filtering.
- Built `src/hooks/useHighlightNavigation.ts` and connected cross-view deep-links and `[data-record-id]` highlight scrolling across `AccountsView`, `TransactionsView`, `AssetsLiabilitiesView`, `PeopleLedgerView`, `BudgetsGoalsView`, `NotesView`, `DashboardView`, and `CommandPalette` (`98/98` Vitest, `4/4` Node tests, `0` build/lint errors).
