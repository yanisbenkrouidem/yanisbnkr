/**
 * Le son : « Sure Thing » en version instrumentale tout du long, et quelques bruits peints à la main par-dessus.
 * Un analyseur écoute les basses : le battement fait respirer les lumières du monde.
 */
/** Le beat de l'instru entre à 23,9 s : on démarre un peu avant, pour qu'il tombe sur le titre. */
export const DROP = 23.9;
const LOOP_FROM = 23.9;
/** La musique reste en fond : les voix et l'eau passent devant. */
const MUSIC = 0.42;

/** Les cris de joie viennent de Nihel : des « wouhou » et des « waouh » quand le poisson saute. */
export type Fx = "eclosion" | "etincelles" | "passage" | "plouf" | "fiou1" | "fiou2" | "fiou3" | "coeur" | "montee" | "ailes" | "fee" | "bourrasque" | `cri${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7}`;
const FX: Fx[] = ["eclosion", "etincelles", "passage", "plouf", "fiou1", "fiou2", "fiou3", "coeur", "montee", "ailes", "fee", "bourrasque", "cri0", "cri1", "cri2", "cri3", "cri4", "cri5", "cri6", "cri7"];

export class Sound {
  private ctx: AudioContext | null = null;
  private music = new Audio("/sure-thing.mp3");
  private master: GainNode | null = null;
  /** Le volume de la musique seule : elle reste discrète, et s'efface quand une voix crie. */
  private musicLevel: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private bins = new Uint8Array(0);
  private buffers = new Map<Fx, AudioBuffer>();
  private average = 0;
  /** Le battement, de 0 à 1. */
  beat = 0;
  muted = false;

  constructor() {
    this.music.preload = "auto";
    this.music.crossOrigin = "anonymous";
    this.music.addEventListener("ended", () => {
      this.music.currentTime = LOOP_FROM;
      void this.music.play().catch(() => {});
    });
  }

  /** Dès l'arrivée. Si le navigateur bloque le son, `unlock` le relance au premier geste. `from` : où commencer dans le morceau. */
  start(from: number) {
    if (this.ctx) return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    // La musique entre en fondu.
    this.master.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.master.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 4.5);
    this.master.connect(ctx.destination);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.55;
    this.bins = new Uint8Array(this.analyser.frequencyBinCount);
    const source = ctx.createMediaElementSource(this.music);
    const level = ctx.createGain();
    level.gain.value = MUSIC;
    this.musicLevel = level;
    source.connect(this.analyser);
    source.connect(level).connect(this.master);
    this.music.currentTime = from;
    void this.music.play().catch(() => {});
    for (const name of FX) {
      fetch(`/sons/${name}.mp3`)
        .then((r) => r.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => this.buffers.set(name, buffer))
        .catch(() => {});
    }
  }

  /** Pour les bruits de la nature : le contexte et la sortie. */
  get bus() {
    return this.ctx && this.master ? { ctx: this.ctx, out: this.master as AudioNode } : null;
  }

  /** Le son joue vraiment : le navigateur l'a laissé partir. */
  get playing() {
    return !this.music.paused && this.ctx?.state === "running";
  }

  /** Le navigateur peut bloquer le son tant qu'on n'a rien touché : au premier geste, on relance tout. */
  unlock() {
    if (!this.ctx || document.hidden) return;
    void this.ctx.resume();
    if (this.music.paused) void this.music.play().catch(() => {});
  }

  /** Reprendre le morceau à `from`, avec le fondu d'entrée : pour que le beat tombe juste après l'entrée. */
  restart(from: number) {
    const { ctx, master } = this;
    if (!ctx || !master) return;
    this.music.currentTime = from;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(this.muted ? 0.0001 : 1, now + 2.5);
  }

  /** La musique se pousse le temps d'une voix, puis revient. */
  duck(seconds: number) {
    const { ctx, musicLevel } = this;
    if (!ctx || !musicLevel) return;
    const now = ctx.currentTime;
    musicLevel.gain.cancelScheduledValues(now);
    musicLevel.gain.setTargetAtTime(MUSIC * 0.3, now, 0.08);
    musicLevel.gain.setTargetAtTime(MUSIC, now + seconds, 0.4);
  }

  /** Où en est le morceau, en secondes. */
  get time() {
    return this.music.currentTime;
  }

  play(name: Fx, { level = -18, delay = 0, rate = 1 } = {}) {
    const { ctx, master } = this;
    const buffer = this.buffers.get(name);
    if (!ctx || !master || !buffer) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gain = ctx.createGain();
    gain.gain.value = 10 ** (level / 20);
    source.connect(gain).connect(master);
    source.start(ctx.currentTime + delay);
  }

  toggle() {
    this.muted = !this.muted;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.08);
    return this.muted;
  }

  /** Quand l'onglet est caché, tout se tait. */
  pause(hidden: boolean) {
    if (!this.ctx) return;
    if (hidden) {
      this.music.pause();
      void this.ctx.suspend();
    } else {
      void this.ctx.resume();
      void this.music.play().catch(() => {});
    }
  }

  /** À chaque image : l'énergie des basses, comparée à sa moyenne récente. */
  update(dt: number) {
    const { analyser } = this;
    if (!analyser) return 0;
    analyser.getByteFrequencyData(this.bins);
    // Les premières cases couvrent 0 à 150 Hz environ : la grosse caisse et la basse.
    let energy = 0;
    for (let i = 1; i < 8; i++) energy += this.bins[i];
    energy /= 7 * 255;
    this.average += (energy - this.average) * Math.min(dt * 1.5, 1);
    const hit = Math.min(Math.max((energy - this.average * 1.05) / Math.max(this.average * 0.35, 0.02), 0), 1);
    // Monte d'un coup, redescend doucement.
    this.beat = hit > this.beat ? hit : Math.max(this.beat - dt * 2.6, 0);
    return this.beat;
  }
}
