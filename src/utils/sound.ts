class CyberSoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = false;

  private ensureContext() {
    if (!this.enabled) return null;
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

  playTone(freq: number, duration = 0.08, type: OscillatorType = 'sine', volume = 0.04) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  click() {
    this.playTone(680, 0.05, 'triangle', 0.03);
  }

  selectNode() {
    this.playTone(520, 0.06, 'sine', 0.04);
    setTimeout(() => this.playTone(880, 0.09, 'sine', 0.03), 45);
  }

  alert() {
    this.playTone(220, 0.14, 'sawtooth', 0.035);
    setTimeout(() => this.playTone(180, 0.18, 'sawtooth', 0.03), 120);
  }
}

export const cyberSound = new CyberSoundEngine();
