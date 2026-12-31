/**
 * 60fps Mobile-Optimized Physics Fireworks Engine (New Year 2027)
 * Adaptive particle budgets, capped mobile DPR, zero per-spark shadowBlur,
 * silky Heart, Willow, Ring, and Chrysanthemum pyrotechnics.
 */

const PALETTES = [
  ['#FEF08A', '#FBBF24', '#F59E0B', '#FFFBEB'], // Champagne Gold
  ['#FDA4AF', '#FB7185', '#E11D48', '#FFE4E6'], // Midnight Rose
  ['#BAE6FD', '#38BDF8', '#818CF8', '#F0F9FF'], // Ice Cyan
  ['#FDE68A', '#FB7185', '#FFFFFF', '#F59E0B'], // Rose-Gold
];

export class FireworksEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.rockets = [];
    this.sparks = [];
    this.intensity = 'waiting';
    this.lastAutoLaunch = 0;
    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.isMobile = false;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.isMobile = rect.width <= 900;
    // Cap DPR cleanly on mobile for locked 60fps performance
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.35 : 2);
    const nw = Math.max(1, Math.floor(rect.width * this.dpr));
    const nh = Math.max(1, Math.floor(rect.height * this.dpr));
    if (this.canvas.width !== nw || this.canvas.height !== nh) {
      this.canvas.width = nw;
      this.canvas.height = nh;
      this.w = nw;
      this.h = nh;
    }
  }

  setIntensity(mode) {
    this.intensity = mode;
  }

  launch({ xNorm = null, targetYNorm = null, shape = null, paletteIdx = null } = {}) {
    this.resize();
    const maxRockets = this.isMobile ? 4 : 8;
    if (this.rockets.length >= maxRockets) return;

    const x = (xNorm !== null ? xNorm : 0.14 + Math.random() * 0.72) * this.w;
    const targetY = (targetYNorm !== null ? targetYNorm : 0.14 + Math.random() * 0.34) * this.h;
    const startY = this.h + 8 * this.dpr;
    const travel = startY - targetY;
    const vy = -(Math.sqrt(2 * 0.14 * this.dpr * travel) * (0.98 + Math.random() * 0.05));
    const vx = (Math.random() - 0.5) * 1.4 * this.dpr;

    const shapes = ['chrysanthemum', 'willow', 'ring', 'heart'];
    const chosenShape = shape || shapes[Math.floor(Math.random() * shapes.length)];
    const pal = PALETTES[paletteIdx !== null ? paletteIdx % PALETTES.length : Math.floor(Math.random() * PALETTES.length)];

    this.rockets.push({ x, y: startY, vx, vy, targetY, shape: chosenShape, palette: pal, px: x, py: startY });
  }

  launchSalvo(count = 5) {
    const capped = this.isMobile ? Math.min(count, 4) : count;
    for (let i = 0; i < capped; i++) {
      setTimeout(() => {
        const xNorm = 0.16 + (i / Math.max(1, capped - 1)) * 0.68 + (Math.random() - 0.5) * 0.05;
        const shape = i === Math.floor(capped / 2) ? 'heart' : i % 2 === 0 ? 'willow' : 'chrysanthemum';
        this.launch({ xNorm, targetYNorm: 0.16 + Math.random() * 0.24, shape });
      }, i * 180);
    }
  }

  explode(rocket) {
    const { x, y, shape, palette } = rocket;
    const dpr = this.dpr;
    const scale = this.isMobile ? 0.72 : 1.0;
    const maxSparks = this.isMobile ? 190 : 440;

    // Trim oldest sparks if over mobile budget to guarantee 60fps
    if (this.sparks.length > maxSparks) {
      this.sparks.splice(0, this.sparks.length - maxSparks + 40);
    }

    if (shape === 'heart') {
      const n = this.isMobile ? 34 : 58;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const speed = 0.23 * dpr * scale;
        this.sparks.push({
          x, y, px: x, py: y,
          vx: hx * speed,
          vy: hy * speed,
          drag: 0.962,
          gravity: 0.026 * dpr,
          color: palette[i % palette.length],
          size: (1.7 + Math.random() * 1.1) * dpr,
          alpha: 1,
          decay: 0.013 + Math.random() * 0.005,
        });
      }
      return;
    }

    if (shape === 'ring') {
      const n = this.isMobile ? 30 : 50;
      const spd = (3.6 + Math.random() * 1.2) * dpr * scale;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2;
        this.sparks.push({
          x, y, px: x, py: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          drag: 0.968,
          gravity: 0.03 * dpr,
          color: palette[i % palette.length],
          size: (1.6 + Math.random() * 1.0) * dpr,
          alpha: 1,
          decay: 0.014 + Math.random() * 0.005,
        });
      }
      return;
    }

    const isWillow = shape === 'willow';
    const count = this.isMobile ? (isWillow ? 34 : 42) : (isWillow ? 64 : 80);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.1 + Math.random() * (isWillow ? 4.2 : 5.1)) * dpr * scale;
      this.sparks.push({
        x, y, px: x, py: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        drag: isWillow ? 0.974 : 0.96,
        gravity: (isWillow ? 0.058 : 0.04) * dpr,
        color: isWillow ? (i % 3 === 0 ? '#FEF08A' : '#FBBF24') : palette[i % palette.length],
        size: (isWillow ? 1.4 : 1.7 + Math.random() * 1.2) * dpr,
        alpha: 1,
        decay: isWillow ? 0.01 + Math.random() * 0.004 : 0.014 + Math.random() * 0.006,
      });
    }
  }

  update(nowMs, energy = 0) {
    this.resize();
    const ctx = this.ctx;

    // Fast trail decay pass
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.globalCompositeOperation = 'lighter';

    const intervals = this.isMobile
      ? { auth: 2200, waiting: 950, ambient: 3200, finale: 650 }
      : { auth: 1850, waiting: 720, ambient: 2500, finale: 450 };
    const interval = (intervals[this.intensity] || 1500) * (1 - Math.min(0.28, energy * 0.3));
    if (nowMs - this.lastAutoLaunch >= interval) {
      this.lastAutoLaunch = nowMs;
      this.launch();
    }

    // Rockets (single-segment fast streak)
    ctx.lineCap = 'round';
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.px = r.x;
      r.py = r.y;
      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.14 * this.dpr;

      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.lineWidth = 2.0 * this.dpr;
      ctx.beginPath();
      ctx.moveTo(r.px, r.py);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();

      if (r.vy >= -0.8 * this.dpr || r.y <= r.targetY) {
        this.explode(r);
        this.rockets.splice(i, 1);
      }
    }

    // Sparks (single-segment fast GPU stroke — zero nested array allocations!)
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.px = s.x;
      s.py = s.y;
      s.vx *= s.drag;
      s.vy *= s.drag;
      s.vy += s.gravity;
      s.x += s.vx;
      s.y += s.vy;
      s.alpha -= s.decay;

      if (s.alpha <= 0.03) {
        this.sparks.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = s.alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.beginPath();
      ctx.moveTo(s.px, s.py);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
