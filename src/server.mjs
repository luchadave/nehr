import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { retrievePassage } from './passages.mjs';
import { checkRateLimit } from './limits.mjs';
import { getClientIP } from './client-ip.mjs';
import { validatePassage } from './validation.mjs';

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 5175);

function sendJSON(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });

  res.end(JSON.stringify(data));
}

const assets = new Map([
  ['/nehr.js', 'text/javascript'],
  ['/nehr.css', 'text/css'],
  ['/parser.js', 'text/javascript'],
  ['/books.js', 'text/javascript'],
  ['/fums.js', 'text/javascript'],
  ['/popup.js', 'text/javascript'],
  ['/interactions.js', 'text/javascript'],
  ['/config.js', 'text/javascript'],
  ['/preview.js', 'text/javascript'],
  ['/format.js', 'text/javascript'],
  ['/embed.js', 'text/javascript'],
  ['/clean.js', 'text/javascript'],
  ['/images/logo.png', 'image/png'],
  ['/images/favicon.svg', 'image/svg+xml'],
  ['/images/social-preview.png', 'image/png'],
  ['/images/logo-transparent.png', 'image/png'],
]);

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (req.method !== 'GET') {
    return sendJSON(res, 405, {
      error: 'Method not allowed.'
    });
  }

  // Frontend assets
  if (assets.has(url.pathname)) {
    try {
      const content = await readFile(
        new URL(`../public${url.pathname}`, import.meta.url)
      );

      res.writeHead(200, {
        'Content-Type': `${assets.get(url.pathname)}; charset=utf-8`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      });

      return res.end(content);
    } catch (error) {
      console.error('Unable to load asset:', error.message);

      return sendJSON(res, 500, {
        error: 'Unable to load asset.'
      });
    }
  }

  // Demonstration page
  if (url.pathname === '/') {
    try {
      const html = await readFile(
        new URL('../public/index.html', import.meta.url)
      );

      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      });

      return res.end(html);
    } catch (error) {
      console.error('Unable to load demonstration page:', error.message);

      return sendJSON(res, 500, {
        error: 'Unable to load demonstration page.'
      });
    }
  }

  // Health endpoint
  if (url.pathname === '/health') {
    return sendJSON(res, 200, {
      status: 'ok',
      app: 'Nehr'
    });
  }

  // Scripture endpoint
  if (url.pathname === '/api/passage') {
    const id = url.searchParams.get('id');
    const verseNumbers = url.searchParams.get('verses') === 'true';

    const ip = getClientIP(req);

    if (!checkRateLimit(ip)) {
      res.setHeader('Retry-After', '60');

      return sendJSON(res, 429, {
        error: 'Too many requests. Please try again shortly.'
      });
    }

    if (!validatePassage(id)) {
      return sendJSON(res, 400, {
        error: 'Invalid passage or passage exceeds supported limits.'
      });
    }

    try {
      const passage = await retrievePassage(id, { verseNumbers });

      return sendJSON(res, 200, passage);
    } catch (error) {
      if (error.code === 'QUOTA_EXCEEDED') {
        return sendJSON(res, 503, {
          error: 'Scripture service temporarily unavailable.'
        });
      }

      console.error('Passage request failed:', error.message);

      return sendJSON(res, 502, {
        error: 'Unable to retrieve Scripture.'
      });
    }
  }

  return sendJSON(res, 404, {
    error: 'Not found.'
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Nehr listening on http://${HOST}:${PORT}`);
});
