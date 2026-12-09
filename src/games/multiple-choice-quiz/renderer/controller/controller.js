'use strict';

const GAME_ID = 'multiple-choice-quiz';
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
const optionAEl = document.getElementById('option-a');
const optionBEl = document.getElementById('option-b');
const optionCEl = document.getElementById('option-c');
const timerEl = document.getElementById('timer');
const endMessageEl = document.getElementById('end-message');
const stopBtn = document.getElementById('stop-btn');
const showAnswerBtn = document.getElementById('show-answer-btn');
const nextBtn = document.getElementById('next-btn');
const resetBtn = document.getElementById('reset-btn');

let questions = [];

function blankQuestion() {
  return { question: '', optionA: '', optionB: '', optionC: '', correctAnswer: '' };
}

function isQuestionValid(q) {
  return Boolean(
    q.question.trim() && q.optionA.trim() && q.optionB.trim() && q.optionC.trim() && q.correctAnswer
  );
}

function updateStartButton() {
  startBtn.disabled = questions.length === 0 || !questions.every(isQuestionValid);
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function buildQuestionRow(q, index) {
  const row = document.createElement('div');
  row.className = 'question-row';

  const num = document.createElement('div');
  num.className = 'question-number';
  num.textContent = `#${index + 1}`;

  const questionInput = document.createElement('textarea');
  questionInput.className = 'question-text';
  questionInput.rows = 2;
  questionInput.placeholder = 'Question text';
  questionInput.value = q.question;
  questionInput.addEventListener('input', () => {
    q.question = questionInput.value;
    updateStartButton();
  });

  const optionsWrap = document.createElement('div');
  optionsWrap.className = 'options-wrap';

  const correctSelect = document.createElement('select');
  correctSelect.className = 'correct-answer-select';
  const blankOpt = document.createElement('option');
  blankOpt.value = '';
  blankOpt.textContent = 'Correct?';
  correctSelect.appendChild(blankOpt);

  [
    { key: 'optionA', label: 'A' },
    { key: 'optionB', label: 'B' },
    { key: 'optionC', label: 'C' },
  ].forEach(({ key, label }) => {
    const field = document.createElement('div');
    field.className = 'option-field';

    const badge = document.createElement('span');
    badge.className = 'option-badge';
    badge.textContent = label;

    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = `Option ${label}`;
    input.value = q[key];
    input.addEventListener('input', () => {
      q[key] = input.value;
      updateStartButton();
    });

    field.appendChild(badge);
    field.appendChild(input);
    optionsWrap.appendChild(field);

    const opt = document.createElement('option');
    opt.value = label;
    opt.textContent = label;
    correctSelect.appendChild(opt);
  });

  correctSelect.value = q.correctAnswer || '';
  correctSelect.addEventListener('change', () => {
    q.correctAnswer = correctSelect.value;
    updateStartButton();
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'delete-row-btn';
  deleteBtn.textContent = '✕';
  deleteBtn.addEventListener('click', () => {
    questions.splice(index, 1);
    renderQuestionsTable();
  });

  row.appendChild(num);
  row.appendChild(questionInput);
  row.appendChild(optionsWrap);
  row.appendChild(correctSelect);
  row.appendChild(deleteBtn);
  return row;
}

function renderQuestionsTable() {
  questionsListEl.innerHTML = '';
  questions.forEach((q, index) => {
    questionsListEl.appendChild(buildQuestionRow(q, index));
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
  questions.push(blankQuestion());
  renderQuestionsTable();
});

loadCsvBtn.addEventListener('click', async () => {
  const result = await window.ipcBridge.invoke(channel('load-csv'));
  if (result.canceled) return;
  showCsvErrors(result.errors || []);
  if (result.questions && result.questions.length > 0) {
    questions = result.questions.map((q) => ({ ...q }));
    renderQuestionsTable();
  }
});

backToDashboardBtn.addEventListener('click', () => {
  window.ipcBridge.invoke('dashboard:back-to-dashboard');
});

async function init() {
  const config = await window.ipcBridge.invoke(channel('get-initial-config'));
  questions =
    config.questions && config.questions.length > 0
      ? config.questions.map((q) => ({ ...q }))
      : [blankQuestion()];
  roundMinutesInput.value = config.roundMinutes || 1;
  const orderRadio = document.querySelector(
    `input[name="order"][value="${config.order || 'sequence'}"]`
  );
  if (orderRadio) orderRadio.checked = true;
  themeSelect.value = config.theme || 'ocean-breeze';
  renderQuestionsTable();
}

startBtn.addEventListener('click', async () => {
  if (startBtn.disabled) return;
  const order = document.querySelector('input[name="order"]:checked').value;
  const roundMinutes = parseFloat(roundMinutesInput.value) || 1;
  const theme = themeSelect.value;
  await window.ipcBridge.invoke(channel('start-game'), {
    questions: questions.map((q) => ({ ...q })),
    order,
    roundMinutes,
    theme,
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

  if (state.phase === 'ended') {
    questionBlock.classList.add('hidden');
    endMessageEl.classList.remove('hidden');
    nextBtn.disabled = true;
    stopBtn.disabled = true;
    showAnswerBtn.disabled = true;
  } else {
    questionBlock.classList.remove('hidden');
    endMessageEl.classList.add('hidden');

    const q = state.question || {};
    questionTextEl.textContent = q.question || '';
    optionAEl.textContent = q.optionA || '';
    optionBEl.textContent = q.optionB || '';
    optionCEl.textContent = q.optionC || '';

    [optionAEl, optionBEl, optionCEl].forEach((el) => el.classList.remove('correct'));
    if (state.answerRevealed && q.correctAnswer) {
      const map = { A: optionAEl, B: optionBEl, C: optionCEl };
      map[q.correctAnswer].classList.add('correct');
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
