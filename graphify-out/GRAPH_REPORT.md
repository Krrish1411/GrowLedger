# Graph Report - Khataghar  (2026-12-21)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 2280 nodes · 7485 edges · 106 communities (83 shown, 23 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 27 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f3d089ae`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- useVault
- WebRTCSyncEngine
- react
- Input
- NotificationSettingsCard.tsx
- types.ts
- CalculatorsView.tsx
- Modal
- with
- Category
- export.ts
- backup.ts
- db.cjs
- AppLayout.tsx
- types/index.ts
- AuthContext.tsx
- deploy-pages
- SettingsView.tsx
- PlansView.tsx
- VaultProvider
- with
- Transaction
- storage.ts
- generateUUID
- CategoryModal.tsx
- DocumentDetailModal.tsx
- SettingsSecurityTab.tsx
- themeColor.ts
- App.tsx
- fileSaver.ts
- services/updater.ts
- vitest
- InternxtFileIcon.tsx
- UpdateModal.tsx
- useToast
- GoogleDriveView
- ImportView
- GroupTripsTab.tsx
- NotesView
- dependencies
- with
- dates.ts
- NoticeModal.tsx
- ExpensePresetChips.tsx
- GoogleDriveView.tsx
- PresetChips.tsx
- ratios.ts
- GrowLedgerFilesPlugin
- devDependencies
- useAuth
- Sidebar.tsx
- dependency-review.yml
- PeopleLedgerEntry
- ImportView.tsx
- compilerOptions
- GrowLedgerBiometricPlugin
- cleanup-runs.yml
- package.json
- householdPrefs.ts
- attributes
- GrowSvgCharts.tsx
- WelcomeLandingView.tsx
- CountNudge.tsx
- PresetChips
- ThemeContext.tsx
- body
- DueTodayStrip.tsx
- passwordStrength.ts
- round2
- MergeVaultModal
- AccountsView
- ExampleInstrumentedTest.java
- vite.config.ts
- scripts
- WelcomeModal.tsx
- buildDemoHouseholdSeed
- DriveToolsModal
- dues.ts
- PrivacyProvider
- InternxtFileIcon
- UniversalBackupCard
- CommandPalette
- GrowLedgerBiometricPlugin
- @capacitor/core
- DebtSimulatorModal
- ErrorBoundary
- MainActivity.java
- eslint-plugin-react-hooks
- electron.d.ts
- mobileBridge.ts
- @capacitor/cli
- electron
- @tailwindcss/forms
- deviceKey.ts
- GrowLedgerFilesPluginInterface
- LensProvider

## God Nodes (most connected - your core abstractions)
1. `react` - 142 edges
2. `useVault()` - 140 edges
3. `Modal()` - 115 edges
4. `lucide-react` - 114 edges
5. `Button` - 100 edges
6. `formatCurrency()` - 92 edges
7. `VaultProvider()` - 88 edges
8. `round2()` - 73 edges
9. `Transaction` - 65 edges
10. `Account` - 61 edges

## Surprising Connections (you probably didn't know these)
- `AccountMappingSuggestion` --references--> `Account`  [EXTRACTED]
  src/domain/vaultMerge.ts → src/types/index.ts
- `CategoryMappingSuggestion` --references--> `Category`  [EXTRACTED]
  src/domain/vaultMerge.ts → src/types/index.ts
- `RecurringGenerationResult` --references--> `Transaction`  [EXTRACTED]
  src/domain/recurring.ts → src/types/index.ts
- `DuplicateTxPreviewItem` --references--> `Transaction`  [EXTRACTED]
  src/domain/vaultMerge.ts → src/types/index.ts
- `handleConfirmLog()` --calls--> `formatCurrency()`  [EXTRACTED]
  src/components/common/DueTodayStrip.tsx → src/utils/formatters.ts

## Import Cycles
- None detected.

## Communities (106 total, 23 thin omitted)

### Community 0 - "useVault"
Cohesion: 0.08
Nodes (43): react-router-dom, AssetDetailModal(), PayoffMilestone, ValuationModal(), ExpenseCategoryItem, ExpenseRadialMeter(), ExpenseRadialMeterProps, DataPoint (+35 more)

