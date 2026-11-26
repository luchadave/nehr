import { reportView } from './fums.js';
import { getPreview, getFullPassageURL } from './preview.js';
import { cleanScripture } from './clean.js';
import { API_ENDPOINT } from './config.js';

let popup;
let activeReference = null;
let requestVersion = 0;
let controller = null;

function createPopup() {
  const element = document.createElement('div');

  element.id = 'nehr-popup';
  element.className = 'nehr-popup';
  element.hidden = true;

  element.setAttribute('role', 'dialog');
  element.setAttribute('aria-modal', 'false');
  element.setAttribute('aria-labelledby', 'nehr-popup-title');

  element.innerHTML = `
    <div class="nehr-popup-header">
      <span
        id="nehr-popup-title"
        class="nehr-popup-title"
      ></span>

      <span class="nehr-popup-translation">CSB</span>

      <button
        type="button"
        class="nehr-popup-close"
        aria-label="Close Scripture passage"
      >×</button>
    </div>

    <div
      class="nehr-popup-content"
      aria-live="polite"
    ></div>

<div class="nehr-popup-preview" hidden>
  <span class="nehr-preview-count"></span>

  <a
    class="nehr-preview-link"
    target="_blank"
    rel="noopener noreferrer"
  >Read full passage ↗</a>
</div>

    <div class="nehr-popup-footer">
      <div class="nehr-popup-copyright"></div>

      <div class="nehr-popup-credit">
        <a
          href="https://api.bible"
          target="_blank"
          rel="noopener noreferrer"
        >Powered by API.Bible</a>

        <span class="nehr-popup-brand">Nehr</span>
      </div>
    </div>
  `;

  element
    .querySelector('.nehr-popup-close')
    .addEventListener('click', () => closePopup(true));

  document.body.appendChild(element);

  return element;
}

export function getPopup() {
  if (!popup) {
    popup = createPopup();
  }

  return popup;
}

export function getActiveReference() {
  return activeReference;
}

export function positionPopup() {
  if (!popup || popup.hidden || !activeReference) return;

  const anchor = activeReference.getBoundingClientRect();
  const margin = 12;
  const gap = 8;

  const width = popup.offsetWidth;
  const height = popup.offsetHeight;

  let left = anchor.left;
  let top = anchor.bottom + gap;

  if (
    top + height > window.innerHeight - margin &&
    anchor.top - height - gap >= margin
  ) {
    top = anchor.top - height - gap;
  }

  left = Math.max(
    margin,
    Math.min(left, window.innerWidth - width - margin)
  );

  top = Math.max(
    margin,
    Math.min(top, window.innerHeight - height - margin)
  );

  popup.style.left = `${left}px`;
  popup.style.top = `${top}px`;
}

export async function openPopup(reference) {
  if (activeReference === reference && popup && !popup.hidden) {
    return;
  }

  closePopup();

  const element = getPopup();
  const version = ++requestVersion;

  activeReference = reference;
  controller = new AbortController();

  reference.setAttribute('aria-expanded', 'true');

  const title = element.querySelector('.nehr-popup-title');
  const content = element.querySelector('.nehr-popup-content');
  const copyright = element.querySelector('.nehr-popup-copyright');

  title.textContent = reference.textContent;
  content.textContent = 'Loading Scripture…';
  content.classList.add('nehr-popup-status');

  copyright.textContent = '';

    const preview = getPreview(reference.dataset.passage);

  const previewNotice =
    element.querySelector('.nehr-popup-preview');

  previewNotice.hidden = true;

  element.hidden = false;

  positionPopup();

  try {
    const params = new URLSearchParams({
id: preview.id
    });

const response = await fetch(`${API_ENDPOINT}?${params}`, {
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const passage = await response.json();

    if (version !== requestVersion || element.hidden) {
      return;
    }

    title.textContent = preview.truncated
      ? reference.textContent
      : passage.reference;

    if (preview.truncated) {
      previewNotice.querySelector(
        '.nehr-preview-count'
      ).textContent =
        `Showing ${preview.displayed} of ${preview.total} verses`;

      previewNotice.querySelector(
        '.nehr-preview-link'
      ).href = getFullPassageURL(reference.textContent);

      previewNotice.hidden = false;
    }

    content.classList.remove('nehr-popup-status');
content.textContent = cleanScripture(passage.content);

    copyright.textContent = passage.copyright;
    copyright.title = passage.attribution || '';

    positionPopup();

    reportView(passage.fumsToken);

  } catch (error) {
    if (
      error.name === 'AbortError' ||
      version !== requestVersion
    ) {
      return;
    }

    content.textContent =
      'Scripture is temporarily unavailable.';

    content.classList.add('nehr-popup-status');

    positionPopup();
  }
}

export function closePopup(restoreFocus = false) {
  requestVersion++;

  if (controller) {
    controller.abort();
    controller = null;
  }

  const previousReference = activeReference;

  activeReference = null;

  if (popup) {
    popup.hidden = true;
  }

  if (previousReference) {
    previousReference.setAttribute('aria-expanded', 'false');

    if (restoreFocus) {
      previousReference.focus({ preventScroll: true });
    }
  }
}
