import type { SceneMaker } from "../engine";
import { life } from "./life";

/** Une seule scène : la rivière vivante. */
export const SCENE_MAKERS: SceneMaker[] = [(uniforms) => life(uniforms)];