### Community 1 - "WebRTCSyncEngine"
Cohesion: 0.07
Nodes (26): arrayBufferToBase64(), base64ToArrayBuffer(), decryptSyncMessage(), deriveSyncKey(), encryptSyncMessage(), keyCache, detectPlatform(), getSessionLatestTs() (+18 more)

### Community 2 - "react"
Cohesion: 0.08
Nodes (34): lucide-react, react, DeleteAccountModal(), DeleteAccountModalSubmit, RelocateHoldingModal(), Sparkline(), SparklineProps, Button (+26 more)

### Community 3 - "Input"
Cohesion: 0.09
Nodes (31): AccountModal(), handleSubmit(), AssetModal(), handleSubmit(), GoalModal(), Input, InputProps, Select() (+23 more)

### Community 4 - "NotificationSettingsCard.tsx"
Cohesion: 0.09
Nodes (52): @capacitor/local-notifications@^8.3.1, @capacitor/local-notifications, applySchedule(), getCustomRemindersStorageKey(), getDefaultSuggestions(), loadCustomReminders(), NotificationSettingsCard(), handleAddCustomReminder() (+44 more)

### Community 5 - "types.ts"
Cohesion: 0.06
Nodes (15): dexie@^4.0.11, dexie, createDatabaseInstance(), IndexedDbAdapter, KhataGharDexieDatabase, rawDexieDb, AppConfigRecord, db (+7 more)

### Community 6 - "CalculatorsView.tsx"
Cohesion: 0.11
Nodes (44): applyArithmetic(), buildExpressionFromSteps(), CASIO_MAX_DIGITS, casioAllClear(), casioBackspace(), casioCheckStep(), casioClearEntry(), casioCommitCorrect() (+36 more)

### Community 7 - "Modal"
Cohesion: 0.08
Nodes (26): Badge(), BadgeProps, Modal(), ContactDetailModal(), ContactDetailModalProps, ContactModal(), ContactModalProps, EditSettlementModal() (+18 more)

### Community 8 - "with"
Cohesion: 0.04
Nodes (48): name, runs-on, steps, strategy, concurrency, cancel-in-progress, group, env (+40 more)

### Community 9 - "Category"
Cohesion: 0.11
Nodes (37): AssetDetailModalProps, AssetModalProps, DebtSimulatorModalProps, ValuationModalProps, BudgetModalProps, GoalModalProps, CategoryModalProps, InteractiveWealthChartProps (+29 more)

### Community 10 - "export.ts"
Cohesion: 0.08
Nodes (30): jspdf-autotable@^5.0.9, jspdf, jspdf-autotable, PdfExportModal(), handleDownload(), handleDownloadVisual(), downloadFile(), ComprehensivePdfOptions (+22 more)

### Community 11 - "backup.ts"
Cohesion: 0.11
Nodes (34): fake-indexeddb, handleRestoreSubmit(), handleSaveDecoy(), handleExecuteCreateNewVaultImport(), handleRestoreSubmit(), db, sampleData, sampleVault (+26 more)

### Community 12 - "db.cjs"
Cohesion: 0.10
Nodes (33): ALLOWED_TABLES, assertDbReady(), batchSave(), bulkDeleteRecords(), clearRecords(), countRecords(), createInMemorySqliteFallback(), createSchema() (+25 more)

### Community 13 - "AppLayout.tsx"
Cohesion: 0.09
Nodes (30): SupportCoffeeModal(), AppLayout(), AUTO_BACKUP_CLOSE_KEY, QuickAddModal, TransactionEntryMode, getStoredAutoBackupLimit(), flushPendingAutoBackup(), StagedEncryptedAutoBackup (+22 more)

### Community 14 - "types/index.ts"
Cohesion: 0.09
Nodes (34): FEATURES, VaultContext, VaultContextType, AccountDeleteStrategy, HouseholdPrefsPatch, AccountMappingSuggestion, AccountMergePreview, CategoryMappingSuggestion (+26 more)

