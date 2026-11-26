import test from 'node:test';
import assert from 'node:assert/strict';

import { BOOKS } from '../public/books.js';
import { findReferences } from '../public/parser.js';
import { getPreview } from '../public/preview.js';
import { cleanScripture } from '../public/clean.js';
import { validatePassage } from '../src/validation.mjs';

import {
  MAX_POPUP_VERSES,
  MAX_PASSAGE_VERSES
} from '../public/config.js';

// Configuration

test('Supports all 66 biblical books', () => {
  assert.equal(Object.keys(BOOKS).length, 66);
});

test('Passage limits are correct', () => {
  assert.equal(MAX_POPUP_VERSES, 5);
  assert.equal(MAX_PASSAGE_VERSES, 25);
});

// Scripture reference detection

const references = [
  ['Psalm 119:105', 'PSA.119.105'],
  ['Psalms 119:105', 'PSA.119.105'],
  ['Ps. 119:105', 'PSA.119.105'],
  ['Matthew 11:28–30', 'MAT.11.28-MAT.11.30'],
  ['Matt. 11:28-30', 'MAT.11.28-MAT.11.30'],
  ['1 Corinthians 13:4–7', '1CO.13.4-1CO.13.7'],
  ['1 Cor. 13:4-7', '1CO.13.4-1CO.13.7'],
  ['Romans 8:31—39', 'ROM.8.31-ROM.8.39']
];

for (const [text, id] of references) {
  test(`Recognises ${text}`, () => {
    assert.equal(findReferences(text)[0]?.id, id);
  });
}

test('Recognises multiple references', () => {
  assert.equal(
    findReferences('John 3:16 and Romans 8:28').length,
    2
  );
});

test('Preserves original reference text', () => {
  assert.equal(
    findReferences('See (Ps. 119:105).')[0].text,
    'Ps. 119:105'
  );
});

test('Ignores ordinary text', () => {
  assert.equal(
    findReferences('An ordinary sentence.').length,
    0
  );
});

test('Rejects reversed verse ranges', () => {
  assert.equal(
    findReferences('Matthew 11:30-28').length,
    0
  );
});

test('Rejects cross-chapter ranges', () => {
  assert.equal(
    findReferences('Matthew 11:28-12:5').length,
    0
  );
});

// Passage validation

test('Accepts individual verses', () => {
  assert.equal(validatePassage('PSA.119.105'), true);
});

test('Accepts exactly 25 verses', () => {
  assert.equal(
    validatePassage('PSA.119.1-PSA.119.25'),
    true
  );
});

test('Rejects passages exceeding 25 verses', () => {
  assert.equal(
    validatePassage('PSA.119.1-PSA.119.26'),
    false
  );
});

test('Parser rejects passages exceeding 25 verses', () => {
  assert.equal(
    findReferences('Psalm 119:1-26').length,
    0
  );
});

test('Rejects malformed passage IDs', () => {
  assert.equal(validatePassage('invalid'), false);
  assert.equal(validatePassage('GEN.1.0'), false);
});

// Pop-up previews

test('Single verses remain unchanged', () => {
  const preview = getPreview('PSA.119.105');

  assert.equal(preview.id, 'PSA.119.105');
  assert.equal(preview.truncated, false);
});

test('Five-verse passages remain unchanged', () => {
  const preview = getPreview('PSA.119.1-PSA.119.5');

  assert.equal(preview.displayed, 5);
  assert.equal(preview.truncated, false);
});

test('Longer passages produce five-verse previews', () => {
  const preview = getPreview('ROM.8.31-ROM.8.39');

  assert.equal(preview.id, 'ROM.8.31-ROM.8.35');
  assert.equal(preview.displayed, 5);
  assert.equal(preview.total, 9);
  assert.equal(preview.truncated, true);
});

// Scripture formatting

test('Corrects malformed em dash markers', () => {
  assert.equal(
    cleanScripture('staff\u00a0#—\u00a0#they'),
    'staff—they'
  );
});

test('Preserves ordinary punctuation', () => {
  assert.equal(
    cleanScripture('An ordinary sentence—with punctuation.'),
    'An ordinary sentence—with punctuation.'
  );
});

test('Preserves poetic line breaks', () => {
  const text = 'First line.\n  Second line.';

  assert.equal(cleanScripture(text), text);
});
