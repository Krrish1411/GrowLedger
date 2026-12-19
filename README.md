<div align="center">

<img src="./docs/assets/growledger-banner.png" alt="GrowLedger — Count it. Grow it." width="100%" />

<h1>GrowLedger</h1>

<p><b>Count it. Grow it.</b> — The offline-first, zero-knowledge personal finance ledger for Web, Android, Windows, Linux &amp; macOS.</p>

<p>
  <a href="https://github.com/Krrish1411/GrowLedger/releases/latest">
    <img src="https://img.shields.io/github/v/release/Krrish1411/GrowLedger?style=for-the-badge&color=12855A&label=Release" alt="Latest Release" />
  </a>
  <a href="https://github.com/Krrish1411/GrowLedger/stargazers">
    <img src="https://img.shields.io/github/stars/Krrish1411/GrowLedger?style=for-the-badge&color=D97706" alt="GitHub Stars" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-1E40AF?style=for-the-badge" alt="MIT License" />
  </a>
  <a href="#why-growledger">
    <img src="https://img.shields.io/badge/100%25_Offline-Zero_Telemetry-0F766E?style=for-the-badge" alt="100% Offline · Zero Telemetry" />
  </a>
  <a href="#security-architecture">
    <img src="https://img.shields.io/badge/AES--256--GCM-PBKDF2_600k-374151?style=for-the-badge" alt="AES-256-GCM · PBKDF2 600k" />
  </a>
</p>

<p>
  <b><a href="https://krrish1411.github.io/GrowLedger/">Live Web App</a></b> &nbsp;·&nbsp;
  <b><a href="https://github.com/Krrish1411/GrowLedger/releases/latest">Download Installers &amp; APK</a></b> &nbsp;·&nbsp;
  <b><a href="https://github.com/Krrish1411/GrowLedger/issues">Report Bug</a></b> &nbsp;·&nbsp;
  <b><a href="https://github.com/Krrish1411/GrowLedger/issues/new">Request Feature</a></b>
</p>

</div>

---

<div align="center">

<img src="./docs/assets/growledger-showcase.png" alt="GrowLedger Desktop Dark Mode and Android Calm Money Light Mode" width="100%" />

<p><i>Desktop Dark Mode wealth cockpit paired with the Android Calm Money Light Mode daily experience.</i></p>

</div>

---

## Core Capabilities

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Calm Money 3-Lens UI</h3>
      <ul>
        <li><b>Simple Mode:</b> Household Cash weekly envelope, 1-tap presets with instant amount confirmation, and 3x Retina Weekly Summary share cards.</li>
        <li><b>Essentials &amp; Pro Lenses:</b> Track daily accounts and spending in Essentials, or unlock SIPs, Loans, Udhar, P&amp;L, and 16 Health Ratios in Pro.</li>
        <li><b>Adaptive Themes:</b> Switch between Pine, Neel, Gulal, or Custom Accent palettes across Light, Dark, and High-Contrast modes.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Fast Daily Logging &amp; Discovery</h3>
      <ul>
        <li><b>Unified <code>+ Quick Add</code> &amp; <code>Ctrl+K</code>:</b> Inline math evaluation (<code>450+120</code>), animated sliding pills, per-category account memory, and instant Command Palette navigation.</li>
        <li><b>Due Today &amp; Monthly Pulse:</b> 1-tap <code>Due Today</code> bill strip (zero auto-deduct) alongside the Monthly Money Pulse KPI summary.</li>
        <li><b>Smart Search &amp; Launcher Shortcuts:</b> Query <code>>500 food</code> or <code>this month</code> with live Filtered Totals, plus 4 Android home-screen launcher shortcuts.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Crisp Custom SVG Charts &amp; Pro Exports</h3>
      <ul>
        <li><b>Responsive Custom SVG Charts:</b> Net Worth area, 6-Month Cashflow combo, and Category Spend donut charts with native Dark and Privacy sync.</li>
        <li><b>Publication-Grade Exports:</b> Dual-Theme Visual Snapshot PDF, Selectable Vector Dossier PDF, and formula-safe ExcelJS (<code>.xlsx</code>) workbooks.</li>
        <li><b>Custom Notification Tones:</b> Offline audio upload (IndexedDB) with 5s preview and native Android notification channel ringtone settings.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Zero-Knowledge Local Vault</h3>
      <ul>
        <li><b>100% Offline by Default:</b> No cloud servers, no accounts, and no analytics — only an optional GitHub update check.</li>
        <li><b>Hardware-Grade Cryptography:</b> Client-side <code>PBKDF2 (600,000 iterations) + AES-256-GCM</code> in IndexedDB/SQLite with Android <code>BIOMETRIC_STRONG</code> KeyStore unlock.</li>
        <li><b>Portable Backups &amp; Privacy:</b> Encrypted <code>.growledger</code> backups, Smart Daily Auto-Backup on lock/close, and 1-tap Privacy Mode (<code>••••</code>).</li>
      </ul>
    </td>
  </tr>
