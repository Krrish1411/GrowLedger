# Project State — GrowLedger

**Last Updated:** 2026-12-15  
**Version:** `2.1.0` | **Branch:** `main` | **Release Tag:** `v2.1.0`

## Current Status (Done)
- Rebranded to **GrowLedger v2.0.0** (*Count it. Grow it.*) with Calm Money UI (`pine`, `neel`, `gulal` palettes, Light/Dark modes), Simple/Essentials/Pro lenses, `Ctrl+K` command palette, auto-backup on close, and 3-step onboarding tour.
- Completed **Simple Mode & Polish (Family 1–12, J1–J6, K1–K4, L1–L4):** Household Cash, weekly envelope, `en`/`hi`/`gu` translations in encrypted `household_prefs`, mobile drawer/touch targets, ledger pagination (100 rows), animated numbers, route transitions, and skeleton loading.
- Completed **Phase A (Unlock Security):** Zero pre-delay on correct password, post-failure exponential backoff with 15m TTL & single-flight guard, and live `UnlockWaitBanner`.
- Completed **Phase B (Platform & Updater):** Hidden PWA install prompt in native/standalone shells, synced v2.0.0 updater, daily auto-check default on packaged native apps, and `raw.githubusercontent.com` CSP allowlist.
- Completed **Phase C (Passwordless Vaults):** Optional "Skip password" vault creation, auto-open on startup, Settings `PasswordProtectionCard` to add/remove password, and password-protected backup enforcement.
- Completed **Phase D (Import, PDF & Backup):** Synced statement account selector, strict `parseStatementDate` validation, block-by-block visual PDF capture (`.pdf-capturing`), `pdfSafeText` sanitization, and 600k backup header + legacy roundtrip tests.
- Completed **Full A-to-Z Security, CA Accounting, Cross-Platform, Performance & UX Audit:**
  - **Security Hardening:** Removed `document.write()` XSS in `DocumentDetailModal.tsx`, blocked `javascript:` links in `markdown.tsx`, hardened Electron `save-auto-backup` against path traversal, added CSV formula-injection neutralization in `export.ts` & `PnLStatementSection.tsx`, disabled Android `allowMixedContent` in `capacitor.config.ts`.
  - **Desktop Electron & Backup Fixes:** Added `meta_json` persistence + WAL checkpoint/safe restore in `electron/db.cjs` & `sqliteElectronAdapter.ts`, fixed `updater.ts` Linux AppImage/platform detection, preserved `documentFolders` & `iterations` across all encrypted backups/restores and auto-backup, and fixed `household_prefs` loading on `unlockVault()`.
  - **Unlock Performance Fix:** Added 600k fast-path in `autoMigrateVaultTo600k()` so modern vaults skip redundant 250k PBKDF2 derivation & DB scans on every unlock (cutting unlock time ~50%).
  - **CA Accounting & Reports Fixes:** Fixed Group Split double-debit in `QuickAddModal.tsx`, unified Dashboard & Reports Net Worth via `moneyEngine.ts`, excluded IOU dues from `availableToSpend`, fixed active-month average expense & multi-month DTI normalization, included credit card debt in ratios, excluded `people_settlement` from Reports/P&L/50-30-20, fixed split reversals on transaction delete, fixed Q1 Previous Quarter math, IST timezone dates, Privacy Mode leak in Reports, and Simple Mode sub-route redirect in `AppLayout.tsx`.
  - **People Ledger Scale Upgrade (10–100+ contacts):** Added persistent **Cards / Compact Table** view toggle, search bar, sort selector, open/settled contact filters, and 25-row pagination in `PeopleLedgerView.tsx`.
- **Verification Baseline:** `npm test` passes cleanly (21 test files, 98 tests, including `fileSaver.test.ts` and `updaterNotice.test.ts`), `npx tsc --noEmit` passes (0 errors), production build (`compile_applet`) & `npm run lint` pass with 0 errors.
- **Completed v2.1.0 Release Prep (Android Keystore Rotation, Minimal Permissions & Remote Notice System):**
  - Removed exposed `android/app/khataghar-release.keystore` and hardcoded `khataghar123` passwords; wired `android/app/build.gradle` and `.github/workflows/android-build.yml` to decode signing keys from GitHub Secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) or ignored local `android/keystore.properties`.
  - Removed unused broad Android media/storage/audio permissions (`READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`, `READ_MEDIA_AUDIO`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `MODIFY_AUDIO_SETTINGS`) from `AndroidManifest.xml` so attachments use Android's on-demand picker without upfront storage prompts.
  - Added `[REINSTALL_REQUIRED]` banner support in `UpdateModal.tsx` + `release.yml`, and built `public/notice.json` + `NoticeModal.tsx` so remote announcements can be published cleanly via GitHub.
- **Completed Android `Downloads/GrowLedger` Native File Saver, Multi-Notice Feedback System & Settings Support Card:**
  - Added native Capacitor plugin `GrowLedgerFilesPlugin.java` + `src/services/fileSaver.ts` saving all Vault Backups (Simple Mode One-Tap, `.khataghar`, `.growledger`, Android background Auto-Backup) and all CSV / Excel / PDF / PNG / Document downloads into **`Downloads/GrowLedger`** (via zero-permission `MediaStore.Downloads` on Android 10+ and `FileProvider` app-Downloads fallback on Android 9), with exact saved-path confirmation toasts (`Saved to Downloads/GrowLedger/<file>`) + optional native Share button, real failure reporting, and `SimpleBackupButton.tsx` `documentFolders` parity.
  - Upgraded `public/notice.json`, `updater.ts` (`extractRemoteNotices`, `fetchPendingRemoteNotices`), and `NoticeModal.tsx` to support backward-compatible multi-notice queues alongside a welcome bug-report / feature-request notice (`v2.1.1-feedback-welcome`).
  - Added `src/config/support.ts` and `FeedbackSupportCard.tsx` in Settings → General with live GitHub Issues reporting plus safe placeholders for Email and Instagram (hidden automatically until replaced with real values).

## Known Issues / Technical Debt
- **People Settlement Edit/Delete Linked Tx Sync (`E5`):** Tracked in `PENDING_FEATURES.md` as gated item `E5` alongside `E6` (WhatsApp-ready plain-text balance summary copy in Contact Details).
- **ESLint warnings:** Existing non-blocking `react-hooks/exhaustive-deps` warnings across legacy views.
- **Gated Features:** Phase E (`E1`–`E6`) & Phase I (`I1`–`I8`) features in `PENDING_FEATURES.md` remain intentionally unimplemented until owner readiness gates are met.

## Next 3 Priorities
1. **Verify GitHub Actions `v2.1.0` Release & Signed APK:** Confirm CI builds the Android APK with the new GitHub Secrets keystore and attaches all platform artifacts cleanly.
2. **Test real Desktop (Linux AppImage / Windows) & Android APK builds:** Verify the new SQLite `meta_json` migration, auto-backup folder writes, People Ledger Table view, and remote notice modal on CachyOS & Android.
3. **Build approved Phase E items (`E2`, `E4`, `E5`, `E6`):** Start any gated item once the owner explicitly says `"start E<n>"`.
