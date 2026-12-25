# Graph Report - beta  (2026-12-22)

## Corpus Check
- 294 files · ~347,298 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: (none) 6, .properties 2, .pro 1)

## Summary
- 2623 nodes · 8037 edges · 129 communities (108 shown, 21 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 238 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `938dc764`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- formatCurrency
- WebRTCSyncEngine
- cn
- Modal
- NotificationSettingsCard.tsx
- types.ts
- CalculatorsView.tsx
- PeopleLedgerView.tsx
- with
- Account
- export.ts
- storage.ts
- db.cjs
- AppLayout.tsx
- types/index.ts
- UniversalBackupCard.tsx
- deploy-pages
- SettingsView.tsx
- ReconciliationDiffModal.tsx
- VaultProvider
- with
- accountLifecycle.ts
- Changelog
- generateUUID
- CategoryModal.tsx
- processFileForVault
- SettingsSecurityTab.tsx
- ThemeContext.tsx
- App.tsx
- fileSaver.ts
- services/updater.ts
- Transaction
- InternxtFileIcon.tsx
- UpdateModal.tsx
- react
- GoogleDriveView
- ImportView
- GroupTripsTab
- NotesView
- dependencies
- with
- lucide-react
- NoticeModal.tsx
- QuickAddModal
- useDriveShortcuts.ts
- 🏛️ KhataGHAR: Full A-to-Z Feature Architecture & Blueprint
- ratios.ts
- GrowLedgerFilesPlugin
- devDependencies
- useAuth
- Sidebar.tsx
- dependency-review.yml
- ledger.ts
- ImportView.tsx
- compilerOptions
- GrowLedgerBiometricPlugin
- cleanup-runs.yml
- package.json
- householdPrefs.ts
- attributes
- Current Status (Done)
- WelcomeLandingView.tsx
- CountNudge.tsx
- PresetChips.tsx
- WebApp-to-Electron Master Production Skill
- body
- DailyGuideModal.tsx
- AuthContext.tsx
- round2
- vaultMerge.ts
- AccountsView
- ExampleInstrumentedTest.java
- vite.config.ts
- scripts
- householdCash.ts
- 🏛️ Institutional Craft & High-Aesthetic Frontend Design System
- 🏛️ KhataGHAR: Master Financial Architecture & Engineering Specification
- KhataGHAR — Pending Features & Future Roadmap
- shortcutsDeepLink.ts
- 5. Cross-Platform & Governance Rules
- 🚀 Key Feature Pillars in v1.0.0
- CommandPalette.tsx
- GrowLedgerBiometricPlugin
- @capacitor/core
- 3. Folder Map
- 🛠️ Detailed Audit & Changelog
- MainActivity
- eslint-plugin-react-hooks
- electron.d.ts
- mobileBridge.ts
- @capacitor/cli
- electron
- @tailwindcss/forms
- deviceKey.ts
- SimpleHomeView.tsx
- PlansView
- Key Checklists for Any Web App to Android APK
- parseStatementDate
- Webapp-to-Android APK: The Ultimate Engineering Guide & Skill Runbook
- SimpleBackupButton.tsx
- The Solution
- AGENTS.md — GrowLedger Agent Instructions
- pull_request_template.md
- 6.1 Desktop Architecture (Tauri v2 + Rust)
- README.md
- SearchableTargetPicker.tsx
- PdfExportModal
- 5. 🔐 Multi-Vault Family & Business Manager Architecture
- handleSelectIndex
- 12. Universal Debugging & Troubleshooting Runbook
- 2-Layer Shield: JavaScript Obfuscation + Android R8/ProGuard
- Security Policy
- 11. Production Release: Keystore & Signing Pipeline
- 7. Native Notifications & Audio Systems (Android 8+ & 13+)
- 1. Core Architecture & Conversion Workflow
- 3. The Sticky Scroll-Lock & Background Scroll-Chaining Bug
- 4. Touch Screen UX: Eliminating Hover Pitfalls
- 5. Virtual Keyboard & Input Handling (The Spacebar Bug)
- 6. Hardware Back Button Navigation Stack

## God Nodes (most connected - your core abstractions)
1. `react` - 142 edges
2. `useVault()` - 140 edges
3. `Modal()` - 115 edges
4. `lucide-react` - 114 edges
5. `Button` - 100 edges
6. `formatCurrency()` - 92 edges
7. `VaultProvider()` - 88 edges
8. `round2()` - 73 edges
9. `Transaction` - 66 edges
10. `AppLayout()` - 62 edges

## Surprising Connections (you probably didn't know these)
- `2. Configure Android `MainActivity` & `styles.xml`` --references--> `MainActivity`  [INFERRED]
  Webapp-2-Androidapk.md → android/app/src/main/java/com/khataghar/app/MainActivity.java
- `Phase E: Security, Import and Platform Features (added 14 Dec 2026)` --references--> `ContactDetailModal()`  [INFERRED]
  PENDING_FEATURES.md → src/components/people/ContactDetailModal.tsx
- `2.2 Strict Double-Entry Balance Integrity` --references--> `reconcileAccounts()`  [INFERRED]
  BLUEPRINT.md → src/context/VaultContext.tsx
- `Added & Improved` --references--> `computeAccountLedgerDeltas()`  [INFERRED]
  CHANGELOG.md → src/domain/ledger.ts
- `Core Capabilities:` --references--> `parseIndianUpiSMS()`  [INFERRED]
  MASTER_FINANCIAL_ARCHITECTURE.md → src/services/parser.ts

## Import Cycles
- None detected.

## Communities (129 total, 21 thin omitted)

### Community 0 - "formatCurrency"
Cohesion: 0.09
Nodes (37): AssetDetailModal(), DebtSimulatorModal(), DebtSimulatorModalProps, PayoffMilestone, ExpenseCategoryItem, ExpenseRadialMeter(), ExpenseRadialMeterProps, DataPoint (+29 more)

### Community 1 - "WebRTCSyncEngine"
Cohesion: 0.07
Nodes (26): arrayBufferToBase64(), base64ToArrayBuffer(), decryptSyncMessage(), deriveSyncKey(), encryptSyncMessage(), keyCache, detectPlatform(), getSessionLatestTs() (+18 more)

### Community 2 - "cn"
Cohesion: 0.13
Nodes (14): Sparkline(), SparklineProps, ConfirmModal(), ConfirmModalProps, HoldToConfirmButton(), HoldToConfirmButtonProps, StatCard(), StatCardProps (+6 more)

### Community 3 - "Modal"
Cohesion: 0.08
Nodes (43): react-dom, AccountModal(), handleSubmit(), RelocateHoldingModal(), AssetModal(), handleSubmit(), ValuationModal(), BudgetModal() (+35 more)

### Community 4 - "NotificationSettingsCard.tsx"
Cohesion: 0.09
Nodes (52): @capacitor/local-notifications@^8.3.1, @capacitor/local-notifications, applySchedule(), getCustomRemindersStorageKey(), getDefaultSuggestions(), loadCustomReminders(), NotificationSettingsCard(), handleAddCustomReminder() (+44 more)

### Community 5 - "types.ts"
Cohesion: 0.05
Nodes (20): 2. State, Auth & Persistence (`src/store/`, `src/context/`), 3. Shared UI Primitives (`src/ui/`, `src/components/common/`), KhataGHAR — AI Codebase Map (Token-Efficient Index), dexie@^4.0.11, dexie, createDatabaseInstance(), IndexedDbAdapter, KhataGharDexieDatabase (+12 more)

### Community 6 - "CalculatorsView.tsx"
Cohesion: 0.11
Nodes (44): applyArithmetic(), buildExpressionFromSteps(), CASIO_MAX_DIGITS, casioAllClear(), casioBackspace(), casioCheckStep(), casioClearEntry(), casioCommitCorrect() (+36 more)

### Community 7 - "PeopleLedgerView.tsx"
Cohesion: 0.11
Nodes (15): ContactDetailModal(), ContactDetailModalProps, ContactModal(), ContactSelect(), ContactSelectProps, EditSettlementModal(), SettleModal(), useHighlightNavigation() (+7 more)

### Community 8 - "with"
Cohesion: 0.04
Nodes (48): name, runs-on, steps, strategy, concurrency, cancel-in-progress, group, env (+40 more)

### Community 9 - "Account"
Cohesion: 0.12
Nodes (41): AccountModalProps, DeleteAccountModalProps, RelocateHoldingModalProps, AssetDetailModalProps, AssetModalProps, ValuationModalProps, BudgetModalProps, GoalModalProps (+33 more)

### Community 10 - "export.ts"
Cohesion: 0.11
Nodes (24): 2026-12-18 — v2.4.1 Visual PDF Dark-Mode Fix, Share Card 3x & Vector PDF Hygiene, Architecture & Design Decisions — GrowLedger, jspdf@^4.2.1, jspdf-autotable@^5.0.9, jspdf, jspdf-autotable, ComprehensivePdfOptions, downloadBinary() (+16 more)

### Community 11 - "storage.ts"
Cohesion: 0.11
Nodes (44): fake-indexeddb, handleVerify(), MergeVaultModalProps, handleSaveDecoy(), handleSyncSubmit(), SyncMergedVaultModalProps, handleExploreDemo(), AuthContextType (+36 more)

### Community 12 - "db.cjs"
Cohesion: 0.10
Nodes (33): ALLOWED_TABLES, assertDbReady(), batchSave(), bulkDeleteRecords(), clearRecords(), countRecords(), createInMemorySqliteFallback(), createSchema() (+25 more)

### Community 13 - "AppLayout.tsx"
Cohesion: 0.10
Nodes (28): 4. Working UI Flows & Features Across Lenses, SupportCoffeeModal(), SupportCoffeeModalProps, AppLayout(), AUTO_BACKUP_CLOSE_KEY, QuickAddModal, Sidebar(), SettingsShortcutsCard (+20 more)

### Community 14 - "types/index.ts"
Cohesion: 0.07
Nodes (46): AndroidFileManagerViewProps, AttachmentFieldProps, DocumentFolderModalProps, DocumentHubPickerModalProps, DocumentUploadModalProps, DriveDesktopWidgetProps, DriveToolsModalProps, GoogleDriveViewProps (+38 more)

### Community 15 - "UniversalBackupCard.tsx"
Cohesion: 0.12
Nodes (31): Added & Improved, 2026-12-18 — v2.3.7 Android Backup Picker, File-Picker Auto-Lock Guard, Tap-to-Confirm Presets & Per-Category Account Memory, 2026-12-18 — v2.4.2 Notice Card Upgrade & Custom Notification Tone, handleFileChange(), MergeVaultModal(), handleSwitchBackupFileSelect(), UniversalBackupCard(), getDecryptedVaultData() (+23 more)

### Community 16 - "deploy-pages"
Cohesion: 0.06
Nodes (38): name, runs-on, steps, concurrency, cancel-in-progress, group, concurrency, environment (+30 more)

### Community 17 - "SettingsView.tsx"
Cohesion: 0.10
Nodes (21): Header(), SupportSettingsCard(), InterfaceLens, LensContext, LensContextType, useLens(), useTheme(), isTouchOrMobileViewport() (+13 more)

### Community 18 - "ReconciliationDiffModal.tsx"
Cohesion: 0.17
Nodes (7): ReconciliationDiffModal(), ReconciliationDiffModalProps, ReconciliationDiffModal, SettingsStorageTab(), StorageDiagnosticsCard(), handlePurge(), loadStats()

### Community 19 - "VaultProvider"
Cohesion: 0.10
Nodes (30): VaultProvider(), addAccount(), deleteAccount(), deleteAsset(), deleteBudget(), deleteCategory(), deleteDocument(), deleteDocumentFolder() (+22 more)

### Community 20 - "with"
Cohesion: 0.06
Nodes (35): name, runs-on, steps, concurrency, cancel-in-progress, group, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD (+27 more)

### Community 21 - "accountLifecycle.ts"
Cohesion: 0.18
Nodes (11): handleChangeRetentionLimit(), AccountDeleteImpact, AccountDeletePlanResult, AccountDeleteStrategy, AUTO_BACKUP_MAX_FILES_KEY, clampRetentionCount(), DEFAULT_AUTO_BACKUP_LIMIT, getAccountDeleteImpact() (+3 more)

### Community 22 - "Changelog"
Cohesion: 0.05
Nodes (43): [1.0.0] - 2026-10-01 — Official Production Release, [1.0.0-beta.1] - 2026-09-16, [1.0.0-beta.2] - 2026-09-16, [1.0.0-beta.5] - 2026-09-22, [1.0.0-beta.6] - 2026-09-22, [1.0.0-beta.7] - 2026-09-22, [2.0.0] - 2026-12-11 — GrowLedger: Count it. Grow it., [2.1.0] - 2026-12-15 — Family Cash, Security Hardening & Scale (+35 more)

### Community 23 - "generateUUID"
Cohesion: 0.07
Nodes (42): handleAddSplitRow(), handleToggleSplit(), addAsset(), addBudget(), addCategory(), addDocument(), addDocumentFolder(), addFolder() (+34 more)

### Community 24 - "CategoryModal.tsx"
Cohesion: 0.23
Nodes (12): handleNameChange(), CURATED_EMOJIS, PRESET_COLORS, CATEGORIZED_ICON_PACK, ICON_MAP, IconPackCategory, IconRenderer(), IconRendererProps (+4 more)

### Community 25 - "processFileForVault"
Cohesion: 0.32
Nodes (7): handleFiles(), handleDrop(), handleDropOnFolder(), generateThumbnail(), ProcessedFileResult, processFileForVault(), readFileAsDataUrl()

### Community 26 - "SettingsSecurityTab.tsx"
Cohesion: 0.13
Nodes (33): Surface, LockScreen(), WelcomeLandingView, OnboardingModal(), handleSubmit(), handleToggleBiometric(), OnboardingModalProps, PasswordRequirementsList() (+25 more)

### Community 27 - "ThemeContext.tsx"
Cohesion: 0.08
Nodes (41): AccentColorModal(), handleHueChange(), handleReset(), handleSaturationChange(), handleSelectHex(), AccentColorModalProps, ColorMode, CUSTOM_CSS_VAR_KEYS (+33 more)

### Community 28 - "App.tsx"
Cohesion: 0.07
Nodes (35): AccountsView, App(), AssetsLiabilitiesView, AuthenticatedApp(), BudgetsGoalsView, CalculatorsView, DocumentsView, FamilyOverviewView (+27 more)

### Community 29 - "fileSaver.ts"
Cohesion: 0.06
Nodes (42): html-to-image@^1.11.13, html-to-image, handleDownload(), handleOpenInNewTab(), handleShare(), handleShareCard(), handleExportCSV(), handleExportCSV() (+34 more)

### Community 30 - "services/updater.ts"
Cohesion: 0.13
Nodes (29): handleOpenDeveloperNotice(), handleCheckUpdates(), baseNotice, feedbackNotice, buildUpdateAvailableNotice(), checkDailyUpdate(), compareSemVer(), detectDistribution() (+21 more)

### Community 31 - "Transaction"
Cohesion: 0.09
Nodes (22): Phase I: Family & Daily-Use Future Gated Features, vitest, EditTransactionModalProps, parseISODateLocal(), toISODateLocal(), weeklyEnvelope(), WeeklyEnvelopeResult, DEFAULT_EXPENSE_PRESETS (+14 more)

### Community 32 - "InternxtFileIcon.tsx"
Cohesion: 0.08
Nodes (5): extractExtension(), FILE_TYPE_MAP, getFileIconSrc(), IconLibrary, InternxtFileIconProps

### Community 33 - "UpdateModal.tsx"
Cohesion: 0.19
Nodes (13): renderChangelogBullet(), UpdateModal(), UpdateModalProps, UpdateModal, UpdateSettingsCard(), handleToggleAutoUpdate(), isAutoUpdateEnabled(), setAutoUpdateEnabled() (+5 more)

### Community 34 - "react"
Cohesion: 0.09
Nodes (34): react, react-router-dom, Card, CardProps, SurfaceProps, DueTodayStrip(), handleConfirmLog(), handleOpenConfirm() (+26 more)

### Community 35 - "GoogleDriveView"
Cohesion: 0.14
Nodes (9): GoogleDriveView(), handleCanvasMouseDown(), handleClearSelection(), handleDeleteSelected(), handleDownloadDoc(), handleDownloadSelected(), handleNavigateUp(), handleOpenFolder() (+1 more)

### Community 37 - "GroupTripsTab"
Cohesion: 0.12
Nodes (9): GroupTripsTab(), handleConfirmSettleTransfer(), handleSaveExpense(), buildEqualShares(), computeGroupBalances(), SimplifiedDebtTransfer, simplifyGroupDebts(), GroupSettlementRecord (+1 more)

### Community 38 - "NotesView"
Cohesion: 0.11
Nodes (13): compressImage(), processAttachmentFile(), ProcessedAttachment, readFileAsDataURL(), inline(), renderMarkdown(), NotesView(), applyFormatting() (+5 more)

### Community 39 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, @capacitor/app@^8.1.1, @capacitor/status-bar@^8.0.3, clsx@^2.1.1, exceljs@^4.4.0, @fontsource/ibm-plex-mono@^5.1.0, @fontsource-variable/bricolage-grotesque@^5.1.1, @fontsource-variable/ibm-plex-sans@^5.1.0 (+12 more)

### Community 40 - "with"
Cohesion: 0.09
Nodes (21): jobs, release, name, on, push, workflow_dispatch, contents, tags (+13 more)

### Community 41 - "lucide-react"
Cohesion: 0.05
Nodes (42): lucide-react, AndroidFileManagerView(), renderFileIcon(), renderFilePreviewBox(), DocumentDetailModal(), handleScheduleRenewal(), DocumentDetailModalProps, DocumentFolderModal() (+34 more)

### Community 44 - "NoticeModal.tsx"
Cohesion: 0.17
Nodes (16): InstagramGlyph(), NoticeModal(), renderLinkIcon(), NoticeModalProps, FeedbackSupportCard(), InstagramGlyph(), getSupportContactChannels(), GITHUB_ISSUES_URL (+8 more)

### Community 45 - "QuickAddModal"
Cohesion: 0.11
Nodes (20): ExpensePresetChips(), clearLongPress(), handlePointerDown(), handleResetAuto(), handleSave(), openEditor(), QuickAddModal(), handleAddSplitRow() (+12 more)

### Community 47 - "🏛️ KhataGHAR: Full A-to-Z Feature Architecture & Blueprint"
Cohesion: 0.06
Nodes (33): 10. 📱 Installable Standalone Offline PWA, 11. 🎨 UI System, Typography & Accessibility, 1.1 Zero-Knowledge Encryption Model, 1.2 Multi-Vault System, 1.3 Offline Backup & Zero-Knowledge Restore, 1.4 Privacy Shield Mode, 1. 🔐 Security, Encryption & Vault Architecture, 2.1 Supported Account Types (+25 more)

### Community 48 - "ratios.ts"
Cohesion: 0.17
Nodes (21): convertToBase(), buildMonthIndex(), computeMoneySummary(), monthKey(), pad(), sumMonth(), toBase(), isOperatingExpenseTx() (+13 more)

### Community 50 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, autoprefixer@^10.4.20, @capacitor/android@^8.5.2, fake-indexeddb@^6.0.0, postcss@^8.5.2, tailwindcss@^3.4.17, @testing-library/react@^16.2.0, @types/node@^22.13.4 (+11 more)

### Community 51 - "useAuth"
Cohesion: 0.18
Nodes (10): UnlockWaitBanner(), MergedVaultModal(), handleCreateMergedVault(), MergedVaultModalProps, SyncMergedVaultModal(), useAuth(), loadAndDecryptVault, renameVault() (+2 more)

### Community 52 - "Sidebar.tsx"
Cohesion: 0.17
Nodes (10): PWAInstallModal(), PWAInstallModalProps, ESSENTIALS_GROUPS, PRO_GROUPS, SidebarProps, usePWAInstall(), computeIsNativeApp(), computeIsPackagedNativeApp() (+2 more)

### Community 53 - "dependency-review.yml"
Cohesion: 0.11
Nodes (17): name, runs-on, steps, jobs, dependency-review, name, on, pull_request (+9 more)

### Community 54 - "ledger.ts"
Cohesion: 0.19
Nodes (14): 1. Pure Domain Logic (`src/domain/` — zero React/DB), advanceDueDate(), buildDuePayTransaction(), syncDerivedDues(), applyAddSettlementWithTx(), applyAddTransaction(), applyDeleteTransaction(), emptyResult() (+6 more)

### Community 55 - "ImportView.tsx"
Cohesion: 0.27
Nodes (9): ColumnMapping, detectHeaderRowIndex(), guessColumnMappings(), parseCSV(), ParsedRawRow, ParsedSMSResult, StagedEntryType, StagedTransaction (+1 more)

### Community 56 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 58 - "cleanup-runs.yml"
Cohesion: 0.12
Nodes (15): runs-on, steps, jobs, cleanup, name, on, schedule, workflow_dispatch (+7 more)

### Community 59 - "package.json"
Cohesion: 0.12
Nodes (15): author, description, electron-builder@^26.15.3, eslint@^9.20.0, jsdom@^26.0.0, typescript@~5.7.2, main, name (+7 more)

### Community 60 - "householdPrefs.ts"
Cohesion: 0.18
Nodes (17): HouseholdReminderCard(), ReminderConfig, getWeeklyHouseholdBudget(), buildMigratedHouseholdPrefs(), DEFAULT_HOUSEHOLD_PRESET_ITEMS, getEffectivePresets(), getEffectiveReminder(), getEffectiveWeeklyBudget() (+9 more)

### Community 61 - "attributes"
Cohesion: 0.13
Nodes (14): description, label, options, placeholder, value, body, attributes, id (+6 more)

### Community 62 - "Current Status (Done)"
Cohesion: 0.15
Nodes (21): 2026-12-18 — v2.4.0 Master Stack Optimization, Custom SVG Charts & Bundle Trim, 2026-12-18 — v2.4.1 SVG Charts Mobile-Width Fix, Cleanup & Version Bump, Current Status (Done), Known Issues / Technical Debt, Next 3 Priorities, Project State — GrowLedger, buildSmoothPath(), CashflowComposedSvgChart() (+13 more)

### Community 63 - "WelcomeLandingView.tsx"
Cohesion: 0.17
Nodes (8): AssembleBlock(), AssembleBlockProps, ScrollProgressBar(), TypewriterHeadline(), TypewriterHeadlineProps, WelcomeLandingView(), WelcomeLandingViewProps, CuratedPalette

### Community 64 - "CountNudge.tsx"
Cohesion: 0.27
Nodes (10): CountNudge(), handleDismiss(), CountNudgeProps, isDismissedToday(), saveDismissToday(), PresetChipsProps, TodayEntriesProps, daysSinceCount() (+2 more)

### Community 65 - "PresetChips.tsx"
Cohesion: 0.11
Nodes (16): DEFAULT_HOUSEHOLD_PRESETS, DEFAULT_PRESET_TRANSLATIONS, getDisplayLabel(), HouseholdPreset, loadHouseholdPresets(), PresetChips(), clearLongPress(), handleConfirmSave() (+8 more)

### Community 66 - "WebApp-to-Electron Master Production Skill"
Cohesion: 0.06
Nodes (30): 1. Core Architecture & Project Structure, 2. Performance, RAM & GPU Optimization, 3. Storage Engine: Native SQLite WAL + Dual-Layer Fallback, 4. Smart In-App Updates & Version Sync Engine, 5. UI Ergonomics, Welcome Page & Monetization, 6. CI/CD Cloud Release Engineering (Zero Local Bandwidth), 7. Documentation, Licensing & Release Hub Standards, 8. Summary Checklist for Any WebApp Transfer (+22 more)

### Community 67 - "body"
Cohesion: 0.15
Nodes (12): description, label, placeholder, body, attributes, id, type, validations (+4 more)

### Community 68 - "DailyGuideModal.tsx"
Cohesion: 0.12
Nodes (16): 2026-12-18 — v2.3.10 Accent Unification, Platform-Aware Search & Smart Daily Auto-Backup, 2026-12-18 — v2.3.8 Master Audit, Dark-Mode Accent Contrast, Settings Reorganization & Auto-Backup on Lock, 2026-12-18 — v2.3.9 Surgical Patch: Auto-Backup on Lock, DailyGuideModal, Invalid-File Toast, Notice Cadence & Simple Mode Top Bar, 2026-12-18 — v2.4.0 Daily Speed, Smart Insights, Android Shortcuts & Desktop CI Serialization, 2026-12-18 — v2.4.1 Desktop CI (macOS & Windows) Lockfile & Workflow Fix, 2026-12-21 — Graphify AST Knowledge Graph & Graph-First AGENTS.md Setup, 2026-12-22 — Beta UI Upgrade: Ambient Wallpaper Engine & 60fps Micro-Interactions, Memory Changelog — GrowLedger (+8 more)

### Community 69 - "AuthContext.tsx"
Cohesion: 0.10
Nodes (22): 4. End-to-End Data & Storage Flows, @capacitor/app, CURATED_PALETTES, HeaderProps, AuthContext, AuthProvider(), unlockVaultWithPassword(), recordFailure() (+14 more)

### Community 70 - "round2"
Cohesion: 0.23
Nodes (16): 1. Mathematical Ledger & Balance Corrections, handleSave(), addAssetTranche(), bulkAddTransactions(), deleteAssetTranche(), deletePeopleEntry(), deleteTransaction(), rebalancePeopleSettlements() (+8 more)

### Community 71 - "vaultMerge.ts"
Cohesion: 0.17
Nodes (15): AccountMergePreview, areCompatibleAccountTypes(), buildVaultMergePlan(), recordAccountEvent(), CategoryMappingSuggestion, CREATE_NEW_TARGET, DuplicateTxPreviewItem, MappingConfidence (+7 more)

### Community 72 - "AccountsView"
Cohesion: 0.12
Nodes (5): DeleteAccountModal(), DeleteAccountModalSubmit, AccountType, AccountsView(), QuickAddModal

### Community 74 - "vite.config.ts"
Cohesion: 0.18
Nodes (8): vite@^6.1.0, vite-plugin-pwa@^0.21.1, @vitejs/plugin-react@^4.3.4, vite, vite-plugin-pwa, @vitejs/plugin-react, pkg, pkg

### Community 75 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, build, cap:open, cap:sync, dev, electron:build, electron:dev, lint (+3 more)

### Community 76 - "householdCash.ts"
Cohesion: 0.16
Nodes (13): DailyGuideModal, WelcomeModal(), handleSetupHouseholdCash(), WelcomeModalProps, handleSetup(), buildHouseholdCashAccountInput(), filterTodayHouseholdTx(), findGroceriesCategoryId() (+5 more)

### Community 77 - "🏛️ Institutional Craft & High-Aesthetic Frontend Design System"
Cohesion: 0.09
Nodes (21): 1.1 The Dual-Theme Canvas Principle, 1.2 Multi-Theme CSS Variables (`src/index.css`), 1.3 Tailwind Configuration (`tailwind.config.js`), 🎨 1. Aesthetic Identity & Color Token Architecture, 📐 2. Canvas Sizing & Viewport Scaling Hierarchy, 3.1 The Flaw to Avoid, 3.2 Responsive Modal Matrix (`src/components/common/Modal.tsx`), 3.3 Modal Invariants (+13 more)

### Community 78 - "🏛️ KhataGHAR: Master Financial Architecture & Engineering Specification"
Cohesion: 0.11
Nodes (17): 1.1 Gross Divestment vs Realized Capital Gain (The Core Divestment Fix), 1. 📐 CA / CFA Financial Model & Accounting Foundations, 2.1 Schedule-Wise Breakdown, 2.2 Income Tax Return (ITR) Reference Matrix, 2. 📊 Institutional Profit & Loss (P&L) Statement Architecture, 3.1 Clutter Prevention & High-Volume Performance, 3. 👥 People Ledger & Custodial Escrow Architecture, 4.1 Custom Categories & Zero-Interest Support (+9 more)

### Community 79 - "KhataGHAR — Pending Features & Future Roadmap"
Cohesion: 0.13
Nodes (14): Architecture & Components, Architecture & Components, Architecture & Components, Feature 1: Android Background SMS & Notification Auto-Reader, Feature 2: Zero-Knowledge Encrypted Cloud Sync, Feature 4: Multi-Currency Live & Cached Exchange Rates, KhataGHAR — Pending Features & Future Roadmap, Objective (+6 more)

### Community 80 - "shortcutsDeepLink.ts"
Cohesion: 0.29
Nodes (7): AppLaunchShortcutAction, consumePendingShortcut(), parseShortcutUrl(), peekPendingShortcut(), PENDING_SHORTCUT_KEY, SHORTCUT_EVENT_NAME, VALID_ACTIONS

### Community 81 - "5. Cross-Platform & Governance Rules"
Cohesion: 0.27
Nodes (11): 1. Zero-Cloud, Privacy & Cryptography Rules, 2. Unlock, Passwordless Vaults & Backup Security, 5. Cross-Platform & Governance Rules, Do Not Break — GrowLedger Invariants & Working Features, handleRestoreSubmit(), handleExecuteCreateNewVaultImport(), handleRestoreSubmit(), importPlainSnapshot() (+3 more)

### Community 82 - "🚀 Key Feature Pillars in v1.0.0"
Cohesion: 0.15
Nodes (12): 1. 🗂️ Native Google Drive & OS Explorer Workspace, 2. 📁 Universal Multi-Attachment Hub & Split-Payload Architecture, 3. 📈 Double-Entry Sovereign Financial Ledger, 4. 🛡️ Enclave Security & Anti-Extortion Defenses, 5. 🔄 Direct Peer-to-Peer Local Device Sync, 6. 📦 Universal Backup & Restore Engine, 🔒 Cryptographic Specification, 💻 Download & Distribution Packages (+4 more)

### Community 83 - "CommandPalette.tsx"
Cohesion: 0.38
Nodes (4): CommandPalette(), CommandPaletteProps, PaletteItem, isMathExpressionQuery()

### Community 86 - "3. Folder Map"
Cohesion: 0.18
Nodes (8): 3. Double-Entry Ledger, Financial Math & Demo Isolation, 1. Overview, 2. Tech Stack, 3. Folder Map, Project Map — GrowLedger (KhataGHAR), buildAccountDeletionPlan(), computeAccountLedgerDeltas(), exportDOMToPDF()

### Community 87 - "🛠️ Detailed Audit & Changelog"
Cohesion: 0.18
Nodes (10): 2. Standalone Offline PWA Implementation, 3. Welcome Screen & Zoom Scaling, 4. Modal Ergonomics & Window Sizing, 5. Record Entry Module Redesign (`QuickAddModal.tsx`), 6. SIP Lots & Asset Detail Overhaul (`AssetDetailModal.tsx`), 7. Living Financial Intelligence & Insights Hub, 8. Repository Version Control & GitHub Sync, 🛠️ Detailed Audit & Changelog (+2 more)

### Community 89 - "eslint-plugin-react-hooks"
Cohesion: 0.40
Nodes (4): eslint-plugin-react-hooks@^5.1.0, typescript-eslint@^8.75.0, eslint-plugin-react-hooks, typescript-eslint

### Community 90 - "electron.d.ts"
Cohesion: 0.40
Nodes (4): ElectronSqliteAPI, ElectronSqliteRow, ElectronSystemAPI, Window

### Community 93 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^8.5.2, @capacitor/cli

### Community 94 - "electron"
Cohesion: 0.50
Nodes (3): { contextBridge, ipcRenderer }, electron@^44.3.0, electron

### Community 96 - "deviceKey.ts"
Cohesion: 0.83
Nodes (3): decryptWithDeviceKey(), encryptWithDeviceKey(), getDeviceBoundKey()

### Community 97 - "SimpleHomeView.tsx"
Cohesion: 0.33
Nodes (9): TodayEntries(), handleDelete(), handleSaveEdit(), TransactionEntryMode, getEffectiveSimpleLang(), tSimple(), DailyGuideModal, QuickAddModal (+1 more)

### Community 106 - "Key Checklists for Any Web App to Android APK"
Cohesion: 0.22
Nodes (8): 1. Viewport & Cutouts, 2. Touch & Scroll Safety, 3. Keystroke & Input Safety, 4. Native Hardware Back Button, 5. Native Notifications & Audio, 6. Code Protection (Anti-Theft), Key Checklists for Any Web App to Android APK, Webapp-to-Android APK Conversion Skill

### Community 107 - "parseStatementDate"
Cohesion: 0.29
Nodes (7): parseCleanAmount(), parseIndianUpiSMS(), processStatementRows(), buildStrictISODate(), parseStatementDate(), handleParseSMS(), handleProceedToReview()

### Community 108 - "Webapp-to-Android APK: The Ultimate Engineering Guide & Skill Runbook"
Cohesion: 0.25
Nodes (7): 10. Icons, Splash Screens & Branding, 8. Data Persistence: Why LocalStorage Fails on Android, Android Adaptive Icons (Android 8.0+ API 26+), Table of Contents, The Hidden Trap, The Solution: IndexedDB Vault, Webapp-to-Android APK: The Ultimate Engineering Guide & Skill Runbook

### Community 109 - "SimpleBackupButton.tsx"
Cohesion: 0.43
Nodes (6): getDaysSince(), getLastBackupAt(), setLastBackupAt(), SimpleBackupButton(), handleBackupNow(), SimpleBackupButtonProps

### Community 110 - "The Solution"
Cohesion: 0.29
Nodes (7): 1. Enable Viewport Cover in `index.html`, 2. Configure Android `MainActivity` & `styles.xml`, 2. Display Cutouts, Camera Notches & Status Bar, 3. Native Status Bar Sync in React, 4. CSS Safe Insets System, The Problem, The Solution

### Community 111 - "AGENTS.md — GrowLedger Agent Instructions"
Cohesion: 0.33
Nodes (5): 1. BEFORE ANY TASK (GRAPH-FIRST + MEMORY), 2. BEFORE EDITING CODE, 3. AFTER EVERY CODE UPDATE (AUTOMATICALLY, WITHOUT BEING ASKED), 4. REPLY FORMAT, AGENTS.md — GrowLedger Agent Instructions

### Community 112 - "pull_request_template.md"
Cohesion: 0.33
Nodes (5): Checklist, How to test, Summary, Type of change, What was changed

### Community 113 - "6.1 Desktop Architecture (Tauri v2 + Rust)"
Cohesion: 0.33
Nodes (6): 6.1 Desktop Architecture (Tauri v2 + Rust), 6.2 Mobile Architecture (Android & iOS via Capacitor 6), 6. 📱 Cross-Platform Architecture: Desktop & Android/iOS, Core Capabilities:, Project Structure (`/src-tauri`):, Why Tauri v2 Over Electron:

### Community 114 - "README.md"
Cohesion: 0.33
Nodes (5): Architecture & Engineering, Core Capabilities, Cross-Platform Downloads, Quick Local Development, Why GrowLedger?

### Community 115 - "SearchableTargetPicker.tsx"
Cohesion: 0.53
Nodes (5): DisplayItem, isPeopleType(), SearchableTargetPicker(), handleKeyDown(), handleSelect()

### Community 116 - "PdfExportModal"
Cohesion: 0.40
Nodes (3): PdfExportModal(), handleDownload(), handleDownloadVisual()

### Community 117 - "5. 🔐 Multi-Vault Family & Business Manager Architecture"
Cohesion: 0.40
Nodes (5): 5.1 The Problem, 5.2 The 1-Master-Password Key Hierarchy (Envelope Encryption), 5.3 Vault Sharing & Delta Merge Import, 5. 🔐 Multi-Vault Family & Business Manager Architecture, Cryptographic Mechanics:

### Community 118 - "handleSelectIndex"
Cohesion: 0.60
Nodes (5): handleSelectIndex(), handleSelectNext(), handleSelectNextRow(), handleSelectPrev(), handleSelectPrevRow()

### Community 119 - "12. Universal Debugging & Troubleshooting Runbook"
Cohesion: 0.40
Nodes (5): 12. Universal Debugging & Troubleshooting Runbook, 1. Minified React Error #300 / #310, 2. Live Chrome Remote Inspect (The #1 Debugging Weapon), 3. `CLEARTEXT_NOT_PERMITTED` Error, 4. Blank White Screen on App Launch

### Community 120 - "2-Layer Shield: JavaScript Obfuscation + Android R8/ProGuard"
Cohesion: 0.40
Nodes (5): 2-Layer Shield: JavaScript Obfuscation + Android R8/ProGuard, 9. Reverse Engineering & Code Theft Protection, Layer 1: JavaScript Obfuscator (Vite Pipeline), Layer 2: Android ProGuard / R8, The Threat

### Community 121 - "Security Policy"
Cohesion: 0.50
Nodes (3): Cryptographic & Network Guarantees, Reporting a Vulnerability, Security Policy

### Community 122 - "11. Production Release: Keystore & Signing Pipeline"
Cohesion: 0.50
Nodes (4): 11. Production Release: Keystore & Signing Pipeline, 1. Generate a 2048-bit RSA Keystore, 2. Configure Release Signing in `android/app/build.gradle`, 3. Build Signed APK & Play Store Bundle (AAB)

### Community 123 - "7. Native Notifications & Audio Systems (Android 8+ & 13+)"
Cohesion: 0.50
Nodes (4): 1. Android Notification Channels (Android 8.0+), 2. Android 13+ Runtime Permission (`POST_NOTIFICATIONS`), 3. Mobile Web Audio Unlocking, 7. Native Notifications & Audio Systems (Android 8+ & 13+)

### Community 124 - "1. Core Architecture & Conversion Workflow"
Cohesion: 0.50
Nodes (4): 1. Core Architecture & Conversion Workflow, Critical Bundler Configuration, Universal 5-Step Setup, Why Capacitor Over Cordova or Raw WebViews

### Community 125 - "3. The Sticky Scroll-Lock & Background Scroll-Chaining Bug"
Cohesion: 0.67
Nodes (3): 3. The Sticky Scroll-Lock & Background Scroll-Chaining Bug, The Problem, The Production-Grade Solution: Reference-Counted Scroll Lock

### Community 126 - "4. Touch Screen UX: Eliminating Hover Pitfalls"
Cohesion: 0.67
Nodes (3): 4. Touch Screen UX: Eliminating Hover Pitfalls, The Fix, The Problem

### Community 127 - "5. Virtual Keyboard & Input Handling (The Spacebar Bug)"
Cohesion: 0.67
Nodes (3): 5. Virtual Keyboard & Input Handling (The Spacebar Bug), Android Keyboard View Resizing, The Keystone Keystroke Bug: The Swallowed Spacebar

### Community 128 - "6. Hardware Back Button Navigation Stack"
Cohesion: 0.67
Nodes (3): 6. Hardware Back Button Navigation Stack, The Layered Back-Button Handler Pattern, The Problem

## Knowledge Gaps
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `formatCurrency`, `cn`, `Modal`, `NotificationSettingsCard.tsx`, `CalculatorsView.tsx`, `PeopleLedgerView.tsx`, `Account`, `storage.ts`, `AppLayout.tsx`, `types/index.ts`, `UniversalBackupCard.tsx`, `SettingsView.tsx`, `ReconciliationDiffModal.tsx`, `CategoryModal.tsx`, `SettingsSecurityTab.tsx`, `ThemeContext.tsx`, `App.tsx`, `InternxtFileIcon.tsx`, `UpdateModal.tsx`, `NotesView`, `dependencies`, `lucide-react`, `NoticeModal.tsx`, `useDriveShortcuts.ts`, `ratios.ts`, `useAuth`, `Sidebar.tsx`, `ImportView.tsx`, `package.json`, `householdPrefs.ts`, `Current Status (Done)`, `WelcomeLandingView.tsx`, `CountNudge.tsx`, `PresetChips.tsx`, `DailyGuideModal.tsx`, `AuthContext.tsx`, `AccountsView`, `householdCash.ts`, `CommandPalette.tsx`, `@capacitor/core`, `SimpleHomeView.tsx`, `SimpleBackupButton.tsx`, `SearchableTargetPicker.tsx`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Should `formatCurrency` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Why does `Current Status (Done)` connect `Current Status (Done)` to `Modal`, `NotificationSettingsCard.tsx`, `CalculatorsView.tsx`, `PeopleLedgerView.tsx`, `export.ts`, `storage.ts`, `AppLayout.tsx`, `UniversalBackupCard.tsx`, `SettingsView.tsx`, `VaultProvider`, `generateUUID`, `SettingsSecurityTab.tsx`, `ThemeContext.tsx`, `services/updater.ts`, `UpdateModal.tsx`, `react`, `GroupTripsTab`, `QuickAddModal`, `ratios.ts`, `GrowLedgerFilesPlugin`, `useAuth`, `ledger.ts`, `GrowLedgerBiometricPlugin`, `WelcomeLandingView.tsx`, `DailyGuideModal.tsx`, `round2`, `AccountsView`, `5. Cross-Platform & Governance Rules`, `CommandPalette.tsx`, `3. Folder Map`, `SimpleHomeView.tsx`, `PlansView`, `SimpleBackupButton.tsx`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `WebRTCSyncEngine` be split into smaller, more focused modules?**
  _Cohesion score 0.0741745816372682 - nodes in this community are weakly interconnected._
- **Why does `2. Unlock, Passwordless Vaults & Backup Security` connect `5. Cross-Platform & Governance Rules` to `types/index.ts`, `UniversalBackupCard.tsx`, `SettingsView.tsx`, `SettingsSecurityTab.tsx`, `fileSaver.ts`, `services/updater.ts`, `ratios.ts`, `GrowLedgerFilesPlugin`, `useAuth`, `Current Status (Done)`, `AuthContext.tsx`, `MainActivity`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._
- **Should `Modal` be split into smaller, more focused modules?**
  _Cohesion score 0.08139825218476904 - nodes in this community are weakly interconnected._