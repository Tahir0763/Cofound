// Gives the CoFound page two desktop-only abilities: know it runs in the desktop app, and open the key window.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cofoundDesktop', {
  isDesktop: true,
  openKeyDialog: () => ipcRenderer.invoke('key:open'),
  keyStatus: () => ipcRenderer.invoke('key:status'),
});
