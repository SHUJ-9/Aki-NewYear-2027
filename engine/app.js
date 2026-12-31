import { PASSWORDS, TRACK_META, FULL_LETTER_TEXT, MESSAGE_CUES } from './data.js';
import { AudioDSPEngine } from './dsp.js';
import { NightSkyScene } from './scene.js';
import { drawAnimatedEmoji } from './emojis.js';

// ======================== DOM REFERENCES ========================
const audioEl = document.getElementById('audioEl');
const skyCanvas = document.getElementById('skyCanvas');
const topHud = document.getElementById('topHud');
const hudEqBars = Array.from(document.querySelectorAll('#hudEq span'));
const hudClock = document.getElementById('hudClock');
const btnPureView = document.getElementById('btnPureView');
const btnExitPure = document.getElementById('btnExitPure');

const authOverlay = document.getElementById('authOverlay');
const secretInput = document.getElementById('secretInput');
const authErr = document.getElementById('authErr');

const waitingOverlay = document.getElementById('waitingOverlay');
const waitingStatusText = document.getElementById('waitingStatusText');
const cdGrid = document.getElementById('cdGrid');
const cdD = document.getElementById('cdD');
const cdH = document.getElementById('cdH');
const cdM = document.getElementById('cdM');
const cdS = document.getElementById('cdS');
const dropCounter = document.getElementById('dropCounter');
const dropNum = document.getElementById('dropNum');
const waitingActions = document.getElementById('waitingActions');
const lockedMsgPill = document.getElementById('lockedMsgPill');
const btnOpenNow = document.getElementById('btnOpenNow');

const dialogStage = document.getElementById('dialogStage');
const commandDock = document.getElementById('commandDock');
const dockPlay = document.getElementById('dockPlay');
const dockPlayIcon = document.getElementById('dockPlayIcon');
const dockPlayLabel = document.getElementById('dockPlayLabel');

const fullLetterModal = document.getElementById('fullLetterModal');
const flashLayer = document.getElementById('flashLayer');
const creditOverlay = document.getElementById('creditOverlay');

// ======================== ENGINES & STATE ========================
const isMobileViewport = () => window.innerWidth <= 900;
const dsp = new AudioDSPEngine(audioEl, { fftSize: 2048, bandCount: 32 });
const scene = new NightSkyScene(skyCanvas);

const state = {
  stage: 'auth', // 'auth' | 'waiting' | 'experience' | 'pure'
  exitMode: 'pile', // 'pile' | 'ascend'
  letterRunning: false,
  letterStartPerfMs: 0,
  letterPausedAtSec: 0,
  spawnedCues: new Set(),
  dialogs: [],
  dropInterval: null,
  dockAutoHideTimer: null,
  finaleTriggered: false,
  midnightAutoTriggered: false,
  frameCount: 0,
};

function formatMinSec(sec) {
  const s = Math.max(0, sec);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

function getLetterElapsedSec() {
  if (!state.letterRunning) return state.letterPausedAtSec;
  return state.letterPausedAtSec + (performance.now() - state.letterStartPerfMs) / 1000;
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
    setTimeout(() => {
      entry.el.remove();
      const idx = state.dialogs.indexOf(entry);
      if (idx !== -1) state.dialogs.splice(idx, 1);
    }, 700);
  }, 80);
}

