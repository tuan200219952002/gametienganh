import { Howl, Howler } from 'howler';

export type SfxName =
  | 'correct'
  | 'wrong'
  | 'slash'
  | 'magic'
  | 'hit'
  | 'crit'
  | 'count'
  | 'go'
  | 'ko'
  | 'victory'
  | 'click'
  | 'whoosh'
  | 'clang'
  | 'ultimate';

class AudioManager {
  private bgm: Howl | null = null;
  private sfx: Partial<Record<SfxName, Howl>> = {};
  private muted = false;
  private unlocked = false;
  private bgmWanted = false;
  private enVoice: SpeechSynthesisVoice | null = null;
  private fallbackCtx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    this.initSpeechVoice();
  }

  private initSpeechVoice(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      this.enVoice =
        voices.find((v) => /en[-_]US/i.test(v.lang) && /Google|Natural|Samantha|Daniel/i.test(v.name)) ||
        voices.find((v) => /en[-_]US/i.test(v.lang)) ||
        voices.find((v) => /^en/i.test(v.lang)) ||
        null;
    };
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  private getAudioCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (Howler.ctx) return Howler.ctx;
    if (!this.fallbackCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        try {
          this.fallbackCtx = new Ctx();
        } catch {
          return null;
        }
      }
    }
    return this.fallbackCtx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  public unlock(): void {
    if (this.unlocked) {
      const ctx = this.getAudioCtx();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return;
    }
    this.unlocked = true;
    this.ensureLoaded();
    const ctx = this.getAudioCtx();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (this.bgmWanted && !this.muted && this.bgm && !this.bgm.playing()) {
      this.bgm.play();
    }
  }

  private ensureLoaded(): void {
    if (this.bgm) return;
    this.bgm = new Howl({
      src: ['assets/audio/bgm_battle.mp3'],
      loop: true,
      volume: 0.28,
      html5: false,
    });

    const map: Partial<Record<SfxName, { file: string; vol: number }>> = {
      correct: { file: 'sfx_correct.wav', vol: 0.48 },
      wrong: { file: 'sfx_wrong.wav', vol: 0.52 },
      slash: { file: 'sfx_slash.wav', vol: 0.45 },
      magic: { file: 'sfx_magic.wav', vol: 0.48 },
      hit: { file: 'sfx_hit.wav', vol: 0.5 },
      crit: { file: 'sfx_crit.wav', vol: 0.6 },
      count: { file: 'sfx_count.wav', vol: 0.48 },
      go: { file: 'sfx_go.wav', vol: 0.56 },
      ko: { file: 'sfx_ko.wav', vol: 0.65 },
      victory: { file: 'sfx_victory.wav', vol: 0.62 },
      click: { file: 'sfx_click.wav', vol: 0.42 },
    };

    (Object.keys(map) as SfxName[]).forEach((key) => {
      const entry = map[key];
      if (!entry) return;
      this.sfx[key] = new Howl({
        src: [`assets/audio/${entry.file}`],
        volume: entry.vol,
      });
    });

    Howler.mute(this.muted);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    Howler.mute(muted);
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    if (!muted && this.unlocked && this.bgmWanted && this.bgm && !this.bgm.playing()) {
      this.bgm.play();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startBgm(): void {
    this.bgmWanted = true;
    if (!this.unlocked) return;
    this.ensureLoaded();
    if (!this.muted && this.bgm && !this.bgm.playing()) {
      this.bgm.rate(1.0);
      this.bgm.volume(0.28);
      this.bgm.play();
    }
  }

  public stopBgm(): void {
    this.bgmWanted = false;
    if (this.bgm && this.bgm.playing()) {
      this.bgm.stop();
    }
  }

  public setBgmVolume(vol: number): void {
    if (this.bgm) {
      this.bgm.volume(vol);
    }
  }

  /** Dynamically scale BGM tempo & intensity for Boss battles and high Combo streaks */
  public setBattleIntensity(isBoss: boolean, combo: number): void {
    if (!this.bgm) return;
    const bossBoost = isBoss ? 0.05 : 0;
    const comboBoost = combo >= 15 ? 0.1 : combo >= 10 ? 0.075 : combo >= 5 ? 0.045 : 0;
    const rate = Math.min(1.15, 1.0 + bossBoost + comboBoost);
    const vol = Math.min(0.36, 0.28 + (isBoss ? 0.03 : 0) + (combo >= 5 ? 0.03 : 0));
    this.bgm.rate(rate);
    this.bgm.volume(vol);
  }

  public playSfx(name: SfxName): void {
    if (this.muted || !this.unlocked) return;
    this.ensureLoaded();
    this.sfx[name]?.play();
    this.playSynthCombatSfx(name);
  }

  /** Crisp, zero-latency Web Audio API combat synthesis layered for punchy action feel */
  private playSynthCombatSfx(name: SfxName): void {
    const ctx = this.getAudioCtx();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    try {
      if (name === 'whoosh') {
        // Fast airy weapon swing whoosh
        const src = ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 1.8;
        filter.frequency.setValueAtTime(340, now);
        filter.frequency.exponentialRampToValueAtTime(1750, now + 0.075);
        filter.frequency.exponentialRampToValueAtTime(420, now + 0.17);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.28, now + 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        src.connect(filter).connect(gain).connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.19);
        return;
      }

      if (name === 'slash') {
        // Sharp blade slice + high-freq metallic shimmer
        const src = ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer(ctx);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(1600, now);
        hp.frequency.exponentialRampToValueAtTime(4200, now + 0.09);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.001, now);
        ng.gain.linearRampToValueAtTime(0.32, now + 0.015);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        src.connect(hp).connect(ng).connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.16);

        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.11);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.16, now);
        og.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(og).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
        return;
      }

      if (name === 'hit') {
        // Punchy impact thump + transient crack
        const sub = ctx.createOscillator();
        sub.type = 'triangle';
        sub.frequency.setValueAtTime(185, now);
        sub.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.42, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        sub.connect(sg).connect(ctx.destination);
        sub.start(now);
        sub.stop(now + 0.16);

        const crack = ctx.createBufferSource();
        crack.buffer = this.getNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1200;
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.28, now);
        cg.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        crack.connect(bp).connect(cg).connect(ctx.destination);
        crack.start(now);
        crack.stop(now + 0.08);
        return;
      }

      if (name === 'crit') {
        // Heavy critical impact + crystalline power chime
        const sub = ctx.createOscillator();
        sub.type = 'sawtooth';
        sub.frequency.setValueAtTime(220, now);
        sub.frequency.exponentialRampToValueAtTime(38, now + 0.22);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.32, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        sub.connect(sg).connect(ctx.destination);
        sub.start(now);
        sub.stop(now + 0.25);

        [1046.5, 1568, 2093].forEach((freq, i) => {
          const chime = ctx.createOscillator();
          chime.type = 'triangle';
          chime.frequency.setValueAtTime(freq, now + i * 0.02);
          const cg = ctx.createGain();
          cg.gain.setValueAtTime(0.14, now + i * 0.02);
          cg.gain.exponentialRampToValueAtTime(0.001, now + 0.28 + i * 0.03);
          chime.connect(cg).connect(ctx.destination);
          chime.start(now + i * 0.02);
          chime.stop(now + 0.32 + i * 0.03);
        });
        return;
      }

      if (name === 'clang') {
        // Metallic weapon clash / parry clang with ringing inharmonic partials
        const freqs = [1180, 1790, 2640, 3580];
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx % 2 === 0 ? 'square' : 'triangle';
          osc.frequency.setValueAtTime(f * (1 + (Math.random() - 0.5) * 0.02), now);
          osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.32);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.16 / (idx * 0.5 + 1), now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.34 - idx * 0.04);
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 800;
          osc.connect(hp).connect(g).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.36);
        });

        const spark = ctx.createBufferSource();
        spark.buffer = this.getNoiseBuffer(ctx);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2800;
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.32, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        spark.connect(hp).connect(sg).connect(ctx.destination);
        spark.start(now);
        spark.stop(now + 0.12);
        return;
      }

      if (name === 'ultimate') {
        // Thunderclap + arcane explosion + electric crackle
        const rumble = ctx.createBufferSource();
        rumble.buffer = this.getNoiseBuffer(ctx);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1400, now);
        lp.frequency.exponentialRampToValueAtTime(140, now + 0.72);
        const rg = ctx.createGain();
        rg.gain.setValueAtTime(0.55, now);
        rg.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
        rumble.connect(lp).connect(rg).connect(ctx.destination);
        rumble.start(now);
        rumble.stop(now + 0.8);

        // Deep thunder boom
        const boom = ctx.createOscillator();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(135, now);
        boom.frequency.exponentialRampToValueAtTime(28, now + 0.52);
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.52, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
        boom.connect(bg).connect(ctx.destination);
        boom.start(now);
        boom.stop(now + 0.58);

        // Electric lightning zap
        const zap = ctx.createOscillator();
        zap.type = 'sawtooth';
        zap.frequency.setValueAtTime(2200, now);
        zap.frequency.exponentialRampToValueAtTime(280, now + 0.22);
        const zg = ctx.createGain();
        zg.gain.setValueAtTime(0.18, now);
        zg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        zap.connect(zg).connect(ctx.destination);
        zap.start(now);
        zap.stop(now + 0.25);
        return;
      }

      if (name === 'ko') {
        // Massive cinematic K.O. explosion boom + shockwave tail
        const boom = ctx.createOscillator();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(125, now);
        boom.frequency.exponentialRampToValueAtTime(24, now + 0.75);
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.65, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
        boom.connect(bg).connect(ctx.destination);
        boom.start(now);
        boom.stop(now + 0.85);

        const blast = ctx.createBufferSource();
        blast.buffer = this.getNoiseBuffer(ctx);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2400, now);
        lp.frequency.exponentialRampToValueAtTime(180, now + 0.65);
        const blg = ctx.createGain();
        blg.gain.setValueAtTime(0.5, now);
        blg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
        blast.connect(lp).connect(blg).connect(ctx.destination);
        blast.start(now);
        blast.stop(now + 0.75);
      }
    } catch {
      // Ignore Web Audio edge errors in restricted/headless environments
    }
  }

  public speakWord(word: string, rate = 1.0): void {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(word);
      utter.lang = 'en-US';
      if (this.enVoice) utter.voice = this.enVoice;
      utter.rate = rate;
      utter.pitch = 1.02;
      utter.volume = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      // SpeechSynthesis unavailable in headless/restricted environment
    }
  }
}

export const audio = new AudioManager();
