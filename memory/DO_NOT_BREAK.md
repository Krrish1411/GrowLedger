# Do Not Break — GrowLedger Invariants & Working Features

## 1. Zero-Cloud, Privacy & Cryptography Rules
- **No external network calls except updates (`index.html`, `src/services/updater.ts`):** CSP `connect-src` allows only `'self'`, `https://api.github.com`, and `https://raw.githubusercontent.com`. Plaintext financial data must never leave the device or be written unencrypted to `localStorage`/disk.
- **P2P relay sync stays disabled (`src/config/features.ts`):** `P2P_SYNC_ENABLED` must remain `false`; never re-add sync triggers to `LockScreen`.
- **PBKDF2 & AES-256-GCM (`src/services/crypto.ts`, `src/services/storage.ts`):**
  - New vaults & backups derive keys with `600,000` PBKDF2-SHA256 iterations (`DEFAULT_PBKDF2_ITERATIONS`) and encrypt with `AES-256-GCM` + random 12-byte IVs.
  - Legacy `250,000`-iteration vaults (`LEGACY_PBKDF2_ITERATIONS`) must continue auto-migrating seamlessly on unlock via `autoMigrateVaultTo600k`.
  - Do **not** rename IndexedDB database `KhataGharDB` or break `.khata` / `.khataghar` / `KhataGhar` backup compatibility.
- **Two-tier document payload isolation (`src/types/index.ts`, `src/context/VaultContext.tsx`):** Heavy file binaries stay in `doc_payload` (lazy-loaded on preview), separate from lightweight `DocumentRecord` metadata, keeping vault unlock fast and RAM low.

## 2. Unlock, Passwordless Vaults & Backup Security
- **Unlock timing & backoff (`src/context/AuthContext.tsx`, `src/utils/passwordStrength.ts`, `src/components/security/UnlockWaitBanner.tsx`):**
  - A correct password must **never** be delayed before checking.
  - Wrong-password backoff runs *after* failure starting at attempt 5 (`2s, 4s, 8s, 16s`, capped at `30s`), resets on success or after 15-minute TTL, enforces single-flight locking (`isUnlockingRef`), and displays the live `UnlockWaitBanner` countdown.
- **Passwordless vaults (Phase C — `AuthContext.tsx`, `LockScreen.tsx`, `Header.tsx`, `FamilyOverviewView.tsx`, `PasswordProtectionCard.tsx`, `OnboardingModal.tsx`):**
  - Optional "Skip password" checkbox uses `PASSWORDLESS_SECRET` (`passwordless: true`).
  - Auto-opens once at startup (`shouldAutoOpen`), skips auto-lock timers/tab-lock/decoy checks/failure backoff, supports manual locking to return to `LockScreen` (suppressing immediate auto-reopen until next startup), unlocks on `LockScreen` or switches in `Header` / `FamilyOverviewView` / merged vault modals in 1 click without a password prompt, and supports adding or removing a password in Settings (`PasswordProtectionCard`).
  - Backup export of a passwordless vault **must** prompt for a real passphrase, and `importVaultEncrypted` must always restore vaults with `passwordless: false`.
- **Encrypted & Portable Backups & Exports (`src/services/backup.ts`, `src/services/fileSaver.ts`, `GrowLedgerFilesPlugin.java`, `src/services/export.ts`, `src/domain/accountLifecycle.ts`):**
  - Backup headers store `iterations: 600000` and restore both 600k and legacy backups that omit `header.iterations`.
  - Auto-backup retention (`5–30`, default `10`) is configurable in Settings (`growledger_auto_backup_max_files`) and auto-pruned natively on Desktop (Electron `Documents/GrowLedger Backups`) and Android (`Downloads/GrowLedger` via `GrowLedgerFilesPlugin.pruneAutoBackups`).
  - Auto-backup on close (`AppLayout.tsx`) encrypts with the in-memory `sessionKey` (never plaintext), skips demo vaults, and on Android uses plaintext signature deduplication + `replaceExisting: true`.
  - On Capacitor Android, all backups and CSV/XLSX/PDF/PNG/Document exports must save through `saveAppFile()` → `GrowLedgerFilesPlugin` into `Downloads/GrowLedger` (`application/octet-stream` forced for `.khataghar`/`.growledger`), update backup timestamps and show the exact path toast + Share action **only** after write success.

## 3. Double-Entry Ledger, Financial Math & Demo Isolation
- **Atomic ledger math (`src/domain/ledger.ts`, `src/context/VaultContext.tsx`, `src/domain/accountLifecycle.ts`):**
  - Adding, editing, deleting, or bulk-importing transactions, transfers, asset purchases/sales/dividends, loan paydowns/disbursements, and People Ledger principal/settlements must update linked accounts, asset tranches, liabilities, and `balanceAsOfDate` atomically with `round2` precision.
  - Deleting an account (`DeleteAccountModal.tsx`, `buildAccountDeletionPlan`) must default to **Preserve** entries, support **1-Click Move** (existing or inline new account), or cleanly delete linked records on explicit **Delete All**.
  - Deleting people entries or transactions must cleanly reverse linked account balance changes.
