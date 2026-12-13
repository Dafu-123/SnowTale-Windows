// Settings panel: reads/writes config, drives scene commands, mirrors music/stats.
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const api = window.api;

  let CFG = null;
  let musicState = { tracks: [], currentIndex: 0, isPlaying: false, isShuffle: false, volume: 0.7 };

  const BUDDIES = ['🐶', '🐧', '🦌', '🧁', '🐻‍❄️', '🧝'];
  const BUDDY_NAMES = ['小狗', '企鹅', '麋鹿', '姜饼人', '北极熊', '小精灵'];

  const DEER_OPTS = [60, 300, 600, 1800];
  const DEER_LBL = ['1分', '5分', '10分', '30分'];
  const SWEEP_OPTS = [60, 180, 300, 600];
  const SWEEP_LBL = ['1分', '3分', '5分', '10分'];
  const TREE_LBL = ['任务栏', '底部', '全部'];
  const PLOW_LBL = ['经典黄', '圣诞红', '姜饼糖', '冰晶雪'];
  const PLOW_DOTS = [['#f5b824', '#2b2b2b'], ['#d6242e', '#fff'], ['#a35c2e', '#f2404d', '#fff'], ['#61bdfa', '#fff']];
  const GARLAND_LBL = ['经典', '暖光', '冰晶', '糖果'];
  const GARLAND_DOTS = [
    ['#ff4d4d', '#ffd23f', '#3fae4a', '#3f8cff'],
    ['#ffe2b0', '#ffd98a', '#ffcf5e'],
    ['#c9ecff', '#7fc9ff', '#fff'],
    ['#ff8fd0', '#6be0c8', '#ff6b6b', '#fff']
  ];

  // ------------------------------------------------------------ labels
  const flakesLabel = (n) => n < 140 ? '微雪' : n < 280 ? '小雪' : n < 460 ? '中雪' : n < 700 ? '大雪' : '暴雪';
  const sizeLabel = (s) => s < 0.75 ? '细雪' : s < 0.95 ? '轻盈' : s < 1.18 ? '适中' : s < 1.42 ? '蓬松' : '鹅毛';
  const windLabel = (w) => Math.abs(w) < 0.08 ? '无风' : (Math.abs(w) > 0.55 ? '强' : '') + (w < 0 ? '左风' : '右风');
  const twinkleLabel = (t) => t < 0.25 ? '慢呼吸' : t < 0.55 ? '微暖' : t < 0.8 ? '欢快' : '派对';

  // ------------------------------------------------------------ helpers
  function set(key, value) { api.setConfig({ [key]: value }); }

  function bindToggle(id, key) {
    $(id).addEventListener('change', (e) => set(key, e.target.checked));
  }

  function bindSlider(id, key, fmt) {
    $(id).addEventListener('input', (e) => {
      const v = parseFloat(e.target.value);
      set(key, v);
      if (fmt) fmt(v);
    });
  }

  function bindAction(id, cmd) {
    $(id).addEventListener('click', () => api.sceneCommand(cmd));
  }

  function buildSeg(containerId, labels, onPick) {
    const c = $(containerId);
    c.innerHTML = '';
    labels.forEach((l, i) => {
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = l;
      b.addEventListener('click', () => onPick(i));
      c.appendChild(b);
    });
    return c;
  }

  function buildSegDots(containerId, labels, dots, onPick) {
    const c = $(containerId);
    c.innerHTML = '';
    labels.forEach((l, i) => {
      const b = document.createElement('button');
      b.className = 'btn';
      b.style.flexDirection = 'column';
      b.style.gap = '2px';
      const dotHtml = (dots[i] || []).map((d) => `<i style="background:${d}"></i>`).join('');
      b.innerHTML = `<span class="dots">${dotHtml}</span><span>${l}</span>`;
      b.addEventListener('click', () => onPick(i));
      c.appendChild(b);
    });
    return c;
  }

  // ------------------------------------------------------------ render

  function refreshStatus() {
    const dot = $('statusDot'), txt = $('statusText'), btn = $('btnPause');
    if (CFG.paused) {
      dot.className = 'dot paused';
      txt.textContent = '已暂停';
      btn.textContent = '▶ 继续';
      btn.classList.add('primary');
    } else {
      dot.className = 'dot';
      txt.textContent = '正在飘雪';
      btn.textContent = '⏸ 暂停';
      btn.classList.remove('primary');
    }
  }

  function render() {
    $('tgTaskbar').checked = CFG.snowOnTaskbar;
    $('tgGround').checked = CFG.snowOnGround;
    $('tgAutoClear').checked = CFG.autoClear;
    $('tgBalls').checked = CFG.snowballsEnabled;
    $('tgTrees').checked = CFG.christmasTreesEnabled;
    $('tgBuddies').checked = CFG.buddyEnabled;
    $('tgGarlands').checked = CFG.garlandsEnabled;
    $('tgFullscreen').checked = CFG.showOverFullscreen;

    $('sFlakes').value = CFG.targetFlakes;
    $('bFlakes').textContent = flakesLabel(CFG.targetFlakes);
    $('sFlakeSize').value = CFG.flakeSizeScale;
    $('bFlakeSize').textContent = sizeLabel(CFG.flakeSizeScale);
    $('sWind').value = CFG.windBias;
    $('bWind').textContent = windLabel(CFG.windBias);
    $('sDrift').value = CFG.driftDepth;
    $('bDrift').textContent = Math.round(CFG.driftDepth) + ' pt';
    $('sPlowSpeed').value = CFG.plowSpeedScale;
    $('bPlowSpeed').textContent = CFG.plowSpeedScale.toFixed(1) + 'x';
    $('sTwinkle').value = CFG.garlandTwinkle;
    $('bTwinkle').textContent = twinkleLabel(CFG.garlandTwinkle);

    $('btnBattery').classList.toggle('on', CFG.saveBattery);
    $('btnJingle').classList.toggle('on', CFG.jingle);
    $('btnShuffle').classList.toggle('on', musicState.isShuffle);

    // segmented states
    markSeg($('segDeer'), DEER_OPTS.indexOf(CFG.reindeerInterval));
    markSeg($('segTreePos'), CFG.christmasTreePlacement);
    markSeg($('segPlow'), CFG.plowStyle);
    markSeg($('segSweep'), SWEEP_OPTS.indexOf(CFG.sweepInterval));
    markSeg($('segGarland'), CFG.garlandPreset);

    renderBuddies();
    renderMusic();
    refreshStatus();
  }

  function markSeg(container, activeIdx) {
    Array.from(container.children).forEach((b, i) => b.classList.toggle('on', i === activeIdx));
  }

  function renderBuddies() {
    const counts = CFG.buddyCounts || [1, 1, 1, 1, 1, 1];
    const total = CFG.buddyEnabled ? counts.reduce((a, b) => a + b, 0) : 0;
    $('buddyTotal').textContent = total;

    const rows = [$('buddyRow1'), $('buddyRow2')];
    rows.forEach((r) => { r.innerHTML = ''; });
    counts.forEach((cnt, k) => {
      const row = k < 3 ? rows[0] : rows[1];
      const wrap = document.createElement('div');
      wrap.className = 'buddy';
      const minus = document.createElement('button');
      minus.className = 'btn tiny'; minus.textContent = '−';
      const count = document.createElement('span');
      count.className = 'bcount'; count.textContent = CFG.buddyEnabled ? cnt : 0;
      const plus = document.createElement('button');
      plus.className = 'btn tiny'; plus.textContent = '+';
      const icon = document.createElement('span');
      icon.className = 'bicon'; icon.textContent = BUDDIES[k]; icon.title = BUDDY_NAMES[k];

      const adjust = (d) => {
        const next = CFG.buddyCounts.slice();
        next[k] = Math.max(0, Math.min(3, (next[k] || 0) + d));
        set('buddyCounts', next);
      };
      minus.addEventListener('click', () => adjust(-1));
      plus.addEventListener('click', () => adjust(1));
      count.addEventListener('click', () => {
        const next = CFG.buddyCounts.slice(); next[k] = 0; set('buddyCounts', next);
      });
      wrap.appendChild(icon);
      wrap.appendChild(minus);
      wrap.appendChild(count);
      wrap.appendChild(plus);
      row.appendChild(wrap);
    });
  }

  function renderMusic() {
    const tracks = musicState.tracks || [];
    const list = $('trackList');
    list.innerHTML = '';
    const start = Math.max(0, Math.min(musicState.currentIndex - 2, Math.max(0, tracks.length - 5)));
    const end = Math.min(tracks.length, start + 5);
    for (let i = start; i < end; i++) {
      const t = tracks[i];
      const row = document.createElement('div');
      row.className = 'track' + (i === musicState.currentIndex ? ' on' : '');
      row.innerHTML = `<span class="tnum">${i + 1}</span><span class="ttitle">${t.title}</span>`;
      row.addEventListener('click', () => api.musicCommand('playTrack', i));
      list.appendChild(row);
    }
    const cur = tracks[musicState.currentIndex];
    $('trackTitle').textContent = cur ? cur.title : '—';
    $('trackSub').textContent = cur ? (musicState.isPlaying ? '正在播放 · ' : '') + cur.subtitle : '—';
    $('btnPlay').textContent = musicState.isPlaying ? '⏸' : '▶';
    $('btnShuffle').classList.toggle('on', musicState.isShuffle);
    if (document.activeElement !== $('sVolume')) {
      $('sVolume').value = musicState.volume;
    }
  }

  function renderStats(st) {
    $('statFlakes').textContent = (st.flakesToday || 0).toLocaleString();
    $('statSnowmen').textContent = (st.snowmenBuilt || 0).toLocaleString();
    $('statPlow').textContent = (st.plowTrips || 0).toLocaleString();
  }

  // ------------------------------------------------------------ wiring

  function wire() {
    bindToggle('tgTaskbar', 'snowOnTaskbar');
    bindToggle('tgGround', 'snowOnGround');
    bindToggle('tgAutoClear', 'autoClear');
    bindToggle('tgBalls', 'snowballsEnabled');
    bindToggle('tgTrees', 'christmasTreesEnabled');
    bindToggle('tgBuddies', 'buddyEnabled');
    bindToggle('tgGarlands', 'garlandsEnabled');
    bindToggle('tgFullscreen', 'showOverFullscreen');

    bindSlider('sFlakes', 'targetFlakes', (v) => { $('bFlakes').textContent = flakesLabel(Math.round(v)); });
    bindSlider('sFlakeSize', 'flakeSizeScale', (v) => { $('bFlakeSize').textContent = sizeLabel(v); });
    bindSlider('sWind', 'windBias', (v) => { $('bWind').textContent = windLabel(v); });
    bindSlider('sDrift', 'driftDepth', (v) => { $('bDrift').textContent = Math.round(v) + ' pt'; });
    bindSlider('sPlowSpeed', 'plowSpeedScale', (v) => { $('bPlowSpeed').textContent = v.toFixed(1) + 'x'; });
    bindSlider('sTwinkle', 'garlandTwinkle', (v) => { $('bTwinkle').textContent = twinkleLabel(v); });
    $('sVolume').addEventListener('input', (e) => api.musicCommand('setVolume', parseFloat(e.target.value)));

    bindAction('btnShake', 'shakeOff');
    bindAction('btnBurst', 'snowBurst');
    bindAction('btnSweep', 'sweepNow');
    bindAction('btnSnowman', 'buildSnowman');
    bindAction('btnSanta', 'summonSanta');
    bindAction('btnFly', 'flyNow');
    bindAction('btnAddTree', 'addTree');
    bindAction('btnClearTree', 'clearTrees');

    $('btnPause').addEventListener('click', () => api.sceneCommand('pauseToggle'));
    $('btnQuit').addEventListener('click', () => api.quit());
    $('btnBattery').addEventListener('click', () => set('saveBattery', !CFG.saveBattery));
    $('btnJingle').addEventListener('click', () => set('jingle', !CFG.jingle));
    $('btnLogin').addEventListener('click', async () => {
      const on = await api.getLogin();
      api.setLogin(!on);
      $('btnLogin').classList.toggle('on', !on);
    });

    // music controls
    $('btnPlay').addEventListener('click', () => api.musicCommand('togglePlay'));
    $('btnNext').addEventListener('click', () => api.musicCommand('next'));
    $('btnPrev').addEventListener('click', () => api.musicCommand('prev'));
    $('btnShuffle').addEventListener('click', () => api.musicCommand('toggleShuffle'));
    $('btnImport').addEventListener('click', async () => {
      const paths = await api.openMusicFiles();
      if (paths && paths.length) {
        set('localTracks', (CFG.localTracks || []).concat(paths));
      }
      api.openPanel();   // native dialog blurred/hid the panel; bring it back
    });
    $('btnCredits').addEventListener('click', () => {
      alert('内置圣诞配乐由 Kevin MacLeod (incompetech.com) 创作，基于 CC BY 4.0 许可免费使用。\n曲目：We Wish You a Merry Christmas / Jingle Bells / Deck the Halls B / Silent Night / Dance of the Sugar Plum Fairies。');
    });

    // segmented
    buildSeg('segDeer', DEER_LBL, (i) => set('reindeerInterval', DEER_OPTS[i]));
    buildSeg('segTreePos', TREE_LBL, (i) => set('christmasTreePlacement', i));
    buildSeg('segSweep', SWEEP_LBL, (i) => set('sweepInterval', SWEEP_OPTS[i]));
    buildSegDots('segPlow', PLOW_LBL, PLOW_DOTS, (i) => {
      set('plowStyle', i);
      api.sceneCommand('previewPlowStyle');
    });
    buildSegDots('segGarland', GARLAND_LBL, GARLAND_DOTS, (i) => set('garlandPreset', i));

    // Esc closes panel
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') api.closePanel();
    });

    api.onConfigChanged((cfg) => { CFG = cfg; render(); });
    api.onStatsChanged(renderStats);
    api.onMusicState((s) => { musicState = s; renderMusic(); });
    api.onPanelShown(() => { api.musicCommand('requestState'); });
  }

  (async function boot() {
    CFG = await api.getConfig();
    musicState.volume = CFG.volume;
    const st = await api.getStats();
    renderStats(st);
    wire();
    render();
    try { $('btnLogin').classList.toggle('on', await api.getLogin()); } catch (_) {}
    api.musicCommand('requestState');
  })();
})();
