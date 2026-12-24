/**
 * Procedural Web Audio synthesizer for cozy crackling fire, arctic wind,
 * fishing plops/splashes, snow/ice building thuds, and gentle chimes.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private fireGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private initialized = false;
  private crackleTimer = 0;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.48;
      this.masterGain.connect(this.ctx.destination);

      // Shared white noise buffer (2 seconds)
      const sr = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, sr * 2, sr);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Continuous soft arctic wind loop
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 320;
      this.windFilter.Q.value = 2.6;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.025;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSrc.start();

      // Continuous soft hearth warmth rumble
      const fireSrc = this.ctx.createBufferSource();
      fireSrc.buffer = this.noiseBuffer;
      fireSrc.loop = true;
      const fireFilter = this.ctx.createBiquadFilter();
      fireFilter.type = 'lowpass';
      fireFilter.frequency.value = 240;
      this.fireGain = this.ctx.createGain();
      this.fireGain.gain.value = 0.02;
      fireSrc.connect(fireFilter);
      fireFilter.connect(this.fireGain);
      this.fireGain.connect(this.masterGain);
      fireSrc.start();

      this.initialized = true;
    } catch {
      // Ignore audio failures on restricted devices
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.48, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  public updateAmbience(dt: number, windIntensity: number, fireProximity: number, active: boolean): void {
    if (!this.ctx || !this.windGain || !this.fireGain || !this.windFilter) return;
    const now = this.ctx.currentTime;
    const targetWind = active ? 0.02 + windIntensity * 0.085 : 0.015;
    const targetFire = active ? fireProximity * 0.055 : 0.01;
    this.windGain.gain.setTargetAtTime(targetWind, now, 0.25);
    this.windFilter.frequency.setTargetAtTime(260 + windIntensity * 320, now, 0.35);
    this.fireGain.gain.setTargetAtTime(targetFire, now, 0.15);

    if (active && fireProximity > 0.25 && !this.muted) {
      this.crackleTimer -= dt;
      if (this.crackleTimer <= 0) {
        this.crackleTimer = 0.35 + Math.random() * 1.1;
        this.playNoiseBurst(0.018, 2200 + Math.random() * 1800, 0.03 * fireProximity, 'highpass');
      }
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(duration: number, freq: number, volume: number, type: BiquadFilterType = 'bandpass'): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = 1.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.4, duration + 0.02);
  }

  public playBuildSnow(): void {
    this.playNoiseBurst(0.11, 520, 0.22, 'lowpass');
    this.playTone(135, 72, 0.11, 'triangle', 0.16);
  }

  public playBuildIce(): void {
    this.playNoiseBurst(0.08, 1800, 0.16, 'bandpass');
    this.playTone(540, 820, 0.09, 'sine', 0.11);
    this.playTone(960, 1280, 0.08, 'triangle', 0.07, 0.03);
  }

  public playIgnite(): void {
    this.playNoiseBurst(0.28, 650, 0.26, 'bandpass');
    this.playTone(190, 320, 0.18, 'triangle', 0.11);
    this.playTone(392, 523, 0.16, 'sine', 0.09, 0.07);
  }

  public playGather(kind: 'snow' | 'ice' | 'wood'): void {
    if (kind === 'snow') {
      this.playNoiseBurst(0.09, 850, 0.18, 'bandpass');
      this.playTone(180, 220, 0.07, 'sine', 0.09);
    } else if (kind === 'ice') {
      this.playTone(740 + Math.random() * 180, 420, 0.08, 'triangle', 0.12);
      this.playNoiseBurst(0.06, 2600, 0.12, 'highpass');
    } else {
      this.playTone(210 + Math.random() * 40, 110, 0.08, 'square', 0.07);
      this.playNoiseBurst(0.06, 620, 0.14, 'bandpass');
    }
  }

  public playCast(): void {
    this.playTone(460, 170, 0.14, 'sine', 0.14);
    this.playNoiseBurst(0.09, 1200, 0.12, 'bandpass');
  }

  public playBite(): void {
    this.playNoiseBurst(0.14, 1500, 0.22, 'bandpass');
    this.playTone(587.33, 660, 0.12, 'sine', 0.16);
    this.playTone(880, 987.77, 0.16, 'sine', 0.14, 0.09);
  }

  public playCatchFish(): void {
    this.playNoiseBurst(0.18, 1700, 0.15, 'bandpass');
    this.playTone(523.25, 523.25, 0.12, 'triangle', 0.13, 0);
    this.playTone(659.25, 659.25, 0.13, 'triangle', 0.13, 0.07);
    this.playTone(783.99, 783.99, 0.22, 'triangle', 0.15, 0.14);
    this.playTone(1046.5, 1046.5, 0.28, 'sine', 0.12, 0.22);
  }

  public playHitSnowman(): void {
    this.playNoiseBurst(0.1, 700, 0.24, 'bandpass');
    this.playTone(190, 95, 0.11, 'square', 0.08);
  }

  public playSnowmanMelt(): void {
    this.playNoiseBurst(0.22, 950, 0.18, 'lowpass');
    this.playTone(392, 196, 0.24, 'sine', 0.12);
    this.playTone(523, 261, 0.2, 'triangle', 0.08, 0.05);
  }

  public playWallHit(): void {
    this.playNoiseBurst(0.08, 380, 0.2, 'lowpass');
    this.playTone(115, 65, 0.09, 'triangle', 0.12);
  }

  public playEat(): void {
    this.playNoiseBurst(0.08, 1100, 0.14, 'bandpass');
    this.playTone(330, 440, 0.1, 'sine', 0.1);
    this.playTone(440, 587, 0.14, 'sine', 0.11, 0.1);
  }

  public playPlayerHurt(): void {
    this.playTone(210, 95, 0.2, 'sawtooth', 0.09);
    this.playNoiseBurst(0.12, 480, 0.18, 'lowpass');
  }

  public playSitToggle(sitting: boolean): void {
    if (sitting) {
      this.playTone(280, 210, 0.09, 'sine', 0.09);
    } else {
      this.playTone(220, 310, 0.08, 'sine', 0.08);
    }
  }

  public playNightFall(): void {
    this.playTone(220, 196, 0.55, 'sine', 0.12);
    this.playTone(261.63, 246.94, 0.55, 'triangle', 0.08, 0.12);
    this.playWolfHowl(0.95);
  }

  public playWolfHowl(intensity = 1): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const baseNow = this.ctx.currentTime;

    const triggerVoice = (delay: number, pitchMult: number, vol: number) => {
      if (!this.ctx || !this.masterGain) return;
      const now = baseNow + delay;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc2.type = 'sine';
      const p1 = 235 * pitchMult;
      const p2 = 430 * pitchMult;
      const p3 = 408 * pitchMult;
      const p4 = 250 * pitchMult;

      osc.frequency.setValueAtTime(p1, now);
      osc.frequency.exponentialRampToValueAtTime(p2, now + 0.55);
      osc.frequency.linearRampToValueAtTime(p3, now + 1.45);
      osc.frequency.exponentialRampToValueAtTime(p4, now + 2.55);

      osc2.frequency.setValueAtTime(p1 * 1.008, now);
      osc2.frequency.exponentialRampToValueAtTime(p2 * 1.008, now + 0.55);
      osc2.frequency.linearRampToValueAtTime(p3 * 1.005, now + 1.45);
      osc2.frequency.exponentialRampToValueAtTime(p4 * 1.004, now + 2.55);

      lfo.frequency.value = 5.1;
      lfoGain.gain.value = 6.5 * pitchMult;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfoGain.connect(osc2.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(620 * pitchMult, now);
      filter.frequency.linearRampToValueAtTime(980 * pitchMult, now + 0.7);
      filter.frequency.linearRampToValueAtTime(520 * pitchMult, now + 2.55);
      filter.Q.value = 1.8;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol * intensity, now + 0.42);
      gain.gain.setValueAtTime(vol * intensity * 0.92, now + 1.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.65);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc2.start(now);
      lfo.start(now);
      osc.stop(now + 2.75);
      osc2.stop(now + 2.75);
      lfo.stop(now + 2.75);
    };

    // Primary eerie wolf howl + distant echoing pack mate
    triggerVoice(0.05, 1.0, 0.22);
    triggerVoice(0.95, 0.84, 0.11);
  }

  public playTorchToggle(lit: boolean): void {
    if (lit) {
      this.playNoiseBurst(0.22, 820, 0.26, 'bandpass');
      this.playTone(240, 460, 0.16, 'triangle', 0.11);
    } else {
      this.playNoiseBurst(0.14, 1400, 0.12, 'lowpass');
      this.playTone(260, 110, 0.12, 'sine', 0.08);
    }
  }

  public playTorchHit(): void {
    this.playNoiseBurst(0.16, 1150, 0.3, 'bandpass');
    this.playTone(260, 120, 0.14, 'sawtooth', 0.09);
    this.playTone(540, 290, 0.12, 'triangle', 0.07, 0.03);
  }

  public playDawn(): void {
    this.playTone(392, 392, 0.45, 'sine', 0.11, 0);
    this.playTone(493.88, 493.88, 0.45, 'sine', 0.1, 0.12);
    this.playTone(587.33, 587.33, 0.6, 'triangle', 0.11, 0.24);
    this.playTone(783.99, 783.99, 0.8, 'sine', 0.1, 0.36);
  }

  public playGameOver(): void {
    this.playTone(293.66, 261.63, 0.4, 'triangle', 0.13, 0);
    this.playTone(246.94, 220, 0.5, 'triangle', 0.13, 0.25);
    this.playTone(174.61, 146.83, 0.8, 'sine', 0.15, 0.52);
  }

  public playDeny(): void {
    this.playTone(165, 130, 0.08, 'triangle', 0.08);
  }
}

export const sound = new SoundEngine();
