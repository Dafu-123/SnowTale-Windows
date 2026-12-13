// SnowTale for Windows — Electron main process.
'use strict';

const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage, dialog } = require('electron');
const path = require('path');
const store = require('./settings');
const fullscreen = require('./fullscreen');

const isDev = process.argv.includes('--dev');

// ---------------------------------------------------------------- single instance
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showPanel();
  });
}

// Allow the (never-focused) overlay window to play audio without a user gesture.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let overlayWin = null;
let panelWin = null;
let tray = null;
let quitting = false;
let fullscreenActive = false;    // a fullscreen foreground window was detected
let fsTimer = null;

const RENDERER = path.join(__dirname, '..', 'renderer');

// ---------------------------------------------------------------- geometry

function coverage() {
  const d = screen.getPrimaryDisplay();
  const b = d.bounds;
  const w = d.workArea;
  return { bounds: b, workArea: w };
}

// ---------------------------------------------------------------- broadcast helpers

function broadcastConfig() {
  const cfg = store.get();
  for (const win of [overlayWin, panelWin]) {
    if (win && !win.isDestroyed()) win.webContents.send('config:changed', cfg);
  }
}

function broadcastStats() {
  const st = store.getStats();
  for (const win of [overlayWin, panelWin]) {
    if (win && !win.isDestroyed()) win.webContents.send('stats:changed', st);
  }
}

// ---------------------------------------------------------------- overlay window

function createOverlay() {
  const { bounds } = coverage();
  overlayWin = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    focusable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    fullscreenable: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  overlayWin.setAlwaysOnTop(true, 'screen-saver');
  overlayWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  // Start click-through (renderer flips this on only while hovering pets/snowballs).
  overlayWin.setIgnoreMouseEvents(true, { forward: true });
  overlayWin.loadFile(path.join(RENDERER, 'index.html'));

  overlayWin.on('closed', () => { overlayWin = null; });

  if (isDev) overlayWin.webContents.openDevTools({ mode: 'detach' });
}

function setOverlayInteractive(on) {
  if (!overlayWin || overlayWin.isDestroyed()) return;
  // forward:true keeps mouse-move events flowing to the renderer so pets/snowballs
  // can still be hover-detected while the window is click-through.
  overlayWin.setIgnoreMouseEvents(!on, { forward: true });
}

// ---------------------------------------------------------------- settings panel window

function panelSize() {
  const { workArea } = coverage();
  const width = 566;
  const height = Math.min(806, Math.max(480, workArea.height - 40));
  return { width, height };
}

