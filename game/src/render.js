// The renderer: it reads the state and paints the page. It never changes the
// state itself — every button and key goes through input.js into state.js, and
// this file only shows what the state already says.
import { ROUND_SECONDS } from './config.js';
import { PHASE_ROUND_DONE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './state.js';

const $ = (id) => document.getElementById(id);

/** Build the case-file list on the end screen once per finished game. */
function paintCaseFile(state) {
  const list = $('case-file');
  list.innerHTML = '';
  for (const item of state.caseFile) {
    const row = document.createElement('li');
    row.className = item.solved ? 'case-solved' : 'case-lost';
    const mark = document.createElement('span');
    mark.className = 'case-mark';
    mark.textContent = item.solved ? '✓' : '✕';
    const word = document.createElement('b');
    word.textContent = item.text;
    const meanings = document.createElement('span');
    meanings.textContent = ` — ${item.clueOne.toLowerCase()} / ${item.clueTwo.toLowerCase()}`;
    row.append(mark, word, meanings);
    list.appendChild(row);
  }
}

function tileRow(letters, marks, locked) {
  const row = document.createElement('div');
  row.className = 'tiles';
  letters.forEach((letter, i) => {
    const tile = document.createElement('span');
    tile.className = 'tile';
    if (marks) tile.classList.add(`mark-${marks[i]}`);
    if (locked && locked.has(i)) tile.classList.add('locked');
    if (letter === null) tile.classList.add('empty');
    tile.textContent = letter ?? '';
    row.appendChild(tile);
  });
  return row;
}

/** Colour each on-screen key by the best verdict any guess gave that letter. */
function paintKeyboard(state) {
  const best = {};
  for (const guess of state.guesses) {
    guess.letters.split('').forEach((letter, i) => {
      const mark = guess.marks[i];
      const rank = { miss: 1, near: 2, good: 3 }[mark];
      if (rank > (best[letter] ?? 0)) best[letter] = rank;
    });
  }
  const rankName = { 1: 'miss', 2: 'near', 3: 'good' };
  for (const key of document.querySelectorAll('#keyboard .key[data-letter]')) {
    key.classList.remove('mark-good', 'mark-near', 'mark-miss');
    const rank = best[key.dataset.letter];
    if (rank) key.classList.add(`mark-${rankName[rank]}`);
  }
  const peekBtn = $('peek-btn');
  if (peekBtn) {
    peekBtn.disabled = state.peekUsed || state.phase === PHASE_ROUND_DONE;
    peekBtn.textContent = state.peekUsed ? 'PEEK USED' : 'PEEK −15';
  }
}

export function createRenderer() {
  let paintedOver = false;

  function draw(state) {
    $('hud-score').textContent = String(state.score);
    $('hud-round').textContent = `${Math.min(state.roundIndex + 1, 8)}/8`;
    $('hud-streak').textContent = String(state.streak);
    $('hud-best').textContent = String(state.best);
    $('timer-fill').style.width = `${Math.max(0, (state.secondsLeft / ROUND_SECONDS) * 100)}%`;

    $('screen-title').hidden = state.screen !== SCREEN_TITLE;
    $('screen-play').hidden = state.screen !== SCREEN_PLAY;
    $('screen-over').hidden = state.screen !== SCREEN_OVER;

    if (state.screen === SCREEN_TITLE) {
      $('title-best').textContent = String(state.best);
      paintedOver = false;
      return;
    }

    if (state.screen === SCREEN_PLAY) {
      paintedOver = false;
      $('clue-one').textContent = state.word.clueOne;
      $('clue-two').textContent = state.word.clueTwo;
      $('round-label').textContent = `CASE ${state.roundIndex + 1} OF 8`;

      const history = $('guesses');
      history.innerHTML = '';
      for (const guess of state.guesses) {
        history.appendChild(tileRow(guess.letters.split(''), guess.marks, null));
      }
      history.appendChild(tileRow(state.entry, null, state.locked));

      const feedback = $('feedback');
      feedback.textContent = state.feedback;
      feedback.className = `feedback ${state.feedbackKind}`;
      const dots = '●'.repeat(state.guessesLeft) + '○'.repeat(3 - state.guessesLeft);
      $('guesses-left').textContent = `Guesses left: ${dots}`;
      paintKeyboard(state);
      return;
    }

    if (state.screen === SCREEN_OVER && !paintedOver) {
      $('final-score').textContent = String(state.score);
      $('final-solved').textContent = `${state.solved}/8`;
      $('final-streak').textContent = String(state.bestStreak);
      $('final-grade').textContent = state.grade;
      $('over-best').textContent = String(state.best);
      paintCaseFile(state);
      paintedOver = true;
    }
  }

  function shakeTiles() {
    // The row just submitted sits right above the fresh empty entry row.
    const rows = document.querySelectorAll('#guesses .tiles');
    const target = rows.length >= 2 ? rows[rows.length - 2] : rows[rows.length - 1];
    if (!target) return;
    target.classList.remove('shake');
    void target.offsetWidth;
    target.classList.add('shake');
  }

  return { draw, shakeTiles };
}
