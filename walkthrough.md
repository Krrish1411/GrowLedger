# GrowLedger — Comprehensive Audit Walkthrough & Security Summary

# Security Summary

## Issues Fixed
- **Document Preview Injection Hardening (`src/components/documents/DocumentDetailModal.tsx`)**: Replaced unsafe raw HTML writing when opening a vault document in a new tab with strict `data:`/`blob:` URL validation, safe Blob conversion (forcing HTML/SVG/JS/XML uploads to render as harmless plain text), `noopener,noreferrer` isolation, and automatic memory cleanup.
- **Markdown Link Protocol Restriction (`src/utils/markdown.tsx`)**: Restricted clickable links inside Notes so only `https:`, `http:`, and `mailto:` addresses can render as hyperlinks, blocking script-execution URLs, and added `noopener noreferrer` on all external links.
- **Desktop Auto-Backup Path Hardening (`electron/main.cjs`)**: Hardened the `save-auto-backup` desktop bridge so filenames are stripped to safe base names, traversal characters are removed, and both write and cleanup operations verify the resolved path stays strictly inside `Documents/GrowLedger Backups`.
- **Spreadsheet Formula Injection Protection (`src/services/export.ts`, `src/components/reports/PnLStatementSection.tsx`)**: Prefixed exported CSV fields starting with `=`, `+`, `-`, `@`, tab, or carriage-return characters with a leading apostrophe so malicious transaction notes or contact names cannot execute formulas when opened in Excel or LibreOffice Calc.
- **Android Mixed-Content Restriction (`capacitor.config.ts`)**: Disabled `allowMixedContent` on Android so the WebView cannot load insecure `http://` subresources.
- **Desktop SQLite Vault Metadata & Safe WAL Restore (`electron/db.cjs`, `src/db/sqliteElectronAdapter.ts`)**: Added `meta_json` persistence so security-critical flags (`iterations`, `passwordless`, `decoyConfig`) survive Desktop restarts, flushed WAL journals cleanly before database export, and safely closed/cleaned `-wal`/`-shm` files during SQLite restore.

## Needs Follow-Up
- **Android Release Keystore & Signing Passwords (`android/app/build.gradle`, `android/app/khataghar-release.keystore`)**: The release signing keystore file is committed in the repository and its passwords (`khataghar123`) are currently hardcoded in `build.gradle`. Before publishing publicly or distributing signed APKs widely, move the keystore out of Git, rotate the signing password, and load signing credentials from local environment variables or CI secrets.
- **Unused Android Permissions (`android/app/src/main/AndroidManifest.xml`)**: The manifest currently requests microphone/audio and broad media permissions (`RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`, `READ_MEDIA_VIDEO`, `READ_MEDIA_AUDIO`) that the app does not use. Removing unused permissions will improve user trust and simplify Play Store / F-Droid reviews.

## Verification
- Automated suite (`npm test`): **19 test files, 85 tests passed** (including 6 new audit regression tests for Spendable IOU isolation, derived dues auto-close, split-transaction reversal on delete, multi-month DTI normalization, credit card debt ratios, and paid-bill insight filtering).
- Type checking (`npx tsc --noEmit`), production build (`compile_applet`), and lint check (`lint_applet`) verified clean with 0 errors.
- Live headless browser walkthrough on desktop (`1440×900`) and mobile (`390×844`) verified Dashboard, Quick Add, People Ledger Cards & Table views, Reports & P&L Statement, Financial Health Score, and Simple Mode redirection with **0 console errors and 0 failed requests**.

## PoC Verification

### 1. Document Preview Untrusted HTML/SVG Neutralization
- **Before**: Clicking "Open in New Tab" on an uploaded `.html` or `.svg` file wrote the decoded document directly into a blank window via `document.write()`, executing embedded `<script>` tags inside the app's origin with access to IndexedDB and memory.
- **After**: `handleOpenInNewTab()` validates `data:`/`blob:` URLs, rewrites active MIME types (`text/html`, `image/svg+xml`, `application/xhtml+xml`, `text/xml`, `application/javascript`) to `text/plain` when building the `Blob`, opens with `noopener,noreferrer`, and revokes the temporary object URL after load. Active scripts now display harmlessly as plain text and cannot access the opener window.

### 2. Markdown Note `javascript:` Link Blocking
- **Before**: A note containing `[Click](javascript:alert(1))` rendered an `<a href="javascript:alert(1)">` anchor tag.
- **After**: `renderInlineMarkdown()` parses the URL protocol and allows only `https:`, `http:`, and `mailto:`; any other scheme renders as inert text without a clickable link.

### 3. Desktop Auto-Backup Filename Traversal Blocking
- **Before**: The Electron `save-auto-backup` handler joined `backupsDir` directly with a renderer-supplied `filename` without checking for `../` path segments.
- **After**: `electron/main.cjs` normalizes with `path.basename()`, strips unsafe characters and leading dots, and enforces `path.resolve(targetPath).startsWith(backupsDir + path.sep)` before writing or pruning backup files, returning an error if a path escapes the backup folder.
