import { Mesh, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene as ThreeScene, ShaderMaterial, Vector3, WebGLRenderer, WebGLRenderTarget, type Texture } from "three";
import { paperTexture } from "./brush";
import { blendMood, createUniforms, FINALE, PAINT, SCENES, setMood, type Uniforms } from "./paint";
import { damp, type Input, type Scene, type Sky } from "./scene";

/** Le fond de chaque monde : le lavis, de longues traînées de pinceau, des étoiles, des rayons venus d'en haut. */
function createBackdrop(uniforms: Uniforms) {
  const own = { uStars: { value: 0 }, uRays: { value: 0 }, uHaze: { value: 0 } };
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: { ...uniforms, ...own },
      depthTest: false,
      depthWrite: false,
      vertexShader: "void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }",
      fragmentShader: /* glsl */ `
        ${PAINT}
        uniform float uStars, uRays, uHaze;
        void main() {
          vec2 uv = gl_FragCoord.xy / uResolution;
          float aspect = uResolution.x / uResolution.y;
          vec2 s = vec2((uv.x - 0.5) * aspect, uv.y);
          vec3 c = wash(LEVEL);
          // De longues traînées de pinceau, presque de la couleur du fond.
          float hair = noise(vec2(s.x * 1.2 + s.y * 0.4, s.y * 30.0)) * 0.6 + noise(vec2(s.x * 4.0, s.y * 90.0)) * 0.4;
          float body = fbm(vec2(s.x * 0.9 + uTime * 0.008, s.y * 2.4));
          c = mix(c, uCloud, smoothstep(0.55, 0.75, body + (hair - 0.5) * 0.2) * 0.22 * uHaze);
          c = mix(c, uInk, smoothstep(0.42, 0.3, body + (hair - 0.5) * 0.2) * 0.25 * uHaze);
          if (uStars > 0.01) {
            vec2 q = s * 30.0;
            vec2 id = floor(q);
            float h = hash(id);
            vec2 o = vec2(hash(id + 3.1), hash(id + 7.7)) * 0.7 + 0.15;
            float dot = smoothstep(0.05 + h * 0.06, 0.0, distance(fract(q), o)) * step(0.66, h);
            c += dot * (0.5 + 0.5 * sin(uTime * (0.6 + h * 2.0) + h * 80.0)) * (0.75 + 0.6 * uBeat) * uStars;
          }
          if (uRays > 0.01) {
            // La lumière de la surface traverse l'eau en colonnes qui ondulent.
            float a = (uv.x - 0.5) * aspect / max(1.25 - uv.y, 0.2);
            float beam = noise(vec2(a * 6.0 + uTime * 0.15, 0.0)) * 0.7 + noise(vec2(a * 17.0 - uTime * 0.2, 3.0)) * 0.3;
            c = mix(c, uCloud, smoothstep(0.55, 0.75, beam) * smoothstep(0.0, 1.0, uv.y) * 0.4 * uRays);
          }
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, ...own };
}

/** Le voile entre deux mondes : la couleur du monde suivant se peint en travers, par longues touches. */
function createVeil(uniforms: Uniforms) {
  const amount = { value: 0 };
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: { ...uniforms, uAmount: amount },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: /* glsl */ `
        ${PAINT}
        uniform float uAmount;
        void main() {
          vec2 uv = gl_FragCoord.xy / uResolution;
          vec2 s = vec2((uv.x - 0.5) * uResolution.x / uResolution.y, uv.y - 0.5);
          float stroke = noise(vec2(s.x * 1.4 + s.y * 0.5, s.y * 24.0 - s.x * 8.0)) * 0.6 + fbm(s * 2.2 + 3.0) * 0.4;
          float a = smoothstep(stroke - 0.12, stroke + 0.12, uAmount * 1.4 - 0.2);
          gl_FragColor = vec4(mix(uInk, uMiddle, 0.35), a);
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  return { mesh, amount };
}

/** Le passage sur le papier : fibres, léger tremblement du trait, vignette et éclair blanc. */
function createPost(target: WebGLRenderTarget, paper: Texture) {
  const uniforms = {
    uImage: { value: target.texture },
    uPaper: { value: paper },
    uSize: { value: new Vector3(1, 1, 1) },
    uTime: { value: 0 },
    uFlash: { value: 0 },
  };
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform sampler2D uImage, uPaper; uniform vec3 uSize; uniform float uTime, uFlash;
        varying vec2 vUv;
        float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          vec2 px = vUv * uSize.xy / uSize.z;
          // Redessiné cinq fois par seconde, comme une animation sur papier.
          float pose = floor(uTime * 5.0) * 7.3;
          vec2 wobble = vec2(noise(px * 0.035 + pose), noise(px * 0.035 + pose + 40.0)) - 0.5;
          vec3 c = clamp(texture2D(uImage, vUv + wobble * 2.2 / uSize.xy * uSize.z).rgb, 0.0, 1.0);
          float fibre = texture2D(uPaper, px / 512.0).r * 0.65 + texture2D(uPaper, px.yx / 790.0).r * 0.35;
          vec3 soft = mix(2.0 * c * fibre + c * c * (1.0 - 2.0 * fibre), sqrt(c) * (2.0 * fibre - 1.0) + 2.0 * c * (1.0 - fibre), step(0.5, fibre));
          c = mix(c, soft, 0.8);
          vec2 v = vUv - 0.5;
          c *= 1.0 - dot(v, v) * 0.5;
          c = mix(c, vec3(1.0, 0.97, 0.9), uFlash * 0.85);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

export type Phase = "start" | "playing" | "revealed" | "leaving" | "finale";
export type SceneMaker = (uniforms: Uniforms, small: boolean) => Scene;

/** Le moteur : un rendu, six mondes et la vitrine de la fin, joués l'un après l'autre. */
export class Engine {
  readonly renderer: WebGLRenderer;
  readonly camera = new PerspectiveCamera(50, 1, 0.1, 400);
  readonly uniforms = createUniforms();
  readonly small = Math.min(innerWidth, innerHeight) < 700;
  private scene = new ThreeScene();
  private target: WebGLRenderTarget;
  private post: ReturnType<typeof createPost>;
  private postScene = new ThreeScene();
  private postCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private backdrop: ReturnType<typeof createBackdrop>;
  private veil: ReturnType<typeof createVeil>;
  private scenes: Scene[];
  private sky: Sky = { stars: 0, rays: 0, haze: 0 };
  private leaving = 0;
  private flash = 0;
  private time = 0;

  phase: Phase = "start";
  index = 0;
  onReveal: (index: number) => void = () => {};
  onEnter: (index: number) => void = () => {};

  constructor(private host: HTMLElement, makers: SceneMaker[]) {
    this.renderer = new WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.small ? 1.5 : 1.6));
    host.appendChild(this.renderer.domElement);
    this.target = new WebGLRenderTarget(1, 1, { samples: 4 });
    this.post = createPost(this.target, paperTexture());
    this.postScene.add(this.post.mesh);
    this.backdrop = createBackdrop(this.uniforms);
    this.veil = createVeil(this.uniforms);
    this.scenes = makers.map((make) => make(this.uniforms, this.small));
    this.scene.add(this.backdrop.mesh, this.veil.mesh, ...this.scenes.map((s) => s.group));
    this.show(0);
    this.resize();
    addEventListener("resize", () => this.resize());
  }

  get current() {
    return this.scenes[this.index];
  }

  private resize() {
    const w = this.host.clientWidth || innerWidth;
    const h = this.host.clientHeight || innerHeight;
    const ratio = this.renderer.getPixelRatio();
    this.renderer.setSize(w, h);
    this.target.setSize(Math.floor(w * ratio), Math.floor(h * ratio));
    this.camera.aspect = w / h;
    // Sur un écran en hauteur, on recule un peu pour garder la scène entière.
    this.camera.fov = w < h ? 66 : 50;
    this.camera.updateProjectionMatrix();
    (this.uniforms.uResolution.value as { set: (x: number, y: number) => void }).set(w * ratio, h * ratio);
    this.post.uniforms.uSize.value.set(w * ratio, h * ratio, ratio);
  }

  private show(index: number) {
    this.index = index;
    this.scenes.forEach((s, i) => (s.group.visible = i === index));
    const scene = this.scenes[index];
    scene.progress = 0;
    scene.enter(this.camera);
    if (scene.mood) blendMood(this.uniforms, scene.mood[0], scene.mood[1], scene.mood[2], 1);
    else setMood(this.uniforms, Math.min(index, FINALE), 0, 1);
    Object.assign(this.sky, scene.sky);
    this.onEnter(index);
  }

  /** Le premier clic : le premier monde commence vraiment. */
  begin() {
    if (this.phase !== "start") return;
    this.phase = this.index >= SCENES ? "finale" : "playing";
    // Pour les essais : ?net arrive sans l'éclair.
    this.flash = new URLSearchParams(location.search).has("net") ? 0 : 0.7;
  }

  /** Le lien est vu : on part vers le monde suivant. */
  next() {
    if (this.phase !== "revealed") return;
    this.phase = "leaving";
    this.leaving = 0;
  }

  /** Aller directement à un monde (6 : la fin). */
  go(index: number) {
    this.show(index);
    this.phase = index >= SCENES ? "finale" : "playing";
  }

  /** Où se trouve à l'écran, en pixels, le point `v` décalé de `dy` vers le haut. */
  screenOf(v: Vector3, dy = 0) {
    const p = v.clone();
    p.y += dy;
    p.project(this.camera);
    return { x: (p.x * 0.5 + 0.5) * this.host.clientWidth, y: (-p.y * 0.5 + 0.5) * this.host.clientHeight };
  }

  /** Le lien sous le pointeur : l'objet apparu dans un monde, ou l'un des objets de la fin. */
  linkAt(x: number, y: number): number | null {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    const radius = Math.max(80, Math.min(w, h) * 0.11);
    const gap = (v: Vector3) => {
      const p = v.clone().project(this.camera);
      return Math.hypot((p.x * 0.5 + 0.5) * w - x, (-p.y * 0.5 + 0.5) * h - y);
    };
    const near = (v: Vector3) => gap(v) < radius;
    if (this.phase === "revealed" && near(this.current.target)) return this.index;
    if (this.current.links) {
      let best: number | null = null;
      this.current.links.forEach((v, i) => {
        if (near(v) && (best === null || gap(v) < gap(this.current.links![best]))) best = i;
      });
      return best;
    }
    return null;
  }

  update(dt: number, beat: number, input: Input) {
    this.time += dt;
    const u = this.uniforms;
    u.uTime.value = this.time;
    u.uBeat.value = beat;
    const scene = this.current;
    const quiet: Input = { holding: false, x: input.x, y: input.y, swipes: 0, turn: 0 };
    scene.update(dt, this.time, beat, this.phase === "playing" ? input : quiet, this.camera);
    if (this.phase === "playing" && scene.progress >= 1) {
      scene.progress = 1;
      this.phase = "revealed";
      this.onReveal(this.index);
    }
    if (this.phase === "leaving") {
      this.leaving = Math.min(this.leaving + dt / 1.0, 1);
      scene.leave(this.leaving, this.camera);
      if (this.leaving >= 1) {
        this.show(this.index + 1);
        this.phase = this.index >= SCENES ? "finale" : "playing";
        this.veil.amount.value = 1;
      }
    }
    this.veil.amount.value = this.phase === "leaving" ? Math.max(this.veil.amount.value, (this.leaving - 0.45) / 0.55) : damp(this.veil.amount.value, 0, 4, dt);

    if (scene.mood) blendMood(u, scene.mood[0], scene.mood[1], scene.mood[2], Math.min(dt * 2, 1));
    else setMood(u, Math.min(this.index, FINALE), scene.progress, Math.min(dt * 2, 1));
    for (const key of ["stars", "rays", "haze"] as const) this.sky[key] = damp(this.sky[key], scene.sky[key], 2, dt);
    this.backdrop.uStars.value = this.sky.stars;
    this.backdrop.uRays.value = this.sky.rays;
    this.backdrop.uHaze.value = this.sky.haze;

    // L'horizon du lavis suit le regard de la caméra.
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    u.uHorizon.value = 0.5 + (0.5 * Math.tan(-this.camera.rotation.x)) / tan;
    u.uRoll.value = -this.camera.rotation.z;

    this.flash = damp(this.flash, 0, 2.4, dt);
    this.post.uniforms.uTime.value = this.time;
    this.post.uniforms.uFlash.value = this.flash;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCamera);
  }

  /** Un éclair blanc, sur un temps fort. */
  strike(amount = 0.8) {
    this.flash = Math.max(this.flash, amount);
  }
}
