# Memory Changelog — GrowLedger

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

## 2026-12-15 — Fixed Sidebar Scroll, Route Transitions, Mobile Wrapping & Crore-Scale Numeric Containment
- Fixed long-page scroll jitter and shifting sidebar (`Sidebar.tsx`, `AppLayout.tsx`, `Header.tsx`, `index.css`) by pinning the sidebar (`fixed inset-y-0 left-0`), shifting desktop views via `md:pl-64` on native document scroll (keeping canvas workspaces `100dvh`), resetting scroll to top on navigation, and adding the `250ms` `.gl-page-enter` entrance transition.
- Fixed mobile button, badge, and tab clipping on `360px`+ viewports across `Button.tsx`, `SettingsView.tsx`, all Settings cards (`UniversalBackupCard`, `FeedbackSupportCard`, `SupportSettingsCard`, `NotificationSettingsCard`, `UpdateSettingsCard`, `StorageDiagnosticsCard`), `ReportsView.tsx`, and `HealthScoreView.tsx`.
- Added responsive `.num-hero`/`.num-kpi`/`.num-card` fluid clamping, `min-w-0 overflow-hidden` card guards, and mobile-first grids across all money views (`DashboardView`, `SimpleHomeView`, `HouseholdCashCard`, `AccountsView`, `AssetsLiabilitiesView`, `TransactionsView`, `PeopleLedgerView`, `BudgetsGoalsView`, `PlansView`, `FamilyOverviewView`, `MonthlyReviewView`, `CalculatorsView`, `PnLStatementSection`, `ReportsView`) — verified across `360px`–`1440px` in headless Chromium (`0` overflows, `98/98` tests).

## 2026-12-15 — Release v2.2.0: Casio MJ-12D, Zero-Reload Navigation, Editorial Reports, Custom Themes & Linux Fixes
- Upgraded `CalculatorsView` to a full 12-digit **Casio MJ-12D** engine (`src/domain/casioCalc.ts` with `M+/M-/MR/MC`, `GT`, `MU`, 150-step `CHK/CRT` tape, keyboard shortcuts, and 1-tap copy everywhere); fixed Sidebar blank-screen navigation via permanently mounted shell + route preloading; moved Security Architecture into Settings; and hid desktop shortcut panels on touch/mobile viewports.
- Fixed Dashboard Net Worth holding math (`pureDebtTotal` vs `reservedTotal`), People Recent Entries display, unconditional `HouseholdCashCard` + Log Spend, zero-start `CountCashSheet` Starting Balance prompt, `AccountModal` cash field hiding + progressive disclosure, account reordering + 3-option `DeleteAccountModal`, and `QuickAddModal` last-account persistence.
- Redesigned `ReportsView` into 5 editorial tabs; added WCAG AA `'custom'` accent color picker (`src/utils/themeColor.ts`); added configurable Auto-Backup retention (`5–30`, default `10`) across Electron & Android `Downloads/GrowLedger` with native Share continuity; fixed Linux `.AppImage`/`.deb`/`.tar.gz` download links & Welcome header overflow; bumped to `v2.2.0` (`10/10` node tests, `98/98` Vitest, Playwright verified).

## 2026-12-15 — Android `Downloads/GrowLedger` Native Saver, Multi-Notice Feedback & Settings Contact Card
- Built `GrowLedgerFilesPlugin.java` + `src/services/fileSaver.ts` so all Android backups (manual, One-Tap Simple Mode, Auto-Backup) and all CSV/XLSX/PDF/PNG/Document exports write reliably into `Downloads/GrowLedger` without broad storage permissions, displaying the exact path toast + Share button only on real write success (also fixed `SimpleBackupButton` `documentFolders` omission and Android Auto-Backup same-day deduplication).
- Upgraded `updater.ts`, `NoticeModal.tsx`, and `public/notice.json` for backward-compatible multi-notice queues (`notices[]` + legacy root notice) and added `v2.1.1-feedback-welcome` inviting bug reports and feature requests.
- Added `src/config/support.ts` and `FeedbackSupportCard.tsx` inside Settings → General with live GitHub Issues links and sanitized optional Email/Instagram placeholders, plus unit tests in `fileSaver.test.ts` and `updaterNotice.test.ts` (21 files, 98/98 tests passing).

## 2026-12-15 — Release v2.1.0: Secure Android Signing, Minimal Permissions & Remote Notice System
- Removed committed `android/app/khataghar-release.keystore` & hardcoded passwords; configured `android/app/build.gradle`, `.gitignore`, and `.github/workflows/android-build.yml` to sign releases from GitHub Secrets (`ANDROID_KEYSTORE_*`), and removed broad Android storage/media permissions (`READ_MEDIA_*`, `EXTERNAL_STORAGE`, `MODIFY_AUDIO_SETTINGS`) from `AndroidManifest.xml`.
- Added read-only remote announcement support (`public/notice.json`, `NoticeModal.tsx`, `fetchPendingRemoteNotice`/`shouldShowRemoteNotice` in `updater.ts`) with one-time ID dismissal and `[REINSTALL_REQUIRED]` banner support in `UpdateModal.tsx`, plus tests in `updaterNotice.test.ts`.
- Bumped version to `2.1.0` (`package.json`, `build.gradle` `versionCode 8`, `public/version.json`, `updater.ts`), updated `.github/workflows/release.yml` & `CHANGELOG.md` with uninstall/reinstall instructions and full post-v2.0.0 release notes.

## 2026-12-14 — Queued E5 & E6 UX Wins in PENDING_FEATURES.md
- Added gated items **E5** (syncing People settlement edits/deletes back to linked `people_settlement` history rows) and **E6** (1-tap WhatsApp-ready plain-text balance summary copy inside Contact Details) to `PENDING_FEATURES.md`.
- Synced `memory/STATE.md` with the updated Phase E (`E1`–`E6`) roadmap.

## 2026-12-14 — Full A-to-Z Audit, Security/CA Accounting Fixes & People Ledger Table View
- Fixed critical security, desktop, and performance issues: neutralized `DocumentDetailModal` preview XSS, `markdown.tsx` `javascript:` links, CSV formula injection, Electron backup path traversal, Android `allowMixedContent`, Electron SQLite `meta_json` + WAL backup/restore, `updater.ts` Linux AppImage detection, backup `documentFolders`/`household_prefs` parity, and cut 600k vault unlock time ~50%.
- Fixed CA accounting & UI bugs across `QuickAddModal` (Group Split double-debit), `moneyEngine.ts` (IOU spendable exclusion & active-month average), `dues.ts` (auto-close paid EMIs/IOUs), `ledger.ts`/`VaultContext.tsx` (split asset/liability reversal), `ratios.ts` (multi-month DTI & credit card debt), `ReportsView.tsx`/`PnLStatementSection.tsx` (unified Net Worth, operating-only P&L, Q1 prior-quarter, Privacy Mode), `DashboardView.tsx`, and `AppLayout.tsx` (Simple Mode sub-route redirect).
- Upgraded `PeopleLedgerView.tsx` for 10–100+ contacts with a persistent **Cards | Table** view switcher, search, sort, balance filters, and 25/page pagination; added 6 unit tests in `auditFixes.test.ts` (85/85 passing) and verified live in desktop + mobile headless Chromium.
