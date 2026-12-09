'use strict';

const GAME_ID = 'multiple-choice-quiz';
const channel = (name) => `${GAME_ID}:${name}`;

const waitingEl = document.getElementById('waiting');
const playEl = document.getElementById('play');
const endedEl = document.getElementById('ended');
const pausedBadge = document.getElementById('paused-badge');
const timerEl = document.getElementById('timer');
const questionTextEl = document.getElementById('question-text');

const optionCards = {
  A: document.getElementById('option-a-card'),
  B: document.getElementById('option-b-card'),
  C: document.getElementById('option-c-card'),
};
const optionTexts = {
  A: document.getElementById('option-a-text'),
  B: document.getElementById('option-b-text'),
  C: document.getElementById('option-c-text'),
};

let currentTheme = null;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function show(el) {
  [waitingEl, playEl, endedEl].forEach((e) => e.classList.add('hidden'));
  el.classList.remove('hidden');
}

function applyTheme(theme) {
  if (theme === currentTheme) return;
  if (currentTheme) document.body.classList.remove(`theme-${currentTheme}`);
  document.body.classList.add(`theme-${theme}`);
  currentTheme = theme;
}

function render(state) {
  applyTheme(state.theme);

  if (state.phase === 'config') {
    show(waitingEl);
    return;
  }
  if (state.phase === 'ended') {
    show(endedEl);
    return;
  }

  show(playEl);
  pausedBadge.classList.toggle('hidden', state.phase !== 'paused');

  const q = state.question || {};
  questionTextEl.textContent = q.question || '';
  optionTexts.A.textContent = q.optionA || '';
  optionTexts.B.textContent = q.optionB || '';
  optionTexts.C.textContent = q.optionC || '';

  Object.values(optionCards).forEach((card) => card.classList.remove('correct', 'dimmed'));
  if (state.answerRevealed && q.correctAnswer) {
    Object.entries(optionCards).forEach(([letter, card]) => {
      card.classList.add(letter === q.correctAnswer ? 'correct' : 'dimmed');
    });
  }

  timerEl.textContent = formatTime(state.timeRemaining);
  timerEl.classList.toggle('zero', state.timerAtZero);
}

window.ipcBridge.on(channel('state-update'), render);
