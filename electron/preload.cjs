const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,
  isAppImage: Boolean(process.env.APPIMAGE),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),

  sqlite: {
    isElectron: true,
    platform: process.platform,
    dbInit: () => ipcRenderer.invoke('db-init'),
    dbListVaults: () => ipcRenderer.invoke('db-list-vaults'),
    dbGetVault: (id) => ipcRenderer.invoke('db-get-vault', id),
    dbPutVault: (row) => ipcRenderer.invoke('db-put-vault', row),
    dbDeleteVault: (id) => ipcRenderer.invoke('db-delete-vault', id),
    dbListRecords: (vaultId, type) => ipcRenderer.invoke('db-list-records', vaultId, type),
    dbGetRecord: (id) => ipcRenderer.invoke('db-get-record', id),
    dbCountRecords: () => ipcRenderer.invoke('db-count-records'),
    dbPutRecord: (row) => ipcRenderer.invoke('db-put-record', row),
    dbBulkPutRecords: (rows) => ipcRenderer.invoke('db-batch-save', 'records', rows),
    dbDeleteRecord: (id) => ipcRenderer.invoke('db-delete-record', id),
    dbBulkDeleteRecords: (ids) => ipcRenderer.invoke('db-bulk-delete-records', ids),
    dbClearRecords: () => ipcRenderer.invoke('db-clear-records'),
    dbDeleteRecordsByVault: (vaultId) => ipcRenderer.invoke('db-delete-records-by-vault', vaultId),
    dbGetConfig: (key) => ipcRenderer.invoke('db-get-config', key),
    dbPutConfig: (key, valueJson, updatedAt) => ipcRenderer.invoke('db-put-config', key, valueJson, updatedAt),
    dbDeleteConfig: (key) => ipcRenderer.invoke('db-delete-config', key),
    dbBatchSave: (table, rows) => ipcRenderer.invoke('db-batch-save', table, rows),
    dbVacuum: () => ipcRenderer.invoke('db-vacuum'),
    dbExportBackup: () => ipcRenderer.invoke('db-export-backup'),
    dbImportBackup: (binaryData) => ipcRenderer.invoke('db-import-backup', binaryData),
    getDbInfo: () => ipcRenderer.invoke('db-get-info'),
    purgeMemory: () => ipcRenderer.invoke('system-purge-memory'),
  },

  system: {
    getMemoryUsage: () => ipcRenderer.invoke('system-memory-usage'),
    clearCache: () => ipcRenderer.invoke('system-clear-cache'),
    openExternal: (url) => ipcRenderer.invoke('open-external', url),
    saveAutoBackup: (filename, content, maxBackups) =>
      ipcRenderer.invoke('save-auto-backup', filename, content, maxBackups),
    openBackupFolder: () => ipcRenderer.invoke('open-backup-folder'),
    onPrepareClose: (callback) => {
      if (typeof callback !== 'function') return () => {};
      const listener = () => callback();
      ipcRenderer.on('app-prepare-close', listener);
      return () => ipcRenderer.removeListener('app-prepare-close', listener);
    },
    notifyCloseReady: () => ipcRenderer.send('app-close-ready'),
  },

  notification: {
    show: (options) => ipcRenderer.invoke('show-notification', options),
  },
});
