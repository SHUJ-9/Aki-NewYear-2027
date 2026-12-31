/**
 * Unified 60fps Midnight Fireworks Sky + Water Reflection + Couple Watching Scene
 * Pure single-canvas GPU-friendly renderer for locked 60fps on any cellphone & PC.
 * Features:
 *  - Deep starry midnight sky + subtle crescent moon + distant horizon glow
 *  - Physics fireworks (Heart, Golden Willow, Chrysanthemum, Neon Ring)
 *  - Live shimmering firework reflections across calm midnight water
 *  - Romantic anime-cinema silhouette of 2 people sitting side-by-side (boy & girl)
 *    with dynamic firework rim-lighting & gentle hair/breathing animation
 */

const PALETTES = [
  ['#FEF08A', '#FBBF24', '#F59E0B', '#FFFBEB'], // Champagne Gold
  ['#FDA4AF', '#FB7185', '#E11D48', '#FFE4E6'], // Midnight Rose
  ['#BAE6FD', '#38BDF8', '#818CF8', '#F0F9FF'], // Ice Cyan & Starlight
  ['#FDE68A', '#FB7185', '#FFFFFF', '#F59E0B'], // Rose-Gold Celebration
  ['#E9D5FF', '#C084FC', '#F472B6', '#FFFFFF'], // Velvet Violet
];

