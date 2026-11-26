import { cleanScripture } from './clean.js';

export function formatScripture(text) {
    text = cleanScripture(text);
  const fragment = document.createDocumentFragment();

  const pattern = /\[(\d{1,3})\]/g;

  let offset = 0;

  for (const match of text.matchAll(pattern)) {
    fragment.append(
      document.createTextNode(
        text.slice(offset, match.index)
      )
    );

    const number = document.createElement('sup');

    number.className = 'nehr-verse-number';
    number.textContent = match[1];

    fragment.append(number);

    offset = match.index + match[0].length;
  }

  fragment.append(
    document.createTextNode(text.slice(offset))
  );

  return fragment;
}
