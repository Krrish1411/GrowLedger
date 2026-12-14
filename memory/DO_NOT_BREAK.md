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
- **Encrypted & Portable Backups (`src/services/backup.ts`, `src/components/settings/UniversalBackupCard.tsx`):**
  - Backup headers store `iterations: 600000` and restore both 600k and legacy backups that omit `header.iterations`.
  - Auto-backup on close (`AppLayout.tsx`) encrypts with the in-memory `sessionKey` (never plaintext) and skips demo vaults.

## 3. Double-Entry Ledger, Financial Math & Demo Isolation
- **Atomic ledger math (`src/domain/ledger.ts`, `src/context/VaultContext.tsx`):**
  - Adding, editing, deleting, or bulk-importing transactions, transfers, asset purchases/sales/dividends, loan paydowns/disbursements, and People Ledger principal/settlements must update linked accounts, asset tranches, liabilities, and `balanceAsOfDate` atomically with `round2` precision.
  - Deleting people entries or transactions must cleanly reverse linked account balance changes.
- **Single source of truth (`src/domain/moneyEngine.ts`, `src/services/ratios.ts`, `src/services/insights.ts`):**
  - Accounts with `isVisibleOnDashboard === false` still count toward Net Worth and Debt.
  - Credit card balances store debt properly; overdrafts count as debt; operating income/expense excludes transfers, investments, asset sales, and debt paydowns.
- **Auto-syncing dues & recurring (`src/domain/dues.ts`, `src/domain/recurring.ts`):** Loans with EMIs, documents with expiry dates, and open IOUs with due dates auto-sync into `PlannedExpense`.
- **Demo sandbox isolation (`AuthContext.tsx`, `VaultContext.tsx`):** `isDemo` vaults allow live interactive edits but purge automatically on browser refresh/startup/exit without affecting real vaults.

## 4. Working UI Flows & Features Across Lenses
- **Simple Mode (`SimpleHomeView.tsx`, `src/components/household/*`, `src/i18n/simple.ts`):**
  - Household Cash box setup, Expense/Received quick buttons, `CountCashSheet` balance reconciliation, weekly envelope bar (showing "last day of the week" on Sunday, never `0 days left`), reorderable expense presets, today's entries with undo, 2+ day count nudge, `en`/`hi`/`gu` translations persisted in encrypted `household_prefs` vault record, and 1-tap encrypted backup/share.
- **Essentials & Pro Tools:**
  - Global `+ Quick Add` (`QuickAddModal`) with inline math (`mathEval.ts`), `Ctrl+K` `CommandPalette`, Privacy Shield (`P`), 3 themes (`pine`, `neel`, `gulal`) + Light/Dark mode, `TransactionsView` paginated at `100` rows with "Load more", persistent `CalculatorsView` (`basic` tape + 6 financial calculators), encrypted `NotesView`, `DocumentsView` (Drive + Android File Manager views with marquee/clipboard/shortcuts), and `FamilyOverviewView` merged vaults.
- **Statement Import (`src/views/ImportView.tsx`, `src/services/parser.ts`, `src/utils/dates.ts`):**
  - Account selection stays synced and displayed on the review screen.
  - `parseStatementDate` strictly rejects impossible dates (e.g. `31/11/26`, `29/02/25`) and flags/skips invalid rows instead of coercing them.
- **PDF & Excel Exports (`src/services/export.ts`, `src/utils/pdfText.ts`, `src/index.css`):**
  - Vector PDFs sanitize all text and `autoTable` cells with `pdfSafeText` so `₹` and Unicode glyphs never render garbled.
  - Visual PDFs (`exportDOMToPDF`) capture `[data-pdf-block]` blocks individually with `.pdf-capturing` unclip rules so cards aren't cut across page breaks or clipped by `.truncate`.

## 5. Cross-Platform & Governance Rules
- **Native Service Worker cleanup (`src/main.tsx`):** Never enable PWA Service Worker inside Capacitor Android or Electron Desktop (must unregister SW & clear caches to avoid stale bundle traps).
- **Platform-aware UI & Updater (`src/utils/runtime.ts`, `src/components/layout/Sidebar.tsx`, `src/services/updater.ts`):**
  - Hide "Install Offline App" when `isNativeApp()` is true.
  - Default daily update checks to ON for packaged native apps (`isPackagedNativeApp()`), matching `APP_VERSION` (`2.0.0`).
- **Electron security & RAM guards (`electron/main.cjs`):** `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`, single-instance lock, and external links restricted to `https://` / `mailto:`.
- **Gated Future Features (`PENDING_FEATURES.md`):** Never build gated Phase I (`I1`–`I8`) or Phase E (`E1`–`E4`) features unless the owner explicitly approves them.
