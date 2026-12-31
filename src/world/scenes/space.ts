import { Color, Group, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, Vector2, Vector3, type PerspectiveCamera } from "three";
import { canvasPlane, canvasTexture, dab, fill, glow, inside, line } from "../art";
import type { Uniforms } from "../paint";
import { clamp, damp, type Scene } from "../scene";
import { fx, riverArt } from "./riverArt";

/**
 * Ma face cachée : l'autre monde. On y arrive par un tunnel d'étoiles, et on tombe dans le système solaire :
 * le soleil, les planètes qui tournent, les astéroïdes qui passent, les fusées, une comète, un astronaute qui flotte.
 * Deux bulles flottent au milieu : le portfolio et LinkedIn.
 */

type Plane = ReturnType<typeof canvasPlane>;
const uniformsOf = (p: Plane) => (p.mesh.material as ShaderMaterial).uniforms;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Le logo du portfolio, chargé avant que la scène se peigne. */
let ybLogo: HTMLImageElement | null = null;
export async function preloadSpace() {
  const img = new Image();
  img.src = "/yb-logo.png";
  await img.decode().catch(() => {});
  if (img.naturalWidth) ybLogo = img;
}

const planet = (seed: number, dark: string, light: string, bands: [string, string][], spots = 0) =>
  canvasTexture(512, 512, seed, (b) => {
    glow(b, 256, 256, 250, light, 0.35);
    const disc = new Path2D();
    disc.arc(256, 256, 170, 0, Math.PI * 2);
    inside(b, disc, () => {
      fill(b, 80, 80, 360, 360, dark, light, { angle: -0.5 });
      bands.forEach(([d, l], i) => fill(b, 70, 150 + i * 70 + b.r() * 20, 380, 26 + b.r() * 20, d, l, { angle: 0.05 }));
      for (let i = 0; i < spots; i++) dab(b, 140 + b.r() * 230, 140 + b.r() * 230, 16 + b.r() * 30, 12 + b.r() * 22, d0(dark), light);
      // L'ombre de la nuit sur la planète.
      const g = b.ctx.createRadialGradient(190, 190, 60, 256, 256, 200);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,20,0.55)");
      b.ctx.fillStyle = g;
      b.ctx.fillRect(0, 0, 512, 512);
    });
  });
const d0 = (c: string) => c;

/** Éteint doucement une toile vers ses bords : jamais de cadre visible. */
const soften = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  ctx.translate(w / 2, h / 2);
  ctx.scale(w / 2, h / 2);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.55, "rgba(0,0,0,0.8)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
};

/** Une nébuleuse : des nuages de couleur peints en couches de lumière. */
const nebula = (seed: number, colors: string[]) =>
  canvasTexture(1024, 1024, seed, (b) => {
    for (let i = 0; i < 70; i++) {
      const a = b.r() * Math.PI * 2;
      const r = Math.pow(b.r(), 0.7) * 380;
      glow(b, 512 + Math.cos(a) * r, 512 + Math.sin(a) * r * 0.7, 80 + b.r() * 220, colors[Math.floor(b.r() * colors.length)], 0.18 + b.r() * 0.22);
    }
    for (let i = 0; i < 260; i++) glow(b, b.r() * 1024, b.r() * 1024, 2 + b.r() * 5, "#fff1e2", 0.5 + b.r() * 0.5);
    soften(b.ctx, 1024, 1024);
  });

