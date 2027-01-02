const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tronApp', {
  isDesktop: true,
  quit: () => ipcRenderer.send('app:quit'),
  toggleFullscreen: () => ipcRenderer.send('app:toggle-fullscreen'),
  isFullscreen: () => ipcRenderer.invoke('app:is-fullscreen'),
  onFullscreenChange: (cb) => {
    const handler = (_event, isFs) => cb(isFs);
    ipcRenderer.on('app:fullscreen-changed', handler);
    return () => ipcRenderer.removeListener('app:fullscreen-changed', handler);
  },
});
