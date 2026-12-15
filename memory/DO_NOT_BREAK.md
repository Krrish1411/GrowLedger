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
- **Passwordless vaults (Phase C — `AuthContext.tsx`, `PasswordProtectionCard.tsx`, `OnboardingModal.tsx`, `Header.tsx`):**
  - Optional "Skip password" checkbox uses `PASSWORDLESS_SECRET` (`passwordless: true`).
  - Auto-opens once at startup (`shouldAutoOpen`), hides Header Lock Vault button, skips auto-lock timers/tab-lock/decoy checks/failure backoff, and supports adding or removing a password in Settings (`PasswordProtectionCard`).
  - Backup export of a passwordless vault **must** prompt for a real passphrase, and `importVaultEncrypted` must always restore vaults with `passwordless: false`.
- **Encrypted & Portable Backups & Exports (`src/services/backup.ts`, `src/services/fileSaver.ts`, `GrowLedgerFilesPlugin.java`, `src/services/export.ts`):**
  - Backup headers store `iterations: 600000` and restore both 600k and legacy backups that omit `header.iterations`.
  - Auto-backup on close (`AppLayout.tsx`) encrypts with the in-memory `sessionKey` (never plaintext), skips demo vaults, and on Android uses plaintext signature deduplication + `replaceExisting: true`.
  - On Capacitor Android, all backups and CSV/XLSX/PDF/PNG/Document exports must save through `saveAppFile()` → `GrowLedgerFilesPlugin` into `Downloads/GrowLedger` (`application/octet-stream` forced for `.khataghar`/`.growledger`), update backup timestamps and show the exact path toast + Share action **only** after write success.

## 3. Double-Entry Ledger, Financial Math & Demo Isolation
- **Atomic ledger math (`src/domain/ledger.ts`, `src/context/VaultContext.tsx`):**
  - Adding, editing, deleting, or bulk-importing transactions, transfers, asset purchases/sales/dividends, loan paydowns/disbursements, and People Ledger principal/settlements must update linked accounts, asset tranches, liabilities, and `balanceAsOfDate` atomically with `round2` precision.
  - Deleting people entries or transactions must cleanly reverse linked account balance changes.
- **Single source of truth (`src/domain/moneyEngine.ts`, `src/services/ratios.ts`, `src/services/insights.ts`, `src/views/ReportsView.tsx`):**
  - Accounts with `isVisibleOnDashboard === false` still count toward Net Worth and Debt; Reports Net Worth must match Dashboard via `computeDerivedFinancials`.
  - Credit card balances store debt properly; overdrafts count as debt; operating income/expense excludes transfers, investments, asset sales, debt paydowns, and `people_settlement`.
  - Group Split (`QuickAddModal.tsx`) debits the payer's bank account strictly once (`myShare` in expense + friends' shares in `addPeopleEntry`), never double-debiting `totalBill`.
  - Deleting split transactions (`ledger.ts`, `VaultContext.tsx`) must reverse split-level `linkedAssetId` and `linkedLiabilityId` balances synchronously.
- **Auto-syncing dues & recurring (`src/domain/dues.ts`, `src/domain/recurring.ts`):** Loans with EMIs, documents with expiry dates, and open IOUs with due dates auto-sync into `PlannedExpense`, update `dueDate` on change, and auto-close when paid off or settled; IOU dues never subtract from `availableToSpend`.
- **Demo sandbox isolation (`AuthContext.tsx`, `VaultContext.tsx`):** `isDemo` vaults allow live interactive edits but purge automatically on browser refresh/startup/exit without affecting real vaults.

## 4. Working UI Flows & Features Across Lenses
- **Simple Mode (`SimpleHomeView.tsx`, `src/components/household/*`, `src/i18n/simple.ts`, `AppLayout.tsx`):**
  - Switching into Simple Mode from any sub-route must auto-redirect to `/` so users are never stranded without navigation chrome.
  - Household Cash box setup, Expense/Received quick buttons, `CountCashSheet` balance reconciliation, weekly envelope bar (showing "last day of the week" on Sunday, never `0 days left`), reorderable expense presets, today's entries with undo, 2+ day count nudge, `en`/`hi`/`gu` translations persisted in encrypted `household_prefs` vault record (loaded on `unlockVault()`), and 1-tap encrypted backup/share.
- **People Ledger Scale View (`src/views/PeopleLedgerView.tsx`):**
  - Persistent **Cards | Table** view toggle (`growledger_people_view_mode`), search, sort, open/settled contact filters, and 25/page pagination for Active Entries and Contacts.
