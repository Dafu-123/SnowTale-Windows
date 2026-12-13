// Overlay bootstrap: main loop + interaction glue.
'use strict';

(function () {
  const ST = window.ST;

  let canvas, ctx, dpr;
  let drift, snow, pets, snowman, festive, music;
  let paused = false;
  let hiddenForFullscreen = false;
  let interactive = false;   // local mirror of main's click-through state
  let dragging = null;       // 'pet' | 'ball'
  let mouseX = -1, mouseY = -1;
  let lastT = 0;
  let acc = 0;

  function arraysEqual(a, b) {
    if (a === b) return true;
    if (!a || !b || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function setupCanvas() {
    canvas = document.getElementById('stage');
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function syncInteractive(needed) {
    if (needed !== interactive) {
      interactive = needed;
      window.api.setInteractive(needed);
    }
  }

  function evalInteractive() {
    const needed = dragging !== null || pets.hovered !== null || snowman.hovered !== null;
    syncInteractive(needed);
  }

  // ------------------------------------------------------------ commands

  function handleSceneCommand(cmd, payload) {
    switch (cmd) {
      case 'pauseToggle': togglePause(); break;
      case 'snowBurst': snow.burst(180); break;
      case 'shakeOff': drift.shakeOff(mouseX >= 0 ? mouseX : window.innerWidth / 2, 200); break;
      case 'sweepNow': festive.startPlow(); break;
      case 'buildSnowman': snowman.buildRandomSnowman(); break;
      case 'flyNow': festive.startReindeer(false); break;
      case 'summonSanta': festive.startReindeer(true); break;
      case 'addTree': festive.addExtraTree && festive.addExtraTree(); break;
      case 'clearTrees': festive.clearTreesOneByOne && festive.clearTreesOneByOne(); break;
      case 'previewPlowStyle': festive.previewPlowStyle(); break;
    }
  }

  function togglePause() {
    paused = !paused;
    if (paused) {
      snow.clear();
      snowman.clearAll();
      drift.rebuild();          // wipe drifts
      for (const s of drift.shelves) s.heights.fill(0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    } else {
      festive.lastPlowAt = -Infinity;
      festive.lastSantaAt = festive.now;
    }
    window.api.setConfig({ paused });
  }

  // ------------------------------------------------------------ interaction

  function onMove(e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
    pets.hover(mouseX, mouseY);
    snowman.hover(mouseX, mouseY);
    if (dragging === 'pet') pets.drag(mouseX, mouseY);
    else if (dragging === 'ball') snowman.drag(mouseX, mouseY);
    evalInteractive();
  }

  function onDown(e) {
    if (paused) return;
    mouseX = e.clientX; mouseY = e.clientY;
    if (pets.hovered) {
      dragging = 'pet';
      pets.startDrag(pets.hovered);
    } else if (snowman.hovered) {
      dragging = 'ball';
      snowman.startDrag(snowman.hovered);
    } else if (ST.CFG.snowballsEnabled) {
      const b = snowman.beginRoll(mouseX, mouseY);
      if (b) dragging = 'ball';
    }
    evalInteractive();
  }

  function onUp() {
    if (dragging === 'pet') pets.endDrag();
    if (dragging === 'ball') snowman.endDrag();
    dragging = null;
    evalInteractive();
  }

  function onLeave() {
    if (!dragging) {
      pets.hovered = null;
      snowman.hovered = null;
      evalInteractive();
    }
  }

  // ------------------------------------------------------------ loop

  function frame(t) {
    requestAnimationFrame(frame);
    const dtMs = t - lastT;
    lastT = t;
    const dt = Math.min(0.05, dtMs / 1000);

    const fps = ST.CFG.saveBattery ? 30 : 60;
    const interval = 1000 / fps;
    acc += dtMs;
    if (acc < interval) return;
    acc = acc % interval;

    if (paused || hiddenForFullscreen) return;

    snow.update(dt);
    pets.update(dt);
    snowman.update(dt);
    festive.update(dt);

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    festive.draw(ctx, festive.now || 0);
    drift.draw(ctx);
    snowman.draw(ctx);
    pets.draw(ctx, festive.now || 0);
    snow.draw(ctx);
  }

  // ------------------------------------------------------------ boot

  function init() {
    setupCanvas();
    paused = !!ST.CFG.paused;
    drift = new ST.Drift();
    snow = new ST.SnowSystem(drift);
    pets = new ST.Pets(drift);
    snowman = new ST.SnowmanSystem(drift);
    festive = new ST.Festive(drift);
    music = new ST.MusicPlayer();

    // config change -> rebuild only the subsystems that actually care
    let prevCfg = Object.assign({}, ST.CFG);
    ST.onConfigApplied = function (cfg) {
      const p = prevCfg;
      const ch = (k) => cfg[k] !== p[k];
      const arrCh = (k) => !arraysEqual(cfg[k] || [], p[k] || []);
      if (ch('driftDepth') || ch('snowOnTaskbar') || ch('snowOnGround')) drift.rebuild();
      if (ch('buddyEnabled') || arrCh('buddyCounts')) pets.rebuild();
      if (ch('christmasTreesEnabled') || ch('christmasTreePlacement') || ch('garlandsEnabled') || ch('garlandPreset')) festive.onConfigApplied();
      if (arrCh('localTracks')) music.onConfigApplied();
      prevCfg = Object.assign({}, cfg);
    };

    window.api.onSceneCommand(handleSceneCommand);
    window.api.onPauseToggle(() => togglePause());
    window.api.onFullscreen((isFS) => {
      hiddenForFullscreen = isFS && !ST.CFG.showOverFullscreen;
      window.api.setOverlayVisible(!hiddenForFullscreen && !paused);
      if (hiddenForFullscreen) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    });

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('mouseleave', onLeave);
    window.addEventListener('resize', () => {
      setupCanvas();
      festive.rebuildGarlands();
      festive.rebuildTrees();
    });

    lastT = performance.now();
    requestAnimationFrame(frame);
  }

  // config.js may finish booting either before or after this script loads,
  // so handle both orderings (the st-ready event can be missed if boot won the race).
  if (ST.booted) {
    init();
  } else {
    document.addEventListener('st-ready', init);
  }
})();
