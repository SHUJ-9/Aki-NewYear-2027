/**
 * Real-Time 60fps Physics Fireworks Engine (New Year 2027 Edition)
 * Supports Chrysanthemum, Golden Willow, Neon Ring, and Romantic Heart shells
 * with luminous trails, air drag, gravity, twinkling embers, and audio-FFT pacing.
 */

const PALETTES = [
  ['#FEF08A', '#FBBF24', '#F59E0B', '#FFFBEB'], // Champagne Gold
  ['#FDA4AF', '#FB7185', '#E11D48', '#FFE4E6'], // Midnight Rose
  ['#BAE6FD', '#38BDF8', '#818CF8', '#F0F9FF'], // Ice Cyan & Starlight
  ['#FDE68A', '#FB7185', '#FFFFFF', '#F59E0B'], // Rose-Gold Celebration
  ['#DDD6FE', '#C084FC', '#F472B6', '#FFFFFF'], // Velvet Violet
];

export class FireworksEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rockets = [];
    this.sparks = [];
    this.flashes = [];
    this.intensity = 'waiting'; // 'auth' | 'waiting' | 'ambient' | 'finale'
    this.lastAutoLaunch = 0;
    this.w = 1;
    this.h = 1;
    this.dpr = 1;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, Math.floor(rect.width * this.dpr));
    this.h = Math.max(1, Math.floor(rect.height * this.dpr));
    if (this.canvas.width !== this.w || this.canvas.height !== this.h) {
      this.canvas.width = this.w;
      this.canvas.height = this.h;
    }
  }

  setIntensity(mode) {
    this.intensity = mode;
  }

  launch({ xNorm = null, targetYNorm = null, shape = null, paletteIdx = null } = {}) {
    this.resize();
    const x = (xNorm !== null ? xNorm : 0.14 + Math.random() * 0.72) * this.w;
    const targetY = (targetYNorm !== null ? targetYNorm : 0.14 + Math.random() * 0.34) * this.h;
    const startY = this.h + 10 * this.dpr;
    const travel = startY - targetY;
    const vy = -(Math.sqrt(2 * 0.14 * this.dpr * travel) * (0.98 + Math.random() * 0.06));
    const vx = (Math.random() - 0.5) * 1.6 * this.dpr;

    const shapes = ['chrysanthemum', 'willow', 'ring', 'heart'];
    const chosenShape = shape || shapes[Math.floor(Math.random() * shapes.length)];
    const pal = PALETTES[paletteIdx !== null ? paletteIdx % PALETTES.length : Math.floor(Math.random() * PALETTES.length)];

    this.rockets.push({
      x,
      y: startY,
      vx,
      vy,
      targetY,
      shape: chosenShape,
      palette: pal,
      trail: [],
    });
  }

  launchSalvo(count = 5) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const xNorm = 0.15 + (i / Math.max(1, count - 1)) * 0.7 + (Math.random() - 0.5) * 0.06;
        const shape = i === Math.floor(count / 2) ? 'heart' : i % 2 === 0 ? 'willow' : 'chrysanthemum';
        this.launch({ xNorm, targetYNorm: 0.16 + Math.random() * 0.24, shape });
      }, i * 165);
    }
  }

  explode(rocket) {
    const { x, y, shape, palette } = rocket;
    const dpr = this.dpr;
    const isMobile = this.w / dpr < 700;
    const scale = isMobile ? 0.72 : 1.0;

    // Subtle sky bloom flash at explosion point
    this.flashes.push({ x, y, r: 95 * dpr * scale, color: palette[0], alpha: 0.26 });

    if (shape === 'heart') {
      const n = isMobile ? 48 : 68;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        // Parametric heart curve
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const speed = 0.24 * dpr * scale;
        this.sparks.push({
          x,
          y,
          vx: hx * speed + (Math.random() - 0.5) * 0.35 * dpr,
          vy: hy * speed + (Math.random() - 0.5) * 0.35 * dpr,
          drag: 0.962,
          gravity: 0.028 * dpr,
          color: palette[i % palette.length],
          size: (1.9 + Math.random() * 1.4) * dpr,
          alpha: 1,
          decay: 0.0115 + Math.random() * 0.005,
          twinkle: true,
          trail: [],
        });
      }
      return;
    }

    if (shape === 'ring') {
      const n = isMobile ? 42 : 58;
      const spd = (3.8 + Math.random() * 1.4) * dpr * scale;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          drag: 0.968,
          gravity: 0.032 * dpr,
          color: palette[i % palette.length],
          size: (1.7 + Math.random() * 1.2) * dpr,
          alpha: 1,
          decay: 0.013 + Math.random() * 0.005,
          twinkle: i % 2 === 0,
          trail: [],
        });
      }
      return;
    }

    const isWillow = shape === 'willow';
    const count = isMobile ? (isWillow ? 50 : 62) : (isWillow ? 76 : 92);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.1 + Math.random() * (isWillow ? 4.4 : 5.4)) * dpr * scale;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        drag: isWillow ? 0.974 : 0.96,
        gravity: (isWillow ? 0.062 : 0.042) * dpr,
        color: isWillow ? (i % 3 === 0 ? '#FEF08A' : '#FBBF24') : palette[i % palette.length],
        size: (isWillow ? 1.5 : 1.8 + Math.random() * 1.5) * dpr,
        alpha: 1,
        decay: isWillow ? 0.0085 + Math.random() * 0.004 : 0.0125 + Math.random() * 0.007,
        twinkle: Math.random() > 0.35,
        trail: [],
      });
    }
  }

  update(nowMs, energy = 0) {
    this.resize();
    const ctx = this.ctx;

    // Gentle fade-out persistence for silky pyrotechnic trails (transparent canvas!)
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.globalCompositeOperation = 'lighter';

    // Intensity-controlled automatic launches
    const intervals = {
      auth: 1850,
      waiting: 720,
      ambient: 2600,
      finale: 440,
    };
    const interval = (intervals[this.intensity] || 1500) * (1 - Math.min(0.32, energy * 0.35));
    if (nowMs - this.lastAutoLaunch >= interval) {
      this.lastAutoLaunch = nowMs;
      this.launch();
      if (this.intensity === 'finale' && Math.random() > 0.45) {
        this.launch();
      }
    }

    // Draw subtle bloom flashes
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.alpha *= 0.86;
      if (f.alpha < 0.01) {
        this.flashes.splice(i, 1);
        continue;
      }
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, f.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Update & render rising rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 9) r.trail.shift();

      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.14 * this.dpr;

      if (r.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(r.trail[0].x, r.trail[0].y);
        for (let t = 1; t < r.trail.length; t++) {
          ctx.lineTo(r.trail[t].x, r.trail[t].y);
        }
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)';
        ctx.lineWidth = 2.0 * this.dpr;
        ctx.stroke();
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.2 * this.dpr, 0, Math.PI * 2);
      ctx.fill();

      if (r.vy >= -0.8 * this.dpr || r.y <= r.targetY) {
        this.explode(r);
        this.rockets.splice(i, 1);
      }
    }

    // Update & render sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 5) s.trail.shift();

      s.vx *= s.drag;
      s.vy *= s.drag;
      s.vy += s.gravity;
      s.x += s.vx;
      s.y += s.vy;
      s.alpha -= s.decay;

      if (s.alpha <= 0.02) {
        this.sparks.splice(i, 1);
        continue;
      }

      const flicker = s.twinkle ? 0.65 + 0.35 * Math.sin(nowMs * 0.025 + i * 1.7) : 1;
      const a = Math.max(0, s.alpha * flicker);

      if (s.trail.length > 1) {
        ctx.save();
        ctx.globalAlpha = a * 0.65;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size * 0.85;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.trail[0].x, s.trail[0].y);
        for (let t = 1; t < s.trail.length; t++) ctx.lineTo(s.trail[t].x, s.trail[t].y);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.globalCompositeOperation = 'source-over';
  }
}
