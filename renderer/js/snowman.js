// Snowballs + snowmen: roll a snowball by dragging over snow, stack three into a snowman.
'use strict';

(function () {
  const ST = window.ST;
  const TAU = Math.PI * 2;
  const BALL_START = 3;
  const BALL_MAX = 28;
  const MAX_BALLS = 20;

  class SnowmanSystem {
    constructor(drift) {
      this.drift = drift;
      this.balls = [];
      this.snowmen = [];
      this.rolling = null;   // ball currently being rolled/dragged
      this.hovered = null;
    }

    _surfaceY(x) {
      const ls = this.drift.landingSurface(x);
      return ls ? ls.y : window.innerHeight - 20;
    }

    // ---------------------------------------------------------------- balls

    beginRoll(x, y) {
      if (!ST.CFG.snowballsEnabled) return null;
      const sy = this._surfaceY(x);
      if (Math.abs(y - sy) > 60) return null;   // must be near the surface
      const ball = { x, y: sy - BALL_START, r: BALL_START, stack: 0, rolling: true };
      this.balls.push(ball);
      while (this.balls.length > MAX_BALLS) this.balls.shift();
      this.rolling = ball;
      return ball;
    }

    hitTest(x, y) {
      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        if (Math.hypot(x - b.x, y - b.y) <= b.r + 6) return b;
      }
      return null;
    }

    hover(x, y) {
      this.hovered = this.hitTest(x, y);
      return !!this.hovered;
    }

    startDrag(ball) {
      this.rolling = ball;
      ball.rolling = true;
    }

    drag(x, y) {
      const b = this.rolling;
      if (!b) return;
      const prevX = b.x;
      b.x = x;
      // grow while rolling over snow
      const gathered = this.drift.removeAt(x, 1.4);
      if (gathered > 0.01 && b.r < BALL_MAX) {
        b.r = Math.min(BALL_MAX, b.r + 0.16 + gathered * 0.02);
      }
      b.y = this._surfaceY(b.x) - b.r;
    }

    endDrag() {
      const b = this.rolling;
      if (!b) return;
      b.rolling = false;
      // try to stack onto a nearby ball
      const near = this.balls
        .filter((o) => o !== b && Math.abs(o.x - b.x) < (o.r + b.r) * 0.7)
        .sort((a, c) => (c.stack - a.stack))[0];
      if (near && near.stack < 2) {
        b.stack = near.stack + 1;
        b.x = near.x;
        b.y = near.y - near.r - b.r;
        if (b.stack === 2) this._makeSnowman(b);
      } else {
        b.stack = 0;
        b.y = this._surfaceY(b.x) - b.r;
      }
      this.rolling = null;
    }

    _makeSnowman(top) {
      // find the three-ball stack
      const stack = this.balls.filter((o) => Math.abs(o.x - top.x) < 8);
      if (stack.length < 3) return;
      stack.sort((a, c) => c.r - a.r);
      const base = stack[0];
      const bottomY = this._surfaceY(base.x);
      this.snowmen.push({ x: base.x, bottomY, r: base.r, tw: Math.random() * TAU });
      // remove the stacked balls
      this.balls = this.balls.filter((o) => !stack.includes(o));
      if (Math.random() < 0.5) window.api && window.api.addStat('snowmenBuilt', 1);
    }

    buildRandomSnowman() {
      const W = window.innerWidth;
      const x = 60 + Math.random() * Math.max(40, W - 120);
      const r = 14 + Math.random() * 10;
      this.snowmen.push({ x, bottomY: this._surfaceY(x), r, tw: Math.random() * TAU });
      window.api && window.api.addStat('snowmenBuilt', 1);
    }

    clearAll() {
      this.balls.length = 0;
      this.snowmen.length = 0;
      this.rolling = null;
    }

    update(dt) {
      // resting balls settle onto the current surface (snow may melt/clear)
      for (const b of this.balls) {
        if (b === this.rolling) continue;
        if (b.stack === 0) b.y = this._surfaceY(b.x) - b.r;
      }
      for (const sm of this.snowmen) {
        sm.bottomY = this._surfaceY(sm.x);
      }
    }

    // ---------------------------------------------------------------- draw

    _drawBall(ctx, b) {
      const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.2, b.x, b.y, b.r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.75, '#eef4fb');
      g.addColorStop(1, '#cdd9e8');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    _drawSnowman(ctx, sm) {
      const R = sm.r;
      const cy = sm.bottomY;
      const rad = [R, R * 0.72, R * 0.5];
      const ys = [cy - R, cy - R * 2 - R * 0.44, cy - R * 2 - R * 0.72 * 2 - R * 0.36];
      const cols = ['#ffffff', '#f6fafd', '#ffffff'];
      for (let i = 0; i < 3; i++) {
        const g = ctx.createRadialGradient(sm.x - rad[i] * 0.35, ys[i] - rad[i] * 0.4, rad[i] * 0.2, sm.x, ys[i], rad[i]);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(1, '#d6e2f0');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sm.x, ys[i], rad[i], 0, TAU);
        ctx.fill();
      }
      // face (top ball)
      const fx = sm.x, fy = ys[2];
      const fr = rad[2];
      ctx.fillStyle = '#2b3547';
      ctx.beginPath(); ctx.arc(fx - fr * 0.35, fy - fr * 0.15, fr * 0.13, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(fx + fr * 0.35, fy - fr * 0.15, fr * 0.13, 0, TAU); ctx.fill();
      // carrot nose
      ctx.fillStyle = '#ff8a3d';
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + fr * 0.9, fy + fr * 0.15);
      ctx.lineTo(fx, fy + fr * 0.25);
      ctx.closePath(); ctx.fill();
      // scarf
      ctx.fillStyle = '#d8453c';
      ctx.fillRect(fx - fr * 0.85, fy + fr * 0.7, fr * 1.7, fr * 0.34);
      // twig arms
      ctx.strokeStyle = '#8a5a3a';
      ctx.lineWidth = fr * 0.12;
      ctx.lineCap = 'round';
      for (const d of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sm.x + d * rad[1] * 0.9, ys[1] + rad[1] * 0.1);
        ctx.lineTo(sm.x + d * rad[1] * 1.6, ys[1] - rad[1] * 0.5);
        ctx.stroke();
      }
    }

    draw(ctx) {
      for (const sm of this.snowmen) this._drawSnowman(ctx, sm);
      for (const b of this.balls) this._drawBall(ctx, b);
    }
  }

  ST.SnowmanSystem = SnowmanSystem;
})();
