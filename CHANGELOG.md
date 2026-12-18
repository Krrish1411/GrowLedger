# Changelog

All notable changes to **GrowLedger** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.4.0] - 2026-12-18 — Daily Speed, Smart Insights, Android Shortcuts & Desktop CI Serialization

### Added & Improved
- **Android Home-Screen Long-Press Shortcuts (`shortcuts.xml`, `AndroidManifest.xml`, `keep.xml`, `shortcutsDeepLink.ts`, `PrivacyContext.tsx`, `AppLayout.tsx`):** Added 4 native static launcher shortcuts (**Log Expense**, **Log Income**, **People / Udhar**, **Privacy Open**) routed via `growledger://shortcut/{expense,income,people,privacy}`. Shortcuts queue cleanly while locked (never bypassing `LockScreen`), immediately enable `isPrivacyMode` for Privacy Open, and automatically switch out of Simple lens if **People / Udhar** is launched.
- **Due Today 1-Tap Recurring Strip (`DueTodayStrip.tsx`, `dues.ts`, `VaultContext.tsx`, `SimpleHomeView.tsx`, `DashboardView.tsx`):** Pending `PlannedExpense` items due today or earlier appear in a compact strip above Today's Entries / Hero Weave Card with 1-tap **Log** (editable amount + pre-resolved account confirmation modal, zero auto-deduct) and per-day **Skip**.
- **Monthly Money Pulse Card (`moneyPulse.ts`, `MoneyPulseCard.tsx`, `DashboardView.tsx`, `ReportsView.tsx`):** Compact current-month pulse card showing Spend (`vs last month %` or `First month`), Income, Net Saved, Savings Rate, `Cash X% • Bank/UPI Y%` split, and Top 3 spending categories (split-aware, multi-currency FX-normalized, privacy-masked).
- **Smart Search Filters & Live Filtered Totals (`smartSearch.ts`, `smartSearch.node.test.ts`, `TransactionsView.tsx`):** Added natural query parsing (`>500`, `>=1000`, `<2k`, `<=1.5l`, `today`, `yesterday`, `this week`, `last week`, `this month`, `last month`) combined with multi-field keyword matching and a live summary bar (`Filtered: N entries • Spent • Income • Net`) whenever filters are active.
- **Subtle Browser-Only Backup Freshness Badge (`backupFreshness.ts`, `Header.tsx`, `UniversalBackupCard.tsx`, `SimpleBackupButton.tsx`):** Shows a quiet `Backup due` amber badge in Web browsers when manual export hasn't happened for 7+ days (strictly hidden on Electron, Android, Demo vaults, and empty vaults).
- **Hygiene & CI Serialization (`desktop-build.yml`, `QuickAddModal.tsx`, `MergeVaultModal.tsx`):** Serialized Desktop release uploads into a single `publish-desktop-release` job and removed the duplicate Windows `release/*.exe` pattern; upgraded `QuickAddModal` entry-mode tabs to use `useSlidingPill` with smooth horizontal scroll on mobile; added `isAllowedBackupFile` rejection before `.text()` in `MergeVaultModal`.

---

## [2.3.2] - 2026-12-17 — Android Dark Mode, Safe-Area, Keyboard Modals, Release Notes & Biometric Onboarding Fixes

