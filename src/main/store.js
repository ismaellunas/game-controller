'use strict';

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

function filePath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function readAll() {
  try {
    const raw = fs.readFileSync(filePath(), 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeAll(all) {
  fs.mkdirSync(path.dirname(filePath()), { recursive: true });
  fs.writeFileSync(filePath(), JSON.stringify(all, null, 2), 'utf8');
}

function load(gameId, defaults) {
  const all = readAll();
  return { ...defaults, ...(all[gameId] || {}) };
}

function save(gameId, settings) {
  const all = readAll();
  all[gameId] = settings;
  writeAll(all);
}

module.exports = { load, save };
