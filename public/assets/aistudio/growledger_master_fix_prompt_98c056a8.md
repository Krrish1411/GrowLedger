# GrowLedger Master Fix Prompt (All 3 Phases — 21 Verified Fixes)

> **How to use this prompt:** Copy this entire document (or one Phase at a time) and paste it directly into your AI coding agent (Antigravity, Cursor, Windsurf, Cline, etc.) inside the `Krrish1411/GrowLedger` repo at commit `db86deb` (`v2.2.1`). Every bug has the exact file path, exact line range, exact root cause, and exact code change so even a lightweight model can execute it step-by-step without guessing.

## GLOBAL EXECUTION RULES (READ FIRST — DO NOT SKIP)

You are acting as a strict, deterministic code-execution engineer on `Krrish1411/GrowLedger` (baseline commit `db86deb`, `v2.2.1`).

1. **Follow exact instructions only.** Do NOT refactor unrelated files, rename exports, or redesign UI.

2. **Respect hardware limits (8 GB RAM Linux PC).** NEVER run `./gradlew`, Android builds, or `electron-builder` locally. Only run lightweight Node/Vite commands:

   * `npx tsc -b --noEmit`

   * `npm run lint`

   * `npm test -- --run`

   * `npm run build`

3. **Preserve invariants in `memory/DO_NOT_BREAK.md`.** Never weaken encryption, never delete user data silently, and never break double-entry math.

4. **Execute strictly in order:** Finish **Phase 1**, run the Phase 1 verification commands until all pass with 0 errors, then commit (`fix: phase 1 p0/p1 data integrity and security blockers`). Repeat for **Phase 2** and **Phase 3**.

5. **If a line number shifted slightly** after an earlier edit in the same file, locate the exact function or variable name given in **Target Symbol** and apply the change there.

6. **Explicit Exclusions (DO NOT TOUCH):** Do NOT migrate to or set up Rust / Tauri v2 (keep Electron as-is for now). Do NOT remove, reduce, or modify any `backdrop-blur-*` CSS classes anywhere in the codebase.

# PHASE 1: RELEASE BLOCKERS (3 P0 Critical + 7 P1 High)

Complete all 10 tasks below before moving to Phase 2.

## Task 1.1 \[P0-1\]: Fix Settlement Double-Counting & Friend-Paid Omission in Reconciliation

* **Files:**

  1. `src/context/VaultContext.tsx` (Lines `988–1033`, symbol `computeLedgerDeltas`)

  2. `src/components/accounts/AccountModal.tsx` (Lines `81–106`, symbol `ledgerActivity`)

