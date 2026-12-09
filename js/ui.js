// Overlays: Rückfrage, Bauernumwandlung, Spielende.
// Ein Overlay zur Zeit. Beim Sprachwechsel wird der Inhalt neu gezeichnet.
//
// facing: wer das Overlay lesen soll (Tischmodus, iPad liegt flach zwischen zwei Kindern)
//   'w'    → normal (Weiß sitzt unten)
//   'b'    → um 180° gedreht (Schwarz sitzt oben)
//   'both' → zweimal: oben gedreht für Schwarz, unten normal für Weiß
import { t, onLangChange } from './i18n.js?v=16';

const layer = () => document.getElementById('overlay');
let current = null; // { render, resolve }

onLangChange(() => { if (current) current.render(); });

function open(buildCard, facing, resolve) {
  const render = () => {
    const el = layer();
    el.replaceChildren();
    el.dataset.facing = facing;
    if (facing === 'both') {
      const top = buildCard();
      top.classList.add('dialog-rotated');
      el.append(top, buildCard());
    } else {
      const c = buildCard();
      if (facing === 'b') c.classList.add('dialog-rotated');
      el.append(c);
    }
  };
  current = { render, resolve };
  layer().hidden = false;
  render();
  // Fokus auf einen Button im (unteren bzw. einzigen) Dialog – Tastatur / VoiceOver
  const cards = layer().querySelectorAll('.dialog');
  const btn = cards[cards.length - 1]?.querySelector('button');
  if (btn) btn.focus({ preventScroll: true });
}

function close(value) {
  const el = layer();
  el.hidden = true;
  el.replaceChildren();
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

let dialogCount = 0;
function card(...children) {
  const box = document.createElement('div');
  box.className = 'dialog';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  // Erste Zeile ist die Überschrift des Fensters (für VoiceOver)
  const first = children[0];
  if (first) {
    first.id = first.id || `dialog-titel-${++dialogCount}`;
    box.setAttribute('aria-labelledby', first.id);
  }
  box.append(...children);
  return box;
}

function para(cls, key) {
  const p = document.createElement('p');
  p.className = cls;
  p.textContent = t(key);
  return p;
}

/** Ja/Nein-Rückfrage. Löst mit true/false auf. */
export function confirmDialog(textKey, facing = 'w') {
  return new Promise((resolve) => {
    open(() => {
      const row = document.createElement('div');
      row.className = 'dialog-buttons';
      row.append(button('confirm.no', false, 'btn-secondary'), button('confirm.yes', true, 'btn-primary'));
      return card(para('dialog-text', textKey), row);
    }, facing, resolve);
  });
}

/** Bauernumwandlung: vier große Figuren. Löst mit 'q'|'r'|'b'|'n' auf. */
export function choosePromotion(color, facing = 'w') {
  return new Promise((resolve) => {
    open(() => {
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
      return card(para('dialog-title', 'promo.choose'), row);
    }, facing, resolve);
  });
}

/**
 * Spielende. titleKey/textKey: i18n-Schlüssel (textKey optional).
 * Löst mit 'new' | 'home' | 'view' auf.
 */
export function showEnd(titleKey, textKey, facing = 'w') {
  return new Promise((resolve) => {
    open(() => {
      const parts = [para('dialog-title', titleKey)];
      if (textKey) parts.push(para('dialog-text', textKey));
      const row = document.createElement('div');
      row.className = 'dialog-buttons';
      row.append(
        button('btn.viewBoard', 'view', 'btn-secondary'),
        button('btn.home', 'home', 'btn-secondary'),
        button('btn.newGame', 'new', 'btn-primary'),
      );
      parts.push(row);
      return card(...parts);
    }, facing, resolve);
  });
}

/**
 * Allgemeines Fenster mit frei wählbaren Buttons.
 * buttons: [{ key: 'btn.retry', value: 'retry', cls: 'btn-primary' }, …]
 * Löst mit dem value des gedrückten Buttons auf.
 */
export function showDialog(titleKey, textKey, buttons, facing = 'w') {
  return new Promise((resolve) => {
    open(() => {
      const parts = [para('dialog-title', titleKey)];
      if (textKey) parts.push(para('dialog-text', textKey));
      const row = document.createElement('div');
      row.className = 'dialog-buttons';
      row.append(...buttons.map((b) => button(b.key, b.value, b.cls || 'btn-secondary')));
      parts.push(row);
      return card(...parts);
    }, facing, resolve);
  });
}