export class NightSkyScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.rockets = [];
    this.sparks = [];
    this.skyGlows = [];
    this.stars = [];
    this.intensity = 'waiting'; // 'auth' | 'waiting' | 'letter' | 'pure' | 'finale'
    this.lastAutoLaunch = 0;
    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.isMobile = false;
    this.rimColor = '#FBBF24';
    this.rimStrength = 0;

    this.initStars();
  }

  initStars() {
    this.stars = [];
    for (let i = 0; i < 85; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.68,
        r: 0.6 + Math.random() * 1.35,
        phase: Math.random() * Math.PI * 2,
        speed: 0.0012 + Math.random() * 0.0024,
      });
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.isMobile = rect.width <= 900;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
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
    const maxRockets = this.isMobile ? 5 : 9;
    if (this.rockets.length >= maxRockets) return;

    const x = (xNorm !== null ? xNorm : 0.12 + Math.random() * 0.76) * this.w;
    const targetY = (targetYNorm !== null ? targetYNorm : 0.12 + Math.random() * 0.36) * this.h;
    const horizonY = this.h * 0.77;
    const travel = Math.max(80 * this.dpr, horizonY - targetY);
    const vy = -(Math.sqrt(2 * 0.145 * this.dpr * travel) * (0.98 + Math.random() * 0.05));
    const vx = (Math.random() - 0.5) * 1.2 * this.dpr;

    const shapes = ['chrysanthemum', 'willow', 'ring', 'heart', 'chrysanthemum'];
    const chosenShape = shape || shapes[Math.floor(Math.random() * shapes.length)];
    const pal = PALETTES[paletteIdx !== null ? paletteIdx % PALETTES.length : Math.floor(Math.random() * PALETTES.length)];

    this.rockets.push({
      x,
      y: horizonY,
      px: x,
      py: horizonY,
      vx,
      vy,
      targetY,
      shape: chosenShape,
      palette: pal,
    });
  }

  launchSalvo(count = 5) {
    const capped = this.isMobile ? Math.min(count, 4) : count;
    for (let i = 0; i < capped; i++) {
      setTimeout(() => {
        const xNorm = 0.15 + (i / Math.max(1, capped - 1)) * 0.7 + (Math.random() - 0.5) * 0.05;
        const shape = i === Math.floor(capped / 2) ? 'heart' : i % 2 === 0 ? 'willow' : 'chrysanthemum';
        this.launch({ xNorm, targetYNorm: 0.14 + Math.random() * 0.25, shape });
      }, i * 175);
    }
  }

  explode(rocket) {
    const { x, y, shape, palette } = rocket;
    const dpr = this.dpr;
    const scale = this.isMobile ? 0.78 : 1.05;
    const maxSparks = this.isMobile ? 220 : 480;

    if (this.sparks.length > maxSparks) {
      this.sparks.splice(0, this.sparks.length - maxSparks + 50);
    }

    // Add soft sky glow + boost couple rim-light in explosion color!
    this.skyGlows.push({ x, y, r: 150 * dpr * scale, color: palette[0], alpha: 0.28 });
    this.rimColor = palette[0];
    this.rimStrength = Math.min(1, this.rimStrength + 0.72);

    if (shape === 'heart') {
      const n = this.isMobile ? 38 : 64;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const speed = 0.24 * dpr * scale;
        this.sparks.push({
          x, y, px: x, py: y,
          vx: hx * speed,
          vy: hy * speed,
          drag: 0.962,
          gravity: 0.025 * dpr,
          color: palette[i % palette.length],
          size: (1.8 + Math.random() * 1.1) * dpr,
          alpha: 1,
          decay: 0.0115 + Math.random() * 0.004,
          twinkle: true,
        });
      }
      return;
    }

    if (shape === 'ring') {
      const n = this.isMobile ? 34 : 56;
      const spd = (3.8 + Math.random() * 1.2) * dpr * scale;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2;
        this.sparks.push({
          x, y, px: x, py: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          drag: 0.968,
          gravity: 0.028 * dpr,
          color: palette[i % palette.length],
          size: (1.7 + Math.random() * 1.0) * dpr,
          alpha: 1,
          decay: 0.0125 + Math.random() * 0.004,
          twinkle: i % 2 === 0,
        });
      }
      return;
    }

    const isWillow = shape === 'willow';
    const count = isMobileCount(this.isMobile, isWillow);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.1 + Math.random() * (isWillow ? 4.4 : 5.4)) * dpr * scale;
      this.sparks.push({
        x, y, px: x, py: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        drag: isWillow ? 0.974 : 0.96,
        gravity: (isWillow ? 0.056 : 0.038) * dpr,
        color: isWillow ? (i % 3 === 0 ? '#FEF08A' : '#FBBF24') : palette[i % palette.length],
        size: (isWillow ? 1.5 : 1.8 + Math.random() * 1.2) * dpr,
        alpha: 1,
        decay: isWillow ? 0.009 + Math.random() * 0.004 : 0.0125 + Math.random() * 0.006,
        twinkle: Math.random() > 0.35,
      });
    }
  }

  drawSkyAndWater(ctx, nowMs) {
    const w = this.w;
    const h = this.h;
    const horizonY = h * 0.77;

    // 1. Rich Midnight Sky Gradient
    const skyG = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyG.addColorStop(0, '#030612');
    skyG.addColorStop(0.45, '#080e24');
    skyG.addColorStop(0.82, '#121836');
    skyG.addColorStop(1, '#1d1c3a');
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, w, horizonY + 2);

    // 2. Twinkling Stars
    for (let i = 0; i < this.stars.length; i++) {
      const st = this.stars[i];
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(nowMs * st.speed + st.phase));
      ctx.fillStyle = `rgba(241, 245, 249, ${tw * 0.78})`;
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.r * this.dpr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Soft Crescent Moon in upper right
    const mx = w * (this.isMobile ? 0.84 : 0.86);
    const my = h * 0.13;
    const mr = (this.isMobile ? 16 : 22) * this.dpr;
    const moonGlow = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 4.2);
    moonGlow.addColorStop(0, 'rgba(254, 249, 195, 0.22)');
    moonGlow.addColorStop(0.5, 'rgba(254, 240, 138, 0.06)');
    moonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#070c1f';
    ctx.beginPath();
    ctx.arc(mx + mr * 0.38, my - mr * 0.14, mr * 0.88, 0, Math.PI * 2);
    ctx.fill();

    // 4. Calm Midnight Lake Water below horizon
    const waterG = ctx.createLinearGradient(0, horizonY, 0, h);
    waterG.addColorStop(0, '#141733');
    waterG.addColorStop(0.45, '#0a0e20');
    waterG.addColorStop(1, '#04060e');
    ctx.fillStyle = waterG;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Subtle distant shoreline silhouette along horizon
    ctx.fillStyle = '#080b18';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 2);
    ctx.quadraticCurveTo(w * 0.18, horizonY - 14 * this.dpr, w * 0.38, horizonY - 4 * this.dpr);
    ctx.quadraticCurveTo(w * 0.65, horizonY - 18 * this.dpr, w, horizonY - 3 * this.dpr);
    ctx.lineTo(w, horizonY + 4 * this.dpr);
    ctx.lineTo(0, horizonY + 4 * this.dpr);
    ctx.closePath();
    ctx.fill();
  }

  drawCoupleWatching(ctx, nowMs) {
    const w = this.w;
    const h = this.h;
    const dpr = this.dpr;
    const t = nowMs * 0.001;

    // Gentle hill / rooftop viewing silhouette across the bottom
    const groundY = h * (this.isMobile ? 0.905 : 0.90);
    const scale = (this.isMobile ? Math.min(w / (390 * dpr), 1.08) * 0.84 : Math.min(h / (900 * dpr), 1.15)) * dpr;

    ctx.save();

    // Foreground hilltop curve
    const hillG = ctx.createLinearGradient(0, groundY - 26 * scale, 0, h);
    hillG.addColorStop(0, '#090d19');
    hillG.addColorStop(1, '#020409');
    ctx.fillStyle = hillG;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, groundY + 18 * scale);
    ctx.quadraticCurveTo(w * 0.5, groundY - 26 * scale, w, groundY + 20 * scale);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Subtle rim light along top ridge of hilltop when fireworks explode
    if (this.rimStrength > 0.02) {
      ctx.save();
      ctx.globalAlpha = this.rimStrength * 0.36;
      ctx.strokeStyle = this.rimColor;
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      ctx.moveTo(0, groundY + 18 * scale);
      ctx.quadraticCurveTo(w * 0.5, groundY - 26 * scale, w, groundY + 20 * scale);
      ctx.stroke();
      ctx.restore();
    }

    // Couple centered on the hilltop looking UP at the fireworks!
    const cx = w * 0.5;
    const baseY = groundY - 3 * scale;
    const breatheBoy = Math.sin(t * 1.45) * 1.2 * scale;
    const breatheGirl = Math.sin(t * 1.45 + 0.6) * 1.2 * scale;
    const hairSway = Math.sin(t * 1.9) * 3.5 * scale;

    // Subtle ambient firework backlight behind the couple
    if (this.rimStrength > 0.03) {
      const aura = ctx.createRadialGradient(cx, baseY - 56 * scale, 8 * scale, cx, baseY - 46 * scale, 118 * scale);
      aura.addColorStop(0, this.rimColor);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = this.rimStrength * 0.22;
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, baseY - 46 * scale, 118 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const drawCouplePaths = (isRimPass) => {
      // ===== BOY (LEFT — Jush) =====
      const bx = cx - 26 * scale;
      const by = baseY + breatheBoy;

      // Seated torso & relaxed shoulders (hoodie silhouette)
      ctx.beginPath();
      ctx.moveTo(bx - 30 * scale, by + 26 * scale);
      ctx.bezierCurveTo(bx - 32 * scale, by - 14 * scale, bx - 25 * scale, by - 46 * scale, bx - 10 * scale, by - 52 * scale);
      ctx.lineTo(bx + 12 * scale, by - 52 * scale);
      // Right arm draped warmly behind/toward her shoulder!
      ctx.bezierCurveTo(bx + 26 * scale, by - 46 * scale, bx + 38 * scale, by - 34 * scale, bx + 42 * scale, by - 22 * scale);
      ctx.lineTo(bx + 28 * scale, by + 26 * scale);
      ctx.closePath();
      if (isRimPass) ctx.stroke(); else ctx.fill();

      // Boy neck & head tilted slightly upward watching fireworks
      ctx.beginPath();
      ctx.ellipse(bx + 1 * scale, by - 71 * scale, 16.5 * scale, 18.5 * scale, 0.08, 0, Math.PI * 2);
      if (isRimPass) ctx.stroke(); else ctx.fill();

      // Natural layered hair tuft silhouette
      if (!isRimPass) {
        ctx.beginPath();
        ctx.arc(bx - 1 * scale, by - 75 * scale, 17.2 * scale, Math.PI * 0.9, Math.PI * 2.15);
        ctx.fill();
      }

      // ===== GIRL (RIGHT — Aki, leaning gently toward his shoulder!) =====
      const gx = cx + 23 * scale;
      const gy = baseY + breatheGirl;

      // Seated torso leaning softly left toward Jush
      ctx.beginPath();
      ctx.moveTo(gx - 22 * scale, gy + 26 * scale);
      ctx.bezierCurveTo(gx - 24 * scale, gy - 14 * scale, gx - 20 * scale, gy - 40 * scale, gx - 8 * scale, gy - 45 * scale);
      ctx.lineTo(gx + 10 * scale, gy - 44 * scale);
      ctx.bezierCurveTo(gx + 24 * scale, gy - 38 * scale, gx + 28 * scale, gy - 10 * scale, gx + 26 * scale, gy + 26 * scale);
      ctx.closePath();
      if (isRimPass) ctx.stroke(); else ctx.fill();

      // Girl head gently tilted toward his shoulder
      const headX = gx - 4 * scale;
      const headY = gy - 63 * scale;
      ctx.beginPath();
      ctx.ellipse(headX, headY, 15 * scale, 16.5 * scale, -0.22, 0, Math.PI * 2);
      if (isRimPass) ctx.stroke(); else ctx.fill();

      // Flowing long hair cascading smoothly down her back with gentle midnight breeze sway!
      ctx.beginPath();
      ctx.moveTo(headX - 13 * scale, headY - 6 * scale);
      ctx.bezierCurveTo(
        headX - 14 * scale, headY - 22 * scale,
        headX + 16 * scale, headY - 20 * scale,
        headX + 16 * scale, headY + 2 * scale
      );
      ctx.bezierCurveTo(
        headX + 20 * scale + hairSway * 0.5, headY + 24 * scale,
        headX + 18 * scale + hairSway, headY + 46 * scale,
        headX + 8 * scale + hairSway, headY + 56 * scale
      );
      ctx.quadraticCurveTo(
        headX - 2 * scale + hairSway * 0.6, headY + 52 * scale,
        headX - 6 * scale + hairSway * 0.3, headY + 34 * scale
      );
      ctx.closePath();
      if (isRimPass) ctx.stroke(); else ctx.fill();
    };

    // Pass 1: Soft rim-light glow trace behind silhouettes (lights up whenever fireworks burst!)
    if (this.rimStrength > 0.04) {
      ctx.save();
      ctx.globalAlpha = this.rimStrength * 0.72;
      ctx.strokeStyle = this.rimColor;
      ctx.lineWidth = 3.0 * dpr;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      drawCouplePaths(true);
      ctx.restore();
    }

    // Pass 2: Deep crisp dark cinema silhouette
    ctx.fillStyle = '#04060d';
    drawCouplePaths(false);

    ctx.restore();
  }

  update(nowMs, energy = 0) {
    this.resize();
    const ctx = this.ctx;
    const horizonY = this.h * 0.77;

    // 1. Paint clean starry midnight sky + moon + calm water
    this.drawSkyAndWater(ctx, nowMs);

    // 2. Auto-launch fireworks paced by scene intensity & audio energy
    const intervals = this.isMobile
      ? { auth: 1900, waiting: 780, letter: 1450, pure: 680, finale: 520 }
      : { auth: 1650, waiting: 560, letter: 1150, pure: 480, finale: 380 };
    const interval = (intervals[this.intensity] || 950) * (1 - Math.min(0.28, energy * 0.3));
    if (nowMs - this.lastAutoLaunch >= interval) {
      this.lastAutoLaunch = nowMs;
      this.launch();
      if ((this.intensity === 'waiting' || this.intensity === 'pure' || this.intensity === 'finale') && Math.random() > 0.52) {
        this.launch();
      }
    }

    // Decay couple rim-light smoothly
    this.rimStrength *= 0.965;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 3. Soft sky explosion glows + mirrored water reflection glows!
    for (let i = this.skyGlows.length - 1; i >= 0; i--) {
      const gObj = this.skyGlows[i];
      gObj.alpha *= 0.91;
      if (gObj.alpha < 0.01) {
        this.skyGlows.splice(i, 1);
        continue;
      }

      // Sky bloom
      const sg = ctx.createRadialGradient(gObj.x, gObj.y, 0, gObj.x, gObj.y, gObj.r);
      sg.addColorStop(0, gObj.color);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = gObj.alpha;
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(gObj.x, gObj.y, gObj.r, 0, Math.PI * 2);
      ctx.fill();

      // Mirrored water shimmer reflection below horizon!
      const refY = horizonY + (horizonY - gObj.y) * 0.28;
      if (refY < this.h) {
        ctx.save();
        ctx.globalAlpha = gObj.alpha * 0.5;
        ctx.fillStyle = gObj.color;
        ctx.beginPath();
        ctx.ellipse(gObj.x, refY, gObj.r * 0.42, gObj.r * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 4. Rising Rockets
    ctx.lineCap = 'round';
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.px = r.x;
      r.py = r.y;
      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.145 * this.dpr;

      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = '#FEF08A';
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

    // 5. Shimmering Firework Sparks + subtle water glint reflections!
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

      const flicker = s.twinkle ? 0.65 + 0.35 * Math.sin(nowMs * 0.025 + i * 1.9) : 1;
      const a = Math.max(0, s.alpha * flicker);

      ctx.globalAlpha = a;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.beginPath();
      ctx.moveTo(s.px, s.py);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      // Lightweight water shimmer reflection for bright sparks (every 3rd spark = fast!)
      if (i % 3 === 0 && s.y < horizonY && a > 0.35) {
        const ry = horizonY + (horizonY - s.y) * 0.28;
        if (ry < this.h * 0.92) {
          ctx.globalAlpha = a * 0.24;
          ctx.fillStyle = s.color;
          ctx.fillRect(s.x - s.size * 1.6, ry, s.size * 3.2, s.size * 0.7);
        }
      }
    }

    ctx.restore();

    // 6. Foreground Hilltop + 2 People Sitting Side-by-Side Watching the Fireworks!
    this.drawCoupleWatching(ctx, nowMs);
  }
}

function isMobileCount(isMobile, isWillow) {
  if (isMobile) return isWillow ? 38 : 46;
  return isWillow ? 70 : 88;
}
