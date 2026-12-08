// Start der App: Sprache, Navigation zwischen den Bildschirmen, Gestensperre.
import { initLang, applyStatic, toggleLang } from './i18n.js';
import { confirmDialog, isOpen } from './ui.js';
import { TwoPlayerMode } from './modes/twoPlayer.js';

initLang();
applyStatic();

const screens = {
  start: document.getElementById('screen-start'),
  two: document.getElementById('screen-two'),
};
const homeBtn = document.querySelector('[data-action="home"]');
let currentMode = null;
let twoPlayer = null;

function show(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
  homeBtn.hidden = name === 'start';
  document.body.dataset.screen = name;
}

async function goHome(force = false) {
  if (isOpen() && !force) return;
  if (!force && currentMode && currentMode.hasProgress()) {
    const ok = await confirmDialog('confirm.home');
    if (!ok) return;
  }
  currentMode = null;
  show('start');
}

document.querySelector('[data-action="lang"]').addEventListener('click', toggleLang);
homeBtn.addEventListener('click', () => goHome());

document.querySelector('[data-go="two"]').addEventListener('click', () => {
  if (!twoPlayer) twoPlayer = new TwoPlayerMode(screens.two, { goHome });
  twoPlayer.newGame();
  currentMode = twoPlayer;
  show('two');
});

// --- Gestensperre (Safari/iPadOS): kein Pinch-Zoom, kein Kontextmenü ---
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener('contextmenu', (e) => e.preventDefault());
// Kein Scrollen/Bouncen, wenn auf dem Brett gewischt wird
document.addEventListener('touchmove', (e) => {
  if (e.target.closest('.board')) e.preventDefault();
}, { passive: false });

show('start');