* **What Is Broken:**

  1. When `addSettlement()` runs (`VaultContext.tsx:2388–2392`), it creates a linked `Transaction` with `subType: 'people_settlement'` and `linkedSettlementId`.

  2. However, `computeLedgerDeltas()` and `AccountModal.tsx` sum **all** transactions AND **all** `entry.settlements` — double-counting every settlement in account reconciliation and opening-balance previews.

  3. Both functions also subtract `expense` transactions even when `tx.paidByContactName || tx.paidByContactId` is set (friend-paid expenses never touched the user's bank account, as `addTransaction` at line `1108` already skips them).

* **Exact Change 1 — `src/context/VaultContext.tsx` (Lines `988–1033`):**

  1. Before the `peopleLedgerRef.current.forEach` loop, build a `Set<string>` of settlement IDs that already have a linked transaction:

     ```
     const linkedSettlementIds = new Set<string>();
     transactionsRef.current.forEach((tx) => {
       if (tx.linkedSettlementId) linkedSettlementIds.add(tx.linkedSettlementId);
     });
     
     ```

  2. Inside `transactionsRef.current.forEach`, guard the `expense` branch (Line `996`):

     ```
     if (tx.type === 'expense') {
       if (!tx.paidByContactName && !tx.paidByContactId) {
         calculatedDeltas[tx.accountId] = (calculatedDeltas[tx.accountId] || 0) - amt;
       }
     }
     
     ```

  3. Inside `(entry.settlements || []).forEach((s) => { ... })` (Line `1021`), skip any settlement already accounted for by a linked transaction:

     ```
     if (s.id && linkedSettlementIds.has(s.id)) return;
     
     ```

* **Exact Change 2 — `src/components/accounts/AccountModal.tsx` (Lines `81–106`):**
  Apply the **exact same two fixes** inside `ledgerActivity`:

  1. Collect `linkedSettlementIds` from `transactions` (`if (tx.linkedSettlementId) linkedSettlementIds.add(tx.linkedSettlementId)`).

  2. On Line `87`, change:

     ```
     if (tx.accountId === accountToEdit.id && tx.type === 'expense' && !tx.paidByContactName && !tx.paidByContactId) net -= amt;
     
     ```

  3. Inside `(entry.settlements || []).forEach((s) => { ... })` (Line `98`), add:

     ```
     if (s.id && linkedSettlementIds.has(s.id)) return;
     
     ```

## Task 1.2 \[P0-2\]: Fix Primary-Key Collision Overwriting Live Vault on Backup Restore

* **Files:**

  1. `src/services/backup.ts` (Lines `361–376` in `restoreEncryptedBackup` AND Lines `474–489` in `restorePortableBackup`)

  2. `src/db/schema.ts` (Line `18`, reference only — `records` primary key is `id`, globally unique across all vaults!)

* **What Is Broken:**
  Because `records` uses `id` (not `[vaultId+id]`) as its Dexie primary key (`src/db/schema.ts:18`), restoring a backup into a **new** `restoredVault.id` calls `db.records.bulkPut(encryptedRecords)` using the **original** `item.id`. Dexie overwrites the existing live vault's encrypted rows with rows encrypted under `newVaultKey`, silently wiping or corrupting the original vault.

* **Exact Change — `src/services/backup.ts`:**

  1. Create a helper function `remapVaultDataIds(data: VaultData, newVaultId: string): VaultData` in `src/services/backup.ts` that:

     * Generates a `Map<string, string>` (`idMap`) assigning a fresh `crypto.randomUUID()` for every record `id` across: `accounts`, `transactions`, `categories`, `peopleLedger` (including each `settlement.id`), `budgets`, `goals`, `assets`, `liabilities`, `documents`, `documentFolders`, `plannedExpenses`, `notes`, `folders`, and `householdPrefs`.

     * Rewrites all foreign-key references using `idMap.get(oldId) ?? oldId`:

       * `transactions`: `accountId`, `toAccountId`, `categoryId`, `linkedAssetId`, `linkedLiabilityId`, `linkedPeopleEntryId`, `linkedSettlementId`, `paidByContactId`, and `splits[].categoryId`.

       * `peopleLedger`: `accountId`, `linkedTxId`, and `settlements[].accountId`.

       * `budgets`: `categoryId`.

       * `goals`: `linkedAccountId`.

       * `plannedExpenses`: `accountId`, `categoryId`, `linkedLiabilityId`, `linkedAssetId`, `linkedPeopleEntryId`.

       * `documents`: `folderId`, `linkedAccountId`, `linkedAssetId`, `linkedLiabilityId`, `linkedTransactionId`.

       * `notes`: `folderId`.

       * `docPayloads`: `id` (keep `doc_payload` `id` synced with remapped `document.id` — see Task 1.3).

     * Sets `item.vaultId = newVaultId` on every remapped item.

  2. Call `const remappedData = remapVaultDataIds(parsed.data, restoredVault.id);` before encrypting in **both** `restoreEncryptedBackup` (before Line `341`) and `restorePortableBackup` (before Line `455`), and encrypt + return `remappedData` instead of mutating original IDs.

  3. Wrap `db.vaults.put(restoredVault)` and `db.records.bulkPut(encryptedRecords)` in a single Dexie transaction: `await db.transaction('rw', db.vaults, db.records, async () => { ... })`.

## Task 1.3 \[P0-3\]: Preserve `doc_payload` Document Binaries in Backup & Restore

* **Files:**

  1. `src/types/index.ts` (or wherever `VaultData` is declared)

  2. `src/components/settings/UniversalBackupCard.tsx` (Lines `64–79`, symbol `getDecryptedVaultData`)

  3. `src/services/backup.ts` (Lines `341–359` and `455–472`)

  4. `src/context/VaultContext.tsx` (expose helper `getAllDocPayloads(): Promise<any[]>`)

* **What Is Broken:**
  Document binary attachments are stored as separate encrypted records of `type: 'doc_payload'` (`VaultContext.tsx:3128, 3177`). `getDecryptedVaultData()` in `UniversalBackupCard.tsx:64–79` omits `docPayloads`, and `backup.ts` never serializes or restores `doc_payload` records. Every restored vault loses 100% of uploaded PDFs/images/receipts.

* **Exact Changes:**

  1. In `VaultData` type definition, add optional `docPayloads?: Array<{ id: string; vaultId?: string; dataUrl?: string; base64?: string; mimeType?: string; updatedAt?: string }>;`.

  2. In `src/context/VaultContext.tsx`, add and export `getAllDocPayloads` on the context value: query `db.records.where('[vaultId+type]').equals([activeVault.id, 'doc_payload']).toArray()`, decrypt each with `sessionKey`, and return the array.

  3. In `src/components/settings/UniversalBackupCard.tsx`, change `getDecryptedVaultData` to `async` (`const getDecryptedVaultData = async (): Promise<VaultData> => { const docPayloads = await getAllDocPayloads(); return { ...existingFields, docPayloads }; };`) and `await getDecryptedVaultData()` at every call site in that file (manual backup, portable export, auto-backup).

  4. In `src/services/backup.ts`, add `{ type: 'doc_payload', items: (remappedData as any).docPayloads || [] }` to the `types` array in **both** `restoreEncryptedBackup` (Line `350`) and `restorePortableBackup` (Line `464`).

## Task 1.4 \[P1-1\]: Neutralize Excel Formula Injection (CWE-1236)

* **File:** `src/services/export.ts` (Lines `229–260`, `263–303`, `315–330`)

* **What Is Broken:**
  User-controlled text (`Description / Note`, `Entity / Contact`, `Category`, `Account`, `Tags`, `Split Details`, and split descriptions) is passed raw to `wsLedger.addRows(ledgerRows)` and `wsSplits.addRows(splitRows)`. A note starting with `=`, `+`, `-`, `@`, `\t`, or `\r` executes as a spreadsheet formula in Excel/LibreOffice.

* **Exact Change:**

  1. At the top of `src/services/export.ts`, add:

     ```
     function sanitizeSpreadsheetCell(value: unknown): string {
       const str = String(value ?? '');
       if (/^[=+\-@\t\r]/.test(str)) {
         return `'${str}`;
       }
       return str;
     }
     
     ```

  2. Wrap every string field in `ledgerRows` (Lines `233, 234, 237, 238, 239, 240`), `splitRows` (Lines `263–295`), and `summarySheetData` (Lines `315–329`) with `sanitizeSpreadsheetCell(...)`. Do NOT wrap numeric `Amount` values.

## Task 1.5 \[P1-2\]: Replace Raw SQL Electron IPC with Allowlisted Structured Commands

* **Files:**

  1. `electron/main.cjs` (Lines `127–145`)

  2. `electron/preload.cjs` (Lines `12–17`)

  3. `electron/db.cjs` (add allowlisted helper methods)

  4. Any renderer caller of `window.electronAPI.dbExec` / `dbQuery` / `dbGet` / `dbRun` (search with `grep -rn "dbExec\|dbQuery\|dbGet\|dbRun" src/`)

* **What Is Broken:**
  `electron/preload.cjs:13–16` exposes `dbExec`, `dbQuery`, `dbGet`, `dbRun` directly to the renderer, and `electron/main.cjs:127–141` executes arbitrary raw SQL strings. Any XSS in the renderer gains full arbitrary SQLite execution (including `ATTACH DATABASE` file writes).

* **Exact Change:**

  1. Search `src/` for all callers of `dbExec`, `dbQuery`, `dbGet`, `dbRun`.

  2. Replace those raw SQL calls with dedicated, parameterized IPC methods in `electron/db.cjs`, `electron/main.cjs`, and `electron/preload.cjs`:

     * `dbListVaults()`, `dbPutVault(vault)`, `dbDeleteVault(vaultId)`

     * `dbListRecords(vaultId, type?)`, `dbPutRecord(record)`, `dbBulkPutRecords(records)`, `dbDeleteRecord(id)`

     * `dbGetConfig(key)`, `dbSetConfig(key, value)`

  3. Enforce a strict table allowlist (`const ALLOWED_TABLES = new Set(['vaults', 'records', 'app_config']);`) inside `db.batchSave(table, rows)` in `electron/db.cjs` — throw an error if `table` is not in `ALLOWED_TABLES`.

  4. **Delete** `db-exec`, `db-query`, `db-get`, `db-run` IPC handlers from `electron/main.cjs` and remove `dbExec`, `dbQuery`, `dbGet`, `dbRun` from `electron/preload.cjs`.

## Task 1.6 \[P1-3\]: Fix Un-awaited `saveEncryptedRecord` Inside `.map()` & Add Atomic Multi-Record Writes

* **File:** `src/context/VaultContext.tsx`

* **What Is Broken:**
  Multiple functions call `saveEncryptedRecord('account', ...)` inside synchronous `.map()` callbacks **without `await`** (fire-and-forget writes that can silently fail or race on app close):

  * Line `1426` (inside `updateTransaction`)

  * Line `1680` (inside `deleteTransaction`)

  * Line `1860` (inside bulk/split delete)

  * Line `2041` (inside account/people cleanup)

  * Line `2558` (inside `deletePeopleEntry`)

* **Exact Change:**

  1. At each of those 5 locations (`1426`, `1680`, `1860`, `2041`, `2558`), collect modified accounts into a local `const accountsToPersist: Account[] = [];` array inside `.map()`, and immediately after `.map()` runs, persist them atomically with:

     ```
     if (accountsToPersist.length > 0) {
       await Promise.all(accountsToPersist.map((acc) => saveEncryptedRecord('account', acc, sessionKey)));
     }
     
     ```

  2. In `saveEncryptedRecord` / `bulkSaveEncryptedRecords`, ensure multi-record mutations (transaction + modified accounts) execute inside a Dexie `db.transaction('rw', db.records, async () => { ... })` when writing multiple records together.

## Task 1.7 \[P1-4\]: Prevent Orphaned `people_settlement` Transactions on Settlement Update/Delete

* **File:** `src/context/VaultContext.tsx` (Lines `2396–2565`, symbols `updateSettlement`, `deleteSettlement`, `deletePeopleEntry`)

* **What Is Broken:**
  `addSettlement()` creates a linked transaction with `subType: 'people_settlement'`, `linkedPeopleEntryId`, and `linkedSettlementId` (Lines `2389–2391`). However, `updateSettlement()`, `deleteSettlement()`, and `deletePeopleEntry()` mutate `peopleLedger` and account balances directly without updating or deleting the linked `people_settlement` transaction — leaving phantom transactions in the ledger and reports.

* **Exact Change:**

  1. In `updateSettlement(entryId, settlementId, ...)` (Line `2396`): find any transaction in `transactionsRef.current` where `t.linkedSettlementId === settlementId` (or `t.subType === 'people_settlement' && t.linkedPeopleEntryId === entryId`). If found, update its `amount`, `date`, `accountId`, and `note` via `saveEncryptedRecord('transaction', updatedTx, sessionKey)` and update `transactionsRef.current` / `setTransactions`.

  2. In `deleteSettlement(entryId, settlementId)` (Line `2479`): find linked `people_settlement` transaction(s) matching `t.linkedSettlementId === settlementId`, delete them from `db.records` and `transactionsRef.current` / `setTransactions`. Ensure the account balance is reversed **only once** (not both by `deleteSettlement` and by `deleteTransaction`).

  3. In `deletePeopleEntry(id)` (Line `2521`): also delete all linked `people_settlement` transactions where `t.linkedPeopleEntryId === id` from `db.records` and `transactionsRef.current` / `setTransactions`.

## Task 1.8 \[P1-5\]: Fix Balance Sheet PDF Drift Against `moneyEngine.ts`

* **File:** `src/services/export.ts` (Lines `710–790`, inside `exportComprehensiveDossierPDF`)

* **What Is Broken:**

  1. Lines `715–723` add **all** `accounts` (including `credit_card` accounts with negative balances and overdrafts) directly into `totalLiquidAssets` instead of separating positive account assets from credit card / overdraft liabilities like `computeMoneySummary()` (`src/domain/moneyEngine.ts:149–213`).

  2. Lines `716, 727, 744, 761, 777` sum raw `a.balance`, `ast.currentValue`, `rem`, and `l.outstandingBalance` **without** FX conversion (`convertToBase`), causing multi-currency vaults to produce wrong Balance Sheet totals.

* **Exact Change:**

  1. Import `convertToBase` and `round2` from `../domain/fx` in `src/services/export.ts`.

  2. Convert every account, asset, liability, and peopleLedger amount to `vault.currency` using `convertToBase(amount, item.currency || vault.currency, vault.currency, vault.fxRates)`.

  3. For `accounts.forEach((a) => ...)`:

     * If `a.type === 'credit_card'`: if `a.balance < 0`, push `Math.abs(converted)` to `liabilityRows` (`'Credit Card Payable'`) and add to `totalDebtLiabilities`; if `a.balance > 0`, add to `assetRows` (`'Credit Card Credit Balance'`).

     * If `a.type !== 'credit_card'`: if `a.balance >= 0`, add to `assetRows` and `totalLiquidAssets`; if `a.balance < 0`, push `Math.abs(converted)` to `liabilityRows` (`'Overdraft'`) and add to `totalDebtLiabilities`.

  4. Verify that `calculatedTotalAssets`, `calculatedTotalLiabilities`, and `calculatedNetWorth` match `computeMoneySummary()` to the exact paise/cent.

## Task 1.9 \[P1-6\]: Fix Split Expense Edit & Delete Cascade Bugs

* **File:** `src/context/VaultContext.tsx` (symbols `updateTransaction` at Line `1363`, `deleteTransaction` at Line `1644`)

* **What Is Broken:**
  When a split transaction (`tx.splits && tx.splits.length > 0`) is edited or deleted:

  * Editing a transaction with linked split-asset or split-liability tranches does not cleanly revert old `oldTx.splits` before applying `updated.splits`.

  * Deleting a transaction that created linked `peopleLedger` IOU entries (e.g., split with friends) leaves stale `peopleLedger` entries behind if only `linkedPeopleEntryId` is checked instead of matching all entries linked to `txToDel.id`.

* **Exact Change:**

  1. In `updateTransaction` (Lines `1363–1642`): when `oldTx.splits?.length` exists, revert any `linkedAssetId` / `linkedLiabilityId` impacts from `oldTx.splits` before applying `updated.splits` (mirroring the single-transaction revert-then-apply pattern).

  2. In `deleteTransaction` (Lines `1644–1810`): find all `peopleLedger` entries where `p.linkedTxId === id` (not just the first match), revert their impact cleanly, delete them from `db.records`, and update `peopleLedgerRef.current` / `setPeopleLedger`.

## Task 1.10 \[P1-7\]: Fix Historical Net Worth Trajectory Friend-Paid Expense Bug

* **File:** `src/domain/moneyEngine.ts` (Lines `363–367`, inside `computeMoneySummary` section 8: `8-Month Historical Net Worth Trajectory`)

* **What Is Broken:**
  Line `366` reverses future expenses backward in time with:

  ```
  else if (t.type === 'expense' || t.type === 'transfer') accBal += t.amount;
  
  ```

  It does NOT exclude friend-paid expenses (`t.paidByContactName || t.paidByContactId`). Because friend-paid expenses never reduced `accBal` in the first place, adding `t.amount` back inflates historical Net Worth for all prior months.

* **Exact Change — `src/domain/moneyEngine.ts` (Line `366`):**
  Replace Line `366` with:

  ```
  else if (t.type === 'transfer') {
    accBal += t.amount;
  } else if (t.type === 'expense' && !t.paidByContactName && !t.paidByContactId) {
    accBal += t.amount;
  }
  
  ```

### Phase 1 Verification Gate (Run Before Proceeding)

```
npx tsc -b --noEmit
npm run lint
npm test -- --run
npm run build

