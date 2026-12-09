// Brett zeichnen und Eingabe (Tippen-Tippen). Kennt keine Schachregeln,
// fragt sie über die übergebenen Funktionen ab.
import { squareLabel, t } from './i18n.js?v=16';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const PIECE_SRC = (p) => `./img/pieces/${p.color}${p.type.toUpperCase()}.svg`;

/**
 * Hält das Brett quadratisch und so groß wie möglich innerhalb von `area`.
 * Per JS statt Container-Queries, damit es auch auf älteren iPads läuft.
 */
const fitters = new Set();

/** Alle Bretter sofort neu einpassen (z. B. direkt nach dem Einblenden eines Bildschirms, damit nichts aufblitzt) */
export function refitBoards() { fitters.forEach((fn) => fn()); }

export function fitBoard(area, boardEl) {
  const apply = () => {
    const r = area.getBoundingClientRect();
    const size = Math.floor(Math.min(r.width, r.height) / 8) * 8; // ganze Feldgrößen, keine Haarlinien
    if (size > 0) boardEl.style.setProperty('--board-size', size + 'px');
  };
  new ResizeObserver(apply).observe(area);
  fitters.add(apply);
  apply();
}

export class Board {
  /**
   * @param {HTMLElement} el  Container (wird gefüllt)
   * @param {object} opts
   *   getPiece(square) → piece|null
   *   getTargets(square) → [{to, captured}]  legale Ziele (leer = nicht wählbar)
   *   canSelect(square) → bool  darf diese Figur gerade gewählt werden?
   *   onMove(from, to) → void
   */
  constructor(el, opts) {
    this.el = el;
    this.opts = opts;
    this.orientation = 'w'; // 'w' = Weiß unten
    this.selected = null;
    this.targets = [];
    this.lastMove = null;
    this.checkSquare = null;
    this.locked = false;
    this.squares = new Map();
    this.build();
  }

  build() {
    this.el.innerHTML = '';
    this.el.classList.add('board');
    this.el.setAttribute('role', 'group');
    for (let i = 0; i < 64; i++) {
      const sq = document.createElement('button');
      sq.type = 'button';
      sq.className = 'sq';
      sq.addEventListener('click', () => this.handleTap(sq.dataset.square));
      const img = document.createElement('img');
      img.className = 'piece';
      img.alt = '';
      img.draggable = false;
      sq.appendChild(img);
      const coordFile = document.createElement('span');
      coordFile.className = 'coord coord-file';
      coordFile.setAttribute('aria-hidden', 'true');
      const coordRank = document.createElement('span');
      coordRank.className = 'coord coord-rank';
      coordRank.setAttribute('aria-hidden', 'true');
      // Zusätzliche, gedrehte Koordinaten für die Gegenseite (nur im Tischmodus sichtbar)
      const coordFileTop = document.createElement('span');
      coordFileTop.className = 'coord coord-file-top';
      coordFileTop.setAttribute('aria-hidden', 'true');
      const coordRankRight = document.createElement('span');
      coordRankRight.className = 'coord coord-rank-right';
      coordRankRight.setAttribute('aria-hidden', 'true');
      sq.append(coordFile, coordRank, coordFileTop, coordRankRight);
      this.el.appendChild(sq);
    }
    this.layout();
  }

  /** Felder den Positionen zuordnen (abhängig von der Brettrichtung) */
  layout() {
    this.squares.clear();
    const cells = [...this.el.children];
    cells.forEach((cell, i) => {
      const row = Math.floor(i / 8);
      const col = i % 8;
      const fileIdx = this.orientation === 'w' ? col : 7 - col;
      const rank = this.orientation === 'w' ? 8 - row : row + 1;
      const square = FILES[fileIdx] + rank;
      cell.dataset.square = square;
      cell.classList.toggle('light', (fileIdx + rank) % 2 === 0);
      cell.classList.toggle('dark', (fileIdx + rank) % 2 === 1);
      // Koordinaten nur am unteren und linken Rand
      cell.querySelector('.coord-file').textContent = row === 7 ? FILES[fileIdx] : '';
      cell.querySelector('.coord-rank').textContent = col === 0 ? String(rank) : '';
      cell.querySelector('.coord-file-top').textContent = row === 0 ? FILES[fileIdx] : '';
      cell.querySelector('.coord-rank-right').textContent = col === 7 ? String(rank) : '';
      this.squares.set(square, cell);
    });
  }

