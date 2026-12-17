/**
 * Electron Main Process Native SQLite Engine
 * Implements high-performance SQLite 3 via Node.js built-in `node:sqlite` (DatabaseSync)
 * with graceful fallback to better-sqlite3 or JSON persistence.
 * Configured with WAL mode, B-tree indexes, and parameterized structured commands only.
 */

const fs = require('fs');
const path = require('path');

let db = null;
let dbPath = '';
let journalMode = 'WAL';

const ALLOWED_TABLES = new Set(['vaults_meta', 'records', 'app_settings']);

function initDatabase(userDataPath) {
  if (db) return { success: true, path: dbPath, journalMode };

  dbPath = path.join(userDataPath, 'khataghar.sqlite');

  try {
    // Attempt 1: Try Node 22 native built-in `node:sqlite`
    const { DatabaseSync } = require('node:sqlite');
    db = new DatabaseSync(dbPath);
    journalMode = 'WAL';
  } catch (err1) {
    try {
      // Attempt 2: Try better-sqlite3 if available
      const Database = require('better-sqlite3');
      db = new Database(dbPath);
    } catch (err2) {
      console.warn('Native SQLite module not found, using pure-js SQLite fallback:', err2.message);
      // Attempt 3: In-memory/file fallback engine
      db = createInMemorySqliteFallback(dbPath);
    }
  }

  // Configure high-performance concurrency pragmas
  try {
    if (typeof db.exec === 'function') {
      db.exec('PRAGMA journal_mode = WAL;');
      db.exec('PRAGMA synchronous = NORMAL;');
      db.exec('PRAGMA foreign_keys = ON;');
      db.exec('PRAGMA busy_timeout = 5000;');
    }
  } catch (e) {
    console.warn('Pragma setup warning:', e.message);
  }

  // Create core schema
  createSchema();

  return { success: true, path: dbPath, journalMode };
}

function createSchema() {
  const schemaSql = `
    CREATE TABLE IF NOT EXISTS vaults_meta (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      salt TEXT NOT NULL,
      verifier TEXT NOT NULL,
      currency TEXT DEFAULT 'INR',
      number_format TEXT DEFAULT 'indian',
      fy_start_month INTEGER DEFAULT 4,
      is_primary INTEGER DEFAULT 1,
      auto_lock_minutes INTEGER DEFAULT 5,
      exchange_rates_json TEXT,
      meta_json TEXT,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY,
      vault_id TEXT NOT NULL,
      type TEXT NOT NULL,
      encrypted_data TEXT NOT NULL,
      iv TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_records_vault ON records(vault_id);
    CREATE INDEX IF NOT EXISTS idx_records_vault_type ON records(vault_id, type);
    CREATE INDEX IF NOT EXISTS idx_records_updated ON records(updated_at);
  `;

  if (typeof db.exec === 'function') {
    db.exec(schemaSql);
    // Safe additive migration for pre-existing desktop databases missing meta_json
    try {
      const cols = db.prepare ? db.prepare('PRAGMA table_info(vaults_meta)').all() : [];
      if (Array.isArray(cols) && cols.length > 0 && !cols.some((c) => c.name === 'meta_json')) {
        db.exec('ALTER TABLE vaults_meta ADD COLUMN meta_json TEXT;');
      }
    } catch {}
  }
}

function assertDbReady() {
  if (!db) throw new Error('Database not initialized');
}

// --- Allowlisted Structured Vault Operations ---

function listVaults() {
  assertDbReady();
  return db
    .prepare('SELECT * FROM vaults_meta ORDER BY is_primary DESC, created_at ASC')
    .all();
}

function getVault(id) {
  assertDbReady();
  return db.prepare('SELECT * FROM vaults_meta WHERE id = ?').get(id);
}

