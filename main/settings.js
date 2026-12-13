// Settings + daily-stats persistence. Plain JSON files under app.getPath('userData').
'use strict';

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const DEFAULTS = {
  // 天气
  targetFlakes: 340,          // 40 ... 950
  flakeSizeScale: 1.0,        // 0.55 ... 1.65
  windBias: 0,                // -1 (left) ... +1 (right)
  driftDepth: 24,             // 10 ... 48 pt
  // 积雪位置
  snowOnTaskbar: true,        // 任务栏顶部积雪（相当于 macOS 的 Dock）
  snowOnGround: true,         // 屏幕底部积雪
  autoClear: true,            // 积雪满了自动出动铲雪车
  snowballsEnabled: true,     // 雪球与雪人
  // 伙伴
  buddyEnabled: true,
  buddyCounts: [1, 1, 1, 1, 1, 1], // puppy / penguin / reindeer / gingerbread / polar-bear / elf (0..3 each)
  // 铲雪车
  plowStyle: 0,               // 0 classic / 1 red / 2 gingerbread / 3 ice
  plowSpeedScale: 1.0,        // 0.5 ... 2.2
  plowLivePreview: true,
  sweepInterval: 180,         // seconds; options 60/180/300/600
  // 彩灯
  garlandsEnabled: true,
  garlandPreset: 0,           // 0 classic / 1 warm / 2 ice / 3 candy
  garlandTwinkle: 0.45,       // 0 ... 1
  // 圣诞树
  christmasTreesEnabled: true,
  christmasTreePlacement: 0,  // 0 taskbar-sides / 1 bottom / 2 both
  // 驯鹿 / 圣诞老人
  reindeerInterval: 600,      // seconds; options 60/300/600/1800
  jingle: false,
  santaWithReindeer: true,
  // 系统
  showOverFullscreen: true,   // show over fullscreen apps
  saveBattery: false,
  paused: false,
  // 音乐
  volume: 0.7,
  shuffle: false,
  currentTrack: 0,
  localTracks: [],            // absolute paths added by the user
  // 其它
  coverAllDisplays: false
};

const INT_KEYS = ['targetFlakes', 'sweepInterval', 'reindeerInterval', 'currentTrack'];

let settingsFile = null;
let statsFile = null;
let settings = null;
let stats = null;

function dayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function loadSettings() {
  try {
    const raw = fs.readFileSync(settingsFile, 'utf8');
    const parsed = JSON.parse(raw);
    settings = Object.assign({}, DEFAULTS, parsed);
  } catch (_) {
    settings = Object.assign({}, DEFAULTS);
  }
  // sanitise arrays / ints
  if (!Array.isArray(settings.buddyCounts) || settings.buddyCounts.length !== 6) {
    settings.buddyCounts = DEFAULTS.buddyCounts.slice();
  }
  if (!Array.isArray(settings.localTracks)) settings.localTracks = [];
  for (const k of INT_KEYS) settings[k] = Math.round(Number(settings[k]) || DEFAULTS[k]);
}

function loadStats() {
  const today = dayKey();
  try {
    const raw = fs.readFileSync(statsFile, 'utf8');
    stats = JSON.parse(raw);
    if (stats.day !== today) {
      stats = { day: today, flakesToday: 0, snowmenBuilt: 0, plowTrips: 0 };
    }
  } catch (_) {
    stats = { day: today, flakesToday: 0, snowmenBuilt: 0, plowTrips: 0 };
  }
}

let persistTimer = null;
function persist() {
  // Debounce writes: live slider drags fire many setConfig calls per second.
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try { fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2)); } catch (_) {}
  }, 250);
}

function flush() {
  if (persistTimer) { clearTimeout(persistTimer); persistTimer = null; }
  try { fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2)); } catch (_) {}
}

function persistStats() {
  try { fs.writeFileSync(statsFile, JSON.stringify(stats, null, 2)); } catch (_) {}
}

function init() {
  const dir = app.getPath('userData');
  settingsFile = path.join(dir, 'settings.json');
  statsFile = path.join(dir, 'stats.json');
  loadSettings();
  loadStats();
}

function get() { return settings; }

// Merge a partial object into settings, persist, and return the full settings.
function update(partial) {
  Object.assign(settings, partial);
  if (Array.isArray(partial.buddyCounts)) {
    settings.buddyCounts = partial.buddyCounts.map(n => Math.max(0, Math.min(3, Math.round(n))));
  }
  for (const k of INT_KEYS) {
    if (k in partial) settings[k] = Math.round(Number(settings[k]) || DEFAULTS[k]);
  }
  if ('volume' in partial) settings.volume = Math.max(0, Math.min(1, Number(settings.volume) || 0));
  persist();
  return settings;
}

function getStats() { return stats; }

function bumpStat(key, n = 1) {
  loadStatsIfDayRolled();
  stats[key] = (stats[key] || 0) + n;
  persistStats();
  return stats;
}

function loadStatsIfDayRolled() {
  const today = dayKey();
  if (stats.day !== today) {
    stats = { day: today, flakesToday: 0, snowmenBuilt: 0, plowTrips: 0 };
    persistStats();
  }
}

module.exports = { init, get, update, getStats, bumpStat, flush };
