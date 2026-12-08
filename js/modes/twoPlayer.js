// Modus „Zu zweit“: zwei Kinder an einem iPad.
// Etappe 1: normales Brett. Tischmodus (gedrehte Figuren, doppelte Statuszeile) folgt in Etappe 2.
import { Game } from '../game.js';
import { Board, fitBoard } from '../board.js';
import { t, onLangChange } from '../i18n.js';
import { confirmDialog, choosePromotion, showEnd } from '../ui.js';

const END_KEYS = {
  stalemate: 'end.stalemate',
  repetition: 'end.repetition',
  fifty: 'end.fiftyMoves',
  material: 'end.material',
};

export class TwoPlayerMode {
  constructor(screen, { goHome }) {
    this.screen = screen;
    this.goHome = goHome;
    this.game = new Game();
    this.busy = false; // während eines Dialogs keine Eingaben

    this.statusEl = screen.querySelector('[data-role="status"]');
    this.capturedEls = {
      w: screen.querySelector('[data-role="captured-w"]'),
      b: screen.querySelector('[data-role="captured-b"]'),
    };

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

    fitBoard(screen.querySelector('.game-board-area'), this.board.el);

    screen.querySelector('[data-action="new"]').addEventListener('click', () => this.askNewGame());
    screen.querySelector('[data-action="undo"]').addEventListener('click', () => this.undo());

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

  async askNewGame() {
    if (this.busy) return;
    if (this.hasProgress()) {
      this.busy = true;
      const ok = await confirmDialog('confirm.newGame');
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
    if (this.game.needsPromotion(from, to)) {
      this.busy = true;
      promotion = await choosePromotion(this.game.turn());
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
    let choice;
    this.busy = true;
    if (st.result === 'mate') {
      choice = await showEnd(st.winner === 'w' ? 'end.mateWhite' : 'end.mateBlack');
    } else {
      choice = await showEnd('end.draw.title', END_KEYS[st.result]);
    }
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
    this.renderStatus(st);
    this.renderCaptured();
    this.screen.querySelector('[data-action="undo"]').disabled = this.game.moveCount() === 0;
  }

  renderStatus(st) {
    const el = this.statusEl;
    el.classList.toggle('is-check', st.inCheck && !st.over);
    el.dataset.turn = st.turn;
    if (st.over) {
      if (st.result === 'mate') el.textContent = t(st.winner === 'w' ? 'end.mateWhite' : 'end.mateBlack');
      else el.textContent = t('end.draw.title');
      return;
    }
    const turnText = t(st.turn === 'w' ? 'turn.white' : 'turn.black');
    el.textContent = st.inCheck ? `${t('status.check')} ${turnText}` : turnText;
  }

  renderCaptured() {
    const cap = this.game.captured();
    for (const color of ['w', 'b']) {
      const box = this.capturedEls[color];
      if (!box) continue;
      box.replaceChildren(...cap[color].map((type) => {
        const img = document.createElement('img');
        img.src = `./img/pieces/${color}${type.toUpperCase()}.svg`;
        img.alt = t('piece.' + type);
        img.draggable = false;
        return img;
      }));
    }
  }
}