### Fixed & Improved
- **Dark Theme Inputs & Legacy Surface/Brand Tokens (`Input.tsx`, `tailwind.config.js`):** Switched `<Input />` to Calm Money semantic tokens (`bg-card2`, `text-ink`, `border-line`, `focus:border-pine`) fixing unreadable white-on-white inputs in Dark Mode, and mapped `navy` and `brand` color aliases in `tailwind.config.js` so Android File Manager FAB/buttons, folder modal, Drive widget, and active tabs render cleanly across all themes.
- **Android Top Safe-Area & Welcome Spacing (`MainActivity.java`, `WelcomeLandingView.tsx`):** Consumed `WindowInsetsCompat.CONSUMED` on Android's native root view to eliminate duplicate status-bar padding inside WebView and tightened Welcome hero mobile top padding.
- **Android Soft-Keyboard Modal Clipping (`AndroidManifest.xml`, `Modal.tsx`, 7 Modals):** Added `android:windowSoftInputMode="adjustResize"`, refactored `Modal.tsx` to single-scroll percentage height (`max-h-[96%] sm:max-h-[90%]`) without idle CSS `transform` or nested `dvh` caps, added auto `scrollIntoView` on input focus, and removed redundant nested `max-h-[*dvh]` wrappers across `QuickAddModal`, `AssetModal`, `GoalModal`, `LiabilityModal`, `PeopleEntryModal`, `AccentColorModal`, and `WelcomeLandingView` Restore.
- **Release Notes & Update Modal (`release.yml`, `updater.ts`, `UpdateModal.tsx`, `public/version.json`):** Placed `What's New` at the top of release notes, updated `parseChangelog()` to extract only current highlights before historical dividers, formatted bold titles cleanly without raw Markdown, and restricted the pre-v2.1.0 Android reinstall banner to versions `< 2.1.0`.
- **Biometric Onboarding & Delete Cleanup (`OnboardingModal.tsx`, `SettingsView.tsx`):** Added an optional Fingerprint / Face Unlock opt-in during password-protected vault creation, surfaced Biometric Unlock guidance on passwordless vaults in Settings, and cleared Android biometric secrets when deleting a vault.

---

## [2.3.0] - 2026-12-17 — Biometric Unlock, Plans Calendar + EMI Radar, Group Trips Split Simplifier & High-Contrast Engine

### Added & Improved
- **Hardware Android Biometrics & 1-Tap Privacy Shield:** Hardware-bound KeyStore `CryptoObject` fingerprint/biometric unlock (`GrowLedgerBiometricPlugin.java`, `nativeBiometric.ts`, `LockScreen.tsx`), 1-tap Privacy toggle in Simple Mode (`SimpleHomeView.tsx`), and `startInPrivacyMode` preference (`PrivacyContext.tsx`, `SettingsView.tsx`).
- **Notifications & Multi-Reminder Engine:** Android runtime permission checks, multi-offset + custom-time bill reminders (`Same Day`, `1/3/7 Days Before`), and multiple custom recurring reminders (`Daily` / `Weekdays` / `Weekends`).
- **Plans Calendar & Subscription/EMI Radar:** Monthly `List | Calendar` toggle (`PlansCalendarView.tsx`), Monthly Recurring Burn & Due Next 7 Days metrics, and `"↑ +X% hike"` price hike alerts (`PlansView.tsx`).
- **Group Trip / Roommate Split Simplifier:** `Udhar & IOUs | Groups & Trips` workspace (`GroupTripsTab.tsx`, `splitSimplifier.ts`) with Equal/Custom splits and 1-click **"Settle & Record in Ledger"** account sync.
- **High-Contrast Accent Engine:** 6 accent presets + Hue/Saturation sliders + `>= 6.5:1` High-Contrast readability mode (`AccentColorModal.tsx`, `themeColor.ts`).
- **Update Modal UI & Security/Ledger Hardening:** Polished Calm Money `UpdateModal.tsx`, `computeAccountLedgerDeltas` single source of truth, Android R8 minification & IME keyboard insets, and zero ESLint warnings.

---

## [2.2.1] - 2026-12-16 — Deep Vault Merge, Passwordless Restore, Notch/Toast Fixes, Close Auto-Backup & Auto-Update Fix

