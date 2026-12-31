import { LINKS } from "../../content";
import { canvasTexture, dab, fill, glow, inside, line, type Brush } from "../art";

/**
 * Les toiles de la rivière : poissons, logos, herbes, roseaux, collines, gouttes et lumières.
 * Peintes une seule fois, partagées par toute la scène.
 */

/** Un bruit à jouer : main.ts l'entend et le joue. */
export const fx = (name: string, level: number, rate = 1) => dispatchEvent(new CustomEvent("fx", { detail: { name, level, rate } }));

/** Un poisson de profil, tête vers la droite. */
function fishTexture(seed: number, body: [string, string], belly: [string, string], fin: [string, string], spots: string | null) {
  return canvasTexture(512, 256, seed, (b) => {
    const tail = new Path2D("M150 128 C110 90 70 50 30 40 C55 95 55 160 30 216 C70 206 110 166 150 128 Z");
    inside(b, tail, () => fill(b, 20, 30, 140, 196, fin[0], fin[1], { angle: 0.1 }));
    const dorsal = new Path2D("M220 70 C250 20 300 10 350 30 C330 50 320 62 330 76 Z");
    inside(b, dorsal, () => fill(b, 210, 5, 150, 80, fin[0], fin[1], { angle: -0.3 }));
    const lower = new Path2D("M260 180 C270 215 300 230 330 228 C320 210 318 195 320 180 Z");
    inside(b, lower, () => fill(b, 250, 175, 90, 60, fin[0], fin[1], { angle: 0.4 }));
    const shape = new Path2D();
    shape.ellipse(300, 128, 175, 74, 0, 0, Math.PI * 2);
    inside(b, shape, () => {
      fill(b, 120, 50, 360, 160, body[0], body[1], { angle: 0.05 });
      fill(b, 140, 140, 320, 70, belly[0], belly[1], { angle: 0, light: [0.5, 1] });
      if (spots) for (let i = 0; i < 6; i++) dab(b, 190 + b.r() * 200, 80 + b.r() * 60, 14 + b.r() * 16, 10 + b.r() * 10, spots, spots);
    });
    line(b, [[400, 80], [388, 128], [400, 176]], 6, fin[0], fin[0]);
    dab(b, 432, 108, 17, 17, "#f0ece0", "#ffffff");
    dab(b, 436, 108, 8, 9, "#050308", "#140c10");
  });
}

