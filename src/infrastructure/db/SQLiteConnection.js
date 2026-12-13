import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DEFAULT_DB_PATH = path.resolve(process.cwd(), 'data', 'viewpay.db');
const DEFAULT_SCHEMA_PATH = path.resolve(process.cwd(), 'db', 'schema.sql');

/**
 * Manages the SQLite connection (node:sqlite) and applies db/schema.sql.
 */
export class SQLiteConnection {
  constructor({ dbPath = DEFAULT_DB_PATH, schemaPath = DEFAULT_SCHEMA_PATH } = {}) {
    this.dbPath = dbPath;
    this.schemaPath = schemaPath;

    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }

    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
      this.db.exec('PRAGMA busy_timeout = 5000;');
    }

    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    this.db.exec(schemaSql);
  }

  getDatabase() {
    return this.db;
  }

  close() {
    if (this.db.isOpen) {
      this.db.close();
    }
  }
}
