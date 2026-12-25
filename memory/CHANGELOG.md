# Memory Changelog — GrowLedger

## 2026-12-25 — v2.5.0 Stable Release (`beta` → `main`, `versionCode 28`)
- Promoted verified `beta` (`v2.5.0-beta.3`) into `main` cleanly with zero conflicts and synced the full `2.5.0` version matrix (`package.json`, `package-lock.json`, `android/app/build.gradle`, `src/types/updater.ts`, `public/version.json`, `public/notice.json`).
- Updated stable release notes in `.github/workflows/release.yml` covering the 3-Band Bento Dashboard & collapsible studio sidebars, WhatsApp/UPI Udhar & Trip Split Share Cards, 5-second Undo Toast & encrypted vault preferences, and Android 120Hz smoothness / lighter startup.

## 2026-12-24 — Quick Expense Preset Auto-Category Fix (`main` `c280393`)
- Added pure category resolver (`src/domain/presetCategoryResolver.ts`) + unit tests (`src/domain/__tests__/presetCategoryResolver.test.ts`, 4/4 passing) with case-insensitive & singular/plural matching (`hidden`/`income` ignored) and automatic expense category creation with inferred icon/color/essential meta.
- Wired `resolveOrCreateExpenseCategoryId` into `PresetChips.tsx` (`handleQuickExpense`) and `QuickAddModal.tsx` (`ExpensePresetChips` `onSelectPreset`) so quick presets never log as `Uncategorized`.

## 2026-12-21 — Graphify AST Knowledge Graph & Graph-First AGENTS.md Setup
- Added `.graphifyignore` and updated `.gitignore` to track only `graphify-out/GRAPH_REPORT.md` and `graphify-out/graph.json` while keeping `cache/` and interactive HTML local.
- Generated zero-LLM tree-sitter AST knowledge graph using the pre-installed `graphify` (`0.9.132`) CLI with zero app code changes.
- Upgraded `AGENTS.md` with Graph-First low-token navigation rules (`query`, `explain`, `path`, `affected`, `god-nodes`, and `graphify update .`).

## 2026-12-18 — v2.4.2 Notice Card Upgrade & Custom Notification Tone
- Added offline IndexedDB custom notification audio store (`src/services/notificationTone.ts`) supporting `.mp3`/`.wav`/`.ogg`/`.m4a`/`.aac`/`.webm` uploads up to 1.5 MB, 5-second auto-stop preview with `URL.revokeObjectURL` cleanup, synthesized tone fallback, and `Custom Audio` upload/play/remove UI in `NotificationSettingsCard.tsx` protected by `markFilePickerOpened`/`markFilePickerClosed`.
- Added native Android `openNotificationChannelSettings` in `GrowLedgerFilesPlugin.java` and `openAndroidNotificationSoundSettings()` in `src/utils/nativeNotification.ts` so Android users can set system/background ringtones on the `reminders` channel directly from Settings.
- Upgraded `public/notice.json` (`v2.4.2-release`) and `APP_VERSION` fallback (`src/types/updater.ts` `'2.4.2'`), bumped version to `2.4.2` (`versionCode 24`) across `package.json`, `package-lock.json`, `android/app/build.gradle`, and `public/version.json`, and deleted prompt artifact.

## 2026-12-18 — v2.4.1 Desktop CI (macOS & Windows) Lockfile & Workflow Fix
- Regenerated a clean cross-platform `package-lock.json` (`rm -rf node_modules package-lock.json && npm install --no-audit --no-fund`) restoring all `darwin-arm64`, `win32-x64`, and `linux-x64-gnu` binaries for `@rollup/rollup-*` and `@esbuild/*`.
- Updated `.github/workflows/desktop-build.yml` to run `npm ci` on Linux and `npm install --no-audit --no-fund` on macOS and Windows so native desktop Rollup/esbuild binaries always resolve cleanly.
- Verified clean `tsc`, `lint`, `test:node`, and `build` at `2.4.1` (`versionCode 23`) with no `bun.lock`, and deleted prompt artifact.

