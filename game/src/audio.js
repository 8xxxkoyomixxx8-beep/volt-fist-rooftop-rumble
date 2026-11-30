// Synthesized sound effects: no audio files, everything is an oscillator or
// a burst of filtered noise shaped by an envelope. The context is created
// lazily and resumed on the first key press or click, as browsers require a
// gesture before they let a page make noise.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
  }

  unlock() {
    if (this.ctx === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freqFrom, freqTo, seconds, type, volume) {
    if (this.ctx === null) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + seconds);
  }

  noise(seconds, volume, filterFreq) {
    if (this.ctx === null) return;
    const t = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t);
  }

  swing(heavy) {
    this.noise(heavy ? 0.16 : 0.09, heavy ? 0.5 : 0.3, heavy ? 700 : 1400);
  }

  hit(heavy) {
    this.noise(heavy ? 0.22 : 0.12, 0.9, heavy ? 300 : 500);
    this.tone(heavy ? 160 : 220, 40, heavy ? 0.22 : 0.13, 'square', 0.5);
  }

  block() {
    this.tone(880, 660, 0.07, 'triangle', 0.4);
    this.noise(0.05, 0.25, 2400);
  }

  jump() {
    this.tone(280, 560, 0.12, 'sine', 0.25);
  }

  ko() {
    this.noise(0.5, 1.0, 200);
    this.tone(320, 30, 0.6, 'sawtooth', 0.6);
  }

  bell(times) {
    for (let i = 0; i < times; i++) {
      setTimeout(() => this.tone(1244, 1240, 0.35, 'sine', 0.5), i * 220);
    }
  }
}
