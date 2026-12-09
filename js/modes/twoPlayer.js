// Modus „Zu zweit“ im Tischmodus: Das iPad liegt flach zwischen zwei Kindern.
// Weiß sitzt unten, Schwarz oben. Schwarze Figuren und die obere Spielerleiste
// sind um 180° gedreht, damit beide alles richtig herum sehen.
import { Game } from '../game.js?v=16';
import { Board, fitBoard } from '../board.js?v=16';
import { t, onLangChange, toggleLang } from '../i18n.js?v=16';
import { confirmDialog, choosePromotion, showEnd } from '../ui.js?v=16';

const END_KEYS = {
  stalemate: 'end.stalemate',
  repetition: 'end.repetition',
  fifty: 'end.fiftyMoves',
  material: 'end.material',
};
const SIDES = ['w', 'b'];
const other = (c) => (c === 'w' ? 'b' : 'w');

export class TwoPlayerMode {
  constructor(screen, { goHome }) {
    this.screen = screen;
    this.goHome = goHome;
    this.game = new Game();
    this.busy = false; // während eines Dialogs keine Eingaben

    this.panels = {};
    for (const side of SIDES) {
      const panel = screen.querySelector(`.player-panel[data-side="${side}"]`);
      this.panels[side] = {
        el: panel,
        status: panel.querySelector('[data-role="status"]'),
        captured: panel.querySelector('[data-role="captured"]'),
        undo: panel.querySelector('[data-action="undo"]'),
      };
    }

    this.board = new Board(screen.querySelector('[data-role="board"]'), {
      getPiece: (sq) => this.game.pieceAt(sq),
      canSelect: (sq) => {
        if (this.busy || this.game.status().over) return false;
        const p = this.game.pieceAt(sq);
        return !!p && p.color === this.game.turn() && this.game.movesFrom(sq).length > 0;
      },
      getTargets: (sq) => this.game.movesFrom(sq).map((m) => ({ to: m.to, captured: !!m.captured })),
      onMove: (from, to) => this.tryMove(from, to),
    });
    this.board.setTable(true);
    fitBoard(screen.querySelector('.game-board-area'), this.board.el);

    // Ein Klick-Handler für alle Buttons beider Spielerleisten
    screen.addEventListener('click', (e) => {
      const btn = e.target.closest('.player-panel [data-action]');
      if (!btn || btn.disabled) return;
      const side = btn.closest('.player-panel').dataset.side;
      const action = btn.dataset.action;
      if (action === 'new') this.askNewGame(side);
      else if (action === 'undo') this.undo();
      else if (action === 'home') this.goHome(false, side);
      else if (action === 'lang') toggleLang();
    });

    onLangChange(() => this.refresh());
    this.refresh();
  }

  /** Läuft eine Partie, die beim Verlassen verloren ginge? */
  hasProgress() {
    return this.game.moveCount() > 0 && !this.game.status().over;
  }

  newGame() {
    this.game.reset();
    this.board.clearSelection();
    this.board.setLocked(false);
    this.refresh();
  }

  async askNewGame(side) {
    if (this.busy) return;
    if (this.hasProgress()) {
      this.busy = true;
      const ok = await confirmDialog('confirm.newGame', side);
      this.busy = false;
      if (!ok) return;
    }
    this.newGame();
  }

  undo() {
    if (this.busy) return;
    if (this.game.undo()) {
      this.board.clearSelection();
      this.board.setLocked(false);
      this.refresh();
    }
  }

  async tryMove(from, to) {
    let promotion;
    const mover = this.game.turn();
    if (this.game.needsPromotion(from, to)) {
      this.busy = true;
      promotion = await choosePromotion(mover, mover);
      this.busy = false;
    }
    const move = this.game.move(from, to, promotion);
    if (!move) {
      this.board.nudge(from);
      return;
    }
    this.refresh();
    const st = this.game.status();
    if (st.over) await this.announceEnd(st);
  }

  async announceEnd(st) {
    this.board.setLocked(true);
    this.busy = true;
    const choice = st.result === 'mate'
      ? await showEnd(st.winner === 'w' ? 'end.mateWhite' : 'end.mateBlack', null, 'both')
      : await showEnd('end.draw.title', END_KEYS[st.result], 'both');
    this.busy = false;
    if (choice === 'new') this.newGame();
    else if (choice === 'home') this.goHome(true);
    // 'view': Brett bleibt stehen, gesperrt; „Zurück“ und „Neues Spiel“ gehen weiter
  }

  refresh() {
    const st = this.game.status();
    this.board.setLastMove(this.game.lastMove());
    this.board.setCheck(st.inCheck ? this.game.kingSquare(st.turn) : null);
    this.board.render();
    const cap = this.game.captured();
    for (const side of SIDES) {
      this.renderStatus(side, st);
      // Jede Seite sieht bei sich die Figuren, die sie geschlagen hat
      this.renderCaptured(this.panels[side].captured, other(side), cap[other(side)]);
      this.panels[side].undo.disabled = this.game.moveCount() === 0;
    }
  }

  renderStatus(side, st) {
    const el = this.panels[side].status;
    const panel = this.panels[side].el;
    const myTurn = !st.over && st.turn === side;
    panel.classList.toggle('is-turn', myTurn);
    el.classList.toggle('is-check', myTurn && st.inCheck);
    if (st.over) {
      if (st.result === 'mate') {
        el.textContent = st.winner === side
          ? t('end.youWin')
          : t(st.winner === 'w' ? 'end.mateWhite' : 'end.mateBlack');
      } else {
        el.textContent = t('end.draw.title');
      }
      return;
    }
    if (myTurn) {
      el.textContent = st.inCheck ? `${t('status.check')} ${t('turn.you')}` : t('turn.you');
    } else {
      el.textContent = t(st.turn === 'w' ? 'turn.white' : 'turn.black');
    }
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