### Community 15 - "AuthContext.tsx"
Cohesion: 0.09
Nodes (28): @capacitor/app, CURATED_PALETTES, Header(), HeaderProps, handleFileChange(), ReminderConfig, handleFileSelect(), handleRestoreFileSelected() (+20 more)

### Community 16 - "deploy-pages"
Cohesion: 0.06
Nodes (38): name, runs-on, steps, concurrency, cancel-in-progress, group, concurrency, environment (+30 more)

### Community 17 - "SettingsView.tsx"
Cohesion: 0.09
Nodes (26): DailyGuideModal(), DailyGuideModalProps, GUIDE_COPY, GuideTab, SupportCoffeeModalProps, HouseholdReminderCard(), SettingsShortcutsCard, SupportSettingsCard() (+18 more)

### Community 18 - "PlansView.tsx"
Cohesion: 0.07
Nodes (17): ReconciliationDiffModal(), ReconciliationDiffModalProps, PlansCalendarView(), ReconciliationDiffModal, SettingsStorageTab(), StorageDiagnosticsCard(), handlePurge(), loadStats() (+9 more)

### Community 19 - "VaultProvider"
Cohesion: 0.11
Nodes (33): VaultProvider(), bulkAddTransactions(), deleteAsset(), deleteAssetTranche(), deleteBudget(), deleteCategory(), deleteDocument(), deleteDocumentFolder() (+25 more)

### Community 20 - "with"
Cohesion: 0.06
Nodes (35): name, runs-on, steps, concurrency, cancel-in-progress, group, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD (+27 more)

### Community 21 - "Transaction"
Cohesion: 0.09
Nodes (26): AccountModalProps, DeleteAccountModalProps, RelocateHoldingModalProps, CountCashSheetProps, CountNudgeProps, WeeklyEnvelopeBarProps, handleChangeRetentionLimit(), EditTransactionModalProps (+18 more)

### Community 22 - "storage.ts"
Cohesion: 0.13
Nodes (27): handleSubmit(), handleVerify(), MergeVaultModalProps, handleSyncSubmit(), SyncMergedVaultModalProps, handleExploreDemo(), AuthContextType, base64ToBuffer() (+19 more)

### Community 23 - "generateUUID"
Cohesion: 0.10
Nodes (32): addAsset(), addBudget(), addCategory(), addDocument(), addDocumentFolder(), addFolder(), addGoal(), addLiability() (+24 more)

### Community 24 - "CategoryModal.tsx"
Cohesion: 0.12
Nodes (23): BudgetModal(), CategoryModal(), handleNameChange(), CURATED_EMOJIS, PRESET_COLORS, CATEGORIZED_ICON_PACK, getCategoryEmoji(), ICON_MAP (+15 more)

### Community 25 - "DocumentDetailModal.tsx"
Cohesion: 0.14
Nodes (20): handleFiles(), DocumentDetailModalProps, DocumentHubPickerModal(), DocumentHubPickerModalProps, DocumentUploadModal(), handleFileSelect(), DocumentUploadModalProps, DriveDesktopWidgetProps (+12 more)

### Community 26 - "SettingsSecurityTab.tsx"
Cohesion: 0.17
Nodes (23): PasswordRequirementsList(), PasswordRequirementsListProps, PasswordStrengthMeter(), PasswordStrengthMeterProps, PasswordProtectionCard(), handleAddPassword(), handleConfirmRemove(), SecurityPrivacyView (+15 more)

### Community 27 - "themeColor.ts"
Cohesion: 0.16
Nodes (25): AccentColorModal(), handleHueChange(), handleReset(), handleSaturationChange(), handleSelectHex(), AccentColorModalProps, ACCENT_PRESETS, AccentPreset (+17 more)

### Community 28 - "App.tsx"
Cohesion: 0.14
Nodes (24): AccountsView, App(), AssetsLiabilitiesView, AuthenticatedApp(), BudgetsGoalsView, CalculatorsView, DocumentsView, FamilyOverviewView (+16 more)

