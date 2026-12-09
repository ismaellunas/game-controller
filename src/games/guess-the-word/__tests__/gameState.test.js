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
  reset,
  currentWord,
  DEFAULT_COLORS,
} = require('../gameState');

function baseConfig(overrides = {}) {
  return {
    words: ['apple', 'banana', 'cherry'],
    order: 'sequence',
    roundMinutes: 1,
    ...overrides,
  };
}

test('start sets up playing phase with first word and full timer', () => {
  const state = start(createInitialState(), baseConfig());
  assert.equal(state.phase, 'playing');
  assert.equal(state.roundSeconds, 60);
  assert.equal(state.timeRemaining, 60);
  assert.equal(currentWord(state), 'apple');
});

test('tick decrements timeRemaining and freezes at zero', () => {
  let state = start(createInitialState(), baseConfig({ roundMinutes: 1 / 60 }));
  assert.equal(state.timeRemaining, 1);
  state = tick(state);
  assert.equal(state.timeRemaining, 0);
  assert.equal(state.timerAtZero, true);
  const frozen = tick(state);
  assert.equal(frozen.timeRemaining, 0);
  assert.equal(frozen.timerAtZero, true);
});

test('next advances word and resets timer', () => {
  let state = start(createInitialState(), baseConfig());
  state = tick(state);
  assert.equal(state.timeRemaining, 59);
  state = next(state);
  assert.equal(currentWord(state), 'banana');
  assert.equal(state.timeRemaining, 60);
  assert.equal(state.timerAtZero, false);
});

test('next on last word ends the game', () => {
  let state = start(createInitialState(), baseConfig());
  state = next(state); // banana
  state = next(state); // cherry
  state = next(state); // end
  assert.equal(state.phase, 'ended');
});

test('next is a no-op once ended', () => {
  let state = start(createInitialState(), baseConfig());
  state = next(state);
  state = next(state);
  state = next(state);
  assert.equal(state.phase, 'ended');
  const again = next(state);
  assert.equal(again.phase, 'ended');
  assert.equal(again.currentIndex, state.currentIndex);
});

test('stop pauses and resume continues without changing timeRemaining', () => {
  let state = start(createInitialState(), baseConfig());
  state = tick(state);
  const remaining = state.timeRemaining;
  state = stop(state);
  assert.equal(state.phase, 'paused');
  const stillTicked = tick(state);
  assert.equal(stillTicked.timeRemaining, remaining);
  state = resume(state);
  assert.equal(state.phase, 'playing');
});

test('reset restarts from word 1 with full timer', () => {
  let state = start(createInitialState(), baseConfig());
  state = next(state);
  state = tick(state);
  state = reset(state);
  assert.equal(state.phase, 'playing');
  assert.equal(state.currentIndex, 0);
  assert.equal(currentWord(state), 'apple');
  assert.equal(state.timeRemaining, state.roundSeconds);
});

test('random order shuffles but keeps all words exactly once', () => {
  const state = start(
    createInitialState(),
    baseConfig({ order: 'random', words: ['a', 'b', 'c', 'd', 'e'] })
  );
  assert.equal(state.playOrder.length, 5);
  assert.deepEqual([...state.playOrder].sort(), ['a', 'b', 'c', 'd', 'e']);
});

test('start falls back to default colors when none are provided', () => {
  const state = start(createInitialState(), baseConfig());
  assert.deepEqual(
    {
      wordColor: state.wordColor,
      wordBackground: state.wordBackground,
      timerColor: state.timerColor,
      timerBackground: state.timerBackground,
    },
    DEFAULT_COLORS
  );
});

test('start uses provided colors and carries them through next/reset', () => {
  let state = start(
    createInitialState(),
    baseConfig({
      wordColor: '#111111',
      wordBackground: '#222222',
      timerColor: '#333333',
      timerBackground: '#444444',
    })
  );
  assert.equal(state.wordColor, '#111111');
  assert.equal(state.wordBackground, '#222222');
  assert.equal(state.timerColor, '#333333');
  assert.equal(state.timerBackground, '#444444');

  state = next(state);
  assert.equal(state.wordColor, '#111111');
  state = reset(state);
  assert.equal(state.timerBackground, '#444444');
});
