// Alle Texte der App, Deutsch und Englisch (britisch).
// Vorlage: docs/TEXTE-DE-EN.md – Änderungen zuerst dort, dann hier.
// Sprache wird NICHT gespeichert. Start: Deutsch, optional ?lang=en.

const TEXTS = {
  de: {
    'app.name': 'Seepferdchen-Schach',
    'app.tagline': 'Was möchtest du spielen?',

    'menu.vsComputer': 'Gegen den Computer',
    'menu.twoPlayer': 'Zu zweit',
    'menu.puzzles': 'Rätsel',
    'menu.vsComputer.sub': 'Du spielst gegen das iPad.',
    'menu.twoPlayer.sub': 'Zwei Kinder, ein iPad.',
    'menu.puzzles.sub': 'Finde das Schachmatt.',

    'btn.newGame': 'Neues Spiel',
    'btn.home': 'Start',
    'btn.undo': 'Zurück',
    'btn.flip': 'Brett drehen',
    'btn.lang': 'English',
    'btn.lang.aria': 'Switch to English',
    'btn.viewBoard': 'Brett ansehen',

    'confirm.newGame': 'Neues Spiel starten? Das jetzige Spiel ist dann weg.',
    'confirm.home': 'Zurück zum Start? Das jetzige Spiel ist dann weg.',
    'confirm.yes': 'Ja',
    'confirm.no': 'Nein',

    'turn.white': 'Weiß ist am Zug',
    'turn.black': 'Schwarz ist am Zug',
    'turn.you': 'Du bist dran!',
    'status.check': 'Schach!',
    'status.mate': 'Schachmatt!',
    'board.label': 'Schachbrett',

    'end.mateWhite': 'Schachmatt! Weiß gewinnt.',
    'end.mateBlack': 'Schachmatt! Schwarz gewinnt.',
    'end.youWin': 'Schachmatt! Du hast gewonnen!',
    'end.youLose': "Schachmatt! Der Computer hat gewonnen. Probier's nochmal!",
    'end.stalemate': 'Patt! Wer dran ist, kann nicht ziehen, steht aber nicht im Schach. Unentschieden.',
    'end.repetition': 'Unentschieden: Die gleiche Stellung kam dreimal vor.',
    'end.fiftyMoves': 'Unentschieden: 50 Züge lang wurde nichts geschlagen und kein Bauer bewegt.',
    'end.material': 'Unentschieden: Keiner kann mehr Schachmatt setzen.',
    'end.draw.title': 'Unentschieden',

    'promo.choose': 'Wähle eine neue Figur',
    'start.info': 'Für Eltern & Lehrkräfte',
    'link.lernlagune': 'Zur Lernlagune',
    'info.title': 'Für Eltern & Lehrkräfte',
    'info.whatTitle': 'Was ist das?',
    'info.what': 'Seepferdchen-Schach ist ein kostenloses Schachspiel für Kinder der Klassen 1 bis 4. Es gibt drei Bereiche: gegen den Computer spielen (drei Stufen), zu zweit an einem iPad spielen (die Kinder sitzen sich gegenüber, das iPad liegt in der Mitte) und Matt-Rätsel lösen. Die App läuft im Browser und braucht keine Anmeldung.',
    'info.privacyTitle': 'Datenschutz in Kürze',
    'info.privacy': 'Die App merkt sich nichts: keine Namen, keinen Spielstand, keine Cookies. Wer die Seite neu lädt, fängt von vorne an. Computergegner und Rätsel rechnen direkt auf dem Gerät. Es werden keine anderen Dienste geladen; die Seite liegt bei GitHub Pages.',
    'info.sourcesTitle': 'Woher kommt was?',
    'info.src.rules': 'Schachregeln: chess.js von Jeff Hlywa (BSD-Lizenz)',
    'info.src.pieces': 'Figuren: Colin M. L. Burnett, Wikimedia Commons (BSD-Lizenz)',
    'info.src.puzzles': 'Rätsel: eigene und aus der Rätseldatenbank von Lichess (CC0), jedes vorab nachgerechnet',
    'info.src.font': 'Schrift: Andika von SIL International (SIL Open Font License)',
    'info.src.own': 'Computergegner, Rätselprüfung und alles Übrige: selbst programmiert',
    'info.link.privacy': 'Datenschutzerklärung',
    'info.link.imprint': 'Impressum',
    'info.link.licenses': 'Alle Lizenzen',
    'puzzle.choose': 'Wähle ein Rätsel',
    'puzzle.level1': 'Matt in 1', 'puzzle.level2': 'Matt in 2', 'puzzle.level3': 'Matt in 3',
    'puzzle.number': 'Rätsel {n}',
    'puzzle.empty': 'Hier kommen bald Rätsel.',
    'puzzle.task.1': '{color} ist am Zug. Setze {opp} in 1 Zug matt.',
    'puzzle.task.n': '{color} ist am Zug. Setze {opp} in {n} Zügen matt.',
    'puzzle.movesLeft.1': 'Noch 1 Zug',
    'puzzle.movesLeft.n': 'Noch {n} Züge',
    'puzzle.success': 'Super! Schachmatt – geschafft!',
    'puzzle.fail': 'Das war noch kein Matt. Versuch es nochmal!',
    'puzzle.stalemate': 'Oh, das ist Patt – kein Matt. Versuch es nochmal!',
    'puzzle.wrongMove': 'Hmm, so klappt das Matt nicht mehr. Nochmal?',
    'puzzle.hintLabel': 'Tipp:',
    'puzzle.solutionShown': 'So geht es! Jetzt du: Nochmal.',
    'btn.hint': 'Tipp', 'btn.retry': 'Nochmal', 'btn.next': 'Nächstes Rätsel',
    'btn.showSolution': 'Lösung zeigen', 'btn.overview': 'Übersicht',
    'setup.levelTitle': 'Wie stark soll der Computer sein?',
    'level.easy': 'Einsteiger', 'level.medium': 'Fortgeschritten', 'level.hard': 'Profi',
    'level.easy.sub': 'Für den Anfang', 'level.medium.sub': 'Schon kniffliger', 'level.hard.sub': 'Für Schach-Profis',
    'color.choose': 'Welche Farbe spielst du?',
    'color.white': 'Weiß', 'color.black': 'Schwarz', 'color.random': 'Zufall',
    'btn.play': "Los geht's!",
    'ai.thinking': 'Der Computer denkt nach …',
    'game.youPlay': '{level} · Du spielst {color}',

    'piece.k': 'König', 'piece.q': 'Dame', 'piece.r': 'Turm',
    'piece.b': 'Läufer', 'piece.n': 'Springer', 'piece.p': 'Bauer',
    'color.w': 'Weiß', 'color.b': 'Schwarz',
    'side.w': 'Weiß', 'side.b': 'Schwarz',
    'square.label': '{square}, {color} {piece}',
    'square.empty': '{square}, leer',
  },
  en: {
    'app.name': 'Seahorse Chess',
    'app.tagline': 'What would you like to play?',

    'menu.vsComputer': 'Play the computer',
    'menu.twoPlayer': 'Two players',
    'menu.puzzles': 'Puzzles',
    'menu.vsComputer.sub': 'You play against the iPad.',
    'menu.twoPlayer.sub': 'Two children, one iPad.',
    'menu.puzzles.sub': 'Find the checkmate.',

    'btn.newGame': 'New game',
    'btn.home': 'Home',
    'btn.undo': 'Undo',
    'btn.flip': 'Flip board',
    'btn.lang': 'Deutsch',
    'btn.lang.aria': 'Auf Deutsch umschalten',
    'btn.viewBoard': 'Look at the board',

    'confirm.newGame': 'Start a new game? This game will be lost.',
    'confirm.home': 'Go back home? This game will be lost.',
    'confirm.yes': 'Yes',
    'confirm.no': 'No',

    'turn.white': 'White to move',
    'turn.black': 'Black to move',
    'turn.you': 'Your turn!',
    'status.check': 'Check!',
    'status.mate': 'Checkmate!',
    'board.label': 'Chessboard',

    'end.mateWhite': 'Checkmate! White wins.',
    'end.mateBlack': 'Checkmate! Black wins.',
    'end.youWin': 'Checkmate! You won!',
    'end.youLose': 'Checkmate! The computer won. Try again!',
    'end.stalemate': "Stalemate! The player to move has no move but is not in check. It's a draw.",
    'end.repetition': 'Draw: the same position happened three times.',
    'end.fiftyMoves': 'Draw: 50 moves without a capture or pawn move.',
    'end.material': 'Draw: nobody can checkmate any more.',
    'end.draw.title': 'Draw',

    'promo.choose': 'Choose a new piece',
    'start.info': 'For parents & teachers',
    'link.lernlagune': 'Back to Lernlagune',
    'info.title': 'For parents & teachers',
    'info.whatTitle': 'What is this?',
    'info.what': 'Seahorse Chess is a free chess game for children in Years 1 to 4. There are three parts: play the computer (three levels), play with two players on one iPad (the children sit opposite each other, the iPad lies in the middle) and solve checkmate puzzles. The app runs in the browser and needs no login.',
    'info.privacyTitle': 'Privacy in brief',
    'info.privacy': 'The app does not remember anything: no names, no games, no cookies. Reloading the page starts everything again. The computer opponent and the puzzles run on the device itself. No other services are loaded; the page is hosted on GitHub Pages.',
    'info.sourcesTitle': 'Where does everything come from?',
    'info.src.rules': 'Chess rules: chess.js by Jeff Hlywa (BSD licence)',
    'info.src.pieces': 'Pieces: Colin M. L. Burnett, Wikimedia Commons (BSD licence)',
    'info.src.puzzles': 'Puzzles: our own and from the Lichess puzzle database (CC0), each one checked in advance',
    'info.src.font': 'Font: Andika by SIL International (SIL Open Font License)',
    'info.src.own': 'Computer opponent, puzzle checker and everything else: written for this project',
    'info.link.privacy': 'Privacy policy (German, with English summary)',
    'info.link.imprint': 'Legal notice (German, with English summary)',
    'info.link.licenses': 'All licences',
    'puzzle.choose': 'Choose a puzzle',
    'puzzle.level1': 'Mate in 1', 'puzzle.level2': 'Mate in 2', 'puzzle.level3': 'Mate in 3',
    'puzzle.number': 'Puzzle {n}',
    'puzzle.empty': 'Puzzles are coming soon.',
    'puzzle.task.1': '{color} to move. Checkmate {opp} in 1 move.',
    'puzzle.task.n': '{color} to move. Checkmate {opp} in {n} moves.',
    'puzzle.movesLeft.1': '1 move left',
    'puzzle.movesLeft.n': '{n} moves left',
    'puzzle.success': 'Great! Checkmate – you did it!',
    'puzzle.fail': "That wasn't checkmate yet. Try again!",
    'puzzle.stalemate': "Oh, that's stalemate – not checkmate. Try again!",
    'puzzle.wrongMove': "Hmm, that move won't lead to mate. Try again?",
    'puzzle.hintLabel': 'Hint:',
    'puzzle.solutionShown': "That's how it works! Now you: Try again.",
    'btn.hint': 'Hint', 'btn.retry': 'Try again', 'btn.next': 'Next puzzle',
    'btn.showSolution': 'Show solution', 'btn.overview': 'All puzzles',
    'setup.levelTitle': 'How strong should the computer be?',
    'level.easy': 'Beginner', 'level.medium': 'Advanced', 'level.hard': 'Expert',
    'level.easy.sub': 'For getting started', 'level.medium.sub': 'A bit trickier', 'level.hard.sub': 'For chess experts',
    'color.choose': 'Which colour do you play?',
    'color.white': 'White', 'color.black': 'Black', 'color.random': 'Random',
    'btn.play': "Let's go!",
    'ai.thinking': 'The computer is thinking …',
    'game.youPlay': '{level} · You play {color}',

    'piece.k': 'king', 'piece.q': 'queen', 'piece.r': 'rook',
    'piece.b': 'bishop', 'piece.n': 'knight', 'piece.p': 'pawn',
    'color.w': 'white', 'color.b': 'black',
    'side.w': 'White', 'side.b': 'Black',
    'square.label': '{square}, {color} {piece}',
    'square.empty': '{square}, empty',
  },
};

