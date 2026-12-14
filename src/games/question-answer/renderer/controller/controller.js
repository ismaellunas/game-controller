'use strict';

const GAME_ID = 'question-answer';
const channel = (name) => `${GAME_ID}:${name}`;

const backToDashboardBtn = document.getElementById('back-to-dashboard-btn');
const configScreen = document.getElementById('config-screen');
const playScreen = document.getElementById('play-screen');
const loadCsvBtn = document.getElementById('load-csv-btn');
const addQuestionBtn = document.getElementById('add-question-btn');
const csvErrorsEl = document.getElementById('csv-errors');
const questionsListEl = document.getElementById('questions-list');
const roundMinutesInput = document.getElementById('round-minutes');
const themeSelect = document.getElementById('theme-select');
const startBtn = document.getElementById('start-btn');

const progressEl = document.getElementById('progress');
const questionBlock = document.getElementById('question-block');
const questionTextEl = document.getElementById('question-text');
const answerRowEl = document.getElementById('answer-row');
const answerTextEl = document.getElementById('answer-text');
const timerEl = document.getElementById('timer');
const endMessageEl = document.getElementById('end-message');
const stopBtn = document.getElementById('stop-btn');
const showAnswerBtn = document.getElementById('show-answer-btn');
const nextBtn = document.getElementById('next-btn');
const resetBtn = document.getElementById('reset-btn');

let items = [];

function blankItem() {
  return { question: '', answer: '' };
}

function isItemValid(it) {
  return Boolean(it.question.trim() && it.answer.trim());
}

function updateStartButton() {
  startBtn.disabled = items.length === 0 || !items.every(isItemValid);
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function buildQuestionRow(it, index) {
  const row = document.createElement('div');
  row.className = 'question-row';

  const num = document.createElement('div');
  num.className = 'question-number';
  num.textContent = `#${index + 1}`;

  const questionInput = document.createElement('textarea');
  questionInput.className = 'question-text';
  questionInput.rows = 2;
  questionInput.placeholder = 'Question text';
  questionInput.value = it.question;
  questionInput.addEventListener('input', () => {
    it.question = questionInput.value;
    updateStartButton();
  });

  const answerInput = document.createElement('textarea');
  answerInput.className = 'answer-text-input';
  answerInput.rows = 2;
  answerInput.placeholder = 'Answer text';
  answerInput.value = it.answer;
  answerInput.addEventListener('input', () => {
    it.answer = answerInput.value;
    updateStartButton();
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'delete-row-btn';
  deleteBtn.textContent = '✕';
  deleteBtn.addEventListener('click', () => {
    items.splice(index, 1);
    renderQuestionsTable();
  });

  row.appendChild(num);
  row.appendChild(questionInput);
  row.appendChild(answerInput);
  row.appendChild(deleteBtn);
  return row;
}

function renderQuestionsTable() {
  questionsListEl.innerHTML = '';
  items.forEach((it, index) => {
    questionsListEl.appendChild(buildQuestionRow(it, index));
  });
  updateStartButton();
}

function showCsvErrors(errors) {
  csvErrorsEl.innerHTML = '';
  errors.forEach((message) => {
    const li = document.createElement('li');
    li.textContent = message;
    csvErrorsEl.appendChild(li);
  });
  csvErrorsEl.classList.toggle('hidden', errors.length === 0);
}

addQuestionBtn.addEventListener('click', () => {
  items.push(blankItem());
  renderQuestionsTable();
});

loadCsvBtn.addEventListener('click', async () => {
  const result = await window.ipcBridge.invoke(channel('load-csv'));
  if (result.canceled) return;
  showCsvErrors(result.errors || []);
  if (result.items && result.items.length > 0) {
    items = result.items.map((it) => ({ ...it }));
    renderQuestionsTable();
  }
});

backToDashboardBtn.addEventListener('click', () => {
  window.ipcBridge.invoke('dashboard:back-to-dashboard');
});

async function init() {
  const config = await window.ipcBridge.invoke(channel('get-initial-config'));
  items =
    config.items && config.items.length > 0 ? config.items.map((it) => ({ ...it })) : [blankItem()];
  roundMinutesInput.value = config.roundMinutes || 1;
  const orderRadio = document.querySelector(
    `input[name="order"][value="${config.order || 'sequence'}"]`
  );
  if (orderRadio) orderRadio.checked = true;
  const revealModeRadio = document.querySelector(
    `input[name="reveal-mode"][value="${config.revealMode || 'manual'}"]`
  );
  if (revealModeRadio) revealModeRadio.checked = true;
  themeSelect.value = config.theme || 'ocean-breeze';
  renderQuestionsTable();
}

startBtn.addEventListener('click', async () => {
  if (startBtn.disabled) return;
  const order = document.querySelector('input[name="order"]:checked').value;
  const revealMode = document.querySelector('input[name="reveal-mode"]:checked').value;
  const roundMinutes = parseFloat(roundMinutesInput.value) || 1;
  const theme = themeSelect.value;
  await window.ipcBridge.invoke(channel('start-game'), {
    items: items.map((it) => ({ ...it })),
    order,
    roundMinutes,
    theme,
    revealMode,
  });
});

stopBtn.addEventListener('click', () => {
  if (stopBtn.textContent === 'Resume') {
    window.ipcBridge.invoke(channel('resume-game'));
  } else {
    window.ipcBridge.invoke(channel('stop-game'));
  }
});

showAnswerBtn.addEventListener('click', () => {
  window.ipcBridge.invoke(channel('show-answer'));
});

nextBtn.addEventListener('click', () => {
  window.ipcBridge.invoke(channel('next-question'));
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
    state.phase === 'ended' ? '' : `Question ${state.currentIndex + 1} of ${total}`;

  // The button is only a manual override when reveal is timer-driven — in
  // that mode the answer shows itself, so there's nothing left to trigger.
  showAnswerBtn.classList.toggle('hidden', state.revealMode === 'timer');

  if (state.phase === 'ended') {
    questionBlock.classList.add('hidden');
    endMessageEl.classList.remove('hidden');
    nextBtn.disabled = true;
    stopBtn.disabled = true;
    showAnswerBtn.disabled = true;
  } else {
    questionBlock.classList.remove('hidden');
    endMessageEl.classList.add('hidden');

    const it = state.item || {};
    questionTextEl.textContent = it.question || '';
    if (state.answerRevealed) {
      answerTextEl.textContent = it.answer || '';
      answerRowEl.classList.add('revealed');
    } else {
      answerTextEl.textContent = 'Hidden until revealed';
      answerRowEl.classList.remove('revealed');
    }

    timerEl.textContent = formatTime(state.timeRemaining);
    timerEl.classList.toggle('zero', state.timerAtZero);

    nextBtn.disabled = false;
    stopBtn.disabled = false;
    stopBtn.textContent = state.phase === 'paused' ? 'Resume' : 'Stop';
    showAnswerBtn.disabled = state.answerRevealed;
  }
}

window.ipcBridge.on(channel('state-update'), render);
init();