### Added & Improved
- **Deep Vault Merge & Interactive Account/Category Matcher:** Settings Import lets you either **Merge into current vault** (no new password prompt, interactive Account & Category matching dropdowns, 2-tier duplicate skipping, full 14-type FK remapping, and live balance preview) or **Create a new vault** (pre-filled name + optional passwordless).
- **Passwordless Restore & Unified Password Checklist:** `LockScreen`, `WelcomeLandingView`, and `UniversalBackupCard` support restoring encrypted/plain backups as passwordless; `OnboardingModal`, Restore, and `SettingsView` display the live `10+ chars, A-Z, a-z, 0-9, symbol, match` checklist consistently.
- **Delete Vault Verification & Empty-Vault Report Guards:** Deleting a password-protected vault verifies your Master Password; Retrospective Audit and Financial Health Score show honest empty states when a vault/period has 0 transactions.
- **Developer Notices & Automatic Update Popups:** Fixed `checkDailyUpdate` so fresh app launches check for updates automatically across all platforms (`1h` repeat cap, no offline lockouts); added a **Developer Notice** button in Settings and independent First Demo / First Real Vault triggers.
- **Android Notch Safe-Area, Toast Wrapping & Desktop Close Auto-Backup:** Added Android 15/16 `WindowInsetsCompat` padding in `MainActivity.java`, wrapped long backup toast filenames beside `Share`, added platform-specific auto-backup paths + **Open Backup Folder** on Desktop & Android, and coordinated Electron window close flush via `app-prepare-close`/`app-close-ready` IPC.

---

## [2.2.0] - 2026-12-16 — Calculator & Tools, Fixed Sidebar, Visual Reports, Custom Themes & Multi-Vault UX

### Pre-v2.1.0 Android Upgrade Notice (Older Signing Key)
- **Already on v2.1.0+?** Install `GrowLedger-Android-v2.2.0.apk` normally over your existing app — your encrypted vault stays untouched.
- **Still on v2.0.0 or earlier?** Because the release APK signing key rotated out of source control into GitHub Secrets in v2.1.0: first save a `.growledger` backup in **Settings → Backup**, uninstall the older APK, install **v2.2.0**, and restore your `.growledger` file.

### Added & Improved
- **12-Digit Desk Calculator & Tools**: Full memory (`M+`, `M-`, `MR`, `MC`), Grand Total (`GT`), Mark-Up (`MU`), unlimited `CHECK ▲/▼` & `CORRECT` history, `+/-`, `00`, `%`, `AC`, `C/⌫`, desktop keyboard bindings, dynamic per-tab header, URL deep-linking, and 1-tap clipboard copy.
- **Instant Zero-Reload Navigation, Fixed Sidebar & Crore Scaling**: Permanently mounted `AppLayout` + route preloading, pinned `fixed` Sidebar with native document scroll (no scroll jitter), `.gl-page-enter` transitions, fluid `.num-hero`/`.num-kpi`/`.num-card` sizing for ₹100+ Crore balances across `360px`–`1440px`, Security Spec popup in Settings, and cross-view `[data-record-id]` highlight deep-linking.
- **Dashboard & Household Cash Accuracy**: Separated `pureDebtTotal` from `reservedTotal` (*Holding for Others*), surfaced People Ledger & Settlement records in Recent Entries, rendered `HouseholdCashCard` unconditionally with 1-tap **Log Spend**, and prompted *Set as Starting Cash Balance* vs *Record as Cash Added* when counting from `₹0`.
- **Account Lifecycle, Drag-and-Drop & QuickAdd Memory**: Mouse drag-and-drop + Move Earlier/Later account reordering (`displayOrder`), 3-option **Delete Account** wizard (Preserve / 1-Click Move / Delete All), hidden Bank/Last-4 fields on `cash` accounts, and persisted `growledger_last_account_id` across all `QuickAddModal` modes.
- **Multi-Vault Passwordless UX & Welcome Shortcuts**: Demo enclaves are passwordless; manual Lock + 1-click unlock/switch works for Demo and passwordless vaults across `LockScreen`, `Header`, `FamilyOverviewView`, and merged vault modals; added direct **Welcome Page** links in `Sidebar`, `Header`, and `SimpleHomeView` and fixed sticky header overlap.
- **Visual Reports Hub & Custom Accent Color Engine**: Upgraded Reports across 5 tabs with KPI delta cards, runway cards, and color-coded Ratio diagnostic tiles with drill-downs (preserving CSV/Excel/PDF exports); added 4th **Custom** accent color picker with WCAG AA Light/Dark auto-contrast.
- **Native Android `Downloads/GrowLedger`, Remote Notices & CI Fixes**: Registered `GrowLedgerFilesPlugin.java` (`Downloads/GrowLedger` saves, Share Sheet, same-day dedup, `5–30` retention), refreshed `public/notice.json` (`v2.2.0-feedback-welcome` with Instagram `@krrish_1411` & GitHub Issues), fixed Linux `.AppImage`/`.deb`/`.tar.gz` URLs, and fixed duplicate GitHub Pages artifact errors on CI re-runs.