// Deutsch: „weißer Bauer“ / „schwarze Dame“ – Adjektiv nach Genus
const DE_GENDER = { k: 'm', q: 'f', r: 'm', b: 'm', n: 'm', p: 'm' };
const DE_ADJ = { w: { m: 'weißer', f: 'weiße' }, b: { m: 'schwarzer', f: 'schwarze' } };

let lang = 'de';
const listeners = new Set();

export function initLang() {
  const p = new URLSearchParams(location.search).get('lang');
  if (p === 'en' || p === 'de') lang = p;
  document.documentElement.lang = lang;
}

export function getLang() { return lang; }

export function setLang(next) {
  if (next !== 'de' && next !== 'en') return;
  lang = next;
  document.documentElement.lang = lang;
  applyStatic();
  listeners.forEach((fn) => fn(lang));
}

export function toggleLang() { setLang(lang === 'de' ? 'en' : 'de'); }

export function onLangChange(fn) { listeners.add(fn); }

/** Text holen; {platzhalter} werden ersetzt. Fehlender Schlüssel → Schlüssel sichtbar (fällt im Test auf). */
export function t(key, params = {}) {
  let s = TEXTS[lang][key];
  if (s === undefined) {
    console.warn('[i18n] fehlt:', lang, key);
    s = key;
  }
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in params ? params[k] : `{${k}}`));
}

/** Vorlesetext für ein Feld, z. B. „e4, weißer Bauer“ */
export function squareLabel(square, piece) {
  if (!piece) return t('square.empty', { square });
  if (lang === 'de') {
    const adj = DE_ADJ[piece.color][DE_GENDER[piece.type]];
    return `${square}, ${adj} ${t('piece.' + piece.type)}`;
  }
  return t('square.label', { square, color: t('color.' + piece.color), piece: t('piece.' + piece.type) });
}

/** Alle Elemente mit data-i18n / data-i18n-aria neu beschriften */
export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  });
  document.title = t('app.name');
}

// Für Tests: alle Schlüssel beider Sprachen
export const _TEXTS = TEXTS;
