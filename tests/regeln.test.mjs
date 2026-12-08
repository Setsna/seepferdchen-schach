// Regeltests für js/game.js (TESTPLAN.md, Abschnitt „Regeln“) + Vollständigkeit der Texte.
// Aufruf:  node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { _TEXTS } from '../js/i18n.js';

const play = (g, ...moves) => {
  for (const m of moves) {
    const r = g.move(m.slice(0, 2), m.slice(2, 4), m[4]);
    assert.ok(r, `Zug ${m} sollte legal sein (FEN ${g.fen()})`);
  }
};

test('Rochade kurz und lang (Weiß und Schwarz)', () => {
  const g = new Game('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  play(g, 'e1g1');
  assert.equal(g.pieceAt('g1').type, 'k');
  assert.equal(g.pieceAt('f1').type, 'r');
  play(g, 'e8c8');
  assert.equal(g.pieceAt('c8').type, 'k');
  assert.equal(g.pieceAt('d8').type, 'r');
});

test('Rochade nicht durch ein angegriffenes Feld', () => {
  // Schwarzer Turm f8 greift f1 an → kurze Rochade verboten, lange erlaubt
  const g = new Game('4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  assert.equal(g.isLegal('e1', 'g1'), false);
  assert.equal(g.isLegal('e1', 'c1'), true);
});

test('Rochade nicht aus dem Schach', () => {
  const g = new Game('4r1k1/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  assert.equal(g.status().inCheck, true);
  assert.equal(g.isLegal('e1', 'g1'), false);
  assert.equal(g.isLegal('e1', 'c1'), false);
});

test('en passant', () => {
  const g = new Game();
  play(g, 'e2e4', 'a7a6', 'e4e5', 'd7d5');
  assert.equal(g.isLegal('e5', 'd6'), true);
  play(g, 'e5d6');
  assert.equal(g.pieceAt('d5'), null, 'geschlagener Bauer muss weg sein');
  assert.equal(g.pieceAt('d6').type, 'p');
  assert.deepEqual(g.captured().b, ['p']);
});

test('en passant nur direkt im nächsten Zug', () => {
  const g = new Game();
  play(g, 'e2e4', 'a7a6', 'e4e5', 'd7d5', 'h2h3', 'h7h6');
  assert.equal(g.isLegal('e5', 'd6'), false);
});

for (const piece of ['q', 'r', 'b', 'n']) {
  test(`Bauernumwandlung in ${piece}`, () => {
    const g = new Game('8/P6k/8/8/8/8/8/K7 w - - 0 1');
    assert.equal(g.needsPromotion('a7', 'a8'), true);
    assert.equal(g.move('a7', 'a8'), null, 'ohne Figurwahl kein Zug');
    play(g, 'a7a8' + piece);
    assert.deepEqual(g.pieceAt('a8'), { type: piece, color: 'w' });
  });
}

test('Schachmatt (Grundreihe) + Gewinner', () => {
  const g = new Game('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
  play(g, 'a1a8');
  const st = g.status();
  assert.equal(st.over, true);
  assert.equal(st.result, 'mate');
  assert.equal(st.winner, 'w');
  assert.equal(g.kingSquare('b'), 'g8');
});

test('Schäfermatt: Schwarz ist matt', () => {
  const g = new Game();
  play(g, 'e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7');
  assert.equal(g.status().result, 'mate');
  assert.equal(g.status().winner, 'w');
});

test('Patt', () => {
  const g = new Game('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  const st = g.status();
  assert.equal(st.over, true);
  assert.equal(st.result, 'stalemate');
  assert.equal(st.inCheck, false);
});

test('Dreifache Wiederholung', () => {
  const g = new Game();
  play(g, 'g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8');
  assert.equal(g.status().result, 'repetition');
});

test('50-Züge-Regel', () => {
  const g = new Game('7k/8/8/8/8/8/R7/K7 w - - 99 80');
  assert.equal(g.status().over, false);
  play(g, 'a2b2');
  assert.equal(g.status().result, 'fifty');
});

test('Zu wenig Material (König gegen König + Läufer)', () => {
  const g = new Game('7k/8/8/8/8/8/8/KB6 w - - 0 1');
  assert.equal(g.status().result, 'material');
});

test('Gefesselte Figur kann nicht ziehen', () => {
  // Springer e2 ist durch Turm e8 an den König e1 gefesselt
  const g = new Game('4r2k/8/8/8/8/8/4N3/4K3 w - - 0 1');
  assert.equal(g.movesFrom('e2').length, 0);
});

test('Illegaler Zug wird nicht ausgeführt', () => {
  const g = new Game();
  const fen = g.fen();
  assert.equal(g.move('e2', 'e5'), null);
  assert.equal(g.move('e7', 'e5'), null, 'Schwarz ist nicht am Zug');
  assert.equal(g.fen(), fen);
});

test('Zurücknehmen + letzter Zug', () => {
  const g = new Game();
  play(g, 'e2e4', 'e7e5');
  assert.deepEqual([g.lastMove().from, g.lastMove().to], ['e7', 'e5']);
  g.undo();
  assert.equal(g.turn(), 'b');
  assert.equal(g.moveCount(), 1);
});

test('Texte: DE und EN haben dieselben Schlüssel, keiner leer', () => {
  const de = Object.keys(_TEXTS.de).sort();
  const en = Object.keys(_TEXTS.en).sort();
  assert.deepEqual(de, en);
  for (const lang of ['de', 'en']) {
    for (const [k, v] of Object.entries(_TEXTS[lang])) assert.ok(v.trim(), `${lang}:${k} leer`);
  }
});
