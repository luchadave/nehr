import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const databasePath = resolve(
  process.env.NEHR_DATABASE_PATH || './data/nehr.db'
);

const CACHE_TTL = 14 * 24 * 60 * 60 * 1000;

mkdirSync(dirname(databasePath), { recursive: true });

const db = new DatabaseSync(databasePath);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS passages (
    cache_key TEXT PRIMARY KEY,
    payload TEXT NOT NULL,
    cached_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS passages_expiry
  ON passages(expires_at);
`);

const selectPassage = db.prepare(`
  SELECT payload FROM passages
  WHERE cache_key = ? AND expires_at > ?
`);

const savePassage = db.prepare(`
  INSERT INTO passages (
    cache_key, payload, cached_at, expires_at
  )
  VALUES (?, ?, ?, ?)
  ON CONFLICT(cache_key) DO UPDATE SET
    payload = excluded.payload,
    cached_at = excluded.cached_at,
    expires_at = excluded.expires_at
`);

const deleteExpired = db.prepare(`
  DELETE FROM passages WHERE expires_at <= ?
`);

function cacheKey(id, verseNumbers) {
  return `${process.env.BIBLE_ID}:${id}:${verseNumbers ? 1 : 0}`;
}

export function getCachedPassage(id, verseNumbers = false) {
  const row = selectPassage.get(
    cacheKey(id, verseNumbers),
    Date.now()
  );

  return row ? JSON.parse(row.payload) : null;
}

export function cachePassage(id, verseNumbers, passage) {
  const now = Date.now();

  savePassage.run(
    cacheKey(id, verseNumbers),
    JSON.stringify(passage),
    now,
    now + CACHE_TTL
  );
}

export function purgeExpiredPassages() {
  return deleteExpired.run(Date.now()).changes;
}

purgeExpiredPassages();

setInterval(
  purgeExpiredPassages,
  60 * 60 * 1000
).unref();
