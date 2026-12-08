// Overlays: Rückfrage, Bauernumwandlung, Spielende.
// Ein Overlay zur Zeit. Beim Sprachwechsel wird der Inhalt neu gezeichnet.
import { t, onLangChange } from './i18n.js';

const layer = () => document.getElementById('overlay');
let current = null; // { render: () => void, resolve }

onLangChange(() => { if (current) current.render(); });

function open(render, resolve) {
  current = { render, resolve };
  const el = layer();
  el.hidden = false;
  render();
  // Fokus auf den ersten Button (Tastatur / VoiceOver)
  const btn = el.querySelector('button');
  if (btn) btn.focus({ preventScroll: true });
}

function close(value) {
  const el = layer();
  el.hidden = true;
  el.innerHTML = '';
  const c = current;
  current = null;
  if (c) c.resolve(value);
}

export function isOpen() { return current !== null; }

function button(labelKey, value, cls = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn ' + cls;
  b.textContent = t(labelKey);
  b.addEventListener('click', () => close(value));
  return b;
}

function card(...children) {
  const box = document.createElement('div');
  box.className = 'dialog';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.append(...children);
  return box;
}

/** Ja/Nein-Rückfrage. Löst mit true/false auf. */
export function confirmDialog(textKey) {
  return new Promise((resolve) => {
    open(() => {
      const p = document.createElement('p');
      p.className = 'dialog-text';
      p.textContent = t(textKey);
      const row = document.createElement('div');
      row.className = 'dialog-buttons';
      row.append(button('confirm.no', false, 'btn-secondary'), button('confirm.yes', true, 'btn-primary'));
      layer().replaceChildren(card(p, row));
    }, resolve);
  });
}

/** Bauernumwandlung: vier große Figuren. Löst mit 'q'|'r'|'b'|'n' auf. */
export function choosePromotion(color) {
  return new Promise((resolve) => {
    open(() => {
      const h = document.createElement('p');
      h.className = 'dialog-title';
      h.textContent = t('promo.choose');
      const row = document.createElement('div');
      row.className = 'promo-row';
      for (const type of ['q', 'r', 'b', 'n']) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'promo-btn';
        b.setAttribute('aria-label', t('piece.' + type));
        const img = document.createElement('img');
        img.src = `./img/pieces/${color}${type.toUpperCase()}.svg`;
        img.alt = '';
        img.draggable = false;
        const cap = document.createElement('span');
        cap.textContent = t('piece.' + type);
        b.append(img, cap);
        b.addEventListener('click', () => close(type));
        row.appendChild(b);
      }
      layer().replaceChildren(card(h, row));
    }, resolve);
  });
}

/**
 * Spielende. titleKey/textKey: i18n-Schlüssel (textKey optional).
 * Löst mit 'new' | 'home' | 'view' auf.
 */
export function showEnd(titleKey, textKey) {
  return new Promise((resolve) => {
    open(() => {
      const h = document.createElement('p');
      h.className = 'dialog-title';
      h.textContent = t(titleKey);
      const parts = [h];
      if (textKey) {
        const p = document.createElement('p');
        p.className = 'dialog-text';
        p.textContent = t(textKey);
        parts.push(p);
      }
      const row = document.createElement('div');
      row.className = 'dialog-buttons';
      row.append(
        button('btn.viewBoard', 'view', 'btn-secondary'),
        button('btn.home', 'home', 'btn-secondary'),
        button('btn.newGame', 'new', 'btn-primary'),
      );
      parts.push(row);
      layer().replaceChildren(card(...parts));
    }, resolve);
  });
}
