const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 60;

const visitors = new Map();

export function checkRateLimit(ip) {
  const now = Date.now();

  let visitor = visitors.get(ip);

  if (!visitor || visitor.expiresAt <= now) {
    visitor = {
      count: 0,
      expiresAt: now + WINDOW_MS
    };

    visitors.set(ip, visitor);
  }

  if (visitor.count >= MAX_REQUESTS) {
    return false;
  }

  visitor.count++;

  return true;
}

function cleanup() {
  const now = Date.now();

  for (const [ip, visitor] of visitors) {
    if (visitor.expiresAt <= now) {
      visitors.delete(ip);
    }
  }
}

setInterval(cleanup, WINDOW_MS).unref();
