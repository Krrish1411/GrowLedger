# GrowLedger Beta — Delta Project Map (Files Added/Changed on `beta`)

> Base architecture lives in `@memory/PROJECT_MAP.md` and `@graphify-out/GRAPH_REPORT.md`.

- `memory/beta/*.md` — Dedicated 5-file Beta agent memory (`STATE.md`, `CHANGELOG.md`, `DO_NOT_BREAK.md`, `PROJECT_MAP.md`, `DECISIONS.md`).
- `AGENTS.md` — Branch-aware multi-agent rules routing `beta` sessions to `memory/beta/` and `main` sessions to `memory/`.
- `.github/workflows/ci.yml` & `.github/workflows/release.yml` — `beta` CI checks + dynamic `prerelease` tagging.
- `src/utils/wallpaperPresets.ts` — Pure-CSS studio Ambient Wallpaper presets (`Aurora Pine` default) + `compressWallpaperImage()`.
- `src/context/ThemeContext.tsx` — Persists `wallpaper` config and syncs `data-wallpaper*` attributes.
- `src/components/layout/AppLayout.tsx` — Renders fixed `z-0` `<WallpaperBackdrop />` behind `relative z-10` content shell.
- `src/views/SettingsView.tsx` — Ambient Wallpaper, Intensity, Film Grain & Custom Photo selector.
- `src/index.css` — Wallpaper layers, frosted fixed chrome, hairline card elevation, `.gl-brand-badge`, `.gl-spotlight-card`, `.gl-error-shake`, and 60fps GPU-only micro-interactions.
- `src/components/layout/Sidebar.tsx`, `src/components/layout/Header.tsx`, `src/components/common/Modal.tsx`, `src/components/common/Button.tsx`, `src/views/DashboardView.tsx`, `src/views/SimpleHomeView.tsx`, `src/components/security/LockScreen.tsx`, `src/components/welcome/WelcomeLandingView.tsx` — Beta badge & curated UI/motion polish.
