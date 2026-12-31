import { BackSide, BoxGeometry, Color, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3, Vector4, type PerspectiveCamera } from "three";
import { canvasPlane, canvasTexture, dab, fill, inside, line } from "../art";
import { PAINT, type Uniforms } from "../paint";
import { clamp, damp, type Scene } from "../scene";
import { createFall } from "./fall";
import { fx, riverArt } from "./riverArt";
import { t } from "../../content";

/**
 * La rivière vivante. Les six logos flottent sur l'eau, notre poisson doré saute de l'un à l'autre,
 * et tout autour la journée passe : le soleil se couche derrière les collines, la lune se lève,
 * les canards traversent, la grenouille coasse, le héron pêche, il pleut, il vente, les étoiles filent.
 */

type Plane = ReturnType<typeof canvasPlane>;
const uniformsOf = (p: Plane) => (p.mesh.material as ShaderMaterial).uniforms;
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const strike = (amount: number) => dispatchEvent(new CustomEvent("strike", { detail: amount }));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** La journée : une palette par moment, et combien il fait nuit. Un moment dure SEG secondes. */
const SEG = 8;
const DAY = [
  { palette: 4, night: 0.35 }, // l'aube rouge
  { palette: 14, night: 0 }, // le matin
  { palette: 15, night: 0 }, // le plein jour
  { palette: 15, night: 0 },
  { palette: 12, night: 0 }, // la lumière dorée
  { palette: 0, night: 0.05 }, // le couchant
  { palette: 1, night: 0.2 },
  { palette: 8, night: 0.55 }, // le crépuscule violet
  { palette: 10, night: 0.9 }, // la nuit bleue
  { palette: 2, night: 1 }, // minuit
  { palette: 11, night: 0.9 },
  { palette: 5, night: 0.5 }, // avant l'aube
];
/** On arrive dans la lumière dorée : le couchant et la nuit suivent vite. */
const ARRIVAL = 4;

const BRAND = [
  ["#feda75", "#fa7e1e", "#d62976", "#962fbf", "#4f5bd5"],
  ["#25f4ee", "#fe2c55", "#ffffff"],
  ["#ff1a1a", "#ff5a2a", "#ffd0a0"],
  ["#9146ff", "#ffffff", "#bf94ff"],
  ["#ffffff", "#d8d8d8", "#9a9a9a"],
  ["#5865f2", "#ffffff", "#eb459e"],
  ["#4687ff", "#ffffff", "#9cc8ff"],
];

/** Les toiles propres à la scène de vie, peintes une fois. */
let painted: ReturnType<typeof paintLife> | null = null;
function paintLife() {
  return {
    willow: canvasTexture(1024, 1024, 701, (b) => {
      const { ctx } = b;
      line(b, [[520, 1024], [505, 760], [530, 520], [500, 380]], 60, "#140c08", "#3a2618");
      line(b, [[515, 600], [380, 470], [300, 420]], 26, "#140c08", "#3a2618");
      line(b, [[525, 560], [660, 450], [760, 420]], 26, "#140c08", "#3a2618");
      for (let i = 0; i < 34; i++) dab(b, 220 + b.r() * 600, 220 + b.r() * 220, 70 + b.r() * 70, 50 + b.r() * 50, "#0c1a0e", "#2a4a22");
      const greens = ["#0e1e10", "#1a3418", "#28482a", "#3a5a2a", "#4a6a30"];
      for (let i = 0; i < 260; i++) {
        const a = Math.PI * (0.1 + b.r() * 0.8);
        const x = 512 - Math.cos(a) * (180 + b.r() * 250);
        const y = 400 - Math.sin(a) * (120 + b.r() * 160);
        const len = 260 + b.r() * 480;
        ctx.strokeStyle = greens[Math.floor(b.r() * greens.length)];
        ctx.lineWidth = 2 + b.r() * 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + (x - 512) * 0.25, y + len * 0.4, x + (x - 512) * 0.15 + (b.r() - 0.5) * 30, y + len);
        ctx.stroke();
      }
    }),
    trees: canvasTexture(2048, 512, 702, (b) => {
      // Une lisière d'arbres : troncs fins, feuillages faits de petites touches.
      for (let i = 0; i < 46; i++) {
        const x = b.r() * 2048;
        const h = 200 + b.r() * 280;
        line(b, [[x, 512], [x + (b.r() - 0.5) * 16, 512 - h * 0.55]], 8, "#0a0806", "#1e1610");
        const w = 40 + b.r() * 50;
        for (let k = 0; k < 16; k++) dab(b, x + (b.r() - 0.5) * w * 2, 512 - h + b.r() * h * 0.55, 14 + b.r() * 18, 12 + b.r() * 14, "#0c160e", "#2a4422");
      }
    }),
    cloud: canvasTexture(512, 256, 703, (b) => {
      for (let i = 0; i < 14; i++) dab(b, 110 + b.r() * 290, 120 + b.r() * 60, 50 + b.r() * 60, 34 + b.r() * 34, "#c8c4c8", "#ffffff", { light: [0.4, 1] });
      fill(b, 80, 170, 350, 40, "#b8b4bc", "#e8e4e8", { angle: 0 });
    }),
    duck: canvasTexture(256, 192, 704, (b) => {
      const body = new Path2D();
      body.ellipse(120, 130, 90, 42, 0, 0, Math.PI * 2);
      inside(b, body, () => {
        fill(b, 20, 80, 200, 100, "#4a3020", "#8a6040", { angle: 0.1 });
        fill(b, 30, 140, 180, 40, "#c8b898", "#e8dcc0", { angle: 0, light: [0.5, 1] });
      });
      line(b, [[60, 110], [130, 102], [170, 112]], 12, "#1a2a4a", "#3a5a9a");
      dab(b, 196, 76, 32, 28, "#0a3a1a", "#1a6a34");
      line(b, [[184, 100], [196, 104]], 8, "#e8e8e0", "#ffffff");
      fill(b, 220, 76, 30, 14, "#d88a10", "#ffb030", { angle: 0 });
      dab(b, 204, 70, 4, 4, "#000000", "#202020");
    }),
    frog: canvasTexture(256, 192, 705, (b) => {
      dab(b, 120, 120, 70, 44, "#1a4a14", "#4a8a2a");
      dab(b, 120, 140, 54, 22, "#8aa84a", "#c8d88a", { light: [0.5, 1] });
      line(b, [[70, 150], [40, 170], [70, 180]], 16, "#1a4a14", "#3a7a24");
      line(b, [[170, 150], [200, 170], [172, 180]], 16, "#1a4a14", "#3a7a24");
      for (const x of [94, 146]) {
        dab(b, x, 84, 18, 18, "#1a4a14", "#4a8a2a");
        dab(b, x, 82, 10, 10, "#e8d040", "#fff080");
        dab(b, x, 82, 4, 6, "#000000", "#101010");
      }
    }),
    throat: canvasTexture(64, 64, 706, (b) => dab(b, 32, 32, 28, 22, "#c8d88a", "#f0f4c0")),
    pad: canvasTexture(512, 192, 707, (b) => {
      const p = new Path2D("M256 96 L470 70 C500 110 440 160 256 168 C80 164 10 120 40 80 C90 40 220 36 256 60 Z");
      inside(b, p, () => fill(b, 0, 30, 512, 150, "#0e3a1a", "#3a7a34", { angle: 0.2 }));
    }),
    heron: canvasTexture(256, 512, 708, (b) => {
      line(b, [[120, 512], [124, 330]], 6, "#2a2420", "#4a3a30");
      line(b, [[140, 512], [138, 330]], 6, "#2a2420", "#4a3a30");
      const body = new Path2D();
      body.ellipse(130, 290, 70, 46, -0.3, 0, Math.PI * 2);
      inside(b, body, () => fill(b, 50, 230, 170, 110, "#6a7480", "#b8c0c8", { angle: -0.3 }));
      line(b, [[170, 260], [190, 200], [160, 150], [175, 100]], 14, "#a8b0b8", "#e0e4e8");
      dab(b, 180, 92, 20, 16, "#c8ccd0", "#f0f2f4");
      line(b, [[196, 94], [250, 104]], 7, "#c89820", "#f0c040");
      line(b, [[170, 84], [130, 74]], 4, "#101010", "#303030");
    }),
    dragonfly: canvasTexture(128, 64, 709, (b) => {
      dab(b, 50, 22, 26, 10, "#c8e8ff", "#ffffff", { light: [0.6, 1] });
      dab(b, 78, 22, 26, 10, "#c8e8ff", "#ffffff", { light: [0.6, 1] });
      line(b, [[20, 34], [110, 34]], 7, "#0a4a8a", "#2aa0e0");
      dab(b, 112, 34, 7, 7, "#0a3a6a", "#2a80c0");
    }),
    rainbow: canvasTexture(1024, 512, 710, ({ ctx }) => {
      const colors = ["#ff4a4a", "#ff9a3a", "#ffe04a", "#5ad05a", "#4aa0ff", "#8a5aff"];
      ctx.filter = "blur(6px)";
      colors.forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.arc(512, 512, 470 - i * 15, Math.PI, 0);
        ctx.stroke();
      });
    }),
    leaf: canvasTexture(64, 32, 711, (b) => dab(b, 32, 16, 24, 9, "#3a5a1a", "#8aaa3a")),
    bolt: canvasTexture(256, 1024, 715, ({ ctx }) => {
      const pts: [number, number][] = [[128, 0]];
      for (let y = 60; y < 1024; y += 50 + Math.random() * 40) pts.push([128 + (Math.random() - 0.5) * 120, y]);
      for (const [w, c, blur] of [[26, "#8ab8ff", 18], [10, "#e8f2ff", 4], [4, "#ffffff", 0]] as const) {
        ctx.filter = `blur(${blur}px)`;
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.lineJoin = "round";
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
    }),
    branch: canvasTexture(512, 256, 716, (b) => {
      line(b, [[20, 140], [200, 120], [380, 132], [500, 110]], 14, "#1a100a", "#4a3220");
      line(b, [[200, 120], [280, 60]], 8, "#1a100a", "#4a3220");
      for (let i = 0; i < 40; i++) {
        const x = 40 + b.r() * 440;
        line(b, [[x, 120 + (b.r() - 0.5) * 30], [x + (b.r() - 0.5) * 40, 170 + b.r() * 80]], 3 + b.r() * 3, "#1a3418", "#4a6a30");
      }
    }),
    kingfisher: canvasTexture(256, 128, 712, (b) => {
      dab(b, 120, 70, 62, 30, "#0a5a9a", "#2ab0f0");
      dab(b, 120, 86, 48, 16, "#d8641a", "#ff9a3a", { light: [0.5, 1] });
      dab(b, 178, 56, 26, 24, "#0a4a8a", "#2aa0e0");
      line(b, [[196, 56], [246, 62]], 8, "#1a1a1a", "#3a3a3a");
      dab(b, 186, 50, 4, 4, "#000000", "#101010");
      line(b, [[64, 70], [20, 64]], 12, "#08406a", "#1a80c0");
      line(b, [[100, 58], [150, 50]], 10, "#2ad0ff", "#8af0ff");
    }),
    log: canvasTexture(512, 128, 713, (b) => {
      line(b, [[24, 76], [488, 70]], 52, "#2a1a10", "#6a4a2a");
      line(b, [[60, 62], [440, 56]], 6, "#4a3018", "#8a6a40");
      dab(b, 488, 70, 22, 26, "#5a3a20", "#a07a50");
      dab(b, 488, 70, 10, 12, "#3a2414", "#6a4a2a");
    }),
    turtle: canvasTexture(256, 160, 714, (b) => {
      line(b, [[60, 140], [44, 152]], 14, "#3a5a2a", "#6a8a4a");
      line(b, [[190, 140], [206, 152]], 14, "#3a5a2a", "#6a8a4a");
      dab(b, 214, 110, 26, 20, "#3a5a2a", "#7a9a5a");
      dab(b, 222, 104, 4, 4, "#000000", "#101010");
      const shell = new Path2D();
      shell.ellipse(126, 120, 88, 58, 0, Math.PI, 0);
      shell.closePath();
      inside(b, shell, () => {
        fill(b, 30, 60, 200, 70, "#2a3a1a", "#5a7a3a", { angle: -0.4 });
        for (let i = 0; i < 7; i++) dab(b, 70 + i * 19, 96 + (i % 2) * 12, 12, 10, "#6a8a3a", "#a0b860");
      });
      line(b, [[40, 122], [212, 122]], 8, "#c8b070", "#e8d898");
    }),
    boat: canvasTexture(512, 512, 717, (b) => {
      const sail = new Path2D();
      sail.moveTo(266, 60);
      sail.quadraticCurveTo(360, 200, 430, 360);
      sail.lineTo(266, 360);
      sail.closePath();
      inside(b, sail, () => {
        fill(b, 266, 60, 170, 300, "#e8d4bc", "#fff1e2", { angle: 0.3 });
        fill(b, 266, 270, 170, 36, "#ff7a4a", "#ffc07a");
      });
      const jib = new Path2D();
      jib.moveTo(248, 110);
      jib.lineTo(248, 360);
      jib.quadraticCurveTo(180, 300, 136, 360);
      jib.closePath();
      inside(b, jib, () => fill(b, 130, 110, 120, 250, "#d8c0aa", "#f4e6d4", { angle: -0.3 }));
      line(b, [[257, 36], [257, 384]], 9, "#3a2414", "#6a4a2a");
      const flag = new Path2D();
      flag.moveTo(262, 36);
      flag.lineTo(326, 50);
      flag.lineTo(262, 66);
      flag.closePath();
      inside(b, flag, () => fill(b, 262, 36, 64, 30, "#c83a3a", "#ff7a4a"));
      const hull = new Path2D();
      hull.moveTo(62, 378);
      hull.lineTo(456, 378);
      hull.quadraticCurveTo(436, 452, 372, 466);
      hull.lineTo(150, 466);
      hull.quadraticCurveTo(92, 452, 62, 378);
      hull.closePath();
      inside(b, hull, () => {
        fill(b, 62, 378, 394, 88, "#2a120c", "#8a4a2a", { angle: Math.PI / 2 });
        line(b, [[70, 394], [452, 394]], 10, "#ffc07a", "#fff1e2");
      });
    }),
  };
}

