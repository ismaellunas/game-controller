'use strict';

const { ipcMain } = require('electron');
const gameState = require('./gameState');
const store = require('../../main/store');

const GAME_ID = 'guess-the-word';
const DEFAULTS = {
  words: [],
  order: 'sequence',
  roundMinutes: 1,
  ...gameState.DEFAULT_COLORS,
};
const channel = (name) => `${GAME_ID}:${name}`;

function registerIpc({ getControllerWindow, getDisplayWindow }) {
  let state = gameState.createInitialState();
  let timer = null;

  function broadcast() {
    const payload = { ...state, word: gameState.currentWord(state) };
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

  ipcMain.handle(channel('next-word'), () => {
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