function paintSpace() {
  return {
    nebulaA: nebula(830, ["#ff5a7a", "#6a2a7a", "#ff7a4a", "#3a1660"]),
    nebulaB: nebula(831, ["#3a74c4", "#6a2a7a", "#b07ac8", "#1a0c3a"]),
    nebulaC: nebula(832, ["#ffc07a", "#ff7a4a", "#b07ac8"]),
    milky: canvasTexture(2048, 512, 833, (b) => {
      glow(b, 1024, 256, 900, "#b8a8e0", 0.12);
      for (let i = 0; i < 40; i++) glow(b, b.r() * 2048, 256 + (b.r() - 0.5) * 200, 60 + b.r() * 160, i % 3 ? "#e8d8f0" : "#ffd0a0", 0.08 + b.r() * 0.1);
      for (let i = 0; i < 5000; i++) {
        const y = 256 + (b.r() + b.r() + b.r() - 1.5) * 170;
        b.ctx.fillStyle = `rgba(255,255,255,${0.2 + b.r() * 0.8})`;
        b.ctx.fillRect(b.r() * 2048, y, 1 + b.r() * 2, 1 + b.r() * 2);
      }
      soften(b.ctx, 2048, 512);
    }),
    galaxy: canvasTexture(1024, 1024, 834, (b) => {
      glow(b, 512, 512, 500, "#b07ac8", 0.25);
      for (let arm = 0; arm < 3; arm++) {
        for (let i = 0; i < 900; i++) {
          const t = b.r() * 4.2;
          const a = arm * ((Math.PI * 2) / 3) + t * 1.4 + (b.r() - 0.5) * 0.5;
          const r = 30 + t * 100 + (b.r() - 0.5) * 40;
          const x = 512 + Math.cos(a) * r;
          const y = 512 + Math.sin(a) * r;
          if (i % 7 === 0) glow(b, x, y, 14 + b.r() * 24, b.r() < 0.5 ? "#e8c8f0" : "#ffd0a0", 0.3);
          b.ctx.fillStyle = `rgba(255,255,255,${0.3 + b.r() * 0.7})`;
          b.ctx.fillRect(x, y, 1.5 + b.r() * 2, 1.5 + b.r() * 2);
        }
      }
      glow(b, 512, 512, 120, "#fff0d0", 1);
      glow(b, 512, 512, 40, "#ffffff", 1);
      soften(b.ctx, 1024, 1024);
    }),
    disk: canvasTexture(1024, 1024, 835, (b) => {
      const { ctx } = b;
      for (let i = 0; i < 260; i++) {
        const r = 190 + Math.pow(b.r(), 1.5) * 300;
        const a0 = b.r() * Math.PI * 2;
        ctx.strokeStyle = `hsla(${20 + b.r() * 30}, 100%, ${55 + b.r() * 35}%, ${0.25 + b.r() * 0.5})`;
        ctx.lineWidth = 2 + b.r() * 6;
        ctx.beginPath();
        ctx.arc(512, 512, r, a0, a0 + 0.6 + b.r() * 2.4);
        ctx.stroke();
      }
      glow(b, 512, 512, 260, "#ffb060", 0.6);
    }),
    hole: canvasTexture(512, 512, 836, (b) => {
      glow(b, 256, 256, 250, "#ff9a3a", 0.5);
      const { ctx } = b;
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.arc(256, 256, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,230,190,0.95)";
      ctx.lineWidth = 6;
      ctx.shadowColor = "#ffb060";
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(256, 256, 96, 0, Math.PI * 2);
      ctx.stroke();
    }),
    moon: canvasTexture(256, 256, 837, (b) => {
      const disc = new Path2D();
      disc.arc(128, 128, 100, 0, Math.PI * 2);
      inside(b, disc, () => {
        fill(b, 20, 20, 216, 216, "#6a6a72", "#d8d8e0", { angle: -0.6 });
        for (let i = 0; i < 12; i++) {
          const x = 50 + b.r() * 156;
          const y = 50 + b.r() * 156;
          const r = 6 + b.r() * 16;
          dab(b, x, y, r, r, "#4a4a52", "#8a8a92");
          dab(b, x - r * 0.25, y - r * 0.25, r * 0.6, r * 0.6, "#8a8a92", "#b8b8c0");
        }
      });
    }),
    clouds: canvasTexture(512, 512, 838, (b) => {
      const disc = new Path2D();
      disc.arc(256, 256, 170, 0, Math.PI * 2);
      inside(b, disc, () => {
        for (let i = 0; i < 16; i++) dab(b, 110 + b.r() * 290, 110 + b.r() * 290, 30 + b.r() * 70, 6 + b.r() * 12, "#f0e0e0", "#fff1e2", { light: [0.6, 1] });
      });
    }),
    rim: canvasTexture(512, 512, 839, ({ ctx }) => {
      const g = ctx.createRadialGradient(256, 256, 150, 256, 256, 230);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.15, "rgba(255,255,255,0.9)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
    }),
    station: canvasTexture(512, 256, 840, (b) => {
      for (const x of [20, 330]) {
        inside(b, (() => { const p = new Path2D(); p.rect(x, 80, 160, 96); return p; })(), () => fill(b, x, 80, 160, 96, "#0a1a4a", "#2a5aaa", { angle: Math.PI / 2 }));
        for (let k = 1; k < 4; k++) line(b, [[x + k * 40, 82], [x + k * 40, 174]], 3, "#8aa0d0", "#c8d8ff");
      }
      line(b, [[180, 128], [330, 128]], 10, "#8a8a92", "#d8d8e0");
      dab(b, 256, 128, 46, 36, "#9a9aa2", "#f0f0f8");
      dab(b, 256, 128, 14, 14, "#ffd040", "#ffffff");
      line(b, [[256, 92], [256, 40]], 4, "#8a8a92", "#d8d8e0");
      dab(b, 256, 38, 10, 10, "#ff3a3a", "#ffaaaa");
    }),
    sun: canvasTexture(512, 512, 801, (b) => {
      glow(b, 256, 256, 255, "#ffb040", 0.7);
      dab(b, 256, 256, 120, 120, "#ff8a1a", "#fff0a0");
      for (let i = 0; i < 14; i++) dab(b, 190 + b.r() * 130, 190 + b.r() * 130, 14 + b.r() * 18, 10 + b.r() * 14, "#ffc040", "#ffffff", { light: [0.6, 1] });
    }),
    earth: planet(802, "#1a2a6a", "#3a74c4", [], 0),
    earthLand: canvasTexture(512, 512, 803, (b) => {
      const disc = new Path2D();
      disc.arc(256, 256, 170, 0, Math.PI * 2);
      inside(b, disc, () => {
        for (let i = 0; i < 9; i++) dab(b, 130 + b.r() * 250, 130 + b.r() * 250, 30 + b.r() * 50, 20 + b.r() * 40, "#2a4a3a", "#7a9a6a");
        for (let i = 0; i < 6; i++) dab(b, 120 + b.r() * 270, 120 + b.r() * 270, 40 + b.r() * 40, 8 + b.r() * 8, "#f0e4e0", "#fff1e2");
      });
    }),
    mars: planet(804, "#7a2a10", "#ff7a3a", [["#a03a18", "#e06a30"]], 6),
    gas: planet(805, "#8a5a2a", "#f0c080", [["#b07a40", "#f8d8a0"], ["#7a4a20", "#c89050"], ["#c08850", "#ffe0b0"]]),
    ice: planet(806, "#4a3a7a", "#c8b4e8", [["#6a5a9a", "#e8d8f0"]]),
    ring: canvasTexture(1024, 256, 807, ({ ctx }) => {
      ctx.translate(512, 128);
      ctx.scale(1, 0.22);
      for (const [r, w, c] of [[440, 34, "rgba(240,210,160,0.85)"], [380, 20, "rgba(200,170,120,0.7)"], [330, 12, "rgba(255,230,190,0.6)"]] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }),
    rock: canvasTexture(256, 256, 808, (b) => {
      const p = new Path2D("M60 120 C50 70 110 40 150 52 C200 60 220 110 206 150 C196 200 130 214 96 196 C64 180 66 150 60 120 Z");
      inside(b, p, () => {
        fill(b, 40, 30, 190, 200, "#2a2420", "#7a7068", { angle: -0.6 });
        for (let i = 0; i < 6; i++) dab(b, 90 + b.r() * 90, 80 + b.r() * 90, 10 + b.r() * 12, 8 + b.r() * 10, "#1a1614", "#4a4440");
      });
    }),
    rocket: canvasTexture(256, 512, 809, (b) => {
      const body = new Path2D("M128 30 C170 80 176 180 172 330 L84 330 C80 180 86 80 128 30 Z");
      inside(b, body, () => fill(b, 70, 20, 120, 320, "#c8c0b8", "#ffffff", { angle: Math.PI / 2 }));
      const nose = new Path2D("M128 30 C150 54 160 80 164 100 L92 100 C96 80 106 54 128 30 Z");
      inside(b, nose, () => fill(b, 80, 20, 100, 90, "#c83a3a", "#ff7a4a"));
      dab(b, 128, 170, 26, 26, "#3a1660", "#b07ac8");
      dab(b, 128, 170, 14, 14, "#ffd0a0", "#fff1e2");
      for (const s of [-1, 1]) {
        const fin = new Path2D(`M${128 + s * 42} 260 L${128 + s * 78} 350 L${128 + s * 42} 330 Z`);
        inside(b, fin, () => fill(b, 40, 250, 180, 110, "#a02a3a", "#ff7a4a"));
      }
    }),
    flame: canvasTexture(128, 256, 810, (b) => {
      glow(b, 64, 60, 60, "#ffb040", 0.9);
      dab(b, 64, 80, 26, 70, "#ff6a1a", "#fff0a0", { light: [0.5, 1] });
    }),
    astronaut: canvasTexture(256, 320, 811, (b) => {
      line(b, [[90, 200], [60, 290]], 34, "#c8c8c8", "#ffffff");
      line(b, [[166, 200], [196, 290]], 34, "#c8c8c8", "#ffffff");
      line(b, [[80, 130], [36, 180]], 28, "#c8c8c8", "#ffffff");
      line(b, [[176, 130], [224, 90]], 28, "#c8c8c8", "#ffffff");
      dab(b, 128, 160, 58, 70, "#c8c8c8", "#ffffff");
      dab(b, 128, 80, 54, 52, "#c8c8c8", "#ffffff");
      dab(b, 134, 82, 36, 30, "#1a0c24", "#6a2a7a");
      dab(b, 146, 72, 10, 7, "#ffd0a0", "#fff1e2");
      fill(b, 100, 150, 56, 24, "#c83a3a", "#ff7a4a");
    }),
    saucer: canvasTexture(256, 160, 812, (b) => {
      dab(b, 128, 70, 46, 40, "#6a2a7a", "#e8c8f0", { light: [0.4, 1] });
      dab(b, 128, 100, 116, 28, "#4a3a5a", "#e8d8e0");
      for (let i = 0; i < 5; i++) dab(b, 50 + i * 39, 104, 8, 6, "#ffd040", "#ffffff");
    }),
    comet: canvasTexture(512, 128, 813, (b) => {
      const g = b.ctx.createLinearGradient(0, 0, 440, 0);
      g.addColorStop(0, "rgba(160,220,255,0)");
      g.addColorStop(1, "rgba(220,240,255,0.9)");
      b.ctx.fillStyle = g;
      b.ctx.beginPath();
      b.ctx.moveTo(0, 64);
      b.ctx.lineTo(440, 40);
      b.ctx.lineTo(440, 88);
      b.ctx.closePath();
      b.ctx.fill();
      glow(b, 450, 64, 60, "#fff1e2", 1);
    }),
    bubble: (kind: "linkedin" | "portfolio", named: boolean) =>
      canvasTexture(512, 512, kind === "linkedin" ? 820 : 821, (b) => {
        const { ctx } = b;
        const pad = new Path2D();
        pad.arc(256, 256, 236, 0, Math.PI * 2);
        inside(b, pad, () => fill(b, 0, 0, 512, 512, "#d8ccb4", "#fff8ea", { angle: 0.6 }));
        ctx.save();
        // Sans le nom, le logo est centré ; avec, il remonte pour lui faire de la place, comme sur la rivière.
        ctx.translate(256, named ? 206 : 256);
        ctx.scale(named ? 0.72 : 0.82, named ? 0.72 : 0.82);
        ctx.translate(-256, -256);
        const box = new Path2D();
        box.roundRect(106, 106, 300, 300, 70);
        if (kind === "linkedin") {
          inside(b, box, () => fill(b, 80, 80, 360, 360, "#0a4a9a", "#1a7ae0", { angle: 0.4 }));
          dab(b, 186, 176, 22, 22, "#e8f0ff", "#ffffff");
          fill(b, 166, 214, 40, 130, "#e8f0ff", "#ffffff", { angle: Math.PI / 2 });
          const n = new Path2D("M230 214 L268 214 L268 236 C282 214 306 208 326 212 C352 218 362 240 362 272 L362 344 L322 344 L322 280 C322 260 314 250 298 250 C280 250 270 262 270 282 L270 344 L230 344 Z");
          inside(b, n, () => fill(b, 220, 200, 150, 150, "#e8f0ff", "#ffffff"));
        } else {
          inside(b, box, () => fill(b, 80, 80, 360, 360, "#12081a", "#2a1a34", { angle: 0.4 }));
          if (ybLogo) {
            const s = 220 / Math.max(ybLogo.naturalWidth, ybLogo.naturalHeight);
            const w = ybLogo.naturalWidth * s;
            const h = ybLogo.naturalHeight * s;
            ctx.drawImage(ybLogo, 256 - w / 2, 256 - h / 2, w, h);
          } else {
            ctx.fillStyle = "#fff1e2";
            ctx.font = "150px Hand";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("YB", 256, 262);
          }
        }
        ctx.restore();
        if (!named) return;
        ctx.fillStyle = "#2a1a14";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        let size = 64;
        const word = kind === "linkedin" ? "LINKEDIN" : "PORTFOLIO";
        do ctx.font = `${size--}px Hand`;
        while (ctx.measureText(word).width > 300 && size > 20);
        ctx.fillText(word, 256, 412);
      }),
  };
}

export function space(uniforms: Uniforms): Scene {
  const art = riverArt();
  const own = paintSpace();
  const group = new Group();
  const add = <T extends Plane>(p: T) => (group.add(p.mesh), p);

  // Le grand fond : la voie lactée, trois nébuleuses, une galaxie spirale, un trou noir qui avale la lumière.
  const milky = add(canvasPlane(uniforms, own.milky, 420, 105, { light: true }));
  milky.mesh.position.set(0, 8, -150);
  milky.mesh.rotation.z = -0.35;
  const nebulae = [
    { tex: own.nebulaA, at: [-50, 20, -125], size: 110, spin: 0.006 },
    { tex: own.nebulaB, at: [60, -10, -130], size: 120, spin: -0.005 },
    { tex: own.nebulaC, at: [20, 40, -140], size: 90, spin: 0.004 },
  ].map((n) => {
    const p = add(canvasPlane(uniforms, n.tex, n.size, n.size, { light: true }));
    p.mesh.position.set(n.at[0], n.at[1], n.at[2]);
    return { ...n, p };
  });
  const galaxy = add(canvasPlane(uniforms, own.galaxy, 26, 26, { light: true }));
  galaxy.mesh.position.set(38, 22, -110);
  const holeGroup = new Group();
  holeGroup.position.set(42, -6, -95);
  holeGroup.rotation.z = 0.3;
  const diskBack = canvasPlane(uniforms, own.disk, 30, 30, { light: true });
  const tilt = new Group();
  tilt.scale.y = 0.28;
  tilt.add(diskBack.mesh);
  const hole = canvasPlane(uniforms, own.hole, 12, 12);
  const halo = canvasPlane(uniforms, own.disk, 13, 13, { light: true });
  holeGroup.add(tilt, halo.mesh, hole.mesh);
  hole.mesh.position.z = 0.1;
  group.add(holeGroup);

  // Le système solaire : le soleil au fond, les planètes qui tournent autour.
  const sunRays = add(canvasPlane(uniforms, art.rays, 40, 40, { light: true, color: "#ffc07a" }));
  const corona = add(canvasPlane(uniforms, art.rays, 30, 30, { light: true, color: "#ff7a4a" }));
  const sun = add(canvasPlane(uniforms, own.sun, 22, 22, { light: true }));
  const SUN = new Vector3(-24, 12, -75);
  sunRays.mesh.position.copy(SUN).add(new Vector3(0, 0, -1));
  sun.mesh.position.copy(SUN);
  corona.mesh.position.copy(SUN).add(new Vector3(0, 0, -0.5));
  // [x, y] à l'écran (de -1 à 1), en large puis en hauteur, et la profondeur.
  const planets = [
    { tex: own.mars, size: 3.4, wide: [-0.42, 0.6], tall: [-0.62, 0.78], z: -40, r: 0, speed: 0, tilt: 0, phase: 1 },
    { tex: own.earth, size: 5, wide: [0.14, 0.78], tall: [0.58, 0.6], z: -46, r: 0, speed: 0, tilt: 0, phase: 3, land: true },
    { tex: own.ice, size: 6, wide: [0.62, 0.42], tall: [-0.72, 0.42], z: -58, r: 0, speed: 0, tilt: 0, phase: 2 },
    { tex: own.gas, size: 9, wide: [0.98, -0.9], tall: [0.95, -0.92], z: -6, r: 0, speed: 0, tilt: 0, phase: 5, ring: true },
  ].map((o) => {
    const p = add(canvasPlane(uniforms, o.tex, o.size, o.size));
    const land = o.land ? add(canvasPlane(uniforms, own.earthLand, o.size, o.size)) : null;
    const ring = o.ring ? add(canvasPlane(uniforms, own.ring, o.size * 2.4, o.size * 0.6)) : null;
    if (ring) ring.mesh.rotation.z = 0.25;
    const rim = add(canvasPlane(uniforms, own.rim, o.size * 1.05, o.size * 1.05, { light: true, color: o.land ? "#8ab0e0" : o.ring ? "#ffd8a0" : o.tex === own.mars ? "#ff8a5a" : "#c8b4e8" }));
    rim.uAlpha.value = 0.5;
    const cloud = o.land ? add(canvasPlane(uniforms, own.clouds, o.size, o.size)) : null;
    const moonP = o.land ? add(canvasPlane(uniforms, own.moon, o.size * 0.3, o.size * 0.3)) : null;
    return { ...o, p, land, ring, rim, cloud, moonP };
  });
  // L'orbite de chaque planète, en pointillés de lumière.
  const orbitDots = planets.flatMap((o) =>
    Array.from({ length: 48 }, (_, i) => {
      const d = add(canvasPlane(uniforms, art.drop, 0.35, 0.35, { light: true, color: "#c8b4e8" }));
      const a = (i / 48) * Math.PI * 2;
      d.mesh.position.set(SUN.x + Math.cos(a) * o.r, SUN.y + Math.sin(a) * o.r * o.tilt, SUN.z + Math.sin(a) * o.r * 0.5);
      d.uAlpha.value = 0.25;
      return d;
    }),
  );

  // Les étoiles qui scintillent, plus près que le fond.
  const stars = Array.from({ length: 90 }, () => {
    const p = add(canvasPlane(uniforms, art.drop, 0.3, 0.3, { light: true, color: pick(["#fff1e2", "#ffd0a0", "#e8d8f0"]) }));
    p.mesh.position.set(rand(-60, 60), rand(-20, 35), rand(-55, -20));
    return { p, phase: rand(0, 6), size: rand(0.6, 2) };
  });

  // Les astéroïdes qui passent en tournoyant.
  const rocks = Array.from({ length: 16 }, () => {
    const p = add(canvasPlane(uniforms, own.rock, 1, 1));
    const r = { p, v: new Vector3(), spin: 0, size: 1 };
    const reset = (first = false) => {
      r.size = rand(0.5, 2.2);
      const z = rand(-34, -22);
      r.p.mesh.position.set(first ? rand(-35, 35) : rand(-44, -38), rand(9, 16), z);
      r.size = rand(0.4, 1.2);
      r.v.set(rand(1, 3.2), rand(-0.4, 0.4), 0);
      r.spin = rand(-1.5, 1.5);
      r.p.mesh.scale.setScalar(r.size);
    };
    reset(true);
    return Object.assign(r, { reset });
  });

  // La ceinture d'astéroïdes entre la planète rouge et la géante.
  const belt = Array.from({ length: 90 }, () => {
    const p = add(canvasPlane(uniforms, own.rock, 1, 1));
    const size = rand(0.25, 0.9);
    p.mesh.scale.setScalar(size);
    p.uGlow.value = -0.25;
    return { p, a: rand(0, Math.PI * 2), r: rand(28, 33), y: rand(-1, 1), spin: rand(-1, 1) };
  });
  // La station spatiale, qui tourne lentement sur elle-même.
  const station = add(canvasPlane(uniforms, own.station, 5, 2.5));
  // La poussière d'étoiles, tout près, qui donne la profondeur.
  const dust = Array.from({ length: 50 }, () => {
    const p = add(canvasPlane(uniforms, art.drop, 0.08, 0.08, { light: true, color: "#e8d8f0" }));
    p.mesh.position.set(rand(-8, 8), rand(-4, 6), rand(0, 7));
    return { p, v: rand(0.1, 0.4) };
  });
  // Un clic dans le vide : une étoile explose, une onde de lumière s'étale.
  const waves = [0, 1, 2].map(() => {
    const p = add(canvasPlane(uniforms, art.ring, 4, 4, { light: true, color: "#ffd0a0" }));
    p.mesh.visible = false;
    return { p, t: -1 };
  });
  let wasHolding = false;
  const probe = new Vector3();

  // Les fusées : elles décollent, traversent, laissent une traînée.
  const rockets = [0, 1].map(() => {
    const body = add(canvasPlane(uniforms, own.rocket, 0.9, 1.8));
    const flame = add(canvasPlane(uniforms, own.flame, 0.5, 1, { light: true }));
    body.mesh.visible = flame.mesh.visible = false;
    return { body, flame, t: -1, from: new Vector3(), to: new Vector3(), bend: 0, dur: 6 };
  });
  const astronaut = add(canvasPlane(uniforms, own.astronaut, 1.6, 2));
  const saucer = add(canvasPlane(uniforms, own.saucer, 2.2, 1.4));
  const comet = add(canvasPlane(uniforms, own.comet, 9, 2.2, { light: true }));
  saucer.mesh.visible = comet.mesh.visible = false;

  // Les étincelles : traînées de fusée, poussière d'étoiles.
  const sparks = Array.from({ length: 140 }, () => {
    const p = add(canvasPlane(uniforms, art.drop, 0.22, 0.22, { light: true, color: "#ffffff" }));
    p.mesh.visible = false;
    return { p, v: new Vector3(), life: 0, decay: 1, size: 1 };
  });
  let nextSpark = 0;
  const emit = (x: number, y: number, z: number, vx: number, vy: number, vz: number, color: string, size = 1, decay = 1) => {
    const s = sparks[nextSpark];
    nextSpark = (nextSpark + 1) % sparks.length;
    s.p.mesh.position.set(x, y, z);
    s.v.set(vx, vy, vz);
    s.life = 1;
    s.decay = decay;
    s.size = size;
    (uniformsOf(s.p).uColor.value as Color).set(color);
  };

  // Le tunnel : un seul dessin sur tout l'écran. Des parois de lumière qui tournent, des traits d'étoiles qui filent,
  // des anneaux qui passent, et au bout une lumière blanche qui grandit jusqu'à nous ouvrir l'espace.
  const tunnelU = { uPhase: { value: 0 }, uT: { value: 0 }, uAspect: { value: 1 }, uLook: { value: new Vector2() } };
  const tunnel = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: tunnelU,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: NormalBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uPhase, uT, uAspect; uniform vec2 uLook;
        varying vec2 vUv;
        float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
        float hash2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float vnoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
        }
        // Le nuancier du site : nuit violette, prune, rose, corail, or. Rien d'autre.
        vec3 palette(float t) {
          t = fract(t);
          vec3 a = vec3(0.23, 0.09, 0.38), b = vec3(0.42, 0.16, 0.48), c = vec3(1.0, 0.35, 0.48), d = vec3(1.0, 0.48, 0.29), e = vec3(1.0, 0.75, 0.48);
          float s = t * 4.0;
          vec3 col = mix(a, b, clamp(s, 0.0, 1.0));
          col = mix(col, c, clamp(s - 1.0, 0.0, 1.0));
          col = mix(col, d, clamp(s - 2.0, 0.0, 1.0));
          col = mix(col, e, clamp(s - 3.0, 0.0, 1.0));
          // On revient en douceur vers le violet pour boucler sans couture.
          return mix(col, a, smoothstep(0.85, 1.0, t));
        }
        void main() {
          float ph = uPhase;
          // On accélère, on file, puis la lumière du bout nous avale.
          float speed = smoothstep(0.0, 0.35, ph) * (1.0 - smoothstep(0.7, 0.95, ph) * 0.5);
          float travel = uT * (0.6 + 7.0 * speed);
          vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
          p += uLook * 0.06 * (1.0 - ph);
          // Le tunnel tourne : le fond se décale, les bords restent, comme un virage qui approche.
          float r0 = length(p);
          float z0 = 0.32 / max(r0, 0.002);
          vec2 bend = vec2(sin(uT * 0.6 + travel * 0.08), cos(uT * 0.45 + travel * 0.06)) * 0.12;
          p -= bend * (1.0 - smoothstep(0.0, 0.6, r0));
          float r = length(p);
          float a = atan(p.y, p.x);
          float z = 0.32 / max(r, 0.002);
          float v = z + travel;
          float u = a / 6.2831 + 0.5;
          vec2 ring = vec2(cos(a), sin(a));

          // Les parois : des panneaux bombés, séparés par des joints sombres.
          float panels = 18.0;
          float pu = fract(u * panels);
          float bulge = 0.55 + 0.45 * sin(pu * 3.1416);
          float joint = smoothstep(0.0, 0.05, pu) * smoothstep(1.0, 0.95, pu);
          float seg = fract(v * 0.5);
          float plate = smoothstep(0.0, 0.03, seg) * smoothstep(1.0, 0.97, seg);
          float n = vnoise(ring * 3.0 + vec2(v * 0.9, -v * 0.6)) * 0.6 + vnoise(ring * 9.0 + vec2(v * 2.3, v * 1.7)) * 0.4;
          // La lumière vient du haut du tunnel et du bout.
          float top = 0.6 + 0.4 * sin(a + 1.2);
          vec3 wall = mix(vec3(0.07, 0.03, 0.13), palette(0.18 + n * 0.25 + v * 0.01), 0.55);
          wall *= bulge * top * (0.55 + 0.45 * joint * plate) * (0.75 + n * 0.5);

          // Les arceaux de lumière : fins, ils défilent et se resserrent au loin.
          float dv = fwidth(v);
          float fr = abs(fract(v * 0.5) - 0.5) * 2.0;
          float rib = 1.0 - smoothstep(0.0, 0.06 + dv * 1.5 + speed * 0.1, 1.0 - fr);
          float which = floor(v * 0.5);
          float hot = step(0.66, hash(which));
          vec3 ribCol = mix(vec3(1.0, 0.62, 0.42), vec3(1.0, 0.85, 0.6), hash(which + 3.0));
          wall += ribCol * rib * (0.35 + hot * 1.1) * (0.6 + 0.4 * top);
          // Des lignes de guidage qui courent le long des parois.
          float rail = (1.0 - smoothstep(0.0, 0.012, abs(fract(u * 4.0 + 0.125) - 0.5) - 0.488));
          float pulse = pow(fract(v * 0.15 - uT * 0.2), 8.0);
          wall += vec3(1.0, 0.45, 0.4) * rail * (0.15 + pulse * 1.4);

          // La profondeur : le loin se perd dans la lumière d'or du bout.
          float fog = exp(-max(z - 0.35, 0.0) * 0.16);
          vec3 endLight = mix(vec3(1.0, 0.75, 0.48), vec3(1.0, 0.945, 0.886), smoothstep(0.0, 0.08, 0.1 - r));
          vec3 c = mix(endLight * 0.9, wall, fog);
          // Les poussières collées aux parois, étirées par la vitesse.
          float bins = 90.0;
          float id = floor(u * bins);
          float h = hash(id);
          float lane = abs(fract(u * bins) - 0.5) * 2.0;
          float along = fract(z * (0.2 + h * 0.2) - travel * (0.3 + h * 0.3) * 0.5 + h * 7.0);
          float dust = smoothstep(1.0 - 0.06 - speed * 0.25, 1.0, along) * smoothstep(1.0, 0.3, lane) * step(0.82, h);
          c += vec3(1.0, 0.93, 0.85) * dust * (0.3 + speed) * fog;

          // La lumière du bout grandit et remplit tout à la fin.
          float open = smoothstep(0.6, 0.92, ph);
          float core = exp(-r * mix(14.0, 0.7, open));
          c += vec3(1.0, 0.945, 0.886) * core * (0.35 + 2.6 * open);
          // Bords de lentille et vignette.
          c.r += c.r * 0.1 * r;
          c *= 1.0 - smoothstep(0.5, 1.1, r) * 0.6;
          float alpha = smoothstep(0.0, 0.08, ph) * (1.0 - smoothstep(0.88, 1.0, ph));
          gl_FragColor = vec4(c, alpha);
        }`,
    }),
  );
  tunnel.frustumCulled = false;
  tunnel.renderOrder = 999;
  group.add(tunnel);
  let warpT = 0;

  // Les deux bulles : le portfolio et LinkedIn.
  const spots = [new Vector3(-2.2, 1.4, 0), new Vector3(2.2, 1.4, 0)];
  const COLORS = [["#fff1e2", "#ffc07a", "#c8b4e8"], ["#3a74c4", "#fff1e2", "#ffd0a0"]];
  const bubbles = (["portfolio", "linkedin"] as const).map((kind, i) => {
    const rays = add(canvasPlane(uniforms, art.rays, 5.4, 5.4, { light: true, color: COLORS[i][0] }));
    const halo = add(canvasPlane(uniforms, art.halo, 3.8, 3.8, { light: true }));
    const orbit = add(canvasPlane(uniforms, own.ring, 5.4, 1.3));
    const pad = add(canvasPlane(uniforms, own.bubble(kind, false), 2.2, 2.2));
    // Le nom n'apparaît qu'au survol.
    const named = add(canvasPlane(uniforms, own.bubble(kind, true), 2.2, 2.2));
    named.uAlpha.value = 0;
    const moonlet = add(canvasPlane(uniforms, art.drop, 0.5, 0.5, { light: true, color: COLORS[i][1] }));
    return { rays, halo, pad, named, orbit, moonlet, hover: 0, pop: 0 };
  });

  /** Le point de la scène qui tombe à l'endroit (nx, ny) de l'écran, à la profondeur z. */
  const spot = new Vector3();
  const place = (v: Vector3, nx: number, ny: number, z: number, camera: PerspectiveCamera) => {
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const d = camBase.z - z;
    return v.set(camBase.x + nx * tan * camera.aspect * d, camBase.y + ny * tan * d, z);
  };
  let warp = 0;
  /** L'arrivée : on tombe depuis la rivière, de haut en bas, et tout se pose. */
  let fall = 0;
  const test = new URLSearchParams(location.search).get("espace");
  let narrow = false;
  const camBase = new Vector3(0, 1.2, 9);
  const timers = { rocket: 1.5, saucer: 9, comet: 4, ding: 3 };
  const saucerS = { t: -1, dir: 1, y: 6 };
  const cometS = { t: -1 };

  return {
    group,
    sky: { stars: 1, rays: 0, haze: 0 },
    gesture: "hold",
    progress: 0,
    target: spots[0],
    links: spots,
    mood: [14, 15, 0.35],
    enter(camera: PerspectiveCamera) {
      // Pour les essais : ?espace=calme arrive sans le tunnel, ?espace=tunnel reste dedans.
      warp = test === "tunnel" ? 1 : 0;
      fall = 0;
      warpT = 0;
      camera.position.copy(camBase);
      camera.rotation.set(0, 0, 0, "YXZ");
      fx("bourrasque", -14, 0.6);
    },
    update(dt, time, beat, input, camera) {
      const scene = this as Scene & { focus?: number | null };
      narrow = camera.aspect < 1;
      place(spots[0], narrow ? 0 : -0.3, narrow ? 0.2 : -0.02, 0, camera);
      place(spots[1], narrow ? 0 : 0.3, narrow ? -0.3 : -0.02, 0, camera);
      // Les bulles gardent la même part de l'écran, du téléphone à la tablette et au grand écran.
      const viewH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camBase.z;
      const size = Math.min(1.1, (0.28 * Math.min(viewH, viewH * camera.aspect)) / 2.2);

      // Le tunnel : on fonce, puis tout ralentit et le système solaire apparaît.
      warp = test === "tunnel" ? 0.45 : Math.max(warp - dt / 3.2, 0);
      warpT += dt;
      const phase = 1 - warp;
      tunnelU.uPhase.value = phase;
      tunnelU.uT.value = warpT;
      tunnelU.uAspect.value = camera.aspect;
      tunnelU.uLook.value.set(input.x, input.y);
      tunnel.visible = warp > 0.001;
      const fell = fall;
      fall = Math.max(fall - dt / 2.8, 0);
      if (fell > 0.25 && fall <= 0.25) bubbles.forEach((bb) => (bb.pop = 1));
      const arrive = Math.min(clamp((phase - 0.82) / 0.18), clamp(1 - fall * 1.4));

      // Le cadre : le soleil en haut à gauche, la galaxie au loin à droite, la nébuleuse en diagonale.
      place(SUN, narrow ? -1 : -0.92, narrow ? 0.98 : 0.9, -75, camera);
      sun.mesh.position.copy(SUN);
      sunRays.mesh.position.copy(SUN).add(new Vector3(0, 0, -1));
      corona.mesh.position.copy(SUN).add(new Vector3(0, 0, -0.5));
      place(galaxy.mesh.position, narrow ? -0.1 : 0.8, narrow ? 0.92 : 0.74, -110, camera);
      place(nebulae[0].p.mesh.position, narrow ? -0.4 : -0.5, narrow ? 0.5 : 0.35, -125, camera);
      place(nebulae[1].p.mesh.position, narrow ? 0.4 : 0.55, narrow ? -0.45 : -0.4, -130, camera);
      nebulae[2].p.mesh.visible = false;
      milky.mesh.position.set(0, camBase.y, -150);

      // Le soleil respire, les planètes tournent.
      sun.mesh.scale.setScalar(1 + Math.sin(time * 1.3) * 0.03 + beat * 0.04);
      sunRays.mesh.rotation.z += dt * 0.08;
      sun.uAlpha.value = arrive;
      sunRays.uAlpha.value = arrive * 0.7;
      for (const o of planets) {
        const [nx, ny] = narrow ? o.tall : o.wide;
        place(spot, nx + Math.sin(time * 0.05 + o.phase) * 0.02, ny + Math.cos(time * 0.07 + o.phase) * 0.015, o.z, camera);
        const { x, y, z } = spot;
        o.p.mesh.position.set(x, y, z);
        o.p.mesh.rotation.z = Math.sin(time * 0.1 + o.phase) * 0.05;
        o.p.uAlpha.value = arrive;
        if (o.land) {
          o.land.mesh.position.set(x, y, z + 0.01);
          o.land.mesh.rotation.z = time * 0.2;
          o.land.uAlpha.value = arrive;
        }
        if (o.ring) {
          o.ring.mesh.position.set(x, y, z + 0.02);
          o.ring.uAlpha.value = arrive;
        }
        o.rim.mesh.position.set(x, y, z - 0.01);
        o.rim.uAlpha.value = 0.55 * arrive;
        if (o.cloud) {
          o.cloud.mesh.position.set(x, y, z + 0.02);
          o.cloud.mesh.rotation.z = -time * 0.35;
          o.cloud.uAlpha.value = 0.8 * arrive;
        }
        if (o.moonP) {
          const m = time * 0.9;
          o.moonP.mesh.position.set(x + Math.cos(m) * o.size * 0.95, y + Math.sin(m) * o.size * 0.3, z + Math.sin(m) * 2);
          o.moonP.uAlpha.value = arrive;
        }
      }
      for (const d of orbitDots) d.uAlpha.value = 0.22 * arrive;
      for (const s of stars) {
        s.p.uAlpha.value = (0.5 + 0.5 * Math.sin(time * 2 + s.phase)) * arrive;
        s.p.mesh.scale.setScalar(s.size);
      }

      // Les astéroïdes : un amas tout près en bas à gauche, qui tourne lentement ; les autres passent loin derrière.
      rocks.forEach((r, i) => {
        r.p.uAlpha.value = arrive;
        r.p.mesh.rotation.z += r.spin * dt * 0.3;
        if (i < 6) {
          const cx = (narrow ? -0.7 : -0.78) + (i % 3) * 0.16 + Math.sin(time * 0.2 + i) * 0.01;
          const cy = (narrow ? -0.78 : -0.72) - Math.floor(i / 3) * 0.2 + Math.cos(time * 0.25 + i) * 0.015;
          place(r.p.mesh.position, cx, cy, 2 + (i % 3), camera);
          r.p.mesh.scale.setScalar([1.6, 0.8, 0.5, 1.1, 2.2, 0.7][i] * (narrow ? 0.7 : 1));
          r.p.uGlow.value = -0.55;
        } else {
          r.p.mesh.position.addScaledVector(r.v, dt * 0.5);
          r.p.uGlow.value = -0.3;
          if (r.p.mesh.position.x > 40) r.reset();
        }
      });

      // Le fond respire : nébuleuses qui tournent, galaxie qui pivote, trou noir qui aspire.
      milky.uAlpha.value = 0.8 * arrive;
      for (const n of nebulae) {
        n.p.mesh.rotation.z += n.spin * dt;
        n.p.uAlpha.value = (0.55 + Math.sin(time * 0.2 + n.size) * 0.1) * arrive;
      }
      galaxy.mesh.rotation.z -= dt * 0.05;
      galaxy.uAlpha.value = 0.9 * arrive;
      diskBack.mesh.rotation.z += dt * 0.5;
      halo.mesh.rotation.z -= dt * 0.2;
      diskBack.uAlpha.value = arrive;
      halo.uAlpha.value = 0.6 * arrive;
      hole.uAlpha.value = arrive;
      corona.mesh.rotation.z -= dt * 0.05;
      corona.mesh.scale.setScalar(1 + Math.sin(time * 0.7) * 0.08);
      corona.uAlpha.value = arrive * 0.5;
      // Ce qui encombrait le cadre reste rangé.
      holeGroup.visible = false;
      station.mesh.visible = false;
      for (const r of belt) r.p.mesh.visible = false;
      for (const d of orbitDots) d.mesh.visible = false;

      for (const r of belt) {
        r.a += dt * 0.03;
        r.p.mesh.position.set(SUN.x + Math.cos(r.a) * r.r, SUN.y + Math.sin(r.a) * r.r * 0.18 + r.y, SUN.z + Math.sin(r.a) * r.r * 0.5);
        r.p.mesh.rotation.z += r.spin * dt;
        r.p.uAlpha.value = arrive;
      }
      station.mesh.position.set((narrow ? -2.5 : -9) + Math.sin(time * 0.15) * 1.5, (narrow ? 6 : 5.5) + Math.cos(time * 0.2) * 0.4, -14);
      station.mesh.rotation.z = time * 0.06;
      station.uAlpha.value = arrive;
      for (const d of dust) {
        d.p.mesh.position.x -= dt * d.v;
        if (d.p.mesh.position.x < -9) d.p.mesh.position.x = 9;
        d.p.uAlpha.value = arrive * (0.4 + 0.4 * Math.sin(time * 3 + d.v * 40));
      }

      // Un clic dans le vide : une étoile explose.
      if (input.holding && !wasHolding && arrive > 0.8) {
        probe.set(input.x, input.y, 0.5).unproject(camera).sub(camera.position).normalize();
        const k = (-3 - camera.position.z) / probe.z;
        const px = camera.position.x + probe.x * k;
        const py = camera.position.y + probe.y * k;
        const w = waves.find((w) => w.t < 0) ?? waves[0];
        w.t = 0;
        w.p.mesh.position.set(px, py, -3);
        for (let i = 0; i < 30; i++) {
          const a = (i / 30) * Math.PI * 2;
          const v = rand(2, 5);
          emit(px, py, -3, Math.cos(a) * v, Math.sin(a) * v, rand(-1, 1), pick(["#fff1e2", "#ffd0a0", "#ffc07a", "#c8b4e8"]), rand(0.6, 1.4), 0.9);
        }
        fx("etincelles", -18, 0.7);
      }
      wasHolding = input.holding;
      for (const w of waves) {
        if (w.t < 0) continue;
        w.t += dt / 1.2;
        w.p.mesh.visible = true;
        w.p.mesh.scale.setScalar(0.3 + w.t * 3);
        w.p.uAlpha.value = 1 - w.t;
        if (w.t >= 1) {
          w.t = -1;
          w.p.mesh.visible = false;
        }
      }

      // Les fusées.
      timers.rocket -= dt;
      if (timers.rocket <= 0) {
        timers.rocket = rand(3, 7);
        const k = rockets.find((k) => k.t < 0);
        if (k && arrive > 0.5) {
          const d = Math.random() < 0.5 ? 1 : -1;
          k.from.set(-d * rand(14, 20), rand(-6, 2), rand(-14, -4));
          k.to.set(d * rand(14, 20), rand(6, 14), rand(-18, -6));
          k.bend = rand(-4, 4);
          k.dur = rand(4, 7);
          k.t = 0;
          fx(pick(["fiou1", "fiou2", "fiou3"]), -26, 0.7);
        }
      }
      for (const k of rockets) {
        if (k.t < 0) {
          k.body.mesh.visible = k.flame.mesh.visible = false;
          continue;
        }
        k.t += dt / k.dur;
        const t = Math.min(k.t, 1);
        const p = new Vector3().lerpVectors(k.from, k.to, t);
        p.y += Math.sin(t * Math.PI) * k.bend;
        const ahead = new Vector3().lerpVectors(k.from, k.to, Math.min(t + 0.01, 1));
        ahead.y += Math.sin(Math.min(t + 0.01, 1) * Math.PI) * k.bend;
        const ang = Math.atan2(ahead.y - p.y, ahead.x - p.x) - Math.PI / 2;
        k.body.mesh.visible = k.flame.mesh.visible = true;
        k.body.mesh.position.copy(p);
        k.body.mesh.rotation.z = ang;
        k.flame.mesh.position.set(p.x - Math.cos(ang + Math.PI / 2) * 1.2, p.y - Math.sin(ang + Math.PI / 2) * 1.2, p.z);
        k.flame.mesh.rotation.z = ang + Math.PI;
        k.flame.mesh.scale.y = 0.8 + Math.random() * 0.5;
        if (Math.random() < dt * 14) emit(k.flame.mesh.position.x, k.flame.mesh.position.y, p.z, rand(-0.2, 0.2), rand(-0.2, 0.2), 0, "#5a5a6a", rand(1.4, 2.4), 0.5);
        if (Math.random() < dt * 40) emit(k.flame.mesh.position.x, k.flame.mesh.position.y, p.z, rand(-0.3, 0.3), rand(-0.3, 0.3), 0, pick(["#ffb040", "#ff6a1a", "#fff0a0"]), rand(0.6, 1.4), 1.2);
        if (k.t >= 1) k.t = -1;
      }

      // L'astronaute qui flotte en tournant doucement.
      place(astronaut.mesh.position, (narrow ? 0.55 : 0.66) + Math.sin(time * 0.2) * 0.04, (narrow ? -0.62 : 0.06) + Math.sin(time * 0.33) * 0.05, -6, camera);
      astronaut.mesh.rotation.z = time * 0.25;
      astronaut.uAlpha.value = arrive;

      // La soucoupe, de temps en temps, qui traverse en zigzag.
      timers.saucer -= dt;
      if (saucerS.t < 0 && timers.saucer <= 0) {
        timers.saucer = rand(12, 20);
        Object.assign(saucerS, { t: 0, dir: Math.random() < 0.5 ? 1 : -1, y: rand(3, 8) });
        fx("fee", -22, 0.6);
      }
      if (saucerS.t >= 0) {
        saucerS.t += dt / 6;
        saucer.mesh.visible = true;
        saucer.mesh.position.set(saucerS.dir * (-22 + saucerS.t * 44), saucerS.y + Math.sin(saucerS.t * 30) * 0.8, -12);
        saucer.mesh.rotation.z = Math.sin(saucerS.t * 30) * 0.15;
        if (Math.random() < dt * 10) emit(saucer.mesh.position.x, saucer.mesh.position.y - 0.5, -12, 0, -1.2, 0, "#e8c8f0", 0.8, 1.5);
        if (saucerS.t >= 1) {
          saucerS.t = -1;
          saucer.mesh.visible = false;
        }
      }

      // La comète.
      timers.comet -= dt;
      if (cometS.t < 0 && timers.comet <= 0) {
        timers.comet = rand(6, 12);
        cometS.t = 0;
      }
      if (cometS.t >= 0) {
        cometS.t += dt / 2.4;
        comet.mesh.visible = true;
        comet.mesh.position.set(30 - cometS.t * 70, 18 - cometS.t * 14, -40);
        comet.mesh.rotation.z = Math.PI + 0.2;
        comet.uAlpha.value = Math.sin(clamp(cometS.t) * Math.PI);
        if (cometS.t >= 1) {
          cometS.t = -1;
          comet.mesh.visible = false;
        }
      }

      // Les deux bulles : elles flottent, tournent l'une autour de l'autre, grandissent au survol.
      bubbles.forEach((bb, i) => {
        bb.hover = damp(bb.hover, scene.focus === i ? 1 : 0, 10, dt);
        bb.pop = Math.max(bb.pop - dt * 2, 0);
        const at = spots[i];
        const y = at.y + Math.sin(time * 1.4 + i * 2) * 0.18 + bb.hover * 0.15;
        const s = size * (1 + bb.hover * 0.18 + bb.pop * 0.2) * (0.3 + 0.7 * arrive);
        bb.pad.mesh.position.set(at.x, y, at.z);
        bb.pad.mesh.scale.setScalar(s);
        bb.pad.mesh.rotation.z = Math.sin(time * 0.9 + i * 2) * 0.08;
        bb.pad.uAlpha.value = arrive * (1 - bb.hover);
        bb.named.mesh.position.set(at.x, y, at.z + 0.01);
        bb.named.mesh.scale.copy(bb.pad.mesh.scale);
        bb.named.mesh.rotation.copy(bb.pad.mesh.rotation);
        bb.named.uAlpha.value = arrive * bb.hover;
        bb.named.mesh.visible = bb.hover > 0.01;
        bb.halo.mesh.position.set(at.x, y, at.z - 0.05);
        bb.halo.uAlpha.value = (0.45 + bb.hover * 0.4) * arrive;
        bb.rays.mesh.position.set(at.x, y, at.z - 0.1);
        bb.rays.mesh.rotation.z += dt * (0.3 + bb.hover * 1.2) * (i ? -1 : 1);
        bb.rays.mesh.scale.setScalar(s * (0.75 + bb.hover * 0.35 + bb.pop * 0.3));
        bb.rays.uAlpha.value = (0.4 + bb.hover * 0.6) * arrive;
        bb.orbit.mesh.position.set(at.x, y, at.z - 0.02);
        bb.orbit.mesh.rotation.z = (i ? -0.3 : 0.3) + Math.sin(time * 0.4 + i) * 0.05;
        bb.orbit.mesh.scale.setScalar(s);
        bb.orbit.mesh.visible = false;
        const m = time * (1.2 + i * 0.3) + i * 3;
        const front = Math.sin(m) > 0;
        bb.moonlet.mesh.position.set(at.x + Math.cos(m) * 1.55 * s, y + Math.sin(m) * 0.45 * s, at.z + (front ? 0.3 : -0.3));
        bb.moonlet.uAlpha.value = arrive;
        if (Math.random() < dt * 3 * arrive) {
          const a = rand(0, Math.PI * 2);
          emit(at.x + Math.cos(a) * 1.2 * s, y + Math.sin(a) * 1.2 * s, 0.2, Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0, pick(COLORS[i]), rand(0.5, 1), 0.9);
        }
      });
      // À l'arrivée, les bulles éclatent de lumière.
      if (warp > 0 && warp <= 0.1 && warp + dt / 3.2 > 0.1) bubbles.forEach((bb) => (bb.pop = 1));

      for (const s of sparks) {
        if (s.life <= 0) {
          s.p.mesh.visible = false;
          continue;
        }
        s.life -= dt * s.decay;
        s.p.mesh.visible = true;
        s.p.mesh.position.addScaledVector(s.v, dt);
        s.p.uAlpha.value = clamp(s.life * 1.6);
        s.p.mesh.scale.setScalar(s.size * (0.4 + 0.6 * s.life));
      }

      // La caméra flotte, et tremble un peu pendant le tunnel.
      const shake = Math.sin(clamp(phase) * Math.PI) * 0.12 * (warp > 0 ? 1 : 0);
      const high = fall * fall * (3 - 2 * fall);
      camera.position.set(camBase.x + input.x * 0.6 + Math.sin(time * 0.25) * 0.4 + rand(-shake, shake), camBase.y + Math.sin(time * 0.31) * 0.2 + rand(-shake, shake) + 22 * high, camBase.z + 4 * high);
      camera.rotation.set(-0.03 + input.y * 0.03 - 1.1 * high, -input.x * 0.05, Math.sin(time * 0.3) * 0.02 + (1 - arrive) * Math.sin(time * 2) * 0.04, "YXZ");
    },
    leave() {},
  };
}
