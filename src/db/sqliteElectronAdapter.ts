import type { IDatabase, DatabaseStats, AppConfigRecord } from './types';
import type { VaultMeta, EncryptedRecord } from '../types';

/**
 * Native SQLite 3 Database Adapter for Desktop Electron
 * Communicates over allowlisted, parameterized structured IPC commands
 * with node:sqlite / SQLite3 in the Electron main process.
 * Stores data in `<userData>/khataghar.sqlite` with WAL mode and B-Tree indexing.
 */
export class SqliteElectronAdapter implements IDatabase {
  private api = window.electronAPI!.sqlite;

  async init(): Promise<void> {
    await this.api.dbInit();
  }

  vaults = {
    put: async (vault: VaultMeta): Promise<void> => {
      const extraMeta = {
        iterations: vault.iterations,
        passwordless: vault.passwordless,
        decoyConfig: vault.decoyConfig,
        isDemo: vault.isDemo,
        includeInFamilyOverview: vault.includeInFamilyOverview,
        showPersonalBorrowingsInLiabilities: vault.showPersonalBorrowingsInLiabilities,
        customShortcuts: vault.customShortcuts,
        isMerged: vault.isMerged,
        mergedSourceVaultIds: vault.mergedSourceVaultIds,
      };
      await this.api.dbPutVault({
        id: vault.id,
        name: vault.name,
        salt: vault.salt,
        verifier: vault.verifier,
        currency: vault.currency || 'INR',
        number_format: vault.numberFormat || 'indian',
        fy_start_month: vault.fyStartMonth ?? 4,
        is_primary: vault.isPrimary ? 1 : 0,
        auto_lock_minutes: vault.autoLockMinutes ?? 5,
        exchange_rates_json: JSON.stringify(vault.exchangeRates || {}),
        meta_json: JSON.stringify(extraMeta),
        created_at: vault.createdAt,
        updated_at: new Date().toISOString(),
      });
    },

    get: async (id: string): Promise<VaultMeta | undefined> => {
      const row = await this.api.dbGetVault(id);
      if (!row) return undefined;
      return this.mapVaultRow(row);
    },

    toArray: async (): Promise<VaultMeta[]> => {
      const rows = await this.api.dbListVaults();
      return rows.map((r) => this.mapVaultRow(r));
    },

    delete: async (id: string): Promise<void> => {
      await this.api.dbDeleteVault(id);
    },

    update: async (id: string, changes: Partial<VaultMeta>): Promise<void> => {
      const existing = await this.vaults.get(id);
      if (!existing) return;
      const updated = { ...existing, ...changes };
      await this.vaults.put(updated);
    },
  };

  records = {
    put: async (record: EncryptedRecord): Promise<void> => {
      await this.api.dbPutRecord({
        id: record.id,
        vault_id: record.vaultId,
        type: record.type,
        encrypted_data: record.ciphertext,
        iv: record.iv,
        updated_at: record.updatedAt || new Date().toISOString(),
      });
    },

    bulkPut: async (records: EncryptedRecord[]): Promise<void> => {
      if (!records || records.length === 0) return;
      const rows = records.map((r) => ({
        id: r.id,
        vault_id: r.vaultId,
        type: r.type,
        encrypted_data: r.ciphertext,
        iv: r.iv,
        updated_at: r.updatedAt || new Date().toISOString(),
      }));
      await this.api.dbBulkPutRecords(rows);
    },

    get: async (id: string): Promise<EncryptedRecord | undefined> => {
      const row = await this.api.dbGetRecord(id);
      if (!row) return undefined;
      return {
        id: row.id,
        vaultId: row.vault_id,
        type: row.type,
        ciphertext: row.encrypted_data,
        iv: row.iv,
        updatedAt: row.updated_at,
      };
    },

    delete: async (id: string): Promise<void> => {
      await this.api.dbDeleteRecord(id);
    },

    bulkDelete: async (ids: string[]): Promise<void> => {
      if (!ids || ids.length === 0) return;
      await this.api.dbBulkDeleteRecords(ids);
    },

    clear: async (): Promise<void> => {
      await this.api.dbClearRecords();
    },

    where: (_field: 'vaultId') => ({
      equals: (vaultId: string) => ({
        toArray: async (): Promise<EncryptedRecord[]> => {
          const rows = await this.api.dbListRecords(vaultId);
          return rows.map((row) => ({
            id: row.id,
            vaultId: row.vault_id,
            type: row.type,
            ciphertext: row.encrypted_data,
            iv: row.iv,
            updatedAt: row.updated_at,
          }));
        },
        delete: async (): Promise<number> => {
          const res = await this.api.dbDeleteRecordsByVault(vaultId);
          return res ? (res.changes || 0) : 0;
        },
      }),
    }),
  };

