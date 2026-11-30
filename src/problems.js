// Fixed problem set for v1. Every answer must be unique so each tile has
// exactly one matching segment.
const PAIRS = [
  [3, 4],
  [6, 7],
  [8, 5],
  [9, 3],
  [7, 7],
  [4, 8],
  [6, 6],
  [9, 8],
];

export const PROBLEMS = PAIRS.map(([a, b]) => ({
  text: `${a} × ${b}`,
  answer: a * b,
}));
