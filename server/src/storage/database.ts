import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "..", "..", "sports-stream.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    runMigrations(db);
  }
  return db;
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS channels (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    stream_key TEXT NOT NULL UNIQUE,
    source_type TEXT NOT NULL DEFAULT 'obs' CHECK (source_type IN ('obs', 'iptv', 'url')),
    source_url TEXT,
    is_live INTEGER NOT NULL DEFAULT 0,
    category TEXT DEFAULT 'football',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS restreams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel_id INTEGER NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
    source_url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'stopped' CHECK (status IN ('running', 'stopped', 'error')),
    pid INTEGER,
    started_at TEXT,
    error_message TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_channels_slug ON channels(slug);
  CREATE INDEX IF NOT EXISTS idx_channels_stream_key ON channels(stream_key);
  CREATE INDEX IF NOT EXISTS idx_restreams_channel_id ON restreams(channel_id);
  CREATE INDEX IF NOT EXISTS idx_restreams_status ON restreams(status);

  CREATE TABLE IF NOT EXISTS fixtures (
    id INTEGER PRIMARY KEY,
    league_id INTEGER NOT NULL,
    league_name TEXT NOT NULL,
    league_logo TEXT,
    home_team TEXT NOT NULL,
    home_logo TEXT,
    home_score INTEGER,
    away_team TEXT NOT NULL,
    away_logo TEXT,
    away_score INTEGER,
    status TEXT NOT NULL,
    elapsed INTEGER,
    match_date TEXT NOT NULL,
    venue TEXT,
    stream_url TEXT,
    stream_referer TEXT,
    channel_slug TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_fixtures_date ON fixtures(match_date);
  CREATE INDEX IF NOT EXISTS idx_fixtures_status ON fixtures(status);
`;

function runMigrations(database: Database.Database): void {
  database.exec(SCHEMA);

  // Add stream_referer column if missing (added after initial fixtures table)
  const cols = database.prepare("PRAGMA table_info(fixtures)").all() as { name: string }[];
  if (cols.length > 0 && !cols.some((c) => c.name === "stream_referer")) {
    database.exec("ALTER TABLE fixtures ADD COLUMN stream_referer TEXT");
  }
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}
