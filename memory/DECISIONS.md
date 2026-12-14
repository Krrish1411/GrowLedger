# Architecture & Design Decisions — GrowLedger

- **Client-side PBKDF2 (600,000 iterations) + AES-256-GCM (`src/services/crypto.ts`):** Why: Meets OWASP standards with zero server trust, while keeping automatic migration from legacy 250k vaults (`autoMigrateVaultTo600k`).
- **Two-tier document payload split (`DocumentRecord` vs `doc_payload`):** Why: Keeps vault unlock under 50ms and RAM low by lazy-loading heavy file binaries only when previewed.
- **Universal DB router (`src/db/index.ts`):** Why: Uses native WAL SQLite in Electron Desktop (`sqliteElectronAdapter.ts`) and Dexie IndexedDB (`webSqlite.ts` → `indexedDbAdapter.ts`) in Web/Android behind one `IDatabase` interface.
- **Pure domain layer (`src/domain/`):** Why: Isolates ledger balance math (`ledger.ts`), financial ratios (`moneyEngine.ts`), dates, and password/backup rules from React UI so Vitest can verify invariants deterministically.
- **Three-lens UI (`simple`, `essentials`, `pro` in `LensContext.tsx`):** Why: Lets family members use a minimal 1-screen cash ledger (`SimpleHomeView`) while power users access full wealth, SIP, loan, and import tools in the same encrypted vault.
- **P2P relay sync disabled (`FEATURES.P2P_SYNC_ENABLED = false`):** Why: Avoids public-relay key exposure and 6-digit PIN brute-force risks in favor of encrypted `.growledger` / `.khataghar` file backups.
- **Passwordless vault support via `PASSWORDLESS_SECRET` (`VaultMeta.passwordless`):** Why: Reduces friction for casual family users on trusted devices while keeping all records AES-256-GCM encrypted and requiring an explicit passphrase for exported backups.
- **Strict statement date parsing (`parseStatementDate`) + sanitized/block-based PDF export (`pdfSafeText`, `.pdf-capturing`):** Why: Prevents silent date corruption on bank CSV imports and prevents clipped cards or garbled `₹`/Unicode glyphs in exported PDFs.
- **Gated future roadmap (`PENDING_FEATURES.md` Phase I & Phase E):** Why: Prevents shipping complex hardware/bank-dependent features (biometrics, `.xlsx`/PDF bank parsers) before real-device testing and sample validation.
