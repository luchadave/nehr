import { getPassage } from './bible.mjs';
import {
  getCachedPassage,
  cachePassage
} from './cache.mjs';
import { reserveApiRequest } from './quota.mjs';

const pending = new Map();

export async function retrievePassage(
  id,
  { verseNumbers = false } = {}
) {
  const key = `${id}:${verseNumbers ? 1 : 0}`;

  const cached = getCachedPassage(id, verseNumbers);

  if (cached) {
    return cached;
  }

  if (pending.has(key)) {
    return pending.get(key);
  }

  if (!reserveApiRequest()) {
    console.warn('[QUOTA EXCEEDED] Upstream request blocked.');

    const error = new Error('API request quota reached.');
    error.code = 'QUOTA_EXCEEDED';

    throw error;
  }

  const request = (async () => {
    const passage = await getPassage(id, { verseNumbers });

    cachePassage(id, verseNumbers, passage);

    return passage;
  })();

  pending.set(key, request);

  try {
    return await request;
  } finally {
    pending.delete(key);
  }
}
