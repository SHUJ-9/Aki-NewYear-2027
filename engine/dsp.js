/**
 * Real-Time Web Audio API DSP Engine
 * 2048-pt FFT spectrum analysis, log-band aggregation, RMS dBFS,
 * spectral centroid estimation, and spectral-flux transient detection.
 */

export class AudioDSPEngine {
  constructor(audioElement, { fftSize = 2048, bandCount = 48 } = {}) {
    this.audioEl = audioElement;
    this.fftSize = fftSize;
    this.bandCount = bandCount;

    this.ctx = null;
    this.source = null;
    this.analyser = null;
    this.initialized = false;

    this.freqData = new Uint8Array(fftSize / 2);
    this.timeData = new Float32Array(fftSize);
    this.bands = new Float32Array(bandCount);
    this.peaks = new Float32Array(bandCount);

    this.prevFluxEnergy = 0;
    this.energyHistory = new Float32Array(32);
    this.historyIdx = 0;
    this.lastOnsetAt = 0;

    this.metrics = {
      rms: 0,
      dbfs: -96,
      sub: 0,
      mid: 0,
      air: 0,
      centroidHz: 0,
      flux: 0,
      onset: false,
      sampleRate: 48000,
    };
  }

  init() {
    if (this.initialized) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = this.fftSize;
    this.analyser.smoothingTimeConstant = 0.8;
    this.analyser.minDecibels = -88;
    this.analyser.maxDecibels = -10;

    this.source = this.ctx.createMediaElementSource(this.audioEl);
    this.source.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
    this.timeData = new Float32Array(this.analyser.fftSize);
    this.metrics.sampleRate = this.ctx.sampleRate;
    this.initialized = true;
  }

  async resume() {
    this.init();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  update(nowMs) {
    if (!this.initialized || this.audioEl.paused) {
      for (let i = 0; i < this.bandCount; i++) {
        this.bands[i] *= 0.88;
        this.peaks[i] = Math.max(this.bands[i], this.peaks[i] - 0.012);
      }
      this.metrics.rms *= 0.85;
      this.metrics.sub *= 0.85;
      this.metrics.mid *= 0.85;
      this.metrics.air *= 0.85;
      this.metrics.dbfs = this.metrics.rms > 0.0001 ? 20 * Math.log10(this.metrics.rms) : -96;
      this.metrics.onset = false;
      return this.metrics;
    }

    this.analyser.getByteFrequencyData(this.freqData);
    this.analyser.getFloatTimeDomainData(this.timeData);

    let sumSq = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      const s = this.timeData[i];
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / this.timeData.length);
    const dbfs = rms > 0.00003 ? Math.max(-96, 20 * Math.log10(rms)) : -96;

    const sr = this.ctx.sampleRate || 48000;
    const nyquist = sr / 2;
    const binCount = this.freqData.length;
    const binHz = nyquist / binCount;

    const avgRange = (hzStart, hzEnd) => {
      const i0 = Math.max(0, Math.floor(hzStart / binHz));
      const i1 = Math.min(binCount - 1, Math.ceil(hzEnd / binHz));
      if (i1 <= i0) return 0;
      let acc = 0;
      for (let i = i0; i <= i1; i++) acc += this.freqData[i];
      return acc / ((i1 - i0 + 1) * 255);
    };

    const sub = avgRange(25, 145);
    const mid = avgRange(300, 3200);
    const air = avgRange(4000, 14500);

    let weightedSum = 0;
    let magSum = 0;
    for (let i = 1; i < binCount; i++) {
      const mag = this.freqData[i];
      weightedSum += i * binHz * mag;
      magSum += mag;
    }
    const centroidHz = magSum > 1 ? weightedSum / magSum : 0;

    const minFreq = 32;
    const maxFreq = Math.min(16000, nyquist);
    const logMin = Math.log10(minFreq);
    const logMax = Math.log10(maxFreq);

    for (let b = 0; b < this.bandCount; b++) {
      const f0 = Math.pow(10, logMin + (b / this.bandCount) * (logMax - logMin));
      const f1 = Math.pow(10, logMin + ((b + 1) / this.bandCount) * (logMax - logMin));
      const i0 = Math.max(0, Math.floor(f0 / binHz));
      const i1 = Math.min(binCount - 1, Math.max(i0, Math.ceil(f1 / binHz)));
      let peakBin = 0;
      for (let i = i0; i <= i1; i++) {
        if (this.freqData[i] > peakBin) peakBin = this.freqData[i];
      }
      const norm = peakBin / 255;
      this.bands[b] = this.bands[b] * 0.35 + norm * 0.65;
      if (this.bands[b] >= this.peaks[b]) {
        this.peaks[b] = this.bands[b];
      } else {
        this.peaks[b] = Math.max(0, this.peaks[b] - 0.008);
      }
    }

    const instantEnergy = sub * 0.5 + mid * 0.38 + air * 0.12;
    const flux = Math.max(0, instantEnergy - this.prevFluxEnergy);
    this.prevFluxEnergy = instantEnergy;

    let histMean = 0;
    for (let i = 0; i < this.energyHistory.length; i++) histMean += this.energyHistory[i];
    histMean /= this.energyHistory.length;
    this.energyHistory[this.historyIdx] = instantEnergy;
    this.historyIdx = (this.historyIdx + 1) % this.energyHistory.length;

    const isOnset =
      flux > 0.055 &&
      instantEnergy > histMean * 1.15 &&
      instantEnergy > 0.38 &&
      nowMs - this.lastOnsetAt > 450;
    if (isOnset) this.lastOnsetAt = nowMs;

    this.metrics.rms = rms;
    this.metrics.dbfs = dbfs;
    this.metrics.sub = sub;
    this.metrics.mid = mid;
    this.metrics.air = air;
    this.metrics.centroidHz = centroidHz;
    this.metrics.flux = flux;
    this.metrics.onset = isOnset;

    return this.metrics;
  }
}
