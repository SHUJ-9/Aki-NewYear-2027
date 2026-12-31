/**
 * Glossy Apple/Dribbble-Style 60fps Procedural Animated Emoji Engine
 * Custom word-matched rigs for Aki's New Year 2027 Letter:
 *  - 'tearyEyes'         (🥹)  -> "hi, aki... sorry for everything i did.."
 *  - 'smilingHearts'     (🥰)  -> "mahal kita palagi alam mo naman yun"
 *  - 'heartFire'         (❤️‍🔥) -> "mahal kita kahit nauubos nako minsan..."
 *  - 'hourglass'         (⏳)  -> "sa mga sinabi mong mali nitong nakaraan"
 *  - 'unbreakableShield' (🛡️)  -> "napatawad naman na kita, pero sana bumawi kana sakin"
 *  - 'loveMessage'       (💬❤️)-> "at sana malaman mo na paano ako mahalin..."
 *  - 'sparklingHeart'    (💖)  -> "yun lang mag pagaling ka mahal na mahal kita"
 *  - 'newYearFirework'   (🎆)  -> "happy new year........ -Jush:)"
 */

function drawGlossySphere(ctx, cx, cy, r) {
  const g = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.34, r * 0.08, cx, cy + r * 0.08, r * 1.06);
  g.addColorStop(0, '#FFF6B0');
  g.addColorStop(0.28, '#FFE14D');
  g.addColorStop(0.72, '#F7B519');
  g.addColorStop(1, '#D47B00');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  const spec = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.42, 1, cx - r * 0.22, cy - r * 0.36, r * 0.58);
  spec.addColorStop(0, 'rgba(255, 255, 255, 0.56)');
  spec.addColorStop(0.55, 'rgba(255, 255, 255, 0.14)');
  spec.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = spec;
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.18, cy - r * 0.38, r * 0.52, r * 0.32, -0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawGlossyHeart(ctx, x, y, size, rot = 0, alpha = 1, pinkMode = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;

  const s = size;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.05, -s * 0.15, -s * 0.72, -s * 0.2, -s * 0.72, s * 0.26);
  ctx.bezierCurveTo(-s * 0.72, s * 0.65, -s * 0.2, s * 0.92, 0, s * 1.12);
  ctx.bezierCurveTo(s * 0.2, s * 0.92, s * 0.72, s * 0.65, s * 0.72, s * 0.26);
  ctx.bezierCurveTo(s * 0.72, -s * 0.2, s * 0.05, -s * 0.15, 0, s * 0.35);
  ctx.closePath();

  const hg = ctx.createRadialGradient(-s * 0.25, s * 0.15, s * 0.05, 0, s * 0.45, s * 0.95);
  if (pinkMode) {
    hg.addColorStop(0, '#FFE4F1');
    hg.addColorStop(0.28, '#FB7185');
    hg.addColorStop(0.74, '#E11D48');
    hg.addColorStop(1, '#881337');
  } else {
    hg.addColorStop(0, '#FF8FA3');
    hg.addColorStop(0.28, '#FF3B5C');
    hg.addColorStop(0.76, '#E11D48');
    hg.addColorStop(1, '#9F1239');
  }
  ctx.fillStyle = hg;
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.34, s * 0.2, s * 0.17, s * 0.1, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFourPointStar(ctx, x, y, r, rot = 0, alpha = 1, tint = '#FFFFFF') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = tint;
  ctx.shadowColor = tint;
  ctx.shadowBlur = r * 0.95;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.22;
    const ang = (i * Math.PI) / 4;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTearyEyes(ctx, cx, cy, r, t, energy) {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 2.8) * r * 0.03);
  ctx.rotate(Math.sin(t * 2.6) * 0.04);
  const pulse = 1 + Math.sin(t * 3.4) * 0.02 + energy * 0.04;
  ctx.scale(pulse, pulse);

  drawGlossySphere(ctx, 0, 0, r * 0.78);

  [-0.44, 0.44].forEach((side) => {
    const bg = ctx.createRadialGradient(side * r, r * 0.14, 1, side * r, r * 0.14, r * 0.22);
    bg.addColorStop(0, 'rgba(255, 100, 120, 0.42)');
    bg.addColorStop(1, 'rgba(255, 100, 120, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(side * r, r * 0.14, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.strokeStyle = '#6B3B12';
  ctx.lineWidth = r * 0.055;
  ctx.lineCap = 'round';
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(dir * r * 0.16, -r * 0.36);
    ctx.quadraticCurveTo(dir * r * 0.3, -r * 0.35, dir * r * 0.44, -r * 0.26);
    ctx.stroke();
  });

  [-0.27, 0.27].forEach((side) => {
    const ex = side * r;
    const ey = -r * 0.02;
    const eg = ctx.createRadialGradient(ex - r * 0.05, ey - r * 0.06, 1, ex, ey, r * 0.22);
    eg.addColorStop(0, '#3D210B');
    eg.addColorStop(0.7, '#221106');
    eg.addColorStop(1, '#120803');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.195, 0, Math.PI * 2);
    ctx.fill();

    const tearShimmer = 0.75 + Math.sin(t * 7 + side * 4) * 0.25;
    const tg = ctx.createLinearGradient(ex, ey + r * 0.04, ex, ey + r * 0.2);
    tg.addColorStop(0, `rgba(186, 230, 253, ${0.28 * tearShimmer})`);
    tg.addColorStop(0.65, `rgba(125, 211, 252, ${0.82 * tearShimmer})`);
    tg.addColorStop(1, `rgba(255, 255, 255, ${0.95 * tearShimmer})`);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.arc(ex, ey + r * 0.02, r * 0.165, Math.PI * 0.12, Math.PI * 0.88);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.beginPath();
    ctx.arc(ex - r * 0.065, ey - r * 0.075, r * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + r * 0.055, ey + r * 0.045, r * 0.038, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.strokeStyle = '#5C3310';
  ctx.lineWidth = r * 0.068;
  ctx.beginPath();
  ctx.arc(0, r * 0.22, r * 0.16, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();

  ctx.restore();
}

function drawSmilingHearts(ctx, cx, cy, r, t, energy) {
  ctx.save();
  const bob = Math.sin(t * 3.8) * r * 0.04;
  ctx.translate(cx, cy + bob);
  ctx.scale(1 + energy * 0.04, 1 + energy * 0.03);

  drawGlossySphere(ctx, 0, 0, r * 0.78);

  [-0.44, 0.44].forEach((side) => {
    const bg = ctx.createRadialGradient(side * r, r * 0.08, 1, side * r, r * 0.08, r * 0.25);
    bg.addColorStop(0, 'rgba(255, 82, 108, 0.56)');
    bg.addColorStop(1, 'rgba(255, 82, 108, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(side * r, r * 0.08, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.strokeStyle = '#5C3310';
  ctx.lineWidth = r * 0.085;
  ctx.lineCap = 'round';
  [-0.27, 0.27].forEach((side) => {
    ctx.beginPath();
    ctx.arc(side * r, -r * 0.03, r * 0.14, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  });

  ctx.beginPath();
  ctx.arc(0, r * 0.1, r * 0.22, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();
  ctx.restore();

  drawGlossyHeart(ctx, cx + r * 0.56, cy - r * 0.78 + Math.sin(t * 4.4) * r * 0.09, r * 0.25, 0.22, 0.96);
  drawGlossyHeart(ctx, cx + r * 0.58, cy + r * 0.28 + Math.cos(t * 3.9 + 1.2) * r * 0.1, r * 0.32, -0.14, 0.98);
  drawGlossyHeart(ctx, cx - r * 0.64, cy + r * 0.16 + Math.sin(t * 4.8 + 2.4) * r * 0.08, r * 0.21, -0.28, 0.92);
}

function drawHeartFire(ctx, cx, cy, r, t, energy) {
  ctx.save();
  ctx.translate(cx, cy + r * 0.04);

  const drawFlameLayer = (scale, colorTop, colorBot, phase, amp) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, r * 0.78 * scale);
    const sway1 = Math.sin(t * 7.5 + phase) * r * amp;
    const sway2 = Math.cos(t * 9.2 + phase * 1.4) * r * amp;
    const sway3 = Math.sin(t * 6.4 + phase * 2.1) * r * amp;
    ctx.bezierCurveTo(-r * 0.72 * scale, r * 0.55, -r * 0.95 * scale + sway1, -r * 0.05, -r * 0.68 * scale + sway2, -r * 0.68 * scale);
    ctx.quadraticCurveTo(-r * 0.35 * scale, -r * 0.38, -r * 0.18 * scale + sway3, -r * 0.94 * scale * (1 + energy * 0.16));
    ctx.quadraticCurveTo(r * 0.06 * scale, -r * 0.48, r * 0.34 * scale - sway2, -r * 0.96 * scale * (1 + energy * 0.18));
    ctx.quadraticCurveTo(r * 0.55 * scale, -r * 0.42, r * 0.84 * scale - sway1, -r * 0.42 * scale);
    ctx.bezierCurveTo(r * 0.96 * scale, r * 0.22, r * 0.64 * scale, r * 0.58, 0, r * 0.78 * scale);
    ctx.closePath();

    const fg = ctx.createLinearGradient(0, r * 0.75, 0, -r * 0.95);
    fg.addColorStop(0, colorBot);
    fg.addColorStop(0.55, '#F97316');
    fg.addColorStop(1, colorTop);
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.restore();
  };

  drawFlameLayer(1.02, '#FF3B30', '#EA580C', 0, 0.12);
  drawFlameLayer(0.84, '#FDE047', '#FB923C', 1.8, 0.1);

  const beat = 1 + Math.sin(t * 5.8) * 0.045 + energy * 0.08;
  ctx.save();
  ctx.scale(beat, beat);
  drawGlossyHeart(ctx, 0, -r * 0.48, r * 0.82, 0, 1);
  ctx.restore();

  ctx.restore();
}

function drawHourglass(ctx, cx, cy, r, t, energy) {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 2.5) * r * 0.035);
  const sandFlow = (t * 0.32) % 1;

  const glassG = ctx.createLinearGradient(-r * 0.45, 0, r * 0.45, 0);
  glassG.addColorStop(0, 'rgba(186, 230, 253, 0.35)');
  glassG.addColorStop(0.35, 'rgba(255, 255, 255, 0.55)');
  glassG.addColorStop(1, 'rgba(186, 230, 253, 0.45)');

  const drawGlass = () => {
    ctx.beginPath();
    ctx.moveTo(-r * 0.46, -r * 0.68);
    ctx.bezierCurveTo(-r * 0.46, -r * 0.2, -r * 0.1, -r * 0.06, -r * 0.06, 0);
    ctx.bezierCurveTo(-r * 0.1, r * 0.06, -r * 0.46, r * 0.2, -r * 0.46, r * 0.68);
    ctx.lineTo(r * 0.46, r * 0.68);
    ctx.bezierCurveTo(r * 0.46, r * 0.2, r * 0.1, r * 0.06, r * 0.06, 0);
    ctx.bezierCurveTo(r * 0.1, -r * 0.06, r * 0.46, -r * 0.2, r * 0.46, -r * 0.68);
    ctx.closePath();
  };

  drawGlass();
  ctx.fillStyle = glassG;
  ctx.fill();

  ctx.save();
  drawGlass();
  ctx.clip();
  const sandG = ctx.createLinearGradient(0, -r * 0.5, 0, r * 0.7);
  sandG.addColorStop(0, '#FEF08A');
  sandG.addColorStop(0.5, '#F59E0B');
  sandG.addColorStop(1, '#B45309');
  ctx.fillStyle = sandG;

  const topY = -r * 0.52 + sandFlow * r * 0.45;
  ctx.fillRect(-r * 0.5, topY, r, r * 0.52 - topY);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(-r * 0.028, 0, r * 0.056, r * 0.68);

  const duneH = r * (0.16 + sandFlow * 0.42);
  ctx.fillStyle = sandG;
  ctx.beginPath();
  ctx.moveTo(-r * 0.48, r * 0.68);
  ctx.quadraticCurveTo(0, r * 0.68 - duneH * 1.45, r * 0.48, r * 0.68);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  [-0.72, 0.72].forEach((yPos) => {
    const capG = ctx.createLinearGradient(-r * 0.56, 0, r * 0.56, 0);
    capG.addColorStop(0, '#92400E');
    capG.addColorStop(0.3, '#FDE047');
    capG.addColorStop(0.6, '#F59E0B');
    capG.addColorStop(1, '#78350F');
    ctx.fillStyle = capG;
    ctx.beginPath();
    ctx.roundRect(-r * 0.56, yPos * r - r * 0.09, r * 1.12, r * 0.18, r * 0.08);
    ctx.fill();
  });

  const gl = Math.max(0, Math.sin(t * 3.8 + energy * 2));
  if (gl > 0.2) drawFourPointStar(ctx, r * 0.34, -r * 0.34, r * 0.17 * gl, t, gl, '#FEF9C3');
  ctx.restore();
}

function drawUnbreakableShield(ctx, cx, cy, r, t, energy) {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 3.0) * r * 0.04);
  ctx.scale(1 + energy * 0.06, 1 + energy * 0.06);

  const shieldPath = (scale) => {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.84 * scale);
    ctx.bezierCurveTo(r * 0.35 * scale, -r * 0.72 * scale, r * 0.62 * scale, -r * 0.66 * scale, r * 0.72 * scale, -r * 0.54 * scale);
    ctx.bezierCurveTo(r * 0.74 * scale, r * 0.14 * scale, r * 0.46 * scale, r * 0.64 * scale, 0, r * 0.86 * scale);
    ctx.bezierCurveTo(-r * 0.46 * scale, r * 0.64 * scale, -r * 0.74 * scale, r * 0.14 * scale, -r * 0.72 * scale, -r * 0.54 * scale);
    ctx.bezierCurveTo(-r * 0.62 * scale, -r * 0.66 * scale, -r * 0.35 * scale, -r * 0.72 * scale, 0, -r * 0.84 * scale);
    ctx.closePath();
  };

  const rimG = ctx.createLinearGradient(-r * 0.7, -r * 0.8, r * 0.7, r * 0.8);
  rimG.addColorStop(0, '#FFFBEB');
  rimG.addColorStop(0.28, '#FACC15');
  rimG.addColorStop(0.6, '#D97706');
  rimG.addColorStop(1, '#78350F');
  shieldPath(1.0);
  ctx.fillStyle = rimG;
  ctx.fill();

  const bodyG = ctx.createRadialGradient(-r * 0.25, -r * 0.35, r * 0.08, 0, r * 0.05, r * 0.9);
  bodyG.addColorStop(0, '#7DD3FC');
  bodyG.addColorStop(0.38, '#0284C7');
  bodyG.addColorStop(0.85, '#1E3A8A');
  bodyG.addColorStop(1, '#0F172A');
  shieldPath(0.84);
  ctx.fillStyle = bodyG;
  ctx.fill();

  drawGlossyHeart(ctx, 0, -r * 0.2, r * 0.34, 0, 0.96);
  const g1 = Math.max(0, Math.sin(t * 4.2));
  if (g1 > 0.2) drawFourPointStar(ctx, -r * 0.45, -r * 0.42, r * 0.2 * g1, t, g1);
  ctx.restore();
}

function drawLoveMessage(ctx, cx, cy, r, t, energy) {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 3.4) * r * 0.045);

  for (let i = 0; i < 2; i++) {
    const ph = (t * 1.2 + i * 0.5) % 1;
    ctx.strokeStyle = `rgba(251, 113, 133, ${(1 - ph) * 0.7})`;
    ctx.lineWidth = r * 0.055;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(r * 0.46, -r * 0.12, r * (0.34 + ph * 0.38), -0.65, 0.55);
    ctx.stroke();
  }

  const bg = ctx.createRadialGradient(-r * 0.25, -r * 0.38, r * 0.08, 0, 0, r * 0.95);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(0.55, '#F1F5F9');
  bg.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = bg;

  ctx.beginPath();
  ctx.ellipse(-r * 0.04, -r * 0.08, r * 0.74, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-r * 0.44, r * 0.32);
  ctx.quadraticCurveTo(-r * 0.54, r * 0.66, -r * 0.72, r * 0.72);
  ctx.quadraticCurveTo(-r * 0.34, r * 0.66, -r * 0.18, r * 0.42);
  ctx.closePath();
  ctx.fill();

  const beat = 1 + Math.sin(t * 5.2) * 0.08 + energy * 0.12;
  ctx.save();
  ctx.translate(-r * 0.04, -r * 0.08);
  ctx.scale(beat, beat);
  drawGlossyHeart(ctx, 0, -r * 0.26, r * 0.45, 0, 1);
  ctx.restore();
  ctx.restore();
}

