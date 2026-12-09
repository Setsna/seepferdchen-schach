// Tests für die Engine (js/engine/search.js). Aufruf in repo/: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { findBestMove, evaluate } from '../js/engine/search.js';

// Fester Zufall, damit Tests wiederholbar sind
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

test('chess.js-Interna, die die Engine braucht, sind vorhanden (Version 1.4.0)', () => {
  const c = new Chess();
  for (const name of ['_moves', '_makeMove', '_undoMove', '_isKingAttacked', '_getPositionCount']) {
    assert.equal(typeof c[name], 'function', name);
  }
  assert.ok(Array.isArray(c._board) && c._board.length === 128);
  assert.equal(typeof c._hash, 'bigint');
});

test('Startstellung ist ausgeglichen', () => {
  assert.equal(evaluate(new Chess()), 0);
});

test('Suche verändert die Stellung nicht', () => {
  const c = new Chess('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 2 3');
  const fen = c.fen();
  for (const level of ['easy', 'medium', 'hard']) findBestMove(c, level, { rng: seeded(1) });
  assert.equal(c.fen(), fen);
});

test('Abbruch durch Zeitlimit lässt die Stellung heil', () => {
  const c = new Chess('r1bq1rk1/pp2bppp/2n1pn2/3p4/2PP4/2N1PN2/PP2BPPP/R2QKB1R w KQ - 0 8');
  const fen = c.fen();
  const r = findBestMove(c, 'hard', { timeMs: 30 });
  assert.ok(r && r.from && r.to);
  assert.equal(c.fen(), fen);
});

for (const level of ['medium', 'hard']) {
  test(`${level}: findet Matt in 1 (Grundreihe)`, () => {
    const c = new Chess('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
    const r = findBestMove(c, level, { rng: seeded(2) });
    assert.deepEqual([r.from, r.to], ['a1', 'a8']);
  });

  test(`${level}: schlägt eine ungedeckte Dame`, () => {
    // Schwarze Dame d4 hängt, Weißer Springer f3 kann sie schlagen
    const c = new Chess('rnb1kbnr/pppp1ppp/8/4p3/3q4/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 3');
    const r = findBestMove(c, level, { rng: seeded(3) });
    assert.deepEqual([r.from, r.to], ['f3', 'd4']);
  });
}

test('hard: findet Matt in 2 (Dame opfert nicht, Treppenmatt mit zwei Türmen)', () => {
  const c = new Chess('7k/8/8/8/8/8/R7/1R4K1 w - - 0 1');
  const r = findBestMove(c, 'hard', { rng: seeded(4) });
  const after = new Chess(c.fen());
  after.move({ from: r.from, to: r.to });
  // Nach dem Zug muss Schwarz in jeder Antwort in 1 matt gesetzt werden können
  for (const reply of after.moves({ verbose: true })) {
    after.move(reply);
    const mateNext = after.moves({ verbose: true }).some((m) => { after.move(m); const ok = after.isCheckmate(); after.undo(); return ok; });
    after.undo();
    assert.ok(mateNext, `nach ${r.from}${r.to} ${reply.san} gibt es kein Matt in 1`);
  }
});

test('hard: lässt die eigene Dame nicht einfach hängen', () => {
  // Weiße Dame auf d5 wird vom Bauern e6 angegriffen → muss weg
  const c = new Chess('rnbqkbnr/ppp2ppp/4p3/3Q4/8/8/PPPP1PPP/RNB1KBNR w KQkq - 0 4');
  const r = findBestMove(c, 'hard', { rng: seeded(5) });
  assert.equal(r.from, 'd5', `zieht ${r.from}${r.to}`);
});

test('easy macht nachweisbar Fehler: hängende Dame wird nicht immer geschlagen', () => {
  const fen = 'rnb1kbnr/pppp1ppp/8/4p3/3q4/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 3';
  const rng = seeded(42);
  let takes = 0;
  const N = 60;
  for (let i = 0; i < N; i++) {
    const r = findBestMove(new Chess(fen), 'easy', { rng });
    if (r.from === 'f3' && r.to === 'd4') takes++;
  }
  assert.ok(takes > N * 0.4 && takes < N * 0.9, `easy schlug ${takes} von ${N} Mal`);
});

test('Zeitmessung: hard bleibt unter ca. 2 s (Mittelspiel)', () => {
  const positions = [
    'r1bq1rk1/pp2bppp/2n1pn2/3p4/2PP4/2N1PN2/PP2BPPP/R2QKB1R w KQ - 0 8',
    'r2q1rk1/1b2bppp/p1n1pn2/1p6/3P4/P1NBPN2/1P3PPP/R1BQ1RK1 w - - 0 11',
    'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5',
  ];
  for (const fen of positions) {
    const r = findBestMove(new Chess(fen), 'hard');
    console.log(`  hard: Tiefe ${r.depth}, ${r.nodes} Knoten, ${r.ms} ms – ${fen.split(' ')[0]}`);
    assert.ok(r.ms < 2300, `${r.ms} ms`);
    assert.ok(r.depth >= 3, `nur Tiefe ${r.depth}`);
  }
});