### Community 29 - "fileSaver.ts"
Cohesion: 0.14
Nodes (22): handleDownload(), handleOpenInNewTab(), handleShare(), handleExportCSV(), handleExportCSV(), handleExportPnLCSV(), { mockSaveFile, mockShareFile, isNativeMock }, AndroidSaveFileParams (+14 more)

### Community 30 - "services/updater.ts"
Cohesion: 0.16
Nodes (23): handleOpenDeveloperNotice(), baseNotice, feedbackNotice, buildUpdateAvailableNotice(), compareSemVer(), detectDistribution(), dismissRemoteNotice(), extractRemoteNotices() (+15 more)

### Community 31 - "vitest"
Cohesion: 0.13
Nodes (12): vitest, parseISODateLocal(), toISODateLocal(), weeklyEnvelope(), WeeklyEnvelopeResult, convert(), addFrequency(), generateDueRecurringTransactions() (+4 more)

### Community 32 - "InternxtFileIcon.tsx"
Cohesion: 0.08
Nodes (5): extractExtension(), FILE_TYPE_MAP, getFileIconSrc(), IconLibrary, InternxtFileIconProps

### Community 33 - "UpdateModal.tsx"
Cohesion: 0.15
Nodes (19): renderChangelogBullet(), UpdateModal(), UpdateModalProps, UpdateModal, UpdateSettingsCard(), handleCheckUpdates(), handleToggleAutoUpdate(), checkDailyUpdate() (+11 more)

### Community 34 - "useToast"
Cohesion: 0.15
Nodes (17): getDaysSince(), getLastBackupAt(), setLastBackupAt(), SimpleBackupButton(), handleBackupNow(), SimpleBackupButtonProps, WeeklyEnvelopeBar(), handleShareCard() (+9 more)

### Community 35 - "GoogleDriveView"
Cohesion: 0.12
Nodes (15): DriveShortcutsModal(), GoogleDriveView(), handleCanvasMouseDown(), handleClearSelection(), handleDeleteSelected(), handleDownloadDoc(), handleDownloadSelected(), handleNavigateUp() (+7 more)

### Community 36 - "ImportView"
Cohesion: 0.09
Nodes (7): isPeopleType(), SearchableTargetPicker(), handleKeyDown(), handleSelect(), ImportView(), handleParseSMS(), handleProceedToReview()

### Community 37 - "GroupTripsTab.tsx"
Cohesion: 0.13
Nodes (10): CURRENCY_OPTIONS, GroupTripsTab(), handleConfirmSettleTransfer(), handleSaveExpense(), buildEqualShares(), computeGroupBalances(), SimplifiedDebtTransfer, simplifyGroupDebts() (+2 more)

### Community 38 - "NotesView"
Cohesion: 0.11
Nodes (13): compressImage(), processAttachmentFile(), ProcessedAttachment, readFileAsDataURL(), inline(), renderMarkdown(), NotesView(), applyFormatting() (+5 more)

### Community 39 - "dependencies"
Cohesion: 0.09
Nodes (23): dependencies, @capacitor/app@^8.1.1, @capacitor/status-bar@^8.0.3, clsx@^2.1.1, exceljs@^4.4.0, @fontsource/ibm-plex-mono@^5.1.0, @fontsource-variable/bricolage-grotesque@^5.1.1, @fontsource-variable/ibm-plex-sans@^5.1.0 (+15 more)

### Community 40 - "with"
Cohesion: 0.09
Nodes (21): jobs, release, name, on, push, workflow_dispatch, contents, tags (+13 more)

### Community 41 - "dates.ts"
Cohesion: 0.13
Nodes (12): DocumentDetailModal(), handleScheduleRenewal(), DriveDesktopWidget(), buildStrictISODate(), DateRange, formatMonthYear(), formatReadableDate(), formatReadableDateTime() (+4 more)

### Community 44 - "NoticeModal.tsx"
Cohesion: 0.17
Nodes (16): InstagramGlyph(), NoticeModal(), renderLinkIcon(), NoticeModalProps, FeedbackSupportCard(), InstagramGlyph(), getSupportContactChannels(), GITHUB_ISSUES_URL (+8 more)