export function life(uniforms: Uniforms): Scene {
  const art = riverArt();
  const own = (painted ??= paintLife());
  const group = new Group();
  /** Tout ce qui doit s'assombrir la nuit. */
  const dimmed: { p: Plane; depth: number }[] = [];
  const dim = (p: Plane, depth = 1) => {
    dimmed.push({ p, depth });
    return p;
  };

  // L'eau : le ciel s'y reflète, le courant la peigne, les ronds s'y étalent.
  const ripples = Array.from({ length: 18 }, () => new Vector4(0, 0, -99, 0));
  let nextRipple = 0;
  const fish = { value: new Vector4(0, 0, 1, 1) };
  /** Le bout du monde : loin à droite d'habitude, il ne se montre que pour le voyage. */
  const edge = { value: 999 };
  const ripple = (x: number, z: number, size: number) => {
    ripples[nextRipple].set(x, z, uniforms.uTime.value as number, size);
    nextRipple = (nextRipple + 1) % ripples.length;
  };
  const water = new Mesh(
    new PlaneGeometry(110, 50).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms: { ...uniforms, uRip: { value: ripples }, uFish: fish, uEdge: edge },
      vertexShader: /* glsl */ `
        varying vec3 vW; varying float vDist;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vW = w.xyz;
          vec4 mv = viewMatrix * w;
          vDist = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        ${PAINT}
        uniform vec4 uRip[18]; uniform vec4 uFish; uniform float uEdge;
        varying vec3 vW; varying float vDist;
        void main() {
          float far = smoothstep(4.0, 30.0, vDist);
          vec3 deep = mix(uGround, uMiddle, 0.3);
          vec3 c = mix(deep, mix(uMiddle, uTop, 0.25) * 0.85, far);
          vec2 q = vec2(vW.x * 0.3 - uTime * 0.5, vW.z * 2.6);
          float s = fbm(q + fbm(q * 0.6) * 1.5);
          float streak = smoothstep(0.52, 0.8, fbm(vec2(vW.x * 0.1 - uTime * 0.3, vW.z * 5.0 + s * 2.0)));
          c = mix(c, c * 0.7, smoothstep(0.4, 0.2, s) * 0.6);
          float ring = 0.0;
          for (int i = 0; i < 18; i++) {
            vec4 r = uRip[i];
            float age = uTime - r.z;
            if (age < 0.0 || age > 3.5) continue;
            float d = length((vW.xz - r.xy) * vec2(1.0, 1.4));
            float front = age * 2.0 * r.w;
            ring += smoothstep(0.09, 0.0, abs(d - front)) * exp(-age * 1.2) * r.w;
            ring += smoothstep(0.07, 0.0, abs(d - front * 0.55)) * exp(-age * 1.5) * r.w * 0.6;
          }
          float path = exp(-abs(vW.x) * 0.22) * far;
          float glint = step(0.8 - path * 0.3, noise(vec2(vW.x * 2.5 - uTime * 0.7, vW.z * 10.0)));
          c += uCloud * (streak * 0.16 + glint * path * 0.45 + min(ring, 1.2) * 0.5) * (0.85 + uBeat * 0.35);
          vec2 p = vW.xz - uFish.xy;
          p.x *= uFish.z;
          float body = smoothstep(1.0, 0.5, length(vec2(p.x / 1.05, p.y / 0.6)));
          float tail = step(-1.35, p.x) * step(p.x, -0.65) * smoothstep(0.04, 0.0, abs(p.y) - (-p.x - 0.65) * 0.55);
          c = mix(c, mix(c * 0.35, vec3(1.0, 0.6, 0.2) * 0.8, 0.55 + uBeat * 0.2), max(body, tail) * uFish.w * 0.85);
          if (vW.x > uEdge) discard;
          float lip = smoothstep(uEdge - 1.4, uEdge, vW.x);
          c = mix(c, uCloud * 1.05, lip * lip * 0.7);
          c = mix(c, wash(LEVEL), smoothstep(24.0, 48.0, vDist));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  water.position.z = -12;
  group.add(water);

  // Le voyage vers la face cachée : un voilier descend la rivière, la caméra le suit, et la rivière tombe dans le vide.
  const EDGE = 15;
  const curtain = new Mesh(
    new PlaneGeometry(50, 18).rotateY(-Math.PI / 2),
    new ShaderMaterial({
      uniforms: { ...uniforms, uShow: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying float vDist;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vDist = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        ${PAINT}
        uniform float uShow;
        varying vec2 vUv; varying float vDist;
        void main() {
          // L'eau tombe en filets, et se perd en brume plus bas.
          float n = noise(vec2(vUv.x * 90.0, vUv.y * 3.0 + uTime * 3.2)) * 0.6 + noise(vec2(vUv.x * 240.0, vUv.y * 8.0 + uTime * 5.5)) * 0.4;
          float thread = smoothstep(0.55, 0.85, n);
          vec3 c = mix(mix(uGround, uMiddle, 0.3) * 0.8, uCloud, thread * 0.8 + smoothstep(0.9, 1.0, vUv.y) * 0.5);
          float a = smoothstep(0.1, 0.85, vUv.y) * (0.2 + thread * 0.7) * smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x) * uShow;
          c = mix(c, wash(LEVEL), smoothstep(24.0, 48.0, vDist));
          gl_FragColor = vec4(c, a);
        }`,
    }),
  );
  curtain.position.set(EDGE, -9, -12);
  curtain.visible = false;
  curtain.frustumCulled = false;
  const curtainShow = (curtain.material as ShaderMaterial).uniforms.uShow;
  const mist = canvasPlane(uniforms, art.orb, 5, 2.4, { light: true, color: "#ffd0a0" });
  mist.mesh.position.set(EDGE + 0.2, 0.25, 4.5);
  (mist.mesh.material as ShaderMaterial).depthTest = false;
  mist.uAlpha.value = 0;
  const boat = dim(canvasPlane(uniforms, own.boat, 2.8, 2.8, { anchor: 0 }), 0.6);
  boat.mesh.visible = false;
  // Le gouffre sous le bout du monde : une nuit violette pleine d'étoiles, où l'on tombe.
  const abyss = new Mesh(
    new BoxGeometry(140, 120, 120),
    new ShaderMaterial({
      uniforms: { uTime: uniforms.uTime },
      // Vue de l'intérieur seulement : depuis la rive, on voit le fond à travers le bord.
      side: BackSide,
      vertexShader: /* glsl */ `
        varying vec3 vW; varying vec3 vN;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vW = w.xyz;
          vN = normal;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vW; varying vec3 vN;
        float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        void main() {
          vec2 q = abs(vN.y) > 0.5 ? vW.xz : abs(vN.x) > 0.5 ? vW.zy : vW.xy;
          float deep = smoothstep(-1.0, -40.0, vW.y);
          vec3 c = mix(vec3(0.29, 0.1, 0.29), vec3(0.04, 0.016, 0.08), deep);
          c = mix(c, vec3(0.16, 0.055, 0.24), smoothstep(0.0, -12.0, vW.y) * (1.0 - deep));
          vec2 cell = floor(q * 1.6);
          float st = step(0.985, h(cell)) * smoothstep(0.35, 0.0, length(fract(q * 1.6) - 0.5));
          c += vec3(1.0, 0.945, 0.886) * st * (0.4 + 0.6 * h(cell + 7.0)) * smoothstep(-2.0, -10.0, vW.y);
          c += vec3(1.0, 0.75, 0.48) * 0.25 * exp(-(vW.x - ${EDGE.toFixed(1)}) * 0.25) * smoothstep(-25.0, 0.0, vW.y);
          // La falaise sous le bord : de la roche sombre, et l'eau qui tombe en filets.
          if (vN.x < -0.5) {
            float col = floor(vW.z * 3.0);
            float thin = smoothstep(0.22, 0.0, abs(fract(vW.z * 3.0) - 0.5));
            float speed = 4.0 + h(vec2(col, 3.0)) * 5.0;
            float run = fract(vW.y * 0.08 + uTime * speed * 0.08 + h(vec2(col, 9.0)));
            float threadW = thin * step(0.6, h(vec2(col, 1.0))) * smoothstep(0.0, 0.6, run) * smoothstep(1.0, 0.85, run);
            vec3 rock = mix(vec3(0.1, 0.04, 0.12), vec3(0.2, 0.08, 0.2), smoothstep(-30.0, 0.0, vW.y));
            c = mix(rock, vec3(1.0, 0.86, 0.72), threadW * 0.4 * smoothstep(-40.0, -1.0, vW.y));
          }
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  abyss.position.set(EDGE + 70.05, -60.1, -30);
  abyss.visible = false;
  abyss.frustumCulled = false;
  // La chute elle-même : un écran de vitesse, avec les étoiles et le vent.
  const speed = createFall(uniforms);
  group.add(curtain, mist.mesh, boat.mesh, abyss, speed.mesh);
  const voyage = { t: -1, start: 0, x: 0, sent: false, wake: 0, camX: 0, ready: false };
  // Pour les essais : ?voyage=2.5 fige le voyage à cet instant.
  const frozen = Number(new URLSearchParams(location.search).get("voyage")) || 0;
  addEventListener("voyage", () => {
    if (voyage.t >= 0) return;
    voyage.t = 0;
    voyage.ready = false;
    voyage.sent = false;
    voyage.wake = 0;
    edge.value = EDGE;
    curtain.visible = true;
    abyss.visible = true;
    boat.mesh.visible = true;
    fx("fee", -20);
  });

  // Le ciel : soleil, lune, nuages, arc-en-ciel.
  const sun = canvasPlane(uniforms, art.orb, 18, 18, { light: true, color: "#ffb070" });
  const moon = canvasPlane(uniforms, art.orb, 11, 11, { light: true, color: "#dfe8ff" });
  const rainbow = canvasPlane(uniforms, own.rainbow, 90, 45, { light: true, anchor: 0 });
  rainbow.mesh.position.set(8, -4, -60);
  rainbow.uAlpha.value = 0;
  group.add(sun.mesh, moon.mesh, rainbow.mesh);
  const clouds = Array.from({ length: 6 }, (_, i) => {
    const c = dim(canvasPlane(uniforms, own.cloud, rand(12, 20), rand(5, 8), { fog: [80, 200] }), 0.8);
    c.mesh.position.set(-50 + i * 19 + rand(-4, 4), rand(13, 22), rand(-62, -52));
    c.uAlpha.value = 0.75;
    group.add(c.mesh);
    return c;
  });

  // Le paysage, du plus loin au plus près.
  const hills = canvasPlane(uniforms, art.hills, 170, 16, { anchor: 0, fog: [20, 70] });
  hills.mesh.position.set(0, -1, -48);
  const trees = dim(canvasPlane(uniforms, own.trees, 90, 5.5, { anchor: 0, fog: [14, 45], sway: 0.05 }));
  trees.mesh.position.set(0, -0.6, -17);
  const bank = dim(canvasPlane(uniforms, art.bank, 80, 4.2, { anchor: 0, fog: [12, 40], sway: 0.06 }));
  bank.mesh.position.set(0, -0.5, -14);
  const reeds = dim(canvasPlane(uniforms, art.reeds, 70, 3.4, { anchor: 0, fog: [10, 36], sway: 0.18 }));
  reeds.mesh.position.set(3, -0.2, -10.5);
  const willows = [0, 1].map(() => dim(canvasPlane(uniforms, own.willow, 11, 11, { anchor: 0, sway: 0.35 })));
  const near = dim(canvasPlane(uniforms, art.near, 34, 1.05, { anchor: 0, sway: 0.08 }));
  group.add(hills.mesh, trees.mesh, bank.mesh, reeds.mesh, near.mesh, ...willows.map((w) => w.mesh));
  const swaying = [trees, bank, reeds, near, ...willows].map((p) => ({ p, base: uniformsOf(p).uSway.value as number }));

  // Les nénuphars et la grenouille.
  const pads = [0, 1, 2].map(() => dim(canvasPlane(uniforms, own.pad, 1.6, 0.6, { anchor: 0.3 })));
  const frog = dim(canvasPlane(uniforms, own.frog, 1, 0.75, { anchor: 0 }));
  const throat = dim(canvasPlane(uniforms, own.throat, 0.3, 0.26));
  group.add(...pads.map((p) => p.mesh), frog.mesh, throat.mesh);

  // Le héron, les canards, les libellules.
  const heron = dim(canvasPlane(uniforms, own.heron, 1.5, 3, { anchor: 0 }));
  const ducks = [1, 0.6, 0.55, 0.5].map(() => dim(canvasPlane(uniforms, own.duck, 1.1, 0.82, { anchor: 0.3 })));
  const flies = [0, 1].map(() => canvasPlane(uniforms, own.dragonfly, 0.5, 0.25));
  group.add(heron.mesh, ...ducks.map((d) => d.mesh), ...flies.map((f) => f.mesh));
  const king = canvasPlane(uniforms, own.kingfisher, 0.9, 0.45);
  king.mesh.visible = false;
  const log = dim(canvasPlane(uniforms, own.log, 2.6, 0.66, { anchor: 0.4 }));
  const turtle = dim(canvasPlane(uniforms, own.turtle, 0.8, 0.5, { anchor: 0 }));
  log.mesh.visible = turtle.mesh.visible = false;
  group.add(king.mesh, log.mesh, turtle.mesh);

  // La météo : les éclairs, les branches arrachées, la trombe d'eau.
  const bolts = [0, 1].map(() => {
    const p = canvasPlane(uniforms, own.bolt, 4, 30, { light: true, color: "#ffffff", anchor: 0 });
    p.mesh.visible = false;
    group.add(p.mesh);
    return { p, t: -1 };
  });
  const branches = [0, 1, 2].map(() => {
    const p = dim(canvasPlane(uniforms, own.branch, 2.2, 1.1));
    p.mesh.visible = false;
    group.add(p.mesh);
    return { p, t: -1, v: new Vector3(), spin: 0, floating: false };
  });
  const spout = dim(canvasPlane(uniforms, art.column, 1.8, 7, { anchor: 0, sway: 0.5, light: true, color: "#dfeaf4" }));
  spout.mesh.visible = false;
  group.add(spout.mesh);
  ducks.forEach((d, i) => d.mesh.scale.setScalar(i ? 0.55 : 1));

  // Notre poisson et ses cousins qui sautillent.
  const ours = canvasPlane(uniforms, art.ours, 2.1, 1.05);
  ours.mesh.visible = false;
  group.add(ours.mesh);
  const hops = Array.from({ length: 6 }, (_, i) => {
    const p = canvasPlane(uniforms, art.little, 0.9, 0.45, { fog: [14, 40] });
    p.mesh.visible = false;
    group.add(p.mesh);
    return { p, t: -1, x0: 0, x1: 0, z: 0, h: 1, dur: 0.55, delay: 0, queued: i < 0 };
  });

  // Les particules : gouttes, étincelles, lucioles, pollen.
  const sparks = Array.from({ length: 180 }, () => {
    const p = canvasPlane(uniforms, art.drop, 0.2, 0.2, { light: true, color: "#ffffff" });
    p.mesh.visible = false;
    group.add(p.mesh);
    return { p, v: new Vector3(), life: 0, decay: 1, grav: 9.8, drag: 0, size: 1, flicker: 0 };
  });
  let nextSpark = 0;
  type Emit = { life?: number; decay?: number; grav?: number; drag?: number; size?: number; flicker?: number; color?: string };
  const emit = (x: number, y: number, z: number, vx: number, vy: number, vz: number, o: Emit = {}) => {
    const s = sparks[nextSpark];
    nextSpark = (nextSpark + 1) % sparks.length;
    s.p.mesh.position.set(x, y, z);
    s.v.set(vx, vy, vz);
    s.life = o.life ?? 1;
    s.decay = o.decay ?? 1.2;
    s.grav = o.grav ?? 9.8;
    s.drag = o.drag ?? 0;
    s.size = o.size ?? 1;
    s.flicker = o.flicker ?? 0;
    (uniformsOf(s.p).uColor.value as Color).set(o.color ?? "#e8f4ff");
  };
  const splash = (x: number, z: number, n: number, power: number) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.6 + Math.random() * 1.4;
      emit(x + Math.cos(a) * 0.2, 0.05, z + Math.sin(a) * 0.15, Math.cos(a) * r, (1.6 + Math.random() * 2.4) * power, Math.sin(a) * r * 0.5, { size: 0.6 + Math.random() });
    }
  };
  const burst = (x: number, y: number, z: number, colors: string[], n: number, speed: number) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      const v = speed * (0.55 + Math.random() * 0.6);
      emit(x, y, z + 0.1, Math.cos(a) * v, Math.sin(a) * v, (Math.random() - 0.5), { color: pick(colors), grav: 2.5, drag: 1.6, decay: 0.8, size: 0.7 + Math.random() * 1.2, flicker: 1 });
    }
  };

  // Les voix : chaque animal a la sienne. Elles crient de joie rarement, et on le lit de temps en temps.
  // Que des « wouhou » (0, 1, 5) et des éclats de rire (2, 3, 6). Le « youpi » (7) et le long cri (4) ne sont plus joués.
  const WOUHOU = { fr: "Wouhouuu !", en: "Woohooo!" };
  const AHAH = { fr: "Ahahahah !", en: "Hahahaha!" };
  const VOICES = {
    poisson: { cries: [0], says: WOUHOU },
    grenouille: { cries: [2], says: AHAH },
    martin: { cries: [1], says: WOUHOU },
    canards: { cries: [3], says: AHAH },
    tortue: { cries: [6], says: AHAH },
    heron: { cries: [5], says: WOUHOU },
  };
  let clockNow = 0;
  let lastCry = -99;
  let lastWho = "";
  const shout = (who: keyof typeof VOICES, x: number, y: number, z: number, chance = 0.4) => {
    if (clockNow - lastCry < 16 || who === lastWho || Math.random() > chance) return;
    lastCry = clockNow;
    lastWho = who;
    const v = VOICES[who];
    const id = pick(v.cries);
    fx(`cri${id}`, -6);
    dispatchEvent(new CustomEvent("caption", { detail: { text: t(v.says), cry: id } }));
    burst(x, y, z, ["#fff6c0", "#ffd070", "#ffffff"], 14, 2.6);
  };

  // La pluie.
  const rain = Array.from({ length: 110 }, () => {
    const p = canvasPlane(uniforms, art.streak, 0.9, 0.05, { light: true, color: "#cfe0ff" });
    p.mesh.rotation.z = -Math.PI / 2 - 0.12;
    p.mesh.visible = false;
    group.add(p.mesh);
    return p;
  });

  // Les feuilles qui tombent du saule.
  const leaves = Array.from({ length: 10 }, () => {
    const p = dim(canvasPlane(uniforms, own.leaf, 0.22, 0.11));
    p.mesh.visible = false;
    group.add(p.mesh);
    return { p, v: new Vector3(), life: 0, floating: false, spin: rand(-3, 3) };
  });

  // Les oiseaux le jour, les chauves-souris la nuit.
  const birds = Array.from({ length: 12 }, () => {
    const p = dim(canvasPlane(uniforms, art.bird, 0.6, 0.3, { color: "#1a1018", fog: [40, 120] }), 0.3);
    p.mesh.visible = false;
    group.add(p.mesh);
    return { p, v: new Vector3(), life: 0, phase: Math.random() * 6, bat: false };
  });
  const fly = (x: number, y: number, z: number, vx: number, vy: number, life: number, bat = false) => {
    const b = birds.find((b) => b.life <= 0);
    if (!b) return;
    b.p.mesh.position.set(x, y, z);
    b.v.set(vx, vy, 0);
    b.life = life;
    b.bat = bat;
    b.p.mesh.scale.setScalar(bat ? 0.6 : 1);
  };
  const shooting = canvasPlane(uniforms, art.streak, 7, 0.22, { light: true, color: "#ffffff" });
  shooting.mesh.visible = false;
  group.add(shooting.mesh);

  // Les six logos sur l'eau, chacun avec ses rayons et son halo.
  const spots = BRAND.map(() => new Vector3());
  const N = spots.length;
  const logos = spots.map((at, i) => {
    const rays = canvasPlane(uniforms, art.rays, 5.4, 5.4, { light: true, color: BRAND[i][0] });
    const halo = canvasPlane(uniforms, art.halo, 3.6, 3.6, { light: true });
    const pad = canvasPlane(uniforms, art.logos[i], 1.8, 1.8);
    const named = canvasPlane(uniforms, art.named[i], 1.8, 1.8);
    named.uAlpha.value = 0;
    group.add(rays.mesh, halo.mesh, pad.mesh, named.mesh);
    return { pad, named, halo, rays, at, hover: 0, pop: 0 };
  });

  // La mise en place : écran en largeur ou en hauteur.
  let narrow = false;
  let shape = 0;
  const camBase = new Vector3();
  // La taille de chaque logo : en hauteur, elle suit sa distance pour qu'ils paraissent tous pareils.
  const sizes = spots.map(() => 1);
  const PITCH = -0.15;
  /** Sur un écran en hauteur : les logos en deux colonnes et trois rangées, placés là où on les veut à l'écran,
   *  puis portés dans la scène. Une rangée trop basse se pose sur l'eau au lieu de passer dessous. */
  const portrait = (camera: PerspectiveCamera) => {
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    // En nid d'abeille : deux, trois, deux.
    const rows = [0.38, 0.02, -0.34];
    const depths = [-1.4, 0.8, 3];
    const grid = [[0, -0.42], [0, 0.42], [1, -0.64], [1, 0], [1, 0.64], [2, -0.42], [2, 0.42]];
    const cos = Math.cos(PITCH);
    const sin = Math.sin(PITCH);
    spots.forEach((v, i) => {
      const [row, nx] = grid[i];
      // Le rayon qui part de l'œil vers ce point de l'écran.
      const dx = nx * tan * camera.aspect;
      const dy0 = rows[row] * tan;
      const dy = dy0 * cos + sin;
      const dz = dy0 * sin - cos;
      let t = (depths[row] - camBase.z) / dz;
      if (camBase.y + dy * t < 0.75 && dy < 0) t = (0.75 - camBase.y) / dy;
      v.set(camBase.x + dx * t, camBase.y + dy * t, camBase.z + dz * t);
      // Un logo occupe un peu moins d'un tiers de la largeur, sans dépasser un cinquième de la hauteur.
      const dist = t * Math.hypot(dx, dy, dz);
      sizes[i] = (Math.min(0.27 * 2 * tan * camera.aspect, 0.16 * 2 * tan) * dist) / 1.8;
    });
  };
  const FROG = new Vector3();
  const HERON = new Vector3();
  const layout = (camera: PerspectiveCamera) => {
    narrow = camera.aspect < 1;
    shape = camera.aspect;
    camBase.set(0, narrow ? 2.7 : 2.4, narrow ? 10.5 : 10);
    near.mesh.position.set(0, -0.05, narrow ? 8 : 7);
    if (narrow) portrait(camera);
    else {
      // En largeur : une rangée, resserrée si l'écran est presque carré.
      const half = 10.8 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
      const step = Math.min(2.3, (half * 1.8) / N);
      spots.forEach((v, i) => (v.set((i - (N - 1) / 2) * step, 0.8, -0.4 - (i % 2) * 0.8), (sizes[i] = Math.min(1, step / 2.3))));
    }
    willows[0].mesh.position.set(narrow ? -5.6 : -11.5, -0.3, narrow ? -7 : -4);
    willows[1].mesh.position.set(narrow ? 6.2 : 12.5, -0.3, narrow ? -9 : -6.5);
    willows[0].mesh.scale.setScalar(narrow ? 0.7 : 1);
    willows[1].mesh.scale.set(narrow ? -0.7 : -1, narrow ? 0.7 : 1, 1);
    FROG.set(narrow ? -0.4 : -4.3, 0, narrow ? 6.4 : 3.6);
    pads[0].mesh.position.copy(FROG).add(new Vector3(0, 0.02, 0));
    pads[1].mesh.position.set(FROG.x + 1.5, 0.02, FROG.z - 1.2);
    pads[2].mesh.position.set(narrow ? 2.2 : 4.8, 0.02, narrow ? 5.2 : 3);
    HERON.set(narrow ? 2.9 : 8.6, -0.25, narrow ? -5.5 : -3.2);
    heron.mesh.position.copy(HERON);
    heronState.x = heronState.target = HERON.x;
    frogState.x = pads[frogState.on].mesh.position.x;
    frogState.z = pads[frogState.on].mesh.position.z;
    turtleState.z = narrow ? -1.2 : -2.6;
  };

  group.visible = false;
  const sky = { stars: 0, rays: 0, haze: 0.35 };
  const mood: [number, number, number] = [DAY[ARRIVAL].palette, DAY[ARRIVAL + 1].palette, 0];
  // Pour les essais : ?heure=9 ouvre à minuit.
  const asked = Number(new URLSearchParams(location.search).get("heure"));
  let clock = (Number.isFinite(asked) && asked > 0 ? asked : ARRIVAL) * SEG;
  let night = 0;
  let gust = 0;
  let raining = 0;
  let rainbowT = 0;
  let thundered = false;
  // Un coup de météo de temps en temps : jamais deux fois le même d'affilée.
  const wx = { name: "", t: 0, dur: 0, x: 0, dir: 1, next: 0 };
  let wxLast = "";
  let storm = 0;
  let fog = 0;
  let glow = 0;
  let showerRain = false;
  const forced = new URLSearchParams(location.search).get("meteo") ?? "";
  let wasHolding = false;
  const timers = { wx: new URLSearchParams(location.search).get("meteo") ? 0.5 : 9, birds: 3, croak: 2, bats: 2, ducks: 6, wind: 9, shoot: 2, mote: 0, hop: 1, school: 6, king: 12, turtle: 4 };
  // La grenouille va de nénuphar en nénuphar, plonge, gobe des mouches, saute de joie.
  const frogState = { mode: "sit" as "sit" | "hop" | "joy" | "dive" | "gone" | "back" | "snap", t: 0, croak: 0, on: 0, to: 0, sit: 3, x: 0, z: 0, x1: 0, z1: 0 };
  const duckState = { x: -99, dir: 1, active: false, quacked: 0, dive: -1 };
  // Le héron marche le long de la rive, s'arrête, pêche.
  const heronState = { t: -1, x: 0, target: 0, face: 1, walking: false, wait: 2 };
  const kingState = { t: -1, xs: 0, z: 0, dir: 1, dived: false };
  const turtleState = { active: false, x: 0, z: -2.6, on: true, slide: -1, slid: false };
  // Notre poisson : un répertoire de mouvements, jamais deux fois le même d'affilée.
  type Leg = { x0: number; z0: number; x1: number; z1: number; h: number; dur: number; spin: number; land: number };
  const legs: Leg[] = [];
  let leg: Leg | null = null;
  let legT = 0;
  let home = 0;
  let rest = 1.2;
  let lastMove = "";
  let lastClick = "";
  const swim = { from: 0, to: 0, t: -1, dur: 2.5 };
  const shootState = { t: -1 };
  const flyState = flies.map(() => ({ x: 0, y: 1, z: 0, tx: 0, ty: 1, tz: 0, wait: 0 }));
  const ray = new Vector3();

  /** L'heure qu'il est : deux moments de la journée et le passage de l'un à l'autre. Rend la position dans la journée. */
  const hour = () => {
    const pos = (clock / SEG) % DAY.length;
    const seg = Math.floor(pos);
    const k = pos - seg;
    const a = DAY[seg];
    const b = DAY[(seg + 1) % DAY.length];
    const blend = k * k * (3 - 2 * k);
    mood[0] = a.palette;
    mood[1] = b.palette;
    mood[2] = blend;
    night = a.night + (b.night - a.night) * blend;
    return pos;
  };

  /** La pose d'un poisson sur son arc. */
  const pose = (mesh: Mesh, x0: number, z0: number, x1: number, z1: number, h: number, k: number) => {
    const dir = Math.sign(x1 - x0) || 1;
    const x = x0 - 0.4 * dir + (x1 - x0 + 0.8 * dir) * k;
    const y = -0.9 + (h + 0.9) * 4 * k * (1 - k);
    mesh.position.set(x, y, z0 + (z1 - z0) * k);
    mesh.scale.set(dir, 1 + Math.sin(k * 40) * 0.06, 1);
    mesh.rotation.z = Math.atan2((h + 0.9) * 4 * (1 - 2 * k) * dir, (x1 - x0 + 0.8 * dir) * dir);
    return y;
  };

  return {
    group,
    sky,
    gesture: "hold",
    progress: 0,
    target: spots[0],
    links: spots,
    mood,
    enter(camera: PerspectiveCamera) {
      voyage.t = -1;
      edge.value = 999;
      curtain.visible = false;
      abyss.visible = false;
      speed.mesh.visible = false;
      speed.uK.value = 0;
      boat.mesh.visible = false;
      mist.uAlpha.value = 0;
      camera.position.copy(camBase);
      layout(camera);
      hour();
      camera.position.copy(camBase);
      camera.rotation.set(PITCH, 0, 0, "YXZ");
    },
    update(dt, time, beat, input, camera) {
      const scene = this as Scene & { focus?: number | null };
      clock += dt;
      const pos = hour();
      // L'écran a tourné, ou changé de forme : on range tout à nouveau.
      if (Math.abs(camera.aspect - shape) > 0.01) layout(camera);
      const day = 1 - night;
      sky.stars = night;
      sky.haze = 0.3 + raining * 0.6 + fog * 0.7;
      sky.rays = glow;

      // Le soleil se lève à l'aube et se couche derrière les collines ; la lune prend le relais.
      const sunK = clamp(pos / 7.6);
      const sunA = sunK * Math.PI;
      sun.mesh.position.set(-55 * Math.cos(sunA), -6 + 30 * Math.sin(sunA), -80);
      sun.uAlpha.value = pos < 7.6 ? (0.85 + beat * 0.15) * (1 - raining * 0.7) : 0;
      (uniformsOf(sun).uColor.value as Color).setHSL(0.07 + Math.sin(sunA) * 0.06, 1, 0.62 + Math.sin(sunA) * 0.2);
      const moonK = clamp((pos - 7) / 5.4);
      const moonA = moonK * Math.PI;
      moon.mesh.position.set(-50 * Math.cos(moonA), -5 + 26 * Math.sin(moonA), -78);
      moon.uAlpha.value = pos >= 7 ? Math.sin(moonA) * 0.95 : 0;
      for (const c of clouds) {
        c.mesh.position.x += dt * (0.5 + gust * 2 + storm * 9);
        if (c.mesh.position.x > 70) c.mesh.position.x = -70;
        c.uAlpha.value = 0.55 + raining * 0.4;
      }

      // Les coups de météo : tempête, orage, trombe d'eau, éclaircie, brouillard, averse, pluie d'étoiles.
      const dropBranch = (fromLightning = false) => {
        const br = branches.find((b) => b.t < 0);
        if (!br) return;
        const w = pick(willows).mesh.position;
        br.p.mesh.position.set(w.x + rand(-2, 2), rand(5, 7), w.z + rand(0.5, 2));
        br.v.set(rand(0.5, 2) * (w.x < 0 ? 1 : -1), 0, rand(0.3, 1));
        br.spin = rand(-2, 2);
        br.t = 0;
        br.floating = false;
        if (fromLightning) burst(br.p.mesh.position.x, br.p.mesh.position.y, br.p.mesh.position.z, ["#fff6c0", "#ffd070", "#ffffff"], 20, 3);
        fx("bourrasque", -26, 1.4);
      };
      const flash = (x: number) => {
        const b = bolts.find((b) => b.t < 0);
        if (!b || voyage.t >= 0) return;
        b.t = 0;
        b.p.mesh.position.set(x, -1, rand(-40, -25));
        b.p.mesh.scale.x = Math.random() < 0.5 ? 1 : -1;
        strike(0.85);
        setTimeout(() => fx("tonnerre", -8), rand(150, 900));
      };
      timers.wx -= dt;
      // Pendant le voyage, le ciel reste tranquille.
      if (!wx.name && timers.wx <= 0 && voyage.t < 0) {
        const list = day > 0.5 ? ["tempete", "orage", "trombe", "eclaircie", "brouillard", "averse"] : ["tempete", "orage", "brouillard", "etoiles"];
        // Pour les essais : ?meteo=trombe lance celle-ci en premier.
        const name = forced && !wxLast ? forced : pick(list.filter((k) => k !== wxLast));
        wxLast = name;
        Object.assign(wx, { name, t: 0, dur: { tempete: 9, orage: 14, trombe: 13, eclaircie: 10, brouillard: 14, averse: 11, etoiles: 8 }[name] ?? 10, dir: Math.random() < 0.5 ? 1 : -1, next: 0.3 });
        wx.x = -wx.dir * (narrow ? 6 : 14);
        if (name === "tempete") fx("bourrasque", -12, 0.8);
        if (name === "averse" || name === "orage") showerRain = true;
      }
      if (wx.name) {
        wx.t += dt;
        const k = wx.t / wx.dur;
        const env = Math.sin(clamp(k) * Math.PI);
        wx.next -= dt;
        if (wx.name === "tempete") {
          // Un vent fort d'un coup : tout s'emballe, des branches tombent dans l'eau.
          storm = env;
          if (wx.next <= 0) {
            wx.next = rand(0.25, 0.6);
            for (let i = 0; i < 3; i++) {
              const l = leaves.find((l) => l.life <= 0);
              if (!l) break;
              const w = pick(willows).mesh.position;
              l.p.mesh.position.set(w.x + rand(-2.5, 2.5), rand(3, 7), w.z + rand(0, 1.5));
              l.v.set(rand(3, 6), rand(-0.6, 0.6), rand(0, 0.6));
              l.life = 1;
              l.floating = false;
            }
            if (Math.random() < 0.12) dropBranch();
            if (Math.random() < 0.15) fx("bourrasque", -18, rand(0.8, 1.2));
          }
        } else if (wx.name === "orage") {
          storm = env * 0.5;
          if (wx.next <= 0 && wx.t > 2 && wx.t < wx.dur - 2) {
            wx.next = rand(1.6, 3.5);
            flash(rand(-30, 30));
            if (Math.random() < 0.3) dropBranch(true);
          }
          if (wx.t > wx.dur - 2) showerRain = false;
        } else if (wx.name === "trombe") {
          // Une trombe d'eau traverse la rivière en tournoyant.
          spout.mesh.visible = true;
          wx.x += dt * wx.dir * (narrow ? 1 : 2.2);
          const sx = wx.x + Math.sin(wx.t * 2.3) * 0.6;
          spout.mesh.position.set(sx, -0.2, -5.5);
          spout.mesh.scale.set(0.7 + Math.sin(wx.t * 9) * 0.08, env * 1.1, 1);
          spout.uAlpha.value = env * 0.7;
          storm = env * 0.35;
          if (Math.random() < dt * 10) ripple(sx + rand(-0.5, 0.5), -5.5, 0.6);
          if (Math.random() < dt * 30) emit(sx + rand(-0.4, 0.4), rand(0, 3) * env, -5.4, rand(-2.5, 2.5), rand(0.5, 3), rand(-0.5, 0.5), { color: "#e8f4ff", size: rand(0.4, 0.9), decay: 1.5 });
          if (wx.next <= 0) {
            wx.next = 2.5;
            fx("bourrasque", -20, 1.3);
          }
        } else if (wx.name === "eclaircie") {
          // Le soleil perce : de grands rayons, et l'eau s'allume de paillettes d'or.
          glow = env;
          if (Math.random() < dt * 25 * env) emit(rand(narrow ? -4 : -12, narrow ? 4 : 12), 0.05, rand(-6, 3), 0, rand(0.2, 0.6), 0, { color: pick(["#fff0a0", "#ffd860", "#ffffff"]), grav: 0, decay: 1.4, size: rand(0.4, 0.9), flicker: 1 });
        } else if (wx.name === "brouillard") {
          fog = env;
        } else if (wx.name === "averse") {
          if (wx.t > wx.dur - 3 && showerRain) {
            showerRain = false;
          }
        } else if (wx.name === "etoiles") {
          // Une pluie d'étoiles filantes.
          if (shootState.t < 0) timers.shoot = Math.min(timers.shoot, 0.15);
        }
        if (wx.t >= wx.dur) {
          if (wx.name === "trombe") spout.mesh.visible = false;
          wx.name = "";
          storm = fog = glow = 0;
          showerRain = false;
          timers.wx = rand(14, 24);
        }
      }
      for (const b of bolts) {
        if (b.t < 0) continue;
        b.t += dt;
        b.p.mesh.visible = b.t < 0.35;
        b.p.uAlpha.value = b.t < 0.06 || (b.t > 0.12 && b.t < 0.2) ? 1 : 0.15;
        if (b.t > 0.35) b.t = -1;
      }
      for (const br of branches) {
        if (br.t < 0) {
          br.p.mesh.visible = false;
          continue;
        }
        br.t += dt;
        br.p.mesh.visible = true;
        const m = br.p.mesh;
        if (!br.floating) {
          br.v.y -= 9.8 * dt * 0.6;
          m.position.addScaledVector(br.v, dt);
          m.rotation.z += br.spin * dt;
          if (m.position.y <= 0.05) {
            br.floating = true;
            m.position.y = 0.05;
            ripple(m.position.x, m.position.z, 1.2);
            splash(m.position.x, m.position.z, 16, 1);
            fx("plouf", -14, 0.8);
          }
        } else {
          m.position.x += dt * 0.8;
          m.rotation.z = damp(m.rotation.z, 0, 2, dt);
          m.position.y = 0.05 + Math.sin(time * 1.5 + br.spin) * 0.03;
          if (Math.random() < dt) ripple(m.position.x + 1, m.position.z, 0.3);
        }
        br.p.uAlpha.value = clamp((14 - br.t) / 2);
        if (br.t > 14) br.t = -1;
      }

      // La pluie : une fois par jour, le matin. Puis l'arc-en-ciel.
      const wantRain = (pos > 1.2 && pos < 2.7) || showerRain;
      if (wantRain && raining === 0) fx("pluie", -20);
      if (!wantRain && raining > 0.95) {
        fx("pluie-fin", -20);
        rainbowT = 0.001;
      }
      raining = damp(raining, wantRain ? 1 : 0, 0.8, dt);
      if (wantRain && raining < 0.05) thundered = false;
      if (wantRain && raining > 0.6 && !thundered && voyage.t < 0) {
        thundered = true;
        strike(0.9);
        fx("tonnerre", -10);
      }
      rain.forEach((r, i) => {
        const on = i < raining * rain.length;
        r.mesh.visible = on;
        if (!on) return;
        r.mesh.position.y -= dt * 16;
        r.mesh.position.x -= dt * 2;
        if (r.mesh.position.y < 0) {
          if (Math.random() < 0.25) ripple(r.mesh.position.x, r.mesh.position.z, 0.25);
          r.mesh.position.set(rand(-14, 14), rand(6, 11), rand(-9, 6));
        }
        r.uAlpha.value = 0.5;
      });
      if (rainbowT > 0) {
        rainbowT += dt / 14;
        rainbow.uAlpha.value = Math.sin(clamp(rainbowT) * Math.PI) * 0.55 * day;
        if (rainbowT >= 1) rainbowT = 0;
      }

      // Le vent : une rafale de temps en temps, les herbes et le saule plient, des feuilles tombent.
      timers.wind -= dt;
      if (timers.wind <= 0) {
        timers.wind = rand(13, 22);
        gust = 1;
        fx("bourrasque", -22);
        for (let i = 0; i < 5; i++) {
          const l = leaves.find((l) => l.life <= 0);
          if (!l) break;
          const w = pick(willows).mesh.position;
          l.p.mesh.position.set(w.x + rand(-2.5, 2.5), rand(4, 7), w.z + rand(0, 1.5));
          l.v.set(rand(0.8, 2), rand(-0.6, -0.2), rand(0, 0.5));
          l.life = 1;
          l.floating = false;
        }
      }
      gust = Math.max(gust - dt / 3.5, 0);
      const wind = Math.sin(gust * Math.PI);
      for (const s of swaying) uniformsOf(s.p).uSway.value = s.base * (1 + wind * 2.5 + storm * (4 + Math.sin(time * 7) * 1.5));
      for (const l of leaves) {
        if (l.life <= 0) {
          l.p.mesh.visible = false;
          continue;
        }
        l.p.mesh.visible = true;
        if (!l.floating) {
          l.p.mesh.position.addScaledVector(l.v, dt);
          l.p.mesh.position.x += Math.sin(time * 3 + l.spin) * dt * 0.8;
          l.p.mesh.rotation.z += l.spin * dt;
          if (l.p.mesh.position.y <= 0.03) {
            l.floating = true;
            ripple(l.p.mesh.position.x, l.p.mesh.position.z, 0.3);
          }
        } else {
          // Sur l'eau, la feuille suit le courant.
          l.p.mesh.position.x += dt * 0.9;
          l.p.mesh.position.y = 0.03 + Math.sin(time * 2 + l.spin) * 0.02;
          l.life -= dt / 12;
        }
        l.p.uAlpha.value = clamp(l.life * 4);
      }

      // Notre poisson doré : il choisit chaque fois un autre mouvement. Si on survole un logo, il y va.
      clockNow = time;
      const other = (from: number) => (from + 1 + Math.floor(Math.random() * (N - 1))) % N;
      const hopTo = (a: number, b: number, h: number, dur: number, spin = 0) =>
        legs.push({ x0: spots[a].x, z0: spots[a].z + 0.9, x1: spots[b].x, z1: spots[b].z + 0.9, h, dur, spin, land: b });
      const plan = (want: number | null) => {
        if (want !== null && want !== home) {
          hopTo(home, want, 1.8, 0.8);
          home = want;
          return;
        }
        const m = pick(["hop", "hop", "flip", "double", "skim", "swim", "rest"].filter((k) => k !== lastMove));
        lastMove = m;
        if (m === "hop") {
          const to = other(home);
          hopTo(home, to, rand(1.1, 2.4), rand(0.6, 1));
          home = to;
        } else if (m === "flip") {
          hopTo(home, home, rand(2.6, 3.2), 1.15, Math.PI * 2 * (Math.random() < 0.5 ? 1 : -1));
        } else if (m === "double") {
          const a = other(home);
          const b = other(a);
          hopTo(home, a, rand(0.9, 1.4), 0.55);
          hopTo(a, b, rand(1.5, 2.1), 0.7);
          home = b;
        } else if (m === "skim") {
          // Il ricoche sur l'eau comme un galet, trois petits bonds puis un grand.
          const to = other(home);
          const A = spots[home];
          const B = spots[to];
          for (let k = 0; k < 4; k++) {
            const f0 = k / 4;
            const f1 = (k + 1) / 4;
            const last = k === 3;
            legs.push({ x0: A.x + (B.x - A.x) * f0, z0: A.z + 0.9 + (B.z - A.z) * f0, x1: A.x + (B.x - A.x) * f1, z1: A.z + 0.9 + (B.z - A.z) * f1, h: last ? 1.3 : 0.45, dur: last ? 0.6 : 0.3, spin: 0, land: last ? to : -1 });
          }
          home = to;
        } else if (m === "swim") {
          const to = other(home);
          Object.assign(swim, { from: home, to, t: 0, dur: rand(2, 3.4) });
          home = to;
        } else rest = rand(3, 5);
      };
      if (!leg && !legs.length && swim.t < 0) {
        rest -= dt;
        const want = scene.focus ?? null;
        if (rest <= 0 || (want !== null && want !== home)) {
          rest = rand(0.5, 1.8);
          plan(want);
        }
      }
      if (!leg && legs.length) {
        leg = legs.shift()!;
        legT = 0;
        fx(pick(["fiou1", "fiou2", "fiou3"]), leg.h > 1 ? -24 : -32, leg.h > 2.5 ? 0.85 : 1);
        if (leg.spin) shout("poisson", leg.x0, 2.4, leg.z0);
      }
      let under = 1;
      let sx = 0;
      let sz = 0;
      let dir = 1;
      if (leg) {
        ours.mesh.visible = true;
        under = 0;
        legT = Math.min(legT + dt / leg.dur, 1);
        const y = pose(ours.mesh, leg.x0, leg.z0, leg.x1, leg.z1, leg.h, legT);
        ours.mesh.rotation.z += leg.spin * legT;
        if (y > 0) emit(ours.mesh.position.x, y, ours.mesh.position.z, 0, 0.3, 0, { size: 0.5, decay: 1.8 });
        if (legT >= 1) {
          const big = leg.land >= 0;
          ripple(leg.x1, leg.z1, big ? 1.1 : 0.5);
          splash(leg.x1, leg.z1, big ? 14 : 6, big ? 1 : 0.5);
          if (big) {
            burst(spots[leg.land].x, spots[leg.land].y + 0.2, spots[leg.land].z, BRAND[leg.land], 18, 3.6);
            logos[leg.land].pop = 1;
            fx("plouf", -20, 1.1);
          } else fx("plouf", -28, 1.5);
          leg = null;
        }
      } else if (swim.t >= 0) {
        // Il nage sous l'eau d'un logo à l'autre : on ne voit que son ombre dorée.
        ours.mesh.visible = false;
        swim.t = Math.min(swim.t + dt / swim.dur, 1);
        const k = swim.t * swim.t * (3 - 2 * swim.t);
        const A = spots[swim.from];
        const B = spots[swim.to];
        sx = A.x + (B.x - A.x) * k;
        sz = A.z + 0.9 + (B.z - A.z) * k + Math.sin(swim.t * Math.PI * 3) * 0.3;
        dir = B.x >= A.x ? 1 : -1;
        if (Math.random() < dt * 4) ripple(sx, sz, 0.25);
        if (swim.t >= 1) swim.t = -1;
      } else {
        ours.mesh.visible = false;
        const H = spots[home];
        sx = H.x + Math.sin(time * 1.4) * 0.5;
        sz = H.z + 0.9;
        dir = Math.cos(time * 1.4) >= 0 ? 1 : -1;
      }
      fish.value.set(sx, sz, dir, under);

      // Les logos : ils flottent, respirent, grandissent au survol et sursautent quand le poisson arrive.
      logos.forEach((l, i) => {
        l.hover = damp(l.hover, scene.focus === i ? 1 : 0, 10, dt);
        l.pop = Math.max(l.pop - dt * 2.5, 0);
        const y = l.at.y + Math.sin(time * 1.8 + i * 1.3) * 0.09 + l.pop * 0.25 + l.hover * 0.2;
        const s = sizes[i] * (1 + l.hover * 0.18 + l.pop * 0.12);
        l.pad.mesh.position.set(l.at.x, y, l.at.z);
        l.pad.mesh.scale.setScalar(s);
        l.pad.mesh.rotation.z = Math.sin(time * 1.1 + i * 2) * 0.07;
        l.pad.uGlow.value = l.hover * 0.15 - night * 0.15;
        // Au survol, le nom apparaît sous le logo.
        l.named.mesh.position.set(l.at.x, y, l.at.z + 0.01);
        l.named.mesh.scale.copy(l.pad.mesh.scale);
        l.named.mesh.rotation.copy(l.pad.mesh.rotation);
        l.named.uAlpha.value = l.hover;
        l.named.mesh.visible = l.hover > 0.01;
        l.named.uGlow.value = l.pad.uGlow.value;
        l.halo.mesh.position.set(l.at.x, y, l.at.z - 0.05);
        l.halo.uAlpha.value = 0.35 + night * 0.25 + l.hover * 0.4;
        l.rays.mesh.position.set(l.at.x, y, l.at.z - 0.1);
        l.rays.mesh.rotation.z += dt * (0.25 + l.hover * 1.2);
        l.rays.mesh.scale.setScalar(s * (0.65 + l.hover * 0.35 + l.pop * 0.3));
        l.rays.uAlpha.value = 0.3 + l.hover * 0.6 + l.pop * 0.5;
      });

      // Les petits poissons : un seul qui saute, un banc qui fait la vague, ou un qui chasse une libellule.
      const launch = (x0: number, x1: number, z: number, h: number, dur: number, delay: number) => {
        const free = hops.find((p) => p.t < 0 && !p.queued);
        if (free) Object.assign(free, { x0, x1, z, h, dur, delay, queued: true });
      };
      timers.hop -= dt;
      if (timers.hop <= 0) {
        timers.hop = rand(0.7, 2.8);
        const fl = flyState[Math.floor(Math.random() * flyState.length)];
        if (day > 0.5 && Math.random() < 0.25) {
          // À la chasse : il bondit vers la libellule, qui s'échappe.
          const d = Math.random() < 0.5 ? 1 : -1;
          launch(fl.x - d * 0.9, fl.x + d * 0.6, fl.z, Math.max(fl.y + 0.3, 0.8), 0.6, 0);
          fl.wait = 0.25;
        } else {
          const x0 = rand(narrow ? -3 : -9, narrow ? 3 : 9);
          launch(x0, x0 + (Math.random() < 0.5 ? -1 : 1) * rand(0.8, 2.2), rand(-7.5, -2), rand(0.4, 1.4), rand(0.4, 0.75), 0);
        }
      }
      timers.school -= dt;
      if (timers.school <= 0) {
        timers.school = rand(8, 16);
        const d = Math.random() < 0.5 ? 1 : -1;
        const x = rand(narrow ? -2 : -6, narrow ? 2 : 6);
        const z = rand(-6, -2.5);
        const h = rand(0.6, 1.1);
        for (let k = 0; k < 4; k++) launch(x + d * k * 0.7, x + d * (k * 0.7 + 1.2), z + rand(-0.2, 0.2), h, 0.55, k * 0.13);
      }
      for (const h of hops) {
        if (h.t < 0) {
          if (h.queued) {
            h.delay -= dt;
            if (h.delay <= 0) {
              h.queued = false;
              h.t = 0;
              ripple(h.x0, h.z, 0.5);
            }
          }
          h.p.mesh.visible = false;
          continue;
        }
        h.t = Math.min(h.t + dt / h.dur, 1);
        h.p.mesh.visible = true;
        pose(h.p.mesh, h.x0, h.z, h.x1, h.z, h.h, h.t);
        h.p.uGlow.value = -night * 0.5;
        if (h.t >= 1) {
          h.t = -1;
          ripple(h.x1, h.z, 0.6);
          splash(h.x1, h.z, 5, 0.5);
          fx("plouf", -32, rand(1.4, 1.9));
        }
      }

      // La grenouille : elle coasse le soir, et plonge de temps en temps.
      const f = frogState;
      f.t += dt;
      timers.croak -= dt;
      const padX = (i: number) => pads[i].mesh.position.x - 0.1;
      const padZ = (i: number) => pads[i].mesh.position.z + 0.05;
      const arc = (x0: number, z0: number, x1: number, z1: number, h: number, k: number, y1 = 0.05) => {
        frog.mesh.position.set(x0 + (x1 - x0) * k, 0.05 + (y1 - 0.05) * k + 4 * k * (1 - k) * h, z0 + (z1 - z0) * k);
      };
      frog.uAlpha.value = 1;
      frog.mesh.rotation.z = 0;
      frog.mesh.scale.x = 1;
      if (f.mode === "sit") {
        frog.mesh.position.set(padX(f.on), 0.05, padZ(f.on));
        if (timers.croak <= 0 && night > 0.15) {
          timers.croak = rand(2.5, 5);
          f.croak = 1;
          ripple(padX(f.on), padZ(f.on), 0.3);
        }
        if (f.t > f.sit) {
          f.t = 0;
          f.sit = rand(2.5, 7);
          const r = Math.random();
          if (r < 0.45) {
            f.mode = "hop";
            f.to = (f.on + 1 + Math.floor(Math.random() * 2)) % 3;
            fx(pick(["fiou1", "fiou2"]), -34, 1.5);
          } else if (r < 0.6) {
            f.mode = "joy";
            shout("grenouille", padX(f.on), 1.4, padZ(f.on));
          } else if (r < 0.8) {
            f.mode = "dive";
            f.x1 = padX(f.on) + (Math.random() < 0.5 ? -1 : 1) * 1.4;
            f.z1 = padZ(f.on) - 0.5;
          } else f.mode = "snap";
        }
      } else if (f.mode === "hop") {
        const k = clamp(f.t / 0.7);
        arc(padX(f.on), padZ(f.on), padX(f.to), padZ(f.to), 1.1, k);
        frog.mesh.rotation.z = (padX(f.to) > padX(f.on) ? -1 : 1) * Math.sin(k * Math.PI) * 0.4;
        if (k >= 1) {
          f.on = f.to;
          f.mode = "sit";
          f.t = 0;
          ripple(padX(f.on), padZ(f.on), 0.5);
          splash(padX(f.on), padZ(f.on), 4, 0.4);
          fx("plouf", -30, 1.7);
        }
      } else if (f.mode === "joy") {
        // Un saut de joie, avec une pirouette.
        const k = clamp(f.t / 0.9);
        arc(padX(f.on), padZ(f.on), padX(f.on), padZ(f.on), 1.7, k);
        frog.mesh.rotation.z = k * Math.PI * 2;
        if (k >= 1) {
          f.mode = "sit";
          f.t = 0;
          ripple(padX(f.on), padZ(f.on), 0.6);
        }
      } else if (f.mode === "dive") {
        const k = clamp(f.t / 0.6);
        arc(padX(f.on), padZ(f.on), f.x1, f.z1, 0.9, k, -0.6);
        frog.mesh.rotation.z = (f.x1 > padX(f.on) ? -1 : 1) * k * 0.8;
        if (k >= 1) {
          f.mode = "gone";
          f.t = 0;
          ripple(f.x1, f.z1, 0.9);
          splash(f.x1, f.z1, 10, 0.7);
          fx("plouf", -18, 1.3);
        }
      } else if (f.mode === "gone") {
        frog.uAlpha.value = 0;
        if (Math.random() < dt * 2) ripple(f.x1 + rand(-0.5, 0.5), f.z1, 0.2);
        if (f.t > 3.5) {
          f.mode = "back";
          f.t = 0;
          f.on = Math.floor(Math.random() * 3);
          ripple(padX(f.on), padZ(f.on), 0.5);
        }
      } else if (f.mode === "back") {
        frog.mesh.position.set(padX(f.on), 0.05, padZ(f.on));
        frog.uAlpha.value = clamp(f.t / 0.6);
        if (f.t > 0.6) f.mode = "sit";
      } else {
        // Elle gobe une mouche : elle s'étire, une étincelle, c'est avalé.
        const k = clamp(f.t / 0.45);
        frog.mesh.position.set(padX(f.on), 0.05 + Math.sin(k * Math.PI) * 0.25, padZ(f.on));
        frog.mesh.scale.x = 1 + Math.sin(k * Math.PI) * 0.3;
        if (f.t - dt <= 0.2 && f.t > 0.2) emit(padX(f.on), 0.9, padZ(f.on) + 0.1, 0, 0.6, 0, { color: "#fff2a0", grav: 0, decay: 2.5, size: 1.2, flicker: 1 });
        if (k >= 1) {
          f.mode = "sit";
          f.t = 0;
        }
      }
      f.croak = Math.max(f.croak - dt * 3, 0);
      throat.mesh.visible = f.mode === "sit" && f.croak > 0;
      throat.mesh.position.set(padX(f.on), 0.26, padZ(f.on) + 0.05);
      throat.mesh.scale.setScalar(0.6 + Math.sin(f.croak * Math.PI) * 1.2);
      frog.mesh.scale.y = 1 + Math.sin(time * 2) * 0.02;

      // Le héron marche le long de la rive, s'arrête, pêche ; parfois il attrape un poisson.
      const hs = heronState;
      let bob = 0;
      if (hs.t >= 0) {
        hs.t += dt;
        const tt = hs.t;
        const lean = tt < 0.35 ? tt / 0.35 : tt < 0.8 ? 1 : Math.max(1 - (tt - 0.8) / 0.5, 0);
        heron.mesh.rotation.z = -hs.face * lean * 0.55;
        if (tt > 0.35 && tt - dt <= 0.35) {
          const bx = hs.x + hs.face * 0.9;
          ripple(bx, HERON.z + 0.2, 0.6);
          splash(bx, HERON.z + 0.2, 6, 0.5);
          fx("plouf", -26, 1.6);
          if (Math.random() < 0.35) {
            burst(bx, 1.2, HERON.z + 0.2, ["#e0f0ff", "#ffffff", "#ffd070"], 10, 2);
            shout("heron", hs.x, 3, HERON.z);
          }
        }
        if (tt > 1.3) {
          hs.t = -1;
          hs.wait = rand(2, 5);
        }
      } else if (hs.walking) {
        const step = Math.sign(hs.target - hs.x) * dt * 0.45;
        hs.face = step >= 0 ? 1 : -1;
        if (Math.abs(hs.target - hs.x) <= Math.abs(step)) {
          hs.x = hs.target;
          hs.walking = false;
          hs.wait = rand(1.5, 4);
        } else hs.x += step;
        bob = Math.abs(Math.sin(time * 5)) * 0.06;
        heron.mesh.rotation.z = Math.sin(time * 5) * 0.04;
        if (Math.random() < dt * 1.5) ripple(hs.x, HERON.z + 0.1, 0.25);
      } else {
        heron.mesh.rotation.z = Math.sin(time * 0.7) * 0.02;
        hs.wait -= dt;
        if (hs.wait <= 0) {
          if (Math.random() < 0.55) hs.t = 0;
          else {
            hs.walking = true;
            hs.target = HERON.x + rand(-1, 1) * (narrow ? 1 : 2.4);
          }
        }
      }
      heron.mesh.position.set(hs.x, HERON.y + bob, HERON.z);
      heron.mesh.scale.x = hs.face;

      // La famille de canards traverse la rivière.
      timers.ducks -= dt;
      if (!duckState.active && timers.ducks <= 0) {
        duckState.active = true;
        duckState.dir = Math.random() < 0.5 ? 1 : -1;
        duckState.x = duckState.dir > 0 ? (narrow ? -7 : -16) : narrow ? 7 : 16;
        duckState.quacked = 0;
      }
      if (duckState.active) {
        duckState.x += dt * (duckState.dive >= 0 ? 0.3 : 1.1) * duckState.dir;
        if (duckState.dive < 0 && Math.abs(duckState.x) < (narrow ? 3 : 8) && Math.random() < dt * 0.25) {
          duckState.dive = 0;
          shout("canards", duckState.x, 1.2, -4.2);
        }
        if (duckState.dive >= 0) {
          duckState.dive += dt / 1.6;
          if (duckState.dive >= 1) duckState.dive = -2;
        }
        ducks.forEach((d, i) => {
          const x = duckState.x - duckState.dir * i * (i ? 0.9 : 0) - duckState.dir * (i ? 0.6 : 0);
          d.mesh.position.set(x, 0.02 + Math.sin(time * 3 + i) * 0.03, -4.2 - (i % 2) * 0.25 + (i ? Math.sin(time * 1.3 + i * 2) * 0.18 : 0));
          d.mesh.rotation.z = !i && duckState.dive >= 0 ? -duckState.dir * Math.sin(Math.min(duckState.dive * 1.3, 1) * Math.PI) * 1.4 : Math.sin(time * 2 + i) * 0.05;
          if (!i && duckState.dive >= 0 && Math.random() < dt * 6) ripple(x, -4.2, 0.35);
          d.mesh.scale.x = (i ? 0.55 : 1) * duckState.dir;
          d.mesh.visible = true;
          if (Math.random() < dt * 1.5) ripple(x - duckState.dir * 0.4, -4.2, 0.3);
        });
        if (Math.abs(duckState.x) > (narrow ? 9 : 20)) {
          duckState.active = false;
          duckState.dive = -1;
          timers.ducks = rand(18, 30);
          for (const d of ducks) d.mesh.visible = false;
        }
      } else for (const d of ducks) d.mesh.visible = false;

      // Le martin-pêcheur : il arrive en flèche, plonge, ressort et repart.
      const ks = kingState;
      if (ks.t < 0) {
        king.mesh.visible = false;
        timers.king -= dt;
        if (timers.king <= 0) {
          timers.king = rand(16, 28);
          if (day > 0.5 && raining < 0.3) Object.assign(ks, { t: 0, dir: Math.random() < 0.5 ? 1 : -1, xs: rand(narrow ? -2 : -5, narrow ? 2 : 5), z: rand(-3.5, 0.5), dived: false });
        }
      } else {
        ks.t += dt;
        const tt = ks.t;
        let x = 0;
        let y = 0;
        let rot = 0;
        if (tt < 1.3) {
          const k = tt / 1.3;
          x = ks.xs - ks.dir * 10 * (1 - k);
          y = 3.2 + (1 - k) * 2.5;
        } else if (tt < 1.65) {
          const k = (tt - 1.3) / 0.35;
          x = ks.xs;
          y = 3.2 - k * 3.4;
          rot = -ks.dir * 1.3;
        } else if (tt < 2) {
          x = ks.xs;
          y = -1;
          if (!ks.dived) {
            ks.dived = true;
            ripple(ks.xs, ks.z, 0.9);
            splash(ks.xs, ks.z, 12, 0.9);
            fx("plouf", -18, 1.4);
          }
        } else {
          const k = (tt - 2) / 1.4;
          x = ks.xs + ks.dir * 10 * k;
          y = 0.2 + k * 5;
          rot = ks.dir * 0.5 * (1 - k);
          if (tt - dt < 2) {
            splash(ks.xs, ks.z, 6, 0.6);
            shout("martin", ks.xs, 1.6, ks.z);
          }
        }
        king.mesh.visible = y > -0.2;
        king.mesh.position.set(x, y, ks.z);
        king.mesh.rotation.z = rot;
        king.mesh.scale.set(ks.dir, rot ? 1 : 0.7 + 0.3 * Math.abs(Math.sin(time * 18)), 1);
        king.uGlow.value = -night * 0.4;
        if (tt > 3.4) ks.t = -1;
      }

      // La tortue se laisse porter par le courant sur son tronc ; parfois elle glisse dans l'eau.
      const ts = turtleState;
      if (!ts.active) {
        log.mesh.visible = turtle.mesh.visible = false;
        timers.turtle -= dt;
        if (timers.turtle <= 0) Object.assign(ts, { active: true, x: narrow ? -7 : -17, on: true, slide: -1, slid: false });
      } else {
        ts.x += dt * 0.55;
        const lz = ts.z;
        log.mesh.visible = true;
        log.mesh.position.set(ts.x, 0.02 + Math.sin(time * 1.5) * 0.03, lz);
        log.mesh.rotation.z = Math.sin(time * 1.2) * 0.03;
        if (Math.random() < dt * 1.2) ripple(ts.x + 1.2, lz, 0.3);
        if (ts.on && !ts.slid && Math.abs(ts.x) < (narrow ? 1.5 : 4) && Math.random() < dt * 0.3) {
          ts.slide = 0;
          ts.slid = true;
        }
        if (ts.slide >= 0) {
          ts.slide += dt / 0.7;
          const k = Math.min(ts.slide, 1);
          turtle.mesh.position.set(ts.x + 0.2 + k * 1.3, 0.2 + 4 * k * (1 - k) * 0.4 - k * 0.7, lz + 0.02);
          turtle.mesh.rotation.z = -k * 0.9;
          if (ts.slide >= 1) {
            ts.slide = -1;
            ts.on = false;
            ripple(ts.x + 1.5, lz, 0.8);
            splash(ts.x + 1.5, lz, 9, 0.6);
            fx("plouf", -20, 1.2);
            shout("tortue", ts.x + 1.5, 1.2, lz, 0.6);
          }
        } else if (ts.on) {
          turtle.mesh.position.set(ts.x + 0.2, 0.2 + Math.sin(time * 1.5) * 0.03, lz + 0.02);
          turtle.mesh.rotation.z = log.mesh.rotation.z;
        }
        turtle.mesh.visible = ts.on;
        if (ts.x > (narrow ? 8 : 19)) {
          ts.active = false;
          timers.turtle = rand(18, 32);
        }
      }

      // Les libellules, le jour, au ras de l'eau.
      flies.forEach((fl, i) => {
        const st = flyState[i];
        st.wait -= dt;
        if (st.wait <= 0) {
          st.wait = rand(0.4, 1.4);
          st.tx = rand(narrow ? -3 : -8, narrow ? 3 : 8);
          st.ty = rand(0.4, 1.8);
          st.tz = rand(-2, 4);
        }
        st.x = damp(st.x, st.tx, 6, dt);
        st.y = damp(st.y, st.ty, 6, dt);
        st.z = damp(st.z, st.tz, 6, dt);
        fl.mesh.position.set(st.x, st.y + Math.sin(time * 9 + i) * 0.04, st.z);
        fl.mesh.scale.x = st.tx > st.x ? 1 : -1;
        fl.mesh.scale.y = 0.8 + Math.abs(Math.sin(time * 40 + i)) * 0.3;
        fl.uAlpha.value = clamp(day * 1.5 - 0.3) * (1 - raining);
        fl.mesh.visible = fl.uAlpha.value > 0.02;
      });

      // Les oiseaux traversent le ciel le jour, chantent ; la nuit, les chauves-souris et le hibou.
      timers.birds -= dt;
      if (timers.birds <= 0) {
        timers.birds = rand(8, 14);
        if (day > 0.6 && raining < 0.3) {
          const y = rand(6, 10);
          const d = Math.random() < 0.5 ? 1 : -1;
          for (let i = 0; i < 6; i++) fly(-d * (26 + Math.abs(i - 2.5) * 1.2), y - Math.abs(i - 2.5) * 0.45, -26, d * 3.4, 0.15, 16);
        }
      }
      timers.bats -= dt;
      if (timers.bats <= 0) {
        timers.bats = rand(3, 6);
        if (night > 0.6) {
          fly(rand(-6, 6), rand(4, 6), rand(-8, -4), rand(-2, 2), rand(-0.5, 0.5), 6, true);
        }
      }
      for (const bd of birds) {
        if (bd.life <= 0) {
          bd.p.mesh.visible = false;
          continue;
        }
        bd.life -= dt;
        if (bd.bat && Math.random() < dt * 4) bd.v.set(rand(-3, 3), rand(-1, 1), 0);
        bd.p.mesh.visible = true;
        bd.p.mesh.position.addScaledVector(bd.v, dt);
        bd.p.mesh.scale.y = (bd.bat ? 0.6 : 1) * (0.4 + 0.6 * Math.abs(Math.sin(time * (bd.bat ? 22 : 9) + bd.phase)));
        bd.p.uAlpha.value = clamp(bd.life);
      }

      // Les étoiles filantes.
      if (shootState.t < 0) {
        timers.shoot -= dt;
        shooting.mesh.visible = false;
        if (timers.shoot <= 0) {
          timers.shoot = wx.name === "etoiles" ? rand(0.2, 0.6) : rand(2.5, 6);
          if (night > 0.7 || wx.name === "etoiles") {
            shootState.t = 0;
            shooting.mesh.position.set(rand(-10, 35), rand(12, 22), -45);
            shooting.mesh.rotation.z = -0.35;
            fx("fee", -30);
          }
        }
      } else {
        shootState.t += dt / 0.9;
        shooting.mesh.visible = true;
        shooting.mesh.position.x -= dt * 34;
        shooting.mesh.position.y -= dt * 12;
        shooting.uAlpha.value = Math.sin(clamp(shootState.t) * Math.PI);
        if (shootState.t >= 1) shootState.t = -1;
      }

      // Lucioles la nuit, pollen doré le jour.
      timers.mote -= dt;
      if (timers.mote <= 0) {
        timers.mote = 0.1;
        const glowing = night > 0.4;
        emit(rand(narrow ? -4 : -12, narrow ? 4 : 12), rand(0.2, 2.6), rand(-6, 4), rand(-0.2, 0.2), rand(0.1, 0.4), 0, {
          color: glowing ? pick(["#d8ff7a", "#fff2a0", "#b8ff90"]) : pick(["#fff0c0", "#ffe0a0"]),
          grav: -0.04,
          decay: 0.26,
          size: glowing ? rand(0.5, 1) : rand(0.25, 0.5),
          flicker: 1,
        });
      }
      for (const s of sparks) {
        if (s.life <= 0) {
          s.p.mesh.visible = false;
          continue;
        }
        s.v.y -= s.grav * dt;
        s.v.multiplyScalar(Math.max(1 - s.drag * dt, 0));
        s.p.mesh.position.addScaledVector(s.v, dt);
        s.life -= dt * s.decay;
        const twinkle = s.flicker ? 0.55 + 0.45 * Math.sin(time * 14 + s.size * 40) : 1;
        s.p.uAlpha.value = clamp(s.life * 1.8) * twinkle;
        s.p.mesh.scale.setScalar(s.size * (0.4 + 0.6 * clamp(s.life * 1.5)));
        s.p.mesh.visible = s.p.mesh.position.y > -0.1;
      }

      // La nuit tombe aussi sur le décor.
      for (const d of dimmed) d.p.uGlow.value = -night * 0.6 * d.depth - raining * 0.15;

      // Un clic sur l'eau : des ronds, une gerbe, et les petits poissons s'enfuient.
      if (input.holding && !wasHolding) {
        ray.set(input.x, input.y, 0.5).unproject(camera).sub(camera.position).normalize();
        if (ray.y < -0.01) {
          const t = -camera.position.y / ray.y;
          const x = camera.position.x + ray.x * t;
          const z = camera.position.z + ray.z * t;
          ripple(x, z, 1.2);
          fx("plouf", -14, rand(0.9, 1.2));
          // Chaque clic réveille autre chose : jamais deux fois la même surprise d'affilée.
          const what = pick(["fuite", "banc", "fontaine", "bulles", "dore", "ronds"].filter((k) => k !== lastClick));
          lastClick = what;
          const d = Math.random() < 0.5 ? 1 : -1;
          if (what === "fuite") {
            splash(x, z, 16, 1);
            launch(x, x + d * rand(1.5, 2.8), z - 0.3, rand(0.8, 1.7), rand(0.45, 0.7), 0);
          } else if (what === "banc") {
            // Tout un banc jaillit en étoile autour du doigt.
            splash(x, z, 10, 0.8);
            for (let k = 0; k < 6; k++) launch(x, x + (k % 2 ? 1 : -1) * rand(0.9, 2.6), z + rand(-0.6, 0.6), rand(0.5, 1.5), rand(0.4, 0.7), k * 0.07);
          } else if (what === "fontaine") {
            splash(x, z, 46, 2.3);
            ripple(x, z, 2);
            fx("plouf", -16, 0.7);
          } else if (what === "bulles") {
            for (let k = 0; k < 18; k++) emit(x + rand(-0.6, 0.6), rand(0, 0.3), z + rand(-0.3, 0.3), rand(-0.15, 0.15), rand(0.4, 1.1), 0, { color: "#d8f4ff", grav: -0.5, decay: 0.45, size: rand(0.5, 1.2), flicker: 0.5 });
          } else if (what === "couleurs") {
            burst(x, 0.6, z, ["#ff4a4a", "#ff9a3a", "#ffe04a", "#5ad05a", "#4aa0ff", "#8a5aff"], 26, 4);
            fx("etincelles", -22);
          } else if (what === "lucioles") {
            for (let k = 0; k < 22; k++) emit(x + rand(-0.4, 0.4), 0.3, z, rand(-1.4, 1.4), rand(0.6, 1.8), rand(-0.4, 0.4), { color: pick(["#d8ff7a", "#fff2a0", "#b8ff90"]), grav: -0.15, drag: 0.8, decay: 0.35, size: rand(0.6, 1.1), flicker: 1 });
            fx("fee", -26);
          } else if (what === "dore") {
            // Notre poisson doré vient faire un grand saut, parfois une pirouette.
            legs.push({ x0: x - d * 1.3, z0: z, x1: x + d * 1.3, z1: z, h: rand(1.8, 2.8), dur: 0.85, spin: Math.random() < 0.5 ? Math.PI * 2 * d : 0, land: -1 });
          } else {
            for (let k = 1; k <= 4; k++) setTimeout(() => ripple(x, z, 0.6 + k * 0.4), k * 220);
            splash(x, z, 8, 0.6);
          }
        }
      }
      wasHolding = input.holding;

      if (voyage.t >= 0) {
        // Le voyage : le voilier file vers la droite, la caméra le suit, puis tout bascule dans le vide.
        voyage.t = frozen || voyage.t + dt;
        const v = voyage.t;
        const tan = Math.tan((camera.fov * Math.PI) / 360);
        const halfW = tan * camera.aspect * (camBase.z - 3.5);
        if (!voyage.ready) {
          voyage.ready = true;
          voyage.start = camBase.x - halfW - 1.6;
          voyage.camX = camBase.x;
        }
        const RUN = 3.8;
        curtainShow.value = clamp(v / 1.5);
        // Le crépuscule tombe pendant la descente : on part déjà vers la nuit de la face cachée.
        mood[1] = 14;
        mood[2] = clamp(v / RUN) * 0.8;
        sky.stars = Math.max(sky.stars, clamp(v / RUN));
        near.mesh.position.x = EDGE - 17;
        mist.uAlpha.value = clamp(v / 1.5) * 0.22;
        let bx: number, by: number, roll: number;
        if (v < RUN) {
          const u = v / RUN;
          bx = voyage.start + (EDGE - voyage.start) * (0.5 * u + 0.5 * u * u);
          by = -0.18 + Math.sin(v * 5) * 0.05;
          roll = Math.sin(v * 3.3) * 0.07;
          voyage.wake -= dt;
          if (voyage.wake <= 0) {
            voyage.wake = 0.22;
            ripple(bx - 0.6, 3.5, 0.7);
          }
        } else {
          const f = v - RUN;
          bx = EDGE + 3 * f;
          by = -0.18 - 10 * f * f;
          roll = -Math.min(f * 2.4, 1.4);
          if (f < dt) {
            splash(EDGE, 3.5, 14, 1);
            fx("bourrasque", -10, 0.8);
          }
        }
        boat.mesh.position.set(bx, by, 3.5);
        boat.mesh.rotation.z = roll;
        boat.uAlpha.value = clamp((by + 12) / 4);
        // La caméra : un travelling, puis la chute.
        const fall = clamp((v - RUN + 0.15) / 2);
        // Dès qu'on passe le bord, la vitesse prend tout l'écran.
        const k = clamp((fall - 0.05) / 0.4);
        speed.uK.value = k * k * (3 - 2 * k);
        speed.mesh.visible = k > 0;
        speed.uAspect.value = camera.aspect;
        speed.uLook.value.set(input.x, input.y);
        const follow = Math.min(Math.max(bx + 1.2, camBase.x), EDGE - 1.5);
        voyage.camX = frozen ? (fall > 0 ? EDGE + 1.5 : follow) : damp(voyage.camX, fall > 0 ? EDGE + 1.5 : follow, fall > 0 ? 2.2 : 3, dt);
        const drop = fall * fall;
        camera.position.set(voyage.camX, camBase.y - 0.5 * clamp(v / 2) - 16 * drop, camBase.z - 3 * drop);
        camera.rotation.set(PITCH - 0.06 * clamp(v / 2) - 1.15 * (fall * (2 - fall)), 0, Math.sin(v * 1.3) * 0.01 + fall * 0.08 + (Math.random() - 0.5) * 0.03 * speed.uK.value, "YXZ");
        if (fall > 0.97 && !voyage.sent && !frozen) {
          voyage.sent = true;
          dispatchEvent(new Event("abime"));
        }
        return;
      }
      // La caméra respire et suit un peu la main.
      camera.position.set(camBase.x + input.x * 0.35 + Math.sin(time * 0.2) * 0.25, camBase.y + Math.sin(time * 0.33) * 0.08, camBase.z);
      camera.rotation.set(PITCH + input.y * 0.02, -input.x * 0.03, Math.sin(time * 0.4) * 0.006, "YXZ");
    },
    leave() {},
  };
}
