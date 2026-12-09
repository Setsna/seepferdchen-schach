// Modus „Gegen den Computer“: Auswahl (Stufe, Farbe) und Spiel.
// Der Computer rechnet im Web Worker (js/engine/worker.js), damit nichts einfriert.
import { Game } from '../game.js?v=16';
import { Board, fitBoard } from '../board.js?v=16';
import { t, onLangChange } from '../i18n.js?v=16';
import { confirmDialog, choosePromotion, showEnd } from '../ui.js?v=16';

const END_KEYS = {
  stalemate: 'end.stalemate',
  repetition: 'end.repetition',
  fifty: 'end.fiftyMoves',
  material: 'end.material',
};
const MIN_THINK_MS = 600;  // Computerzug nie blitzartig
const SHOW_FROM_MS = 350;  // Startfeld kurz zeigen, dann ziehen

export class VsComputerMode {
  constructor(setupScreen, gameScreen, { goHome, show }) {
    this.setup = setupScreen;
    this.screen = gameScreen;
    this.goHome = goHome;
    this.show = show;
    this.level = 'easy';
    this.colorChoice = 'w';
    this.player = 'w';
    this.game = new Game();
    this.busy = false;
    this.thinking = false;
    this.thinkId = 0;
    this.worker = null;

    // --- Auswahl ---
    this.setup.addEventListener('click', (e) => {
      const lv = e.target.closest('[data-level]');
      const col = e.target.closest('[data-color]');
      if (lv) { this.level = lv.dataset.level; this.renderSetup(); }
      if (col) { this.colorChoice = col.dataset.color; this.renderSetup(); }
      if (e.target.closest('[data-action="play"]')) this.start();
    });

    // --- Spiel ---
    this.statusEl = gameScreen.querySelector('[data-role="status"]');
    this.infoEl = gameScreen.querySelector('[data-role="info"]');
    this.board = new Board(gameScreen.querySelector('[data-role="board"]'), {
      getPiece: (sq) => this.game.pieceAt(sq),
      canSelect: (sq) => {
        if (this.busy || this.thinking || this.game.status().over) return false;
        if (this.game.turn() !== this.player) return false;
        const p = this.game.pieceAt(sq);
        return !!p && p.color === this.player && this.game.movesFrom(sq).length > 0;
      },
      getTargets: (sq) => this.game.movesFrom(sq).map((m) => ({ to: m.to, captured: !!m.captured })),
      onMove: (from, to) => this.playerMove(from, to),
    });
    fitBoard(gameScreen.querySelector('.game-board-area'), this.board.el);

    gameScreen.querySelector('[data-action="undo"]').addEventListener('click', () => this.undo());
    gameScreen.querySelector('[data-action="flip"]').addEventListener('click', () => this.board.flip());
    gameScreen.querySelector('[data-action="new"]').addEventListener('click', () => this.askNewGame());

    onLangChange(() => this.refresh());
    this.renderSetup();
  }

  // ---------- Auswahl ----------
  openSetup() {
    this.stopThinking();
    this.renderSetup();
    this.show('computerSetup');
  }

