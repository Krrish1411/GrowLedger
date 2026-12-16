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
    dbExec: (sql, params) => ipcRenderer.invoke('db-exec', sql, params),
    dbQuery: (sql, params) => ipcRenderer.invoke('db-query', sql, params),
    dbGet: (sql, params) => ipcRenderer.invoke('db-get', sql, params),
    dbRun: (sql, params) => ipcRenderer.invoke('db-run', sql, params),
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
