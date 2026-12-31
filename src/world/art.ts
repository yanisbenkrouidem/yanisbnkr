import { AdditiveBlending, Color, DoubleSide, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { canvas2d, paint, seeded, toTexture, type Stroke } from "./brush";
import { PAINT, type Uniforms } from "./paint";

/**
 * La boîte de peinture : tout ce qu'on voit est peint ici, coup de pinceau par coup de pinceau,
 * dans des toiles que la scène pose ensuite à différentes profondeurs.
 */
type Rgb = [number, number, number];
const hex = (value: string): Rgb => {
  const n = parseInt(value.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
export const tint = (dark: string, light: string): Stroke["tint"] => [hex(dark), hex(light)];
export type Brush = { ctx: CanvasRenderingContext2D; r: () => number };

/** Une toile de `w` sur `h` pixels, peinte une fois au chargement. */
export function canvasTexture(w: number, h: number, seed: number, draw: (b: Brush) => void) {
  const { canvas, ctx } = canvas2d(w, h);
  draw({ ctx, r: seeded(seed) });
  return toTexture(canvas);
}

type Options = { bristles?: number; width?: [number, number]; light?: [number, number]; dry?: number; angle?: number };

/** Remplit un rectangle de longs coups parallèles (`angle` en radians, 0 : horizontal). */
export function fill({ ctx, r }: Brush, x: number, y: number, w: number, h: number, dark: string, light: string, o: Options = {}) {
  const a = o.angle ?? 0;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const along = Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h;
  const across = Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * h;
  const bristles = o.bristles ?? Math.round(Math.min(Math.max((along * across) / 900, 40), 900));
  paint(ctx, r, {
    bristles,
    width: o.width ?? [Math.max(across / 60, 3), Math.max(across / 18, 8)],
    light: o.light ?? [0, 1],
    tint: tint(dark, light),
    dry: o.dry ?? 0.08,
    at: (t, u) => {
      const s = (t - 0.5) * along * 1.08;
      const q = (u * across) / 2;
      return [cx + Math.cos(a) * s - Math.sin(a) * q, cy + Math.sin(a) * s + Math.cos(a) * q];
    },
  });
}

/** Peint seulement à l'intérieur d'une forme. */
export function inside(b: Brush, shape: Path2D, draw: () => void) {
  b.ctx.save();
  b.ctx.clip(shape);
  draw();
  b.ctx.restore();
}

/** Un trait de pinceau qui suit une ligne brisée, de `width` pixels de large. */
export function line(b: Brush, points: [number, number][], width: number, dark: string, light: string, o: Options = {}) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = lengths[lengths.length - 1] || 1;
  const at = (t: number, u: number): [number, number] => {
    const d = t * total;
    let i = 1;
    while (i < points.length - 1 && lengths[i] < d) i++;
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const k = (d - lengths[i - 1]) / Math.max(lengths[i] - lengths[i - 1], 0.001);
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = -(y1 - y0) / len;
    const ny = (x1 - x0) / len;
    return [x0 + (x1 - x0) * k + nx * u * width * 0.5, y0 + (y1 - y0) * k + ny * u * width * 0.5];
  };
  paint(b.ctx, b.r, {
    bristles: o.bristles ?? Math.round(Math.min(Math.max(width * 2.2, 14), 160)),
    width: o.width ?? [Math.max(width / 9, 1.5), Math.max(width / 3.5, 3)],
    light: o.light ?? [0, 1],
    tint: tint(dark, light),
    dry: o.dry ?? 0.1,
    at,
  });
}

/** Une tache arrondie, peinte en tournant. */
export function dab(b: Brush, cx: number, cy: number, rx: number, ry: number, dark: string, light: string, o: Options = {}) {
  paint(b.ctx, b.r, {
    bristles: o.bristles ?? Math.round(Math.min(Math.max(rx * ry / 40, 30), 400)),
    width: o.width ?? [Math.max(rx / 10, 2), Math.max(rx / 3, 5)],
    light: o.light ?? [0, 1],
    tint: tint(dark, light),
    dry: o.dry ?? 0.05,
    at: (t, u) => {
      const a = t * Math.PI * 2.2 + (o.angle ?? 0);
      const s = 0.12 + 0.88 * Math.abs(u);
      return [cx + Math.cos(a) * rx * s, cy + Math.sin(a) * ry * s];
    },
  });
}

/** Un halo doux peint à l'aérographe. */
export function glow({ ctx }: Brush, x: number, y: number, radius: number, color: string, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  const [r, gr, bl] = hex(color);
  g.addColorStop(0, `rgba(${r},${gr},${bl},${alpha})`);
  g.addColorStop(0.4, `rgba(${r},${gr},${bl},${alpha * 0.35})`);
  g.addColorStop(1, `rgba(${r},${gr},${bl},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

type PlaneOptions = {
  /** Distances où l'image se fond dans le lavis du fond. */
  fog?: [number, number];
  /** Additif : la toile éclaire au lieu de couvrir. */
  light?: boolean;
  /** Balancement du haut de la toile (rideaux, herbes, papiers suspendus). */
  sway?: number;
  /** Ancrée en bas (0, par défaut au centre 0.5) ou en haut (1). */
  anchor?: number;
  /** Une seule couleur à la place de celles de la toile : pour les ombres colorées. */
  color?: string;
};

/** Une toile peinte posée dans la scène. Ses uniforms `uGlow` et `uAlpha` règlent sa lumière et sa présence. */
export function canvasPlane(uniforms: Uniforms, texture: Texture, w: number, h: number, o: PlaneOptions = {}) {
  const own = { uGlow: { value: 0 }, uAlpha: { value: 1 } };
  const anchor = o.anchor ?? 0.5;
  const mesh = new Mesh(
    new PlaneGeometry(w, h, 1, 8).translate(0, h * (0.5 - anchor), 0),
    new ShaderMaterial({
      uniforms: { ...uniforms, ...own, uMap: { value: texture }, uColor: { value: new Color(o.color ?? "#000000") }, uTinted: { value: o.color ? 1 : 0 }, uFog: { value: o.fog ?? [60, 200] }, uSway: { value: o.sway ?? 0 }, uLight: { value: o.light ? 1 : 0 } },
      transparent: true,
      depthWrite: !o.light,
      side: DoubleSide,
      blending: o.light ? AdditiveBlending : NormalBlending,
      vertexShader: /* glsl */ `
        ${PAINT}
        uniform float uSway;
        varying vec2 vUv; varying float vDist;
        void main() {
          vUv = uv;
          vec3 p = position;
          float k = uv.y;
          p.x += (sin(uTime * 0.9 + modelMatrix[3].x) + sin(uTime * 2.1) * 0.3) * uSway * k * k;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vDist = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        ${PAINT}
        uniform sampler2D uMap; uniform vec2 uFog; uniform float uGlow, uAlpha, uLight, uTinted; uniform vec3 uColor;
        varying vec2 vUv; varying float vDist;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (uLight > 0.5) {
            vec3 lit = mix(t.rgb, uColor * t.a, uTinted);
            gl_FragColor = vec4(lit * uAlpha * (1.0 + uGlow), 1.0);
            return;
          }
          float a = smoothstep(0.02, 0.5, t.a) * uAlpha;
          if (a < 0.01) discard;
          vec3 c = mix(t.rgb / max(t.a, 0.01), uColor, uTinted) * (1.0 + uGlow);
          c = mix(c, wash(LEVEL), smoothstep(uFog.x, uFog.y, vDist));
          gl_FragColor = vec4(c, a);
        }`,
    }),
  );
  mesh.frustumCulled = false;
  return { mesh, ...own };
}
