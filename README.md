&lt;div align=&quot;center&quot;&gt;

&lt;img src=&quot;docs/assets/growledger-banner.png&quot; alt=&quot;GrowLedger — Count it. Grow it.&quot; width=&quot;100%&quot; /&gt;

&lt;br /&gt;

# GrowLedger — Count it. Grow it.

**The offline-first, zero-knowledge personal finance ledger that tracks every rupee and grows your wealth — accounts, household cash, investments, loans, and udhar, all in one private vault.**

[](https://github.com/Krrish1411/GrowLedger/releases/latest)
[GitHub Stars](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2FKrrish1411%2FGrowLedger%2Fstargazers)
[License: MIT](https://www.google.com/search?q=LICENSE)
[](#security--zero-knowledge-architecture)
[](#security--zero-knowledge-architecture)

&lt;br /&gt;

[Launch Live Web App](https://www.google.com/search?q=https%3A%2F%2Fkrrish1411.github.io%2FGrowLedger%2F) · [**Download Desktop & Android**](https://github.com/Krrish1411/GrowLedger/releases/latest) · [**Report a Bug**](https://github.com/Krrish1411/GrowLedger/issues) · [Request a Feature](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2FKrrish1411%2FGrowLedger%2Fissues%2Fnew)

&lt;/div&gt;

---

&lt;div align=&quot;center&quot;&gt;
  &lt;img src=&quot;docs/assets/growledger-showcase.png&quot; alt=&quot;GrowLedger Desktop Dark Mode and Android Calm Money Light Mode&quot; width=&quot;100%&quot; /&gt;
&lt;/div&gt;

## Why GrowLedger?

Most finance apps force you to choose between **privacy** and **power** — either upload your bank history to someone else's cloud, pay recurring subscriptions, or wrestle with fragile spreadsheets. **GrowLedger gives you a CA-grade financial cockpit that never leaves your device.**

| Capability | GrowLedger | Cloud Finance Apps | Spreadsheets |
| :--- | :---: | :---: | :---: |
| **100% Offline & Zero Telemetry** | Yes | No (Cloud Sync) | Manual |
| **Client-Side AES-256-GCM Encryption** | Yes (`PBKDF2 600k`) | Server-side only | No |
| **Zero Subscriptions / Zero Ads** | Free Forever (MIT) | Paywalled | Free |
| **Accounts + Investments + Loans + Udhar** | All-in-One | Fragmented | Manual Formulas |
| **Android + Windows + Linux + macOS + PWA** | Native Builds | Usually Mobile-only | Desktop-heavy |
| **Hardware Biometric Vault Lock** | `BIOMETRIC_STRONG` | App PIN | No |

---

## Key Features

### Calm Money Experience (3 Adaptive Lenses)
- **Simple Mode:** Built for effortless daily household cash tracking — weekly envelope bar, 1-tap spend/income presets, Today's entries, and a clean 3x Retina Weekly Summary share card.
- **Essentials Mode:** Everyday accounts, budgets, bills, and Monthly Money Pulse without overwhelming clutter.
- **Pro Mode:** Full wealth cockpit with Investments (SIPs, tranches, dividends, redemptions), Loans & EMI simulators, People / Udhar & Custodial Holdings, 16 Financial Health Ratios, P&L Statements, and Tax/ITR reference schedules.
- **3 Curated Palettes + Custom Accent:** *Pine*, *Neel (Indigo)*, *Gulal (Plum)*, or your own custom accent hex — with Light, Dark, and WCAG High-Contrast modes.

### Fast Daily Logging & Smart Discovery
- **Unified `+ Quick Add` & `Ctrl+K` Command Palette:** Log Spend, Income, Transfer, Invest (`Buy/Sell`), Debt (`EMI/Repayment/Received`), or People (`Lent/Borrowed/Holding`) with live inline math (`450+120`) and animated sliding tabs.
- **Due Today 1-Tap Strip:** Pending recurring bills and EMIs due today appear right on Home & Dashboard for 1-tap Log (with editable amount) or Skip — zero surprise auto-deductions.
- **Monthly Money Pulse Card:** Instant monthly snapshot of Spend, Income, Net Saved, Savings Rate, Cash vs Bank/UPI split, and Top 3 Categories.
- **Smart Search & Live Filtered Totals:** Query your ledger naturally (`>500 food`, `this month`, `last week`) and watch Filtered Spent, Income, and Net totals recalculate live.
- **Android Home-Screen Launcher Shortcuts:** Long-press the GrowLedger icon to jump straight into **Log Expense**, **Log Income**, **People / Udhar**, or **Privacy Open** (always respecting your Vault Lock).

### Crisp Custom SVG Charts & Multi-Format Exports
- **Zero-Bloat Custom SVG Charts:** Responsive Net Worth area trajectory, 6-Month Cashflow combo chart, and interactive Category Spend donut — pixel-sharp on 360px phones and ultrawide monitors with native Dark Mode and Privacy (`••••`) masking.
- **Two Dedicated PDF Engines:**
  - **Visual Snapshot PDF:** High-fidelity look-alike capture in Clean White-Paper or Seamless Dark Theme.
  - **Structured Vector Dossier PDF:** Selectable, copyable executive report (Summary, Balance Sheet, 16 Ratios, Upcoming Bills, and Transactions Ledger).
- **Excel (`.xlsx`) & CSV Exports:** Formula-injection hardened spreadsheets powered by ExcelJS.
- **Custom Notification Tones:** Upload your own offline `.mp3`/`.wav`/`.ogg`/`.m4a` alert chime or pick any native Android channel ringtone for scheduled reminders.

---

## Security & Zero-Knowledge Architecture

GrowLedger is **offline by default** — the only optional network request is checking for app updates.

- **Encryption at Rest:** Every vault record is encrypted locally in IndexedDB (Dexie) using the native Web Crypto API (**PBKDF2 with 600,000 iterations** + **AES-256-GCM**).
- **Hardware-Bound Android Biometrics:** Uses `AndroidKeyStore` AES-256-GCM keys with `BIOMETRIC_STRONG` and `BiometricPrompt.CryptoObject` (invalidated automatically on new biometric enrollment).
- **Encrypted Portable Backups:** Export/merge password-protected `.growledger` vault snapshots (with silent Save-on-Lock on Desktop & Android, and a subtle browser backup freshness reminder on Web).
- **1-Tap Privacy Mode (`••••`):** Mask every balance, chart axis, and tooltip instantly — even before unlocking via the Android Privacy shortcut.

---

## Cross-Platform Downloads

Pre-built installers are published automatically on every release via GitHub Actions:

| Platform | Available Packages | Download |
| :--- | :--- | :--- |
| **Web / PWA** | Installable offline Progressive Web App | [Launch Web App](https://www.google.com/search?q=https%3A%2F%2Fkrrish1411.github.io%2FGrowLedger%2F) |
| **Android** | Signed Release `.apk` (R8 obfuscated) | [Download APK](https://github.com/Krrish1411/GrowLedger/releases/latest) |
| **Windows** | Setup `.exe` & Portable `.exe` | [Download Windows](https://github.com/Krrish1411/GrowLedger/releases/latest) |
| **Linux** | `.AppImage`, `.deb`, & `.tar.gz` | [Download Linux](https://github.com/Krrish1411/GrowLedger/releases/latest) |
| **macOS** | Apple Silicon `.dmg` & `.zip` | [Download macOS](https://github.com/Krrish1411/GrowLedger/releases/latest) |

---

## Tech Stack

- **Frontend:** React 19 · TypeScript · Vite 6 · Tailwind CSS 3 · Custom SVG Charts
- **Local Storage & Crypto:** Dexie (IndexedDB) · Native Web Crypto API (`PBKDF2` + `AES-256-GCM`)
- **Exports & Media:** `html-to-image` · `jsPDF` + `jspdf-autotable` · `ExcelJS` (all lazy-loaded)
- **Native Packaging:** Electron (Windows / Linux / macOS) · Capacitor 8 (Android) · `vite-plugin-pwa`

---

## Local Development

```bash
# 1. Clone the repository
git clone https://github.com/Krrish1411/GrowLedger.git
cd GrowLedger

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev

# 4. Run checks & production build
npx tsc -b --noEmit
npm run lint
npm run test:node
npm run build
```

---

## Contributing & Feedback

Contributions, bug reports, and feature ideas are always welcome!
Open an issue on [GitHub Issues](https://github.com/Krrish1411/GrowLedger/issues) or submit a Pull Request.

## License

Released under the [MIT License](https://www.google.com/search?q=LICENSE) © 2026 **Krish Patel**.

---

&lt;div align=&quot;center&quot;&gt;
  &lt;b&gt;If GrowLedger helps you track your money privately, consider giving it a Star on GitHub!&lt;/b&gt;
&lt;/div&gt;
