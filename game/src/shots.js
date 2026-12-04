// The screenshot scenes behind ?shot=start|play|end. Each one drives the real
// state machine from a fresh game with a fixed seed, so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { advanceRound, evaluateGuess, peekLetter, startGame, submitGuess, typeLetter } from './state.js';

/**
 * Set `game` to the named scene (start, play or end; any other name is start)
 * and return the state for the renderer to draw.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'end') {
    // Title screen, with a best score to show.
    game.best = 1240;
    return game;
  }

  startGame(game);
  if (name === 'play') {
    // Round one cracked, round two in progress: one wrong guess on the board
    // with its green/amber feedback, a peek locking one letter gold, and the
    // next guess half typed — the shot shows the clues, the feedback colours
    // and the keyboard at once.
    solveRound(game);
    advanceRound(game);
    game.secondsLeft = 41;
    const word = game.word;
    const wrong = wrongGuessFor(word.text);
    for (const letter of wrong) typeLetter(game, letter);
    submitGuess(game);
    peekLetter(game);
    typeLetter(game, word.text[0]);
    if (word.length > 1) typeLetter(game, word.text[1]);
    // The feedback line says what the wrong guess actually earned, counted
    // from its real verdicts — never a hardcoded count.
    const marks = evaluateGuess(wrong, word.text);
    const placed = marks.filter((mark) => mark === 'good').length;
    const near = marks.filter((mark) => mark === 'near').length;
    game.feedback = `${placed} letter${placed === 1 ? '' : 's'} in place, ${near} in the word but moved — 2 guesses left.`;
    game.feedbackKind = 'bad';
    return game;
  }

  // End: six cases cracked, two lost, so the game-over screen shows a real
  // finished game with its score, streak, grade and the full case file.
  for (let round = 0; round < 8; round += 1) {
    if (round === 2 || round === 5) {
      const word = game.word;
      for (let g = 0; g < 3; g += 1) {
        for (const letter of wrongGuessFor(word.text)) typeLetter(game, letter);
        submitGuess(game);
      }
    } else {
      solveRound(game);
    }
    advanceRound(game);
  }
  return game;
}

/** Type the whole answer and check it: a clean solve of the current round. */
function solveRound(game) {
  for (const letter of game.word.text) typeLetter(game, letter);
  submitGuess(game);
}

/**
 * A wrong guess that still teaches: the answer's first letter moved to the
 * second slot, the rest filled with letters that are not in the answer, so
 * the feedback row shows one amber tile among grey ones.
 */
function wrongGuessFor(answer) {
  const filler = 'QZXJKV'.split('');
  const guess = new Array(answer.length).fill(null);
  guess[1] = answer[0];
  let f = 0;
  for (let i = 0; i < guess.length; i += 1) {
    if (guess[i] !== null) continue;
    while (answer.includes(filler[f % filler.length])) f += 1;
    guess[i] = filler[f % filler.length];
    f += 1;
  }
  return guess.join('');
}
