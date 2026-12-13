// Shared config / display / stats state for the overlay renderer.
'use strict';

(function () {
  window.ST = window.ST || {};

  // Defaults mirror main/settings.js DEFAULTS (kept here so the overlay is
  // usable even before the first IPC round-trip).
  const DEFAULTS = {
    targetFlakes: 340, flakeSizeScale: 1.0, windBias: 0, driftDepth: 24,
    snowOnTaskbar: true, snowOnGround: true, autoClear: true, snowballsEnabled: true,
    buddyEnabled: true, buddyCounts: [1, 1, 1, 1, 1, 1],
    plowStyle: 0, plowSpeedScale: 1.0, plowLivePreview: true, sweepInterval: 180,
    garlandsEnabled: true, garlandPreset: 0, garlandTwinkle: 0.45,
    christmasTreesEnabled: true, christmasTreePlacement: 0,
    reindeerInterval: 600, jingle: false, santaWithReindeer: true,
    showOverFullscreen: true, saveBattery: false, paused: false,
    volume: 0.7, shuffle: false, currentTrack: 0, localTracks: []
  };

  const CFG = Object.assign({}, DEFAULTS);
  const ST = window.ST;

  ST.CFG = CFG;
  ST.stats = { flakesToday: 0, snowmenBuilt: 0, plowTrips: 0 };
  ST.display = null;   // { bounds, workArea }
  ST.shelves = [];     // computed accumulation shelves
  ST.colW = 3;         // drift height-map column width (px)

  function buildShelves() {
    const d = ST.display;
    if (!d) return [];
    const b = d.bounds, w = d.workArea;
    const gapTop = w.y - b.y;
    const gapBottom = (b.y + b.height) - (w.y + w.height);
    const shelves = [];
    const depth = CFG.driftDepth;

    // Screen-bottom shelf (always available; only visible when no bottom taskbar).
    if (CFG.snowOnGround) {
      shelves.push({ id: 'ground', x0: 0, x1: b.width, baseY: b.height, dir: -1, maxDepth: depth });
    }
    // Taskbar shelf (horizontal taskbar only for v1).
    if (CFG.snowOnTaskbar) {
      if (gapBottom >= 2) {
        shelves.push({ id: 'taskbar', x0: 0, x1: b.width, baseY: (w.y + w.height) - b.y, dir: -1, maxDepth: depth * 0.85 });
      } else if (gapTop >= 2) {
        shelves.push({ id: 'taskbarTop', x0: 0, x1: b.width, baseY: w.y - b.y, dir: +1, maxDepth: depth * 0.85 });
      }
    }
    return shelves;
  }

  ST.recomputeShelves = function () {
    ST.shelves = buildShelves();
  };

  ST.applyConfig = function (cfg) {
    Object.assign(CFG, cfg);
    ST.recomputeShelves();
    if (ST.onConfigApplied) ST.onConfigApplied(cfg);
  };

  // Derived helpers (mirror Swift Cfg)
  ST.intensityFraction = function () {
    return Math.max(0, Math.min(1, (CFG.targetFlakes - 40) / 910));
  };
  ST.fallSpeed = function () {
    return 1.15 + ST.intensityFraction() * 1.95;
  };
  ST.gustScale = function () {
    return 0.75 + ST.intensityFraction() * 1.10;
  };
  ST.effectiveFlakes = function () {
    return CFG.saveBattery ? Math.min(CFG.targetFlakes, 140) : CFG.targetFlakes;
  };

  (async function boot() {
    try {
      const cfg = await window.api.getConfig();
      Object.assign(CFG, cfg);
      ST.display = await window.api.getDisplay();
      ST.stats = await window.api.getStats();
    } catch (e) {
      console.warn('SnowTale config boot failed', e);
    }
    ST.recomputeShelves();
    window.api.onConfigChanged((cfg) => ST.applyConfig(cfg));
    window.api.onStatsChanged((st) => { ST.stats = st; });
    // Mark ready BEFORE dispatching: renderer.js may load after this point,
    // so it must be able to detect readiness instead of relying on the event.
    ST.booted = true;
    document.dispatchEvent(new CustomEvent('st-ready'));
  })();
})();
