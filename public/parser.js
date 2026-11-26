import { BOOKS } from './books.js';
import { MAX_PASSAGE_VERSES } from './config.js';

const aliases = new Map();

function normaliseBook(name) {
  return name
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

for (const [id, names] of Object.entries(BOOKS)) {
  for (const name of names) {
    aliases.set(normaliseBook(name), id);
  }
}

const bookPattern = [...aliases.keys()]
  .sort((a, b) => b.length - a.length)
  .map(name => escapeRegex(name).replace(/ /g, '\\s+'))
  .join('|');

const referencePattern = new RegExp(
  `\\b(${bookPattern})\\.?\\s+` +
  `([1-9]\\d{0,2}):([1-9]\\d{0,2})` +
  `(?:\\s*[-–—]\\s*([1-9]\\d{0,2}))?` +
  `(?![\\d:\\w]|\\s*[-–—]\\s*\\d)`,
  'gi'
);

export function findReferences(text) {
  const references = [];

  for (const match of text.matchAll(referencePattern)) {
    const [original, book, chapter, first, last] = match;

    const bookId = aliases.get(normaliseBook(book));

    if (!bookId) continue;

    const startVerse = Number(first);
    const endVerse = last ? Number(last) : startVerse;
    const verseCount = endVerse - startVerse + 1;

if (verseCount < 1 || verseCount > MAX_PASSAGE_VERSES) continue;

    const startId = `${bookId}.${chapter}.${startVerse}`;

    const id = endVerse === startVerse
      ? startId
      : `${startId}-${bookId}.${chapter}.${endVerse}`;

    references.push({
      text: original,
      id,
      index: match.index,
      length: original.length
    });
  }

  return references;
}
