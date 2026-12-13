// Snowfall particle system: three depth layers, soft rounds + hex crystals,
// wind/sway, and warm landing sparkles.
'use strict';

(function () {
  const ST = window.ST;
  const TAU = Math.PI * 2;

  function makeSoftSprite(size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const r = size / 2;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.55, 'rgba(240,247,255,0.85)');
    grad.addColorStop(1, 'rgba(235,244,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function makeCrystalSprite(size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const r = size / 2;
    g.translate(r, r);
    // 6 arms + inner hex
    g.strokeStyle = 'rgba(245,250,255,0.95)';
    g.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      g.lineWidth = r * 0.22;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      g.stroke();
      // tiny sub-branches
      for (const f of [0.55, 0.78]) {
        const bx = Math.cos(a) * r * f, by = Math.sin(a) * r * f;
        for (const s of [1, -1]) {
          const ba = a + s * Math.PI / 3.1;
          g.lineWidth = r * 0.13;
          g.beginPath();
          g.moveTo(bx, by);
          g.lineTo(bx + Math.cos(ba) * r * 0.22, by + Math.sin(ba) * r * 0.22);
          g.stroke();
        }
      }
    }
    g.lineWidth = r * 0.16;
    g.beginPath();
    g.arc(0, 0, r * 0.16, 0, TAU);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.fill();
    return c;
  }

  class SnowSystem {
    constructor(drift) {
      this.drift = drift;
      this.flakes = [];
      this.sparkles = [];
      this.soft = makeSoftSprite(64);
      this.crystal = makeCrystalSprite(64);
      this.t = 0;
      this.burstLeft = 0;
    }

    get target() {
      return Math.round(ST.effectiveFlakes());
    }

    _layer() {
      const roll = Math.random();
      if (roll < 0.35) return 0;       // far
      if (roll < 0.75) return 1;       // mid
      return 2;                        // near
    }

    _spawnOne(x) {
      const w = window.innerWidth, h = window.innerHeight;
      const layer = this._layer();
      const z = layer === 0 ? 0.25 + Math.random() * 0.15
        : layer === 1 ? 0.55 + Math.random() * 0.2
        : 0.85 + Math.random() * 0.15;
      const base = layer === 0 ? 3 : layer === 1 ? 5.5 : 8;   // radius before scale
      const size = base * ST.CFG.flakeSizeScale * (0.85 + Math.random() * 0.4);
      const layerSpeed = layer === 0 ? 42 : layer === 1 ? 70 : 108;
      const type = Math.random() < 0.45 ? 1 : 0;   // 45% crystals
      const alpha = layer === 0 ? 0.45 : layer === 1 ? 0.7 : 0.95;
      const swayAmp = (layer === 0 ? 6 : layer === 1 ? 12 : 20) * (0.5 + Math.random());
      return {
        x: x !== undefined ? x : Math.random() * (w + 80) - 40,
        y: -30 - Math.random() * 120,
        z,
        r: Math.max(1.6, size),
        type,
        alpha,
        layer,
        vy: layerSpeed * ST.fallSpeed() * (0.85 + Math.random() * 0.35),
        vx: 0,
        swayPhase: Math.random() * TAU,
        swaySpeed: 0.8 + Math.random() * 1.4,
        swayAmp
      };
    }

    _fillToTarget() {
      const target = this.target;
      const perFrame = 60;
      let add = Math.min(target - this.flakes.length, perFrame);
      if (this.burstLeft > 0) {
        add += this.burstLeft;
        this.burstLeft = 0;
      }
      for (let i = 0; i < add; i++) this.flakes.push(this._spawnOne());
    }

    clear() {
      this.flakes.length = 0;
      this.sparkles.length = 0;
    }

    burst(n = 160) {
      this.burstLeft += n;
    }

    update(dt) {
      const W = window.innerWidth, H = window.innerHeight;
      this.t += dt;
      this._fillToTarget();

      const wind = ST.CFG.windBias * 55 * ST.gustScale();
      const gust = Math.sin(this.t * 0.6) * 12 * ST.gustScale();

      const flakes = this.flakes;
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.swayPhase += f.swaySpeed * dt;
        const sway = Math.sin(f.swayPhase) * f.swayAmp;
        f.vx += (wind + gust - f.vx) * Math.min(1, dt * 2);
        f.x += (f.vx + sway) * dt;
        f.y += f.vy * dt;

        // landing
        const surf = this.drift.landingSurface(f.x);
        if (surf && f.y + f.r * 0.6 >= surf.y) {
          this.drift.settle(f.x, f.r * 0.9);
          if (Math.random() < 0.35) this._sparkle(f.x, surf.y);
          if (Math.random() < 0.06) window.api && window.api.addStat('flakesToday', 1);
          flakes.splice(i, 1);
          continue;
        }
        if (f.y - f.r > H + 20 || f.x < -100 || f.x > W + 100) {
          flakes.splice(i, 1);
        }
      }

      // sparkles
      const sp = this.sparkles;
      for (let i = sp.length - 1; i >= 0; i--) {
        sp[i].life -= dt;
        if (sp[i].life <= 0) sp.splice(i, 1);
      }
    }

    _sparkle(x, y) {
      this.sparkles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - Math.random() * 3,
        life: 0.55,
        maxLife: 0.55,
        r: 1 + Math.random() * 2
      });
    }

    draw(ctx) {
      // flakes
      for (const f of this.flakes) {
        const d = f.r * 2;
        ctx.globalAlpha = f.alpha;
        if (f.type === 0) {
          ctx.drawImage(this.soft, f.x - f.r, f.y - f.r, d, d);
        } else {
          ctx.drawImage(this.crystal, f.x - f.r, f.y - f.r, d, d);
        }
      }
      ctx.globalAlpha = 1;

      // landing sparkles (warm gold)
      for (const s of this.sparkles) {
        const p = s.life / s.maxLife;
        ctx.globalAlpha = p;
        ctx.fillStyle = '#ffe9a8';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (0.4 + (1 - p) * 1.6), 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#fff6d8';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (1 - p), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  ST.SnowSystem = SnowSystem;
})();
