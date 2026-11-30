function randomInteger() {
  return Math.ceil(Math.random()*10)
}

const NUM_PROBLEMS = 9

const PAIRS = [...Array(NUM_PROBLEMS).keys()].map(_ => [randomInteger(), randomInteger()])

export const PROBLEMS = PAIRS.map(([a, b]) => ({
  text: `${a} × ${b}`,
  answer: a * b,
}));
