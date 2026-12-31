import { Color, Group, Vector3, type PerspectiveCamera, type ShaderMaterial } from "three";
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

function paintSpace() {
  return {
    sun: canvasTexture(512, 512, 801, (b) => {
      glow(b, 256, 256, 255, "#ffb040", 0.7);
      dab(b, 256, 256, 120, 120, "#ff8a1a", "#fff0a0");
      for (let i = 0; i < 14; i++) dab(b, 190 + b.r() * 130, 190 + b.r() * 130, 14 + b.r() * 18, 10 + b.r() * 14, "#ffc040", "#ffffff", { light: [0.6, 1] });
    }),
    earth: planet(802, "#0a3a8a", "#3a9aff", [], 0),
    earthLand: canvasTexture(512, 512, 803, (b) => {
      const disc = new Path2D();
      disc.arc(256, 256, 170, 0, Math.PI * 2);
      inside(b, disc, () => {
        for (let i = 0; i < 9; i++) dab(b, 130 + b.r() * 250, 130 + b.r() * 250, 30 + b.r() * 50, 20 + b.r() * 40, "#1a6a2a", "#5ab04a");
        for (let i = 0; i < 6; i++) dab(b, 120 + b.r() * 270, 120 + b.r() * 270, 40 + b.r() * 40, 8 + b.r() * 8, "#e8eef8", "#ffffff");
      });
    }),
    mars: planet(804, "#7a2a10", "#ff7a3a", [["#a03a18", "#e06a30"]], 6),
    gas: planet(805, "#8a5a2a", "#f0c080", [["#b07a40", "#f8d8a0"], ["#7a4a20", "#c89050"], ["#c08850", "#ffe0b0"]]),
    ice: planet(806, "#1a5a7a", "#9ae8ff", [["#3a8aaa", "#c8f4ff"]]),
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
      inside(b, nose, () => fill(b, 80, 20, 100, 90, "#c01a1a", "#ff4a3a"));
      dab(b, 128, 170, 26, 26, "#1a3a6a", "#4aa0ff");
      dab(b, 128, 170, 14, 14, "#8ad0ff", "#e8f8ff");
      for (const s of [-1, 1]) {
        const fin = new Path2D(`M${128 + s * 42} 260 L${128 + s * 78} 350 L${128 + s * 42} 330 Z`);
        inside(b, fin, () => fill(b, 40, 250, 180, 110, "#a01a1a", "#ff4a3a"));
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
      dab(b, 134, 82, 36, 30, "#1a1a3a", "#5a6aaa");
      dab(b, 146, 72, 10, 7, "#c8d8ff", "#ffffff");
      fill(b, 100, 150, 56, 24, "#c01a1a", "#ff4a3a");
    }),
    saucer: canvasTexture(256, 160, 812, (b) => {
      dab(b, 128, 70, 46, 40, "#4a8a6a", "#bfffe0", { light: [0.4, 1] });
      dab(b, 128, 100, 116, 28, "#5a5a6a", "#d8d8e8");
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
      glow(b, 450, 64, 60, "#e8f6ff", 1);
    }),
    bubble: (kind: "linkedin" | "portfolio", named: boolean) =>
      canvasTexture(512, 512, kind === "linkedin" ? 820 : 821, (b) => {
        const { ctx } = b;
        const pad = new Path2D();
        pad.arc(256, 256, 236, 0, Math.PI * 2);
        inside(b, pad, () => fill(b, 0, 0, 512, 512, "#d8ccb4", "#fff8ea", { angle: 0.6 }));
        ctx.save();
        ctx.translate(256, 206);
        ctx.scale(0.72, 0.72);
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
          inside(b, box, () => fill(b, 80, 80, 360, 360, "#0a0a12", "#22222e", { angle: 0.4 }));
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

  // Le système solaire : le soleil au fond, les planètes qui tournent autour.
  const sunRays = add(canvasPlane(uniforms, art.rays, 40, 40, { light: true, color: "#ffb040" }));
  const sun = add(canvasPlane(uniforms, own.sun, 22, 22, { light: true }));
  const SUN = new Vector3(-24, 12, -75);
  sunRays.mesh.position.copy(SUN).add(new Vector3(0, 0, -1));
  sun.mesh.position.copy(SUN);
  const planets = [
    { tex: own.mars, size: 3, r: 16, speed: 0.22, tilt: 0.25, phase: 1 },
    { tex: own.earth, size: 4.2, r: 24, speed: 0.16, tilt: 0.2, phase: 3, land: true },
    { tex: own.gas, size: 8, r: 36, speed: 0.09, tilt: 0.15, phase: 5, ring: true },
    { tex: own.ice, size: 5, r: 48, speed: 0.06, tilt: 0.12, phase: 2 },
  ].map((o) => {
    const p = add(canvasPlane(uniforms, o.tex, o.size, o.size));
    const land = o.land ? add(canvasPlane(uniforms, own.earthLand, o.size, o.size)) : null;
    const ring = o.ring ? add(canvasPlane(uniforms, own.ring, o.size * 2.4, o.size * 0.6)) : null;
    if (ring) ring.mesh.rotation.z = 0.25;
    return { ...o, p, land, ring };
  });
  // L'orbite de chaque planète, en pointillés de lumière.
  const orbitDots = planets.flatMap((o) =>
    Array.from({ length: 48 }, (_, i) => {
      const d = add(canvasPlane(uniforms, art.drop, 0.35, 0.35, { light: true, color: "#8aa0ff" }));
      const a = (i / 48) * Math.PI * 2;
      d.mesh.position.set(SUN.x + Math.cos(a) * o.r, SUN.y + Math.sin(a) * o.r * o.tilt, SUN.z + Math.sin(a) * o.r * 0.5);
      d.uAlpha.value = 0.25;
      return d;
    }),
  );

  // Les étoiles qui scintillent, plus près que le fond.
  const stars = Array.from({ length: 90 }, () => {
    const p = add(canvasPlane(uniforms, art.drop, 0.3, 0.3, { light: true, color: pick(["#ffffff", "#bcd0ff", "#ffe8c0"]) }));
    p.mesh.position.set(rand(-60, 60), rand(-20, 35), rand(-55, -20));
    return { p, phase: rand(0, 6), size: rand(0.6, 2) };
  });

  // Les astéroïdes qui passent en tournoyant.
  const rocks = Array.from({ length: 16 }, () => {
    const p = add(canvasPlane(uniforms, own.rock, 1, 1));
    const r = { p, v: new Vector3(), spin: 0, size: 1 };
    const reset = (first = false) => {
      r.size = rand(0.5, 2.2);
      const z = rand(-30, 2);
      r.p.mesh.position.set(first ? rand(-25, 25) : rand(-34, -26), rand(-5, 12), z);
      r.v.set(rand(1, 3.2), rand(-0.4, 0.4), 0);
      r.spin = rand(-1.5, 1.5);
      r.p.mesh.scale.setScalar(r.size);
    };
    reset(true);
    return Object.assign(r, { reset });
  });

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

  // Le tunnel : des anneaux de lumière et des traits d'étoiles qui foncent vers nous.
  const tunnel = Array.from({ length: 22 }, (_, i) => {
    const p = add(canvasPlane(uniforms, art.ring, 14, 14, { light: true, color: "#8ab0ff" }));
    return { p, z: -i * 6 };
  });
  const streaks = Array.from({ length: 70 }, () => {
    const p = add(canvasPlane(uniforms, art.streak, 4, 0.12, { light: true, color: "#ffffff" }));
    return { p, a: rand(0, Math.PI * 2), r: rand(1.5, 9), z: rand(-120, 0) };
  });

  // Les deux bulles : le portfolio et LinkedIn.
  const spots = [new Vector3(-2.2, 1.4, 0), new Vector3(2.2, 1.4, 0)];
  const COLORS = [["#ffffff", "#ffd070", "#c8b8ff"], ["#1a7ae0", "#ffffff", "#8ac8ff"]];
  const bubbles = (["portfolio", "linkedin"] as const).map((kind, i) => {
    const rays = add(canvasPlane(uniforms, art.rays, 5.4, 5.4, { light: true, color: COLORS[i][0] }));
    const halo = add(canvasPlane(uniforms, art.halo, 3.8, 3.8, { light: true }));
    const pad = add(canvasPlane(uniforms, own.bubble(kind, true), 2.2, 2.2));
    return { rays, halo, pad, hover: 0, pop: 0 };
  });

  let warp = 0;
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
    mood: [2, 9, 0.3],
    enter(camera: PerspectiveCamera) {
      // Pour les essais : ?espace=calme arrive sans le tunnel.
      warp = new URLSearchParams(location.search).get("espace") === "calme" ? 0 : 1;
      camera.position.copy(camBase);
      camera.rotation.set(0, 0, 0, "YXZ");
      fx("bourrasque", -14, 0.6);
    },
    update(dt, time, beat, input, camera) {
      const scene = this as Scene & { focus?: number | null };
      narrow = camera.aspect < 1;
      spots[0].set(narrow ? -1.25 : -2.3, narrow ? 2.4 : 1.3, 0);
      spots[1].set(narrow ? 1.25 : 2.3, narrow ? 0.2 : 1.3, 0);
      const size = narrow ? 0.75 : 1;

      // Le tunnel : on fonce, puis tout ralentit et le système solaire apparaît.
      warp = Math.max(warp - dt / 2.4, 0);
      const speed = warp * warp * 90;
      const arrive = 1 - clamp(warp * 1.6);
      tunnel.forEach((r, i) => {
        r.z += dt * speed;
        if (r.z > 8) r.z -= 132;
        r.p.mesh.position.set(Math.sin(r.z * 0.05 + time) * 0.8, 1.2 + Math.cos(r.z * 0.04) * 0.6, r.z);
        r.p.mesh.rotation.z = time * 0.6 + i;
        (uniformsOf(r.p).uColor.value as Color).setHSL((0.6 + r.z * 0.004 + time * 0.1) % 1, 0.9, 0.65);
        r.p.uAlpha.value = clamp(warp * 1.4) * clamp((r.z + 130) / 40);
        r.p.mesh.visible = warp > 0.01;
      });
      streaks.forEach((s) => {
        s.z += dt * speed * 1.4;
        if (s.z > 8) s.z -= 128;
        s.p.mesh.position.set(Math.cos(s.a) * s.r, 1.2 + Math.sin(s.a) * s.r, s.z);
        s.p.mesh.rotation.set(0, Math.PI / 2, 0);
        s.p.mesh.rotation.order = "YXZ";
        s.p.mesh.scale.x = 1 + warp * 6;
        s.p.uAlpha.value = warp;
        s.p.mesh.visible = warp > 0.01;
      });

      // Le soleil respire, les planètes tournent.
      sun.mesh.scale.setScalar(1 + Math.sin(time * 1.3) * 0.03 + beat * 0.04);
      sunRays.mesh.rotation.z += dt * 0.08;
      sun.uAlpha.value = arrive;
      sunRays.uAlpha.value = arrive * 0.7;
      for (const o of planets) {
        const a = o.phase + time * o.speed;
        const x = SUN.x + Math.cos(a) * o.r;
        const y = SUN.y + Math.sin(a) * o.r * o.tilt;
        const z = SUN.z + Math.sin(a) * o.r * 0.5;
        o.p.mesh.position.set(x, y, z);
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
      }
      for (const d of orbitDots) d.uAlpha.value = 0.22 * arrive;
      for (const s of stars) {
        s.p.uAlpha.value = (0.5 + 0.5 * Math.sin(time * 2 + s.phase)) * arrive;
        s.p.mesh.scale.setScalar(s.size);
      }

      // Les astéroïdes.
      for (const r of rocks) {
        r.p.mesh.position.addScaledVector(r.v, dt);
        r.p.mesh.rotation.z += r.spin * dt;
        r.p.uAlpha.value = arrive;
        r.p.uGlow.value = -0.2;
        if (r.p.mesh.position.x > 34) r.reset();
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
        if (Math.random() < dt * 40) emit(k.flame.mesh.position.x, k.flame.mesh.position.y, p.z, rand(-0.3, 0.3), rand(-0.3, 0.3), 0, pick(["#ffb040", "#ff6a1a", "#fff0a0"]), rand(0.6, 1.4), 1.2);
        if (k.t >= 1) k.t = -1;
      }

      // L'astronaute qui flotte en tournant doucement.
      astronaut.mesh.position.set((narrow ? 2 : 6.5) + Math.sin(time * 0.3) * 1.2, 4.2 + Math.sin(time * 0.5) * 0.6, -6);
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
        if (Math.random() < dt * 10) emit(saucer.mesh.position.x, saucer.mesh.position.y - 0.5, -12, 0, -1.2, 0, "#bfffe0", 0.8, 1.5);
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
        bb.pad.uAlpha.value = arrive;
        bb.halo.mesh.position.set(at.x, y, at.z - 0.05);
        bb.halo.uAlpha.value = (0.45 + bb.hover * 0.4) * arrive;
        bb.rays.mesh.position.set(at.x, y, at.z - 0.1);
        bb.rays.mesh.rotation.z += dt * (0.3 + bb.hover * 1.2) * (i ? -1 : 1);
        bb.rays.mesh.scale.setScalar(s * (0.75 + bb.hover * 0.35 + bb.pop * 0.3));
        bb.rays.uAlpha.value = (0.4 + bb.hover * 0.6) * arrive;
        if (Math.random() < dt * 3 * arrive) {
          const a = rand(0, Math.PI * 2);
          emit(at.x + Math.cos(a) * 1.2 * s, y + Math.sin(a) * 1.2 * s, 0.2, Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0, pick(COLORS[i]), rand(0.5, 1), 0.9);
        }
      });
      // À l'arrivée, les bulles éclatent de lumière.
      if (warp > 0 && warp - dt / 2.4 <= 0.25 && warp > 0.25 - dt) bubbles.forEach((bb) => (bb.pop = 1));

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
      const shake = warp * 0.15;
      camera.position.set(camBase.x + input.x * 0.6 + Math.sin(time * 0.25) * 0.4 + rand(-shake, shake), camBase.y + Math.sin(time * 0.31) * 0.2 + rand(-shake, shake), camBase.z);
      camera.rotation.set(-0.03 + input.y * 0.03, -input.x * 0.05, Math.sin(time * 0.3) * 0.02 + warp * Math.sin(time * 3) * 0.05, "YXZ");
    },
    leave() {},
  };
}
