// Festive decorations: garland lights, Christmas trees, snow-plow trucks,
// and Santa's reindeer sleigh.
'use strict';

(function () {
  const ST = window.ST;
  const TAU = Math.PI * 2;

  const PLOW_STYLES = [
    { body: '#f5b824', cab: '#e6a20c', accent: '#2b2b2b', blade: '#c8c9cc' },
    { body: '#d6242e', cab: '#b81c26', accent: '#ffffff', blade: '#e8e8ea' },
    { body: '#a35c2e', cab: '#8a4a24', accent: '#f2404d', blade: '#e8e8ea' },
    { body: '#61bdfa', cab: '#3fa5f0', accent: '#ffffff', blade: '#dff0ff' }
  ];

  const GARLAND_PRESETS = [
    ['#ff4d4d', '#ffd23f', '#3fae4a', '#3f8cff'],
    ['#ffe2b0', '#ffd98a', '#ffcf5e', '#ffd98a'],
    ['#c9ecff', '#7fc9ff', '#ffffff', '#a8dcff'],
    ['#ff8fd0', '#6be0c8', '#ff6b6b', '#ffffff']
  ];

  let audioCtx = null;
  function bell(freq = 1568) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const t = audioCtx.currentTime;
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g).connect(audioCtx.destination);
      o.start(t);
      o.stop(t + 1.2);
    } catch (_) {}
  }

  class Festive {
    constructor(drift) {
      this.drift = drift;
      this.gifts = [];
      this.trees = [];
      this.plow = null;
      this.santa = null;
      this.lastPlowAt = -Infinity;
      this.lastSantaAt = -Infinity;
      this.garlandBulbs = [];
      this.rebuildTrees();
      this.rebuildGarlands();
    }

    // ------------------------------------------------------------ garlands

    rebuildGarlands() {
      const W = window.innerWidth;
      const n = Math.max(10, Math.floor(W / 46));
      const cols = GARLAND_PRESETS[ST.CFG.garlandPreset] || GARLAND_PRESETS[0];
      this.garlandBulbs = [];
      for (let i = 0; i <= n; i++) {
        const x = (i / n) * W;
        this.garlandBulbs.push({ x, color: cols[i % cols.length], phase: Math.random() * TAU });
      }
    }

    _drawGarland(ctx, t) {
      if (!ST.CFG.garlandsEnabled || !this.garlandBulbs.length) return;
      const tw = ST.CFG.garlandTwinkle;
      const W = window.innerWidth;
      // hanging wire
      ctx.strokeStyle = 'rgba(120,150,190,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      const sag = 14 + tw * 8;
      ctx.quadraticCurveTo(W / 2, 8 + sag, W, 8);
      ctx.stroke();

      for (const b of this.garlandBulbs) {
        const yy = 8 + Math.sin(Math.PI * (b.x / W)) * (14 + tw * 8);
        const pulse = 0.55 + 0.45 * Math.sin(t * (1 + tw * 5) + b.phase);
        const glow = 6 + pulse * 6 * (0.4 + tw * 0.6);
        ctx.globalAlpha = 0.25 * pulse;
        const g = ctx.createRadialGradient(b.x, yy, 1, b.x, yy, glow);
        g.addColorStop(0, b.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(b.x, yy, glow, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.75 + 0.25 * pulse;
        ctx.fillStyle = b.color;
        ctx.beginPath(); ctx.arc(b.x, yy, 3, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // ------------------------------------------------------------ trees

    rebuildTrees() {
      const enabled = ST.CFG.christmasTreesEnabled;
      const placement = ST.CFG.christmasTreePlacement;
      const W = window.innerWidth;
      this.trees = [];
      if (!enabled) return;
      const taskbarShelf = this.drift.shelves.find((s) => s.id === 'taskbar' || s.id === 'taskbarTop');
      const groundShelf = this.drift.shelves.find((s) => s.id === 'ground');
      const baseY = (taskbarShelf && taskbarShelf.dir === -1) ? taskbarShelf.baseY : (groundShelf ? groundShelf.baseY : window.innerHeight);

      const add = (x) => this.trees.push({ x, h: 90 + Math.random() * 50, tw: Math.random() * TAU });
      if (placement === 0 || placement === 2) {
        if (taskbarShelf) { add(taskbarShelf.x0 + 60); add(taskbarShelf.x1 - 60); }
        else { add(70); add(W - 70); }
      }
      if (placement === 1 || placement === 2) {
        const n = Math.max(1, Math.floor(W / 400));
        for (let i = 0; i < n; i++) add((i + 0.5) * W / n);
      }
    }

    _drawTree(ctx, tr, t) {
      const { x, h } = tr;
      const baseY = this._treeBaseY();
      const twinkle = 0.6 + 0.4 * Math.sin(t * 2 + tr.tw);
      ctx.save();
      // trunk
      ctx.fillStyle = '#7a4b2a';
      ctx.fillRect(x - 5, baseY - 12, 10, 12);
      // layered triangle
      for (let i = 0; i < 3; i++) {
        const w = (h * 0.42) * (1 - i * 0.28);
        const yy = baseY - 12 - i * (h * 0.3);
        const top = yy - h * 0.34;
        ctx.fillStyle = ['#2f8a4d', '#37a05a', '#41b667'][i];
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x - w, yy + 2);
        ctx.lineTo(x + w, yy + 2);
        ctx.closePath();
        ctx.fill();
      }
      // ornaments
      ctx.fillStyle = '#ffd23f';
      for (let i = 0; i < 5; i++) {
        const a = i * 1.7 + tr.tw;
        const rr = (Math.sin(a) * 0.5 + 0.5) * h * 0.36;
        const yy = baseY - 16 - rr;
        const xx = x + Math.cos(a * 1.3) * rr * 0.8;
        ctx.beginPath(); ctx.arc(xx, yy, 3, 0, TAU); ctx.fill();
      }
      // star
      ctx.fillStyle = `rgba(255,224,102,${twinkle})`;
      ctx.beginPath();
      const sy = baseY - 12 - h;
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 === 0 ? 9 : 4;
        const a = -Math.PI / 2 + k * Math.PI / 5;
        const px = x + Math.cos(a) * rr, py = sy + Math.sin(a) * rr;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    _treeBaseY() {
      const taskbarShelf = this.drift.shelves.find((s) => s.id === 'taskbar' || s.id === 'taskbarTop');
      const groundShelf = this.drift.shelves.find((s) => s.id === 'ground');
      return (taskbarShelf && taskbarShelf.dir === -1) ? taskbarShelf.baseY : (groundShelf ? groundShelf.baseY : window.innerHeight);
    }

    // ------------------------------------------------------------ plow

    _plowBaseY() {
      const taskbarShelf = this.drift.shelves.find((s) => s.id === 'taskbar' || s.id === 'taskbarTop');
      const groundShelf = this.drift.shelves.find((s) => s.id === 'ground');
      return (taskbarShelf && taskbarShelf.dir === -1) ? taskbarShelf.baseY : (groundShelf ? groundShelf.baseY : window.innerHeight);
    }

    startPlow() {
      if (this.plow) return;
      const W = window.innerWidth;
      this.plow = {
        x: -140,
        dir: 1,
        baseY: this._plowBaseY(),
        cleared: 0
      };
      this.lastPlowAt = this.now || 0;
    }

    previewPlowStyle() {
      this.startPlow();
    }

    get plowActive() { return !!this.plow; }

    _drawPlow(ctx) {
      if (!this.plow) return;
      const p = this.plow;
      const st = PLOW_STYLES[ST.CFG.plowStyle] || PLOW_STYLES[0];
      const y = p.baseY - 14;
      ctx.save();
      ctx.translate(p.x, y);
      ctx.scale(p.dir, 1);
      // blade (front)
      ctx.fillStyle = st.blade;
      ctx.beginPath();
      ctx.moveTo(26, 2); ctx.lineTo(40, 2); ctx.lineTo(46, 20); ctx.lineTo(26, 22);
      ctx.closePath(); ctx.fill();
      // body
      ctx.fillStyle = st.body;
      ctx.fillRect(6, 6, 22, 16);
      // cab
      ctx.fillStyle = st.cab;
      ctx.fillRect(-4, 0, 14, 12);
      // lights / stripe
      ctx.fillStyle = st.accent;
      ctx.fillRect(8, 12, 18, 3);
      // wheels
      ctx.fillStyle = '#20242c';
      ctx.beginPath(); ctx.arc(8, 22, 5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(30, 22, 5, 0, TAU); ctx.fill();
      ctx.restore();
    }

    _updatePlow(dt) {
      if (!this.plow) return;
      const p = this.plow;
      const W = window.innerWidth;
      const baseSpeed = (W + 280) / 7.0;   // ~7s across the screen
      const speed = baseSpeed * ST.CFG.plowSpeedScale;
      p.x += p.dir * speed * dt;
      p.cleared += this.drift.plowClear(p.x, 26);
      if (p.x > W + 160) {
        window.api && window.api.addStat('plowTrips', 1);
        this.plow = null;
      }
    }

    // ------------------------------------------------------------ santa

    startReindeer(forceWithSanta = false) {
      if (this.santa) return;
      const W = window.innerWidth;
      this.santa = {
        x: -300,
        dir: 1,
        y: 70 + Math.random() * 60,
        withSanta: forceWithSanta || ST.CFG.santaWithReindeer,
        giftT: 0.5,
        bellT: 0,
        done: false
      };
      this.lastSantaAt = this.now || 0;
    }

    _updateSanta(dt) {
      if (!this.santa) return;
      const s = this.santa;
      const W = window.innerWidth;
      const duration = 9.0;
      const speed = (W + 600) / duration;
      s.x += s.dir * speed * dt;

      if (s.withSanta && ST.CFG.santaWithReindeer) {
        s.giftT -= dt;
        if (s.giftT <= 0) {
          s.giftT = 0.45 + Math.random() * 0.4;
          this.gifts.push({ x: s.x + 40, y: s.y + 34, vy: 30, vx: s.dir * 12, r: 6 });
        }
      }
      if (ST.CFG.jingle) {
        s.bellT -= dt;
        if (s.bellT <= 0) { s.bellT = 0.6; bell(1400 + Math.random() * 500); }
      }
      if (s.x > W + 320) this.santa = null;
    }

    _drawSanta(ctx, t) {
      if (!this.santa) return;
      const s = this.santa;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.scale(s.dir, 1);
      // reindeer (4)
      for (let i = 0; i < 4; i++) {
        const rx = -70 - i * 30;
        const hop = Math.sin(t * 8 + i) * 3;
        ctx.fillStyle = '#8a5a3a';
        ctx.beginPath(); ctx.ellipse(rx, hop - 4, 14, 9, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#6f4a2c';
        ctx.beginPath(); ctx.arc(rx + 4, hop - 13, 6, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#5a3a22';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(rx + 1, hop - 18); ctx.lineTo(rx - 4, hop - 28); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx + 7, hop - 18); ctx.lineTo(rx + 11, hop - 28); ctx.stroke();
        ctx.fillStyle = '#d8453c';
        ctx.beginPath(); ctx.arc(rx + 4, hop - 9, 2, 0, TAU); ctx.fill();
      }
      // sleigh
      ctx.fillStyle = '#b81c26';
      ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(34, -8); ctx.lineTo(28, 6); ctx.lineTo(-16, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a1420';
      ctx.beginPath(); ctx.moveTo(-16, 6); ctx.lineTo(28, 6); ctx.lineTo(24, 12); ctx.lineTo(-12, 12); ctx.closePath(); ctx.fill();
      // runners
      ctx.strokeStyle = '#c9ccd4';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-20, 10); ctx.quadraticCurveTo(-6, 14, 30, 10); ctx.stroke();
      // santa
      if (s.withSanta) {
        ctx.fillStyle = '#d8453c';
        ctx.beginPath(); ctx.ellipse(10, -16, 10, 12, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f6e7d4';
        ctx.beginPath(); ctx.arc(10, -10, 7, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(10, -10, 7, 5, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d8453c';
        ctx.beginPath(); ctx.arc(10, -14, 4, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(10, -24, 4.5, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    _updateGifts(dt) {
      for (let i = this.gifts.length - 1; i >= 0; i--) {
        const g = this.gifts[i];
        g.vy += 500 * dt;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        const sy = this.drift.landingSurface(g.x);
        const restY = sy ? sy.y - 6 : window.innerHeight - 6;
        if (g.y >= restY) {
          g.y = restY;
          g.vy = 0;
          g.vx = 0;
        }
        if (g.y > window.innerHeight + 40) this.gifts.splice(i, 1);
      }
    }

    _drawGifts(ctx) {
      for (const g of this.gifts) {
        ctx.fillStyle = '#d8453c';
        ctx.fillRect(g.x - 6, g.y - 6, 12, 12);
        ctx.fillStyle = '#ffe082';
        ctx.fillRect(g.x - 6, g.y - 3, 12, 3);
        ctx.fillRect(g.x - 1, g.y - 6, 3, 12);
      }
    }

    // ------------------------------------------------------------ update/draw

    update(dt) {
      this.now = (this.now || 0) + dt;
      const t = this.now;

      // auto-clear
      if (ST.CFG.autoClear && !this.plow) {
        const frac = this.drift.maxFillFraction();
        if (frac > 0.8 && t - this.lastPlowAt > ST.CFG.sweepInterval) this.startPlow();
      }
      // auto santa
      if (!this.santa && t - this.lastSantaAt > ST.CFG.reindeerInterval) this.startReindeer(false);

      this._updatePlow(dt);
      this._updateSanta(dt);
      this._updateGifts(dt);
    }

    draw(ctx, t) {
      this._drawGarland(ctx, t);
      for (const tr of this.trees) this._drawTree(ctx, tr, t);
      this._drawGifts(ctx);
      this._drawPlow(ctx);
      this._drawSanta(ctx, t);
    }

    addExtraTree() {
      const W = window.innerWidth;
      this.trees.push({ x: 80 + Math.random() * Math.max(40, W - 160), h: 90 + Math.random() * 50, tw: Math.random() * TAU });
    }

    clearTreesOneByOne() {
      if (this.trees.length) this.trees.shift();
    }

    // config-driven rebuilds
    onConfigApplied() {
      this.rebuildTrees();
      this.rebuildGarlands();
    }
  }

  ST.Festive = Festive;
})();
