# Memory Changelog — GrowLedger

## 2026-12-14 — Deep Repository Audit & Memory Expansion (v2.0.0 @ `60fc8bc`)
- Completed full audit across all 18 views, components, hooks, domain modules, database adapters (`IndexedDbAdapter`, `WebSqliteAdapter`, `SqliteElectronAdapter`), Electron IPC, Capacitor Android config, and GitHub Actions workflows.
- Expanded `memory/PROJECT_MAP.md` and `memory/DO_NOT_BREAK.md` with complete folder/route/flow coverage, non-sensitive `localStorage` usage, Service Worker native-shell guard, and Electron security rules.
- Recorded Electron `SqliteElectronAdapter` / `electron/db.cjs` `VaultMeta` column-parity gap in `memory/STATE.md`.

## 2026-12-14 — Baseline Sync (v2.0.0 @ `60fc8bc`)
- Analyzed the full repository and verified `main` is synced with `origin/main` through Phase A (unlock wait/backoff), Phase B (native/standalone runtime & updater), Phase C (passwordless vaults), Phase D (statement import sync/date validation, visual & sanitized PDFs, 600k backup headers), and Phase E0 (`PENDING_FEATURES.md`).
- Verified baseline health: `npm test` passed (18 files, 79 tests), `npx tsc --noEmit` passed (0 errors), and `npm run lint` passed (0 errors, 10 existing `react-hooks/exhaustive-deps` warnings).
- Created the `memory/` system (`PROJECT_MAP.md`, `DO_NOT_BREAK.md`, `STATE.md`, `DECISIONS.md`, `CHANGELOG.md`) and root `AGENTS.md` to keep context automatically synced across future updates.
