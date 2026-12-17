# GrowLedger Daily GitHub Workflow Cleanup Prompt (For Google AI Studio)

> **Goal:** Create a single GitHub Actions workflow file (`.github/workflows/cleanup-runs.yml`) that runs **every day automatically** and keeps only the **latest 10 runs per workflow** (deleting older runs automatically).

---

## INSTRUCTIONS (STRICT — DO NOT TOUCH ANY OTHER FILE)

1. Create **only** the new file `.github/workflows/cleanup-runs.yml` with the exact content below.
2. Do **NOT** modify any existing workflows (`ci.yml`, `android-build.yml`, `desktop-build.yml`, `release.yml`, `dependency-review.yml`) or any `src/` / `android/` / `electron/` files.
3. No build or test run is needed since this only adds a scheduled GitHub Actions YAML file.

---

## FILE TO CREATE: `.github/workflows/cleanup-runs.yml`

```yaml
name: Cleanup Old Workflow Runs

on:
  schedule:
    - cron: '0 3 * * *' # Every day at 3:00 AM UTC (8:30 AM IST)
  workflow_dispatch:

permissions:
  actions: write

jobs:
  cleanup:
    runs-on: ubuntu-latest
    steps:
      - name: Keep only latest 10 runs per workflow
        uses: Mattraks/delete-workflow-runs@v2
        with:
          retain_days: 0
          keep_minimum_runs: 10
```

---

## AFTER CREATING & PUSHING (1-TIME ACTION)

1. Commit and push `.github/workflows/cleanup-runs.yml` to `main` on GitHub.
2. Go to **GitHub → Actions → Cleanup Old Workflow Runs → Run workflow** once to immediately clear existing old runs (leaving the latest 10 per workflow).
3. After that, it will run **automatically every day at 8:30 AM IST** with zero manual effort.
