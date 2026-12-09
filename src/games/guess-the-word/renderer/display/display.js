'use strict';

const GAME_ID = 'guess-the-word';
const channel = (name) => `${GAME_ID}:${name}`;

const waitingEl = document.getElementById('waiting');
const playEl = document.getElementById('play');
const endedEl = document.getElementById('ended');
const wordZoneEl = document.getElementById('word-zone');
const wordEl = document.getElementById('word');
const timerZoneEl = document.getElementById('timer-zone');
const timerEl = document.getElementById('timer');
const pausedBadge = document.getElementById('paused-badge');

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function show(el) {
  [waitingEl, playEl, endedEl].forEach((e) => e.classList.add('hidden'));
  el.classList.remove('hidden');
}

function render(state) {
  if (state.phase === 'config') {
    show(waitingEl);
    return;
  }
  if (state.phase === 'ended') {
    show(endedEl);
    return;
  }
  show(playEl);
  wordEl.textContent = state.word || '';
  wordEl.style.color = state.wordColor;
  wordZoneEl.style.background = state.wordBackground;
  timerEl.textContent = formatTime(state.timeRemaining);
  timerEl.style.color = state.timerAtZero ? '#ff5c5c' : state.timerColor;
  timerZoneEl.style.background = state.timerBackground;
  timerZoneEl.style.borderTopColor = state.timerColor;
  timerEl.classList.toggle('zero', state.timerAtZero);
  pausedBadge.classList.toggle('hidden', state.phase !== 'paused');
}

window.ipcBridge.on(channel('state-update'), render);
