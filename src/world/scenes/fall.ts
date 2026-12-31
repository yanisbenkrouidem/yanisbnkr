import { Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, Vector2 } from "three";
import type { Uniforms } from "../paint";

/**
 * La chute dans l'univers : un écran entier de vitesse. Les étoiles nous foncent dessus en traits,
 * le vent siffle sur les bords, et tout au fond un trou noir cerclé d'or nous aspire.
 * `uK` règle sa présence (0 : rien, 1 : on ne voit plus que la chute).
 */
export function createFall(uniforms: Uniforms) {
  const own = { uK: { value: 0 }, uAspect: { value: 1 }, uLook: { value: new Vector2() } };
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: { uTime: uniforms.uTime, ...own },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: NormalBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uK, uAspect; uniform vec2 uLook;
        varying vec2 vUv;
        float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
        float hash2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float vnoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
        }

        // Une couche d'étoiles en vraie perspective : chacune vient du fond et file vers les bords.
        float stars(vec2 p, float bins, float speed, float len, float width, float seed) {
          float r = length(p);
          float a = atan(p.y, p.x) / 6.2831 + 0.5;
          float u = a * bins;
          float id = floor(u) + seed * 1000.0;
          float lane = abs(fract(u) - 0.5) * 2.0;
          float h = hash(id);
          if (h < 0.35) return 0.0;
          float z = fract(hash(id + 3.1) - uTime * speed * (0.6 + h * 0.8));
          float head = 0.04 / max(z, 0.001);
          float tail = 0.04 / (z + len);
          float on = smoothstep(tail, tail + 0.002, r) * smoothstep(head + 0.002, head, r);
          // Plus l'étoile est proche, plus son trait est épais et lumineux.
          float near = 1.0 - z;
          float w = width * (0.2 + near * 0.7) / max(r, 0.05);
          // La tête brille, la traîne s'efface vers le fond.
          on *= smoothstep(tail, head, r);
          float thin = smoothstep(w, 0.0, lane);
          return on * thin * near * near * (0.7 + h) * 1.4;
        }

        void main() {
          vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
          // On ne tombe pas tout droit : le centre de la chute tourne doucement.
          p += vec2(sin(uTime * 0.7), cos(uTime * 0.53)) * 0.02 + uLook * 0.03;
          float r = length(p);
          float a = atan(p.y, p.x);
          vec2 ring = vec2(cos(a), sin(a));

          // Le fond : la nuit du site, avec des voiles de nébuleuse qui défilent vers nous.
          float zf = 0.25 / max(r, 0.01) - uTime * 1.6;
          float neb = vnoise(ring * 2.2 + vec2(zf * 0.6, 0.0)) * 0.6 + vnoise(ring * 5.0 + vec2(0.0, zf * 1.3)) * 0.4;
          vec3 c = mix(vec3(0.04, 0.016, 0.08), vec3(0.16, 0.055, 0.24), smoothstep(0.1, 0.9, r));
          c += mix(vec3(0.42, 0.16, 0.48), vec3(1.0, 0.48, 0.29), neb) * pow(neb, 3.0) * 0.55 * smoothstep(0.08, 0.5, r);

          // Les étoiles : trois couches, des lointaines fines aux proches épaisses.
          float s = stars(p, 260.0, 0.35, 0.05, 0.25, 0.0) * 0.8
                  + stars(p, 140.0, 0.5, 0.09, 0.3, 1.0)
                  + stars(p, 60.0, 0.7, 0.16, 0.35, 2.0) * 1.3;
          c += vec3(1.0, 0.945, 0.886) * s;

          // Le vent : de longues lignes pâles qui fouettent les bords de l'écran.
          float wa = a / 6.2831 * 34.0;
          float wid = floor(wa);
          float wl = abs(fract(wa) - 0.5) * 2.0;
          float wh = hash(wid + 77.0);
          float wpos = fract(wh * 5.0 - uTime * (2.2 + wh * 1.8));
          float wind = smoothstep(0.08, 0.0, wl) * step(0.55, wh) * smoothstep(0.0, 0.25, wpos) * smoothstep(1.0, 0.6, wpos);
          c += vec3(1.0, 0.92, 0.84) * wind * smoothstep(0.35, 0.9, r) * 0.35;

          // Le trou noir : un cœur d'encre, un anneau d'or qui tourne, et la lumière tordue autour.
          float R = 0.075;
          float disk = vnoise(vec2(a * 3.0 / 6.2831 * 8.0 + uTime * 3.0, r * 30.0));
          float halo = exp(-abs(r - R) * 55.0);
          float swirl = exp(-max(r - R, 0.0) * 14.0) * step(R, r) * (0.4 + disk * 0.9);
          c += mix(vec3(1.0, 0.48, 0.29), vec3(1.0, 0.86, 0.6), halo) * (halo * 1.6 + swirl * 0.7);
          c *= smoothstep(R * 0.7, R * 1.02, r);

          // Les bords se brouillent et se teintent, comme une lentille secouée par la vitesse.
          c.r += c.r * 0.12 * r;
          c *= 1.0 - smoothstep(0.55, 1.15, r) * 0.45;
          gl_FragColor = vec4(c, uK);
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 999;
  mesh.visible = false;
  return { mesh, ...own };
}
