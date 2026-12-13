// Christmas desktop pets: 6 kinds, wandering on the taskbar/ground shelf, draggable.
'use strict';

(function () {
  const ST = window.ST;
  const TAU = Math.PI * 2;

  const KINDS = ['puppy', 'penguin', 'reindeer', 'gingerbread', 'polarBear', 'elf'];

  // ------------------------------------------------------------ sprite art
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function eye(g, x, y, s) {
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
    g.fillStyle = '#20242c';
    g.beginPath(); g.arc(x + s * 0.15, y, s * 0.5, 0, TAU); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(x + s * 0.3, y - s * 0.2, s * 0.18, 0, TAU); g.fill();
  }

  function drawPuppy(g, s) {
    // body
    g.fillStyle = '#c9884f';
    rr(g, 10, 24, 44, 30, 15); g.fill();
    // ears
    g.fillStyle = '#8a5a34';
    rr(g, 8, 8, 12, 24, 6); g.fill();
    rr(g, 44, 8, 12, 24, 6); g.fill();
    // head
    g.fillStyle = '#c9884f';
    g.beginPath(); g.arc(s / 2, 26, 15, 0, TAU); g.fill();
    // muzzle
    g.fillStyle = '#f0d7b8';
    g.beginPath(); g.ellipse(s / 2, 31, 8, 6, 0, 0, TAU); g.fill();
    g.fillStyle = '#3a2a1c';
    g.beginPath(); g.ellipse(s / 2, 29, 3, 2.4, 0, 0, TAU); g.fill();
    eye(g, s / 2 - 6, 23, 3.4);
    eye(g, s / 2 + 6, 23, 3.4);
    // scarf
    g.fillStyle = '#d8453c';
    rr(g, s / 2 - 13, 33, 26, 5, 2.5); g.fill();
  }

  function drawPenguin(g, s) {
    g.fillStyle = '#2b3547';
    g.beginPath(); g.ellipse(s / 2, 32, 19, 24, 0, 0, TAU); g.fill();
    g.fillStyle = '#f5f7fa';
    g.beginPath(); g.ellipse(s / 2, 36, 12, 15, 0, 0, TAU); g.fill();
    g.fillStyle = '#f4a12a';
    g.beginPath(); g.moveTo(s / 2 - 4, 26); g.lineTo(s / 2 + 4, 26); g.lineTo(s / 2, 31); g.closePath(); g.fill();
    eye(g, s / 2 - 5, 23, 3);
    eye(g, s / 2 + 5, 23, 3);
    g.fillStyle = '#f4a12a';
    rr(g, s / 2 - 13, 52, 11, 5, 2.5); g.fill();
    rr(g, s / 2 + 2, 52, 11, 5, 2.5); g.fill();
    g.fillStyle = '#d8453c';
    rr(g, s / 2 - 14, 38, 28, 4, 2); g.fill();
  }

  function drawReindeer(g, s) {
    g.fillStyle = '#a9744a';
    rr(g, 10, 30, 44, 24, 12); g.fill();
    g.fillStyle = '#e8cda4';
    rr(g, 18, 40, 28, 12, 6); g.fill();
    g.fillStyle = '#a9744a';
    g.beginPath(); g.arc(s / 2, 24, 13, 0, TAU); g.fill();
    g.strokeStyle = '#6f4a2c';
    g.lineCap = 'round';
    g.lineWidth = 2.4;
    for (const dx of [-8, 8]) {
      g.beginPath(); g.moveTo(s / 2 + dx, 14); g.lineTo(s / 2 + dx - 5, 3); g.stroke();
      g.beginPath(); g.moveTo(s / 2 + dx - 2, 8); g.lineTo(s / 2 + dx - 7, 4); g.stroke();
      g.beginPath(); g.moveTo(s / 2 + dx - 2, 10); g.lineTo(s / 2 + dx + 3, 5); g.stroke();
    }
    eye(g, s / 2 - 5, 22, 3);
    eye(g, s / 2 + 5, 22, 3);
    g.fillStyle = '#5a3a22';
    g.beginPath(); g.arc(s / 2, 28, 3, 0, TAU); g.fill();
  }

  function drawGingerbread(g, s) {
    g.fillStyle = '#b07a4a';
    rr(g, 14, 20, 36, 34, 14); g.fill();
    g.fillStyle = '#fff';
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    g.beginPath(); g.arc(s / 2, 32, 11, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
    g.fillStyle = '#e74c4c';
    g.beginPath(); g.arc(s / 2 - 7, 44, 2.2, 0, TAU); g.fill();
    g.beginPath(); g.arc(s / 2, 46, 2.2, 0, TAU); g.fill();
    g.beginPath(); g.arc(s / 2 + 7, 44, 2.2, 0, TAU); g.fill();
    eye(g, s / 2 - 5, 24, 3);
    eye(g, s / 2 + 5, 24, 3);
    g.strokeStyle = '#8a5a3a';
    g.lineWidth = 1.6;
    g.beginPath(); g.arc(s / 2, 29, 4, 0.2, Math.PI - 0.2); g.stroke();
  }

  function drawPolarBear(g, s) {
    g.fillStyle = '#f3f5f8';
    g.beginPath(); g.ellipse(s / 2, 34, 20, 22, 0, 0, TAU); g.fill();
    g.beginPath(); g.arc(s / 2 - 14, 16, 6, 0, TAU); g.fill();
    g.beginPath(); g.arc(s / 2 + 14, 16, 6, 0, TAU); g.fill();
    g.fillStyle = '#e5e9ef';
    g.beginPath(); g.arc(s / 2 - 14, 16, 3, 0, TAU); g.fill();
    g.beginPath(); g.arc(s / 2 + 14, 16, 3, 0, TAU); g.fill();
    g.fillStyle = '#2b3547';
    g.beginPath(); g.ellipse(s / 2, 27, 4, 3, 0, 0, TAU); g.fill();
    eye(g, s / 2 - 6, 21, 3);
    eye(g, s / 2 + 6, 21, 3);
    g.fillStyle = '#d8453c';
    rr(g, s / 2 - 14, 33, 28, 4, 2); g.fill();
  }

  function drawElf(g, s) {
    g.fillStyle = '#3aa05a';
    rr(g, 14, 34, 36, 20, 10); g.fill();
    g.fillStyle = '#2f8a4d';
    rr(g, 14, 44, 36, 10, 5); g.fill();
    g.fillStyle = '#f0d0a0';
    g.beginPath(); g.arc(s / 2, 28, 12, 0, TAU); g.fill();
    // pointy ears
    g.fillStyle = '#f0d0a0';
    g.beginPath(); g.moveTo(s / 2 - 11, 26); g.lineTo(s / 2 - 20, 18); g.lineTo(s / 2 - 9, 30); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(s / 2 + 11, 26); g.lineTo(s / 2 + 20, 18); g.lineTo(s / 2 + 9, 30); g.closePath(); g.fill();
    // hat
    g.fillStyle = '#2f8a4d';
    g.beginPath(); g.moveTo(s / 2 - 13, 22); g.lineTo(s / 2 + 13, 22); g.lineTo(s / 2, 2); g.closePath(); g.fill();
    g.fillStyle = '#d8453c';
    g.beginPath(); g.arc(s / 2, 2, 4, 0, TAU); g.fill();
    eye(g, s / 2 - 5, 27, 3);
    eye(g, s / 2 + 5, 27, 3);
    g.strokeStyle = '#c98a5a';
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(s / 2, 32, 3.5, 0.2, Math.PI - 0.2); g.stroke();
  }

  const DRAWERS = [drawPuppy, drawPenguin, drawReindeer, drawGingerbread, drawPolarBear, drawElf];

  function makeSprite(kind) {
    const s = 64;
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    DRAWERS[kind](g, s);
    return c;
  }

  // ------------------------------------------------------------ pets system
  class Pets {
    constructor(drift) {
      this.drift = drift;
      this.sprites = KINDS.map((_, i) => makeSprite(i));
      this.pets = [];
      this.dragging = null;
      this.hovered = null;
      this.rebuild();
    }

    rebuild() {
      const counts = ST.CFG.buddyCounts || [1, 1, 1, 1, 1, 1];
      const enabled = ST.CFG.buddyEnabled;
      const desired = enabled ? counts : [0, 0, 0, 0, 0, 0];
      const byKind = {};
      for (const p of this.pets) {
        byKind[p.kind] = (byKind[p.kind] || 0) + 1;
      }
      // remove excess per kind
      for (let k = 0; k < 6; k++) {
        const want = desired[k] || 0;
        let have = byKind[k] || 0;
        while (have > want) {
          const idx = this.pets.findIndex((p) => p.kind === k);
          if (idx < 0) break;
          this.pets.splice(idx, 1);
          have--;
        }
      }
      // add missing per kind
      for (let k = 0; k < 6; k++) {
        const want = desired[k] || 0;
        let have = this.pets.filter((p) => p.kind === k).length;
        while (have < want) {
          this.pets.push(this._makePet(k));
          have++;
        }
      }
    }

    _makePet(kind) {
      const W = window.innerWidth;
      const x = 60 + Math.random() * Math.max(40, W - 120);
      return {
        kind,
        x,
        y: 0,
        dir: Math.random() < 0.5 ? 1 : -1,
        speed: 18 + Math.random() * 22,
        phase: Math.random() * TAU,
        idleT: 0,
        bob: 0,
        scale: 0.8 + Math.random() * 0.2
      };
    }

    _groundShelf() {
      // pets live on the taskbar shelf if present, otherwise the ground shelf
      return this.drift.shelves.find((s) => s.id === 'taskbar' || s.id === 'taskbarTop')
        || this.drift.shelves.find((s) => s.id === 'ground')
        || null;
    }

    _surfaceY(x) {
      const s = this._groundShelf();
      if (!s) return window.innerHeight - 24;
      if (x < s.x0 || x > s.x1) return s.baseY;
      return this.drift.surfaceY(s, x);
    }

    update(dt) {
      const shelf = this._groundShelf();
      const minX = shelf ? shelf.x0 : 0;
      const maxX = shelf ? shelf.x1 : window.innerWidth;

      for (const p of this.pets) {
        if (this.dragging === p) continue;
        p.phase += dt;
        p.idleT -= dt;
        if (p.idleT <= 0) {
          if (Math.random() < 0.35) p.dir = Math.random() < 0.5 ? 1 : -1;
          p.idleT = 1 + Math.random() * 3;
        }
        p.x += p.dir * p.speed * dt;
        const sy = this._surfaceY(p.x);
        const groundY = sy - 30 * p.scale;
        // fall onto surface
        p.y += Math.min(groundY - p.y, 600 * dt);
        if (p.x < minX + 18) { p.x = minX + 18; p.dir = 1; }
        if (p.x > maxX - 18) { p.x = maxX - 18; p.dir = -1; }
      }
    }

    hitTest(x, y) {
      for (let i = this.pets.length - 1; i >= 0; i--) {
        const p = this.pets[i];
        const hw = 22 * p.scale, hh = 30 * p.scale;
        if (Math.abs(x - p.x) < hw && Math.abs(y - (p.y + 15 * p.scale)) < hh) return p;
      }
      return null;
    }

    // returns true if any pet is under the cursor
    hover(x, y) {
      this.hovered = this.hitTest(x, y);
      return !!this.hovered;
    }

    startDrag(pet) {
      this.dragging = pet;
    }

    drag(x, y) {
      if (this.dragging) {
        this.dragging.x += (x - this.dragging.x) * 0.5;
        this.dragging.y += (y - 30 * this.dragging.scale - this.dragging.y) * 0.5;
      }
    }

    endDrag() {
      this.dragging = null;
    }

    draw(ctx, t) {
      for (const p of this.pets) {
        const bobbing = this.dragging === p ? 0 : Math.sin(p.phase * 3) * 2;
        const s = 64 * p.scale;
        const x = p.x;
        const y = (this.dragging === p ? p.y + 15 * p.scale : p.y + 30 * p.scale + bobbing);
        ctx.save();
        ctx.translate(x, y);
        if (this.dragging === p) {
          ctx.scale(1.06, 0.94); // jelly squash while held
        } else {
          ctx.scale(p.dir, 1);
        }
        ctx.drawImage(this.sprites[p.kind], -s / 2, -s, s, s);
        ctx.restore();
      }
    }
  }

  ST.Pets = Pets;
  ST.PetKinds = KINDS;
})();
