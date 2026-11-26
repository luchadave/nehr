<p align="center">
  <img src="public/images/logo-transparent.png" alt="Nehr" width="200">
</p>

<p align="center">
  <em>A lamp unto my feet.</em>
</p>

<p align="center">
  A lightweight Scripture reference and passage embedding library.
</p>

---

## About

Nehr takes its name from the Hebrew word נֵר, meaning lamp,
inspired by Psalm 119:105.

Inspired by Logos Bible Software's
[RefTagger](https://www.logos.com/reftagger), Nehr is a lightweight,
self-hosted alternative originally created for
[Emmaus Common](https://davewinter.link).

Nehr is deliberately small, with no external npm dependencies.
It uses native JavaScript, Node.js, SQLite and API.Bible.

Small. Deliberate. Reproducible.

## Features

- Automatic Scripture reference detection.
- Hover, touch and keyboard-accessible Scripture pop-ups.
- Five-verse previews with links to longer passages.
- Embedded Scripture passages of up to 25 verses.
- Support for common English Bible book abbreviations.
- Verse numbering and preserved poetic formatting.
- Christian Standard Bible (CSB) integration.
- SQLite caching with automatic expiration.
- API request deduplication.
- Per-IP rate limiting and API quota protection.
- Optional trusted reverse proxy support.
- API.Bible copyright attribution and FUMS reporting.
- Docker support.
- No external npm dependencies.

## Demonstration

https://davewinter.link/nehr/

## Screenshots

### Scripture pop-up

![Scripture pop-up](screenshots/popup.png)

### Embedded Scripture

![Embedded Scripture](screenshots/embedded.png)

## Requirements

- Node.js 22.13 or later.
- Node.js 24 recommended.
- An API.Bible account and API key.
- Appropriate licensing for the Scripture translation.

Docker is supported as an alternative to a local Node.js
installation.

## Installation

Clone the repository:

    git clone https://github.com/luchadave/nehr.git
    cd nehr

Create the environment configuration:

    cp .env.example .env
    chmod 600 .env

Edit `.env` and supply your API.Bible credentials.

    BIBLE_API_URL=https://rest.api.bible/v1
    BIBLE_API_KEY=your_api_key_here
    BIBLE_ID=a556c5305ee15c3f-01
    NEHR_TRUSTED_PROXY=

The supplied Bible ID is for the Christian Standard Bible.
Nehr's attribution and external passage links are designed
specifically for this translation.

Start Nehr:

    npm start

Open:

    http://127.0.0.1:5175

No npm dependency installation is required.

## Docker

After configuring `.env`, run:

    docker compose up -d --build

The supplied Compose configuration exposes Nehr locally at:

    http://127.0.0.1:5176

SQLite data is persisted in a Docker volume.

## Usage

### Scripture references

Include the Nehr stylesheet and JavaScript module:

    <link rel="stylesheet" href="/nehr/nehr.css">
    <script type="module" src="/nehr/nehr.js"></script>

Mark the content in which Scripture references should be detected:

    <article data-nehr>
      John 3:16 is one of the best-known verses in Scripture.

      Read Romans 8:31-39 for a longer passage.
    </article>

Nehr automatically detects supported references within the
marked content.

Pop-ups display a maximum of five verses. Longer references
include a link to the complete passage.

### Embedded passages

Scripture can also be embedded directly:

    <scripture-passage ref="Romans 8:31-39"></scripture-passage>

Poetic passages are supported:

    <scripture-passage ref="Psalm 23:1-6"></scripture-passage>

Embedded passages support a maximum of 25 verses.

### Current limitations

- Single-chapter verse ranges.
- English Scripture references and book abbreviations.
- Christian Standard Bible attribution and passage links.
- No whole-chapter embedding without explicit verse references.
- No cross-chapter passage ranges.

## Reverse proxy

Nehr can be deployed behind a reverse proxy using a same-origin
subdirectory, such as `/nehr/`.

The proxy must strip the `/nehr` prefix before forwarding
requests to the application.

For trusted reverse proxy deployments, set:

    NEHR_TRUSTED_PROXY=<trusted-proxy-ip>

Nehr accepts the `X-Nehr-Client-IP` header only from the
configured immediate proxy address.

The reverse proxy must overwrite this header with a validated
visitor IP. Never forward an untrusted client-supplied value.

Leave `NEHR_TRUSTED_PROXY` empty for standalone installations.

## Caching and API limits

Nehr uses SQLite for persistent Scripture caching.

| Setting | Default |
|---|---|
| Cache lifetime | 14 days |
| Cache cleanup | Every hour |
| Rate limit | 60 requests per minute per IP |
| Daily upstream request limit | 150 |
| Monthly upstream request limit | 4,500 |
| Pop-up preview limit | 5 verses |
| Embedded passage limit | 25 verses |

Cache hits do not consume the internal upstream API quota.

These limits are intended for small personal websites and
do not replace the limits or licensing conditions imposed
by API.Bible.

## Appearance

Nehr uses the [Noctiluna colour scheme](https://github.com/luchadave/noctiluna-colourscheme).

| Element | Colour |
|---|---|
| Background | `#0a0a0a` |
| Surface | `#171717` |
| Foreground | `#f5f5f5` |
| Accent | `#f472b6` |
| Muted text | `#a3a3a3` |
| Border | `#3b2635` |

Typography uses Manrope for interface elements and
Source Serif 4 for Scripture, when available.

## Testing

Run the regression tests:

    npm test

The tests cover Scripture reference detection, formatting,
validation, caching, quotas, rate limiting and trusted
reverse proxy handling.

Tests do not require live API.Bible requests.

## Scripture copyright and privacy

Scripture is provided through [API.Bible](https://api.bible).

Christian Standard Bible® and CSB® are federally registered
trademarks of Holman Bible Publishers. All rights reserved.
[bhpublishinggroup.com](https://bhpublishinggroup.com).

Scripture copyright notices are displayed alongside retrieved
passages.

Scripture views are reported through API.Bible's
[Fair Use Management System (FUMS)](https://care.api.bible/article/417-understanding-fums).

Self-hosters must obtain their own API credentials and comply
with API.Bible's terms and applicable Scripture licensing
requirements.

The MIT licence covers Nehr's software, not the Scripture
content retrieved through API.Bible.

## Project scope

Nehr was built primarily for personal use. Its feature set
is intentionally limited, and ongoing feature development
is not planned.

You are welcome to use, adapt or fork it if it suits your
needs.

## Licence

[MIT](LICENSE).