---

## [2.1.0] - 2026-12-15 — Family Cash, Security Hardening & Scale

### Added & Improved
- **Simple Mode & Household Cash**: Big-button Simple Mode (`English` / `हिन्दी` / `ગુજરાતી`), *Count Cash* reconciliation, Weekly Envelope + shareable summary image, dynamic reorderable Quick Expense presets, 2-day count nudge, Today's Entries with instant Undo, 1-tap encrypted backups, evening notification reminders, and encrypted `household_prefs` vault persistence.
- **Passwordless Vaults & Unlock Security**: Optional "Skip password" vaults (`Settings` toggle, password-enforced backups), zero pre-delay on valid passwords, exponential backoff + live countdown banner after 5 failed unlocks, password strength meter, and `1 / 5 / 15 / 30 / 60 min` auto-lock options.
- **Android Key Rotation & Minimal Permissions**: Rotated APK signing into GitHub Secrets (`android-build.yml` + `build.gradle`), removed broad `READ_MEDIA_*` / `EXTERNAL_STORAGE` / `MODIFY_AUDIO_SETTINGS` permissions so file/photo attachments use Android's on-demand OS picker, and added `[REINSTALL_REQUIRED]` update warnings.
- **Remote Announcements (`public/notice.json`)**: Read-only announcement pop-up fetched safely from `raw.githubusercontent.com` when auto-checks are enabled, dismissed once per announcement ID.
- **CA Accounting, Performance & Scale**: 2x faster vault unlock (`600k` fast-path), Group Split double-debit fix, unified Dashboard & Reports Net Worth, People Ledger Cards/Compact Table view & 25-row pagination, Transactions 100-row pagination for `10,000+` entries, strict statement date validation, clean PDF exports, Electron `meta_json` + WAL safe backups, and XSS/CSV formula-injection hardening.

---

## [2.0.0] - 2026-12-11 — GrowLedger: Count it. Grow it.

### Added & Improved
- **Rebranded to GrowLedger (`v2.0.0`)**: Updated app name, tagline (*Count it. Grow it.*), Rupee (`₹`) app icons across Web/PWA/Desktop/Android, and GitHub release workflows.
- **Calm Money UI & Readability**: Pine, Neel, and Gulal palettes in Light & Dark modes with high-contrast `--muted` tokens and upgraded `text-sm` descriptions across Settings, People, Welcome, and all views.
- **Global Floating `+ Quick Add` & `Ctrl+K` Command Palette**: Live math evaluation (`150+150 = 300`), top 4 frequent categories + searchable dropdown, last-used account memory, Portal-based `StyledSelect` & `StyledDatePicker`, and collapsible Notes/Tags/Attachments with pinned footers.
- **Standard Basic Calculator & Persistent State**: Built-in Basic Calculator with saved calculation tape; all financial calculators persist inputs across navigation.
- **AES-256-GCM Encrypted Auto-Backup on Close**: Desktop Electron silent save, Android background snapshot, and Browser `.growledger` auto-download on tab close.
- **Skippable 3-Step Onboarding Quick Tour**: Appears once per newly created vault with 1-click Skip.

---

## [1.0.0] - 2026-10-01 — Official Production Release

