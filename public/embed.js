import { findReferences } from './parser.js';
import { formatScripture } from './format.js';
import { reportView } from './fums.js';
import { API_ENDPOINT } from './config.js';

const initialised = new WeakSet();

async function renderPassage(element, reference) {
  element.classList.add('nehr-embed');

  element.innerHTML = `
    <div class="nehr-embed-header">
      <span class="nehr-embed-title"></span>
      <span class="nehr-embed-translation">CSB</span>
    </div>

    <div class="nehr-embed-content" aria-live="polite">
      Loading Scripture…
    </div>

    <div class="nehr-embed-footer" hidden>
      <div class="nehr-embed-copyright"></div>

      <div class="nehr-embed-credit">
        <a
          href="https://api.bible"
          target="_blank"
          rel="noopener noreferrer"
        >Powered by API.Bible</a>

        <span class="nehr-embed-brand">Nehr</span>
      </div>
    </div>
  `;

  const title = element.querySelector('.nehr-embed-title');
  const content = element.querySelector('.nehr-embed-content');
  const footer = element.querySelector('.nehr-embed-footer');
  const copyright = element.querySelector('.nehr-embed-copyright');

  title.textContent = reference.text;

  try {
    const params = new URLSearchParams({
      id: reference.id,
      verses: 'true'
    });

const response = await fetch(`${API_ENDPOINT}?${params}`);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const passage = await response.json();

    title.textContent = passage.reference;

    content.replaceChildren(
      formatScripture(passage.content)
    );

    copyright.textContent = passage.copyright;
    copyright.title = passage.attribution || '';

    footer.hidden = false;

    const viewObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          reportView(passage.fumsToken);
          viewObserver.disconnect();
          break;
        }
      }
    }, {
      threshold: 0
    });

    viewObserver.observe(content);

  } catch (error) {
    content.textContent =
      'Scripture is temporarily unavailable.';

    content.classList.add('nehr-embed-status');
  }
}

export function initialiseEmbeds(root = document) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      observer.unobserve(entry.target);

      const element = entry.target;
      const text = element.getAttribute('ref')?.trim() || '';
      const matches = findReferences(text);

      if (
        matches.length !== 1 ||
        matches[0].text !== text
      ) {
        element.textContent =
          'Invalid or unsupported Scripture passage.';

        continue;
      }

      renderPassage(element, matches[0]);
    }
  }, {
    rootMargin: '200px'
  });

  for (const element of root.querySelectorAll('scripture-passage')) {
    if (initialised.has(element)) continue;

    initialised.add(element);

    element.classList.add('nehr-embed');
    element.textContent = 'Loading Scripture…';

    observer.observe(element);
  }
}
