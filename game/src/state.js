// The game state: one small state machine with three screens (title, play, over)
// and two phases inside a round (playing, roundDone). Nothing here touches the
// DOM; render.js reads this state and paints it.
import {
  GUESSES_PER_ROUND,
  POINTS_PER_SECOND_LEFT,
  POINTS_PER_STREAK,
  POINTS_PEEK,
  POINTS_SOLVED,
  ROUNDS_PER_GAME,
  ROUND_SECONDS,
} from './config.js';
import { pickGameWords } from './doubleWords.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const PHASE_PLAYING = 'playing';
export const PHASE_ROUND_DONE = 'roundDone';

/** One submitted guess: the letters typed and each letter's colour verdict. */
export function evaluateGuess(guess, answer) {
  const marks = new Array(guess.length).fill('miss');
  const remaining = {};
  for (let i = 0; i < answer.length; i += 1) {
    if (guess[i] === answer[i]) marks[i] = 'good';
    else remaining[answer[i]] = (remaining[answer[i]] ?? 0) + 1;
  }
  for (let i = 0; i < guess.length; i += 1) {
    if (marks[i] === 'good') continue;
    const letter = guess[i];
    if ((remaining[letter] ?? 0) > 0) {
      marks[i] = 'near';
      remaining[letter] -= 1;
    }
  }
  return marks;
}

/** A fresh game, on the title screen, waiting for the player to start. */
export function createGame(random) {
  return {
    random,
    screen: SCREEN_TITLE,
    phase: PHASE_PLAYING,
    words: [],
    roundIndex: 0,
    word: null,
    /** The letters typed into the current guess row, one per slot (null = empty). */
    entry: [],
    /** Slots a peek has locked open: their letters are fixed and cannot be erased. */
    locked: new Set(),
    /** Submitted guesses of this round, each { letters, marks } with the verdict. */
    guesses: [],
    /** True once the peek has been used on this round. */
    peekUsed: false,
    guessesLeft: GUESSES_PER_ROUND,
    score: 0,
    streak: 0,
    bestStreak: 0,
    solved: 0,
    secondsLeft: ROUND_SECONDS,
    /** The one-line message under the tiles, and whether it is good, bad or plain. */
    feedback: '',
    feedbackKind: 'info',
    /** Points won or lost on the last guess, shown beside the feedback. */
    lastGain: 0,
    /** The finished rounds, for the end screen's case file: word, both clues, solved? */
    caseFile: [],
    /** True when the round just ended; main.js advances after a short pause. */
    roundDone: false,
    best: 0,
    grade: '',
  };
}

/** Start (or restart) a game: fresh words, fresh score, first round loaded. */
export function startGame(state) {
  state.words = pickGameWords(state.random);
  state.roundIndex = 0;
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.solved = 0;
  state.caseFile = [];
  state.screen = SCREEN_PLAY;
  loadRound(state);
}

function loadRound(state) {
  state.word = state.words[state.roundIndex];
  state.entry = new Array(state.word.length).fill(null);
  state.locked = new Set();
  state.guesses = [];
  state.peekUsed = false;
  state.guessesLeft = GUESSES_PER_ROUND;
  state.secondsLeft = ROUND_SECONDS;
  state.phase = PHASE_PLAYING;
  state.roundDone = false;
  state.lastGain = 0;
  state.feedback = `Two clues, one word — ${state.word.length} letters.`;
  state.feedbackKind = 'info';
}

/** Type one letter into the next empty slot of the current guess row. */
export function typeLetter(state, letter) {
  if (state.screen !== SCREEN_PLAY || state.phase !== PHASE_PLAYING) return;
  const at = state.entry.indexOf(null);
  if (at === -1) return;
  state.entry[at] = letter;
}

/** Erase the last typed letter that a peek has not locked in place. */
export function eraseLetter(state) {
  if (state.screen !== SCREEN_PLAY || state.phase !== PHASE_PLAYING) return;
  for (let i = state.entry.length - 1; i >= 0; i -= 1) {
    if (state.entry[i] !== null && !state.locked.has(i)) {
      state.entry[i] = null;
      return;
    }
  }
}

/** Is the current guess row full, so Enter can check it? */
export function entryComplete(state) {
  return state.entry.every((letter) => letter !== null);
}

