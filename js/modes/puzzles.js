// Modus „Rätsel“: Matt in 1 / 2 / 3.
// Jedes erzwungene Matt zählt (nicht nur die hinterlegte Lösung). Gegnerzüge = zäheste Verteidigung.
// Rückmeldung (Entscheidung 09.12.2026): Matt in 1 sofort; ab Matt in 2 wird bis zum Zuglimit weitergespielt.
// Gelöste Rätsel werden nur im Arbeitsspeicher markiert (Neuladen = alles wieder offen).
import { Game } from '../game.js?v=12';
import { Board, fitBoard } from '../board.js?v=12';
import { t, getLang, onLangChange } from '../i18n.js?v=12';
import { choosePromotion, showDialog } from '../ui.js?v=12';
import { bestDefense, findForcedMate } from '../engine/mate.js?v=12';

const REPLY_MS = 700;     // Gegnerzug nicht blitzartig
const SOLUTION_MS = 1000; // Tempo beim Vorspielen der Lösung
const FAILS_FOR_SOLUTION = 3;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class PuzzleMode {
  constructor(listScreen, screen, { show, goHome }) {
    this.list = listScreen;
    this.screen = screen;
    this.show = show;
    this.goHome = goHome;
    this.puzzles = null;
    this.level = 1;
    this.solved = new Set();
    this.game = new Game();
    this.busy = false;
    this.runId = 0; // macht laufende Gegner-/Lösungszüge ungültig (Nochmal, Übersicht …)

    this.list.addEventListener('click', (e) => {
      const lv = e.target.closest('[data-puzzle-level]');
      if (lv) {
        this.level = Number(lv.dataset.puzzleLevel);
        this.renderList();
        this.list.querySelector('.puzzle-scroll').scrollTop = 0;
        return;
      }
      const tile = e.target.closest('[data-puzzle-id]');
      if (tile) this.open(tile.dataset.puzzleId);
    });

    this.el = {
      task: screen.querySelector('[data-role="task"]'),
      counter: screen.querySelector('[data-role="counter"]'),
      hint: screen.querySelector('[data-role="hint"]'),
      solutionBtn: screen.querySelector('[data-action="solution"]'),
      hintBtn: screen.querySelector('[data-action="hint"]'),
    };
    this.board = new Board(screen.querySelector('[data-role="board"]'), {
      getPiece: (sq) => this.game.pieceAt(sq),
      canSelect: (sq) => {
        if (this.busy || !this.current || this.game.status().over) return false;
        if (this.game.turn() !== this.side) return false;
        const p = this.game.pieceAt(sq);
        return !!p && p.color === this.side && this.game.movesFrom(sq).length > 0;
      },
      getTargets: (sq) => this.game.movesFrom(sq).map((m) => ({ to: m.to, captured: !!m.captured })),
      onMove: (from, to) => this.childMove(from, to),
    });
    fitBoard(screen.querySelector('.game-board-area'), this.board.el);

    screen.querySelector('[data-action="hint"]').addEventListener('click', () => this.hint());
    screen.querySelector('[data-action="retry"]').addEventListener('click', () => this.retry());
    screen.querySelector('[data-action="solution"]').addEventListener('click', () => this.playSolution());
    screen.querySelector('[data-action="next"]').addEventListener('click', () => this.next());
    screen.querySelector('[data-action="overview"]').addEventListener('click', () => this.openList());

    onLangChange(() => { this.renderList(); if (this.current) this.refresh(); });
  }

  hasProgress() { return false; } // ein Rätsel darf man jederzeit verlassen
  leave() { this.runId++; this.busy = false; }

  async load() {
    if (this.puzzles) return;
    try {
      const res = await fetch('./data/puzzles.json?v=12');
      this.puzzles = await res.json();
    } catch (err) {
      console.error('[rätsel] Laden fehlgeschlagen', err);
      this.puzzles = [];
    }
  }

  // ---------- Übersicht ----------
  async openList() {
    this.leave();
    this.current = null;
    await this.load();
    this.renderList();
    this.show('puzzleList');
  }

  levelPuzzles(level = this.level) {
    return (this.puzzles || []).filter((p) => p.level === level);
  }

  renderList() {
    if (!this.puzzles) return;
    this.list.querySelectorAll('[data-puzzle-level]').forEach((b) => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.puzzleLevel) === this.level));
    });
    const grid = this.list.querySelector('[data-role="puzzle-grid"]');
    const items = this.levelPuzzles();
    if (!items.length) {
      const p = document.createElement('p');
      p.className = 'puzzle-empty';
      p.textContent = t('puzzle.empty');
      grid.replaceChildren(p);
      return;
    }
    grid.replaceChildren(...items.map((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'puzzle-tile';
      b.dataset.puzzleId = p.id;
      const solved = this.solved.has(p.id);
      b.classList.toggle('is-solved', solved);
      b.setAttribute('aria-label', t('puzzle.number', { n: i + 1 }) + (solved ? ' ✓' : ''));
      b.textContent = String(i + 1);
      return b;
    }));
  }

  // ---------- Ein Rätsel ----------
  open(id) {
    const p = this.puzzles.find((x) => x.id === id);
    if (!p) return;
    this.current = p;
    this.fails = 0;
    this.hintStage = 0;
    this.show('puzzle');
    this.reset();
  }

  reset() {
    this.runId++;
    this.busy = false;
    const p = this.current;
    this.game.reset(p.fen);
    this.side = this.game.turn();
    this.movesLeft = p.mateIn;
    this.solutionShown = false;
    this.board.clearSelection();
    this.board.setLocked(false);
    this.board.setOrientation(this.side);
    this.refresh();
  }

  retry() { if (this.current) this.reset(); }

  next() {
    const list = this.levelPuzzles(this.current?.level);
    const i = list.findIndex((x) => x.id === this.current?.id);
    if (i >= 0 && i + 1 < list.length) this.open(list[i + 1].id);
    else this.openList();
  }

  async childMove(from, to) {
    const run = this.runId;
    let promotion;
    if (this.game.needsPromotion(from, to)) {
      this.busy = true;
      promotion = await choosePromotion(this.side);
      this.busy = false;
    }
    const move = this.game.move(from, to, promotion);
    if (!move) { this.board.nudge(from); return; }
    this.movesLeft--;
    this.refresh();

    const st = this.game.status();
    if (st.result === 'mate') return this.success();
    if (st.over) return this.fail(st.result === 'stalemate' ? 'puzzle.stalemate' : 'puzzle.fail');
    if (this.movesLeft <= 0) return this.fail('puzzle.fail');

    // Gegner antwortet mit der zähesten Verteidigung
    this.busy = true;
    this.refresh();
    const defense = bestDefense(this.game.chess, this.movesLeft);
    await wait(REPLY_MS);
    if (run !== this.runId) return;
    this.board.selected = defense.move.from;
    this.board.render();
    await wait(350);
    if (run !== this.runId) return;
    this.board.clearSelection();
    this.game.move(defense.move.from, defense.move.to, defense.move.promotion);
    this.busy = false;
    this.refresh();
    const after = this.game.status();
    if (after.over) this.fail(after.result === 'stalemate' ? 'puzzle.stalemate' : 'puzzle.fail');
  }

  async success() {
    this.solved.add(this.current.id);
    this.board.setLocked(true);
    this.busy = true;
    const choice = await showDialog('puzzle.success', null, [
      { key: 'btn.retry', value: 'retry' },
      { key: 'btn.next', value: 'next', cls: 'btn-primary' },
    ]);
    this.busy = false;
    if (choice === 'next') this.next();
    else this.reset();
  }

  async fail(textKey) {
    this.fails++;
    this.board.setLocked(true);
    this.busy = true;
    const buttons = [{ key: 'btn.retry', value: 'retry', cls: 'btn-primary' }];
    if (this.fails >= FAILS_FOR_SOLUTION) buttons.unshift({ key: 'btn.showSolution', value: 'solution' });
    const choice = await showDialog(textKey, null, buttons);
    this.busy = false;
    if (choice === 'solution') this.playSolution();
    else this.reset();
  }

  /** Tipp 1: Figur hervorheben. Tipp 2: Text-Hinweis. Nie sofort die Lösung. */
  async hint() {
    if (this.busy || !this.current) return;
    if (this.hintStage === 0) this.hintStage = 1;
    else if (this.hintStage === 1) this.hintStage = 2;
    // Nach einem falschen Zug gibt es keinen sinnvollen Tipp mehr → freundlich auf Nochmal lenken
    if (this.movesLeft < this.current.mateIn && !findForcedMate(this.game.chess, this.movesLeft)) {
      this.busy = true;
      const choice = await showDialog('puzzle.wrongMove', null, [
        { key: 'confirm.no', value: 'no' },
        { key: 'btn.retry', value: 'retry', cls: 'btn-primary' },
      ]);
      this.busy = false;
      if (choice === 'retry') this.reset();
      return;
    }
    this.refresh();
  }

  /** Lösung Zug für Zug vorspielen (erst nach mehreren Fehlversuchen erreichbar) */
  async playSolution() {
    if (!this.current) return;
    this.reset();
    const run = this.runId;
    this.busy = true;
    this.board.setLocked(true);
    this.solutionShown = true;
    this.refresh();
    for (const u of this.current.solution) {
      await wait(SOLUTION_MS);
      if (run !== this.runId) return;
      const from = u.slice(0, 2), to = u.slice(2, 4);
      this.board.selected = from;
      this.board.render();
      await wait(400);
      if (run !== this.runId) return;
      this.board.clearSelection();
      this.game.move(from, to, u[4]);
      if (this.game.turn() !== this.side) this.movesLeft--;
      this.refresh();
    }
    this.busy = false;
    this.refresh();
  }

  // ---------- Anzeige ----------
  refresh() {
    const p = this.current;
    if (!p) return;
    const st = this.game.status();
    this.board.setLastMove(this.game.lastMove());
    this.board.setCheck(st.inCheck ? this.game.kingSquare(st.turn) : null);

    // Tipp 1: am Anfang die hinterlegte Figur, später die Figur des nächsten erzwingenden Zuges
    let hintSq = null;
    if (this.hintStage >= 1 && !this.busy && !st.over && this.game.turn() === this.side) {
      if (this.movesLeft === p.mateIn) hintSq = p.hintSquare;
      else hintSq = findForcedMate(this.game.chess, this.movesLeft)?.from || null;
    }
    this.board.setHint(hintSq);
    this.board.render();

    const opp = this.side === 'w' ? 'b' : 'w';
    this.el.task.textContent = t(p.mateIn === 1 ? 'puzzle.task.1' : 'puzzle.task.n', {
      color: t('side.' + this.side), opp: t('side.' + opp), n: p.mateIn,
    });
    this.el.counter.textContent = this.solutionShown
      ? t('puzzle.solutionShown')
      : st.result === 'mate'
        ? t('status.mate')
        : t(this.movesLeft === 1 ? 'puzzle.movesLeft.1' : 'puzzle.movesLeft.n', { n: this.movesLeft });
    this.el.counter.classList.toggle('is-last', !this.solutionShown && this.movesLeft === 1);
    this.el.hint.hidden = this.hintStage < 2;
    this.el.hint.textContent = this.hintStage >= 2 ? `${t('puzzle.hintLabel')} ${p.hint[getLang()]}` : '';
    this.el.hintBtn.disabled = this.hintStage >= 2 && this.movesLeft === p.mateIn;
    this.el.solutionBtn.hidden = this.fails < FAILS_FOR_SOLUTION;
  }
}
