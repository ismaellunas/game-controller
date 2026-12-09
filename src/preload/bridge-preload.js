'use strict';

const { contextBridge, ipcRenderer } = require('electron');

// Generic invoke/on passthrough shared by the Controller and Display windows.
// Safe here because every page this app ever loads is our own local, trusted
// renderer code (no remote content is ever navigated to) — this is what lets
// new game modules add IPC channels without ever touching preload code.
contextBridge.exposeInMainWorld('ipcBridge', {
  invoke: (channel, payload) => ipcRenderer.invoke(channel, payload),
  on: (channel, callback) => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  },
});