/** Check the full guess: colour every letter, score a solve, or spend a guess. */
export function submitGuess(state) {
  if (state.screen !== SCREEN_PLAY || state.phase !== PHASE_PLAYING) return;
  if (!entryComplete(state)) {
    state.feedback = 'Finish the word first — every tile needs a letter.';
    state.feedbackKind = 'bad';
    return;
  }
  const guess = state.entry.join('');
  const marks = evaluateGuess(guess, state.word.text);
  state.guesses.push({ letters: guess, marks });
  state.entry = new Array(state.word.length).fill(null);
  state.locked = new Set();
  const placed = marks.filter((mark) => mark === 'good').length;
  const near = marks.filter((mark) => mark === 'near').length;

  if (guess === state.word.text) {
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gain = POINTS_SOLVED
      + POINTS_PER_SECOND_LEFT * Math.ceil(state.secondsLeft)
      + POINTS_PER_STREAK * state.streak;
    state.score += gain;
    state.lastGain = gain;
    state.solved += 1;
    state.feedback = `CASE CRACKED! ${state.word.text} — ${state.word.clueOne.toLowerCase()} AND ${state.word.clueTwo.toLowerCase()}. +${gain} points.`;
    state.feedbackKind = 'good';
    endRound(state, true);
    return;
  }

  state.guessesLeft -= 1;
  state.lastGain = 0;
  if (state.guessesLeft <= 0) {
    state.feedback = `Out of guesses — the agent was ${state.word.text}: ${state.word.clueOne.toLowerCase()} and ${state.word.clueTwo.toLowerCase()}.`;
    state.feedbackKind = 'bad';
    endRound(state, false);
    return;
  }
  state.feedback = `${placed} letter${placed === 1 ? '' : 's'} in place, ${near} in the word but moved — ${state.guessesLeft} ${state.guessesLeft === 1 ? 'guess' : 'guesses'} left.`;
  state.feedbackKind = 'bad';
}

/**
 * Peek: reveal one letter of the answer in its true slot and lock it there.
 * Costs points, once per round — the lifeline when the two clues will not click.
 */
export function peekLetter(state) {
  if (state.screen !== SCREEN_PLAY || state.phase !== PHASE_PLAYING) return false;
  if (state.peekUsed) {
    state.feedback = 'The peek is spent for this round — trust the clues.';
    state.feedbackKind = 'bad';
    return false;
  }
  const open = [];
  for (let i = 0; i < state.entry.length; i += 1) {
    if (state.entry[i] === null) open.push(i);
  }
  if (open.length === 0) return false;
  const at = open[Math.floor(state.random() * open.length)];
  state.entry[at] = state.word.text[at];
  state.locked.add(at);
  state.peekUsed = true;
  state.score = Math.max(0, state.score - POINTS_PEEK);
  state.lastGain = -POINTS_PEEK;
  state.feedback = `Peek: slot ${at + 1} is ${state.word.text[at]}. −${POINTS_PEEK} points.`;
  state.feedbackKind = 'info';
  return true;
}

/** The clock ran out on this round. */
export function timeOut(state) {
  if (state.phase !== PHASE_PLAYING) return;
  state.feedback = `Time's up — the agent was ${state.word.text}: ${state.word.clueOne.toLowerCase()} and ${state.word.clueTwo.toLowerCase()}.`;
  state.feedbackKind = 'bad';
  endRound(state, false);
}

function endRound(state, solved) {
  state.caseFile.push({
    text: state.word.text,
    clueOne: state.word.clueOne,
    clueTwo: state.word.clueTwo,
    solved,
  });
  if (!solved) state.streak = 0;
  state.phase = PHASE_ROUND_DONE;
  state.roundDone = true;
}

/** Move to the next round, or to the game-over screen after the last one. */
export function advanceRound(state) {
  state.roundIndex += 1;
  if (state.roundIndex >= ROUNDS_PER_GAME) {
    state.screen = SCREEN_OVER;
    state.grade = gradeFor(state.solved);
    state.best = Math.max(state.best, state.score);
  } else {
    loadRound(state);
  }
}

/** The clock ticks only while a round is being played. */
export function tick(state, dtSeconds) {
  if (state.screen !== SCREEN_PLAY || state.phase !== PHASE_PLAYING) return;
  state.secondsLeft -= dtSeconds;
  if (state.secondsLeft <= 0) {
    state.secondsLeft = 0;
    timeOut(state);
  }
}

function gradeFor(solved) {
  if (solved >= 8) return 'S';
  if (solved === 7) return 'A';
  if (solved === 6) return 'B';
  if (solved === 5) return 'C';
  return 'D';
}
