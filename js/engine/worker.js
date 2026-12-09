// Web Worker: rechnet den Computerzug, damit die Oberfläche flüssig bleibt.
// Nachricht rein:  { id, fen, moves: [{from,to,promotion}], level }
//   fen = Startstellung der Partie, moves = alle Züge seitdem (für Wiederholungserkennung)
// Nachricht raus:  { id, move: {from,to,promotion} | null, info }
import { Chess } from '../../vendor/chess.js?v=16';
import { findBestMove } from './search.js?v=16';

self.onmessage = (e) => {
  const { id, fen, moves, level } = e.data;
  try {
    const chess = new Chess(fen);
    for (const m of moves) chess.move(m);
    const r = findBestMove(chess, level);
    self.postMessage({
      id,
      move: r ? { from: r.from, to: r.to, promotion: r.promotion } : null,
      info: r ? { depth: r.depth, nodes: r.nodes, ms: r.ms, score: r.score, random: !!r.random } : null,
    });
  } catch (err) {
    self.postMessage({ id, move: null, error: String(err) });
  }
};
