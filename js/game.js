// Spiel-Logik: dünne Hülle um chess.js.
// Kein DOM hier drin, damit die Datei auch in Node getestet werden kann.
import { Chess } from '../vendor/chess.js?v=16';

export class Game {
  constructor(fen) {
    this.reset(fen);
  }

  reset(fen) {
    this.chess = fen ? new Chess(fen) : new Chess();
    this.startFen = this.chess.fen();
  }

  /** Alle Züge seit der Startstellung als {from, to, promotion} (für die Engine) */
  movesSinceStart() {
    return this.chess.history({ verbose: true }).map((m) => (m.promotion ? { from: m.from, to: m.to, promotion: m.promotion } : { from: m.from, to: m.to }));
  }

  fen() { return this.chess.fen(); }

  /** 'w' oder 'b' */
  turn() { return this.chess.turn(); }

  /** Figur auf einem Feld: { type: 'p'|'n'|..., color: 'w'|'b' } oder null */
  pieceAt(square) { return this.chess.get(square) || null; }

  /** 8×8-Feld wie chess.js: Zeile 0 = Reihe 8 */
  board() { return this.chess.board(); }

  /** Legale Züge einer Figur (verbose: from, to, flags, promotion …) */
  movesFrom(square) {
    return this.chess.moves({ square, verbose: true });
  }

  /** Braucht der Zug from→to eine Umwandlung? */
  needsPromotion(from, to) {
    return this.movesFrom(from).some((m) => m.to === to && m.promotion);
  }

  isLegal(from, to) {
    return this.movesFrom(from).some((m) => m.to === to);
  }

  /**
   * Führt einen Zug aus. Gibt den Zug zurück oder null, wenn er illegal ist.
   * promotion: 'q' | 'r' | 'b' | 'n' (nur bei Bauernumwandlung nötig)
   */
  move(from, to, promotion) {
    if (!this.isLegal(from, to)) return null;
    if (this.needsPromotion(from, to) && !promotion) return null;
    try {
      return this.chess.move(promotion ? { from, to, promotion } : { from, to });
    } catch {
      return null;
    }
  }

  /** Nimmt einen Halbzug zurück. Gibt den zurückgenommenen Zug oder null zurück. */
  undo() { return this.chess.undo(); }

  /** Letzter Zug (verbose) oder null */
  lastMove() {
    const h = this.chess.history({ verbose: true });
    return h.length ? h[h.length - 1] : null;
  }

  moveCount() { return this.chess.history().length; }

  /** Feld des Königs einer Farbe */
  kingSquare(color) {
    for (const row of this.chess.board()) {
      for (const p of row) {
        if (p && p.type === 'k' && p.color === color) return p.square;
      }
    }
    return null;
  }

  /**
   * Spielstand.
   * over: false | true
   * result: null | 'mate' | 'stalemate' | 'repetition' | 'fifty' | 'material'
   * winner: null | 'w' | 'b'
   */
  status() {
    const c = this.chess;
    const turn = c.turn();
    const inCheck = c.inCheck();
    let result = null;
    let winner = null;
    if (c.isCheckmate()) {
      result = 'mate';
      winner = turn === 'w' ? 'b' : 'w';
    } else if (c.isStalemate()) {
      result = 'stalemate';
    } else if (c.isInsufficientMaterial()) {
      result = 'material';
    } else if (c.isThreefoldRepetition()) {
      result = 'repetition';
    } else if (c.isDrawByFiftyMoves()) {
      result = 'fifty';
    }
    return { turn, inCheck, over: result !== null, result, winner };
  }

  /**
   * Geschlagene Figuren, getrennt nach der Farbe der geschlagenen Figur.
   * { w: ['p','n',…], b: [...] }, sortiert nach Wert.
   */
  captured() {
    const order = { q: 0, r: 1, b: 2, n: 3, p: 4 };
    const out = { w: [], b: [] };
    for (const m of this.chess.history({ verbose: true })) {
      if (m.captured) {
        const victim = m.color === 'w' ? 'b' : 'w';
        out[victim].push(m.captured);
      }
    }
    out.w.sort((a, b) => order[a] - order[b]);
    out.b.sort((a, b) => order[a] - order[b]);
    return out;
  }
}
