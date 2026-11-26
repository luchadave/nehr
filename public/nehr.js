import { findReferences } from './parser.js';
import { initialiseInteractions } from './interactions.js';
import { initialiseEmbeds } from './embed.js';

const EXCLUDED = [
  'a',
  'button',
  'code',
  'pre',
  'script',
  'style',
  'textarea',
  'input',
  'select',
  'svg',
  '[contenteditable]',
  '[data-nehr-ignore]',
  '.nehr-reference'
].join(',');

function processTextNode(node) {
  const text = node.nodeValue;
  const references = findReferences(text);

  if (!references.length) return 0;

  const fragment = document.createDocumentFragment();

  let offset = 0;

  for (const reference of references) {
    fragment.append(
      document.createTextNode(
        text.slice(offset, reference.index)
      )
    );

    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'nehr-reference';
    button.textContent = reference.text;
    button.dataset.passage = reference.id;
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', 'nehr-popup');

    button.setAttribute(
      'aria-label',
      `Read ${reference.text}`
    );

    fragment.append(button);

    offset = reference.index + reference.length;
  }

  fragment.append(
    document.createTextNode(text.slice(offset))
  );

  node.replaceWith(fragment);

  return references.length;
}

export function initialiseNehr(root = document) {
  let count = 0;

  for (const container of root.querySelectorAll('[data-nehr]')) {
    const walker = document.createTreeWalker(
      container,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (
            !node.nodeValue.trim() ||
            node.parentElement?.closest(EXCLUDED)
          ) {
            return NodeFilter.FILTER_REJECT;
          }

          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const nodes = [];

    while (walker.nextNode()) {
      nodes.push(walker.currentNode);
    }

    for (const node of nodes) {
      count += processTextNode(node);
    }
  }

  return count;
}

function start() {
  const count = initialiseNehr();

  initialiseInteractions();
  initialiseEmbeds();

}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start, {
    once: true
  });
} else {
  start();
}
