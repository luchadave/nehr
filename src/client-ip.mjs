import { isIP } from 'node:net';

const trustedProxy = process.env.NEHR_TRUSTED_PROXY || '';

function normalizeIP(ip) {
  return ip.startsWith('::ffff:')
    ? ip.slice(7)
    : ip;
}

export function getClientIP(req) {
  const remote = normalizeIP(
    req.socket.remoteAddress || 'unknown'
  );

  if (trustedProxy && remote === normalizeIP(trustedProxy)) {
    const forwarded = req.headers['x-nehr-client-ip'];

    if (typeof forwarded === 'string') {
      const candidate = normalizeIP(forwarded.trim());

      if (isIP(candidate)) {
        return candidate;
      }
    }
  }

  return remote;
}
