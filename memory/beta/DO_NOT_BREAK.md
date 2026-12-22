# GrowLedger Beta — Do Not Break (Extends `memory/DO_NOT_BREAK.md`)

All rules in `@memory/DO_NOT_BREAK.md` apply 100%, PLUS these Beta invariants:

1. **Main Isolation:** NEVER modify repo root (`main`), NEVER push beta commits to `main`, and NEVER deploy `beta` to live GitHub Pages.
2. **Separate Beta Memory:** On `beta`, update ONLY `memory/beta/*.md` — never edit root `memory/STATE.md` or `memory/CHANGELOG.md`.
3. **No Same-Origin `/GrowLedger/beta/` Subpath:** Subpaths share `IndexedDB`/`localStorage`/Service Worker with the live web vault. Use `localhost:5173` locally or a separate-origin preview host (e.g., Cloudflare Pages) online.
4. **Zero Heavy Wallpaper Bloat & Android Performance:** Built-in wallpapers stay pure CSS/SVG (`< 4 KB`); custom photos stay downscaled (`<= 1280px`, `< 280 KB`). Apply `backdrop-filter` ONLY to fixed chrome (`Header`, `Sidebar`, `BottomNav`), NEVER to scrolling list cards or modals.
5. **PDF, High-Contrast & Solid Modal Guards:** `.pdf-capturing` hides wallpapers and restores solid `.bg-card`; `highContrast === true` forces `solid`; `[role="dialog"]` modals stay 100% solid with zero idle `transform` after `.gl-modal-enter` so Android IME scroll never breaks.
6. **Stable Feed Untouched:** Do NOT edit `public/version.json` on `beta`.