function updateDialogStates() {
  const live = state.dialogs.filter((d) => !d.glowTriggered);
  const total = live.length;
  const mobile = isMobileViewport();

  live.forEach((d, idx) => {
    const depth = total - 1 - idx;
    d.el.classList.remove('entering', 'active', 'piled');

    if (depth === 0) {
      d.el.classList.add('active');
      d.el.style.transform = '';
      d.el.style.opacity = '';
      d.el.style.zIndex = '100';
    } else if (state.exitMode === 'pile') {
      updateTypewriter(d, 999, true);
      d.el.classList.add('piled');
      const dx = mobile ? 0 : -depth * 10;
      const dy = mobile ? -depth * 9 : -depth * 14;
      const sc = mobile ? Math.max(0.84, 1 - depth * 0.02) : Math.max(0.8, 1 - depth * 0.024);
      const op = Math.max(0.26, 0.84 - depth * 0.085);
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
  el.className = `os-dialog entering${cue.isDrop ? ' is-drop' : ''}`;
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
        <div class="dialog-sub">${cue.tag} · YOU_ARE_THE_ONE</div>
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
    scene.launch({ shape: 'heart' });
    btnEl.classList.add('pressed');
    setTimeout(() => btnEl.classList.remove('pressed'), 140);
  });

  dialogStage.appendChild(el);
  state.dialogs.push(entry);
  drawAnimatedEmoji(emojiCanvas, cue.emoji, 0, Math.min(1, metrics.sub + metrics.mid));

  requestAnimationFrame(() => {
    updateDialogStates();
    updateTypewriter(entry, getLetterElapsedSec());
    if (cue.id === 7) scene.launchSalvo(5);
    else if (cue.isDrop) scene.launch({ shape: 'heart' });
  });
}

// ======================== AUDIO & STAGE FLOW ========================
async function startAudioStream() {
  try {
    await dsp.resume();
    await audioEl.play();
    updatePlayButtonUI(true);
  } catch (_) {}
}

function updatePlayButtonUI(isPlaying) {
  dockPlayLabel.textContent = isPlaying ? 'Pause' : 'Play';
  dockPlayIcon.innerHTML = isPlaying
    ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'
    : '<path d="M8 5.14v14l11-7-11-7z"/>';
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
    if (state.letterRunning) {
      state.letterPausedAtSec = getLetterElapsedSec();
      state.letterRunning = false;
    }
  }
}

function enterWaitingRoom() {
  state.stage = 'waiting';
  state.letterRunning = false;
  authOverlay.classList.add('hidden');
  fullLetterModal.classList.add('hidden');
  creditOverlay.classList.remove('visible');
  topHud.classList.add('hidden');
  btnExitPure.classList.add('hidden');
  dialogStage.classList.add('hidden');
  commandDock.classList.add('hidden');
  waitingOverlay.classList.remove('hidden');

  cdGrid.classList.remove('hidden');
  waitingActions.classList.remove('hidden');
  dropCounter.classList.add('hidden');
  syncLockUI();

  scene.setIntensity('waiting');
  scene.launchSalvo(5);
}

function enterPureFireworksView() {
  state.stage = 'pure';
  state.letterRunning = false;
  authOverlay.classList.add('hidden');
  waitingOverlay.classList.add('hidden');
  fullLetterModal.classList.add('hidden');
  creditOverlay.classList.remove('visible');
  dialogStage.classList.add('hidden');
  topHud.classList.add('hidden');
  commandDock.classList.add('hidden');
  btnExitPure.classList.remove('hidden');
  scene.setIntensity('pure');
  scene.launchSalvo(5);
}

