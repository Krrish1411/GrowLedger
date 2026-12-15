# Project State — GrowLedger

**Last Updated:** 2026-12-15
**Version:** `2.2.0` | **Branch:** `main` | **Release Tag:** `v2.2.0`

## Current Status (Done)
- Rebranded to **GrowLedger v2.0.0** (*Count it. Grow it.*) with Calm Money UI, Simple/Essentials/Pro lenses, `Ctrl+K` command palette, auto-backup on close, and 3-step onboarding tour.
- Completed **Simple Mode & Polish (v2.1.0)**: Household Cash, weekly envelope, `en`/`hi`/`gu` translations in encrypted `household_prefs`, mobile drawer/touch targets, ledger pagination, Phase A unlock backoff, Phase B platform updater, Phase C passwordless vaults, Phase D PDF/import hardening, full security & CA accounting audit, People Ledger Table view & 25-row pagination, rotated GitHub-Secrets Android signing key, minimal Android permissions, and `Downloads/GrowLedger` native `GrowLedgerFilesPlugin` + multi-notice feedback support.
- Completed **v2.2.0 Usability, Casio MJ-12D, Dashboard, Reports, Custom Themes & Release Fixes**:
  - **Zero-Reload Navigation & Clean Chrome:** Permanently mounted shell (`AppLayout.tsx`) + route preloading (`App.tsx`) remove blank flashes on Sidebar switches; Security Spec moved into a Settings popup (`SettingsView.tsx`), Security & Lock removed from `Sidebar.tsx`, and desktop keyboard shortcut banners hidden on touch/mobile viewports (`isTouchOrMobileViewport` in `runtime.ts`).
  - **Casio MJ-12D 12-Digit Desk Calculator (`src/domain/casioCalc.ts`, `CalculatorsView.tsx`):** Full `M+`, `M-`, `MR`, `MC`, `GT`, `MU`, 150-step `CHK ▲/▼` & `CRT` inline recalculation, `+/-`, `00`, `%`, `AC`, `C/⌫`, desktop keyboard shortcuts, and 1-tap clipboard copy on LCD total, tape steps, and history rows.
  - **Dashboard & Household Cash Accuracy (`moneyEngine.ts`, `DashboardView.tsx`, `HouseholdCashCard.tsx`, `CountCashSheet.tsx`):** Separated `pureDebtTotal` from `reservedTotal` (*Holding for Others*) on Net Worth breakdown, surfaced People Ledger & Settlement entries in Recent Entries (fixing false empty state), rendered `HouseholdCashCard` unconditionally on Dashboard with 1-tap **Log Spend**, and added explicit *Set as Starting Cash Balance* vs *Record as Cash Added* prompt when counting from `₹0`.
  - **Accounts Lifecycle, Modal Cleanup & QuickAdd Memory (`accountLifecycle.ts`, `AccountModal.tsx`, `DeleteAccountModal.tsx`, `AccountsView.tsx`, `QuickAddModal.tsx`):** Sorted accounts by `displayOrder` everywhere, added UI Move Earlier/Later reordering, added 3-option Delete Account wizard (Preserve default / 1-click Move to existing or inline new account / Delete All), hid Bank/Last-4 fields on `cash` accounts, collapsed secondary options in `AccountModal`, and persisted `growledger_last_account_id` across all `QuickAddModal` save modes.
  - **Editorial Reports Hub & WCAG AA Custom Color Theme (`ReportsView.tsx`, `themeColor.ts`, `ThemeContext.tsx`, `SettingsView.tsx`):** Redesigned Reports into 5 clean editorial tabs (`P&L Statement`, `Overview & Runway`, `Cashflow & Mix`, `16 Ratios & Insights`, `Retrospective Audit`) preserving CSV/XLSX/PDF exports; added 4th `'custom'` accent color picker with swatches, hex input, and Light/Dark auto-contrast engine.
  - **Auto-Backup Retention, Native Share, Universal Notices & Linux Links (`accountLifecycle.ts`, `UniversalBackupCard.tsx`, `electron/main.cjs`, `GrowLedgerFilesPlugin.java`, `SimpleBackupButton.tsx`, `updater.ts`, `UpdateModal.tsx`, `WelcomeLandingView.tsx`, `WelcomeModal.tsx`):** Added configurable retention (`5–30`, default `10`) across Electron & Android `Downloads/GrowLedger`, Share Sheet continuity on `SimpleBackupButton`, universal first-open `notice.json` checks, upgraded 3-step Welcome Tour with **Set up Household Cash & Start**, and fixed broken Linux `.AppImage` (`x86_64`) / `.deb` (`amd64`) / `.tar.gz` (`x64`) download links + header overflow on `WelcomeLandingView`.
- **Verification Baseline:** `10/10` `node:test` specs + `21` Vitest files (`98/98` tests) pass, `npm run build` (`tsc -b && vite build`) & `npm run lint` pass with `0` errors, and headless Chromium desktop/mobile verification passed with `0` console errors.

## Known Issues / Technical Debt
- **People Settlement Edit/Delete Linked Tx Sync (`E5`):** Tracked in `PENDING_FEATURES.md` as gated item `E5` alongside `E6` (WhatsApp-ready plain-text balance summary copy in Contact Details).
- **ESLint warnings:** Existing non-blocking `react-hooks/exhaustive-deps` warnings across legacy views.
- **Gated Features:** Phase E (`E1`–`E6`) & Phase I (`I1`–`I8`) features in `PENDING_FEATURES.md` remain intentionally unimplemented until owner readiness gates are met.

## Next 3 Priorities
1. **Verify GitHub Actions `v2.2.0` Release Artifacts:** Confirm Linux `.AppImage`/`.deb`/`.tar.gz`, Windows `.exe`, macOS `.dmg`, and signed Android APK upload cleanly under tag `v2.2.0`.
2. **Test Native Desktop (CachyOS Linux) & Android APK Continuity:** Verify `Downloads/GrowLedger` auto-pruning (`5–30` limit), native Share button, Casio MJ-12D copy, and pre-v2.1.0 reinstall banner on real hardware.
3. **Build approved Phase E items (`E2`, `E4`, `E5`, `E6`):** Start any gated item once the owner explicitly says `"start E<n>"`.