### Community 45 - "ExpensePresetChips.tsx"
Cohesion: 0.16
Nodes (15): ExpensePresetChips(), clearLongPress(), handlePointerDown(), handleResetAuto(), handleSave(), openEditor(), ExpensePresetChipsProps, DEFAULT_EXPENSE_PRESETS (+7 more)

### Community 46 - "GoogleDriveView.tsx"
Cohesion: 0.16
Nodes (14): AndroidFileManagerViewProps, AttachmentFieldProps, DocumentFolderModal(), DocumentFolderModalProps, FOLDER_COLORS, ICON_CATEGORIES, DriveDatabaseUsageMeter(), DriveDatabaseUsageMeterProps (+6 more)

### Community 47 - "PresetChips.tsx"
Cohesion: 0.13
Nodes (15): CountCashSheet(), handleAddSplitRow(), handleSave(), handleToggleSplit(), DEFAULT_HOUSEHOLD_PRESETS, DEFAULT_PRESET_TRANSLATIONS, HouseholdPreset, loadHouseholdPresets() (+7 more)

### Community 48 - "ratios.ts"
Cohesion: 0.21
Nodes (18): convertToBase(), buildMonthIndex(), computeMoneySummary(), monthKey(), pad(), sumMonth(), toBase(), isOperatingExpenseTx() (+10 more)

### Community 50 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, autoprefixer@^10.4.20, eslint@^9.20.0, fake-indexeddb@^6.0.0, postcss@^8.5.2, tailwindcss@^3.4.17, @testing-library/react@^16.2.0, @types/node@^22.13.4 (+11 more)

### Community 51 - "useAuth"
Cohesion: 0.23
Nodes (13): Surface, LockScreen(), WelcomeLandingView, OnboardingModal(), handleToggleBiometric(), OnboardingModalProps, PrivacyAuthModal(), useAuth() (+5 more)

### Community 52 - "Sidebar.tsx"
Cohesion: 0.16
Nodes (12): PWAInstallModal(), PWAInstallModalProps, ESSENTIALS_GROUPS, PRO_GROUPS, Sidebar(), SidebarProps, usePWAInstall(), computeIsNativeApp() (+4 more)

### Community 53 - "dependency-review.yml"
Cohesion: 0.11
Nodes (17): name, runs-on, steps, jobs, dependency-review, name, on, pull_request (+9 more)

### Community 54 - "PeopleLedgerEntry"
Cohesion: 0.22
Nodes (14): TimelineItem, EditSettlementModalProps, SettleModalProps, applyAddSettlementWithTx(), applyAddTransaction(), applyDeleteTransaction(), emptyResult(), LedgerMutationResult (+6 more)

### Community 55 - "ImportView.tsx"
Cohesion: 0.23
Nodes (13): ColumnMapping, detectHeaderRowIndex(), guessColumnMappings(), parseCleanAmount(), parseCSV(), ParsedRawRow, ParsedSMSResult, parseIndianUpiSMS() (+5 more)

### Community 56 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 58 - "cleanup-runs.yml"
Cohesion: 0.12
Nodes (15): runs-on, steps, jobs, cleanup, name, on, schedule, workflow_dispatch (+7 more)

### Community 59 - "package.json"
Cohesion: 0.12
Nodes (15): author, description, @capacitor/android@^8.5.2, electron-builder@^26.15.3, jsdom@^26.0.0, @types/react@^19.0.10, main, name (+7 more)

### Community 60 - "householdPrefs.ts"
Cohesion: 0.21
Nodes (15): getWeeklyHouseholdBudget(), buildMigratedHouseholdPrefs(), DEFAULT_HOUSEHOLD_PRESET_ITEMS, getEffectivePresets(), getEffectiveReminder(), getEffectiveWeeklyBudget(), householdPrefsRecordId(), mergeHouseholdPrefs() (+7 more)

### Community 61 - "attributes"
Cohesion: 0.13
Nodes (14): description, label, options, placeholder, value, body, attributes, id (+6 more)

