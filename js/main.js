// Start der App: Sprache, Navigation zwischen den Bildschirmen, Gestensperre.
import { initLang, applyStatic, toggleLang } from './i18n.js?v=16';
import { confirmDialog, isOpen } from './ui.js?v=16';
import { refitBoards } from './board.js?v=16';
import { TwoPlayerMode } from './modes/twoPlayer.js?v=16';
import { VsComputerMode } from './modes/vsComputer.js?v=16';
import { PuzzleMode } from './modes/puzzles.js?v=16';

initLang();
applyStatic();

const screens = {
  start: document.getElementById('screen-start'),
  two: document.getElementById('screen-two'),
  computerSetup: document.getElementById('screen-computer-setup'),
  computer: document.getElementById('screen-computer'),
  puzzleList: document.getElementById('screen-puzzle-list'),
  puzzle: document.getElementById('screen-puzzle'),
  info: document.getElementById('screen-info'),
};
const homeBtn = document.querySelector('.topbar [data-action="home"]');
let currentMode = null;
let twoPlayer = null;
let vsComputer = null;
let puzzles = null;

function show(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
  homeBtn.hidden = name === 'start';
  document.body.dataset.screen = name;
  refitBoards(); // Brettgröße sofort setzen, nicht erst nach dem ersten Bild
}

/** force: ohne Rückfrage. facing: Blickrichtung der Rückfrage im Tischmodus ('w' | 'b'). */
async function goHome(force = false, facing = 'w') {
  if (isOpen() && !force) return;
  if (!force && currentMode && currentMode.hasProgress()) {
    const ok = await confirmDialog('confirm.home', facing);
    if (!ok) return;
  }
  if (currentMode && currentMode.leave) currentMode.leave();
  currentMode = null;
  show('start');
}

document.querySelector('.topbar [data-action="lang"]').addEventListener('click', toggleLang);
homeBtn.addEventListener('click', () => goHome());

document.querySelector('[data-go="two"]').addEventListener('click', () => {
  if (!twoPlayer) twoPlayer = new TwoPlayerMode(screens.two, { goHome });
  twoPlayer.newGame();
  currentMode = twoPlayer;
  show('two');
});

document.querySelector('[data-go="computer"]').addEventListener('click', () => {
  if (!vsComputer) vsComputer = new VsComputerMode(screens.computerSetup, screens.computer, { goHome, show });
  currentMode = vsComputer;
  vsComputer.openSetup();
});

document.querySelector('[data-go="puzzles"]').addEventListener('click', () => {
  if (!puzzles) puzzles = new PuzzleMode(screens.puzzleList, screens.puzzle, { show, goHome });
  currentMode = puzzles;
  puzzles.openList();
});

document.querySelector('[data-go="info"]').addEventListener('click', () => {
  currentMode = null;
  screens.info.querySelector('.info-scroll').scrollTop = 0;
  show('info');
});

// --- Gestensperre (Safari/iPadOS): kein Pinch-Zoom, kein Kontextmenü ---
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
document.addEventListener('selectstart', (e) => e.preventDefault());
document.addEventListener('dragstart', (e) => e.preventDefault());
// Die Seite scrollt nie: Wischen wird überall abgefangen – außer mit einem Finger in Listen (.scroll-y)
document.addEventListener('touchmove', (e) => {
  if (e.touches.length === 1 && e.target.closest('.scroll-y')) return;
  e.preventDefault();
}, { passive: false });

show('start');