function drawSparklingHeart(ctx, cx, cy, r, t, energy) {
  ctx.save();
  ctx.translate(cx, cy + r * 0.04);

  const aura = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * (0.9 + energy * 0.15));
  aura.addColorStop(0, 'rgba(251, 113, 133, 0.42)');
  aura.addColorStop(0.55, 'rgba(245, 158, 11, 0.16)');
  aura.addColorStop(1, 'rgba(251, 113, 133, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
  ctx.fill();

  const beat = 1 + Math.sin(t * 5.0) * 0.06 + energy * 0.1;
  ctx.save();
  ctx.scale(beat, beat);
  drawGlossyHeart(ctx, 0, -r * 0.48, r * 0.86, 0, 1, true);
  ctx.restore();

  const s1 = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.6));
  const s2 = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.6 + 1.4));
  const s3 = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.6 + 2.8));
  drawFourPointStar(ctx, -r * 0.58, -r * 0.44, r * 0.26 * s1, t * 0.5, s1, '#FEF08A');
  drawFourPointStar(ctx, r * 0.6, r * 0.26, r * 0.28 * s2, -t * 0.5, s2, '#FFFFFF');
  drawFourPointStar(ctx, r * 0.52, -r * 0.52, r * 0.18 * s3, t * 0.8, s3, '#FDE68A');
  ctx.restore();
}

