import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const databasePath = resolve(
  process.env.NEHR_DATABASE_PATH || './data/nehr.db'
);

const DAILY_LIMIT = 150;
const MONTHLY_LIMIT = 4500;

mkdirSync(dirname(databasePath), { recursive: true });

const db = new DatabaseSync(databasePath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS api_usage (
    period TEXT PRIMARY KEY,
    requests INTEGER NOT NULL DEFAULT 0
  );
`);

const selectUsage = db.prepare(`
  SELECT requests FROM api_usage WHERE period = ?
`);

const incrementUsage = db.prepare(`
  INSERT INTO api_usage (period, requests)
  VALUES (?, 1)
  ON CONFLICT(period) DO UPDATE SET
    requests = requests + 1
`);

function currentPeriods() {
  const now = new Date().toISOString();

  return {
    day: `day:${now.slice(0, 10)}`,
    month: `month:${now.slice(0, 7)}`
  };
}

export function getQuota() {
  const { day, month } = currentPeriods();

  const daily = selectUsage.get(day)?.requests ?? 0;
  const monthly = selectUsage.get(month)?.requests ?? 0;

  return {
    daily: {
      used: daily,
      limit: DAILY_LIMIT,
      remaining: Math.max(0, DAILY_LIMIT - daily)
    },
    monthly: {
      used: monthly,
      limit: MONTHLY_LIMIT,
      remaining: Math.max(0, MONTHLY_LIMIT - monthly)
    }
  };
}

export function reserveApiRequest() {
  db.exec('BEGIN IMMEDIATE');

  try {
    const { day, month } = currentPeriods();

    const daily = selectUsage.get(day)?.requests ?? 0;
    const monthly = selectUsage.get(month)?.requests ?? 0;

    if (daily >= DAILY_LIMIT || monthly >= MONTHLY_LIMIT) {
      db.exec('ROLLBACK');
      return false;
    }

    incrementUsage.run(day);
    incrementUsage.run(month);

    db.exec('COMMIT');

    return true;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