</table>

---

<a id="why-growledger"></a>

## Why GrowLedger?

| Capability | GrowLedger | Cloud Finance Apps | Spreadsheets |
| :--- | :---: | :---: | :---: |
| 100% Offline & Zero Telemetry | ✅ Yes | ❌ No | ⚠️ Depends |
| Client-Side AES-256-GCM Encryption | ✅ Yes | ❌ Server-held keys | ❌ Unencrypted |
| Free Forever / Zero Ads (MIT) | ✅ Yes | ❌ Subscriptions / Ads | ✅ Yes |
| Accounts + Investments + Loans + Udhar | ✅ All-in-one | ⚠️ Partial | ⚠️ Manual setup |
| Cross-Platform Native (Web, Android, Win, Linux, Mac) | ✅ Yes | ⚠️ Web / Mobile only | ⚠️ Desktop-heavy |
| Hardware Biometric Vault Lock | ✅ Android KeyStore | ⚠️ App lock only | ❌ No |

---

<a id="security-architecture"></a>

## Architecture & Engineering

<details>
<summary><b>Security &amp; Zero-Knowledge Encryption Architecture</b></summary>
<br />

```mermaid
flowchart LR
    A["Master Password / Android BIOMETRIC_STRONG"] --> B["Web Crypto PBKDF2 (600k SHA-256)"]
    B --> C["AES-256-GCM Session Key (RAM Only)"]
    C --> D["Dexie IndexedDB / SQLite (Encrypted Blobs)"]
    C --> E["Encrypted .growledger Backup"]
```

- **Zero Cloud Servers:** All ledger computation, charts, PDF exports, and search execute strictly on your device.
- **Zero Telemetry:** No analytics SDKs, crash reporters, or background trackers ever leave your device.
- **Pre-Unlock Privacy Mode:** Balances can be masked (`••••`) by default on launch and revealed individually via hardware biometrics or Master Password.

</details>

<details>
<summary><b>Tech Stack &amp; Performance Engineering</b></summary>
<br />

<p>
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite_6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 3" />
  <img src="https://img.shields.io/badge/Dexie_IndexedDB-0F766E?style=for-the-badge" alt="Dexie" />
  <img src="https://img.shields.io/badge/Electron-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/Capacitor_8-119EFF?style=for-the-badge&logo=capacitor&logoColor=white" alt="Capacitor 8" />
  <img src="https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA" />
</p>

GrowLedger is engineered for instant startup and smooth 60fps mobile interactions by using zero-bloat Custom SVG charts, subset Latin `.woff2` self-hosted fonts, and on-demand lazy-loaded PDF/Excel export engines.

</details>

---

## Cross-Platform Downloads

| Platform | Format / Target | Link |
| :--- | :--- | :--- |
| **Web / PWA** | Instant offline-capable web app | [Launch Live Web App](https://krrish1411.github.io/GrowLedger/) |
| **Android** | Signed `.apk` (Capacitor 8) | [Download Android APK](https://github.com/Krrish1411/GrowLedger/releases/latest) |
| **Windows** | Setup `.exe` & Portable `.exe` | [Download Windows Installers](https://github.com/Krrish1411/GrowLedger/releases/latest) |
| **Linux** | `.AppImage`, `.deb`, `.tar.gz` | [Download Linux Packages](https://github.com/Krrish1411/GrowLedger/releases/latest) |
| **macOS** | Apple Silicon `.dmg` & `.zip` | [Download macOS Builds](https://github.com/Krrish1411/GrowLedger/releases/latest) |

---

## Quick Local Development

```bash
git clone https://github.com/Krrish1411/GrowLedger.git
cd GrowLedger
npm install
npm run dev            # Start local Vite dev server
npx tsc -b --noEmit    # TypeScript verification
npm run lint           # ESLint (--max-warnings 0)
npm run test:node      # Domain logic Node tests
npm run build          # Production + PWA bundle
```

---

<div align="center">

<p>Released under the <a href="./LICENSE">MIT License</a> © 2026 <b>Krish Patel</b>.</p>

<p>If GrowLedger helps you track your money privately, consider giving the repository a ⭐ on GitHub!</p>

</div>
