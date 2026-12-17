const { app, BrowserWindow, ipcMain, session, Notification, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const db = require('./db.cjs');

let mainWindow = null;
let isQuittingAfterBackup = false;

function getAutoBackupDir() {
  return path.resolve(path.join(app.getPath('documents'), 'GrowLedger Backups'));
}

// Enforce single instance lock to prevent multiple instances consuming double RAM
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
  process.exit(0);
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 380,
    minHeight: 600,
    backgroundColor: '#0a0f0c',
    title: 'GrowLedger — Count it. Grow it.',
    icon: path.join(__dirname, '../build/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      backgroundThrottling: true, // Crucial: Throttles CPU when window is hidden/minimized
      spellcheck: false, // Saves RAM
    },
    show: false,
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Coordinate auto-backup flush before Electron destroys the renderer on close
  mainWindow.on('close', (event) => {
    if (isQuittingAfterBackup || !mainWindow || mainWindow.isDestroyed()) {
      return;
    }
    event.preventDefault();

    let finished = false;
    let timeoutId;
    const finishClose = () => {
      if (finished) return;
      finished = true;
      isQuittingAfterBackup = true;
      clearTimeout(timeoutId);
      ipcMain.removeListener('app-close-ready', onCloseReady);
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.destroy();
      }
    };
    const onCloseReady = () => finishClose();

    ipcMain.once('app-close-ready', onCloseReady);
    timeoutId = setTimeout(finishClose, 2500);

    try {
      mainWindow.webContents.send('app-prepare-close');
    } catch {
      clearTimeout(timeoutId);
      finishClose();
    }
  });

  // Memory optimization: clear cache on minimize/hide
  mainWindow.on('minimize', () => {
    try {
      if (global.gc) global.gc();
    } catch {}
  });

  const isDev = process.env.NODE_ENV === 'development' || process.argv.includes('--dev');
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.removeMenu();

    // Allow external HTTPS/mailto links to open in system default browser
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https://') || url.startsWith('mailto:')) {
        shell.openExternal(url);
        return { action: 'deny' };
      }
      if (url.startsWith('blob:') || url === 'about:blank') {
        return { action: 'allow' };
      }
      return { action: 'deny' };
    });
    mainWindow.webContents.on('will-navigate', (event, url) => {
      if (!url.startsWith('file://')) {
        event.preventDefault();
        if (url.startsWith('https://') || url.startsWith('mailto:')) {
          shell.openExternal(url);
        }
      }
    });

    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

