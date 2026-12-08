import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let dbInstance: DatabaseSync | null = null;

export function createDatabase(dbPath?: string): DatabaseSync {
  const target = dbPath ?? path.resolve(process.cwd(), 'data', 'scamverse.db');
  if (target !== ':memory:') {
    const dir = path.dirname(target);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(target);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      operator_name TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      status TEXT NOT NULL,
      role TEXT NOT NULL,
      balance REAL NOT NULL DEFAULT 0,
      total_earned REAL NOT NULL DEFAULT 0,
      total_lost REAL NOT NULL DEFAULT 0,
      reputation INTEGER NOT NULL DEFAULT 0,
      warnings INTEGER NOT NULL DEFAULT 0,
      calls_total INTEGER NOT NULL DEFAULT 0,
      calls_success INTEGER NOT NULL DEFAULT 0,
      calls_failed INTEGER NOT NULL DEFAULT 0,
      calls_refused INTEGER NOT NULL DEFAULT 0,
      calls_client_hangup INTEGER NOT NULL DEFAULT 0,
      pending_reset_confirm INTEGER NOT NULL DEFAULT 0,
      pending_transfer_json TEXT,
      pending_close_confirm INTEGER NOT NULL DEFAULT 0,
      custom_rules_json TEXT NOT NULL DEFAULT '[]',
      custom_commands_json TEXT NOT NULL DEFAULT '[]',
      settings_json TEXT NOT NULL DEFAULT '{}',
      universe_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS calls (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL,
      character_json TEXT NOT NULL,
      situation_json TEXT NOT NULL,
      status TEXT NOT NULL,
      suspicion INTEGER NOT NULL DEFAULT 0,
      outcome TEXT NOT NULL DEFAULT 'PENDING',
      end_reason TEXT,
      classification TEXT,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      financial_delta REAL NOT NULL DEFAULT 0,
      reputation_delta INTEGER NOT NULL DEFAULT 0,
      contradictions_json TEXT NOT NULL DEFAULT '[]',
      notes_json TEXT NOT NULL DEFAULT '[]',
      FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      call_id TEXT NOT NULL,
      campaign_id TEXT NOT NULL,
      sender TEXT NOT NULL,
      content TEXT NOT NULL,
      suspicion_before INTEGER NOT NULL DEFAULT 0,
      suspicion_after INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (call_id) REFERENCES calls(id) ON DELETE CASCADE,
      FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      idempotency_key TEXT NOT NULL UNIQUE,
      campaign_id TEXT NOT NULL,
      call_id TEXT,
      amount REAL NOT NULL,
      tx_type TEXT NOT NULL,
      description TEXT NOT NULL,
      justification TEXT NOT NULL,
      balance_before REAL NOT NULL,
      balance_after REAL NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS protocols (
      id TEXT PRIMARY KEY,
      protocol_number TEXT NOT NULL UNIQUE,
      campaign_id TEXT NOT NULL,
      call_id TEXT,
      character_name TEXT NOT NULL,
      reason TEXT NOT NULL,
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL,
      sector TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS investigations (
      id TEXT PRIMARY KEY,
      investigation_code TEXT NOT NULL UNIQUE,
      campaign_id TEXT NOT NULL,
      call_id TEXT,
      origin TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      evidence_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL,
      severity TEXT NOT NULL,
      consequence TEXT NOT NULL,
      updates_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      origin TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS staff_members (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      personality TEXT NOT NULL,
      history TEXT NOT NULL,
      relationship INTEGER NOT NULL DEFAULT 0,
      opinion TEXT NOT NULL,
      last_message TEXT NOT NULL,
      FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS generation_history (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL,
      character_key TEXT NOT NULL,
      franchise TEXT NOT NULL,
      profession TEXT NOT NULL,
      problem TEXT NOT NULL,
      personality TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_calls_campaign ON calls(campaign_id, started_at DESC);
    CREATE INDEX IF NOT EXISTS idx_messages_call ON messages(call_id, created_at ASC);
    CREATE INDEX IF NOT EXISTS idx_tx_campaign ON transactions(campaign_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_notif_campaign ON notifications(campaign_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_gen_campaign ON generation_history(campaign_id, created_at DESC);
  `);

  return db;
}

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    dbInstance = createDatabase();
  }
  return dbInstance;
}

export function setDbForTesting(db: DatabaseSync): void {
  dbInstance = db;
}
