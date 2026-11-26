export function cleanScripture(text) {
  // Correct malformed em dash markers in API.Bible CSB data.
  return text.replace(/[ \u00a0]*#—[ \u00a0]*#/g, '—');
}
