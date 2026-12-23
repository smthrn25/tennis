// Lacquer: how a racket frame is painted. Carbon weave under a clear coat, a graphic on the shoulders of the hoop, and for the
// special ones something that lives in the paint: ice, wood grain, running neon, cracks of lava, stars, gold flakes, lightning.
// One program for all of them (the style is a number), so nothing has to be compiled when a racket is changed.
import * as THREE from 'three';
import { U } from './stage.js?v=105';

const HEAD = `uniform vec3 uB; uniform float uSty, uHoop, uT; varying vec3 vRk;
  float h3(vec3 p) { p = fract(p * 0.3183 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float bar(float x, float a, float b) { float w = fwidth(x) * 0.8 + 1e-4; return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }
  float gDk = 0.0; vec3 gGl = vec3(0.0);\n`;
const COL = `#include <color_fragment>
  { vec3 base = diffuseColor.rgb; float an = atan(abs(vRk.x), vRk.y - 0.47), sl = an + vRk.z * 8.0;
    float gr = uHoop * (bar(sl, 0.46, 0.86) + bar(sl, 0.93, 0.985) + bar(sl, 1.05, 1.08) + bar(sl, 2.05, 2.55));
    vec3 c = mix(base, uB, gr); float lum = dot(c, vec3(0.3, 0.6, 0.1));
    vec2 w = vec2(vRk.x + vRk.y, vRk.x - vRk.y + vRk.z * 0.7) * 300.0; float ck = mod(floor(w.x) + floor(w.y), 2.0), tw = ck > 0.5 ? fract(w.x) : fract(w.y), fd = 1.0 - smoothstep(0.35, 1.1, fwidth(w.x));
    c = mix(c, c * (0.55 + 0.8 * tw) + 0.035 * tw, fd * (0.18 + 0.62 * (1.0 - smoothstep(0.02, 0.35, lum)))); gDk = gr;
    if (uSty > 0.5) { vec3 p = vRk * 60.0;
      if (uSty < 1.5) { float f = n3(p * 1.3), e = abs(n3(p * 0.7 + 4.0) - 0.5); c = mix(c, vec3(1.0), smoothstep(0.04, 0.0, e) * 0.8); c *= 0.8 + 0.4 * f; gGl = vec3(0.35, 0.75, 1.0) * smoothstep(0.05, 0.0, e) * 0.45; }
      else if (uSty < 2.5) { float g = sin(vRk.x * 900.0 + n3(vec3(vRk.x * 40.0, vRk.y * 9.0, vRk.z * 60.0)) * 16.0); c = base * (0.80 + 0.22 * g) * (0.85 + 0.3 * n3(vec3(p.x * 2.0, p.y * 0.25, p.z * 2.0))); c = mix(c, uB, gr * 0.85); }
      else if (uSty < 3.5) { float q = fract(an * 0.9 - uT * 0.9), k = pow(q, 9.0) + 0.16; gGl = mix(base, uB, step(0.5, fract(an * 0.45 - uT * 0.45))) * k * 2.6; }
      else if (uSty < 4.5) { float e = abs(n3(p * 0.9 + vec3(0.0, -uT * 0.35, uT * 0.12)) - 0.5) + 0.35 * abs(n3(p * 2.1 - uT * 0.2) - 0.5); gGl = (vec3(1.0, 0.20, 0.02) * smoothstep(0.16, 0.03, e) + vec3(1.0, 0.75, 0.25) * smoothstep(0.07, 0.0, e)) * (1.5 + 0.7 * sin(uT * 3.0 + p.y)); c *= 0.7; }
      else if (uSty < 5.5) { float a = n3(p * 0.35 + uT * 0.05), b = n3(p * 0.6 - uT * 0.07 + 7.0); c = mix(c, vec3(0.10, 0.55, 0.95), smoothstep(0.45, 0.8, a) * 0.8); c = mix(c, vec3(0.85, 0.25, 0.85), smoothstep(0.5, 0.85, b) * 0.7); vec3 s = p * 4.0; float st = step(0.965, h3(floor(s))) * smoothstep(0.5, 0.1, length(fract(s) - 0.5)); gGl = c * 0.35 + vec3(0.9, 0.95, 1.0) * st * (1.4 + 1.4 * sin(uT * 6.0 + h3(floor(s) + 3.0) * 40.0)); }
      else if (uSty < 6.5) { vec3 s = p * 5.0; float st = step(0.9, h3(floor(s))); c *= 0.92 + 0.3 * st; gGl = vec3(1.0, 0.8, 0.35) * st * pow(max(0.0, sin(uT * 2.2 + h3(floor(s) + 1.0) * 30.0)), 12.0) * 1.6; }
      else if (uSty < 7.5) { float j = floor(uT * 12.0), e = abs(n3(vec3(p.xy * 0.5, j)) - 0.5) + 0.4 * abs(n3(vec3(p.xy * 1.6, j + 9.0)) - 0.5); gGl = vec3(0.85, 1.0, 0.45) * smoothstep(0.07, 0.0, e) * 2.2 * step(0.35, h3(vec3(j, 1.0, 2.0))); }
      else { float f = n3(p * 0.5); c = mix(c, vec3(1.0, 0.86, 0.62), 0.35 * f); } }
    diffuseColor.rgb = c; }`;
// one lacquered material. style: which of the special paints (0 none), hoop: is the graphic painted on it
export function lacquer(color, second, style = 0, hoop = false, metal = 0) {
  const wood = style === 2, m = new THREE.MeshPhysicalMaterial({ name: 'racket', color, roughness: metal > 0.5 ? 0.2 : wood ? 0.5 : 0.34, metalness: metal || 0.15, clearcoat: 1, clearcoatRoughness: wood ? 0.22 : 0.07 });
  m.userData.real = true; m.userData.B = { value: new THREE.Color(second) };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uB: m.userData.B, uSty: { value: style }, uHoop: { value: hoop ? 1 : 0 }, uT: U.uT });
    sh.vertexShader = 'varying vec3 vRk;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRk = position;');
    sh.fragmentShader = HEAD + sh.fragmentShader.replace('#include <color_fragment>', COL)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0); totalEmissiveRadiance += gGl + fr * (uSty > 7.5 ? vec3(1.0, 0.45, 0.65) * 0.7 : uSty > 0.5 && uSty < 1.5 ? vec3(0.4, 0.8, 1.0) * 0.9 : vec3(0.0)); }`);
  }; m.customProgramCacheKey = () => 'lacquer'; return m;
}
