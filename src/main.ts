import "./style.css";
import { Ambience, isNature } from "./ambience";
import { HIDDEN, LINKS, t, UI } from "./content";
import { preloadSpace } from "./world/scenes/space";
import { DROP, Sound, type Fx } from "./sound";
import { Engine } from "./world/engine";
import type { Input } from "./world/scene";
import { SCENE_MAKERS } from "./world/scenes";

/**
 * Le site : une rivière vivante, et sur l'eau les six logos. Un clic sur un logo ouvre le lien.
 * Rien à lancer : la scène et la musique démarrent toutes seules, ou au premier geste si le navigateur bloque le son.
 */
const app = document.querySelector<HTMLElement>("#app")!;

app.innerHTML = `
  <div class="world"></div>
  <div class="fondu" aria-hidden="true"></div>
  <svg class="filters" aria-hidden="true">
    ${[0, 1, 2, 3, 4].map((s) => `<filter id="boil-${s}"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="1" seed="${s}"/><feDisplacementMap in="SourceGraphic" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>`).join("")}
  </svg>
  <nav class="sr-only" aria-label="${t(UI.justLinks)}">
    <ul>${[...LINKS, ...HIDDEN.map((h) => ({ ...h, partner: false }))].map((link) => `<li><a href="${link.url}" target="_blank" rel="${link.partner ? "sponsored noopener" : "noopener"}">${link.name}${link.partner ? `, ${t(UI.partner)}` : ""}</a></li>`).join("")}</ul>
  </nav>
  <p class="subtitle boil" aria-live="polite" hidden></p>
  <button class="secret boil" type="button">${t(UI.hidden)}</button>
  <button class="back boil" type="button">${t(UI.back)}</button>
  <button class="sound off" type="button" aria-label="${t(UI.sound)}" aria-pressed="false">
    <svg class="boil" viewBox="0 0 20 20" aria-hidden="true">
      <g class="sound-bars">${[3, 10, 17].map((x) => `<path d="M${x} 3C${x + 0.4} 8 ${x - 0.4} 13 ${x} 17.5"/>`).join("")}</g>
      <path class="sound-off" d="M18.2 4.3L10.2 1.5L18 10.4L3.1 4.1L16.9 17.1L1.9 9.1L10.2 18.3L1.7 15.4L3.3 18.2" pathLength="1"/>
    </svg>
  </button>
`;

const $ = <T extends HTMLElement>(selector: string) => app.querySelector<T>(selector)!;

const sound = new Sound();
const ambience = new Ambience(() => sound.bus);

await document.fonts.load("56px Hand").catch(() => {});
await preloadSpace();
const engine = new Engine($(".world"), SCENE_MAKERS);
const scene = () => engine.current as typeof engine.current & { focus?: number | null };

// La musique part dès l'arrivée. Si le navigateur la bloque, elle part au premier geste, quel qu'il soit.
sound.start(DROP - 4.2);
ambience.begin();
engine.begin();
const started = performance.now();
let titled = false;
let fresh = false;
const unlock = () => {
  const before = sound.playing;
  sound.unlock();
  ambience.begin();
  // Le geste qui vient de libérer le son ne doit pas le couper aussitôt s'il tombe sur le bouton du son.
  fresh = !before;
  setTimeout(() => (fresh = false), 400);
};
for (const type of ["pointerdown", "keydown", "touchend"]) addEventListener(type, unlock, { capture: true });

// Le son : coupé ou non.
let muted = false;
$(".sound").addEventListener("click", () => {
  if (fresh) return;
  muted = sound.toggle();
});

// Les bruits : ceux enregistrés, et ceux de la nature fabriqués à la volée.
addEventListener("fx", (e) => {
  const { name, level, rate } = (e as CustomEvent<{ name: string; level: number; rate: number }>).detail;
  if (isNature(name)) ambience.play(name, level);
  else sound.play(name as Fx, { level, rate });
  if (name.startsWith("cri")) cry(Number(name.slice(3)));
});
addEventListener("strike", (e) => engine.strike((e as CustomEvent<number>).detail));
document.addEventListener("visibilitychange", () => sound.pause(document.hidden));

// Les cris de joie : la musique se pousse, et on les lit en bas de l'écran.
// La durée de chaque cri : la musique se pousse le temps qu'il passe.
const LENGTHS = [1.46, 1.16, 2.12, 1.63, 1.2, 1.37, 2.48, 2.15];
let hideCry = 0;
function cry(i: number) {
  sound.duck(LENGTHS[i] ?? 1.6);
}
// De temps en temps, on écrit en bas qui crie de joie.
addEventListener("caption", (e) => {
  const { text, cry: i } = (e as CustomEvent<{ text: string; cry: number }>).detail;
  if (!text) return;
  const line = $(".subtitle");
  line.textContent = text;
  line.hidden = false;
  line.classList.remove("show");
  void line.offsetWidth;
  line.classList.add("show");
  clearTimeout(hideCry);
  hideCry = window.setTimeout(() => (line.hidden = true), (LENGTHS[i] ?? 1.6) * 1000 + 1200);
});

