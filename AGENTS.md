# AGENTS.md — GrowLedger Agent Instructions

Follow these rules strictly on every task in this repository:

## 1. BEFORE ANY TASK (BRANCH CHECK + GRAPH-FIRST + MEMORY)
- **Step A — Check Active Branch First:** Run `git branch --show-current`.
  - **If on `main`:** Read `@graphify-out/GRAPH_REPORT.md`, `@memory/PROJECT_MAP.md`, `@memory/DO_NOT_BREAK.md`, and `@memory/STATE.md` (and `@memory/DECISIONS.md` if relevant).
  - **If on `beta` (inside `.worktrees/beta`):** Read `@graphify-out/GRAPH_REPORT.md`, `@memory/DO_NOT_BREAK.md`, AND ALL files in **`@memory/beta/`** (`STATE.md`, `DO_NOT_BREAK.md`, `PROJECT_MAP.md`, `CHANGELOG.md`, `DECISIONS.md`). Follow `@memory/beta/DO_NOT_BREAK.md` strictly — NEVER modify repo root (`main`), NEVER push beta commits to `main`, and NEVER touch `public/version.json`.
- **Step B — Graph-First Navigation (Save Tokens):** Do NOT blindly grep or read entire `src/` directories. Query the local Graphify AST graph first (`graphify query`, `graphify explain`, `graphify path`, `graphify affected`, `graphify god-nodes`). Open only the exact 2–5 files identified by the graph, and verify `INFERRED` edges in source before destructive edits.

## 2. BEFORE EDITING CODE
- Briefly list (3–5 bullets) your active branch, which files you will edit, what changes you will make, and confirm nothing in `memory/DO_NOT_BREAK.md` (plus `memory/beta/DO_NOT_BREAK.md` on `beta`) will break.
- Remember the user is a non-coder on an 8 GB RAM CachyOS PC: explain changes in short, simple bullet points without heavy jargon, and never run `./gradlew` or `electron-builder` locally.
- Respect `PENDING_FEATURES.md` gates unless explicitly approved by the owner.

## 3. AFTER EVERY CODE UPDATE (AUTOMATICALLY, WITHOUT BEING ASKED)
1. **Refresh the knowledge graph** whenever files, exports, hooks, routes, or cross-file calls changed: run `graphify update .` and commit updated `graphify-out/GRAPH_REPORT.md` and `graphify-out/graph.json`.
2. **Sync the matching branch memory folder:**
   - **If on `beta`:** Update ONLY `memory/beta/` (`STATE.md`, prepend to `CHANGELOG.md` keeping latest 10, and update `PROJECT_MAP.md`/`DO_NOT_BREAK.md`/`DECISIONS.md` as needed). NEVER edit root `memory/STATE.md` or `memory/CHANGELOG.md` on `beta`.
   - **If on `main`:** Update root `memory/` (`STATE.md`, `CHANGELOG.md`, `DO_NOT_BREAK.md`, `PROJECT_MAP.md`, `DECISIONS.md`).

## 4. REPLY FORMAT
- End your reply with: `Branch: [main|beta] | Memory synced: [list updated memory files + graphify-out if updated].`