- **Single source of truth (`src/domain/moneyEngine.ts`, `src/services/ratios.ts`, `src/services/insights.ts`, `src/views/ReportsView.tsx`):**
  - Accounts with `isVisibleOnDashboard === false` still count toward Net Worth and Debt; Reports Net Worth must match Dashboard via `computeDerivedFinancials`.
  - Keep `pureDebtTotal` strictly separate from `reservedTotal` (*Holding for Others*) on Dashboard Net Worth breakdowns so custodian funds never show as personal debt or personal wealth.
  - Credit card balances store debt properly; overdrafts count as debt; operating income/expense excludes transfers, investments, asset sales, debt paydowns, and `people_settlement`.
  - Group Split (`QuickAddModal.tsx`) debits the payer's bank account strictly once (`myShare` in expense + friends' shares in `addPeopleEntry`), never double-debiting `totalBill`.
  - Deleting split transactions (`ledger.ts`, `VaultContext.tsx`) must reverse split-level `linkedAssetId` and `linkedLiabilityId` balances synchronously.
- **Auto-syncing dues & recurring (`src/domain/dues.ts`, `src/domain/recurring.ts`):** Loans with EMIs, documents with expiry dates, and open IOUs with due dates auto-sync into `PlannedExpense`, update `dueDate` on change, and auto-close when paid off or settled; IOU dues never subtract from `availableToSpend`.
- **Demo sandbox isolation (`AuthContext.tsx`, `VaultContext.tsx`, `WelcomeLandingView.tsx`):** `isDemo` vaults are created passwordless (`passwordless: true`, excluded from startup `shouldAutoOpen`) so locking or switching back to Demo never prompts for a password, allow live interactive edits, and purge automatically on browser refresh/startup/exit without affecting real vaults.

## 4. Working UI Flows & Features Across Lenses
- **Simple Mode & Household Cash (`SimpleHomeView.tsx`, `src/components/household/*`, `src/i18n/simple.ts`, `AppLayout.tsx`):**
  - Switching into Simple Mode from any sub-route must auto-redirect to `/` so users are never stranded without navigation chrome.
  - `HouseholdCashCard` renders unconditionally on Dashboard (with quick **Log Spend** action) as well as Simple Mode; `CountCashSheet` from `₹0` must prompt *Set as Starting Cash Balance* vs *Record as Cash Added*.
  - Household Cash box setup, Expense/Received quick buttons, `CountCashSheet` balance reconciliation, weekly envelope bar (showing "last day of the week" on Sunday, never `0 days left`), reorderable expense presets, today's entries with undo, 2+ day count nudge, `en`/`hi`/`gu` translations persisted in encrypted `household_prefs` vault record (loaded on `unlockVault()`), and 1-tap encrypted backup/share (`SimpleBackupButton` supporting native Share Sheet).
- **People Ledger Scale View (`src/views/PeopleLedgerView.tsx`):**
  - Persistent **Cards | Table** view toggle (`growledger_people_view_mode`), search, sort, open/settled contact filters, and 25/page pagination for Active Entries and Contacts.
- **Essentials & Pro Tools:**
  - Global `+ Quick Add` (`QuickAddModal`) with inline math (`mathEval.ts`) and persisted `growledger_last_account_id` across all save modes, `AccountModal` hiding bank fields for `cash` accounts, `displayOrder` account sorting + drag-and-drop reordering in `AccountsView`, `DeleteAccountModal` omitting the preserve-vs-delete strategy picker when `totalLinkedCount === 0`, `Ctrl+K` `CommandPalette` (with highlight navigation), Privacy Shield (`P`), 3 presets + `'custom'` WCAG AA auto-contrast theme (`ThemeContext.tsx`, `themeColor.ts`) + Light/Dark mode, `TransactionsView` paginated at `100` rows with "Load more" and URL filter sync (`accountId`, `categoryId`, `range`), persistent `CalculatorsView` (**Calculator & Tools** 12-digit tape with unlimited Check & Correct history + 6 financial calculators + URL deep-linking), visual 5-tab `ReportsView` (KPI delta cards, runway cards, and color-coded Ratio diagnostic tiles), encrypted `NotesView`, `DocumentsView` (Drive + Android File Manager views with marquee/clipboard/shortcuts), and `FamilyOverviewView` merged vaults.
- **Cross-View Highlight Navigation, Welcome Preview & Native LockScreen Scaling (`useHighlightNavigation.ts`, `AuthContext.tsx`, `LockScreen.tsx`):**
  - Navigating with `{ state: { highlightId } }` must scroll to the visible matching `[data-record-id]` element (`getClientRects().length > 0` preference for responsive desktop/mobile views), switch tabs/pages or reset filters when needed, and clear the one-shot route state cleanly.
  - Unlocked users opening `WelcomeLandingView` via Settings preview (`openWelcomePage`) must stay unlocked and return via `closeWelcomePage()`; `LockScreen` uses native proportional Tailwind classes (never CSS `zoom`).
