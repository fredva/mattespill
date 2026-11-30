// Number of bricks and answer tiles in each mode.
const NUM_PROBLEMS = 9;

function randomInteger() {
  return Math.floor(Math.random() * 10) + 1;
}

function addition() {
  const a = randomInteger();
  const b = randomInteger();
  return { text: `${a} + ${b}`, answer: a + b };
}

function subtraction() {
  const a = randomInteger();
  const b = randomInteger();
  const larger = Math.max(a, b);
  const smaller = Math.min(a, b);
  return { text: `${larger} − ${smaller}`, answer: larger - smaller };
}

function multiplication() {
  const a = randomInteger();
  const b = randomInteger();
  return { text: `${a} x ${b}`, answer: a * b };
}

function division() {
  // Work backwards from the answer so every division is exact.
  const answer = randomInteger();
  const divisor = randomInteger();
  return { text: `${answer * divisor} ÷ ${divisor}`, answer };
}

const mixedOperations = [addition, subtraction, division];

function mix(index) {
  const generate = mixedOperations[index % mixedOperations.length];
  return generate();
}

function generateSet(generate) {
  return Array.from({ length: NUM_PROBLEMS }, (_, index) => generate(index));
}

// This runs once when the module loads. Each round reads an existing set.
export const PROBLEM_SETS = {
  addition: generateSet(addition),
  subtraction: generateSet(subtraction),
  multiplication: generateSet(multiplication),
  division: generateSet(division),
  mix: generateSet(mix),
};
