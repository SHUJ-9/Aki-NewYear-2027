import {
  PASSWORDS,
  TRACK_META,
  FULL_LETTER_TEXT,
  MESSAGE_CUES,
  IDE_SOURCE_LINES,
} from './data.js';
import { AudioDSPEngine } from './dsp.js';
import { FireworksEngine } from './fireworks.js';
import { drawAnimatedEmoji } from './emojis.js';

// ======================== DOM REFERENCES ========================
const audioEl = document.getElementById('audioEl');
const fireworksCanvas = document.getElementById('fireworksCanvas');
const artCanvas = document.getElementById('artCanvas');
const scopeCanvas = document.getElementById('scopeCanvas');
const fftCanvas = document.getElementById('fftCanvas');
const fxCanvas = document.getElementById('fxCanvas');
const codeContainer = document.getElementById('codeContainer');
const terminalBody = document.getElementById('terminalBody');
const dialogStage = document.getElementById('dialogStage');

const authOverlay = document.getElementById('authOverlay');
const secretInput = document.getElementById('secretInput');
const authErr = document.getElementById('authErr');
const waitingOverlay = document.getElementById('waitingOverlay');
const cdGrid = document.getElementById('cdGrid');
const cdD = document.getElementById('cdD');
const cdH = document.getElementById('cdH');
const cdM = document.getElementById('cdM');
const cdS = document.getElementById('cdS');
const dropCounter = document.getElementById('dropCounter');
const dropNum = document.getElementById('dropNum');
const waitingActions = document.getElementById('waitingActions');
const waitingStatusText = document.getElementById('waitingStatusText');

const flashLayer = document.getElementById('flashLayer');
const creditOverlay = document.getElementById('creditOverlay');
const commandDock = document.getElementById('commandDock');

const topClock = document.getElementById('topClock');
const activeFilePath = document.getElementById('activeFilePath');
const sampleRateText = document.getElementById('sampleRateText');
const pillSample = document.getElementById('pillSample');
const pillOnset = document.getElementById('pillOnset');
const pillFps = document.getElementById('pillFps');
const progressFill = document.getElementById('progressFill');
const timeElapsed = document.getElementById('timeElapsed');
const timeTotal = document.getElementById('timeTotal');
const cueCounter = document.getElementById('cueCounter');
const previewCurrent = document.getElementById('previewCurrent');
const previewNext = document.getElementById('previewNext');

const dbfsReadout = document.getElementById('dbfsReadout');
const centroidReadout = document.getElementById('centroidReadout');
const meterSub = document.getElementById('meterSub');
const meterMid = document.getElementById('meterMid');
const meterAir = document.getElementById('meterAir');
const valSub = document.getElementById('valSub');
const valMid = document.getElementById('valMid');
const valAir = document.getElementById('valAir');
const statMode = document.getElementById('statMode');
const statTheme = document.getElementById('statTheme');
const editorCursor = document.getElementById('editorCursor');
const termStatus = document.getElementById('termStatus');
const statusAudioState = document.getElementById('statusAudioState');

const dockPlay = document.getElementById('dockPlay');
const dockPlayIcon = document.getElementById('dockPlayIcon');
const dockPlayLabel = document.getElementById('dockPlayLabel');

// ======================== ENGINES & STATE ========================
const isMobileViewport = () => window.innerWidth <= 900;
const dsp = new AudioDSPEngine(audioEl, { fftSize: 2048, bandCount: 36 });
const fireworks = new FireworksEngine(fireworksCanvas);

const state = {
  stage: 'auth', // 'auth' | 'waiting' | 'experience'
  activeTab: 'letter',
  exitMode: 'pile', // 'pile' | 'ascend'
  dialogTheme: 'dark', // 'dark' | 'light'
  letterRunning: false,
  letterStartPerfMs: 0,
  letterPausedAtSec: 0,
  spawnedCues: new Set(),
  dialogs: [],
  codeLineEls: [],
  particles: [],
  fpsFrames: 0,
  fpsLastCheck: performance.now(),
  onsetFlashUntil: 0,
  dropInterval: null,
  dockAutoHideTimer: null,
  dockPinnedHidden: false,
  finaleTriggered: false,
  midnightAutoTriggered: false,
  frameCount: 0,
};

