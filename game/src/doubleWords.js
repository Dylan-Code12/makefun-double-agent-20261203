// The double agents: words with two genuinely different meanings. Every entry
// is one word with two clues, one per meaning — the pair of clues is the whole
// puzzle, and solving it is the "aha" the game is built on. Three tiers by
// length; a game draws two short, three medium and three long words, so the
// words get longer as the rounds go on. All clues are original, written for
// this game, and none of them contains the answer word.
//
// Each entry: [WORD, clue for meaning one, clue for meaning two].
const SHORT = [
  ['BAT', 'A flying mammal', 'You swing it at a ball'],
  ['FAN', 'Someone who cheers for a team', 'It blows cool air around a room'],
  ['BOW', 'A ribbon tied in a neat knot', 'Bend forward to greet someone'],
  ['ROCK', 'A hard stone', 'Loud guitar music'],
  ['WAVE', 'A greeting with your hand', 'It rolls in onto the beach'],
  ['SEAL', 'A sea mammal that claps', 'To close an envelope tight'],
  ['DATE', 'A sweet brown fruit', 'A day on the calendar'],
  ['PARK', 'A green place to play', 'To leave your car'],
  ['BORE', 'To drill a hole', 'A very dull person'],
  ['FINE', 'Feeling well', 'A penalty you must pay'],
  ['LEAF', 'It grows on a tree branch', 'One page of a book'],
  ['NOTE', 'A short written message', 'One single musical sound'],
  ['RING', 'Jewellery worn on a finger', 'The sound of a bell'],
  ['SHIP', 'A large boat', 'To send a parcel away'],
  ['WELL', 'A deep hole dug for water', 'In good health'],
  ['FOOT', 'It wears a shoe', 'Twelve inches long'],
];

const MEDIUM = [
  ['CRANE', 'A tall bird that wades', 'A machine that lifts steel beams'],
  ['COACH', 'A trainer of a sports team', 'A bus for a long trip'],
  ['LIGHT', 'Not heavy at all', 'What a lamp gives off'],
  ['MATCH', 'A stick that bursts into flame', 'A game between two teams'],
  ['NOVEL', 'A long book of fiction', 'New and never seen before'],
  ['ORGAN', 'A body part, like the heart', 'A huge keyboard instrument'],
  ['PITCH', 'To throw a ball', 'How high or low a sound is'],
  ['TRUNK', "An elephant's long nose", 'The storage space in a car'],
  ['CHEST', 'A wooden box for storage', 'The front of your body'],
  ['STALK', 'The stem of a plant', 'To follow someone in secret'],
  ['RULER', 'It measures in centimetres', 'A king or a queen'],
  ['PUPIL', 'A student at school', 'The black centre of your eye'],
  ['POUND', 'A unit of weight', 'To hit something hard'],
];

const LONG = [
  ['LETTER', 'A message sent by post', 'A, B or C'],
  ['SPRING', 'The season after winter', 'A coiled strip of metal'],
  ['STABLE', "A horse's home", 'Steady and not shaky'],
  ['DESERT', 'A dry place of sand', 'To walk out on someone'],
  ['OBJECT', 'A thing you can touch', 'To disagree with a plan'],
  ['CHARGE', 'The price you have to pay', 'To fill a battery'],
  ['SECOND', 'A tiny slice of a minute', 'Coming right after first'],
  ['RECORD', 'A vinyl disc of music', 'To write something down'],
  ['SQUARE', 'A shape with four equal sides', 'An open plaza in a town'],
  ['TICKET', 'You show it to get in', 'A fine handed out by police'],
  ['PRESENT', 'A gift you give someone', 'Happening right now'],
  ['SWALLOW', 'A small bird that darts', 'To gulp food down'],
];

/** Pick words from a tier without repeating, using the game's seeded random. */
function pickFromTier(tier, count, random) {
  const pool = tier.slice();
  const picked = [];
  for (let n = 0; n < count; n += 1) {
    const at = Math.floor(random() * pool.length);
    picked.push(pool.splice(at, 1)[0]);
  }
  return picked;
}

/** The eight words of one game: two short, three medium, three long, in order. */
export function pickGameWords(random) {
  const chosen = [
    ...pickFromTier(SHORT, 2, random),
    ...pickFromTier(MEDIUM, 3, random),
    ...pickFromTier(LONG, 3, random),
  ];
  return chosen.map(([text, clueOne, clueTwo]) => ({ text, clueOne, clueTwo, length: text.length }));
}

/** Every word in the game, for tests: no duplicate words, no clue naming its word. */
export function allWords() {
  return [...SHORT, ...MEDIUM, ...LONG].map(([text, clueOne, clueTwo]) => ({ text, clueOne, clueTwo }));
}