  setOrientation(color) {
    this.orientation = color;
    this.layout();
    this.render();
  }

  flip() { this.setOrientation(this.orientation === 'w' ? 'b' : 'w'); }

  /** Tischmodus: schwarze Figuren um 180° gedreht, keine Koordinaten (stünden für eine Seite kopf) */
  setTable(on) { this.el.classList.toggle('table', on); }

  setLastMove(move) { this.lastMove = move ? { from: move.from, to: move.to } : null; }
  setCheck(square) { this.checkSquare = square; }
  /** Tipp: Feld sanft hervorheben (null = aus) */
  setHint(square) { this.hintSquare = square; }
  setLocked(v) { this.locked = v; if (v) this.clearSelection(); }

  clearSelection() {
    this.selected = null;
    this.targets = [];
  }

  handleTap(square) {
    if (this.locked) return;
    const { getPiece, canSelect, getTargets, onMove } = this.opts;

    if (this.selected) {
      if (square === this.selected) { // gleiche Figur nochmal → abwählen
        this.clearSelection();
        this.render();
        return;
      }
      if (this.targets.some((m) => m.to === square)) {
        const from = this.selected;
        this.clearSelection();
        this.render();
        onMove(from, square);
        return;
      }
      if (canSelect(square)) { // andere eigene Figur → umwählen
        this.select(square);
        return;
      }
      // Kein legales Ziel: sanftes Feedback, Auswahl bleibt nicht hängen
      this.nudge(this.selected);
      this.clearSelection();
      this.render();
      return;
    }

    if (canSelect(square)) {
      this.select(square);
    } else if (getPiece(square)) {
      this.nudge(square);
    }
  }

  select(square) {
    this.selected = square;
    this.targets = this.opts.getTargets(square);
    this.render();
  }

  /** Kurzes Wackeln als „geht nicht“ – ohne Ton, bei reduzierter Bewegung nur Aufblinken */
  nudge(square) {
    const cell = this.squares.get(square);
    if (!cell) return;
    cell.classList.remove('nudge');
    void cell.offsetWidth; // Animation neu starten
    cell.classList.add('nudge');
    setTimeout(() => cell.classList.remove('nudge'), 400);
  }

  render() {
    const { getPiece } = this.opts;
    for (const [square, cell] of this.squares) {
      const piece = getPiece(square);
      const img = cell.querySelector('.piece');
      if (piece) {
        const src = PIECE_SRC(piece);
        if (img.getAttribute('src') !== src) img.setAttribute('src', src);
        img.hidden = false;
        cell.dataset.color = piece.color;
      } else {
        img.removeAttribute('src');
        img.hidden = true;
        delete cell.dataset.color;
      }
      const target = this.targets.find((m) => m.to === square);
      cell.classList.toggle('selected', square === this.selected);
      cell.classList.toggle('target', !!target && !target.captured);
      cell.classList.toggle('target-capture', !!target && !!target.captured);
      cell.classList.toggle('last', !!this.lastMove && (square === this.lastMove.from || square === this.lastMove.to));
      cell.classList.toggle('check', square === this.checkSquare);
      cell.classList.toggle('hint', square === this.hintSquare);
      cell.setAttribute('aria-label', squareLabel(square, piece));
      cell.setAttribute('aria-pressed', square === this.selected ? 'true' : 'false');
    }
    this.el.setAttribute('aria-label', t('board.label'));
  }
}
