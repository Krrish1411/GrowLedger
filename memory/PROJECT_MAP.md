# Project Map — GrowLedger (KhataGHAR)

## 1. Overview
**GrowLedger** (formerly **KhataGHAR**, v2.2.0) is an offline-first, zero-cloud, **AES-256-GCM** encrypted personal & family wealth ledger. It tracks accounts, daily spending, Udhar (people ledger), investments/SIPs, loans, bills/dues, budgets, goals, encrypted notes, and a split-payload document vault across Web/PWA, Desktop (Electron), and Android (Capacitor).

## 2. Tech Stack
- **UI & Routing:** React 19, TypeScript 5.7, Vite 6, React Router 7 (`HashRouter`), Tailwind CSS 3, Lucide icons, Recharts, bundled `@fontsource` fonts
- **Encryption:** Web Crypto API (`PBKDF2-SHA256` 600,000 iterations + `AES-256-GCM` with 12-byte IVs, SHA-256 legacy decoy fallback)
- **Databases:** Dexie 4 (`KhataGharDB` IndexedDB) on Web/Android; native SQLite (`node:sqlite` / `better-sqlite3` / JSON fallback in `electron/db.cjs`) in WAL mode on Desktop
- **Import / Export:** CSV & Indian UPI SMS parser (`src/services/parser.ts`), Excel (`exceljs`), Vector & Visual PDF (`jspdf`, `jspdf-autotable`, `html2canvas`)
- **Cross-Platform Shells:** PWA (`vite-plugin-pwa`), Electron 44 (`electron/`), Capacitor 8 Android (`android/`, `capacitor.config.ts`)
- **Tooling & CI:** Vitest 3 (`npm test`), ESLint 9 (`npm run lint`), TypeScript (`npx tsc --noEmit`), GitHub Actions (`.github/workflows/`)

## 3. Folder Map
- `src/main.tsx` — App entry; unregisters Service Workers in Capacitor/Electron to prevent stale cache traps, registers PWA SW on HTTP web
- `src/App.tsx` — Provider tree (`ThemeProvider` → `LensProvider` → `AuthProvider` → `PrivacyProvider` → `DialogProvider` → `ToastProvider` → `ConfirmSheetProvider`), lock gate, `HashRouter`, and lazy routes
- `src/config/` — `features.ts` (`P2P_SYNC_ENABLED: false`) and `support.ts` (GitHub Issues URL, Email/Instagram placeholders, strict `https:`/`mailto:` sanitizer)
- `src/context/` — Global state:
  - `AuthContext.tsx`: vault list, demo purge on startup, passwordless auto-open, unlock/migration, failure backoff & `UnlockWaitBanner` timer, auto-lock timers, decoy mode
  - `VaultContext.tsx`: decrypts active vault, syncs derived dues & recurring entries, executes atomic CRUD & double-entry balance updates, goal milestone toasts
  - `LensContext.tsx`: 3 interface modes (`simple`, `essentials`, `pro`)
  - `ThemeContext.tsx`: 3 curated palettes (`pine`, `neel`, `gulal`) + `'custom'` WCAG AA auto-contrast accent engine + `light` / `dark` / `system`
  - `PrivacyContext.tsx`: global number masking (`P` shortcut)
  - `DialogContext.tsx`: app-wide confirmation dialog hook
- `src/store/` — `vaultStore.ts` (`useSyncExternalStore` slice) and `persistence.ts` (`enqueueAtomicPersist` serialized DB transactions)
- `src/db/` — Database layer: `index.ts` (runtime router), `types.ts` (`IDatabase`), `schema.ts` / `indexedDbAdapter.ts` (`KhataGharDB`), `webSqlite.ts` (Web/Android adapter + `.khataghar` snapshot export/import), `sqliteElectronAdapter.ts` (Electron IPC adapter), `deviceKey.ts` (device-bound AES-GCM key)
- `src/domain/` — Pure, unit-tested business logic (`__tests__/` with `node:test` + Vitest suites):
  - `ledger.ts` (double-entry transaction/transfer/asset/loan/people math), `moneyEngine.ts` (net worth, `pureDebtTotal` vs `reservedTotal`, spendable cash, ratios, charts), `casioCalc.ts` (12-digit desk calculator engine with M+/M-/MR/MC, GT, MU, unlimited Check & Correct history), `accountLifecycle.ts` (account `displayOrder`, 3-option deletion plan, auto-backup retention clamping), `dues.ts`, `recurring.ts`, `xirr.ts`, `fx.ts`, `validators.ts`, `householdCash.ts`, `householdPrefs.ts`, `envelope.ts`, `expensePresets.ts`
- `src/services/` — Core engines: `crypto.ts`, `storage.ts` (vault CRUD, fast-path 600k migration, decoy blob, password change, merged vault sync), `backup.ts` (encrypted `.growledger`/`.khata` & plain `.khataghar`), `fileSaver.ts` (cross-platform Web/Android `Downloads/GrowLedger` saver & toast/share helper), `export.ts` (CSV, multi-sheet XLSX, vector PDF, `exportDOMToPDF`), `parser.ts` (CSV & UPI SMS), `updater.ts` (GitHub releases + `version.json` + multi-notice parser), `insights.ts`, `ratios.ts`, `demoData.ts`, `shortcuts.ts`
- `src/views/` — All 18 routes:
  - `/` (`SimpleHomeView` in Simple lens; `DashboardView` in Essentials/Pro)
  - `/accounts` (`AccountsView` with drag-and-drop reorder, View Entries drill-down & `DeleteAccountModal`), `/transactions` (`TransactionsView` with URL filter sync & highlight scroll), `/people` (`PeopleLedgerView` with Cards/Table mode & pagination), `/plans` (`PlansView`), `/budgets` (`BudgetsGoalsView`)
  - `/assets` (`AssetsLiabilitiesView` with tab deep-links & SIP/EMI Calculator CTAs), `/reports` (`ReportsView` 5-tab visual KPI & color-coded Ratio tile hub), `/calculators` (`CalculatorsView` **Calculator & Tools** with 12-digit tape + 6 financial calculators & URL params), `/health-score` (`HealthScoreView`), `/monthly-review` (`MonthlyReviewView`)
  - `/notes` (`NotesView`), `/import` (`ImportView`), `/documents` (`DocumentsView`), `/family` (`FamilyOverviewView`), `/settings` (`SettingsView` including Security Spec popup, Welcome Page preview & custom theme picker), `/security-privacy` (`SecurityPrivacyView`)
