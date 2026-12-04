// Every tuning number and colour in one place. The play area is a fixed-width
// column that centres itself, so no rule below depends on the screen size.
export const ROUNDS_PER_GAME = 8;
export const GUESSES_PER_ROUND = 3;
export const ROUND_SECONDS = 60;
export const POINTS_SOLVED = 100;
export const POINTS_PER_SECOND_LEFT = 5;
export const POINTS_PER_STREAK = 10;
export const POINTS_PEEK = 15;
/** How long a round's result shows before the next round begins, in ms. */
export const ROUND_PAUSE_MS = 2600;

export const PALETTE = {
  backdrop: '#101827',
  panel: '#f5efe0',
  panelEdge: '#cbb98d',
  ink: '#1c2433',
  muted: '#5d6b7d',
  tile: '#1c2433',
  tileText: '#f5efe0',
  clue: '#24344d',
  good: '#2e7d4f',
  goodText: '#ffffff',
  near: '#c98f1b',
  nearText: '#1c2433',
  miss: '#3a4556',
  missText: '#c7d0dc',
  peek: '#7a5c00',
  accent: '#d9a441',
  bad: '#b3402f',
  timer: '#d9a441',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'double-agent.best';
