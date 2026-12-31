import { Color, ColorManagement, Vector2, type IUniform } from "three";

// Les couleurs sont choisies à l'écran, comme des tubes de peinture : aucune conversion.
// À faire avant de créer la moindre couleur.
ColorManagement.enabled = false;

export type Uniforms = Record<string, IUniform>;

type Palette = {
  top: string;
  horizon: string;
  ground: string;
  /** Lumière principale de la scène. */
  cloud: string;
  /** Teinte sombre posée sous les textes. */
  ink: string;
};

/** Deux ambiances par monde : l'arrivée, puis le moment où le lien apparaît. */
const PALETTES: Palette[] = [
  // 0. Instagram : la rivière au couchant
  { top: "#3a1660", horizon: "#ff7a4a", ground: "#1a0c24", cloud: "#ffc07a", ink: "#12081a" },
  { top: "#5a1a6a", horizon: "#ff5a7a", ground: "#200c2a", cloud: "#ffd0a0", ink: "#14081c" },
  // 1. TikTok : le courant de minuit
  { top: "#04060e", horizon: "#0f3a4a", ground: "#03060a", cloud: "#6ff0f0", ink: "#030508" },
  { top: "#0a0612", horizon: "#4a1438", ground: "#06040a", cloud: "#ff6a9a", ink: "#040308" },
  // 2. YouTube : les eaux rouges, à l'aube
  { top: "#2a0a14", horizon: "#e0402a", ground: "#140608", cloud: "#ffb080", ink: "#0e0406" },
  { top: "#40101a", horizon: "#ff6a3a", ground: "#18080a", cloud: "#ffd0a0", ink: "#100406" },
  // 3. X : la brume du matin
  { top: "#c8c4bc", horizon: "#f2eee6", ground: "#8a8a84", cloud: "#ffffff", ink: "#141312" },
  { top: "#d4d0c8", horizon: "#faf6ee", ground: "#9a9890", cloud: "#ffffff", ink: "#0c0b0a" },
  // 4. Discord : l'étang violet
  { top: "#0b0930", horizon: "#3a3ea8", ground: "#08071e", cloud: "#c9ccff", ink: "#05041a" },
  { top: "#141250", horizon: "#5865f2", ground: "#0b0a2a", cloud: "#eef0ff", ink: "#06051c" },
  // 5. NordVPN : les eaux profondes, sous la lune
  { top: "#030a1e", horizon: "#123a7a", ground: "#020814", cloud: "#9cc8ff", ink: "#010612" },
  { top: "#06143a", horizon: "#1a5ab8", ground: "#020a1a", cloud: "#cfe4ff", ink: "#010510" },
  // La fin : les six logos sur l'eau dorée
  { top: "#1a0e2a", horizon: "#ff9a4a", ground: "#0c0614", cloud: "#ffd28a", ink: "#08040e" },
  { top: "#241030", horizon: "#ffb05a", ground: "#100818", cloud: "#ffe0a8", ink: "#0a050e" },
  // Le plein jour de la rivière vivante : le matin, puis midi
  { top: "#3a74c4", horizon: "#c8e0ea", ground: "#1a3436", cloud: "#ffffff", ink: "#0a1a24" },
  { top: "#4a8ad8", horizon: "#e4eedc", ground: "#203c34", cloud: "#fff8e0", ink: "#0a1a24" },
  // La face cachée : la nuit violette du couchant, avec la même lumière d'or que la rivière
  { top: "#0a0414", horizon: "#2a0e3e", ground: "#06030c", cloud: "#ffc07a", ink: "#08040e" },
  { top: "#140820", horizon: "#4a1a4a", ground: "#0a0410", cloud: "#ffd0a0", ink: "#0a050e" },
];
export const SCENES = 6;
export const FINALE = SCENES;

const KEYS = ["top", "horizon", "ground", "cloud", "ink"] as const;
const UNIFORM = { top: "uTop", horizon: "uMiddle", ground: "uGround", cloud: "uCloud", ink: "uInk" };
const tubes = PALETTES.map((p) => KEYS.map((key) => new Color(p[key])));

export function createUniforms(): Uniforms {
  return {
    uTime: { value: 0 },
    uResolution: { value: new Vector2(1, 1) },
    /** Hauteur de l'horizon à l'écran, de 0 à 1. */
    uHorizon: { value: 0.5 },
    uRoll: { value: 0 },
    /** Le battement de la musique, de 0 à 1 : les lumières respirent avec lui. */
    uBeat: { value: 0 },
    uTop: { value: new Color() },
    uMiddle: { value: new Color() },
    uGround: { value: new Color() },
    uCloud: { value: new Color() },
    uInk: { value: new Color() },
  };
}

const goal = new Color();

/** Rapproche les couleurs de l'ambiance du monde `scene`, à l'avancement `t` (amount 1 : immédiatement). */
export function setMood(uniforms: Uniforms, scene: number, t: number, amount: number) {
  KEYS.forEach((key, i) => {
    goal.lerpColors(tubes[scene * 2][i], tubes[scene * 2 + 1][i], Math.min(Math.max(t, 0), 1));
    (uniforms[UNIFORM[key]].value as Color).lerp(goal, amount);
  });
}

/** Une couleur de palette, pour l'interface. */
export const tube = (scene: number, key: (typeof KEYS)[number]) => PALETTES[scene * 2][key];

/** Commun à tous les shaders : bruit, et couleur du papier à un endroit de l'écran. */
export const PAINT = /* glsl */ `
uniform float uTime, uHorizon, uRoll, uBeat;
uniform vec2 uResolution;
uniform vec3 uTop, uMiddle, uGround, uCloud, uInk;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.1 + 5.0) * 0.28 + noise(p * 4.3 + 9.0) * 0.17;
}

// Le lavis du fond : les objets lointains s'y fondent au lieu de devenir gris.
#define LEVEL (gl_FragCoord.y / uResolution.y + (gl_FragCoord.x / uResolution.x - 0.5) * uResolution.x / uResolution.y * uRoll)
vec3 wash(float y) {
  float up = (y - uHorizon) / max(1.0 - uHorizon, 0.3);
  float down = (uHorizon - y) / max(uHorizon, 0.3);
  vec3 sky = mix(uMiddle, uTop, smoothstep(0.0, 0.95, up));
  vec3 land = mix(uMiddle, uGround, smoothstep(-0.05, 0.98, down));
  return up > 0.0 ? sky : land;
}
`;

/** Rapproche les couleurs d'un mélange entre deux ambiances quelconques (`a` et `b` : numéros de palette, de 0 à 13). */
export function blendMood(uniforms: Uniforms, a: number, b: number, t: number, amount: number) {
  KEYS.forEach((key, i) => {
    goal.lerpColors(tubes[a][i], tubes[b][i], Math.min(Math.max(t, 0), 1));
    (uniforms[UNIFORM[key]].value as Color).lerp(goal, amount);
  });
}