  appConfig = {
    get: async (key: string): Promise<AppConfigRecord | undefined> => {
      const row = await this.api.dbGetConfig(key);
      if (!row) return undefined;
      return {
        key: row.key,
        value: JSON.parse(row.value_json),
      };
    },

    put: async (record: AppConfigRecord): Promise<void> => {
      await this.api.dbPutConfig(
        record.key,
        JSON.stringify(record.value),
        new Date().toISOString()
      );
    },

    delete: async (key: string): Promise<void> => {
      await this.api.dbDeleteConfig(key);
    },
  };

  async transaction<T>(_mode: 'rw' | 'r', ...tablesAndFn: any[]): Promise<T> {
    const fn = tablesAndFn[tablesAndFn.length - 1];
    if (typeof fn === 'function') {
      return await fn();
    }
    return undefined as unknown as T;
  }

  async purgeStorage(): Promise<{ reclaimedBytes?: number }> {
    const res = await this.api.dbVacuum();
    if (window.electronAPI?.system?.clearCache) {
      await window.electronAPI.system.clearCache();
    }
    return { reclaimedBytes: res?.reclaimedBytes || 0 };
  }

  async getStats(): Promise<DatabaseStats> {
    const info = await this.api.getDbInfo();
    const vaultCount = (await this.vaults.toArray()).length;
    const recordCount = await this.api.dbCountRecords();

    return {
      engine: 'sqlite-native',
      filePath: info.path,
      fileSizeBytes: info.sizeBytes,
      vaultCount,
      recordCount: recordCount || 0,
      journalMode: info.journalMode || 'WAL',
    };
  }

  async exportSqliteBinary(): Promise<Uint8Array> {
    return await this.api.dbExportBackup();
  }

  async importSqliteBinary(data: Uint8Array): Promise<void> {
    await this.api.dbImportBackup(data);
  }

  private mapVaultRow(row: any): VaultMeta {
    let exchangeRates = {};
    try {
      exchangeRates = JSON.parse(row.exchange_rates_json || '{}');
    } catch {}

    let extraMeta: Partial<VaultMeta> = {};
    try {
      if (row.meta_json) {
        extraMeta = JSON.parse(row.meta_json) || {};
      }
    } catch {}

    return {
      id: row.id,
      name: row.name,
      salt: row.salt,
      verifier: row.verifier,
      currency: row.currency,
      numberFormat: row.number_format,
      fyStartMonth: row.fy_start_month,
      isPrimary: Boolean(row.is_primary),
      includeInFamilyOverview: extraMeta.includeInFamilyOverview ?? true,
      autoLockMinutes: row.auto_lock_minutes,
      exchangeRates,
      createdAt: row.created_at,
      ...(extraMeta.iterations !== undefined ? { iterations: extraMeta.iterations } : {}),
      ...(extraMeta.passwordless !== undefined ? { passwordless: extraMeta.passwordless } : {}),
      ...(extraMeta.decoyConfig !== undefined ? { decoyConfig: extraMeta.decoyConfig } : {}),
      ...(extraMeta.isDemo !== undefined ? { isDemo: extraMeta.isDemo } : {}),
      ...(extraMeta.showPersonalBorrowingsInLiabilities !== undefined
        ? { showPersonalBorrowingsInLiabilities: extraMeta.showPersonalBorrowingsInLiabilities }
        : {}),
      ...(extraMeta.customShortcuts !== undefined ? { customShortcuts: extraMeta.customShortcuts } : {}),
      ...(extraMeta.isMerged !== undefined ? { isMerged: extraMeta.isMerged } : {}),
      ...(extraMeta.mergedSourceVaultIds !== undefined
        ? { mergedSourceVaultIds: extraMeta.mergedSourceVaultIds }
        : {}),
    };
  }
}