### Community 62 - "GrowSvgCharts.tsx"
Cohesion: 0.21
Nodes (14): buildSmoothPath(), CashflowComposedSvgChart(), CashflowComposedSvgChartProps, CashflowMonthPoint, CategoryDonutSvgChart(), CategoryDonutSvgChartProps, CategorySliceItem, describeDonutArc() (+6 more)

### Community 63 - "WelcomeLandingView.tsx"
Cohesion: 0.19
Nodes (7): AssembleBlock(), AssembleBlockProps, ScrollProgressBar(), TypewriterHeadline(), TypewriterHeadlineProps, WelcomeLandingView(), WelcomeLandingViewProps

### Community 64 - "CountNudge.tsx"
Cohesion: 0.22
Nodes (10): CountNudge(), handleDismiss(), isDismissedToday(), saveDismissToday(), handleDelete(), handleSaveEdit(), daysSinceCount(), getEffectiveLastCountedAt() (+2 more)

### Community 65 - "PresetChips"
Cohesion: 0.19
Nodes (9): getDisplayLabel(), PresetChips(), clearLongPress(), handleConfirmSave(), handlePointerDown(), handlePointerUpOrCancel(), handleQuickExpense(), handleSavePresets() (+1 more)

### Community 66 - "ThemeContext.tsx"
Cohesion: 0.16
Nodes (10): ColorMode, CUSTOM_CSS_VAR_KEYS, mapLegacyTheme(), Theme, ThemeContext, ThemeContextType, ThemePalette, ThemeProvider() (+2 more)

### Community 67 - "body"
Cohesion: 0.15
Nodes (12): description, label, placeholder, body, attributes, id, type, validations (+4 more)

### Community 68 - "DueTodayStrip.tsx"
Cohesion: 0.21
Nodes (9): react-dom, DueTodayStrip(), handleConfirmLog(), handleOpenConfirm(), resolveDefaultAccountId(), readSkippedMap(), StyledSelect(), StyledSelectOption (+1 more)

### Community 69 - "passwordStrength.ts"
Cohesion: 0.23
Nodes (9): unlockVaultWithPassword(), recordFailure(), COMMON_WEAK_PATTERNS, nextFailState(), PasswordStrengthResult, readFailState(), UNLOCK_FAIL_TTL_MS, unlockDelayMs() (+1 more)

### Community 70 - "round2"
Cohesion: 0.21
Nodes (13): addAccount(), addAssetTranche(), deleteAccount(), rebalancePeopleSettlements(), reconcileAccounts(), reorderAccounts(), setAccountOpeningBalance(), updateAccount() (+5 more)

### Community 71 - "MergeVaultModal"
Cohesion: 0.27
Nodes (10): MergeVaultModal(), handleSwitchBackupFileSelect(), areCompatibleAccountTypes(), buildVaultMergePlan(), recordAccountEvent(), norm(), round2(), suggestAccountMappings() (+2 more)

### Community 74 - "vite.config.ts"
Cohesion: 0.18
Nodes (8): vite@^6.1.0, vite-plugin-pwa@^0.21.1, @vitejs/plugin-react@^4.3.4, vite, vite-plugin-pwa, @vitejs/plugin-react, pkg, pkg

### Community 75 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, build, cap:open, cap:sync, dev, electron:build, electron:dev, lint (+3 more)

### Community 76 - "WelcomeModal.tsx"
Cohesion: 0.24
Nodes (9): DailyGuideModal, WelcomeModal(), handleSetupHouseholdCash(), WelcomeModalProps, handleSetup(), buildHouseholdCashAccountInput(), findHouseholdCashAccount(), handleSetupHouseholdCash() (+1 more)

### Community 77 - "buildDemoHouseholdSeed"
Cohesion: 0.20
Nodes (9): setWeeklyHouseholdBudget(), buildDemoHouseholdSeed(), mkHouseholdTx(), weekDayISO(), generateDemoDataset(), mkAcc(), mkCat(), mkTx() (+1 more)

### Community 79 - "dues.ts"
Cohesion: 0.29
Nodes (5): advanceDueDate(), buildDuePayTransaction(), syncDerivedDues(), EntityDependencyReport, getAccountDependencies()

