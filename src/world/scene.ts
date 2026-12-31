import type { Group, PerspectiveCamera, Vector3 } from "three";

/** Ce que fait la personne, image par image. */
export type Input = {
  holding: boolean;
  /** Le pointeur, de -1 à 1 (le haut vers le haut). */
  x: number;
  y: number;
  /** Glissements vers le haut depuis la dernière image. */
  swipes: number;
  /** Rotation du doigt autour du centre de l'écran depuis la dernière image, en radians. */
  turn: number;
};

/** Le fond peint de chaque monde. */
export type Sky = { stars: number; rays: number; haze: number };

/** Un monde : son décor, son geste, et le moment où le lien apparaît. */
export interface Scene {
  group: Group;
  sky: Sky;
  /** Le geste qui fait avancer ce monde. */
  gesture: "hold" | "swipe" | "turn";
  /** Avancement du geste, de 0 à 1. À 1, le lien apparaît. */
  progress: number;
  /** Là où se trouve l'objet du lien, pour le rendre cliquable. */
  target: Vector3;
  /** Les logos cliquables : un objet par lien, dans l'ordre des liens. */
  links?: Vector3[];
  /** Si le monde règle lui-même sa lumière : deux palettes et le mélange entre elles. */
  mood?: [number, number, number];
  /** Le logo survolé, s'il y en a un. */
  focus?: number | null;
  /** Le monde commence. */
  enter(camera: PerspectiveCamera): void;
  update(dt: number, time: number, beat: number, input: Input, camera: PerspectiveCamera): void;
  /** La sortie, de 0 à 1 : chaque monde a sa façon de partir. */
  leave(t: number, camera: PerspectiveCamera): void;
}

export const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const clamp = (t: number, a = 0, b = 1) => Math.min(Math.max(t, a), b);
