'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createInitialState,
  start,
  tick,
  next,
  stop,
  resume,
  showAnswer,
  reset,
  currentQuestion,
} = require('../gameState');

function q(overrides = {}) {
  return {
    question: 'What is 2 + 2?',
    optionA: '3',
    optionB: '4',
    optionC: '5',
    correctAnswer: 'B',
    ...overrides,
  };
}

function baseConfig(overrides = {}) {
  return {
    questions: [q(), q({ question: 'Capital of France?', optionA: 'Paris', optionB: 'Rome', optionC: 'Berlin', correctAnswer: 'A' })],
    order: 'sequence',
    roundMinutes: 1,
    theme: 'ocean-breeze',
    ...overrides,
  };
}

test('start sets up playing phase with first question and full timer', () => {
  const state = start(createInitialState(), baseConfig());
  assert.equal(state.phase, 'playing');
  assert.equal(state.timeRemaining, 60);
  assert.equal(currentQuestion(state).question, 'What is 2 + 2?');
  assert.equal(state.answerRevealed, false);
});

test('tick decrements timeRemaining and freezes at zero', () => {
  let state = start(createInitialState(), baseConfig({ roundMinutes: 1 / 60 }));
  state = tick(state);
  assert.equal(state.timeRemaining, 0);
  assert.equal(state.timerAtZero, true);
  const frozen = tick(state);
  assert.equal(frozen.timeRemaining, 0);
});

test('showAnswer reveals the answer and pauses an in-progress timer', () => {
  let state = start(createInitialState(), baseConfig());
  state = showAnswer(state);
  assert.equal(state.answerRevealed, true);
  assert.equal(state.phase, 'paused');

  const ticked = tick(state);
  assert.equal(ticked.timeRemaining, state.timeRemaining, 'timer should not advance while paused');
});

test('showAnswer while already paused keeps it paused and just reveals', () => {
  let state = start(createInitialState(), baseConfig());
  state = stop(state);
  state = showAnswer(state);
  assert.equal(state.phase, 'paused');
  assert.equal(state.answerRevealed, true);
});

test('next advances question, resets timer, and clears the reveal', () => {
  let state = start(createInitialState(), baseConfig());
  state = showAnswer(state);
  state = next(state);
  assert.equal(currentQuestion(state).question, 'Capital of France?');
  assert.equal(state.timeRemaining, 60);
  assert.equal(state.answerRevealed, false);
  assert.equal(state.phase, 'playing');
});

test('next on last question ends the game', () => {
  let state = start(createInitialState(), baseConfig());
  state = next(state);
  state = next(state);
  assert.equal(state.phase, 'ended');
});

test('resume continues after a manual stop', () => {
  let state = start(createInitialState(), baseConfig());
  state = stop(state);
  assert.equal(state.phase, 'paused');
  state = resume(state);
  assert.equal(state.phase, 'playing');
});

test('reset restarts from question 1 and clears the reveal', () => {
  let state = start(createInitialState(), baseConfig());
  state = next(state);
  state = showAnswer(state);
  state = reset(state);
  assert.equal(state.phase, 'playing');
  assert.equal(state.currentIndex, 0);
  assert.equal(state.answerRevealed, false);
  assert.equal(currentQuestion(state).question, 'What is 2 + 2?');
});

test('random order shuffles but keeps every question exactly once', () => {
  const questions = [q({ question: 'Q1' }), q({ question: 'Q2' }), q({ question: 'Q3' }), q({ question: 'Q4' })];
  const state = start(createInitialState(), baseConfig({ order: 'random', questions }));
  assert.equal(state.playOrder.length, 4);
  assert.deepEqual(
    state.playOrder.map((item) => item.question).sort(),
    ['Q1', 'Q2', 'Q3', 'Q4']
  );
});