function startFiveSecondDrop() {
  if (!isNewYearReached()) return;
  if (state.dropInterval) clearInterval(state.dropInterval);
  cdGrid.classList.add('hidden');
  waitingActions.classList.add('hidden');
  dropCounter.classList.remove('hidden');
  waitingStatusText.textContent = 'COUNTDOWN · NEW YEAR 2027';
  scene.setIntensity('finale');

  let rem = 5;
  dropNum.textContent = String(rem);
  scene.launchSalvo(4);

  state.dropInterval = setInterval(() => {
    rem -= 1;
    if (rem > 0) {
      dropNum.textContent = String(rem);
      scene.launch({ shape: rem === 1 ? 'heart' : 'chrysanthemum' });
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
  scene.launchSalvo(6);

  setTimeout(() => {
    waitingOverlay.classList.add('hidden');
    btnExitPure.classList.add('hidden');
    topHud.classList.remove('hidden');
    state.stage = 'experience';
    scene.setIntensity('letter');
    startLetterTimeline();
  }, 120);
}

function startLetterTimeline() {
  if (!isNewYearReached()) {
    enterWaitingRoom();
    return;
  }
  fullLetterModal.classList.add('hidden');
  creditOverlay.classList.remove('visible');
  btnExitPure.classList.add('hidden');
  topHud.classList.remove('hidden');
  state.stage = 'experience';
  scene.setIntensity('letter');

  state.dialogs.forEach((d) => d.el.remove());
  state.dialogs = [];
  state.spawnedCues.clear();
  state.finaleTriggered = false;
  state.letterPausedAtSec = 0;
  state.letterStartPerfMs = performance.now();
  state.letterRunning = true;
  dialogStage.classList.remove('hidden');
  showDockTemporarily(2200);
}

function triggerFinaleSignature() {
  flashLayer.classList.remove('fire');
  creditOverlay.classList.remove('visible');
  void flashLayer.offsetWidth;
  flashLayer.classList.add('fire');
  dialogStage.classList.add('stage-shake');
  scene.setIntensity('finale');
  scene.launchSalvo(6);

  setTimeout(() => {
    dialogStage.classList.add('hidden');
    creditOverlay.classList.add('visible');
  }, 80);
}

function showDockTemporarily(ms = 3000) {
  if (state.stage !== 'experience') return;
  commandDock.classList.remove('hidden');
  clearTimeout(state.dockAutoHideTimer);
  state.dockAutoHideTimer = setTimeout(() => {
    if (!commandDock.matches(':hover') && !audioEl.paused) {
      commandDock.classList.add('hidden');
    }
  }, ms);
}

function syncModeUI() {
  const seg = document.getElementById('dockModeSeg');
  if (seg) {
    seg.dataset.active = state.exitMode === 'pile' ? '0' : '1';
    seg.querySelectorAll('.seg-opt').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.exitMode));
  }
  updateDialogStates();
}

// ======================== REAL-TIME MIDNIGHT LOCK & COUNTDOWN ========================
const TARGET_MIDNIGHT_MS = new Date(TRACK_META.targetDateIso).getTime();
const PREVIEW_UNLOCKED = new URLSearchParams(window.location.search).get('preview') === '1';

function isNewYearReached() {
  return PREVIEW_UNLOCKED || Date.now() >= TARGET_MIDNIGHT_MS;
}

function syncLockUI() {
  const unlocked = isNewYearReached();
  lockedMsgPill.classList.toggle('hidden', unlocked);
  btnOpenNow.classList.toggle('hidden', !unlocked);
}

function updateNewYearCountdown() {
  if ((state.stage !== 'waiting' && state.stage !== 'pure') || state.dropInterval) return;
  const diff = TARGET_MIDNIGHT_MS - Date.now();
  if (state.stage === 'waiting') syncLockUI();

  if (diff <= 0) {
    cdD.textContent = '00';
    cdH.textContent = '00';
    cdM.textContent = '00';
    cdS.textContent = '00';
    waitingStatusText.textContent = '🎆 HAPPY NEW YEAR 2027, AKI!';
    if (!state.midnightAutoTriggered) {
      state.midnightAutoTriggered = true;
      waitingOverlay.classList.remove('hidden');
      btnExitPure.classList.add('hidden');
      state.stage = 'waiting';
      startFiveSecondDrop();
    }
    return;
  }

  if (state.stage !== 'waiting') return;
  waitingStatusText.textContent = 'WAITING FOR 2027 · TAP SKY FOR FIREWORKS';
  cdD.textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
  cdH.textContent = String(Math.floor((diff % 86400000) / 3600000)).padStart(2, '0');
  cdM.textContent = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
  cdS.textContent = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
}

// ======================== MAIN 60FPS RENDER LOOP ========================
function tick(nowMs) {
  state.frameCount += 1;
  const metrics = dsp.update(nowMs);
  const smoothEnergy = Math.min(1, metrics.sub * 0.65 + metrics.mid * 0.45);

  if (state.frameCount % 2 === 0) {
    hudClock.textContent = formatMinSec(audioEl.currentTime || 0);
    hudEqBars.forEach((bar, i) => {
      const val = dsp.bands[Math.min(dsp.bandCount - 1, 2 + i * 3)] || 0;
      bar.style.height = `${Math.max(3, Math.round(val * 13))}px`;
    });
  }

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
          const val = dsp.bands[Math.min(dsp.bandCount - 1, 2 + i * 3)] || 0;
          bar.style.height = `${Math.max(3, Math.round(val * 13))}px`;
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

  // Only animate frontmost active dialog's glossy emoji canvas (zero wasted mobile GPU!)
  if (active && active.emojiCanvas && active.cue && !dialogStage.classList.contains('hidden')) {
    drawAnimatedEmoji(active.emojiCanvas, active.cue.emoji, (nowMs - active.spawnedAtMs) / 1000, smoothEnergy);
  }

  // Render unified 60fps Starry Sky + Fireworks + Reflections + 2 People Sitting Side-by-Side!
  scene.update(nowMs, smoothEnergy);

  requestAnimationFrame(tick);
}

// ======================== EVENTS ========================
function attemptUnlock() {
  const val = secretInput.value.trim().toUpperCase().replace(/\s+/g, ' ');
  if (PASSWORDS.includes(val)) {
    authErr.textContent = '';
    startAudioStream();
    enterWaitingRoom();
  } else {
    authErr.textContent = 'Hint: tawagan natin ♥ (aki / asawa)';
    secretInput.focus();
  }
}

document.getElementById('btnUnlock').addEventListener('click', attemptUnlock);
secretInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') attemptUnlock(); });

// Tap/Click anywhere on the night sky to launch a firework right there!
skyCanvas.addEventListener('pointerdown', (e) => {
  if (state.stage === 'auth') return;
  const xNorm = e.clientX / window.innerWidth;
  const targetYNorm = Math.min(0.54, Math.max(0.1, e.clientY / window.innerHeight));
  scene.launch({ xNorm, targetYNorm });
});

document.getElementById('btnOpenNow').addEventListener('click', startFiveSecondDrop);
document.getElementById('btnSalvo').addEventListener('click', () => scene.launchSalvo(5));

btnPureView.addEventListener('click', enterPureFireworksView);
btnExitPure.addEventListener('click', () => {
  btnExitPure.classList.add('hidden');
  topHud.classList.remove('hidden');
  state.stage = 'experience';
  scene.setIntensity('letter');
  if (state.dialogs.length > 0) dialogStage.classList.remove('hidden');
  showDockTemporarily(3200);
});

dockPlay.addEventListener('click', togglePlayPause);
document.getElementById('dockReplay').addEventListener('click', startLetterTimeline);
document.getElementById('dockFirework').addEventListener('click', () => scene.launchSalvo(5));
document.getElementById('dockFullLetter').addEventListener('click', () => fullLetterModal.classList.remove('hidden'));
document.getElementById('dockWaiting').addEventListener('click', enterWaitingRoom);
document.getElementById('dockPure').addEventListener('click', enterPureFireworksView);

document.getElementById('btnCloseLetter').addEventListener('click', () => fullLetterModal.classList.add('hidden'));
document.getElementById('btnReplayFromLetter').addEventListener('click', startLetterTimeline);
document.getElementById('btnPureFromLetter').addEventListener('click', enterPureFireworksView);

document.getElementById('btnCreditPure').addEventListener('click', enterPureFireworksView);
document.getElementById('btnCreditReadFull').addEventListener('click', () => {
  creditOverlay.classList.remove('visible');
  fullLetterModal.classList.remove('hidden');
});
document.getElementById('btnCreditReplay').addEventListener('click', startLetterTimeline);

document.querySelectorAll('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.exitMode = btn.dataset.mode;
    syncModeUI();
  });
});

