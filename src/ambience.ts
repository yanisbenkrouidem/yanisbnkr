/**
 * Les bruits de la nature, fabriqués à la volée : rien à télécharger.
 * Seulement l'eau et le ciel : le clapotis, la pluie et le tonnerre.
 */
export type Bus = { ctx: AudioContext; out: AudioNode };
export const NATURE = ["tonnerre", "pluie", "pluie-fin"] as const;
export type Nature = (typeof NATURE)[number];
export const isNature = (name: string): name is Nature => (NATURE as readonly string[]).includes(name);

export class Ambience {
  private noise: AudioBuffer | null = null;
  private rain: { gain: GainNode; source: AudioBufferSourceNode } | null = null;
  private started = false;

  constructor(private bus: () => Bus | null) {}

  private white(ctx: AudioContext) {
    if (this.noise) return this.noise;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return (this.noise = buffer);
  }

  /** Une enveloppe : monte en `attack`, tient, redescend en `release`. */
  private env(ctx: AudioContext, at: number, peak: number, attack: number, hold: number, release: number) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + attack);
    g.gain.setValueAtTime(peak, at + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release);
    return g;
  }


  private hiss(at: number, length: number, peak: number, filter: BiquadFilterType, freq: number, q: number, out: AudioNode, ctx: AudioContext, sweep?: number) {
    const s = ctx.createBufferSource();
    s.buffer = this.white(ctx);
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, at);
    if (sweep) {
      f.frequency.exponentialRampToValueAtTime(sweep, at + length * 0.5);
      f.frequency.exponentialRampToValueAtTime(freq, at + length);
    }
    f.Q.value = q;
    const g = this.env(ctx, at, peak, length * 0.35, length * 0.2, length * 0.45);
    s.connect(f).connect(g).connect(out);
    s.start(at, Math.random());
    s.stop(at + length + 0.1);
  }

  /** Le clapotis de l'eau, tout le temps, très bas. */
  begin() {
    const bus = this.bus();
    if (!bus || this.started) return;
    this.started = true;
    const { ctx, out } = bus;
    const s = ctx.createBufferSource();
    s.buffer = this.white(ctx);
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.value = 0.035;
    // Le clapotis respire doucement.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.18;
    const depth = ctx.createGain();
    depth.gain.value = 0.015;
    lfo.connect(depth).connect(g.gain);
    s.connect(f).connect(g).connect(out);
    s.start();
    lfo.start();
  }

  play(name: Nature, level = -20) {
    const bus = this.bus();
    if (!bus) return;
    const { ctx, out } = bus;
    const v = 10 ** (level / 20);
    const at = ctx.currentTime + 0.02;
    switch (name) {
      case "tonnerre":
        this.hiss(at, 4, v * 6, "lowpass", 140, 0.7, out, ctx, 70);
        break;
      case "pluie": {
        if (this.rain) break;
        const s = ctx.createBufferSource();
        s.buffer = this.white(ctx);
        s.loop = true;
        const hi = ctx.createBiquadFilter();
        hi.type = "highpass";
        hi.frequency.value = 900;
        const lo = ctx.createBiquadFilter();
        lo.type = "lowpass";
        lo.frequency.value = 5000;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(v * 1.6, at + 3);
        s.connect(hi).connect(lo).connect(gain).connect(out);
        s.start(at);
        this.rain = { gain, source: s };
        break;
      }
      case "pluie-fin": {
        const rain = this.rain;
        if (!rain) break;
        this.rain = null;
        rain.gain.gain.cancelScheduledValues(at);
        rain.gain.gain.setValueAtTime(Math.max(rain.gain.gain.value, 0.0001), at);
        rain.gain.gain.exponentialRampToValueAtTime(0.0001, at + 4);
        rain.source.stop(at + 4.2);
        break;
      }
    }
  }
}
