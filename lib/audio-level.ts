"use client";

/** Mide el volumen de la voz/música del video para mover las bocas al ritmo. */
export class AudioLevel {
  ctx: AudioContext;
  analyser: AnalyserNode;
  data: Uint8Array<ArrayBuffer>;
  peak = 0.05;
  smooth = 0;
  constructor(ctx: AudioContext, el: HTMLMediaElement) {
    this.ctx = ctx;
    const src = ctx.createMediaElementSource(el);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.5;
    src.connect(this.analyser);
    this.analyser.connect(ctx.destination);
    this.data = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
  }
  /** Devuelve 0–1. Banda de voz (≈150–3000 Hz), normalizada contra el pico reciente. */
  level() {
    this.analyser.getByteFrequencyData(this.data);
    const hz = this.ctx.sampleRate / this.analyser.fftSize;
    const a = Math.floor(150 / hz), b = Math.ceil(3000 / hz);
    let sum = 0;
    for (let i = a; i < b; i++) sum += this.data[i];
    const v = sum / ((b - a) * 255);
    this.peak = Math.max(v, this.peak * 0.995, 0.05);
    const n = Math.max(0, (v / this.peak - 0.35) / 0.65);
    this.smooth += (n - this.smooth) * (n > this.smooth ? 0.22 : 0.1); // boca suave, sin aleteo
    return this.smooth;
  }
}

/** Ritmo de respaldo cuando no hay audio (o para Nachito): pulso a ~112 BPM. */
export function beatPulse(t: number, bpm = 112, phase = 0) {
  const x = (t * bpm) / 60 + phase;
  return Math.pow(Math.max(0, Math.sin(x * Math.PI * 2)), 2);
}
