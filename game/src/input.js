// Input: keyboard and mouse, one place. It translates keys and clicks into the
// few actions the state understands, and tells main.js when a guess was wrong
// so the tiles can shake.
import {
  eraseLetter,
  peekLetter,
  SCREEN_OVER,
  SCREEN_PLAY,
  SCREEN_TITLE,
  submitGuess,
  typeLetter,
} from './state.js';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** Build the on-screen keyboard once; the renderer colours its keys per guess. */
export function buildKeyboard() {
  const board = document.getElementById('keyboard');
  for (const row of KEY_ROWS) {
    const rowEl = document.createElement('div');
    rowEl.className = 'key-row';
    for (const letter of row) {
      const key = document.createElement('button');
      key.type = 'button';
      key.className = 'key';
      key.dataset.letter = letter;
      key.textContent = letter;
      rowEl.appendChild(key);
    }
    board.appendChild(rowEl);
  }
  const actionRow = document.createElement('div');
  actionRow.className = 'key-row';
  const check = document.createElement('button');
  check.type = 'button';
  check.id = 'check-btn';
  check.className = 'key wide';
  check.textContent = 'CHECK ↵';
  const peek = document.createElement('button');
  peek.type = 'button';
  peek.id = 'peek-btn';
  peek.className = 'key wide';
  peek.textContent = 'PEEK −15';
  const erase = document.createElement('button');
  erase.type = 'button';
  erase.id = 'erase-btn';
  erase.className = 'key wide';
  erase.textContent = '⌫ ERASE';
  actionRow.append(check, peek, erase);
  board.appendChild(actionRow);
}

/**
 * Wire up the page's buttons and the keyboard.
 * `actions` is what main.js does for each event: start, restart, shake.
 */
export function createInput(state, actions) {
  const startBtn = document.getElementById('start-btn');
  const againBtn = document.getElementById('again-btn');
  const keyboard = document.getElementById('keyboard');

  startBtn.addEventListener('click', () => actions.start());
  againBtn.addEventListener('click', () => actions.restart());

  keyboard.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button === null || button.disabled) return;
    if (button.id === 'check-btn') {
      checkGuess();
      return;
    }
    if (button.id === 'peek-btn') {
      if (peekLetter(state)) actions.redraw();
      else actions.redraw();
      return;
    }
    if (button.id === 'erase-btn') {
      eraseLetter(state);
      actions.redraw();
      return;
    }
    const letter = button.dataset.letter;
    if (letter) typeOne(letter);
  });

  function typeOne(letter) {
    typeLetter(state, letter);
    actions.redraw();
  }

  function checkGuess() {
    const before = state.guesses.length;
    submitGuess(state);
    // A wrong guess was recorded but the round is still going: shake the tiles.
    // A solve ends the round (phase roundDone) and an incomplete entry records
    // nothing, so neither of those shakes.
    if (state.guesses.length > before && state.phase === 'playing') actions.shake();
    actions.redraw();
  }

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toUpperCase();
    if (state.screen === SCREEN_TITLE && (key === 'ENTER' || key === ' ')) {
      event.preventDefault();
      actions.start();
      return;
    }
    if (state.screen === SCREEN_OVER && key === 'ENTER') {
      event.preventDefault();
      actions.restart();
      return;
    }
    if (state.screen !== SCREEN_PLAY) return;
    if (key === 'ENTER') {
      event.preventDefault();
      checkGuess();
    } else if (key === 'BACKSPACE') {
      event.preventDefault();
      eraseLetter(state);
      actions.redraw();
    } else if (key.length === 1 && key >= 'A' && key <= 'Z') {
      // Note: there is deliberately no letter-key shortcut for peek — every
      // letter key types that letter, so a shortcut on P would eat the P of
      // words like PITCH, POUND and PUPIL. Peek lives on its button only.
      typeOne(key);
    }
  });
}
