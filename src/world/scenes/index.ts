import type { SceneMaker } from "../engine";
import { life } from "./life";
import { space } from "./space";

/** La rivière vivante, et ma face cachée dans l'espace. */
export const SCENE_MAKERS: SceneMaker[] = [(uniforms) => life(uniforms), (uniforms) => space(uniforms)];