window.addEventListener('mousemove', (e) => {
  if (window.innerHeight - e.clientY < 96 && state.stage === 'experience') showDockTemporarily(2800);
});
window.addEventListener('touchstart', (e) => {
  const y = e.touches?.[0]?.clientY ?? 0;
  if (window.innerHeight - y < 110 && state.stage === 'experience') showDockTemporarily(3200);
}, { passive: true });
window.addEventListener('resize', updateDialogStates);

window.addEventListener('keydown', (e) => {
  if (e.repeat || document.activeElement === secretInput) return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space' && state.stage !== 'auth') { e.preventDefault(); togglePlayPause(); }
  else if (k === 'r' && state.stage !== 'auth' && isNewYearReached()) startLetterTimeline();
  else if (k === 'w') scene.launchSalvo(5);
  else if (k === 'v' && state.stage !== 'auth') {
    if (state.stage === 'pure') {
      if (isNewYearReached()) btnExitPure.click();
      else enterWaitingRoom();
    } else {
      enterPureFireworksView();
    }
  } else if (k === '1') { state.exitMode = 'pile'; syncModeUI(); }
  else if (k === '2') { state.exitMode = 'ascend'; syncModeUI(); }
  else if (k === 'h' && state.stage === 'experience') commandDock.classList.toggle('hidden');
});

// ======================== BOOTSTRAP ========================
document.getElementById('fullLetterP1').textContent = FULL_LETTER_TEXT[0];
document.getElementById('fullLetterP2').textContent = FULL_LETTER_TEXT[1];
syncModeUI();
scene.setIntensity('auth');
scene.launchSalvo(3);
secretInput.focus();
requestAnimationFrame(tick);
