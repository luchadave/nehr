import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.NEHR_TRUSTED_PROXY = '172.18.0.6';

const { getClientIP } = await import('../src/client-ip.mjs');

function request(remote, forwarded) {
  return {
    socket: { remoteAddress: remote },
    headers: {
      'x-nehr-client-ip': forwarded
    }
  };
}

test('uses the direct connection address', () => {
  assert.equal(
    getClientIP(request('192.0.2.10')),
    '192.0.2.10'
  );
});

test('accepts a valid address from a trusted proxy', () => {
  assert.equal(
    getClientIP(request('172.18.0.6', '192.0.2.10')),
    '192.0.2.10'
  );
});

test('ignores spoofed headers from untrusted connections', () => {
  assert.equal(
    getClientIP(request('192.0.2.20', '192.0.2.10')),
    '192.0.2.20'
  );
});

test('rejects invalid forwarded addresses', () => {
  assert.equal(
    getClientIP(request('172.18.0.6', 'invalid')),
    '172.18.0.6'
  );
});

test('normalizes IPv4-mapped IPv6 proxy addresses', () => {
  assert.equal(
    getClientIP(request('::ffff:172.18.0.6', '192.0.2.10')),
    '192.0.2.10'
  );
});

test('accepts valid IPv6 visitor addresses', () => {
  assert.equal(
    getClientIP(request('172.18.0.6', '2001:db8::1')),
    '2001:db8::1'
  );
});

test('rejects multiple forwarded addresses', () => {
  assert.equal(
    getClientIP(request('172.18.0.6', '192.0.2.10, 192.0.2.20')),
    '172.18.0.6'
  );
});