function putVault(row) {
  assertDbReady();
  const stmt = db.prepare(
    `INSERT OR REPLACE INTO vaults_meta (
      id, name, salt, verifier, currency, number_format, fy_start_month,
      is_primary, auto_lock_minutes, exchange_rates_json, meta_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  return stmt.run(
    row.id,
    row.name,
    row.salt,
    row.verifier,
    row.currency,
    row.number_format,
    row.fy_start_month,
    row.is_primary,
    row.auto_lock_minutes,
    row.exchange_rates_json,
    row.meta_json ?? null,
    row.created_at,
    row.updated_at || new Date().toISOString()
  );
}

function deleteVault(id) {
  assertDbReady();
  return db.prepare('DELETE FROM vaults_meta WHERE id = ?').run(id);
}

// --- Allowlisted Structured Record Operations ---

function listRecords(vaultId, type) {
  assertDbReady();
  if (type) {
    return db
      .prepare('SELECT * FROM records WHERE vault_id = ? AND type = ? ORDER BY updated_at ASC')
      .all(vaultId, type);
  }
  return db
    .prepare('SELECT * FROM records WHERE vault_id = ? ORDER BY updated_at ASC')
    .all(vaultId);
}

function getRecord(id) {
  assertDbReady();
  return db.prepare('SELECT * FROM records WHERE id = ?').get(id);
}

function countRecords() {
  assertDbReady();
  const row = db.prepare('SELECT COUNT(*) as cnt FROM records').get();
  return row ? Number(row.cnt || 0) : 0;
}

function putRecord(row) {
  assertDbReady();
  return db
    .prepare(
      `INSERT OR REPLACE INTO records (
        id, vault_id, type, encrypted_data, iv, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      row.id,
      row.vault_id,
      row.type,
      row.encrypted_data,
      row.iv,
      row.updated_at || new Date().toISOString()
    );
}

function deleteRecord(id) {
  assertDbReady();
  return db.prepare('DELETE FROM records WHERE id = ?').run(id);
}

function bulkDeleteRecords(ids) {
  assertDbReady();
  if (!Array.isArray(ids) || ids.length === 0) return { changes: 0 };
  const stmt = db.prepare('DELETE FROM records WHERE id = ?');
  let changes = 0;
  for (const id of ids) {
    const res = stmt.run(id);
    if (res && typeof res.changes === 'number') changes += res.changes;
  }
  return { changes };
}

function clearRecords() {
  assertDbReady();
  return db.prepare('DELETE FROM records').run();
}

function deleteRecordsByVault(vaultId) {
  assertDbReady();
  return db.prepare('DELETE FROM records WHERE vault_id = ?').run(vaultId);
}

// --- Allowlisted Structured App Config Operations ---

function getConfig(key) {
  assertDbReady();
  return db.prepare('SELECT * FROM app_settings WHERE key = ?').get(key);
}

function putConfig(key, valueJson, updatedAt) {
  assertDbReady();
  return db
    .prepare('INSERT OR REPLACE INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)')
    .run(key, valueJson, updatedAt || new Date().toISOString());
}

function deleteConfig(key) {
  assertDbReady();
  return db.prepare('DELETE FROM app_settings WHERE key = ?').run(key);
}

function batchSave(table, rows) {
  if (!ALLOWED_TABLES.has(table)) {
    throw new Error(`Disallowed table in batchSave: ${String(table)}`);
  }
  if (!db || !Array.isArray(rows) || rows.length === 0) return;

  if (table === 'records') {
    const stmt = db.prepare(
      'INSERT OR REPLACE INTO records (id, vault_id, type, encrypted_data, iv, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const r of rows) {
      stmt.run(r.id, r.vault_id, r.type, r.encrypted_data, r.iv, r.updated_at);
    }
    return;
  }

  if (table === 'vaults_meta') {
    for (const r of rows) {
      putVault(r);
    }
    return;
  }

  if (table === 'app_settings') {
    for (const r of rows) {
      putConfig(r.key, r.value_json, r.updated_at);
    }
  }
}

function vacuumDatabase() {
  if (!db) return { success: false };
  try {
    const beforeSize = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
    if (typeof db.exec === 'function') {
      db.exec('VACUUM;');
    }
    const afterSize = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
    return { success: true, reclaimedBytes: Math.max(0, beforeSize - afterSize) };
  } catch (err) {
    console.error('Vacuum error:', err);
    return { success: false };
  }
}

function exportBackup() {
  if (!db) throw new Error('Database not initialized');
  try {
    if (typeof db.exec === 'function') {
      db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    }
  } catch {}
  if (fs.existsSync(dbPath)) {
    return fs.readFileSync(dbPath);
  }
  return Buffer.from([]);
}

function importBackup(binaryData) {
  if (!db) throw new Error('Database not initialized');
  const userDataDir = path.dirname(dbPath);
  try {
    if (typeof db.close === 'function') {
      db.close();
    }
  } catch {}
  db = null;
  // Remove stale WAL/SHM sidecars before overwriting main SQLite file
  for (const suffix of ['-wal', '-shm']) {
    try {
      if (fs.existsSync(dbPath + suffix)) fs.unlinkSync(dbPath + suffix);
    } catch {}
  }
  fs.writeFileSync(dbPath, Buffer.from(binaryData));
  initDatabase(userDataDir);
  return { success: true };
}

function getDbInfo() {
  const sizeBytes = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
  return { path: dbPath, sizeBytes, journalMode };
}

// Lightweight fallback engine if native bindings are not present
function createInMemorySqliteFallback(filePath) {
  const storage = {
    vaults_meta: new Map(),
    records: new Map(),
    app_settings: new Map(),
  };

  // Try loading existing JSON fallback file
  const fallbackJsonPath = filePath + '.json';
  if (fs.existsSync(fallbackJsonPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(fallbackJsonPath, 'utf8'));
      if (raw.vaults) raw.vaults.forEach((v) => storage.vaults_meta.set(v.id, v));
      if (raw.records) raw.records.forEach((r) => storage.records.set(r.id, r));
      if (raw.settings) raw.settings.forEach((s) => storage.app_settings.set(s.key, s));
    } catch {}
  }

  function persist() {
    try {
      const dump = {
        vaults: Array.from(storage.vaults_meta.values()),
        records: Array.from(storage.records.values()),
        settings: Array.from(storage.app_settings.values()),
      };
      fs.writeFileSync(fallbackJsonPath, JSON.stringify(dump, null, 2));
    } catch {}
  }

  return {
    exec: () => {},
    prepare: (sql) => {
      const lower = sql.toLowerCase().trim();
      return {
        run: (...params) => {
          if (lower.startsWith('insert or replace into vaults_meta')) {
            const hasMetaJson = lower.includes('meta_json');
            storage.vaults_meta.set(params[0], {
              id: params[0],
              name: params[1],
              salt: params[2],
              verifier: params[3],
              currency: params[4],
              number_format: params[5],
              fy_start_month: params[6],
              is_primary: params[7],
              auto_lock_minutes: params[8],
              exchange_rates_json: params[9],
              meta_json: hasMetaJson ? params[10] : null,
              created_at: hasMetaJson ? params[11] : params[10],
              updated_at: hasMetaJson ? params[12] : params[11],
            });
            persist();
            return { changes: 1 };
          }
          if (lower.startsWith('insert or replace into records')) {
            storage.records.set(params[0], {
              id: params[0],
              vault_id: params[1],
              type: params[2],
              encrypted_data: params[3],
              iv: params[4],
              updated_at: params[5],
            });
            persist();
            return { changes: 1 };
          }
          if (lower.startsWith('insert or replace into app_settings')) {
            storage.app_settings.set(params[0], {
              key: params[0],
              value_json: params[1],
              updated_at: params[2],
            });
            persist();
            return { changes: 1 };
          }
          if (lower.startsWith('delete from vaults_meta where id = ?')) {
            storage.vaults_meta.delete(params[0]);
            persist();
            return { changes: 1 };
          }
          if (lower.startsWith('delete from app_settings where key = ?')) {
            storage.app_settings.delete(params[0]);
            persist();
            return { changes: 1 };
          }
          if (lower.startsWith('delete from records where id = ?')) {
            const existed = storage.records.delete(params[0]);
            persist();
            return { changes: existed ? 1 : 0 };
          }
          if (lower.startsWith('delete from records where vault_id = ?')) {
            let count = 0;
            for (const [k, v] of storage.records.entries()) {
              if (v.vault_id === params[0]) {
                storage.records.delete(k);
                count++;
              }
            }
            persist();
            return { changes: count };
          }
          if (lower.startsWith('delete from records')) {
            storage.records.clear();
            persist();
            return { changes: 1 };
          }
          return { changes: 0 };
        },
        all: (...params) => {
          if (lower.includes('from vaults_meta')) {
            return Array.from(storage.vaults_meta.values());
          }
          if (lower.includes('from records where vault_id = ? and type = ?')) {
            return Array.from(storage.records.values()).filter(
              (r) => r.vault_id === params[0] && r.type === params[1]
            );
          }
          if (lower.includes('from records where vault_id = ?')) {
            return Array.from(storage.records.values()).filter((r) => r.vault_id === params[0]);
          }
          if (lower.includes('from records')) {
            return Array.from(storage.records.values());
          }
          return [];
        },
        get: (...params) => {
          if (lower.includes('count(*) as cnt from records')) {
            return { cnt: storage.records.size };
          }
          if (lower.includes('from vaults_meta where id = ?')) {
            return storage.vaults_meta.get(params[0]);
          }
          if (lower.includes('from records where id = ?')) {
            return storage.records.get(params[0]);
          }
          if (lower.includes('from app_settings where key = ?')) {
            return storage.app_settings.get(params[0]);
          }
          return undefined;
        },
      };
    },
  };
}

module.exports = {
  initDatabase,
  listVaults,
  getVault,
  putVault,
  deleteVault,
  listRecords,
  getRecord,
  countRecords,
  putRecord,
  deleteRecord,
  bulkDeleteRecords,
  clearRecords,
  deleteRecordsByVault,
  getConfig,
  putConfig,
  deleteConfig,
  batchSave,
  vacuumDatabase,
  exportBackup,
  importBackup,
  getDbInfo,
};
