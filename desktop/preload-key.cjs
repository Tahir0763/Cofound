// Exposes only two calls to the key dialog page; the page never gets Node or Electron access.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cofoundKey', {
  status: () => ipcRenderer.invoke('key:status'),
  save: (key) => ipcRenderer.invoke('key:save', key),
});
