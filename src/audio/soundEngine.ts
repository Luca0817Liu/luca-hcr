import { GameMode } from '../types/game';

/**
 * Web Audio API 轻量级手绘音效与轻松背景音合成器
 * 无外部音频文件依赖，浏览器开箱即用。
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmVolume = 0.22;
  private sfxVolume = 0.45;
  private bgmTimer: number | null = null;
  private currentBgmMode: GameMode | 'idle' = 'idle';
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setSettings(opts: { muted: boolean; bgmVolume: number; sfxVolume: number }) {
    this.muted = opts.muted;
    this.bgmVolume = opts.bgmVolume;
    this.sfxVolume = opts.sfxVolume;
    if (this.muted) {
      this.stopBgm();
    }
  }

  public startBgm(mode: GameMode) {
    if (this.muted) {
      this.currentBgmMode = mode;
      return;
    }
    if (this.currentBgmMode === mode && this.bgmTimer !== null) return;
    this.stopBgm();
    this.currentBgmMode = mode;
    this.stepIdx = 0;

    // Puzzle/Classic: gentle relaxing; Race/Speedrun: upbeat crisp; Hell/Endless: tense driving tempo
    const puzzleNotes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23, 440.0, 349.23];
    const raceNotes = [329.63, 392.0, 440.0, 523.25, 440.0, 523.25, 587.33, 659.25];
    const hellNotes = [220.0, 261.63, 246.94, 329.63, 220.0, 293.66, 261.63, 196.0];
    const isFast = mode === 'race' || mode === 'speedrun' || mode === 'endless';
    const isHell = mode === 'hell';
    const intervalMs = isHell ? 190 : mode === 'speedrun' ? 200 : isFast ? 230 : 420;
    const notes = isHell ? hellNotes : isFast ? raceNotes : puzzleNotes;

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || this.bgmVolume <= 0.01) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const freq = notes[this.stepIdx % notes.length];
      this.stepIdx++;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = isHell ? 'sawtooth' : isFast ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const peak = this.bgmVolume * (isHell ? 0.08 : isFast ? 0.16 : 0.12);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (isHell ? 0.16 : isFast ? 0.19 : 0.36));

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    }, intervalMs);
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.currentBgmMode = 'idle';
  }

  private playTone(freq: number, endFreq: number, duration: number, type: OscillatorType, volScale = 1) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    const peak = Math.max(0.001, this.sfxVolume * 0.25 * volScale);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump(isDouble = false) {
    if (isDouble) {
      this.playTone(360, 680, 0.13, 'sine', 0.85);
    } else {
      this.playTone(220, 440, 0.11, 'triangle', 0.8);
    }
  }

  public playBounce() {
    this.playTone(180, 740, 0.2, 'sine', 1.0);
  }

  public playWordClick() {
    this.playTone(540, 820, 0.12, 'triangle', 0.9);
    setTimeout(() => this.playTone(820, 1040, 0.12, 'sine', 0.7), 60);
  }

  public playEraseSand() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || this.sfxVolume <= 0.01) return;
    const bufferSize = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;

    const gain = ctx.createGain();
    gain.gain.value = this.sfxVolume * 0.24;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playTrapSnap() {
    this.playTone(260, 95, 0.18, 'sawtooth', 0.75);
  }

  public playCollect(isStar = false) {
    if (isStar) {
      this.playTone(660, 990, 0.14, 'sine', 0.9);
      setTimeout(() => this.playTone(990, 1320, 0.16, 'sine', 0.8), 70);
    } else {
      this.playTone(580, 760, 0.1, 'triangle', 0.7);
    }
  }

  public playUnlock() {
    const seq = [523.25, 659.25, 783.99, 1046.5];
    seq.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f * 1.04, 0.16, 'triangle', 0.9), idx * 75);
    });
  }

  public playWin() {
    const seq = [440, 554.37, 659.25, 880];
    seq.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f, 0.22, 'sine', 1.0), idx * 90);
    });
  }
}

export const soundEngine = new SoundEngine();