/** Le logo de chaque lien, peint sur un disque de papier qui flotte. */
function logoTexture(id: string, seed: number, named: boolean) {
  return canvasTexture(512, 512, seed, (b) => {
    const { ctx } = b;
    const pad = new Path2D();
    pad.arc(256, 256, 236, 0, Math.PI * 2);
    inside(b, pad, () => fill(b, 0, 0, 512, 512, "#d8ccb4", "#fff8ea", { angle: 0.6 }));
    // Avec le nom : le logo, un peu plus petit et remonté, laisse la place au nom en dessous.
    ctx.save();
    if (named) {
      ctx.translate(256, 206);
      ctx.scale(0.72, 0.72);
      ctx.translate(-256, -256);
    }
    const box = (x: number, y: number, w: number, h: number, r: number) => {
      const p = new Path2D();
      p.roundRect(x, y, w, h, r);
      return p;
    };
    const stroke = (draw: (c: CanvasRenderingContext2D) => void, color: string, width: number) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      draw(ctx);
      ctx.stroke();
      ctx.restore();
    };
    if (id === "instagram") {
      inside(b, box(106, 106, 300, 300, 86), () => {
        fill(b, 80, 80, 360, 360, "#8134af", "#dd2a7b", { angle: -0.8 });
        fill(b, 80, 260, 360, 180, "#f58529", "#feda75", { angle: -0.8, light: [0.3, 1] });
      });
      stroke((c) => c.roundRect(162, 162, 188, 188, 54), "#fff8f0", 24);
      stroke((c) => c.arc(256, 256, 46, 0, Math.PI * 2), "#fff8f0", 24);
      dab(b, 314, 198, 13, 13, "#fff8f0", "#ffffff");
    } else if (id === "tiktok") {
      inside(b, box(106, 106, 300, 300, 86), () => fill(b, 80, 80, 360, 360, "#06060a", "#1a1a22"));
      const note = (c: CanvasRenderingContext2D) => {
        c.moveTo(268, 150);
        c.lineTo(268, 300);
        c.arc(228, 300, 40, 0, Math.PI * 1.85);
        c.moveTo(268, 150);
        c.quadraticCurveTo(282, 196, 330, 204);
      };
      stroke((c) => { c.translate(-8, -6); note(c); }, "#25f4ee", 26);
      stroke((c) => { c.translate(8, 6); note(c); }, "#fe2c55", 26);
      stroke(note, "#ffffff", 26);
    } else if (id === "youtube") {
      inside(b, box(96, 156, 320, 210, 62), () => fill(b, 80, 140, 360, 240, "#c00010", "#ff2a2a", { angle: 0.2 }));
      const play = new Path2D("M224 206 L224 316 L318 261 Z");
      inside(b, play, () => fill(b, 210, 196, 120, 130, "#f4ece4", "#ffffff"));
    } else if (id === "x") {
      inside(b, box(106, 106, 300, 300, 86), () => fill(b, 80, 80, 360, 360, "#050505", "#1a1a1a"));
      stroke((c) => { c.moveTo(178, 172); c.lineTo(334, 340); }, "#f4f0ea", 40);
      stroke((c) => { c.moveTo(178, 172); c.lineTo(334, 340); }, "#050505", 12);
      stroke((c) => { c.moveTo(330, 170); c.lineTo(186, 342); }, "#f4f0ea", 12);
    } else if (id === "twitch") {
      inside(b, box(106, 106, 300, 300, 86), () => fill(b, 80, 80, 360, 360, "#7a3fe0", "#a970ff", { angle: 0.4 }));
      const bubble = new Path2D("M176 160 L346 160 L346 296 L298 344 L262 344 L230 376 L230 344 L176 344 Z");
      inside(b, bubble, () => fill(b, 160, 150, 200, 240, "#efe6ff", "#ffffff"));
      inside(b, box(240, 210, 22, 70, 8), () => fill(b, 230, 200, 40, 90, "#7a3fe0", "#9146ff"));
      inside(b, box(290, 210, 22, 70, 8), () => fill(b, 280, 200, 40, 90, "#7a3fe0", "#9146ff"));
    } else if (id === "discord") {
      inside(b, box(106, 106, 300, 300, 96), () => fill(b, 80, 80, 360, 360, "#4752c4", "#7984ff", { angle: 0.4 }));
      const face = new Path2D("M170 200 C210 178 302 178 342 200 C366 250 370 300 360 330 C334 348 312 352 296 352 L284 330 C268 336 244 336 228 330 L216 352 C200 352 178 348 152 330 C142 300 146 250 170 200 Z");
      inside(b, face, () => fill(b, 140, 170, 240, 190, "#ece8ff", "#ffffff"));
      dab(b, 222, 270, 19, 23, "#4752c4", "#5865f2");
      dab(b, 290, 270, 19, 23, "#4752c4", "#5865f2");
    } else {
      const disc = new Path2D();
      disc.arc(256, 256, 150, 0, Math.PI * 2);
      inside(b, disc, () => fill(b, 90, 90, 330, 330, "#2a5ad8", "#4a8aff", { angle: 0.5 }));
      const peak = new Path2D("M160 340 L256 170 L352 340 L318 340 L288 290 L270 320 L256 250 L218 316 L196 340 Z");
      inside(b, peak, () => fill(b, 150, 160, 210, 190, "#e8f0ff", "#ffffff"));
    }
    ctx.restore();
    if (!named) return;
    // Le nom, écrit à la main sous le logo. NordVPN n'a pas de compte : on dit clairement que c'est un lien partenaire.
    const name = id === "nordvpn" ? "LIEN PARTENAIRE" : "@YANISBNKR";
    ctx.fillStyle = "#2a1a14";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = 50;
    ctx.font = `${size}px Hand, cursive`;
    while (ctx.measureText(name).width > 300 && size > 20) ctx.font = `${--size}px Hand, cursive`;
    ctx.fillText(name, 256, 408);
  });
}

