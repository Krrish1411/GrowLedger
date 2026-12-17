export interface ElectronSqliteRow {
  [key: string]: any;
}

export interface ElectronSqliteAPI {
  isElectron: boolean;
  platform: 'win32' | 'linux' | 'darwin';
  dbInit: () => Promise<{ success: boolean; path: string; journalMode: string }>;
  dbListVaults: () => Promise<ElectronSqliteRow[]>;
  dbGetVault: (id: string) => Promise<ElectronSqliteRow | undefined>;
  dbPutVault: (row: ElectronSqliteRow) => Promise<void>;
  dbDeleteVault: (id: string) => Promise<void>;
  dbListRecords: (vaultId: string, type?: string) => Promise<ElectronSqliteRow[]>;
  dbGetRecord: (id: string) => Promise<ElectronSqliteRow | undefined>;
  dbCountRecords: () => Promise<number>;
  dbPutRecord: (row: ElectronSqliteRow) => Promise<void>;
  dbBulkPutRecords: (rows: ElectronSqliteRow[]) => Promise<void>;
  dbDeleteRecord: (id: string) => Promise<void>;
  dbBulkDeleteRecords: (ids: string[]) => Promise<{ changes: number }>;
  dbClearRecords: () => Promise<void>;
  dbDeleteRecordsByVault: (vaultId: string) => Promise<{ changes: number }>;
  dbGetConfig: (key: string) => Promise<ElectronSqliteRow | undefined>;
  dbPutConfig: (key: string, valueJson: string, updatedAt?: string) => Promise<void>;
  dbDeleteConfig: (key: string) => Promise<void>;
  dbBatchSave: (table: 'vaults_meta' | 'records' | 'app_settings', rows: ElectronSqliteRow[]) => Promise<void>;
  dbVacuum: () => Promise<{ success: boolean; reclaimedBytes?: number }>;
  dbExportBackup: () => Promise<Uint8Array>;
  dbImportBackup: (binaryData: Uint8Array) => Promise<{ success: boolean }>;
  getDbInfo: () => Promise<{ path: string; sizeBytes: number; journalMode: string }>;
  purgeMemory: () => Promise<{ success: boolean }>;
}

export interface ElectronSystemAPI {
  getMemoryUsage: () => Promise<{ heapUsed: number; heapTotal: number; rss: number }>;
  clearCache: () => Promise<void>;
}

declare global {
  interface Window {
    electronAPI?: {
      isElectron: boolean;
      platform: string;
      sqlite: ElectronSqliteAPI;
      system: ElectronSystemAPI;
    };
  }
}