## 2026-12-18 — v2.4.1 Visual PDF Dark-Mode Fix, Share Card 3x & Vector PDF Hygiene
- Fixed `exportDOMToPDF` (`src/services/export.ts`) so `white-paper` captures switch `data-mode="light"` + `data-theme="pine"` and wait 2 `requestAnimationFrame`s before capture (eliminating dark-card/dark-text clashes), while `screen` dark captures fill seamless `#0a0f0c` pages and `finally` cleanly restores prior DOM attributes.
- Hid interactive controls during visual PDF capture via `.pdf-capturing [data-pdf-hide]` (`src/index.css`, `PnLStatementSection.tsx`), upgraded Household Cash share cards to `pixelRatio: 3` (`WeeklyEnvelopeBar.tsx`), and wrapped Category/Account/Note ledger rows in `pdfSafeText()` inside `exportComprehensiveDossierPDF`.
- Kept version at `2.4.1` (`versionCode 23`), verified clean `tsc`, `lint`, `test:node`, and `build`, and deleted prompt artifact.

## 2026-12-18 — v2.4.1 SVG Charts Mobile-Width Fix, Cleanup & Version Bump
- Added `ResizeObserver` `useContainerWidth` and responsive compact padding/tick cadence to `NetWorthAreaSvgChart` and `CashflowComposedSvgChart` in `src/components/charts/GrowSvgCharts.tsx`, removing `preserveAspectRatio="none"` so mobile and ultrawide chart labels/dots never distort, and hid 2px bar stubs on ₹0 months.
- Deleted stray `bun.lock` from repository root so tooling stays strictly `npm` (`package-lock.json`).
- Bumped version to `2.4.1` (`versionCode 23`) across `package.json`, `package-lock.json`, `android/app/build.gradle`, and `public/version.json`, and deleted prompt artifact.

## 2026-12-18 — v2.4.0 Master Stack Optimization, Custom SVG Charts & Bundle Trim
- Replaced `recharts` with custom interactive theme-synced SVG charts (`src/components/charts/GrowSvgCharts.tsx`: `NetWorthAreaSvgChart`, `CashflowComposedSvgChart`, `CategoryDonutSvgChart`) in `DashboardView.tsx` & `ReportsView.tsx`, uninstalled `recharts`, and removed `vendor-charts` from `vite.config.ts`.
- Trimmed bundled fonts from 632 KB (40+ files) to 5 Latin `.woff2` subsets (`src/styles/fonts.css`, `src/main.tsx`), swapped `html2canvas` for `html-to-image` (`WeeklyEnvelopeBar.tsx`, `export.ts`, `vite.config.ts`), restored lazy loading for `QuickAddModal` (5 sibling files + `<Suspense>`) & dynamic `demoData.ts` imports (`VaultContext.tsx`, `WelcomeLandingView.tsx`), and memoized `VaultContext.Provider` value (`latestActionsRef` + `stableActions` + `useMemo`).
- Verified clean `npm install`, `tsc -b --noEmit`, ESLint (`--max-warnings 0`), Vitest + Node tests, and `npm run build` at `v2.4.0` (`versionCode 22`) and deleted prompt artifact.

## 2026-12-18 — v2.4.0 Daily Speed, Smart Insights, Android Shortcuts & Desktop CI Serialization
- Stopped automatic Web browser `.growledger` downloads on tab close/reload (`autoBackupQueue.ts` `reason === 'manual'` only for fallback; `AppLayout.tsx` runs auto-backup staging & `beforeunload` strictly on Electron/Android) while preserving Desktop & Android auto-backup intact.
- Wired `useSlidingPill` (with `triggerKey` re-measure and 2D `trackVertical` grid support) across all 4 `QuickAddModal.tsx` segmented switchers (`entryMode`, `investSubMode`, `debtSubMode`, `peopleType`), added mobile active-tab `scrollIntoView` centering, unified non-outflow Submit & inline Add/Fill buttons (`bg-pine hover:bg-pine-strong text-on-accent`, `bg-pine-soft text-pine-text` badges), fixed `bg-amber-500/10` in `DueTodayStrip.tsx`, serialized Desktop releases (`publish-desktop-release`), and added `isAllowedBackupFile` rejection in `MergeVaultModal.tsx`.
- Added 4 Android launcher shortcuts (`shortcuts.xml`, `keep.xml`, `shortcutsDeepLink.ts`, `PrivacyContext.tsx`, `AppLayout.tsx`), 1-tap `DueTodayStrip.tsx` (`SimpleHomeView` & `DashboardView`), `MoneyPulseCard.tsx` (`DashboardView` & `ReportsView`), `smartSearch.ts` + live filtered totals (`TransactionsView.tsx`), browser-only `Backup due` badge (`backupFreshness.ts`, `Header.tsx`), kept `v2.4.0` (`versionCode 22`), deleted prompt artifact, and synced memory.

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