- **Fixed Sidebar, Native Document Scroll & Crore Responsive Containment (`Sidebar.tsx`, `AppLayout.tsx`, `index.css`, `Button.tsx`):**
  - `Sidebar` must remain `fixed inset-y-0 left-0` with `md:pl-64` on `AppLayout` so scrolling long views (`Dashboard`, `Reports`, `Settings`) never shifts the sidebar or introduces nested-scroll jitter (`/notes` and `/documents` canvas routes preserve `h-[100dvh] overflow-hidden`); keep `.gl-page-enter` animation and top scroll reset on navigation.
  - Preserve `.num-hero`, `.num-kpi`, `.num-card` fluid clamping, `min-w-0` card guards, and wrapping `Button`/tab styles across `360px`+ mobile screens so Crore-scale figures and Settings/Reports controls never overflow horizontally (`scrollWidth <= innerWidth`).
- **Statement Import (`src/views/ImportView.tsx`, `src/services/parser.ts`, `src/utils/dates.ts`):**
  - Account selection stays synced and displayed on the review screen.
  - `parseStatementDate` strictly rejects impossible dates (e.g. `31/11/26`, `29/02/25`) and flags/skips invalid rows instead of coercing them.
- **PDF, CSV & Excel Exports (`src/services/export.ts`, `src/components/reports/PnLStatementSection.tsx`, `src/utils/pdfText.ts`, `src/index.css`):**
  - All CSV exports neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
  - Vector PDFs sanitize all text and `autoTable` cells with `pdfSafeText` so `₹` and Unicode glyphs never render garbled.
  - Visual PDFs (`exportDOMToPDF`) capture `[data-pdf-block]` blocks individually with `.pdf-capturing` unclip rules so cards aren't cut across page breaks or clipped by `.truncate`.

## 5. Cross-Platform & Governance Rules
- **Native Service Worker cleanup (`src/main.tsx`):** Never enable PWA Service Worker inside Capacitor Android or Electron Desktop (must unregister SW & clear caches to avoid stale bundle traps).
- **Platform-aware UI, Updater & Remote Notices (`src/utils/runtime.ts`, `src/components/layout/Sidebar.tsx`, `src/services/updater.ts`, `NoticeModal.tsx`, `UpdateModal.tsx`, `WelcomeLandingView.tsx`, `public/notice.json`):**
  - Hide "Install Offline App" when `isNativeApp()` is true, and hide desktop keyboard shortcut hints when `isTouchOrMobileViewport()` is true.
  - Default daily update checks to ON for packaged native apps (`isPackagedNativeApp()`), matching `APP_VERSION` (`2.2.0`).
  - `UpdateModal.tsx` renders all Linux formats (`.AppImage`, `.deb`, `.tar.gz`) cleanly and shows the reinstall warning banner whenever `requiresReinstall` / `[REINSTALL_REQUIRED]` is present; `WelcomeLandingView` resolves live GitHub asset links via `fetchRemoteVersionInfo()` with safe `releases/latest` fallback.
  - `fetchPendingRemoteNotices()` / `extractRemoteNotices()` fetches `raw.githubusercontent.com/.../public/notice.json` across Web, PWA, Desktop, and Android on first open and every 6h (read-only, zero user data), keeps root-level notice fields for older clients alongside `notices[]`, restricts all notice & `FeedbackSupportCard` CTAs via `sanitizeExternalActionUrl` to `https://` / `mailto:`, and persists dismissed notice IDs in `growledger_dismissed_notice_ids`.
- **Android Keystore & Minimal Permissions (`android/app/build.gradle`, `AndroidManifest.xml`, `.github/workflows/android-build.yml`, `.gitignore`):**
  - Never commit `.keystore`/`.jks`/`keystore.properties` or hardcoded signing passwords; CI signs exclusively via GitHub Secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) and cleans temporary keystore files (`if: always()`).
  - Never re-add broad gallery/storage/media permissions (`READ_MEDIA_*`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `MODIFY_AUDIO_SETTINGS`); attachments must use Android's on-demand OS picker.
- **Electron security, SQLite metadata & RAM guards (`electron/main.cjs`, `electron/db.cjs`, `src/db/sqliteElectronAdapter.ts`):** `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`, single-instance lock, external links restricted to `https://` / `mailto:`, `save-auto-backup` path containment inside `Documents/GrowLedger Backups`, `meta_json` persistence for all optional `VaultMeta` fields, and WAL checkpoint/cleanup on backup export/import.
- **Document & Markdown XSS guards (`DocumentDetailModal.tsx`, `markdown.tsx`, `capacitor.config.ts`):** Never use `document.write()` for document preview, restrict Markdown links to `https:`/`http:`/`mailto:`, and keep Android `allowMixedContent: false`.
- **Gated Future Features (`PENDING_FEATURES.md`):** Never build gated Phase I (`I1`–`I8`) or Phase E (`E1`–`E4`) features unless the owner explicitly approves them.
