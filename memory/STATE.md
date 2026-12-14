# Project State — GrowLedger

**Last Updated:** 2026-12-14  
**Version:** `2.0.0` | **Branch:** `main` (synced with `origin/main` at `60fc8bc`)

## Current Status (Done)
- Rebranded to **GrowLedger v2.0.0** (*Count it. Grow it.*) with Calm Money UI (`pine`, `neel`, `gulal` palettes, Light/Dark modes), Simple/Essentials/Pro lenses, `Ctrl+K` command palette, auto-backup on close, and 3-step onboarding tour.
- Completed **Simple Mode & Polish (Family 1–12, J1–J6, K1–K4, L1–L4):** Household Cash, weekly envelope, `en`/`hi`/`gu` translations in encrypted `household_prefs`, mobile drawer/touch targets, ledger pagination (100 rows), animated numbers, route transitions, and skeleton loading.
- Completed **Phase A (Unlock Security):** Zero pre-delay on correct password, post-failure exponential backoff with 15m TTL & single-flight guard, and live `UnlockWaitBanner`.
- Completed **Phase B (Platform & Updater):** Hidden PWA install prompt in native/standalone shells, synced v2.0.0 updater, daily auto-check default on packaged native apps, and `raw.githubusercontent.com` CSP allowlist.
- Completed **Phase C (Passwordless Vaults):** Optional "Skip password" vault creation, auto-open on startup, Settings `PasswordProtectionCard` to add/remove password, and password-protected backup enforcement.
- Completed **Phase D (Import, PDF & Backup):** Synced statement account selector, strict `parseStatementDate` validation, block-by-block visual PDF capture (`.pdf-capturing`), `pdfSafeText` sanitization, and 600k backup header + legacy roundtrip tests.
- Completed **Phase E0 & Deep Memory Audit:** Documented gated Phase E roadmap in `PENDING_FEATURES.md` and audited all folders, DB adapters, Electron/Android shells, CI workflows, and UI views into `memory/` + `AGENTS.md`.
- **Verification Baseline:** `npm test` passes (18 test files, 79 tests), `npx tsc --noEmit` passes (0 errors), `npm run lint` passes (0 errors, 10 existing `react-hooks/exhaustive-deps` warnings).

## Known Issues / Technical Debt
- **Electron SQLite `vaults_meta` schema (`electron/db.cjs`, `src/db/sqliteElectronAdapter.ts`):** `vaults_meta` currently persists core vault columns only and omits newer optional `VaultMeta` fields (`iterations`, `passwordless`, `decoyConfig`, `isDemo`, `includeInFamilyOverview`, `showPersonalBorrowingsInLiabilities`, `customShortcuts`, `isMerged`, `mergedSourceVaultIds`); also `updater.ts` checks `electronAPI.getStorageInfo()` while `preload.cjs` exposes `sqlite.getDbInfo()` and `isAppImage`/`platform`. Fix before shipping Electron desktop builds with passwordless/merged vaults.
- **ESLint warnings:** 10 non-blocking `react-hooks/exhaustive-deps` warnings across `WelcomeModal.tsx`, `GoogleDriveView.tsx`, `AppLayout.tsx`, `VaultContext.tsx`, `PlansView.tsx`, `ReportsView.tsx`, and `TransactionsView.tsx`.
- **Gated Features:** Phase E & Phase I features in `PENDING_FEATURES.md` are intentionally unimplemented until owner readiness gates are met.

## Next 3 Priorities
1. **Monitor & pull upcoming GitHub updates:** Keep `main` synced with `origin/main` and run `npm test`, `npx tsc --noEmit`, and `npm run lint` on incoming changes.
2. **Electron `SqliteElectronAdapter` metadata parity (when touching Desktop):** Persist missing `VaultMeta` flags (especially `passwordless`, `iterations`, `isDemo`, `decoyConfig`) in `electron/db.cjs` / `sqliteElectronAdapter.ts` and align `detectDistribution()` with `preload.cjs`.
3. **Prepare Phase E2 / E4 when approved by owner:** Gather 2–3 real bank `.xlsx` samples before starting `E2` (Excel statement import via `exceljs`), or implement `E4` (optional "No password" badge + yearly reminder) once the owner says `"start E4"`.
