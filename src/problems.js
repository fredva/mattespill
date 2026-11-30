// Number of bricks and answer tiles in each mode.
const NUM_PROBLEMS = 9;

function randomInteger(max) {
  return Math.floor(Math.random() * max) + 1;
}

function addition(max) {
  const a = randomInteger(max);
  const b = randomInteger(max);
  return { text: `${a} + ${b}`, answer: a + b };
}

function subtraction(max) {
  const a = randomInteger(max);
  const b = randomInteger(max);
  const larger = Math.max(a, b);
  const smaller = Math.min(a, b);
  return { text: `${larger} − ${smaller}`, answer: larger - smaller };
}

function multiplication(max) {
  const a = randomInteger(max);
  const b = randomInteger(max);
  return { text: `${a} x ${b}`, answer: a * b };
}

function division(max) {
  // Work backwards from the answer so every division is exact.
  const answer = randomInteger(max);
  const divisor = randomInteger(max);
  return { text: `${answer * divisor} ÷ ${divisor}`, answer };
}

const mixedOperations = [addition, subtraction, division];

function mix(max, index) {
  const generate = mixedOperations[index % mixedOperations.length];
  return generate(max);
}

function generateSet(generate, max) {
  return Array.from({ length: NUM_PROBLEMS }, (_, index) => generate(max, index));
}

function generateProblemSets(max) {
  return {
    addition: generateSet(addition, max),
    subtraction: generateSet(subtraction, max),
    multiplication: generateSet(multiplication, max),
    division: generateSet(division, max),
    mix: generateSet(mix, max),
  };
}

// This runs once when the module loads. Each round reads an existing set.
export const PROBLEM_SETS = {
  normal: generateProblemSets(10),
  easy: generateProblemSets(5),
};
