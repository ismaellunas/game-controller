'use strict';

function shuffle(array) {
  const result = array.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function buildPlayOrder(words, order) {
  return order === 'random' ? shuffle(words) : words.slice();
}

const DEFAULT_COLORS = {
  wordColor: '#ffffff',
  wordBackground: '#000000',
  timerColor: '#e8b84b',
  timerBackground: '#15120c',
};

function createInitialState() {
  return {
    phase: 'config',
    words: [],
    order: 'sequence',
    roundSeconds: 60,
    playOrder: [],
    currentIndex: 0,
    timeRemaining: 0,
    timerAtZero: false,
    ...DEFAULT_COLORS,
  };
}

function start(state, config) {
  const { words, order, roundMinutes } = config;
  const roundSeconds = Math.max(1, Math.round(roundMinutes * 60));
  const playOrder = buildPlayOrder(words, order);
  return {
    phase: 'playing',
    words: words.slice(),
    order,
    roundSeconds,
    playOrder,
    currentIndex: 0,
    timeRemaining: roundSeconds,
    timerAtZero: false,
    wordColor: config.wordColor || DEFAULT_COLORS.wordColor,
    wordBackground: config.wordBackground || DEFAULT_COLORS.wordBackground,
    timerColor: config.timerColor || DEFAULT_COLORS.timerColor,
    timerBackground: config.timerBackground || DEFAULT_COLORS.timerBackground,
  };
}

function tick(state) {
  if (state.phase !== 'playing' || state.timerAtZero) return state;
  const timeRemaining = state.timeRemaining - 1;
  if (timeRemaining <= 0) {
    return { ...state, timeRemaining: 0, timerAtZero: true };
  }
  return { ...state, timeRemaining };
}

function next(state) {
  if (state.phase === 'ended' || state.phase === 'config') return state;
  const nextIndex = state.currentIndex + 1;
  if (nextIndex >= state.playOrder.length) {
    return { ...state, phase: 'ended', timerAtZero: false };
  }
  return {
    ...state,
    phase: 'playing',
    currentIndex: nextIndex,
    timeRemaining: state.roundSeconds,
    timerAtZero: false,
  };
}

function stop(state) {
  if (state.phase !== 'playing') return state;
  return { ...state, phase: 'paused' };
}

function resume(state) {
  if (state.phase !== 'paused') return state;
  return { ...state, phase: 'playing' };
}

function reset(state) {
  if (state.phase === 'config') return state;
  const playOrder = buildPlayOrder(state.words, state.order);
  return {
    ...state,
    phase: 'playing',
    playOrder,
    currentIndex: 0,
    timeRemaining: state.roundSeconds,
    timerAtZero: false,
  };
}

function currentWord(state) {
  return state.playOrder[state.currentIndex] || null;
}

module.exports = {
  createInitialState,
  start,
  tick,
  next,
  stop,
  resume,
  reset,
  currentWord,
  shuffle,
  DEFAULT_COLORS,
};
