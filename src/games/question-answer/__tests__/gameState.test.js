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
  currentItem,
} = require('../gameState');

function item(overrides = {}) {
  return { question: 'What is 2 + 2?', answer: '4', ...overrides };
}

function baseConfig(overrides = {}) {
  return {
    items: [item(), item({ question: 'Capital of France?', answer: 'Paris' })],
    order: 'sequence',
    roundMinutes: 1,
    theme: 'ocean-breeze',
    revealMode: 'manual',
    ...overrides,
  };
}

test('start sets up playing phase with first item and full timer', () => {
  const state = start(createInitialState(), baseConfig());
  assert.equal(state.phase, 'playing');
  assert.equal(state.timeRemaining, 60);
  assert.equal(currentItem(state).question, 'What is 2 + 2?');
  assert.equal(state.answerRevealed, false);
});

test('start falls back to manual reveal mode for an unrecognized value', () => {
  const state = start(createInitialState(), baseConfig({ revealMode: 'bogus' }));
  assert.equal(state.revealMode, 'manual');
});

test('in manual mode, tick freezes at zero without revealing the answer', () => {
  let state = start(createInitialState(), baseConfig({ roundMinutes: 1 / 60, revealMode: 'manual' }));
  state = tick(state);
  assert.equal(state.timeRemaining, 0);
  assert.equal(state.timerAtZero, true);
  assert.equal(state.answerRevealed, false);
  const frozen = tick(state);
  assert.equal(frozen.timeRemaining, 0);
  assert.equal(frozen.answerRevealed, false);
});

test('in timer mode, tick reveals the answer the moment it hits zero', () => {
  let state = start(createInitialState(), baseConfig({ roundMinutes: 1 / 60, revealMode: 'timer' }));
  state = tick(state);
  assert.equal(state.timerAtZero, true);
  assert.equal(state.answerRevealed, true);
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

test('next advances item, resets timer, and clears the reveal', () => {
  let state = start(createInitialState(), baseConfig());
  state = showAnswer(state);
  state = next(state);
  assert.equal(currentItem(state).question, 'Capital of France?');
  assert.equal(state.timeRemaining, 60);
  assert.equal(state.answerRevealed, false);
  assert.equal(state.phase, 'playing');
});

test('next on last item ends the game', () => {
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

test('reset restarts from item 1 and clears the reveal', () => {
  let state = start(createInitialState(), baseConfig());
  state = next(state);
  state = showAnswer(state);
  state = reset(state);
  assert.equal(state.phase, 'playing');
  assert.equal(state.currentIndex, 0);
  assert.equal(state.answerRevealed, false);
  assert.equal(currentItem(state).question, 'What is 2 + 2?');
});

test('random order shuffles but keeps every item exactly once', () => {
  const items = [item({ question: 'Q1' }), item({ question: 'Q2' }), item({ question: 'Q3' }), item({ question: 'Q4' })];
  const state = start(createInitialState(), baseConfig({ order: 'random', items }));
  assert.equal(state.playOrder.length, 4);
  assert.deepEqual(
    state.playOrder.map((entry) => entry.question).sort(),
    ['Q1', 'Q2', 'Q3', 'Q4']
  );
});
