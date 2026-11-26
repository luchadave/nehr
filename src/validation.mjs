import { MAX_PASSAGE_VERSES } from '../public/config.js';

export const MAX_VERSES = MAX_PASSAGE_VERSES;

export function validatePassage(id) {
  if (typeof id !== 'string') {
    return false;
  }

  const pattern =
    /^([A-Z0-9]{3})\.([1-9]\d{0,2})\.([1-9]\d{0,2})(?:-([A-Z0-9]{3})\.([1-9]\d{0,2})\.([1-9]\d{0,2}))?$/;

  const match = id.match(pattern);

  if (!match) {
    return false;
  }

  const [
    ,
    startBook,
    startChapter,
    startVerse,
    endBook,
    endChapter,
    endVerse
  ] = match;

  if (!endBook) {
    return true;
  }

  if (
    startBook !== endBook ||
    startChapter !== endChapter
  ) {
    return false;
  }

  const count = Number(endVerse) - Number(startVerse) + 1;

  return count >= 1 && count <= MAX_VERSES;
}
