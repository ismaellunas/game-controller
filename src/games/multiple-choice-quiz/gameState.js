'use strict';

function shuffle(array) {
  const result = array.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function buildPlayOrder(questions, order) {
  return order === 'random' ? shuffle(questions) : questions.slice();
}

const DEFAULT_THEME = 'ocean-breeze';

function createInitialState() {
  return {
    phase: 'config',
    questions: [],
    order: 'sequence',
    roundSeconds: 60,
    theme: DEFAULT_THEME,
    playOrder: [],
    currentIndex: 0,
    timeRemaining: 0,
    timerAtZero: false,
    answerRevealed: false,
  };
}

function start(state, config) {
  const { questions, order, roundMinutes, theme } = config;
  const roundSeconds = Math.max(1, Math.round(roundMinutes * 60));
  const playOrder = buildPlayOrder(questions, order);
  return {
    phase: 'playing',
    questions: questions.slice(),
    order,
    roundSeconds,
    theme: theme || DEFAULT_THEME,
    playOrder,
    currentIndex: 0,
    timeRemaining: roundSeconds,
    timerAtZero: false,
    answerRevealed: false,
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
  const playOrder = buildPlayOrder(state.questions, state.order);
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

function currentQuestion(state) {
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
  currentQuestion,
  shuffle,
  DEFAULT_THEME,
};