// ======================== HELPERS ========================
function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatClockMs(sec) {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const ms = Math.floor((s - Math.floor(s)) * 1000);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

function formatMinSec(sec) {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function syncCanvasSize(canvas, maxDpr = 1.5) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, isMobileViewport() ? maxDpr : 2);
  const w = Math.max(1, Math.floor(rect.width * dpr));
  const h = Math.max(1, Math.floor(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return { w, h, dpr };
}

// ======================== SYNTAX HIGHLIGHTER & IDE ========================
function highlightTsLine(raw) {
  const escaped = escapeHtml(raw);
  if (raw.trim().startsWith('//')) return `<span class="tok-cmt">${escaped}</span>`;
  const parts = [];
  const strRegex = /('[^']*'|"[^"]*")/g;
  let lastIdx = 0;
  let m;
  while ((m = strRegex.exec(escaped)) !== null) {
    if (m.index > lastIdx) parts.push({ t: 'c', v: escaped.slice(lastIdx, m.index) });
    parts.push({ t: 's', v: m[0] });
    lastIdx = strRegex.lastIndex;
  }
  if (lastIdx < escaped.length) parts.push({ t: 'c', v: escaped.slice(lastIdx) });

  return parts
    .map((p) => {
      if (p.t === 's') return `<span class="tok-str">${p.v}</span>`;
      return p.v
        .replace(/\b(import|from|export|interface|readonly|const|class|private|public|async|await|new|for|of|if|void|Promise)\b/g, '<span class="tok-kw">$1</span>')
        .replace(/\b(AudioPipeline|FFTWindow|FireworksEngine|DialogStack|EmojiRig|NewYearMessageNode|NewYearForAkiEngine|Object|string|number)\b/g, '<span class="tok-type">$1</span>')
        .replace(/\b(\d+(?:_\d+)*(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>')
        .replace(/\b([a-zA-Z_]\w*)(?=\()/g, '<span class="tok-fn">$1</span>');
    })
    .join('');
}

function renderCodeEditor() {
  codeContainer.innerHTML = '';
  state.codeLineEls = [];
  IDE_SOURCE_LINES.forEach((line, idx) => {
    const ln = idx + 1;
    const row = document.createElement('div');
    row.className = 'code-line';
    row.innerHTML = `<span class="ln">${ln}</span><span class="gutter-mark">▶</span><span class="code-content">${highlightTsLine(line)}</span>`;
    codeContainer.appendChild(row);
    state.codeLineEls.push(row);
  });
}

function setActiveCodeLine(lineNum) {
  state.codeLineEls.forEach((el, idx) => {
    el.classList.toggle('active', idx + 1 === lineNum);
  });
  const target = state.codeLineEls[lineNum - 1];
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    editorCursor.textContent = `Ln ${lineNum}, Col 7 · UTF-8 · For Aki`;
  }
}

// ======================== TELEMETRY CONSOLE ========================
function appendLog(tag, tagClass, message, sec = getLetterElapsedSec()) {
  const row = document.createElement('div');
  row.className = 'log-line';
  row.innerHTML = `<span class="log-ts">[${formatClockMs(sec)}]</span><span class="${tagClass}">${tag.padEnd(11, ' ')}</span><span class="log-msg">${escapeHtml(message)}</span>`;
  terminalBody.appendChild(row);
  while (terminalBody.children.length > 40) terminalBody.removeChild(terminalBody.firstChild);
  terminalBody.scrollTop = terminalBody.scrollHeight;
}

function logBootBanner() {
  terminalBody.innerHTML = '';
  appendLog('SYS::BOOT', 'log-tag-sys', 'For Aki — New Year 2027 Pro DSP Engine v2.0 (60fps Mobile)', 0);
  appendLog('DSP::AUDIO', 'log-tag-dsp', 'track="You Are The One — Serenity (Male Loop)"  fft=2048', 0);
  appendLog('SKY::READY', 'log-tag-onset', 'FireworksEngine online [heart, willow, chrysanthemum, ring]', 0);
}

// ======================== TAB SWITCHING ========================
const TAB_FILES = { letter: 'new_year_letter.ts', fullletter: 'full_message.md' };

function switchTab(viewName) {
  state.activeTab = viewName;
  activeFilePath.textContent = TAB_FILES[viewName] || 'new_year_letter.ts';
  document.querySelectorAll('.editor-tabs .tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `panel-${viewName}`);
  });
  dialogStage.classList.toggle('hidden', viewName !== 'letter' || state.stage !== 'experience');
}

// ======================== LIGHTWEIGHT FX SPARKLE PARTICLES ========================
function spawnGlowOutParticles(el) {
  const rect = el.getBoundingClientRect();
  const count = isMobileViewport() ? 14 : 24;
  for (let i = 0; i < count; i++) {
    const warm = Math.random();
    state.particles.push({
      x: rect.left + Math.random() * rect.width,
      y: rect.top + Math.random() * rect.height * 0.65,
      vx: (Math.random() - 0.5) * 0.8,
      vy: -(1.1 + Math.random() * 2.0),
      size: 1.8 + Math.random() * 2.0,
      alpha: 0.85,
      life: 0,
      maxLife: 42 + Math.random() * 20,
      color: warm < 0.55 ? '#FEF08A' : warm < 0.85 ? '#FB7185' : '#FFFFFF',
    });
  }
}

function drawFxParticles() {
  if (state.particles.length === 0) {
    if (fxCanvas.dataset.dirty === '1') {
      fxCanvas.getContext('2d').clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      fxCanvas.dataset.dirty = '0';
    }
    return;
  }
  const { w, h, dpr } = syncCanvasSize(fxCanvas, 1.35);
  const ctx = fxCanvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  fxCanvas.dataset.dirty = '1';

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life += 1;
    p.x += p.vx;
    p.y += p.vy;
    p.vy *= 0.985;
    const t = p.life / p.maxLife;
    const a = Math.max(0, p.alpha * (1 - t) * (1 - t));
    if (p.life >= p.maxLife || a <= 0.02) {
      state.particles.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x * dpr, p.y * dpr, p.size * dpr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ======================== LETTER-BY-LETTER TYPEWRITER ========================
function buildTypewriterSchedule(container, cue) {
  container.innerHTML = '';
  container.className = 'dialog-message';
  const hiSet = new Set((cue.highlights || []).map((w) => w.toLowerCase()));
  const words = cue.text.split(' ');
  const charSpans = [];
  const weights = [];

  words.forEach((word, wi) => {
    const clean = word.toLowerCase();
    const isHi = hiSet.has(clean) || hiSet.has(clean.replace(/[^a-z']/g, ''));
    const wordWrap = document.createElement('span');
    wordWrap.className = `t-word${isHi ? ' t-hi' : ''}`;

    const isLastWord = wi === words.length - 1;
    for (let ci = 0; ci < word.length; ci++) {
      const ch = word[ci];
      const sp = document.createElement('span');
      sp.className = 't-char';
      sp.textContent = ch;
      wordWrap.appendChild(sp);
      charSpans.push(sp);
      if (ch === '.') weights.push(1.8);
      else if (cue.stretchTail && isLastWord && ci >= 4) weights.push(1.7);
      else weights.push(1.0);
    }
    container.appendChild(wordWrap);

    if (!isLastWord) {
      const sp = document.createElement('span');
      sp.className = 't-char';
      sp.textContent = '\u00A0';
      container.appendChild(sp);
      charSpans.push(sp);
      weights.push(1.3);
    }
  });

  const caretEl = document.createElement('span');
  caretEl.className = 'type-caret';
  container.appendChild(caretEl);

  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  const spanSec = Math.max(1.2, cue.typeEnd - cue.time);
  const charTimes = [];
  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    charTimes.push(cue.time + (acc / totalW) * spanSec);
    acc += weights[i];
  }

  return { charSpans, charTimes, caretEl };
}

function updateTypewriter(entry, elapsedSec, forceFinish = false) {
  if (!entry || !entry.charSpans) return;
  const total = entry.charSpans.length;
  let newCount = entry.typedCount;
  if (forceFinish) newCount = total;
  else {
    while (newCount < total && elapsedSec >= entry.charTimes[newCount]) newCount += 1;
  }

  if (newCount > entry.typedCount) {
    for (let i = entry.typedCount; i < newCount; i++) {
      entry.charSpans[i].classList.add('typed');
    }
    entry.typedCount = newCount;
    const lastSpan = entry.charSpans[newCount - 1];
    if (lastSpan && entry.caretEl) lastSpan.after(entry.caretEl);
  }
  if (entry.caretEl) entry.caretEl.classList.toggle('done', entry.typedCount >= total);
}

// ======================== LAYERED OS DIALOG COMPOSITOR ========================
function triggerGlowOut(entry) {
  if (!entry || entry.glowTriggered) return;
  entry.glowTriggered = true;
  if (entry.btnEl) {
    entry.btnEl.classList.add('pressed');
    entry.btnEl.style.setProperty('--cue-progress', '100%');
  }
  setTimeout(() => {
    if (!entry.el.isConnected) return;
    entry.el.classList.remove('entering', 'active', 'piled');
    entry.el.classList.add('glow-out');
    spawnGlowOutParticles(entry.el);
    setTimeout(() => {
      entry.el.remove();
      const idx = state.dialogs.indexOf(entry);
      if (idx !== -1) state.dialogs.splice(idx, 1);
    }, 700);
  }, 85);
}

function updateDialogStates() {
  const live = state.dialogs.filter((d) => !d.glowTriggered);
  const total = live.length;
  const mobile = isMobileViewport();

  live.forEach((d, idx) => {
    const depth = total - 1 - idx;
    d.el.classList.remove('entering', 'active', 'piled');
    d.el.classList.toggle('theme-dark', state.dialogTheme === 'dark');
    d.el.classList.toggle('theme-light', state.dialogTheme === 'light');

    if (depth === 0) {
      d.el.classList.add('active');
      d.el.style.transform = '';
      d.el.style.opacity = '';
      d.el.style.zIndex = '100';
    } else if (state.exitMode === 'pile') {
      updateTypewriter(d, 999, true);
      d.el.classList.add('piled');
      const dx = mobile ? 0 : -depth * 13;
      const dy = mobile ? -depth * 10 : -depth * 18;
      const sc = mobile ? Math.max(0.84, 1 - depth * 0.02) : Math.max(0.78, 1 - depth * 0.026);
      // Pure GPU opacity & translate3d (zero filter:brightness repaint cost on phones!)
      const op = Math.max(0.28, 0.86 - depth * 0.085);
      d.el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sc.toFixed(3)})`;
      d.el.style.opacity = op.toFixed(3);
      d.el.style.zIndex = String(100 - depth);
    } else {
      triggerGlowOut(d);
    }
  });
}

function spawnCueDialog(cue, metrics) {
  const live = state.dialogs.filter((d) => !d.glowTriggered);
  const prev = live[live.length - 1];
  if (prev) {
    updateTypewriter(prev, 999, true);
    if (state.exitMode === 'ascend') triggerGlowOut(prev);
    else if (prev.btnEl) {
      prev.btnEl.classList.add('pressed');
      prev.btnEl.style.setProperty('--cue-progress', '100%');
      setTimeout(() => prev.btnEl && prev.btnEl.classList.remove('pressed'), 150);
    }
  }

  const emojiRes = isMobileViewport() ? 96 : 128;
  const el = document.createElement('div');
  el.className = `os-dialog entering theme-${state.dialogTheme}${cue.isDrop ? ' is-drop' : ''}`;
  el.innerHTML = `
    <div class="dialog-titlebar">
      <div class="dialog-title-left">
        <span>For Aki — New Year 2027</span>
        <span class="dialog-hwnd">${cue.hwnd}</span>
      </div>
      <span class="dialog-close">×</span>
    </div>
    <div class="dialog-body">
      <div class="emoji-stage"><canvas class="emoji-canvas" width="${emojiRes}" height="${emojiRes}"></canvas></div>
      <div class="dialog-message-wrap">
        <div class="dialog-message"></div>
        <div class="dialog-sub">t=${cue.time.toFixed(1)}s · ${cue.tag} · YOU_ARE_THE_ONE</div>
      </div>
    </div>
    <div class="dialog-footer">
      <div class="dialog-micro-eq"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
      <button class="dialog-ok-btn" type="button">OK ♥</button>
    </div>
  `;

  const emojiCanvas = el.querySelector('.emoji-canvas');
  const msgEl = el.querySelector('.dialog-message');
  const btnEl = el.querySelector('.dialog-ok-btn');
  const eqBars = Array.from(el.querySelectorAll('.dialog-micro-eq span'));
  const { charSpans, charTimes, caretEl } = buildTypewriterSchedule(msgEl, cue);

  const entry = { cue, el, emojiCanvas, spawnedAtMs: performance.now(), msgEl, btnEl, eqBars, charSpans, charTimes, caretEl, typedCount: 0, glowTriggered: false };
  btnEl.addEventListener('click', () => {
    fireworks.launch({ shape: 'heart' });
    btnEl.classList.add('pressed');
    setTimeout(() => btnEl.classList.remove('pressed'), 140);
  });

  dialogStage.appendChild(el);
  state.dialogs.push(entry);
  drawAnimatedEmoji(emojiCanvas, cue.emoji, 0, Math.min(1, metrics.sub + metrics.mid));

  requestAnimationFrame(() => {
    updateDialogStates();
    updateTypewriter(entry, getLetterElapsedSec());
    if (cue.id === 7) fireworks.launchSalvo(5);
    else if (cue.isDrop) fireworks.launch({ shape: 'heart' });
  });

  setActiveCodeLine(cue.codeLine);
  cueCounter.textContent = `MSG ${String(cue.id + 1).padStart(2, '0')} / ${String(MESSAGE_CUES.length).padStart(2, '0')}`;
  previewCurrent.textContent = cue.text;
  const nextCue = MESSAGE_CUES[cue.id + 1];
  previewNext.textContent = nextCue ? `next: ${nextCue.text}` : 'next: Happy New Year 2027 · ~Jush :)';

  appendLog(cue.isDrop ? 'NY::HEART' : 'WM::MSG', cue.isDrop ? 'log-tag-onset' : 'log-tag-wm', `id=${cue.hwnd}  tag=${cue.tag}  msg="${cue.text}"`, cue.time);
}

// ======================== PROCEDURAL NEW YEAR CHAMPAGNE ARTWORK ========================
function drawArtwork(energy, timeSec) {
  const ctx = artCanvas.getContext('2d');
  const w = artCanvas.width;
  const h = artCanvas.height;

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 5, w * 0.5, h * 0.5, w * 0.78);
  grad.addColorStop(0, `rgba(${170 + Math.floor(energy * 50)}, 95, 22, 1)`);
  grad.addColorStop(0.55, '#2b1222');
  grad.addColorStop(1, '#070912');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w * 0.5, h * 0.45);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + timeSec * 0.25;
    const len = 28 + (i % 2) * 11 + energy * 10;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.72)' : 'rgba(251, 113, 133, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 8, Math.sin(ang) * 8);
    ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
  ctx.font = '700 10px "Segoe UI", sans-serif';
  ctx.fillText('NY 2027', 10, h - 10);
}

// ======================== DSP OSCILLOSCOPE & LOG-FFT ========================
function drawOscilloscope(metrics) {
  const { w, h, dpr } = syncCanvasSize(scopeCanvas, 1.35);
  const ctx = scopeCanvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const data = dsp.timeData;
  const len = data.length;
  const step = isMobileViewport() ? 6 : 3;
  const amp = h * 0.44;

  ctx.beginPath();
  for (let i = 0; i < len; i += step) {
    const x = (i / (len - 1)) * w;
    const y = h / 2 - (audioEl.paused ? 0 : data[i]) * amp;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = `rgba(251, 191, 36, ${0.42 + metrics.sub * 0.42})`;
  ctx.lineWidth = 2.6 * dpr;
  ctx.stroke();
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 1.2 * dpr;
  ctx.stroke();
}

function drawFFTSpectrum() {
  const { w, h, dpr } = syncCanvasSize(fftCanvas, 1.35);
  const ctx = fftCanvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const count = dsp.bandCount;
  const padX = 6 * dpr;
  const padBottom = 5 * dpr;
  const usableW = w - padX * 2;
  const usableH = h - padBottom - 7 * dpr;
  const gap = 2 * dpr;
  const barW = Math.max(1.5 * dpr, (usableW - gap * (count - 1)) / count);

  for (let i = 0; i < count; i++) {
    const val = dsp.bands[i];
    const peak = dsp.peaks[i];
    const x = padX + i * (barW + gap);
    const barH = Math.max(2 * dpr, val * usableH);
    const y = h - padBottom - barH;
    const ratio = i / (count - 1);
    ctx.fillStyle =
      ratio < 0.35
        ? `rgba(251, 113, 133, ${0.58 + val * 0.42})`
        : ratio < 0.72
        ? `rgba(251, 191, 36, ${0.5 + val * 0.48})`
        : `rgba(56, 189, 248, ${0.48 + val * 0.52})`;
    ctx.fillRect(x, y, barW, barH);

    const peakY = h - padBottom - Math.max(2 * dpr, peak * usableH) - 2 * dpr;
    ctx.fillStyle = 'rgba(255, 251, 235, 0.85)';
    ctx.fillRect(x, peakY, barW, 1.4 * dpr);
  }
}

// ======================== STAGE TRANSITIONS ========================
function getLetterElapsedSec() {
  if (!state.letterRunning) return state.letterPausedAtSec;
  return state.letterPausedAtSec + (performance.now() - state.letterStartPerfMs) / 1000;
}

async function startAudioStream() {
  try {
    await dsp.resume();
    await audioEl.play();
    sampleRateText.textContent = `${(dsp.metrics.sampleRate / 1000).toFixed(1)} kHz · FFT`;
    pillSample.classList.add('live');
    termStatus.textContent = 'PID 2027 · LIVE';
    statusAudioState.textContent = 'AUDIO: YOU ARE THE ONE (LOOP)';
    updatePlayButtonUI(true);
  } catch (err) {
    appendLog('SYS::AUDIO', 'log-tag-sys', `Tap Play to start audio: ${err.message}`, 0);
  }
}

function enterWaitingRoom() {
  state.stage = 'waiting';
  state.letterRunning = false;
  authOverlay.classList.add('hidden');
  creditOverlay.classList.remove('visible');
  waitingOverlay.classList.remove('hidden');
  dialogStage.classList.add('hidden');
  commandDock.classList.add('hidden');
  fireworksCanvas.classList.add('interactive');
  fireworks.setIntensity('waiting');
  fireworks.launchSalvo(5);

  cdGrid.classList.remove('hidden');
  waitingActions.classList.remove('hidden');
  dropCounter.classList.add('hidden');
}

function startFiveSecondFireworksDrop() {
  if (state.dropInterval) clearInterval(state.dropInterval);
  cdGrid.classList.add('hidden');
  waitingActions.classList.add('hidden');
  dropCounter.classList.remove('hidden');
  waitingStatusText.textContent = 'FINAL COUNTDOWN · PREPARE FOR 2027';
  fireworks.setIntensity('finale');

  let rem = 5;
  dropNum.textContent = String(rem);
  fireworks.launchSalvo(4);

  state.dropInterval = setInterval(() => {
    rem -= 1;
    if (rem > 0) {
      dropNum.textContent = String(rem);
      fireworks.launch({ shape: rem === 1 ? 'heart' : 'chrysanthemum' });
    } else {
      clearInterval(state.dropInterval);
      state.dropInterval = null;
      launchExperienceWithFlash();
    }
  }, 1000);
}

function launchExperienceWithFlash() {
  flashLayer.classList.remove('fire');
  void flashLayer.offsetWidth;
  flashLayer.classList.add('fire');
  fireworks.launchSalvo(6);

  setTimeout(() => {
    waitingOverlay.classList.add('hidden');
    fireworksCanvas.classList.remove('interactive');
    state.stage = 'experience';
    fireworks.setIntensity('ambient');
    switchTab('letter');
    startLetterTimeline();
  }, 120);
}

function startLetterTimeline() {
  creditOverlay.classList.remove('visible');
  state.dialogs.forEach((d) => d.el.remove());
  state.dialogs = [];
  state.spawnedCues.clear();
  state.finaleTriggered = false;
  state.letterPausedAtSec = 0;
  state.letterStartPerfMs = performance.now();
  state.letterRunning = true;

  logBootBanner();
  cueCounter.textContent = `MSG 00 / ${String(MESSAGE_CUES.length).padStart(2, '0')}`;
  previewCurrent.textContent = 'delivering message to Aki...';
  previewNext.textContent = `next: ${MESSAGE_CUES[0].text}`;
  setActiveCodeLine(31);
  dialogStage.classList.toggle('hidden', state.activeTab !== 'letter');

  state.dockPinnedHidden = false;
  showDockTemporarily(2000);
}

function triggerFinaleSignature() {
  flashLayer.classList.remove('fire');
  creditOverlay.classList.remove('visible');
  void flashLayer.offsetWidth;
  flashLayer.classList.add('fire');
  dialogStage.classList.add('stage-shake');
  fireworks.setIntensity('finale');
  fireworks.launchSalvo(6);

  setTimeout(() => {
    creditOverlay.classList.add('visible');
  }, 70);

  appendLog('NY::2027', 'log-tag-onset', 'HAPPY NEW YEAR AKI! authored_by="~Jush :)" · You Are The One', getLetterElapsedSec());
}

// ======================== REAL-TIME NEW YEAR 2027 COUNTDOWN ========================
const TARGET_MIDNIGHT_MS = new Date(TRACK_META.targetDateIso).getTime();

function updateNewYearCountdown() {
  if (state.stage !== 'waiting' || state.dropInterval) return;
  const diff = TARGET_MIDNIGHT_MS - Date.now();
  if (diff <= 0) {
    cdD.textContent = '00';
    cdH.textContent = '00';
    cdM.textContent = '00';
    cdS.textContent = '00';
    waitingStatusText.textContent = '🎆 IT IS 2027 · HAPPY NEW YEAR AKI!';
    if (!state.midnightAutoTriggered) {
      state.midnightAutoTriggered = true;
      startFiveSecondFireworksDrop();
    }
    return;
  }

  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  cdD.textContent = String(d).padStart(2, '0');
  cdH.textContent = String(h).padStart(2, '0');
  cdM.textContent = String(m).padStart(2, '0');
  cdS.textContent = String(s).padStart(2, '0');
}

// ======================== DOCK & CONTROLS ========================
function syncControlUIs() {
  const modeIdx = state.exitMode === 'pile' ? '0' : '1';
  const themeIdx = state.dialogTheme === 'dark' ? '0' : '1';
  const mSeg = document.getElementById('dockModeSeg');
  const tSeg = document.getElementById('dockThemeSeg');
  if (mSeg) {
    mSeg.dataset.active = modeIdx;
    mSeg.querySelectorAll('.seg-opt').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.exitMode));
  }
  if (tSeg) {
    tSeg.dataset.active = themeIdx;
    tSeg.querySelectorAll('.seg-opt').forEach((b) => b.classList.toggle('active', b.dataset.theme === state.dialogTheme));
  }
  statMode.textContent = state.exitMode === 'pile' ? 'PILE UP' : 'GLOW UP';
  statTheme.textContent = state.dialogTheme.toUpperCase();
  updateDialogStates();
}

function updatePlayButtonUI(isPlaying) {
  dockPlayLabel.textContent = isPlaying ? 'Pause' : 'Play';
  dockPlayIcon.innerHTML = isPlaying
    ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'
    : '<path d="M8 5.14v14l11-7-11-7z"/>';
}

function showDockTemporarily(ms = 2800) {
  if (state.stage !== 'experience' || state.dockPinnedHidden) return;
  commandDock.classList.remove('hidden');
  clearTimeout(state.dockAutoHideTimer);
  state.dockAutoHideTimer = setTimeout(() => {
    if (!commandDock.matches(':hover') && !audioEl.paused) commandDock.classList.add('hidden');
  }, ms);
}

function togglePlayPause() {
  if (audioEl.paused) {
    startAudioStream();
    if (state.stage === 'experience' && !state.finaleTriggered) {
      state.letterStartPerfMs = performance.now();
      state.letterRunning = true;
    }
  } else {
    audioEl.pause();
    updatePlayButtonUI(false);
    pillSample.classList.remove('live');
    statusAudioState.textContent = 'AUDIO: PAUSED';
    if (state.letterRunning) {
      state.letterPausedAtSec = getLetterElapsedSec();
      state.letterRunning = false;
    }
  }
}

function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
}

// ======================== MAIN 60FPS ANIMATION LOOP ========================
function tick(nowMs) {
  state.frameCount += 1;
  state.fpsFrames += 1;
  if (nowMs - state.fpsLastCheck >= 500) {
    pillFps.textContent = `${((state.fpsFrames * 1000) / (nowMs - state.fpsLastCheck)).toFixed(1)} FPS`;
    state.fpsFrames = 0;
    state.fpsLastCheck = nowMs;
  }

  const metrics = dsp.update(nowMs);
  const audioSec = audioEl.currentTime || 0;
  const audioDur = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 75.3;
  const smoothEnergy = Math.min(1, metrics.sub * 0.65 + metrics.mid * 0.45);

  // Update DOM readouts at 30Hz to save mobile main-thread budget
  if (state.frameCount % 2 === 0) {
    topClock.textContent = formatClockMs(audioSec);
    timeElapsed.textContent = formatMinSec(audioSec);
    timeTotal.textContent = formatMinSec(audioDur);
    progressFill.style.width = `${Math.min(100, (audioSec / audioDur) * 100)}%`;

    dbfsReadout.textContent = `${metrics.dbfs.toFixed(1)} dBFS`;
    centroidReadout.textContent = `${Math.round(metrics.centroidHz)} Hz`;
    if (!isMobileViewport()) {
      meterSub.style.width = `${Math.min(100, metrics.sub * 100)}%`;
      meterMid.style.width = `${Math.min(100, metrics.mid * 100)}%`;
      meterAir.style.width = `${Math.min(100, metrics.air * 100)}%`;
      valSub.textContent = metrics.sub.toFixed(2);
      valMid.textContent = metrics.mid.toFixed(2);
      valAir.textContent = metrics.air.toFixed(2);
    }
  }

  if (metrics.onset) state.onsetFlashUntil = nowMs + 190;
  pillOnset.classList.toggle('onset', nowMs < state.onsetFlashUntil);

  updateNewYearCountdown();

  const live = state.dialogs.filter((d) => !d.glowTriggered);
  const active = live[live.length - 1];

  if (state.stage === 'experience' && state.letterRunning) {
    const elapsed = getLetterElapsedSec();
    for (let i = 0; i < MESSAGE_CUES.length; i++) {
      const cue = MESSAGE_CUES[i];
      if (elapsed >= cue.time && !state.spawnedCues.has(cue.id)) {
        state.spawnedCues.add(cue.id);
        spawnCueDialog(cue, metrics);
      }
    }

    if (active) {
      updateTypewriter(active, elapsed);
      if (active.eqBars && state.frameCount % 2 === 0) {
        active.eqBars.forEach((bar, i) => {
          const val = dsp.bands[Math.min(dsp.bandCount - 1, 2 + i * 4)] || 0;
          bar.style.height = `${Math.max(3, Math.round(val * 15))}px`;
        });
      }
      if (active.btnEl && active.cue && state.frameCount % 2 === 0) {
        const span = Math.max(0.5, active.cue.endTime - active.cue.time);
        const pct = Math.min(100, Math.max(0, ((elapsed - active.cue.time) / span) * 100));
        active.btnEl.style.setProperty('--cue-progress', `${pct.toFixed(1)}%`);
      }
      if (state.exitMode === 'ascend' && elapsed >= active.cue.endTime - 0.14) {
        triggerGlowOut(active);
      }
    }

    if (elapsed >= 55.4 && !state.finaleTriggered) {
      state.finaleTriggered = true;
      state.letterRunning = false;
      if (active) updateTypewriter(active, 999, true);
      triggerFinaleSignature();
    }
  }

  // Performance win: ONLY animate the frontmost active dialog's glossy emoji canvas!
  if (active && active.emojiCanvas && active.cue && state.activeTab === 'letter') {
    drawAnimatedEmoji(active.emojiCanvas, active.cue.emoji, (nowMs - active.spawnedAtMs) / 1000, smoothEnergy);
  }

  fireworks.update(nowMs, smoothEnergy);
  if (state.stage === 'experience') {
    if (state.frameCount % 2 === 0) drawArtwork(smoothEnergy, audioSec);
    drawOscilloscope(metrics);
    drawFFTSpectrum();
  }
  drawFxParticles();

  requestAnimationFrame(tick);
}

// ======================== EVENT LISTENERS ========================
function attemptUnlock() {
  const val = secretInput.value.trim().toUpperCase().replace(/\s+/g, ' ');
  if (PASSWORDS.includes(val)) {
    authErr.textContent = '';
    startAudioStream();
    enterWaitingRoom();
  } else {
    authErr.textContent = 'ACCESS DENIED · Hint: tawagan natin ♥ (MAHAL AKI)';
    secretInput.focus();
  }
}

document.getElementById('btnUnlock').addEventListener('click', attemptUnlock);
secretInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') attemptUnlock();
});

document.getElementById('btnOpenNow').addEventListener('click', startFiveSecondFireworksDrop);
document.getElementById('btnSalvo').addEventListener('click', () => fireworks.launchSalvo(5));

fireworksCanvas.addEventListener('pointerdown', (e) => {
  if (state.stage !== 'waiting') return;
  const xNorm = e.clientX / window.innerWidth;
  const targetYNorm = Math.min(0.55, Math.max(0.12, e.clientY / window.innerHeight));
  fireworks.launch({ xNorm, targetYNorm });
});

document.querySelectorAll('.editor-tabs .tab').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.view));
});

document.getElementById('btnCreditReadFull').addEventListener('click', () => {
  creditOverlay.classList.remove('visible');
  fireworks.setIntensity('ambient');
  switchTab('fullletter');
});
document.getElementById('btnCreditReplay').addEventListener('click', () => {
  creditOverlay.classList.remove('visible');
  fireworks.setIntensity('ambient');
  switchTab('letter');
  startLetterTimeline();
});

document.getElementById('btnReplayFromLetter').addEventListener('click', () => {
  switchTab('letter');
  startLetterTimeline();
});
document.getElementById('btnFireworkFromLetter').addEventListener('click', () => fireworks.launchSalvo(5));

dockPlay.addEventListener('click', togglePlayPause);
document.getElementById('dockReplay').addEventListener('click', () => {
  switchTab('letter');
  startLetterTimeline();
});
document.getElementById('dockFirework').addEventListener('click', () => fireworks.launchSalvo(5));
document.getElementById('dockWaiting').addEventListener('click', enterWaitingRoom);
document.getElementById('dockFullscreen').addEventListener('click', toggleFullscreen);
document.getElementById('dockHide').addEventListener('click', () => {
  state.dockPinnedHidden = true;
  commandDock.classList.add('hidden');
});

document.querySelectorAll('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.exitMode = btn.dataset.mode;
    syncControlUIs();
  });
});
document.querySelectorAll('[data-theme]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.dialogTheme = btn.dataset.theme;
    syncControlUIs();
  });
});

window.addEventListener('mousemove', (e) => {
  if (window.innerHeight - e.clientY < 96 && state.stage === 'experience') {
    state.dockPinnedHidden = false;
    showDockTemporarily(2800);
  }
});
window.addEventListener('touchstart', (e) => {
  const y = e.touches?.[0]?.clientY ?? 0;
  if (window.innerHeight - y < 110 && state.stage === 'experience') {
    state.dockPinnedHidden = false;
    showDockTemporarily(3200);
  }
}, { passive: true });
window.addEventListener('resize', updateDialogStates);

window.addEventListener('keydown', (e) => {
  if (e.repeat || document.activeElement === secretInput) return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space' && state.stage === 'experience') {
    e.preventDefault();
    togglePlayPause();
  } else if (k === 'r' && state.stage === 'experience') {
    switchTab('letter');
    startLetterTimeline();
  } else if (k === 'w') {
    fireworks.launchSalvo(5);
  } else if (k === 'f') {
    toggleFullscreen();
  } else if (k === 'd') {
    state.dialogTheme = state.dialogTheme === 'dark' ? 'light' : 'dark';
    syncControlUIs();
  } else if (k === '1') {
    state.exitMode = 'pile';
    syncControlUIs();
  } else if (k === '2') {
    state.exitMode = 'ascend';
    syncControlUIs();
  } else if (k === 'h' && state.stage === 'experience') {
    const isHid = commandDock.classList.contains('hidden');
    state.dockPinnedHidden = !isHid;
    commandDock.classList.toggle('hidden', !isHid);
  }
});

// ======================== BOOTSTRAP ========================
document.getElementById('fullLetterP1').textContent = FULL_LETTER_TEXT[0];
document.getElementById('fullLetterP2').textContent = FULL_LETTER_TEXT[1];
renderCodeEditor();
logBootBanner();
setActiveCodeLine(31);
syncControlUIs();
drawArtwork(0, 0);
fireworks.setIntensity('auth');
secretInput.focus();
requestAnimationFrame(tick);
