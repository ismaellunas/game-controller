'use strict';

const GAME_ID = 'question-answer';
const channel = (name) => `${GAME_ID}:${name}`;

const waitingEl = document.getElementById('waiting');
const playEl = document.getElementById('play');
const endedEl = document.getElementById('ended');
const pausedBadge = document.getElementById('paused-badge');
const timerEl = document.getElementById('timer');
const questionTextEl = document.getElementById('question-text');
const answerCardEl = document.getElementById('answer-card');
const answerTextEl = document.getElementById('answer-text');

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

  const it = state.item || {};
  questionTextEl.textContent = it.question || '';
  if (state.answerRevealed) {
    answerTextEl.textContent = it.answer || '';
    answerCardEl.classList.add('revealed');
  } else {
    answerTextEl.textContent = 'Hidden for now…';
    answerCardEl.classList.remove('revealed');
  }

  timerEl.textContent = formatTime(state.timeRemaining);
  timerEl.classList.toggle('zero', state.timerAtZero);
}

window.ipcBridge.on(channel('state-update'), render);
