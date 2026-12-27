// Illustrated-style post effect (owner reference 2026-12-27): dark ink lines on every depth edge (silhouettes of
// the ship, posts, planks, balls), a warm "golden hour" grade, slight saturation lift and a fine paper grain.
import * as THREE from "three";
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";

const frag = /* glsl */ `
uniform float thick;
uniform float strength;
uniform vec3 inkColor;
float vz(vec2 uv) {                       // positive linear view depth
  float d = readDepth(uv);
  float z = d * 2.0 - 1.0;
  return 2.0 * cameraNear * cameraFar / (cameraFar + cameraNear - z * (cameraFar - cameraNear));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec2 px = thick * texelSize;
  float c = vz(uv);
  float l = vz(uv + vec2(px.x, 0.0)), r = vz(uv - vec2(px.x, 0.0));
  float u = vz(uv + vec2(0.0, px.y)), d = vz(uv - vec2(0.0, px.y));
  float lap = abs(l + r + u + d - 4.0 * c) / max(c, 0.001);
  float g = max(max(abs(l - c), abs(r - c)), max(abs(u - c), abs(d - c))) / max(c, 0.001);
  float e = smoothstep(0.035, 0.09, max(lap * 0.5, g));
  e *= 1.0 - smoothstep(60.0, 160.0, c);  // no lines on the far sky / sea horizon
  vec3 col = inputColor.rgb;
  // neutral, crisp grade like the reference: S-curve contrast, a little more saturation, cool shadows
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(lum), col, 1.15);
  col = clamp(col, 0.0, 1.0);
  col = col * col * (3.0 - 2.0 * col) * 0.45 + col * 0.55;
  col = mix(col, col * vec3(0.93, 0.99, 1.06), 1.0 - smoothstep(0.1, 0.5, lum));
  col += (hash(uv * 1733.0) - 0.5) * 0.025;  // paper grain
  col = mix(col, inkColor, e * strength);
  outputColor = vec4(col, inputColor.a);
}`;

export class InkEffect extends Effect {
  constructor({ thick = 1.6, strength = 0.9 } = {}) {
    super("InkEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ["thick", new THREE.Uniform(thick)], ["strength", new THREE.Uniform(strength)],
        ["inkColor", new THREE.Uniform(new THREE.Color("#1c1410"))],
      ]),
    });
  }
}
