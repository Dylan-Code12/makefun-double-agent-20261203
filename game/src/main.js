// Boot and the one loop: input is read as it happens, the round clock ticks
// once a frame, and the renderer paints what is there. The game moves between
// three screens: title, play and game over.
//
// ?seed=N fixes the word order. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, ROUND_PAUSE_MS } from './config.js';
import { createRandom } from './random.js';
import { advanceRound, createGame, SCREEN_OVER, SCREEN_PLAY, startGame, tick } from './state.js';
import { buildKeyboard, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(createRandom(seed));
const renderer = createRenderer();
buildKeyboard();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

game.best = readBest();

/** After a round ends, the next one begins after a short pause to read the result. */
let advanceTimer = null;
function scheduleAdvance() {
  if (advanceTimer !== null) window.clearTimeout(advanceTimer);
  advanceTimer = null;
  advanceTimer = window.setTimeout(() => {
    advanceTimer = null;
    advanceRound(game);
    if (game.screen === SCREEN_OVER) saveBest(game.best);
    renderer.draw(game);
  }, ROUND_PAUSE_MS);
}

const actions = {
  start() {
    if (advanceTimer !== null) { window.clearTimeout(advanceTimer); advanceTimer = null; }
    startGame(game);
    renderer.draw(game);
  },
  restart() {
    actions.start();
  },
  redraw() {
    renderer.draw(game);
    if (game.roundDone) scheduleAdvance();
  },
  shake() {
    renderer.shakeTiles();
  },
};

createInput(game, actions);

function runShot(name) {
  stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  renderer.draw(game);
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    const wasDone = game.roundDone;
    tick(game, dt);
    renderer.draw(game);
    if (game.roundDone && !wasDone) scheduleAdvance();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