/** Les toiles communes aux sept rivières, peintes une seule fois. */
let shared: ReturnType<typeof paintShared> | null = null;
/** Les toiles de la rivière, peintes au premier appel. */
export const riverArt = () => (shared ??= paintShared());
function paintShared() {
  const grass = (b: Brush, w: number, h: number, count: number, tall: [number, number], dark: string[]) => {
    const { ctx } = b;
    for (let i = 0; i < count; i++) {
      const x = b.r() * w;
      const len = tall[0] + b.r() * (tall[1] - tall[0]);
      const lean = (b.r() - 0.5) * len * 0.5;
      ctx.strokeStyle = dark[Math.floor(b.r() * dark.length)];
      ctx.lineWidth = 1.5 + b.r() * 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(x + lean * 0.3, h - len * 0.6, x + lean, h - len);
      ctx.stroke();
    }
  };
  return {
    bank: canvasTexture(2048, 384, 501, (b) => {
      for (let i = 0; i < 26; i++) dab(b, b.r() * 2048, 330 - b.r() * 60, 60 + b.r() * 90, 40 + b.r() * 50, "#060a08", "#16221a");
      fill(b, 0, 320, 2048, 64, "#060a08", "#141e16");
      grass(b, 2048, 360, 1400, [30, 150], ["#060a08", "#0c140e", "#142018", "#1c2a1e"]);
    }),
    reeds: canvasTexture(2048, 320, 502, (b) => {
      const { ctx } = b;
      for (let c = 0; c < 14; c++) {
        const cx = b.r() * 2048;
        for (let i = 0; i < 18; i++) {
          const x = cx + (b.r() - 0.5) * 90;
          const top = 40 + b.r() * 160;
          ctx.strokeStyle = b.r() < 0.5 ? "#0a100c" : "#18241a";
          ctx.lineWidth = 2 + b.r() * 3;
          ctx.beginPath();
          ctx.moveTo(x, 320);
          ctx.quadraticCurveTo(x + (b.r() - 0.5) * 20, 200, x + (b.r() - 0.5) * 50, top);
          ctx.stroke();
          if (b.r() < 0.3) dab(b, x + (b.r() - 0.5) * 40, top + 16, 6, 22, "#1a0e08", "#3a2414");
        }
      }
    }),
    hills: canvasTexture(2048, 400, 503, (b) => {
      for (let i = 0; i < 36; i++) {
        const x = b.r() * 2048;
        const h = 90 + b.r() * 220;
        dab(b, x, 400 - h * 0.35, 120 + b.r() * 160, h * 0.6, "#0e1220", "#1e2438");
      }
      fill(b, 0, 330, 2048, 70, "#0e1220", "#1a2032");
    }),
    near: canvasTexture(2048, 320, 504, (b) => grass(b, 2048, 320, 1600, [60, 300], ["#020403", "#060a08", "#0a120c"])),
    drop: canvasTexture(64, 64, 505, (b) => {
      glow(b, 32, 32, 30, "#ffffff", 0.7);
      dab(b, 32, 32, 9, 12, "#d8ecff", "#ffffff");
    }),
    halo: canvasTexture(256, 256, 506, (b) => glow(b, 128, 128, 126, "#ffe8c0", 0.9)),
    orb: canvasTexture(512, 512, 507, (b) => {
      glow(b, 256, 256, 250, "#ffffff", 0.45);
      dab(b, 256, 256, 110, 110, "#e8e8e8", "#ffffff");
    }),
    ring: canvasTexture(256, 256, 508, ({ ctx }) => {
      ctx.strokeStyle = "#ffffff";
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 18;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(128, 128, 100, 0, Math.PI * 2);
      ctx.stroke();
    }),
    rays: canvasTexture(512, 512, 509, (b) => {
      const { ctx } = b;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + b.r() * 0.2;
        const w = 0.05 + b.r() * 0.08;
        const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 250);
        g.addColorStop(0, "rgba(255,255,255,0.9)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(256, 256);
        ctx.arc(256, 256, 250, a - w, a + w);
        ctx.closePath();
        ctx.fill();
      }
      glow(b, 256, 256, 120, "#ffffff", 0.6);
    }),
    streak: canvasTexture(512, 32, 510, ({ ctx }) => {
      const g = ctx.createLinearGradient(0, 0, 512, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.85, "rgba(255,255,255,0.8)");
      g.addColorStop(1, "rgba(255,255,255,1)");
      ctx.fillStyle = g;
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 8;
      ctx.fillRect(0, 10, 512, 12);
    }),
    bird: canvasTexture(128, 64, 512, (b) => line(b, [[8, 40], [38, 20], [64, 36], [90, 20], [120, 40]], 8, "#0a0908", "#1a1816")),
    column: canvasTexture(256, 512, 513, (b) => {
      const shape = new Path2D("M60 512 C70 300 96 120 110 40 C120 0 136 0 146 40 C160 120 186 300 196 512 Z");
      inside(b, shape, () => {
        fill(b, 40, 0, 176, 512, "#9cc4e0", "#ffffff", { angle: Math.PI / 2, light: [0.4, 1] });
      });
      for (let i = 0; i < 14; i++) dab(b, 90 + b.r() * 76, 20 + b.r() * 120, 12 + b.r() * 14, 12 + b.r() * 14, "#d8ecff", "#ffffff");
    }),
    ours: fishTexture(510, ["#d85a10", "#ffb02a"], ["#ffd890", "#fff4d0"], ["#c84a10", "#ff9a3a"], "#fff0c8"),
    little: fishTexture(511, ["#2a3a4a", "#7a90a4"], ["#9ab0c0", "#dce8f0"], ["#24303c", "#5a7084"], null),
    logos: LINKS.map((l) => l.id).map((id, i) => logoTexture(id, 520 + i, false)),
    /** Les mêmes, avec le nom écrit dessous : ils apparaissent au survol. */
    named: LINKS.map((l) => l.id).map((id, i) => logoTexture(id, 520 + i, true)),
  };
}

