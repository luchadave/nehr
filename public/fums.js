const FUMS_URL = 'https://pkg.api.bible/fumsV3.min.js';

let initialised = false;

export function initialiseFums() {
  if (initialised) return;

  window.fumsData = window.fumsData || [];

  window.fums = window.fums || function () {
    window.fumsData.push(arguments);
  };

  const script = document.createElement('script');

  script.src = FUMS_URL;
  script.async = true;

  script.onerror = () => {
    console.warn('[Nehr] FUMS tracker could not be loaded.');
  };

  document.head.appendChild(script);

  initialised = true;
}

export function reportView(token) {
  if (typeof token !== 'string' || !token.trim()) {
    return;
  }

  initialiseFums();

  window.fums('trackView', token);
}
