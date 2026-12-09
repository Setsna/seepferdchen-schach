// Matt-Suche für Rätsel: „Kann die Seite am Zug in höchstens n Zügen matt setzen – egal, was der Gegner tut?“
// Vollständige Suche (keine Bewertung, keine Abkürzungen), für Rätselstellungen mit wenigen Figuren schnell genug.
// Nutzt wie search.js die internen Funktionen von chess.js 1.4.0 (siehe tests/engine.test.mjs).
// Wird in der App (Rätsel-Modus) und im Prüfskript tools/check-puzzles.mjs benutzt.

function sq(i) { return 'abcdefgh'[i & 7] + (8 - (i >> 4)); }
function toUci(m) { return { from: sq(m.from), to: sq(m.to), promotion: m.promotion || undefined }; }

function legalMoves(c) { return c._moves({ legal: true }); }
function inCheck(c) { return c._isKingAttacked(c._turn); }
function isMate(c) { return inCheck(c) && legalMoves(c).length === 0; }

/** Angreifer am Zug: gibt einen Zug zurück, der in ≤ n Zügen matt erzwingt, sonst null. */
function forcingMove(c, n) {
  for (const m of legalMoves(c)) {
    c._makeMove(m);
    let ok;
    if (n === 1) {
      ok = isMate(c);
    } else {
      ok = isMate(c) || defenderLoses(c, n - 1);
    }
    c._undoMove();
    if (ok) return m;
  }
  return null;
}

/** Verteidiger am Zug (nicht matt): verliert er bei jeder Antwort in ≤ n weiteren Angreiferzügen? */
function defenderLoses(c, n) {
  const replies = legalMoves(c);
  if (replies.length === 0) return false; // Patt – kein Matt
  for (const r of replies) {
    c._makeMove(r);
    const mateLeft = forcingMove(c, n) !== null;
    c._undoMove();
    if (!mateLeft) return false;
  }
  return true;
}

/** Kürzeste erzwingbare Mattlänge bis maxN, sonst null. */
export function mateDistance(chess, maxN) {
  for (let k = 1; k <= maxN; k++) if (forcingMove(chess, k)) return k;
  return null;
}

/** Ein Zug, der in ≤ n Zügen matt erzwingt (UCI), oder null. */
export function findForcedMate(chess, n) {
  const m = forcingMove(chess, n);
  return m ? toUci(m) : null;
}

/**
 * Verteidiger am Zug: zäheste Verteidigung, wenn der Angreifer noch `n` Züge hat.
 * Wählt eine Antwort, nach der kein Matt in n mehr geht; sonst die, nach der das Matt am längsten dauert.
 * @returns { move (UCI) | null, escapes: bool }  move null = keine Züge (Matt oder Patt)
 */
export function bestDefense(chess, n) {
  const replies = legalMoves(chess);
  if (replies.length === 0) return { move: null, escapes: false };
  let best = null;
  let bestDist = -1;
  for (const r of replies) {
    chess._makeMove(r);
    const d = mateDistance(chess, n);
    chess._undoMove();
    if (d === null) return { move: toUci(r), escapes: true };
    // Bei Gleichstand: Schlagzug bevorzugen (wirkt natürlicher)
    if (d > bestDist || (d === bestDist && r.captured && !best.captured)) {
      best = r;
      bestDist = d;
    }
  }
  return { move: toUci(best), escapes: false };
}

/** Nach dem Zug des Kindes (Verteidiger am Zug): Ist das Matt in `n` weiteren Zügen noch erzwingbar? */
export function stillForced(chess, n) {
  if (isMate(chess)) return true;
  return defenderLoses(chess, n);
}

/** Alle Züge, die in ≤ n Zügen matt erzwingen (für Tests und Prüfskript) */
export function allForcingMoves(chess, n) {
  const out = [];
  for (const m of legalMoves(chess)) {
    chess._makeMove(m);
    const ok = n === 1 ? isMate(chess) : (isMate(chess) || defenderLoses(chess, n - 1));
    chess._undoMove();
    if (ok) out.push(toUci(m));
  }
  return out;
}
