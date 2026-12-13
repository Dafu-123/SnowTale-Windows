// Snow accumulation: per-shelf height maps, drift drawing, settling, clearing.
'use strict';

(function () {
  const ST = window.ST;

  const TAU = Math.PI * 2;

  class Drift {
    constructor() {
      this.shelves = [];
      this.rebuild();
    }

    rebuild() {
      const newShelves = (ST.shelves || []).map((s) => {
        const cols = Math.max(1, Math.ceil((s.x1 - s.x0) / ST.colW));
        const heights = new Float32Array(cols);
        return { id: s.id, x0: s.x0, x1: s.x1, baseY: s.baseY, dir: s.dir, maxDepth: s.maxDepth, heights };
      });
      // Try to preserve existing snow when toggles change geometry.
      for (const ns of newShelves) {
        const old = this.shelves.find((o) => o.id === ns.id && Math.abs(o.baseY - ns.baseY) < 4);
        if (old) {
          const n = Math.min(old.heights.length, ns.heights.length);
          for (let i = 0; i < n; i++) ns.heights[i] = old.heights[i];
        }
      }
      this.shelves = newShelves;
    }

    colOf(shelf, x) {
      return Math.max(0, Math.min(shelf.heights.length - 1, Math.floor((x - shelf.x0) / ST.colW)));
    }

    surfaceY(shelf, x) {
      const c = this.colOf(shelf, x);
      const h = shelf.heights[c];
      return shelf.dir === -1 ? shelf.baseY - h : shelf.baseY + h;
    }

    // The topmost surface a falling flake would hit at x, or null.
    landingSurface(x) {
      let best = null;
      for (const s of this.shelves) {
        if (x < s.x0 || x > s.x1) continue;
        const y = this.surfaceY(s, x);
        if (!best || y < best.y) best = { shelf: s, y };
      }
      return best;
    }

    // Add `amount` px of snow at x; returns the new surface Y at x.
    settle(x, amount) {
      const ls = this.landingSurface(x);
      if (!ls) return null;
      const s = ls.shelf;
      const c = this.colOf(s, x);
      const before = s.heights[c];
      s.heights[c] = Math.min(s.maxDepth, s.heights[c] + amount);
      const gained = s.heights[c] - before;
      // spill overflow sideways for a natural drift shape
      if (gained < amount) {
        const spill = amount - gained;
        this._spill(s, c, spill, 4);
      }
      // gentle local smoothing
      this._smooth(s, c);
      return this.surfaceY(s, x);
    }

    _spill(s, c, amount, budget) {
      if (budget <= 0 || amount <= 0.001) return;
      let remaining = amount;
      const maxC = s.heights.length - 1;
      for (let off = 1; off <= 3 && remaining > 0.001; off++) {
        for (const dir of [1, -1]) {
          const cc = c + dir * off;
          if (cc < 0 || cc > maxC) continue;
          const space = s.maxDepth - s.heights[cc];
          if (space <= 0) continue;
          const add = Math.min(space, remaining * 0.4);
          s.heights[cc] += add;
          remaining -= add;
        }
      }
    }

    _smooth(s, c) {
      const n = s.heights.length;
      for (let i = Math.max(1, c - 1); i <= Math.min(n - 2, c + 1); i++) {
        const avg = (s.heights[i - 1] + s.heights[i] + s.heights[i + 1]) / 3;
        s.heights[i] = s.heights[i] * 0.7 + avg * 0.3;
      }
    }

    // Remove snow (used when a snowball rolls over / plow clears).
    removeAt(x, amount) {
      const ls = this.landingSurface(x);
      if (!ls) return 0;
      const s = ls.shelf;
      const c = this.colOf(s, x);
      const before = s.heights[c];
      s.heights[c] = Math.max(0, s.heights[c] - amount);
      return before - s.heights[c];
    }

    // Plow clears a swath centered at x of half-width w.
    plowClear(x, w) {
      let cleared = 0;
      for (const s of this.shelves) {
        if (x + w < s.x0 || x - w > s.x1) continue;
        const c0 = this.colOf(s, Math.max(s.x0, x - w));
        const c1 = this.colOf(s, Math.min(s.x1, x + w));
        for (let c = c0; c <= c1; c++) {
          cleared += s.heights[c];
          s.heights[c] = 0;
        }
      }
      return cleared;
    }

    // Shake snow off near a point (used by "摇落积雪").
    shakeOff(x, radius) {
      for (const s of this.shelves) {
        const c0 = this.colOf(s, Math.max(s.x0, x - radius));
        const c1 = this.colOf(s, Math.min(s.x1, x + radius));
        for (let c = c0; c <= c1; c++) {
          s.heights[c] *= 0.35;
        }
      }
    }

    maxFillFraction() {
      let worst = 0;
      for (const s of this.shelves) {
        let sum = 0;
        for (let i = 0; i < s.heights.length; i++) sum += s.heights[i];
        const frac = sum / (s.heights.length * s.maxDepth);
        if (frac > worst) worst = frac;
      }
      return worst;
    }

    // Draw all drift surfaces.
    draw(ctx) {
      for (const s of this.shelves) {
        this._drawShelf(ctx, s);
      }
    }

    _drawShelf(ctx, s) {
      // Skip empty shelves so a bare taskbar edge doesn't get a thin white line.
      let has = 0;
      for (let i = 0; i < s.heights.length; i++) has += s.heights[i];
      if (has < 1) return;

      const n = s.heights.length;
      const x0 = s.x0, x1 = s.x1;
      // Build a smoothed surface polyline.
      const pts = [];
      const step = Math.max(1, (x1 - x0) / n);
      for (let i = 0; i <= n; i++) {
        const xx = x0 + i * step;
        const c = Math.min(n - 1, i);
        const h = s.heights[c];
        const yy = s.dir === -1 ? s.baseY - h : s.baseY + h;
        pts.push([xx, yy]);
      }

      const grad = ctx.createLinearGradient(0, s.baseY - 60, 0, s.baseY);
      grad.addColorStop(0, 'rgba(255,255,255,0.97)');
      grad.addColorStop(0.7, 'rgba(240,247,255,0.97)');
      grad.addColorStop(1, 'rgba(214,232,250,0.95)');

      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const [px, py] = pts[i - 1];
        const [cx, cy] = pts[i];
        const mx = (px + cx) / 2;
        ctx.quadraticCurveTo(px, py, mx, (py + cy) / 2);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);
      // close down to the shelf base and back
      ctx.lineTo(x1, s.baseY + 2);
      ctx.lineTo(x0, s.baseY + 2);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // warm top highlight
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const [px, py] = pts[i - 1];
        const [cx, cy] = pts[i];
        const mx = (px + cx) / 2;
        ctx.quadraticCurveTo(px, py, mx, (py + cy) / 2);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  ST.Drift = Drift;
})();
