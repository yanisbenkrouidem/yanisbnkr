import { CanvasTexture, LinearMipmapLinearFilter, RepeatWrapping } from "three";

/** Générateur pseudo-aléatoire à graine : chaque décor est le même à chaque visite. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas2d(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext("2d")! };
}

export function toTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  // La couleur est prémultipliée : les bords secs du pinceau restent propres une fois réduits.
  texture.premultiplyAlpha = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  return texture;
}

export type Stroke = {
  bristles: number;
  width: [number, number];
  light: [number, number];
  /** Teintes sombre et claire (0 à 255). Sans elles, le trait est gris. */
  tint?: [[number, number, number], [number, number, number]];
  /** Position d'un poil (u de -1 à 1) à l'avancement t du geste. */
  at: (t: number, u: number) => [number, number];
  /** Plus c'est élevé, plus les poils lâchent tôt en fin de geste. */
  dry: number;
};

/** Un coup de pinceau : des dizaines de poils qui partent ensemble et lâchent un par un. */
export function paint(ctx: CanvasRenderingContext2D, random: () => number, stroke: Stroke) {
  ctx.lineCap = "round";
  for (let i = 0; i < stroke.bristles; i++) {
    const u = random() * 2 - 1;
    const start = random() * 0.06;
    const end = 1 - random() ** 2.2 * stroke.dry;
    const drift = (random() - 0.5) * 0.12;
    const [low, high] = stroke.light;
    const light = low + (high - low) * random();
    const [dark, pale] = stroke.tint ?? [[0, 0, 0], [255, 255, 255]];
    const color = dark.map((c, k) => Math.round(c + (pale[k] - c) * light));
    ctx.strokeStyle = `rgba(${color.join()},${0.45 + random() * 0.5})`;
    ctx.lineWidth = stroke.width[0] + random() ** 2 * (stroke.width[1] - stroke.width[0]);
    ctx.beginPath();
    for (let k = 0; k <= 14; k++) {
      const t = start + (end - start) * (k / 14);
      const [x, y] = stroke.at(t, Math.max(-1, Math.min(1, u + drift * t)));
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
}

/** Plusieurs variantes d'une même image, côte à côte dans une seule texture. */
export function atlas(
  variants: number,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, variant: number) => void,
) {
  const { canvas, ctx } = canvas2d(width * variants, height);
  for (let v = 0; v < variants; v++) {
    ctx.save();
    ctx.translate(v * width, 0);
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    draw(ctx, v);
    ctx.restore();
  }
  return { texture: toTexture(canvas), variants };
}

/** Papier : des milliers de fibres claires et sombres, qui se raccordent d'un bord à l'autre. */
export function paperTexture() {
  const size = 512;
  const { canvas, ctx } = canvas2d(size, size);
  const random = seeded(77);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    const x = random() * size;
    const y = random() * size;
    const a = (random() - 0.5) * 2.4;
    const l = 4 + random() * 16;
    const bend = (random() - 0.5) * 9;
    const light = random() > 0.5 ? 255 : 0;
    ctx.strokeStyle = `rgba(${light},${light},${light},${0.06 + random() * 0.15})`;
    ctx.lineWidth = 0.5 + random() * 0.8;
    for (const ox of [0, -size]) {
      for (const oy of [0, -size]) {
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.quadraticCurveTo(
          x + ox + Math.cos(a) * l * 0.5 + bend,
          y + oy + Math.sin(a) * l * 0.5 - bend,
          x + ox + Math.cos(a) * l,
          y + oy + Math.sin(a) * l,
        );
        ctx.stroke();
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}
