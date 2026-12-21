# AGENTS.md — GrowLedger Agent Instructions

Follow these rules strictly on every task in this repository:

## 1. BEFORE ANY TASK (GRAPH-FIRST + MEMORY)
- Always read `@graphify-out/GRAPH_REPORT.md`, `@memory/PROJECT_MAP.md`, `@memory/DO_NOT_BREAK.md`, and `@memory/STATE.md` first (and `@memory/DECISIONS.md` if relevant).
- **Do NOT blindly grep or read entire `src/` directories.** Use the local Graphify knowledge graph first to locate exact files, callers, and blast radius:
  - `graphify query "<keywords>" --budget 1000` — find the exact files/nodes for a feature or bug.
  - `graphify explain "<SymbolName>"` — inspect incoming callers and outgoing dependencies before editing.
  - `graphify path "<NodeA>" "<NodeB>"` — trace data/control flow across layers (e.g., UI -> `VaultContext` -> `domain/` -> `services/storage`).
  - `graphify affected "<SymbolName>" --depth 2` — check blast radius before refactoring shared engines (`VaultContext`, `moneyEngine`, `ledger`, `storage`, `backup`).
  - `graphify god-nodes --top 10` — review high-coupling hubs.
- Open only the exact 2–5 source files identified by the graph. Always verify `INFERRED` edges directly in source lines before destructive edits.

## 2. BEFORE EDITING CODE
- Briefly list (3–5 bullets) which files you will edit, what changes you will make, and confirm nothing in `memory/DO_NOT_BREAK.md` will break.
- Remember the user is a non-coder on an 8 GB RAM CachyOS PC: explain changes in short, simple bullet points without heavy jargon, and never run `./gradlew` or `electron-builder` locally.
- Respect `PENDING_FEATURES.md` gates: do not implement gated Phase I or Phase E features unless the owner explicitly approves them.

## 3. AFTER EVERY CODE UPDATE (AUTOMATICALLY, WITHOUT BEING ASKED)
1. **Refresh the knowledge graph** whenever files, exports, hooks, routes, or cross-file calls changed:
   - Run `graphify update .` (incremental zero-LLM AST refresh) and include updated `graphify-out/GRAPH_REPORT.md` and `graphify-out/graph.json` in the commit.
2. Update `memory/STATE.md` (remove outdated items, update Done, Issues, and Next Steps).
3. Add a 2–3 bullet entry at the top of `memory/CHANGELOG.md` (keep only the latest 10 entries).
4. If a new working feature was completed, add it to `memory/DO_NOT_BREAK.md`.
5. Update `memory/PROJECT_MAP.md` or `memory/DECISIONS.md` only if file connections, stack, or key decisions changed.

## 4. REPLY FORMAT
- End your reply with a 1-line confirmation: `Memory synced: [list updated memory files + graphify-out if updated].`