```

Add unit tests in `src/domain/__tests__/` (or existing test files) covering:

1. Reconciliation with a linked `people_settlement` transaction (delta must equal `1x`, not `2x`) and a friend-paid expense (account delta must be `0`).

2. `restoreEncryptedBackup` into a second vault must NOT overwrite any `db.records` row of Vault 1, and MUST preserve `doc_payload` rows.

3. `sanitizeSpreadsheetCell("=SUM(A1:A2)")` returns `"'=SUM(A1:A2)"`.

4. Historical Net Worth ignores friend-paid expenses when rolling back `accBal`.

# PHASE 2: PRODUCTION HARDENING (8 P2 Medium Fixes)

Execute all 8 tasks below after Phase 1 passes and is committed.

## Task 2.1 \[P2-1\]: Enable Android R8 Minification & Add Capacitor ProGuard Rules

* **Files:**

  1. `android/app/build.gradle` (Lines `54–60`)

  2. `android/app/proguard-rules.pro`

* **What Is Broken:**
  `minifyEnabled false` in `release` build leaves APK unoptimized and unobfuscated, and `proguard-rules.pro` has no Capacitor/plugin keep rules.

* **Exact Change 1 — `android/app/build.gradle` (Line `58`):**

  ```
  minifyEnabled true
  shrinkResources true
  proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
  
  ```

* **Exact Change 2 — `android/app/proguard-rules.pro`:**
  Append keep rules for Capacitor & custom plugin:

  ```
  -keep class com.getcapacitor.** { *; }
  -keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
  -keepclassmembers class * {
      @com.getcapacitor.annotation.PluginMethod <methods>;
  }
  -keep class com.khataghar.app.GrowLedgerFilesPlugin { *; }
  -keep class com.khataghar.app.MainActivity { *; }
  
  ```

## Task 2.2 \[P2-2\]: Fix Android 15/16 IME (Soft Keyboard) Insets in `MainActivity.java`

* **File:** `android/app/src/main/java/com/khataghar/app/MainActivity.java` (Lines `20–26`)

* **What Is Broken:**
  `windowInsets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout())` ignores `WindowInsetsCompat.Type.ime()` and returns `WindowInsetsCompat.CONSUMED`, preventing the WebView from resizing when the Android soft keyboard opens over bottom modal inputs.

* **Exact Change — `android/app/src/main/java/com/khataghar/app/MainActivity.java` (Lines `20–26`):**
  Replace Lines `20–26` with:

  ```
  ViewCompat.setOnApplyWindowInsetsListener(rootView, (v, windowInsets) -> {
      Insets systemBars = windowInsets.getInsets(
          WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
      );
      Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
      int bottomPadding = Math.max(systemBars.bottom, ime.bottom);
      v.setPadding(systemBars.left, systemBars.top, systemBars.right, bottomPadding);
      return windowInsets;
  });
  
  ```

## Task 2.3 \[P2-3\]: Replace `vh` with `dvh` in Modals (Keep All `backdrop-blur-*` Intact)

* **Files (all 12 verified `vh` sites):**

  * `src/components/assets/AssetModal.tsx:358` (`max-h-[80vh]` → `max-h-[80dvh]`)

  * `src/components/budgets/GoalModal.tsx:176` (`max-h-[80vh]` → `max-h-[80dvh]`)

  * `src/components/common/WelcomeModal.tsx:87` (`max-h-[90vh]` → `max-h-[90dvh]`)

  * `src/components/household/PresetChips.tsx:322` (`max-h-[55vh]` → `max-h-[55dvh]`)

  * `src/components/liabilities/LiabilityModal.tsx:243` (`max-h-[80vh]` → `max-h-[80dvh]`)

  * `src/components/people/PeopleEntryModal.tsx:243` (`max-h-[80vh]` → `max-h-[80dvh]`)

  * `src/components/transactions/ExpensePresetChips.tsx:207` (`max-h-[50vh]` → `max-h-[50dvh]`)

  * `src/components/transactions/QuickAddModal.tsx:841` (`max-h-[78vh]` → `max-h-[78dvh]`)

  * `src/views/ImportView.tsx:1304` (`max-h-[60vh]` → `max-h-[60dvh]`)

  * `src/views/NotesView.tsx:1412, 1417, 1434` (`max-h-[70vh]` → `max-h-[70dvh]`, `max-h-[65vh]` → `max-h-[65dvh]`)

* **Important:** Do **NOT** remove or modify any `backdrop-blur-*` classes. Keep all existing glass/blur styling untouched.

## Task 2.4 \[P2-4\]: Fix False-Positive Demo Detection on User Vault Names

* **Files:**

  1. `src/components/layout/AppLayout.tsx` (Line `104`)

  2. `src/components/welcome/WelcomeLandingView.tsx` (Line `247`)

* **What Is Broken:**
  `activeVault?.name.toLowerCase().includes('demo')` triggers Demo Mode for any real user vault named e.g. "Demolition Project" or "Demo Client".

* **Exact Change:**

  1. In `src/components/layout/AppLayout.tsx:104`, change to:

     ```
     const isDemoMode = Boolean(activeVault?.isDemo);
     
     ```

  2. In `src/components/welcome/WelcomeLandingView.tsx:247`, change to:

     ```
     const existingDemo = allVaults.find((v) => Boolean(v.isDemo));
     
     ```

  3. Verify that wherever a demo vault is seeded (`src/services/demoData.ts` or `VaultContext.tsx`), `isDemo: true` is explicitly set on the created `VaultMeta`.

## Task 2.5 \[P2-5\]: Harden CI Workflows (`npm ci` + `SHA256SUMS.txt`) & Sync Docs

* **Files:**

  1. `.github/workflows/release.yml` (Line `28` and Lines `33–43`)

  2. `.github/workflows/ci.yml`, `.github/workflows/android-build.yml`, `.github/workflows/desktop-build.yml` (check for any `npm install`)

  3. `memory/STATE.md` (remove stale references to removed P2P sync if present)

* **Exact Changes:**

  1. Replace `npm install` with `npm ci` in `.github/workflows/release.yml:28` (and any other workflow file using `npm install`).

  2. In `.github/workflows/release.yml` right after the `Zip dist for release` step (Line `38`), add a checksum step:

     ```
     - name: Generate SHA-256 Checksums
       run: sha256sum growledger-${{ github.ref_name }}.zip > SHA256SUMS.txt
     
     ```

     And update `files:` under `softprops/action-gh-release@v2` (Line `42`) to upload both:

     ```
     files: |
       growledger-${{ github.ref_name }}.zip
       SHA256SUMS.txt
     
     ```

  3. Check `memory/STATE.md` and `AGENTS.md` for any stale P2P / WebRTC sync notes and mark them removed/archived.

## Task 2.6 \[P2-6\]: Fix IEEE-754 `round2` Drift for Negative & Midpoint Values

* **Files:**

  1. `src/domain/fx.ts` (symbol `round2`)

  2. `src/context/VaultContext.tsx` (Line `985`, duplicate local `round2`)

* **What Is Broken:**
  `Math.round((num + Number.EPSILON) * 100) / 100` fails for negative midpoints (e.g., `-1.005`) and large values where `Number.EPSILON` is smaller than 1 ULP, and `VaultContext.tsx:985` duplicates it instead of importing a single source of truth.

* **Exact Change:**

  1. In `src/domain/fx.ts`, update `round2`:

     ```
     export function round2(num: number): number {
       if (!Number.isFinite(num)) return 0;
       const sign = num < 0 ? -1 : 1;
       return (sign * Math.round(Math.abs(num) * 100 + 1e-9)) / 100;
     }
     
     ```

  2. In `src/context/VaultContext.tsx:985`, delete the local `round2` declaration and import `{ round2 }` from `../domain/fx`.

## Task 2.7 \[P2-7\]: Shrink 4.83 MB Workbox Precache & 827 kB Main Entry Chunk

* **File:** `vite.config.ts` (Lines `16–24` and `68–75`)

* **What Is Broken:**

  1. `workbox.globPatterns` precaches **every** JS chunk including heavy on-demand export libraries (`exceljs` 940 kB, `jspdf` 391 kB, `html2canvas` 202 kB), inflating first-load PWA precache to `4.83 MB` (97 entries).

  2. `index.js` main bundle is `827.4 kB` because heavy modal/view dependencies are bundled eagerly.

* **Exact Changes — `vite.config.ts`:**

  1. Under `workbox:` (Lines `68–75`), add `globIgnores` so lazy export chunks are cached at runtime (`CacheFirst`) instead of upfront precache:

     ```
     globIgnores: ['**/*exceljs*', '**/*jspdf*', '**/*html2canvas*'],
     
     ```

     And add a runtime caching rule for lazy JS chunks:

     ```
     {
       urlPattern: ({ url }) => /\/assets\/.*(exceljs|jspdf|html2canvas).*\.js$/i.test(url.pathname),
       handler: 'CacheFirst',
       options: { cacheName: 'lazy-export-chunks', expiration: { maxEntries: 10 } },
     },
     
     ```

  2. In `src/App.tsx`, verify all secondary views (`ReportsView`, `HealthScoreView`, `DocumentsView`, `ImportView`, `NotesView`, `CalculatorView`, `SettingsView`) use `React.lazy(() => import(...))` so they stay out of the main `index.js` entry chunk.

## Task 2.8 \[P2-8\]: Wire Multi-Currency FX & Real Simulator Math in `HealthScoreView.tsx`

* **File:** `src/views/HealthScoreView.tsx` (Lines `23–51`)

* **What Is Broken:**

  1. Lines `34–42` call `computeHealthScore(...)` without passing `baseCurrency` or `fxRates` (check `src/services/ratios.ts` signature and add optional `baseCurrency?: string; fxRates?: Record<string, number>;` if missing).

  2. Lines `45–50` compute `projectedScore` using hardcoded arbitrary linear constants (`(simReduceSpend / 5000) * 3.5 + (simDebtPrepay / 25000) * 3.5 + simBufferBoost * 5`) instead of re-running `computeHealthScore` on simulated inputs.

* **Exact Changes:**

  1. In `src/services/ratios.ts`, accept `baseCurrency` and `fxRates` in `computeHealthScore` and pass them straight through to `computeMoneySummary`.

  2. In `src/views/HealthScoreView.tsx:33–43`, pass `baseCurrency: activeVault?.currency` and `fxRates: activeVault?.fxRates` into `computeHealthScore`.

  3. Replace Lines `45–50` (`projectedScore`) so it creates a lightweight simulated input (reducing monthly expense by `simReduceSpend`, reducing debt/liabilities by `simDebtPrepay`, and increasing liquid cash by `simBufferBoost * health.avgMonthlyExpense` — or calling `computeHealthScore` with simulated overrides) so the projected score reflects real financial ratios.

### Phase 2 Verification Gate (Run Before Proceeding)

```
npx tsc -b --noEmit
npm run lint
npm test -- --run
npm run build

