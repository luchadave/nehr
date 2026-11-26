import { validatePassage } from './validation.mjs';

const {
  BIBLE_API_URL,
  BIBLE_API_KEY,
  BIBLE_ID
} = process.env;

if (!BIBLE_API_URL || !BIBLE_API_KEY || !BIBLE_ID) {
  throw new Error('Missing API.Bible configuration.');
}

export const CSB_ATTRIBUTION =
  'Christian Standard Bible® and CSB® are federally registered trademarks of Holman Bible Publishers. All rights reserved. bhpublishinggroup.com';

export async function getPassage(id, { verseNumbers = false } = {}) {
    if (!validatePassage(id)) {
    throw new Error('Invalid passage or passage exceeds supported limits.');
  }

  const params = new URLSearchParams({
    'content-type': 'text',
    'include-titles': 'false',
    'include-notes': 'false',
    'include-chapter-numbers': 'false',
    'include-verse-numbers': String(verseNumbers),
    'fums-version': '3'
  });

  const url = `${BIBLE_API_URL}/bibles/${BIBLE_ID}/passages/${encodeURIComponent(id)}?${params}`;

  const response = await fetch(url, {
    headers: {
      'api-key': BIBLE_API_KEY,
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    throw new Error(`API.Bible returned HTTP ${response.status}`);
  }

  const { data, meta } = await response.json();

  return {
    id: data.id,
    reference: data.reference,
    translation: 'CSB',
    content: data.content.trim(),
    verseCount: data.verseCount,
    copyright: data.copyright,
    attribution: CSB_ATTRIBUTION,
    fumsToken: meta?.fumsToken ?? null
  };
}
