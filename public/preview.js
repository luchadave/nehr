import { MAX_POPUP_VERSES } from './config.js';

export function getPreview(id) {
  const [start, end] = id.split('-');

  const [book, chapter, first] = start.split('.');
  const startVerse = Number(first);

  const endVerse = end
    ? Number(end.split('.')[2])
    : startVerse;

  const total = endVerse - startVerse + 1;

  const truncated = total > MAX_POPUP_VERSES;

  const previewEnd = truncated
    ? startVerse + MAX_POPUP_VERSES - 1
    : endVerse;

  const previewId = previewEnd === startVerse
    ? start
    : `${start}-${book}.${chapter}.${previewEnd}`;

  return {
    id: previewId,
    total,
    displayed: previewEnd - startVerse + 1,
    truncated
  };
}

export function getFullPassageURL(reference) {
  const params = new URLSearchParams({
    search: reference,
    version: 'CSB'
  });

  return `https://www.biblegateway.com/passage/?${params}`;
}
