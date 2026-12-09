// Eigene kleine Schach-Engine: Negamax mit Alpha-Beta, Ruhesuche, iterative Vertiefung.
// Bekommt eine chess.js-Instanz und nutzt deren interne, schnelle Zugfunktionen
// (_moves, _makeMove, _undoMove, _board). Die sind nicht öffentlich – deshalb ist
// chess.js fest auf Version 1.4.0 eingefroren und tests/engine.test.mjs prüft, dass sie da sind.
// Kein DOM, keine Abhängigkeiten: läuft im Web Worker und in Node.

const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const MATE = 100000;
const INF = 1000000;

/** Stufen (Startwerte, im Test mit Kindern nachjustieren) */
export const LEVELS = {
  easy:   { randomShare: 0.4, depth: 1, quiescence: false, spread: 60, timeMs: 400 },
  medium: { randomShare: 0,   depth: 2, quiescence: true,  spread: 25, timeMs: 1200 },
  hard:   { randomShare: 0,   depth: 6, quiescence: true,  spread: 0,  timeMs: 1800 },
};

class Timeout extends Error {}

// ---------- Bewertung (eigene, einfache Regeln statt kopierter Tabellen) ----------

/** Abstand zur Brettmitte (0,5 … 3,5) */
function centerDist(file, rank) {
  return Math.max(Math.abs(file - 3.5), Math.abs(rank - 3.5));
}

/**
 * Positionsbonus einer Figur.
 * file 0–7 (a–h), relRank 0–7 aus Sicht der eigenen Farbe (0 = eigene Grundreihe).
 */
function positional(type, file, relRank, endgame) {
  const d = centerDist(file, relRank);
  switch (type) {
    case 'p': {
      let s = relRank >= 2 ? (relRank - 1) * (endgame ? 14 : 6) : 0;
      if ((file === 3 || file === 4) && (relRank === 3 || relRank === 4)) s += 15;
      return s;
    }
    case 'n': return Math.round(25 - 12 * d);
    case 'b': return Math.round(12 - 6 * d);
    case 'r': return relRank === 6 ? 20 : 0;
    case 'q': return Math.round(4 - 2 * d);
    case 'k':
      if (endgame) return Math.round(25 - 12 * d);
      // Mittelspiel: König bleibt hinten und am Rand (rochiert)
      return (relRank === 0 ? 10 : -25 * relRank) + (file <= 2 || file >= 6 ? 15 : -10);
    default: return 0;
  }
}

/** Bewertung aus Sicht der Seite am Zug (positiv = gut für sie) */
export function evaluate(chess) {
  const board = chess._board;
  let white = 0;
  let nonPawn = 0;
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = board[sq];
    if (p && p.type !== 'p' && p.type !== 'k') nonPawn += VALUE[p.type];
  }
  const endgame = nonPawn <= 2600;
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = board[sq];
    if (!p) continue;
    const file = sq & 7;
    const rank = 7 - (sq >> 4);               // 0 = Reihe 1
    const relRank = p.color === 'w' ? rank : 7 - rank;
    const v = VALUE[p.type] + positional(p.type, file, relRank, endgame);
    white += p.color === 'w' ? v : -v;
  }
  return chess._turn === 'w' ? white : -white;
}

// ---------- Suche ----------

function moveScore(m, pvKey) {
  if (pvKey && keyOf(m) === pvKey) return 1e6;
  let s = 0;
  if (m.captured) s += 10 * VALUE[m.captured] - VALUE[m.piece] + 1000;
  if (m.promotion) s += VALUE[m.promotion] + 900;
  return s;
}

function keyOf(m) { return m.from + ':' + m.to + ':' + (m.promotion || ''); }