### Community 80 - "PrivacyProvider"
Cohesion: 0.25
Nodes (6): PrivacyProvider(), openAuthModal(), togglePrivacy(), readStartInPrivacyMode(), parseShortcutUrl(), storePendingShortcut()

### Community 81 - "InternxtFileIcon"
Cohesion: 0.29
Nodes (6): AndroidFileManagerView(), renderFileIcon(), renderFilePreviewBox(), getFileIcon(), getDocTypeIcon(), InternxtFileIcon()

### Community 82 - "UniversalBackupCard"
Cohesion: 0.36
Nodes (7): UniversalBackupCard(), getDecryptedVaultData(), handleConfirmPlainExport(), handleDecryptBackupForChoice(), handlePasswordProtectedExport(), openAppBackupFolder(), recordManualBackupTimestamp()

### Community 83 - "CommandPalette"
Cohesion: 0.39
Nodes (6): CommandPalette(), evaluateBasicMath(), parseExpr(), parseFactor(), parseTerm(), isMathExpressionQuery()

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

### Community 98 - "LensProvider"
Cohesion: 1.00
Nodes (3): LensProvider(), setLens(), toggleLens()

## Knowledge Gaps
- **23 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `useVault`, `Input`, `NotificationSettingsCard.tsx`, `CalculatorsView.tsx`, `Modal`, `Category`, `export.ts`, `AppLayout.tsx`, `types/index.ts`, `AuthContext.tsx`, `SettingsView.tsx`, `PlansView.tsx`, `storage.ts`, `CategoryModal.tsx`, `DocumentDetailModal.tsx`, `SettingsSecurityTab.tsx`, `themeColor.ts`, `App.tsx`, `InternxtFileIcon.tsx`, `UpdateModal.tsx`, `useToast`, `GroupTripsTab.tsx`, `NotesView`, `dependencies`, `dates.ts`, `NoticeModal.tsx`, `ExpensePresetChips.tsx`, `GoogleDriveView.tsx`, `PresetChips.tsx`, `ratios.ts`, `useAuth`, `Sidebar.tsx`, `ImportView.tsx`, `package.json`, `GrowSvgCharts.tsx`, `WelcomeLandingView.tsx`, `CountNudge.tsx`, `ThemeContext.tsx`, `DueTodayStrip.tsx`, `WelcomeModal.tsx`, `@capacitor/core`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Should `useVault` be split into smaller, more focused modules?**
  _Cohesion score 0.08424908424908426 - nodes in this community are weakly interconnected._
- **Why does `useVault()` connect `useVault` to `react`, `Input`, `CalculatorsView.tsx`, `Modal`, `Category`, `AppLayout.tsx`, `types/index.ts`, `AuthContext.tsx`, `SettingsView.tsx`, `PlansView.tsx`, `storage.ts`, `CategoryModal.tsx`, `DocumentDetailModal.tsx`, `SettingsSecurityTab.tsx`, `useToast`, `GoogleDriveView`, `ImportView`, `GroupTripsTab.tsx`, `NotesView`, `dates.ts`, `GoogleDriveView.tsx`, `PresetChips.tsx`, `ratios.ts`, `ImportView.tsx`, `CountNudge.tsx`, `PresetChips`, `DueTodayStrip.tsx`, `MergeVaultModal`, `AccountsView`, `WelcomeModal.tsx`, `DriveToolsModal`, `InternxtFileIcon`, `UniversalBackupCard`, `CommandPalette`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `WebRTCSyncEngine` be split into smaller, more focused modules?**
  _Cohesion score 0.0741745816372682 - nodes in this community are weakly interconnected._
- **Why does `GoogleDriveView()` connect `GoogleDriveView` to `useVault`, `PlansView.tsx`, `DocumentDetailModal.tsx`, `InternxtFileIcon.tsx`, `useToast`, `dates.ts`, `GoogleDriveView.tsx`, `DriveToolsModal`, `InternxtFileIcon`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.07886904761904762 - nodes in this community are weakly interconnected._
- **Should `Input` be split into smaller, more focused modules?**
  _Cohesion score 0.09307244843997885 - nodes in this community are weakly interconnected._