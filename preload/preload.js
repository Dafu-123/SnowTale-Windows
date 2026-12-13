// Preload: expose a minimal, promise-based API to the renderer via contextBridge.
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

function on(channel) {
  return (cb) => {
    const listener = (_e, ...args) => cb(...args);
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  };
}

contextBridge.exposeInMainWorld('api', {
  getConfig: () => ipcRenderer.invoke('config:get'),
  setConfig: (partial) => ipcRenderer.invoke('config:set', partial),
  getStats: () => ipcRenderer.invoke('stats:get'),
  getDisplay: () => ipcRenderer.invoke('display:get'),
  onConfigChanged: on('config:changed'),
  onStatsChanged: on('stats:changed'),

  // Music bridge (settings window -> overlay window)
  musicCommand: (cmd, payload) => ipcRenderer.send('music:command', cmd, payload),
  onMusicCommand: on('music:command'),
  emitMusicState: (state) => ipcRenderer.send('music:state', state),
  onMusicState: on('music:state'),

  // Scene commands (settings window -> overlay window)
  sceneCommand: (cmd, payload) => ipcRenderer.send('scene:command', cmd, payload),
  onSceneCommand: on('scene:command'),

  // Overlay visibility (pause / fullscreen hide)
  setOverlayVisible: (visible) => ipcRenderer.send('overlay:visible', visible),

  // Overlay interactivity (pets / snowballs hover -> flip click-through)
  setInteractive: (on) => ipcRenderer.send('overlay:interactive', on),

  // Stats
  addStat: (key, n) => ipcRenderer.send('stats:add', key, n || 1),

  // Panel
  openPanel: () => ipcRenderer.send('panel:open'),
  closePanel: () => ipcRenderer.send('panel:close'),
  togglePanel: () => ipcRenderer.send('panel:toggle'),
  onPanelShown: on('panel:shown'),

  // App
  quit: () => ipcRenderer.send('app:quit'),
  setLogin: (on) => ipcRenderer.send('app:set-login', on),
  getLogin: () => ipcRenderer.invoke('app:get-login'),
  onFullscreen: on('app:fullscreen'),
  onPauseToggle: on('app:pause-toggle'),

  // Dialog
  openMusicFiles: () => ipcRenderer.invoke('dialog:open-music')
});