- **Essentials & Pro Tools:**
  - Global `+ Quick Add` (`QuickAddModal`) with inline math (`mathEval.ts`), `Ctrl+K` `CommandPalette`, Privacy Shield (`P`), 3 themes (`pine`, `neel`, `gulal`) + Light/Dark mode, `TransactionsView` paginated at `100` rows with "Load more", persistent `CalculatorsView` (`basic` tape + 6 financial calculators), encrypted `NotesView`, `DocumentsView` (Drive + Android File Manager views with marquee/clipboard/shortcuts), and `FamilyOverviewView` merged vaults.
- **Statement Import (`src/views/ImportView.tsx`, `src/services/parser.ts`, `src/utils/dates.ts`):**
  - Account selection stays synced and displayed on the review screen.
  - `parseStatementDate` strictly rejects impossible dates (e.g. `31/11/26`, `29/02/25`) and flags/skips invalid rows instead of coercing them.
- **PDF, CSV & Excel Exports (`src/services/export.ts`, `src/components/reports/PnLStatementSection.tsx`, `src/utils/pdfText.ts`, `src/index.css`):**
  - All CSV exports neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
  - Vector PDFs sanitize all text and `autoTable` cells with `pdfSafeText` so `₹` and Unicode glyphs never render garbled.
  - Visual PDFs (`exportDOMToPDF`) capture `[data-pdf-block]` blocks individually with `.pdf-capturing` unclip rules so cards aren't cut across page breaks or clipped by `.truncate`.

## 5. Cross-Platform & Governance Rules
- **Native Service Worker cleanup (`src/main.tsx`):** Never enable PWA Service Worker inside Capacitor Android or Electron Desktop (must unregister SW & clear caches to avoid stale bundle traps).
- **Platform-aware UI, Updater & Remote Notices (`src/utils/runtime.ts`, `src/components/layout/Sidebar.tsx`, `src/services/updater.ts`, `NoticeModal.tsx`, `public/notice.json`):**
  - Hide "Install Offline App" when `isNativeApp()` is true.
  - Default daily update checks to ON for packaged native apps (`isPackagedNativeApp()`), matching `APP_VERSION` (`2.1.0`).
  - `UpdateModal.tsx` renders the reinstall warning banner whenever `requiresReinstall` / `[REINSTALL_REQUIRED]` is present.
  - `fetchPendingRemoteNotices()` / `extractRemoteNotices()` fetches only `raw.githubusercontent.com/.../public/notice.json` (read-only, respects `isAutoUpdateEnabled()`), keeps root-level notice fields for older v2.1.0 clients alongside `notices[]`, sends zero device data, restricts all notice & `FeedbackSupportCard` CTAs via `sanitizeExternalActionUrl` to `https://` / `mailto:` (ignoring `REPLACE_WITH_*` placeholders), and persists dismissed notice IDs in `growledger_dismissed_notice_ids`.
- **Android Keystore & Minimal Permissions (`android/app/build.gradle`, `AndroidManifest.xml`, `.github/workflows/android-build.yml`, `.gitignore`):**
  - Never commit `.keystore`/`.jks`/`keystore.properties` or hardcoded signing passwords; CI signs exclusively via GitHub Secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) and cleans temporary keystore files (`if: always()`).
  - Never re-add broad gallery/storage/media permissions (`READ_MEDIA_*`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `MODIFY_AUDIO_SETTINGS`); attachments must use Android's on-demand OS picker.
- **Electron security, SQLite metadata & RAM guards (`electron/main.cjs`, `electron/db.cjs`, `src/db/sqliteElectronAdapter.ts`):** `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`, single-instance lock, external links restricted to `https://` / `mailto:`, `save-auto-backup` path containment inside `Documents/GrowLedger Backups`, `meta_json` persistence for all optional `VaultMeta` fields, and WAL checkpoint/cleanup on backup export/import.
- **Document & Markdown XSS guards (`DocumentDetailModal.tsx`, `markdown.tsx`, `capacitor.config.ts`):** Never use `document.write()` for document preview, restrict Markdown links to `https:`/`http:`/`mailto:`, and keep Android `allowMixedContent: false`.
- **Gated Future Features (`PENDING_FEATURES.md`):** Never build gated Phase I (`I1`–`I8`) or Phase E (`E1`–`E4`) features unless the owner explicitly approves them.