```

Check `npm run build` output and confirm Workbox precache dropped below `3.5 MB`.

# PHASE 3: POLISH & CI TEST COVERAGE (3 P3 Fixes)

Execute all 3 tasks below after Phase 2 passes and is committed.

## Task 3.1 \[P3-1\]: Clean Root Clutter & Merge `PROGRESS.md` / `progress.md`

* **Location:** Repository root (`/`)

* **What Is Broken:**
  Both `PROGRESS.md` and `progress.md` exist (causes case-insensitive filesystem collisions on macOS/Windows), and old scratch/audit markdown files clutter the root.

* **Exact Change:**

  1. Check `git ls-files | grep -i progress`. Merge any unique notes from `progress.md` into `memory/STATE.md` (or a single `PROGRESS.md`), then run `git rm progress.md`.

  2. Verify `.gitignore` includes `*.keystore`, `*.jks`, `keystore.properties`, and `.env*` so no future signing keys can ever be committed.

## Task 3.2 \[P3-2\]: Fix Electron Close Listener Leak & `"Chromium sandbox"` Copy

* **Files:**

  1. `electron/main.cjs` (Lines `59–78`)

  2. `src/components/welcome/WelcomeLandingView.tsx` (Line `529`)

* **What Is Broken:**

  1. `electron/main.cjs:70–72` registers TWO separate `ipcMain.once('app-close-ready', ...)` listeners, but `finishClose()` (Line `63`) only removes `onCloseReady`. If the `2500ms` timeout fires first, the anonymous `() => clearTimeout(timeoutId)` listener leaks.

  2. `src/components/welcome/WelcomeLandingView.tsx:529` says `'Instant offline installer with native Chromium sandbox'` even though `sandbox` is not enabled in Electron's `BrowserWindow` config.

* **Exact Change 1 — `electron/main.cjs` (Lines `59–78`):**
  Combine into a single listener and clear the timeout inside `finishClose()`:

  ```
  let timeoutId;
  const finishClose = () => {
    if (finished) return;
    finished = true;
    isQuittingAfterBackup = true;
    clearTimeout(timeoutId);
    ipcMain.removeListener('app-close-ready', onCloseReady);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.destroy();
    }
  };
  const onCloseReady = () => finishClose();
  ipcMain.once('app-close-ready', onCloseReady);
  timeoutId = setTimeout(finishClose, 2500);
  
  ```

* **Exact Change 2 — `src/components/welcome/WelcomeLandingView.tsx` (Line `529`):**
  Change Line `529` to:

  ```
  note: 'Instant offline desktop installer with local encrypted storage',
  
  ```

## Task 3.3 \[P3-3\]: Fix All 19 ESLint Warnings & Run `*.node.test.ts` in CI

* **Files:**

  1. `vitest.config.ts` (Line `14`) & `package.json` (`scripts`)

  2. `.github/workflows/ci.yml`

  3. The 9 view/component files reported by `npm run lint` (19 `react-hooks/exhaustive-deps` warnings)

* **What Is Broken:**

  1. `vitest.config.ts:14` excludes `**/*.node.test.ts`, so 3 Node-environment test files never run in `npm test` or CI.

  2. `npm run lint` emits 19 `react-hooks/exhaustive-deps` warnings.

* **Exact Change 1 — Run `*.node.test.ts`:**
  In `package.json`, add a script:

  ```
  "test:node": "vitest run --environment node src/**/*.node.test.ts"
  
  ```

  And in `.github/workflows/ci.yml`, add `- run: npm run test:node` right after `npm test -- --run`.

* **Exact Change 2 — Zero ESLint Warnings:**
  Run `npm run lint`, inspect each of the 19 `react-hooks/exhaustive-deps` warnings, and fix them properly by adding missing stable dependencies or wrapping callbacks in `useCallback` (do NOT blindly silence with `eslint-disable` unless a mount-only effect genuinely requires it with an explanatory comment).

## FINAL VERIFICATION GATE (ALL PHASES COMPLETE)

Run these 4 commands and confirm **100% PASS with 0 errors and 0 warnings**:

```
npx tsc -b --noEmit
npm run lint
npm test -- --run
npm run build

```

When all 4 pass, summarize the git commit hashes created for Phase 1, Phase 2, and Phase 3, and list any remaining manual steps (such as triggering GitHub Actions for Android APK / Desktop builds).