  renderSetup() {
    this.setup.querySelectorAll('[data-level]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.level === this.level)));
    this.setup.querySelectorAll('[data-color]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === this.colorChoice)));
  }

  start() {
    this.player = this.colorChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : this.colorChoice;
    this.game.reset();
    this.board.clearSelection();
    this.board.setLocked(false);
    this.board.setOrientation(this.player);
    this.show('computer');
    this.refresh();
    if (this.game.turn() !== this.player) this.think();
  }

  // ---------- Spielablauf ----------
  hasProgress() {
    return this.game.moveCount() > 0 && !this.game.status().over;
  }

  /** Beim Verlassen des Modus: laufende Rechnung verwerfen */
  leave() { this.stopThinking(); }

  async askNewGame() {
    if (this.busy) return;
    if (this.hasProgress()) {
      this.busy = true;
      const ok = await confirmDialog('confirm.newGame');
      this.busy = false;
      if (!ok) return;
    }
    this.openSetup();
  }

  async playerMove(from, to) {
    let promotion;
    if (this.game.needsPromotion(from, to)) {
      this.busy = true;
      promotion = await choosePromotion(this.player);
      this.busy = false;
    }
    const move = this.game.move(from, to, promotion);
    if (!move) { this.board.nudge(from); return; }
    this.refresh();
    if (this.game.status().over) { await this.announceEnd(); return; }
    this.think();
  }

  /** Anzahl eigener Züge in der Partie */
  playerMoveCount() {
    return this.game.chess.history({ verbose: true }).filter((m) => m.color === this.player).length;
  }

  undo() {
    if (this.busy || this.playerMoveCount() === 0) return;
    this.stopThinking();
    // Computer am Zug → nur den eigenen Zug zurück; sonst Computerzug + eigenen Zug
    if (this.game.turn() !== this.player) this.game.undo();
    else { this.game.undo(); this.game.undo(); }
    this.board.clearSelection();
    this.board.setLocked(false);
    this.refresh();
    if (this.game.turn() !== this.player && !this.game.status().over) this.think();
  }

  // ---------- Computer ----------
  getWorker() {
    if (this.worker) return this.worker;
    try {
      this.worker = new Worker(new URL('../engine/worker.js?v=16', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e) => this.onEngineResult(e.data);
      this.worker.onerror = (e) => { console.error('[engine]', e.message); this.worker = null; this.fallbackThink(); };
    } catch (err) {
      console.error('[engine] Worker nicht verfügbar', err);
      this.worker = null;
    }
    return this.worker;
  }

  think() {
    const id = ++this.thinkId;
    this.thinking = true;
    this.thinkStarted = Date.now();
    this.refresh();
    const msg = { id, fen: this.game.startFen, moves: this.game.movesSinceStart(), level: this.level };
    const w = this.getWorker();
    if (w) w.postMessage(msg);
    else this.fallbackThink(msg);
  }

  /** Notlösung ohne Worker: im Hauptthread rechnen (kurz einfrierend, aber spielbar) */
  async fallbackThink(msg) {
    msg = msg || { id: this.thinkId, fen: this.game.startFen, moves: this.game.movesSinceStart(), level: this.level };
    // (bewusst in einer Zeile: dynamische Importe sollen nicht in der Vorlade-Liste landen)
    const [{ Chess }, { findBestMove }] = await Promise.all([import('../../vendor/chess.js?v=16'), import('../engine/search.js?v=16')]);
    setTimeout(() => {
      const c = new Chess(msg.fen);
      msg.moves.forEach((m) => c.move(m));
      const r = findBestMove(c, msg.level);
      this.onEngineResult({ id: msg.id, move: r && { from: r.from, to: r.to, promotion: r.promotion } });
    }, 30);
  }

  stopThinking() {
    this.thinkId++;  // spätere Antworten werden ignoriert
    this.thinking = false;
  }

  async onEngineResult({ id, move, info }) {
    if (id !== this.thinkId || !this.thinking) return; // veraltet (Zurück, Neues Spiel, Start)
    if (info) console.debug('[engine]', this.level, info);
    const wait = MIN_THINK_MS - (Date.now() - this.thinkStarted);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    if (id !== this.thinkId) return;
    if (!move) { this.thinking = false; this.refresh(); return; }
    // Startfeld kurz zeigen, dann ziehen
    this.board.selected = move.from;
    this.board.targets = [{ to: move.to, captured: !!this.game.pieceAt(move.to) }];
    this.board.render();
    await new Promise((r) => setTimeout(r, SHOW_FROM_MS));
    if (id !== this.thinkId) { this.board.clearSelection(); this.board.render(); return; }
    this.board.clearSelection();
    this.game.move(move.from, move.to, move.promotion);
    this.thinking = false;
    this.refresh();
    if (this.game.status().over) await this.announceEnd();
  }

  async announceEnd() {
    const st = this.game.status();
    this.board.setLocked(true);
    this.busy = true;
    let choice;
    if (st.result === 'mate') choice = await showEnd(st.winner === this.player ? 'end.youWin' : 'end.youLose');
    else choice = await showEnd('end.draw.title', END_KEYS[st.result]);
    this.busy = false;
    if (choice === 'new') this.openSetup();
    else if (choice === 'home') this.goHome(true);
  }

  // ---------- Anzeige ----------
  refresh() {
    const st = this.game.status();
    this.board.setLastMove(this.game.lastMove());
    this.board.setCheck(st.inCheck ? this.game.kingSquare(st.turn) : null);
    this.board.render();

    const el = this.statusEl;
    const myTurn = !st.over && !this.thinking && st.turn === this.player;
    el.classList.toggle('is-you', myTurn);
    el.classList.toggle('is-check', myTurn && st.inCheck);
    if (st.over) {
      if (st.result === 'mate') el.textContent = t(st.winner === this.player ? 'end.youWin' : 'end.youLose');
      else el.textContent = t('end.draw.title');
    } else if (this.thinking || st.turn !== this.player) {
      el.textContent = t('ai.thinking');
    } else {
      el.textContent = st.inCheck ? `${t('status.check')} ${t('turn.you')}` : t('turn.you');
    }

    this.infoEl.textContent = t('game.youPlay', { level: t('level.' + this.level), color: t('side.' + this.player) });

    // Oben: was der Computer geschlagen hat (deine Figuren), unten: was du geschlagen hast
    const cap = this.game.captured();
    const comp = this.player === 'w' ? 'b' : 'w';
    this.renderCaptured(this.screen.querySelector('[data-role="captured-top"]'), this.player, cap[this.player]);
    this.renderCaptured(this.screen.querySelector('[data-role="captured-bottom"]'), comp, cap[comp]);
    this.screen.querySelector('[data-action="undo"]').disabled = this.playerMoveCount() === 0;
  }

  renderCaptured(box, color, types) {
    box.replaceChildren(...types.map((type) => {
      const img = document.createElement('img');
      img.src = `./img/pieces/${color}${type.toUpperCase()}.svg`;
      img.alt = t('piece.' + type);
      img.draggable = false;
      return img;
    }));
  }
}
