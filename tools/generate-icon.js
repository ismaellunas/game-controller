'use strict';

// One-off dev utility: renders tools/icon-source.html to a 1024x1024 PNG
// master image using Electron's own Chromium, so the app icon can be
// regenerated without any external image-editing tools or npm packages.
// Run with: npx electron tools/generate-icon.js
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow } = require('electron');

const SIZE = 1024;
const OUTPUT_PATH = path.join(__dirname, '..', 'assets', 'icon-master.png');

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: SIZE,
    height: SIZE,
    useContentSize: true,
    show: false,
    frame: false,
    transparent: true,
    webPreferences: { offscreen: false },
  });

  win.loadFile(path.join(__dirname, 'icon-source.html'));

  win.webContents.once('did-finish-load', async () => {
    const image = await win.webContents.capturePage();
    fs.writeFileSync(OUTPUT_PATH, image.toPNG());
    console.log(`Wrote ${OUTPUT_PATH}`);
    app.quit();
  });
});