function ordered(moves, pvKey) {
  return moves
    .map((m) => ({ m, s: moveScore(m, pvKey) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.m);
}

class Searcher {
  constructor(chess, deadline) {
    this.c = chess;
    this.deadline = deadline;
    this.nodes = 0;
  }

  tick() {
    if ((++this.nodes & 1023) === 0 && Date.now() > this.deadline) throw new Timeout();
  }

  /** Draw durch Wiederholung oder 50 Züge (aus Sicht der Suche) */
  isDrawish() {
    const c = this.c;
    return c._halfMoves >= 100 || c._getPositionCount(c._hash) >= 2;
  }

  quiesce(alpha, beta, ply) {
    this.tick();
    const standPat = evaluate(this.c);
    if (standPat >= beta) return standPat;
    if (standPat > alpha) alpha = standPat;
    if (ply > 8) return standPat;
    const c = this.c;
    const us = c._turn;
    // Pseudo-legale Züge + eigene Königsprüfung: spart pro Zug ein Ausführen/Zurücknehmen
    const caps = c._moves({ legal: false }).filter((m) => m.captured || m.promotion);
    for (const m of ordered(caps)) {
      c._makeMove(m);
      if (c._isKingAttacked(us)) { c._undoMove(); continue; }
      const score = -this.quiesce(-beta, -alpha, ply + 1);
      c._undoMove();
      if (score >= beta) return score;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  negamax(depth, alpha, beta, ply, useQ) {
    this.tick();
    const c = this.c;
    if (ply > 0 && this.isDrawish()) return 0;
    const us = c._turn;
    if (depth <= 0) {
      // Blatt: Matt/Patt erkennen wir hier nicht, das übernimmt die Ebene darüber
      return useQ ? this.quiesce(alpha, beta, ply) : evaluate(c);
    }
    let best = -INF;
    let legal = 0;
    for (const m of ordered(c._moves({ legal: false }))) {
      c._makeMove(m);
      if (c._isKingAttacked(us)) { c._undoMove(); continue; }
      legal++;
      const score = -this.negamax(depth - 1, -beta, -alpha, ply + 1, useQ);
      c._undoMove();
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    if (legal === 0) return c._isKingAttacked(us) ? -MATE + ply : 0; // Matt oder Patt
    return best;
  }

  /** Alle Wurzelzüge mit Bewertung, Tiefe `depth` */
  rootScores(moves, depth, useQ, fullWindow) {
    const c = this.c;
    const out = [];
    let alpha = -INF;
    for (const m of moves) {
      c._makeMove(m);
      // fullWindow: echte Werte aller Züge (nötig für die Zufallsstreuung, langsamer).
      // Sonst Alpha-Beta auch an der Wurzel: schlechtere Züge bekommen nur eine Obergrenze.
      const score = fullWindow
        ? -this.negamax(depth - 1, -INF, INF, 1, useQ)
        : -this.negamax(depth - 1, -INF, -alpha, 1, useQ);
      c._undoMove();
      out.push({ m, score });
      if (score > alpha) alpha = score;
    }
    return out.sort((a, b) => b.score - a.score);
  }
}

function toUci(m) {
  const sq = (i) => 'abcdefgh'[i & 7] + (8 - (i >> 4));
  return { from: sq(m.from), to: sq(m.to), promotion: m.promotion || undefined };
}

/**
 * Besten Zug für die Seite am Zug finden.
 * @param chess  chess.js-Instanz (wird während der Suche verändert, am Ende wieder wie vorher)
 * @param level  'easy' | 'medium' | 'hard'
 * @param opts   { rng: () => number, now: () => number } für Tests
 * @returns { from, to, promotion, score, depth, nodes, ms } oder null (keine Züge)
 */
export function findBestMove(chess, level = 'medium', opts = {}) {
  const cfg = LEVELS[level] || LEVELS.medium;
  const rng = opts.rng || Math.random;
  const start = Date.now();
  const moves = chess._moves({ legal: true });
  if (moves.length === 0) return null;

  // Einsteiger: ein Teil der Züge ist einfach zufällig
  if (rng() < cfg.randomShare) {
    const m = moves[Math.floor(rng() * moves.length)];
    return { ...toUci(m), score: null, depth: 0, nodes: 0, ms: Date.now() - start, random: true };
  }

  const searcher = new Searcher(chess, start + (opts.timeMs ?? cfg.timeMs));
  let results = null;
  let depthDone = 0;
  let pvKey = null;
  const historyLen = chess._history.length;
  for (let depth = 1; depth <= cfg.depth; depth++) {
    try {
      results = searcher.rootScores(ordered(moves, pvKey), depth, cfg.quiescence, cfg.spread > 0);
      depthDone = depth;
      pvKey = keyOf(results[0].m);
      if (results[0].score >= MATE - 100) break; // Matt gefunden, tiefer rechnen bringt nichts
    } catch (e) {
      if (!(e instanceof Timeout)) throw e;
      // Abbruch mitten in der Suche: Stellung wiederherstellen, letzte fertige Tiefe nehmen
      while (chess._history.length > historyLen) chess._undoMove();
      break;
    }
  }
  if (!results) { // nicht einmal Tiefe 1 fertig (sehr unwahrscheinlich)
    results = moves.map((m) => ({ m, score: 0 }));
  }

  // Zufall zwischen fast gleich guten Zügen (nie, wenn ein Matt im Spiel ist)
  const bestScore = results[0].score;
  let pick = results[0];
  if (cfg.spread > 0 && Math.abs(bestScore) < MATE - 100) {
    const near = results.filter((r) => bestScore - r.score <= cfg.spread);
    pick = near[Math.floor(rng() * near.length)];
  }
  return { ...toUci(pick.m), score: pick.score, depth: depthDone, nodes: searcher.nodes, ms: Date.now() - start };
}

export const _internal = { MATE };