// NEW YEAR CHAMPAGNE FIREWORKS BURST (🎆) — "happy new year........ -Jush:)"
function drawNewYearFirework(ctx, cx, cy, r, t, energy) {
  ctx.save();
  ctx.translate(cx, cy);

  // Midnight indigo glossy orb background
  const bg = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.08, 0, 0, r * 0.92);
  bg.addColorStop(0, '#312E81');
  bg.addColorStop(0.55, '#1E1B4B');
  bg.addColorStop(1, '#090D16');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
  ctx.fill();

  // Animated repeating radial firework burst rays
  const ph = (t * 0.72) % 1;
  const rays = 12;
  const colors = ['#FEF08A', '#FB7185', '#38BDF8', '#FBBF24'];

  for (let i = 0; i < rays; i++) {
    const ang = (i / rays) * Math.PI * 2 + t * 0.2;
    const dist0 = r * (0.12 + ph * 0.28);
    const dist1 = r * (0.28 + ph * (0.48 + energy * 0.1));
    const col = colors[i % colors.length];

    ctx.strokeStyle = col;
    ctx.globalAlpha = Math.max(0.15, 1 - ph * 0.72);
    ctx.lineWidth = r * 0.055;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * dist0, Math.sin(ang) * dist0);
    ctx.lineTo(Math.cos(ang) * dist1, Math.sin(ang) * dist1);
    ctx.stroke();

    // Glowing spark tip
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * dist1, Math.sin(ang) * dist1, r * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  drawFourPointStar(ctx, 0, 0, r * (0.26 + energy * 0.08), t * 0.8, 0.95, '#FEF08A');
  drawFourPointStar(ctx, -r * 0.44, -r * 0.4, r * 0.14, -t, 0.85, '#FFFFFF');
  drawFourPointStar(ctx, r * 0.46, r * 0.36, r * 0.15, t, 0.85, '#FDA4AF');

  ctx.restore();
}

export function drawAnimatedEmoji(canvas, type, elapsedSec, energy = 0) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.43;

  switch (type) {
    case 'tearyEyes':
      drawTearyEyes(ctx, cx, cy, r, elapsedSec, energy);
      break;
    case 'smilingHearts':
      drawSmilingHearts(ctx, cx, cy, r, elapsedSec, energy);
      break;
    case 'heartFire':
      drawHeartFire(ctx, cx, cy, r, elapsedSec, energy);
      break;
    case 'hourglass':
      drawHourglass(ctx, cx, cy, r, elapsedSec, energy);
      break;
    case 'unbreakableShield':
      drawUnbreakableShield(ctx, cx, cy, r, elapsedSec, energy);
      break;
    case 'loveMessage':
      drawLoveMessage(ctx, cx, cy, r, elapsedSec, energy);
      break;
    case 'sparklingHeart':
      drawSparklingHeart(ctx, cx, cy, r, elapsedSec, energy);
      break;
    case 'newYearFirework':
      drawNewYearFirework(ctx, cx, cy, r, elapsedSec, energy);
      break;
    default:
      drawSparklingHeart(ctx, cx, cy, r, elapsedSec, energy);
  }
}
