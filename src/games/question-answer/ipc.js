'use strict';

const fs = require('fs');
const { ipcMain, dialog } = require('electron');
const gameState = require('./gameState');
const csv = require('./csv');
const store = require('../../main/store');

const GAME_ID = 'question-answer';
const DEFAULTS = {
  items: [],
  order: 'sequence',
  roundMinutes: 1,
  theme: gameState.DEFAULT_THEME,
  revealMode: gameState.DEFAULT_REVEAL_MODE,
};
const channel = (name) => `${GAME_ID}:${name}`;

function registerIpc({ getControllerWindow, getDisplayWindow }) {
  let state = gameState.createInitialState();
  let timer = null;

  function broadcast() {
    const payload = { ...state, item: gameState.currentItem(state) };
    const controller = getControllerWindow();
    const display = getDisplayWindow();
    if (controller && !controller.isDestroyed()) {
      controller.webContents.send(channel('state-update'), payload);
    }
    if (display && !display.isDestroyed()) {
      display.webContents.send(channel('state-update'), payload);
    }
  }

  function ensureTimer() {
    if (timer) return;
    timer = setInterval(() => {
      state = gameState.tick(state);
      broadcast();
    }, 1000);
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  ipcMain.handle(channel('get-initial-config'), () => store.load(GAME_ID, DEFAULTS));

  ipcMain.handle(channel('load-csv'), async () => {
    const controller = getControllerWindow();
    const result = await dialog.showOpenDialog(controller, {
      title: 'Load Questions & Answers (CSV)',
      filters: [{ name: 'CSV', extensions: ['csv'] }],
      properties: ['openFile'],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true, items: [], errors: [] };
    }
    try {
      const text = fs.readFileSync(result.filePaths[0], 'utf8');
      const { items, errors } = csv.parseItems(text);
      return { canceled: false, items, errors };
    } catch (err) {
      return { canceled: false, items: [], errors: [`Could not read file: ${err.message}`] };
    }
  });

  ipcMain.handle(channel('start-game'), (_event, config) => {
    store.save(GAME_ID, config);
    state = gameState.start(gameState.createInitialState(), config);
    const display = getDisplayWindow();
    if (display && !display.isDestroyed()) display.show();
    ensureTimer();
    broadcast();
    return state;
  });

  ipcMain.handle(channel('stop-game'), () => {
    state = gameState.stop(state);
    broadcast();
  });

  ipcMain.handle(channel('resume-game'), () => {
    state = gameState.resume(state);
    broadcast();
  });

  ipcMain.handle(channel('show-answer'), () => {
    state = gameState.showAnswer(state);
    broadcast();
  });

  ipcMain.handle(channel('next-question'), () => {
    state = gameState.next(state);
    broadcast();
  });

  ipcMain.handle(channel('reset-game'), () => {
    state = gameState.reset(state);
    broadcast();
  });

  return {
    resetToConfig() {
      stopTimer();
      state = gameState.createInitialState();
    },
  };
}

module.exports = { registerIpc };
