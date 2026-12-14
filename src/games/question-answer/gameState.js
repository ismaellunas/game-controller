'use strict';

function shuffle(array) {
  const result = array.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function buildPlayOrder(items, order) {
  return order === 'random' ? shuffle(items) : items.slice();
}

const DEFAULT_THEME = 'ocean-breeze';
const REVEAL_MODES = ['timer', 'manual'];
const DEFAULT_REVEAL_MODE = 'manual';

function createInitialState() {
  return {
    phase: 'config',
    items: [],
    order: 'sequence',
    roundSeconds: 60,
    theme: DEFAULT_THEME,
    revealMode: DEFAULT_REVEAL_MODE,
    playOrder: [],
    currentIndex: 0,
    timeRemaining: 0,
    timerAtZero: false,
    answerRevealed: false,
  };
}

function start(state, config) {
  const { items, order, roundMinutes, theme, revealMode } = config;
  const roundSeconds = Math.max(1, Math.round(roundMinutes * 60));
  const playOrder = buildPlayOrder(items, order);
  return {
    phase: 'playing',
    items: items.slice(),
    order,
    roundSeconds,
    theme: theme || DEFAULT_THEME,
    revealMode: REVEAL_MODES.includes(revealMode) ? revealMode : DEFAULT_REVEAL_MODE,
    playOrder,
    currentIndex: 0,
    timeRemaining: roundSeconds,
    timerAtZero: false,
    answerRevealed: false,
  };
}

// In 'timer' mode the answer reveals itself the moment the countdown hits
// zero; in 'manual' mode it never auto-reveals — the host decides when.
function tick(state) {
  if (state.phase !== 'playing' || state.timerAtZero) return state;
  const timeRemaining = state.timeRemaining - 1;
  if (timeRemaining <= 0) {
    return {
      ...state,
      timeRemaining: 0,
      timerAtZero: true,
      answerRevealed: state.answerRevealed || state.revealMode === 'timer',
    };
  }
  return { ...state, timeRemaining };
}

function next(state) {
  if (state.phase === 'ended' || state.phase === 'config') return state;
  const nextIndex = state.currentIndex + 1;
  if (nextIndex >= state.playOrder.length) {
    return { ...state, phase: 'ended', timerAtZero: false, answerRevealed: false };
  }
  return {
    ...state,
    phase: 'playing',
    currentIndex: nextIndex,
    timeRemaining: state.roundSeconds,
    timerAtZero: false,
    answerRevealed: false,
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

function showAnswer(state) {
  if (state.phase !== 'playing' && state.phase !== 'paused') return state;
  return {
    ...state,
    phase: state.phase === 'playing' ? 'paused' : state.phase,
    answerRevealed: true,
  };
}

function reset(state) {
  if (state.phase === 'config') return state;
  const playOrder = buildPlayOrder(state.items, state.order);
  return {
    ...state,
    phase: 'playing',
    playOrder,
    currentIndex: 0,
    timeRemaining: state.roundSeconds,
    timerAtZero: false,
    answerRevealed: false,
  };
}

function currentItem(state) {
  return state.playOrder[state.currentIndex] || null;
}

module.exports = {
  createInitialState,
  start,
  tick,
  next,
  stop,
  resume,
  showAnswer,
  reset,
  currentItem,
  shuffle,
  DEFAULT_THEME,
  REVEAL_MODES,
  DEFAULT_REVEAL_MODE,
};
