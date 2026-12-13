PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS trips (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  direction TEXT NOT NULL CHECK (direction IN ('IDA', 'VUELTA')),
  status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'PAUSED', 'CLOSED')),
  started_at TEXT NOT NULL,
  ended_at TEXT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trip_id INTEGER NULL,
  payer_name TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  security_code TEXT NULL,
  received_at TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('WEBHOOK', 'SIMULATOR')),
  raw_text TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  lat REAL NULL,
  lng REAL NULL,
  stop_name TEXT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ATTENDED')),
  attended_at TEXT NULL,
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_trip_id ON payments(trip_id);
CREATE INDEX IF NOT EXISTS idx_payments_received_at ON payments(received_at);