// Le pointeur : survoler un logo le fait grandir, cliquer l'ouvre ; cliquer sur l'eau fait des ronds.
const input: Input = { holding: false, x: 0, y: 0, swipes: 0, turn: 0 };
const interactive = (e: Event) => !!(e.target as HTMLElement).closest("a, button");

// Ma face cachée : un voilier descend la rivière, puis le site tremble, se brouille, et on arrive dans l'espace. Le bouton du retour ramène à la rivière.
let travelling = false;
const travel = (to: number) => {
  if (travelling || engine.index === to) return;
  travelling = true;
  if (to === 1) {
    // Un voilier descend la rivière, et la rivière tombe dans le vide : la suite arrive par l'événement « abime ».
    app.classList.add("voyage");
    scene().focus = null;
    dispatchEvent(new Event("voyage"));
    return;
  }
  app.classList.add("quake");
  sound.play("bourrasque", { level: -10, rate: 0.7 });
  ambience.play("tonnerre", -14);
  setTimeout(() => {
    engine.go(to);
    engine.strike(1);
    app.classList.remove("quake");
    app.classList.toggle("away", to === 1);
    scene().focus = null;
    travelling = false;
  }, 950);
};
// Le voilier arrive au bord : le site tremble et se brouille, comme pour le retour, et on arrive dans l'espace.
addEventListener("abime", () => {
  app.classList.add("quake");
  sound.play("bourrasque", { level: -10, rate: 0.7 });
  ambience.play("tonnerre", -14);
  setTimeout(() => {
    engine.go(1);
    engine.strike(1);
    app.classList.remove("quake", "voyage");
    app.classList.add("away");
    scene().focus = null;
    travelling = false;
  }, 950);
});
$(".secret").addEventListener("click", () => travel(1));
// « En savoir plus » se montre quelques secondes, puis s'efface, et revient un peu plus tard. Survolé, il reste.
{
  const secret = $(".secret");
  let hovered = false;
  secret.addEventListener("pointerenter", () => (hovered = true));
  secret.addEventListener("pointerleave", () => (hovered = false));
  const show = () => {
    secret.classList.add("shown");
    setTimeout(hide, 7000);
  };
  const hide = () => {
    if (hovered) return void setTimeout(hide, 1000);
    secret.classList.remove("shown");
    setTimeout(show, 15000);
  };
  setTimeout(show, 3500);
}
if (new URLSearchParams(location.search).has("voyage")) setTimeout(() => travel(1), 300);
// Pour les essais : ?espace ouvre directement la face cachée.
if (new URLSearchParams(location.search).has("espace")) {
  engine.go(1);
  app.classList.add("away");
}
$(".back").addEventListener("click", () => travel(0));
addEventListener("keydown", (e) => e.key === "Escape" && travel(0));
app.addEventListener("pointerdown", (e) => {
  if (interactive(e)) return;
  if (engine.linkAt(e.clientX, e.clientY) !== null) return;
  input.holding = true;
});
// Le lien s'ouvre au clic, pas à l'appui : sur téléphone, le navigateur n'ouvre un onglet que sur un vrai clic.
app.addEventListener("click", (e) => {
  if (interactive(e)) return;
  const hit = engine.linkAt(e.clientX, e.clientY);
  if (hit === null) return;
  sound.play("etincelles", { level: -16 });
  const a = document.createElement("a");
  a.href = engine.index === 1 ? HIDDEN[hit].url : LINKS[hit].url;
  a.target = "_blank";
  a.rel = "noopener";
  a.click();
});
addEventListener("pointermove", (e) => {
  input.x = (e.clientX / innerWidth) * 2 - 1;
  input.y = 1 - (e.clientY / innerHeight) * 2;
  const hit = engine.linkAt(e.clientX, e.clientY);
  app.classList.toggle("pointing", hit !== null);
  const s = scene();
  if (hit !== null && s.focus !== hit) sound.play("fee", { level: -26, rate: 1 + hit * 0.06 });
  s.focus = hit;
});
const release = () => (input.holding = false);
addEventListener("pointerup", release);
addEventListener("pointercancel", release);
addEventListener("blur", release);

const button = $(".sound");
let last = performance.now();
const frame = (now: number) => {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const beat = sound.update(dt);
  // Un éclair sur l'entrée du beat ; sans son, il arrive quand même.
  if (!titled && (sound.time >= DROP - 0.05 || now - started > 5200)) {
    titled = true;
    engine.strike(0.5);
    sound.play("etincelles", { level: -16 });
  }
  const on = sound.playing && !muted;
  button.classList.toggle("off", !on);
  button.setAttribute("aria-pressed", String(on));
  app.style.setProperty("--beat", beat.toFixed(3));
  engine.update(dt, beat, input);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