// Register IPC handlers for Native SQLite
function registerIpcHandlers() {
  const userDataPath = app.getPath('userData');

  ipcMain.handle('db-init', async () => {
    return db.initDatabase(userDataPath);
  });

  ipcMain.handle('db-list-vaults', async () => {
    return db.listVaults();
  });

  ipcMain.handle('db-get-vault', async (_event, id) => {
    return db.getVault(id);
  });

  ipcMain.handle('db-put-vault', async (_event, row) => {
    return db.putVault(row);
  });

  ipcMain.handle('db-delete-vault', async (_event, id) => {
    return db.deleteVault(id);
  });

  ipcMain.handle('db-list-records', async (_event, vaultId, type) => {
    return db.listRecords(vaultId, type);
  });

  ipcMain.handle('db-get-record', async (_event, id) => {
    return db.getRecord(id);
  });

  ipcMain.handle('db-count-records', async () => {
    return db.countRecords();
  });

  ipcMain.handle('db-put-record', async (_event, row) => {
    return db.putRecord(row);
  });

  ipcMain.handle('db-delete-record', async (_event, id) => {
    return db.deleteRecord(id);
  });

  ipcMain.handle('db-bulk-delete-records', async (_event, ids) => {
    return db.bulkDeleteRecords(ids);
  });

  ipcMain.handle('db-clear-records', async () => {
    return db.clearRecords();
  });

  ipcMain.handle('db-delete-records-by-vault', async (_event, vaultId) => {
    return db.deleteRecordsByVault(vaultId);
  });

  ipcMain.handle('db-get-config', async (_event, key) => {
    return db.getConfig(key);
  });

  ipcMain.handle('db-put-config', async (_event, key, valueJson, updatedAt) => {
    return db.putConfig(key, valueJson, updatedAt);
  });

  ipcMain.handle('db-delete-config', async (_event, key) => {
    return db.deleteConfig(key);
  });

  ipcMain.handle('db-batch-save', async (_event, table, rows) => {
    return db.batchSave(table, rows);
  });

  ipcMain.handle('db-vacuum', async () => {
    return db.vacuumDatabase();
  });

  ipcMain.handle('db-export-backup', async () => {
    return db.exportBackup();
  });

  ipcMain.handle('db-import-backup', async (event, binaryData) => {
    return db.importBackup(binaryData);
  });

  ipcMain.handle('db-get-info', async () => {
    return db.getDbInfo();
  });

  // System & memory management handlers
  ipcMain.handle('system-memory-usage', async () => {
    const memory = process.memoryUsage();
    return {
      heapUsed: memory.heapUsed,
      heapTotal: memory.heapTotal,
      rss: memory.rss,
    };
  });

  ipcMain.handle('system-clear-cache', async () => {
    if (mainWindow && mainWindow.webContents && mainWindow.webContents.session) {
      await mainWindow.webContents.session.clearCache();
    }
    if (global.gc) {
      try { global.gc(); } catch {}
    }
    return { success: true };
  });

  ipcMain.handle('system-purge-memory', async () => {
    db.vacuumDatabase();
    if (session.defaultSession) {
      await session.defaultSession.clearCache();
    }
    if (global.gc) {
      try { global.gc(); } catch {}
    }
    return { success: true };
  });

  ipcMain.handle('show-notification', async (_event, options) => {
    try {
      if (Notification.isSupported()) {
        new Notification({
          title: options?.title || 'GrowLedger',
          body: options?.body || '',
          icon: path.join(__dirname, '../build/icon.png'),
        }).show();
        return true;
      }
    } catch (e) {
      console.warn('Electron notification error:', e);
    }
    return false;
  });

  ipcMain.handle('open-external', async (_event, url) => {
    try {
      if (url && (url.startsWith('https://') || url.startsWith('mailto:'))) {
        await shell.openExternal(url);
        return true;
      }
    } catch (e) {
      console.warn('Electron open-external error:', e);
    }
    return false;
  });

  ipcMain.handle('save-auto-backup', async (_event, filename, content, maxBackups) => {
    try {
      const parsedLimit = Number.isFinite(Number(maxBackups)) ? Math.round(Number(maxBackups)) : 10;
      const retentionLimit = Math.max(5, Math.min(30, parsedLimit));
      const baseOnly = path.basename(String(filename || 'GrowLedger-AutoBackup.growledger'));
      const sanitized = baseOnly
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .replace(/\.{2,}/g, '_')
        .replace(/^\.+/, '');
      const safeName = sanitized || 'GrowLedger-AutoBackup.growledger';
      const backupsDir = getAutoBackupDir();
      fs.mkdirSync(backupsDir, { recursive: true });
      const targetPath = path.resolve(backupsDir, safeName);
      if (!targetPath.startsWith(backupsDir + path.sep)) {
        return { ok: false, error: 'Invalid backup path' };
      }
      fs.writeFileSync(targetPath, String(content || ''), 'utf8');
      // Keep only the latest N auto-backups (configurable 5..30, default 10)
      const files = fs
        .readdirSync(backupsDir)
        .filter((f) => f.startsWith('GrowLedger-AutoBackup-'))
        .sort()
        .reverse();
      for (const oldFile of files.slice(retentionLimit)) {
        try {
          const oldPath = path.resolve(backupsDir, path.basename(oldFile));
          if (oldPath.startsWith(backupsDir + path.sep)) {
            fs.unlinkSync(oldPath);
          }
        } catch {}
      }
      return { ok: true, path: targetPath, retainedLimit: retentionLimit };
    } catch (e) {
      console.warn('Auto-backup write error:', e);
      return { ok: false };
    }
  });

  ipcMain.handle('open-backup-folder', async () => {
    try {
      const backupsDir = getAutoBackupDir();
      fs.mkdirSync(backupsDir, { recursive: true });
      const errMsg = await shell.openPath(backupsDir);
      if (errMsg) {
        return { opened: false, path: backupsDir, message: errMsg };
      }
      return { opened: true, path: backupsDir };
    } catch (e) {
      return { opened: false, message: e?.message || 'Could not open backup folder' };
    }
  });
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
