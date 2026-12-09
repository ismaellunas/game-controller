'use strict';

const GAME_ID = 'guess-the-word';
const channel = (name) => `${GAME_ID}:${name}`;

const backToDashboardBtn = document.getElementById('back-to-dashboard-btn');
const configScreen = document.getElementById('config-screen');
const playScreen = document.getElementById('play-screen');
const wordsInput = document.getElementById('words');
const roundMinutesInput = document.getElementById('round-minutes');
const wordColorInput = document.getElementById('word-color');
const wordBackgroundInput = document.getElementById('word-background');
const timerColorInput = document.getElementById('timer-color');
const timerBackgroundInput = document.getElementById('timer-background');
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const nextBtn = document.getElementById('next-btn');
const resetBtn = document.getElementById('reset-btn');
const wordEl = document.getElementById('word');
const timerEl = document.getElementById('timer');
const progressEl = document.getElementById('progress');
const endMessageEl = document.getElementById('end-message');

function parseWords() {
  return wordsInput.value
    .split('\n')
    .map((w) => w.trim())
    .filter(Boolean);
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function updateStartButton() {
  startBtn.disabled = parseWords().length === 0;
}

wordsInput.addEventListener('input', updateStartButton);

backToDashboardBtn.addEventListener('click', () => {
  window.ipcBridge.invoke('dashboard:back-to-dashboard');
});

async function init() {
  const config = await window.ipcBridge.invoke(channel('get-initial-config'));
  wordsInput.value = (config.words || []).join('\n');
  roundMinutesInput.value = config.roundMinutes || 1;
  const orderRadio = document.querySelector(
    `input[name="order"][value="${config.order || 'sequence'}"]`
  );
  if (orderRadio) orderRadio.checked = true;
  wordColorInput.value = config.wordColor || '#ffffff';
  wordBackgroundInput.value = config.wordBackground || '#000000';
  timerColorInput.value = config.timerColor || '#e8b84b';
  timerBackgroundInput.value = config.timerBackground || '#15120c';
  updateStartButton();
}

startBtn.addEventListener('click', async () => {
  const words = parseWords();
  if (words.length === 0) return;
  const order = document.querySelector('input[name="order"]:checked').value;
  const roundMinutes = parseFloat(roundMinutesInput.value) || 1;
  await window.ipcBridge.invoke(channel('start-game'), {
    words,
    order,
    roundMinutes,
    wordColor: wordColorInput.value,
    wordBackground: wordBackgroundInput.value,
    timerColor: timerColorInput.value,
    timerBackground: timerBackgroundInput.value,
  });
});

stopBtn.addEventListener('click', () => {
  if (stopBtn.textContent === 'Resume') {
    window.ipcBridge.invoke(channel('resume-game'));
  } else {
    window.ipcBridge.invoke(channel('stop-game'));
  }
});

nextBtn.addEventListener('click', () => {
  window.ipcBridge.invoke(channel('next-word'));
});

resetBtn.addEventListener('click', () => {
  window.ipcBridge.invoke(channel('reset-game'));
});

function render(state) {
  if (state.phase === 'config') return;

  configScreen.classList.add('hidden');
  playScreen.classList.remove('hidden');

  const total = state.playOrder.length;
  progressEl.textContent =
    state.phase === 'ended' ? '' : `Word ${state.currentIndex + 1} of ${total}`;

  if (state.phase === 'ended') {
    wordEl.classList.add('hidden');
    timerEl.classList.add('hidden');
    endMessageEl.classList.remove('hidden');
    nextBtn.disabled = true;
    stopBtn.disabled = true;
  } else {
    wordEl.classList.remove('hidden');
    timerEl.classList.remove('hidden');
    endMessageEl.classList.add('hidden');
    wordEl.textContent = state.word || '';
    timerEl.textContent = formatTime(state.timeRemaining);
    timerEl.classList.toggle('zero', state.timerAtZero);
    nextBtn.disabled = false;
    stopBtn.disabled = false;
    stopBtn.textContent = state.phase === 'paused' ? 'Resume' : 'Stop';
  }
}

window.ipcBridge.on(channel('state-update'), render);
init();
