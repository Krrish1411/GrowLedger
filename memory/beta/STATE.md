# GrowLedger Beta State (`beta` Branch)

**Last Updated:** 2026-12-25
**Active Beta Version:** `2.5.0-beta.3` | **Branch:** `beta` | **Base (`main`):** `5a843ef` (`v2.4.2`)
**Local Worktree Folder:** `.worktrees/beta/` (Original repo root is `main` — NEVER touch from beta!)

## Beta Environment Rules
- **Local PC Preview (Zero Push):** `cd .worktrees/beta && npm run dev` → `http://localhost:5173` (isolated `localhost` storage).
- **GitHub Pages Safety:** `.github/workflows/ci.yml` runs lint/tsc/tests on `beta`; Pages deploy is locked strictly to `refs/heads/main`.
- **Pre-Releases:** `.github/workflows/release.yml` sets `prerelease: ${{ contains(github.ref_name, '-') }}`. Push `v2.5.0-beta.1` tag ONLY when owner asks for beta APK/Desktop builds.
- **Stable Version Guard:** NEVER edit `public/version.json` on `beta` until stable promotion.

## Active Beta Track (`v2.5.0-beta.1`)
- [x] `4da6311` — `ci.yml` beta CI + `release.yml` auto pre-release tagging.
- [x] `ec29210` — Core Ambient Wallpaper Engine (`wallpaperPresets.ts`, `ThemeContext.tsx`, `AppLayout.tsx`, `SettingsView.tsx`).
- [x] `938dc76` & `f5d3ccf` — Tactile Buttons, IME-safe Modal entrance, Sidebar icon nudge/active rail, Privacy icon crossfade.
- [x] **Delta Phase 1:** Clean root `memory/`, create 5-file `memory/beta/`, branch-aware `AGENTS.md`, bump to `v2.5.0-beta.1` + visible `BETA` pill.
- [x] **Delta Phase 2:** Studio-grade *Backgrounds Supply* `Aurora Pine` default wallpaper + frosted chrome (`Header`/`Sidebar`) + hairline elevated cards + `z-10` content stacking fix.
- [x] **Delta Phase 3:** *Design Spells* + *Iconly* + *60fps* polish (layered squircle `.gl-brand-badge`, Dashboard desktop spotlight KPI cards & stagger, LockScreen `.gl-error-shake`).
- [x] **Delta Phase 4:** `WelcomeLandingView.tsx` *60fps `/appsites`* hero ambient gradient, grain, staggered mask-rise, and GPU-only card hover.
- [x] **Delta Phase 5:** Full verification (`tsc`, `eslint`, `vitest`, `vite build`) — `graphify` CLI not installed in this shell, run `graphify update .` locally if needed.
- [x] **Studio Cleanup (`9ff77c3`):** Flushed Drive & Notes edge-to-edge on desktop, hid expanded Drive items when collapsed, and added prominent **`← Home`** pills.
- [x] **Obsidian Notes Tree & Clean Minimal Drive (`0c8a860`, `782a50b`, `6694fca`):** Removed hardcoded default Note & Document folders (hiding only empty legacy folders), added nested `parentId?: string`, rebuilt `NotesView` with recursive branch tree + smart folder-icon rail, and rebuilt `GoogleDriveView` with user-only `MY FOLDERS`, zero `FINANCIAL LINKS`, and smart collapsed Drive rail with bottom Storage icon.
- [x] **Main Preset Sync & Pre-Release QA (`dce8017` + theme token sweep):** Cherry-picked `c280393` auto-category preset fix onto `beta`, replaced static `pine-*` hex classes in `DriveDatabaseUsageMeter`, `GoogleDriveView`, and `NotesView` with dynamic tokens, removed unused `AndroidFileManagerView.tsx`, and passed full `tsc`, `eslint --max-warnings 0`, `vitest` (25/25 files), and `vite build` gates.
- [x] **Deep-Audit Usability, Copy & Theme Polish (`e34da2b`, `516e157`, `f815daa`):** Fixed blank upload folder dropdown, ghost `"Personal Memos"` fallback, dangling receipt/unfiled `folderId`s, and `dvh` Android modal heights; replaced `"Enclave"`/`"Custodial"` jargon across 9 UI files; completed dynamic accent token sweep across 7 views.
- [x] **Pre-Release `v2.5.0-beta.1` Hardening & Tag (`71751ae`):** Bumped Android `versionCode 25` / `versionName "2.5.0-beta.1"`, synced `package-lock.json`, fixed `prerelease`/`make_latest` guards across `release.yml`, `android-build.yml`, and `desktop-build.yml`, and published annotated pre-release tag `v2.5.0-beta.1` on `beta`.
- [x] **Pre-Release `v2.5.0-beta.2` Android 120Hz Smoothness, Notch & Instant Modals:** Enabled adaptive LTPO high refresh rate (`preferredRefreshRate` up to 120Hz/144Hz in `MainActivity.java`), tagged `html.gl-native-mobile` in `src/main.tsx`, fixed Sidebar top/bottom notch insets & z-index layering, fixed sticky-breaking `<Header>` wrapper & added solid mobile status-bar shield in `AppLayout.tsx`, added 120Hz GPU compositor fast-path in `src/index.css` (disabling grain, ambient gradient animation, fixed-bar blur, and card shadows on touch/Android), stripped mobile `backdrop-blur` from all modals/sheets, idle-preloaded `QuickAddModal` + replaced `transition-all`, and bumped to `versionCode 26` / `versionName "2.5.0-beta.2"`.
- [x] **100/100 Master Upgrade (Phases 1–5 on `beta`):** Dynamic accent token sweep (`tailwind.config.js`), human copy polish, `Modal.tsx` `useId` + focus trap, `Transaction` type cleanup, `PENDING_FEATURES.md` Phase F roadmap; lazy-loaded Home views (`index.js` 711 kB → 594 kB) + `vaultLedgerHandlers.ts` + `DriveSidebarTree.tsx`; encrypted `'vault_prefs'` sync + optional UPI ID in `SettingsView.tsx` + `vaultPrefsBackup.test.ts`; 5s `undoQueue.ts` + `AuthContext` `flushAllPendingDeletes()` + `undoQueue.test.ts`; WhatsApp/UPI `UdharShareModal.tsx` (3x PNG + EN/Hinglish text + exact GrowLedger footer, NO QR) wired in `ContactDetailModal.tsx` & `GroupTripsTab.tsx`.
- [x] **Final Wiring & Cleanup (`v2.5.0-beta.3`, `versionCode 27`):** Wired `scheduleUndoableDelete` / `cancelUndoableDelete` undo toasts in `VaultContext.tsx`, wired `sortAccountsByOrder` from `vaultLedgerHandlers.ts`, wired `DriveSidebarTree` + dynamic `pine-*` tokens + `vaultPrefs` into `GoogleDriveView.tsx`, wired `vaultPrefs` into `PeopleLedgerView.tsx` & `QuickAddModal.tsx`, eliminated all 21 `as any` casts in `VaultContext.tsx`, and bumped to `2.5.0-beta.3` (`versionCode 27`). Ready for `v2.5.0` promotion after owner verification.
- [x] **Material 3 Redesign — Step 1 (`cb4f345`):** Locked missing `flare`/`mari` semantic shades in `tailwind.config.js`, removed duplicate `--on-accent`, and refined Dark Mode `--muted` (`#B8CBC0`) in `src/index.css`.
- [x] **Material 3 Redesign — Step 2 (`32f7103`):** Added bottom `env(safe-area-inset-bottom)` in `AppLayout.tsx` & `Modal.tsx`, raised `BottomNav.tsx` to `48dp` with M3 active pill, and bumped mobile tap targets in `Header.tsx`, `Modal.tsx`, and `Button.tsx`.
- [x] **Material 3 Redesign — Steps 3–4 (Committed):** Added safe-area top/bottom + `.gl-brand-badge` + compact `360px` card padding in `LockScreen.tsx`; raised split-row touch targets + `aria-label` in `QuickAddModal.tsx`.
- [ ] **Next:** Step 5 (`SimpleHomeView.tsx`), Step 6 (`DashboardView.tsx`), Step 7 (`TransactionsView.tsx`).