### 🚀 Production Milestones & Stability Polish
- **Official General Availability (v1.0.0)**: Zero-cloud, 100% offline, institutional-grade personal wealth operating system across Web, Desktop (Linux, Windows, macOS), and Android.
- **Restore Vault Password Workflow Fix**: Full master password creation and confirmation UI added for unencrypted portable snapshots, resolving the *"Please enter a password to protect this vault"* error.
- **Welcome Screen Restore Hub**: "Restore Old Vault" actions integrated directly into the Welcome Landing Header, Hero Section, and Bottom CTA, allowing fresh installs to restore backups immediately without creating dummy vaults.
- **Linux AppImage & Desktop External Links Fix**: External web links, GitHub release downloads, and documentation links now open directly in the user's default desktop browser via Electron shell integration.
- **In-App Irreversible Vault Deletion**: Replaced browser-native `prompt()` and `alert()` with a secure in-app danger modal requiring typed confirmation, ensuring smooth vault deletion on Linux AppImage, Electron, Android, and web.
- **Eliminated False Update Prompts**: Synchronized application versioning and release comparators so updated installations never trigger false update notices.
- **Native Drive & Explorer Parity**: Complete file management suite featuring rubber-band marquee selection, keyboard navigation (`↑↓←→`, `Enter`, `Backspace`), multi-item clipboard (`Ctrl+X`, `Ctrl+C`, `Ctrl+V`), and Google Drive-style floating action pill.
- **Universal Multi-Attachment Hub**: Encrypted AES-256 storage with two-tier split-payload architecture (< 50ms unlock, < 30MB RAM overhead for 1,000+ files).
- **Double-Entry Ledger Integrity**: 1-paisa real-time balance calculations, automated ledger reconciliation, and custodial third-party asset segregation.

---

## [1.0.0-beta.7] - 2026-09-22

### 🗂️ Drive UX Overhaul — Google Drive / Native Explorer Parity

#### Multi-Select & Keyboard Navigation
- **Rubber-band Marquee Selection**: Click-drag anywhere on the canvas to draw a selection rectangle — all items inside are instantly selected, exactly like Google Drive Desktop or Windows Explorer.
- **Ctrl+A — Select All**: Selects every visible file and folder in the current directory simultaneously.
- **Keyboard Arrow Navigation**: `↑ ↓ ← →` move the keyboard focus cursor through items; `Enter` opens/previews; `Backspace` navigates up one folder level — matching native OS file manager behavior.
- **Single-click Highlight, Double-click Open**: Items highlight (select) on first click; folders open only on double-click or `Enter` — no accidental navigation.

#### Clipboard Engine & Copy / Paste
- **Multi-item Cut / Copy / Paste**: Select any mix of files and folders, then `Ctrl+C` (copy), `Ctrl+X` (cut), or `Ctrl+V` (paste) — same as any native file manager.
- **Cut Visual Indicator**: Cut items render with `opacity-50` and a dashed brand-colored border so users always know what is staged for move.
- **Drag-and-drop Move to Folder**: Drag selected items and drop them onto a target folder card to move them instantly.

#### Persistent Clipboard / Action Bar
- **Fixed Full-Width Selection Bar**: When items are selected the entire top toolbar becomes the contextual action bar — `[✕ clear] [N items selected] [action buttons scrollable strip]` — never clips or overflows on any screen size.
- **Floating Clipboard Paste Bar**: When items are Cut or Copied a floating pill appears centered at the bottom of the canvas (Google Drive style) showing the clipboard action, item count, target folder hint, and a "Paste here" button. Stays visible until clipboard is cleared or pasted.
- **Canvas Bottom Padding**: Canvas automatically adds `pb-24` when the floating bar is active to prevent content being hidden behind it.

