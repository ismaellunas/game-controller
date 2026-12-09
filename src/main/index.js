'use strict';

const path = require('path');
const { app, BrowserWindow, screen, ipcMain } = require('electron');
const games = require('./games-registry');

const DASHBOARD_HTML = path.join(__dirname, '..', 'renderer', 'dashboard', 'index.html');
const BLANK_HTML = path.join(__dirname, '..', 'renderer', 'blank', 'index.html');
const PRELOAD = path.join(__dirname, '..', 'preload', 'bridge-preload.js');
const APP_ICON = path.join(__dirname, '..', '..', 'assets', 'icon.png');

let controllerWindow = null;
let displayWindow = null;
let activeGameId = null;
const gameHandles = new Map(); // id -> { resetToConfig }

function createControllerWindow() {
  controllerWindow = new BrowserWindow({
    width: 960,
    height: 720,
    title: 'Great Emmanuel Worship Church, Inc — Game Night',
    icon: APP_ICON,
    webPreferences: {
      preload: PRELOAD,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  controllerWindow.loadFile(DASHBOARD_HTML);
  controllerWindow.on('closed', () => {
    controllerWindow = null;
    // The Controller is the host's only way to drive the game — closing it
    // should end the whole app, including the Display window on the LED wall.
    app.quit();
  });
}

function createDisplayWindow() {
  const displays = screen.getAllDisplays();
  const primary = screen.getPrimaryDisplay();
  const secondary = displays.find((d) => d.id !== primary.id);

  displayWindow = new BrowserWindow({
    ...(secondary ? secondary.bounds : {}),
    show: false,
    autoHideMenuBar: true,
    title: 'Game Display',
    icon: APP_ICON,
    webPreferences: {
      preload: PRELOAD,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  displayWindow.loadFile(BLANK_HTML);
  displayWindow.once('ready-to-show', () => {
    if (secondary) {
      displayWindow.setFullScreen(true);
    } else {
      displayWindow.maximize();
    }
  });
  displayWindow.on('closed', () => {
    displayWindow = null;
  });
}

function registerMetaIpc() {
  ipcMain.handle('dashboard:list-games', () =>
    games.map((g) => ({ id: g.id, title: g.title, description: g.description }))
  );

  ipcMain.handle('dashboard:launch-game', (_event, gameId) => {
    const game = games.find((g) => g.id === gameId);
    if (!game) return;
    activeGameId = gameId;
    controllerWindow.loadFile(game.controllerHtml);
    displayWindow.loadFile(game.displayHtml);
  });

  ipcMain.handle('dashboard:back-to-dashboard', () => {
    if (activeGameId && gameHandles.has(activeGameId)) {
      gameHandles.get(activeGameId).resetToConfig();
    }
    activeGameId = null;
    controllerWindow.loadFile(DASHBOARD_HTML);
    displayWindow.loadFile(BLANK_HTML);
    displayWindow.hide();
  });
}

app.whenReady().then(() => {
  createControllerWindow();
  createDisplayWindow();
  registerMetaIpc();

  for (const game of games) {
    const handle = game.registerIpc({
      getControllerWindow: () => controllerWindow,
      getDisplayWindow: () => displayWindow,
    });
    gameHandles.set(game.id, handle || {});
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createControllerWindow();
      createDisplayWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // Deliberately not following the macOS convention of staying alive with no
  // windows open — this is a single-purpose kiosk app, not a document editor.
  app.quit();
});
