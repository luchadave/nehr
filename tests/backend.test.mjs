import test, { after } from 'node:test';
import assert from 'node:assert/strict';

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const directory = mkdtempSync(join(tmpdir(), 'nehr-test-'));

process.env.NEHR_DATABASE_PATH = join(directory, 'test.db');
process.env.BIBLE_ID = 'test-bible';

const {
  getCachedPassage,
  cachePassage,
  purgeExpiredPassages
} = await import('../src/cache.mjs');

const {
  checkRateLimit
} = await import('../src/limits.mjs');

const {
  getQuota,
  reserveApiRequest
} = await import('../src/quota.mjs');

after(() => {
  rmSync(directory, {
    recursive: true,
    force: true
  });
});

// SQLite caching

test('Caches and retrieves a passage', () => {
  const passage = {
    content: 'Test passage.',
    copyright: 'Test copyright.',
    fumsToken: 'test-token'
  };

  cachePassage('PSA.119.105', false, passage);

  assert.deepEqual(
    getCachedPassage('PSA.119.105'),
    passage
  );
});

test('Returns null for missing passages', () => {
  assert.equal(
    getCachedPassage('GEN.1.1'),
    null
  );
});

test('Separates numbered and unnumbered passages', () => {
  cachePassage('PSA.119.105', false, {
    content: 'Unnumbered'
  });

  cachePassage('PSA.119.105', true, {
    content: '[105] Numbered'
  });

  assert.equal(
    getCachedPassage('PSA.119.105', false).content,
    'Unnumbered'
  );

  assert.equal(
    getCachedPassage('PSA.119.105', true).content,
    '[105] Numbered'
  );
});

test('Rejects and removes expired cache entries', () => {
  cachePassage('GEN.1.1', false, {
    content: 'Expired passage'
  });

  const db = new DatabaseSync(
    process.env.NEHR_DATABASE_PATH
  );

  db.prepare(`
    UPDATE passages
    SET expires_at = ?
    WHERE cache_key = ?
  `).run(
    Date.now() - 1000,
    'test-bible:GEN.1.1:0'
  );

  db.close();

  assert.equal(getCachedPassage('GEN.1.1'), null);
  assert.equal(purgeExpiredPassages(), 1);
});

// Rate limiting

test('Allows 60 requests per visitor', () => {
  for (let i = 0; i < 60; i++) {
    assert.equal(
      checkRateLimit('test-visitor'),
      true
    );
  }
});

test('Blocks requests exceeding the rate limit', () => {
  const visitor = 'blocked-visitor';

  for (let i = 0; i < 60; i++) {
    checkRateLimit(visitor);
  }

  assert.equal(checkRateLimit(visitor), false);
});

test('Tracks visitors independently', () => {
  assert.equal(
    checkRateLimit('independent-visitor'),
    true
  );
});

// Persistent API quota

test('Quota starts at zero', () => {
  const quota = getQuota();

  assert.equal(quota.daily.used, 0);
  assert.equal(quota.monthly.used, 0);
});

test('Enforces the daily API quota', () => {
  for (let i = 0; i < 150; i++) {
    assert.equal(reserveApiRequest(), true);
  }

  assert.equal(reserveApiRequest(), false);

  const quota = getQuota();

  assert.equal(quota.daily.used, 150);
  assert.equal(quota.daily.remaining, 0);
  assert.equal(quota.monthly.used, 150);
  assert.equal(quota.monthly.remaining, 4350);
});

test('Quota counters are persisted in SQLite', () => {
  const db = new DatabaseSync(
    process.env.NEHR_DATABASE_PATH
  );

  const rows = db.prepare(
    'SELECT requests FROM api_usage'
  ).all();

  db.close();

  assert.equal(rows.length, 2);

  for (const row of rows) {
    assert.equal(row.requests, 150);
  }
});