#### Mobile & Touch Fixes
- **Mobile Sidebar Slide-over Drawer**: Full-screen overlay drawer on mobile with smooth slide-in/out — no more sidebar-only view blocking the content.
- **Touch-accessible ⋮ Menus**: Options (`⋮`) buttons on folder and file cards are always visible on mobile (where hover doesn't exist) and hidden-until-hover on desktop.
- **Mobile Selection Bar**: Selection action strip uses `overflow-x-auto` + `no-scrollbar` — action buttons scroll horizontally without clipping on any phone screen.

#### Context Menu & UX Polish
- **Context Menu Edge Clamping**: Right-click context menu is now bounded with `Math.max(12, ...)` on all four edges — never appears off-screen or clipped on mobile.
- **List View — Full Folder Name Display**: Folder names in List View are no longer truncated — long names wrap properly in a flex column layout.
- **File Preview Restoration**: PDF and image previews now load via isolated Blob URLs — "File data payload is not available" error eliminated.

### 🔗 Attachment & Linking Engine
- **Attach from Drive to Entries**: Any file inside the Drive can be linked to any Transaction, Asset, Liability, Savings Goal, or People entry directly from the Document Hub — no need to re-upload.
- **Unlink Button in Inspector**: Right-side detail inspector panel shows all linked entries with an `Unlink` button and entry navigation arrow for each linked entity.
- **Conditional Linked Entries Section**: The "Linked Entries" section in the inspector only renders when at least one entry is actually linked — no phantom empty sections.

### 📊 Storage Meter Fix
- **Accurate Storage Calculation**: `DriveDatabaseUsageMeter` now correctly aggregates all payload blob sizes — previously under-reported due to missed payload key enumeration.

### 🐛 Bug Fixes
- **`liabilitys` → `liabilities` typo fixed** in `DocumentDetailModal`.
- **VaultContext Payload Isolation**: File binary data is now stored under `payload_<docId>` key, preventing payload cross-contamination between documents.

---

## [1.0.0-beta.6] - 2026-09-22

### 📁 Universal Multi-Attachment Engine Everywhere
- **Multi-Attachment Support**: Attach multiple receipts, deeds, agreements, IOUs, bank passbooks, and goal brochures directly to any **Transaction**, **Asset**, **Liability / Loan**, **Savings Goal**, **People Ledger Entry**, or **Account**.
- **Bi-Directional Entity Linking**: Files attached inside any modal automatically index into the central Document Hub; conversely, any file in the Document Hub can be dynamically linked to or unlinked from multiple entities at any time.
- **Smart Optimized vs. Original RAW Toggle**: Complete sovereign control for users to store bit-for-bit uncompressed original files or apply smart client-side 1080p canvas WebP/JPEG compression for massive disk savings.

### 🗄️ Central Document & Attachment Hub
- **Dual Platform Personality**:
  - **Android File Manager View**: Mobile-first file manager interface (inspired by Google Files / Samsung My Files) featuring segmented internal vault storage cards, category touch tiles (Images, PDFs, Deeds, Receipts), collections carousel, folder drill-down, and mobile FAB with action bottom sheets.
  - **Google Drive Web & Desktop Workspace**: Cloud storage workspace layout featuring a left navigation tree (`+ New`, My Drive, Recent, Starred, Linked Entities), clickable breadcrumbs, centered search bar, right details inspector panel (`I`), right-click context menu, and an interactive keyboard shortcuts engine.
  - **Working Keyboard Shortcuts Suite**: Instant navigation via keyboard (`/` focus search, `↑↓←→` navigate items, `Enter` preview, `Del` delete, `V` toggle view, `I` inspector, `N` new folder, `U` upload, `S` star, `Ctrl+A` select all, `?` shortcuts cheat sheet).
- **Anti-Clutter Folder Organization**: Pre-built system folders (`Receipts`, `Deeds`, `Loans`, `People`, `Bank`, `Tax`, `Unfiled`) plus user-created custom folders with customizable colors and emoji icons.
- **Sub-5ms Ultra-Fast Search**: High-speed full-text search across document names, notes, tags, and linked entity names with instant client-side filtering.
- **Dual Visual Modes**: Seamless toggle between a Visual Media Gallery Grid and a Dense Structured Table.
- **Interactive Lightbox Viewer**: High-fidelity in-app viewer for images and PDFs with smooth pan/zoom, 90-degree rotation, folder transfer, and sovereign file download.
- **Storage Consumption Meter**: Real-time breakdown of total storage utilized by attachments in the encrypted vault.

### ⚡ Two-Tier Split-Payload Storage Architecture
- **Sub-Second Vault Unlock (< 50ms)**: Separates lightweight searchable metadata (`DocumentRecord`) from heavy binary payloads (`doc_payload`).
- **Low RAM Overhead (< 30MB)**: Prevents browser webview memory exhaustion and UI freezes when managing 1,000+ attachments by lazy-loading file blobs on demand only when opened.

### 🎯 Hero Card 1-Paisa Reactivity & Core Fixes
- **Exact Paisa Reactivity**: Resolved cash balance freeze; all fractional amounts down to 1 paisa (₹0.01) immediately update the Hero card cash balance in real time.
- **Asset Redemption**: Dedicated 'Redeem' tab in the Add Entry modal with proceeds account routing and NAV valuation calculations.
- **Debt & Loan Full Payoff**: Dedicated 'Loan / Debt Repaid' mode with one-click full payoff and automatic status settlement.
- **Android In-Place Update Fix**: Android package installer compatibility with explicit v1/v2/v3 signatures, permanent release keystore, and disabled testOnly flag (`versionCode 6`).

---

## [1.0.0-beta.5] - 2026-09-22

### 🐛 Bug Fixes & Architectural Improvements
- **Hero Card Real-Time Reactivity**: Instant live updates down to the single paisa for every transaction without freeze or stale caching.
- **First-Class Asset Redemption**: Direct dedicated 'Redeem' tab in Add Entry modal with proceeds account routing and NAV valuation calculations.
- **Debt & Loan Full Repayment**: Dedicated 'Loan / Debt Repaid' mode with one-click full payoff and automatic status settlement.
- **Android In-Place Update Fix**: Android package installer compatibility with explicit v1/v2/v3 signatures, permanent release keystore, and disabled testOnly flag.

---

## [1.0.0-beta.2] - 2026-09-16

### 🎨 Brand Identity Overhaul & Multi-Platform Native Icons
- **Brand Emblem Integration**: Replaced monochrome Rupee icon with the official graphical brand identity badge featuring the midnight navy shield (`#1c263e`), golden house ("GHAR"), emerald financial growth chart ("Khata"), golden Indian Rupee coin (`₹`), and base star seal.
- **Windows Desktop**: Generated true multi-resolution `build/icon.ico` with 7 embedded mipmap layers (`256x256`, `128x128`, `64x64`, `48x48`, `32x32`, `24x24`, `16x16`) for crisp taskbar, Alt-Tab, and Explorer rendering.
- **macOS Desktop**: Generated binary `build/icon.icns` container with 10 standard Apple PNG chunks (`icp4` through `ic10`, 16px up to 1024px Retina).
- **Linux Desktop**: Generated discrete PNG icon suite in `build/icons/` (`16x16` to `512x512`) and `build/icon.png` (512x512) for AppImage, Debian `.deb`, and `tar.gz` packages.
- **Android Adaptive Icons**: Implemented full adaptive icon set across `mdpi` (108px), `hdpi` (162px), `xhdpi` (216px), `xxhdpi` (324px), and `xxxhdpi` (432px) centered within the 66dp safe zone over `#1c263e` background; generated legacy square and circular launcher icons; removed legacy plain rupee vector file.
- **Web & PWA**: Updated `public/favicon.svg` with embedded high-resolution SVG badge, generated `favicon-32x32.png`, `apple-touch-icon.png` (180x180), `pwa-192x192.png`, and `pwa-512x512.png`; aligned `theme-color` to `#1c263e`.

### ⚡ Global Dynamic P2P Sync Engine
- **Duplex Background Sync**: Connected full-duplex dynamic P2P synchronization directly into `VaultContext` with debounced auto-broadcasting on any local mutation.
- **Echo Loop Prevention**: Added `isApplyingRemoteSyncRef` protection to prevent incoming remote sync messages from triggering redundant echoes back to peer devices.
- **Master Device Reset**: Introduced `resetMasterStatus()` on new sessions and added a 1-click **Primary Master Selection** toggle ("Make This Device Master" / "Pull Master from Remote") to eliminate duplicate accounts and clutter on initial pairing.
- **PIN Stability**: Fixed PIN input flash during active WebRTC pairing negotiation.

### 🔔 Native Scheduled Reminders & Notifications
- **Android Local Notifications**: Integrated `@capacitor/local-notifications` with a high-importance `reminders` notification channel with sound, vibration, and light accents.
- **Configurable Reminder Timing**: Added customizable bill and goal reminder alerts scheduled at 9:00 AM (On Due Date, 1 Day Before, 2 Days Before, 3 Days Before, 7 Days Before).
- **Cross-Platform Fallback**: Integrated Electron OS notification bridge via IPC and HTML5 Web Notifications with permission negotiation.

### 🧮 Financial Calculators Suite & Amortization Engine
- **6 Institutional Calculators**: Added dedicated `/calculators` suite featuring SIP, Step-Up SIP, Lumpsum, SWP, FIRE Runway, and Loan Schedule.
- **0% Baseline Flexibility**: Sliders now start from **0%** return rate to allow zero-growth baseline testing.
- **Interactive Loan Amortization**: Added full month-by-month and year-by-year principal/interest payoff schedules with an interactive Prepayment savings simulator.

### ⚖️ Account Reconciliation Diff Modal & Guards
- **Discrepancy Inspector**: Built `ReconciliationDiffModal` showing a side-by-side comparison of Stored Balance vs Calculated Ledger Balance with live delta calculations.
- **Granular Adjustments**: Per-account checkboxes allowing users to select which accounts to reconcile without forcing global overwrites.
- **Demo Data Safety Guard**: Added confirmation modal dialog before loading demo data to prevent accidental vault overwrites.

### 📱 Lifelog Mobile Parity & UI Polish
- **Hardware Integration**: Added `@capacitor/status-bar` and `@capacitor/app` for native status bar styling, hardware back button routing, and tactile haptic feedback.
- **Safe Area Insets**: Handled notch and gesture bar insets via `env(safe-area-inset-top)` and `bottom` on header and bottom navigation bars.
- **AST Markdown Parser**: Ported zero-dependency AST parser for rich, safe rendering in Notes with Android preview overflow fixes (`break-words`, `overflow-x-hidden`) and note session auto-restore.
- **Responsive Typography**: Scaled Executive KPI cards (`text-lg sm:text-[24px] truncate`) and Dashboard Available-to-Spend hero display (`text-2xl sm:text-[38px] lg:text-[42px]`) with mobile line clamping.
- **Decimal Precision & Baseline**: Fixed `isTxAfterBaseline` to inclusive `>=` comparison, and formatted fractional amounts $< 1000$ to 2 decimal places (e.g. ₹0.10, ₹0.50).

---

## [1.0.0-beta.1] - 2026-09-16

### Initial Beta Release
- **Sovereign Vault**: Zero-cloud, 100% offline, AES-256-GCM client-side encrypted vault.
- **Desktop SQLite**: Embedded native SQLite via Node 22 `node:sqlite` (`DatabaseSync`) for Electron with WAL journal mode and atomic `VACUUM INTO` backups.
- **Multi-Platform CI**: Automated GitHub Actions matrix building Android APK, Windows Setup & Portable `.exe`, Linux AppImage/DEB/tar.gz, macOS DMG/ZIP, and Web static PWA.
- **In-App Auto-Updater**: SemVer 2.0.0 background update checker querying GitHub Releases and canonical `version.json`.
- **Obfuscation & Camouflage**: Production code protection with control flow flattening, string encryption, Duress PIN, and Decoy Vault.
- **Financial Architecture**: Net Worth tracking, Cashflow forecast, Burn Radar, CFA-grade Emergency Runway Survival Meter, Schedule AL compliance, and retina PDF exports.
