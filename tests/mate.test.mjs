// Tests für die Matt-Suche (js/engine/mate.js). Aufruf in repo/: node --test tests/mate.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';
import { mateDistance, findForcedMate, bestDefense, stillForced, allForcingMoves } from '../js/engine/mate.js';

const uci = (m) => m.from + m.to + (m.promotion || '');
const play = (c, u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

test('Matt in 1: alle richtigen Züge werden erkannt (nicht nur die hinterlegte Lösung)', () => {
  const c = new Chess('7k/4Q3/6K1/8/8/8/8/8 w - - 0 1');
  const all = allForcingMoves(c, 1).map(uci).sort();
  assert.deepEqual(all, ['e7d8', 'e7e8', 'e7f8', 'e7g7', 'e7h7']);
  for (const m of all) { // jedes davon ist wirklich Matt
    const x = new Chess(c.fen()); play(x, m); assert.ok(x.isCheckmate(), m);
  }
});

test('Matt in 2 (Treppenmatt): genau 2, kein Matt in 1', () => {
  const c = new Chess('7k/8/8/8/8/8/R7/1R4K1 w - - 0 1');
  assert.equal(mateDistance(c, 3), 2);
  assert.equal(findForcedMate(c, 1), null);
  assert.ok(findForcedMate(c, 2));
});

test('Alternative Lösung im Matt in 2 wird akzeptiert (Ra7 statt Rb7)', () => {
  const c = new Chess('7k/8/8/8/8/8/R7/1R4K1 w - - 0 1');
  const starts = allForcingMoves(c, 2).map(uci).sort();
  assert.deepEqual(starts, ['a2a7', 'b1b7']);
  play(c, 'a2a7');
  assert.equal(stillForced(c, 1), true);
  const d = bestDefense(c, 1);
  assert.equal(d.escapes, false);
  play(c, uci(d.move));
  const mate = findForcedMate(c, 1);
  assert.ok(mate);
  play(c, uci(mate));
  assert.ok(c.isCheckmate());
});

test('Falscher erster Zug: Matt nicht mehr erzwingbar, Verteidigung entkommt', () => {
  const c = new Chess('7k/8/8/8/8/8/R7/1R4K1 w - - 0 1');
  play(c, 'a2a3'); // harmlos
  assert.equal(stillForced(c, 1), false);
  const d = bestDefense(c, 1);
  assert.equal(d.escapes, true);
});

test('Patt zählt nicht als Matt', () => {
  // Weiß zieht Qf7 → Patt, kein Matt
  const c = new Chess('7k/8/5QK1/8/8/8/8/8 w - - 0 1');
  play(c, 'f6f7');
  assert.ok(c.isStalemate());
  assert.equal(stillForced(c, 1), false);
});

test('Matt-Suche verändert die Stellung nicht', () => {
  const c = new Chess('1r4k1/r7/8/8/8/8/8/7K b - - 0 1');
  const fen = c.fen();
  mateDistance(c, 3); allForcingMoves(c, 2); bestDefense(new Chess('7k/8/8/8/8/8/R7/1R4K1 b - - 0 1'), 2);
  assert.equal(c.fen(), fen);
});

test('Alle Rätsel in data/puzzles.json: Matt in genau mateIn', () => {
  const puzzles = JSON.parse(readFileSync(new URL('../data/puzzles.json', import.meta.url), 'utf8'));
  assert.ok(puzzles.length >= 7);
  for (const p of puzzles) {
    assert.equal(mateDistance(new Chess(p.fen), p.mateIn), p.mateIn, p.id);
  }
});
