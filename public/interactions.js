import {
  getPopup,
  getActiveReference,
  openPopup,
  closePopup,
  positionPopup
} from './popup.js';

let openTimer;
let closeTimer;
let initialised = false;

const HOVER_DELAY = 200;
const CLOSE_DELAY = 300;

function cancelOpen() {
  clearTimeout(openTimer);
}

function cancelClose() {
  clearTimeout(closeTimer);
}

function scheduleClose() {
  cancelClose();

  closeTimer = setTimeout(() => {
    const popup = getPopup();

    if (!popup.contains(document.activeElement)) {
      closePopup();
    }
  }, CLOSE_DELAY);
}

function findReference(target) {
  return target instanceof Element
    ? target.closest('.nehr-reference')
    : null;
}

export function initialiseInteractions() {
  if (initialised) return;

  initialised = true;

  const popup = getPopup();

  // Desktop hover
  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return;

    const reference = findReference(event.target);

    if (!reference) return;

    cancelOpen();
    cancelClose();

    openTimer = setTimeout(() => {
      openPopup(reference);
    }, HOVER_DELAY);
  });

  document.addEventListener('pointerout', event => {
    if (event.pointerType !== 'mouse') return;

    const reference = findReference(event.target);

    if (!reference) return;

    cancelOpen();

    if (!popup.contains(event.relatedTarget)) {
      scheduleClose();
    }
  });

  // Keep the pop-up open while reading
  popup.addEventListener('pointerenter', () => {
    cancelClose();
  });

  popup.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;

    if (!getActiveReference()?.contains(event.relatedTarget)) {
      scheduleClose();
    }
  });

  // Mouse click, mobile tap and keyboard activation
  document.addEventListener('click', event => {
    const reference = findReference(event.target);

    cancelOpen();
    cancelClose();

    if (reference) {
      openPopup(reference);

      if (event.detail === 0) {
        popup.querySelector('.nehr-popup-close').focus({
          preventScroll: true
        });
      }

      return;
    }

    if (!popup.contains(event.target)) {
      closePopup();
    }
  });

  // Escape to dismiss
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && getActiveReference()) {
      cancelOpen();
      cancelClose();
      closePopup(true);
    }
  });

  // Maintain positioning
  window.addEventListener('resize', positionPopup);
  window.addEventListener('scroll', positionPopup, {
    passive: true,
    capture: true
  });
}