- `src/components/` — Domain UI folders: `accounts/` (`AccountModal`, `DeleteAccountModal`), `assets/`, `budgets/`, `categories/`, `charts/`, `common/`, `documents/` (Google Drive desktop UI + Android File Manager UI), `household/` (Simple Mode cards/sheets), `import/`, `layout/` (`AppLayout`, `Header`, `Sidebar`, `BottomNav`), `liabilities/`, `people/`, `reports/`, `security/`, `settings/`, `transactions/`, `vault/`, `welcome/`
- `src/hooks/` — `useDriveShortcuts.ts`, `useHighlightNavigation.ts`, `usePWAInstall.ts`
- `src/i18n/simple.ts` — Simple Mode translations (`en`, `hi`, `gu`)
- `src/ui/` — Shared primitives (`CommandPalette`, `ConfirmSheet`, `ErrorBoundary`, `Skeleton`, `SuccessTick`, `Toast`)
- `src/utils/` — Pure helpers (`themeColor.ts`, `dates.ts`, `pdfText.ts`, `passwordless.ts`, `passwordStrength.ts`, `runtime.ts`, `formatters.ts`, `mathEval.ts`, `categories.ts`, `compression.ts`, `imageCompressor.ts`, `markdown.tsx`, `native.ts`, `nativeNotification.ts`, `haptics.ts`, `mobileBridge.ts`, `financials.ts`, `scrollLock.ts`, `cn.ts`) & `__tests__/`
- `electron/` — Desktop main process (`main.cjs` with configurable auto-backup pruning), IPC preload (`preload.cjs`), native SQLite engine (`db.cjs` with `meta_json` & WAL backup/restore)
- `android/` — Capacitor Android Gradle project (`com.khataghar.app`, minimal on-demand permissions, `GrowLedgerFilesPlugin.java` native `Downloads/GrowLedger` saver, `pruneAutoBackups`, & `ACTION_SEND` sharer, GitHub-Secrets release signing)
- `public/` — Static assets, `version.json`, and `notice.json` (remote read-only announcement banner config)
- `.github/workflows/` — `ci.yml` (tsc, lint, vitest, build, GitHub Pages), `desktop-build.yml`, `android-build.yml`, `release.yml`, `dependency-review.yml`

## 4. End-to-End Data & Storage Flows
1. **Startup & Unlock Flow:** `App.tsx` → `AuthContext` purges `isDemo` vaults → checks `shouldAutoOpen()` for `passwordless` vaults → otherwise shows `LockScreen` (+ `UnlockWaitBanner` if delayed) → `autoMigrateVaultTo600k()` fast-paths modern 600k vaults and silently upgrades legacy 250k vaults → `VaultContext` decrypts all records (including `household_prefs`) and keeps `document` metadata separate from `doc_payload` binaries.
2. **Ledger Write Flow:** UI modal → `VaultContext` applies pure `domain/ledger.ts` mutation → updates React state + synchronous refs → encrypts dirty records with `AES-256-GCM` and writes via `storage.ts` / `enqueueAtomicPersist()` to `db` (`SqliteElectronAdapter` on Desktop, `WebSqliteAdapter` → `KhataGharDB` IndexedDB on Web/Android).
3. **Auto-Backup & Native Bridges:** `AppLayout` prepares an encrypted `.growledger` snapshot using `sessionKey` (including `documentFolders` and `householdPrefs`); on Electron close it writes via `electronAPI.system.saveAutoBackup` (path-hardened, keeps configurable `5–30`, default `10` in `Documents/GrowLedger Backups`), on Android it triggers on `appStateChange` into `Downloads/GrowLedger` (with plaintext signature deduplication, in-place same-day replacement, & retention pruning), and on Web it downloads on `pagehide` if enabled.
4. **Update & Notice Check Flow:** `AppLayout` runs `checkDailyUpdate()` once per 24h (auto-enabled on packaged native apps) → queries GitHub Releases API (`api.github.com`) with fallback to `raw.githubusercontent.com/.../public/version.json`; `fetchPendingRemoteNotices()` runs on first open and every 6h across Web, PWA, Desktop, and Android against `raw.githubusercontent.com/.../public/notice.json` and displays pending notices in `NoticeModal` queued one at a time by priority, while Settings → General permanently renders `FeedbackSupportCard`.
5. **Non-Sensitive Browser `localStorage` Keys:** UI preferences only (theme/palette/custom hex, active lens, `growledger_last_account_id`, `growledger_auto_backup_max_files`, `growledger_people_view_mode`, `khataghar_calc_state_v1`, starred docs, notification toggle/tone, auto-backup toggle, update/notice check timestamps & dismissed notice IDs, goal milestone toast history, and 15m TTL unlock failure counters). **Never** stores vault passwords, keys, or financial records.