function createPanel() {
  const { width, height } = panelSize();
  panelWin = new BrowserWindow({
    width,
    height,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    hasShadow: true,
    alwaysOnTop: true,
    fullscreenable: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  panelWin.setAlwaysOnTop(true, 'screen-saver');
  panelWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  panelWin.loadFile(path.join(RENDERER, 'settings.html'));

  panelWin.on('blur', () => {
    // Click outside the popover dismisses it (matches the original Esc/outside-click UX).
    if (!isDev) hidePanel();
  });
  panelWin.on('closed', () => { panelWin = null; });

  if (isDev) panelWin.webContents.openDevTools({ mode: 'detach' });
}

function showPanel() {
  if (!panelWin || panelWin.isDestroyed()) createPanel();
  const { width, height } = panelSize();
  panelWin.setContentSize(width, height);

  // Position near the tray (bottom-right), right-aligned above the taskbar.
  const { workArea } = coverage();
  let x = workArea.x + workArea.width - width - 8;
  let y = workArea.y + workArea.height - height - 8;
  try {
    const tb = tray && tray.getBounds ? tray.getBounds() : null;
    if (tb && tb.width > 0) {
      x = Math.round(tb.x + tb.width / 2 - width / 2);
      y = tb.y - height - 8;
    }
  } catch (_) {}
  x = Math.max(workArea.x + 6, x);
  y = Math.max(workArea.y + 6, y);

  panelWin.setPosition(x, y, false);
  panelWin.moveTop();
  panelWin.showInactive();
  panelWin.webContents.send('panel:shown');
}

function hidePanel() {
  if (panelWin && !panelWin.isDestroyed()) panelWin.hide();
}

function togglePanel() {
  if (panelWin && panelWin.isVisible()) hidePanel();
  else showPanel();
}

// ---------------------------------------------------------------- tray

function createTray() {
  const icon = nativeImage.createFromPath(path.join(RENDERER, 'assets', 'tray.png'));
  tray = new Tray(icon);
  tray.setToolTip('SnowTale ❄');
  tray.on('click', () => togglePanel());

  const menu = Menu.buildFromTemplate([
    { label: '暂停 / 继续下雪', click: () => sendToOverlay('app:pause-toggle') },
    { label: '打开设置面板', click: () => showPanel() },
    { type: 'separator' },
    { label: '退出 SnowTale', click: () => app.quit() }
  ]);
  tray.setContextMenu(menu);
}

function sendToOverlay(channel, ...args) {
  if (overlayWin && !overlayWin.isDestroyed()) overlayWin.webContents.send(channel, ...args);
}

// ---------------------------------------------------------------- fullscreen detection

function startFullscreenPoll() {
  if (fsTimer || process.platform !== 'win32') return;
  const tick = () => {
    if (quitting) return;
    fullscreen.queryForeground((info) => {
      if (quitting) return;
      const { bounds } = coverage();
      const tol = 6;
      let isFS = false;
      if (info) {
        // Fullscreen window covers the whole display (incl. taskbar area); a
        // maximised window only covers the workArea, so it is not fullscreen.
        const covers =
          info.width >= bounds.width - tol && info.height >= bounds.height - tol;
        // Ignore our own windows and the Windows shell (desktop/taskbar),
        // which are also full-screen-sized and would otherwise false-positive.
        const ours = info.pid === process.pid;
        const shellClasses = new Set([
          'Progman', 'WorkerW', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd',
          'DV2ControlHost', 'Windows.UI.Core.CoreWindow', 'NotifyIconOverflowWindow'
        ]);
        const shell =
          shellClasses.has(info.cls) ||
          info.title === 'Program Manager' ||
          info.title === 'Program Manager (Windows)' ||
          info.pid === 0;
        isFS = covers && !ours && !shell;
      }
      if (isFS !== fullscreenActive) {
        fullscreenActive = isFS;
        sendToOverlay('app:fullscreen', isFS);
        if (panelWin && !panelWin.isDestroyed()) panelWin.webContents.send('app:fullscreen', isFS);
      }
    });
  };
  fsTimer = setInterval(tick, 1500);
  tick();
}

function stopFullscreenPoll() {
  if (fsTimer) { clearInterval(fsTimer); fsTimer = null; }
  if (fullscreenActive) {
    fullscreenActive = false;
    sendToOverlay('app:fullscreen', false);
  }
}

function syncFullscreenPoll() {
  // Only poll when the user has chosen to hide the overlay over fullscreen apps.
  if (!store.get().showOverFullscreen) startFullscreenPoll();
  else stopFullscreenPoll();
}

// ---------------------------------------------------------------- IPC

function registerIpc() {
  ipcMain.handle('config:get', () => store.get());
  ipcMain.handle('config:set', (e, partial) => {
    const cfg = store.update(partial || {});
    broadcastConfig();
    syncFullscreenPoll();
    return cfg;
  });
  ipcMain.handle('stats:get', () => store.getStats());
  ipcMain.handle('display:get', () => coverage());

  ipcMain.on('stats:add', (e, key, n) => {
    store.bumpStat(key, n || 1);
    broadcastStats();
  });

  // overlay <-> panel music bridge
  ipcMain.on('music:command', (e, cmd, payload) => {
    sendToOverlay('music:command', cmd, payload);
  });
  ipcMain.on('music:state', (e, state) => {
    if (panelWin && !panelWin.isDestroyed()) panelWin.webContents.send('music:state', state);
  });

  ipcMain.on('scene:command', (e, cmd, payload) => {
    sendToOverlay('scene:command', cmd, payload);
  });

  ipcMain.on('overlay:interactive', (e, on) => setOverlayInteractive(!!on));

  ipcMain.on('overlay:visible', (e, visible) => {
    if (!overlayWin || overlayWin.isDestroyed()) return;
    if (visible) overlayWin.showInactive();
    else overlayWin.hide();
  });

  ipcMain.on('panel:open', () => showPanel());
  ipcMain.on('panel:close', () => hidePanel());
  ipcMain.on('panel:toggle', () => togglePanel());

  ipcMain.on('app:quit', () => app.quit());
  ipcMain.on('app:set-login', (e, on) => {
    try { app.setLoginItemSettings({ openAtLogin: !!on }); } catch (_) {}
  });
  ipcMain.handle('app:get-login', () => {
    try { return app.getLoginItemSettings().openAtLogin; } catch (_) { return false; }
  });

  ipcMain.handle('dialog:open-music', async () => {
    const r = await dialog.showOpenDialog(panelWin || overlayWin, {
      title: '选择本地圣诞歌曲（MP3 / M4A / WAV / OGG）',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: '音频', extensions: ['mp3', 'm4a', 'wav', 'ogg', 'aac', 'flac'] },
        { name: '所有文件', extensions: ['*'] }
      ]
    });
    return r.canceled ? [] : r.filePaths;
  });
}

// ---------------------------------------------------------------- app lifecycle

app.whenReady().then(() => {
  store.init();
  registerIpc();
  createOverlay();
  createTray();
  syncFullscreenPoll();

  app.on('activate', () => { /* no-op: overlay app has no Dock icon */ });
});

app.on('window-all-closed', (e) => {
  // keep running in the tray
});

app.on('before-quit', () => {
  quitting = true;
  stopFullscreenPoll();
  store.flush();
});

app.on('will-quit', () => {
  quitting = true;
});
