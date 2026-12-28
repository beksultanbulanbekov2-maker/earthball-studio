// PBR helpers: triplanar world-space mapping for instanced unit boxes (no stretched UVs), car paint with clearcoat,
// salt streaks on the lower body and rare edge chips, and an environment map captured from the street itself.
import * as THREE from 'three';

const TP_VERT = `
vec4 tpP = vec4(transformed, 1.0); vec3 tpN = objectNormal;
#ifdef USE_INSTANCING
  tpP = instanceMatrix * tpP; tpN = mat3(instanceMatrix) * tpN;
#endif
vTpPos = (modelMatrix * tpP).xyz; vTpNrm = normalize(mat3(modelMatrix) * tpN);`;

// triplanar: set = {map, normalMap, roughnessMap}, size = metres covered by one texture tile
export function triplanar(set, size, params = {}) {
  const m = new THREE.MeshStandardMaterial({ color: params.color ?? 0xffffff, roughness: params.roughness ?? 1, metalness: 0, envMapIntensity: params.env ?? 0.6 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tpMap: { value: set.map }, tpNor: { value: set.normalMap }, tpRgh: { value: set.roughnessMap }, tpScale: { value: 1 / size }, tpNs: { value: params.normalStrength ?? 1 } });
    sh.vertexShader = 'varying vec3 vTpPos; varying vec3 vTpNrm;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + TP_VERT);
    sh.fragmentShader = 'varying vec3 vTpPos; varying vec3 vTpNrm; uniform sampler2D tpMap, tpNor, tpRgh; uniform float tpScale, tpNs;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 tpB = pow(abs(normalize(vTpNrm)), vec3(4.0)); tpB /= dot(tpB, vec3(1.0));
        vec2 tuX = vTpPos.zy * tpScale, tuY = vTpPos.xz * tpScale, tuZ = vTpPos.xy * tpScale;
        diffuseColor *= texture2D(tpMap, tuX) * tpB.x + texture2D(tpMap, tuY) * tpB.y + texture2D(tpMap, tuZ) * tpB.z;`)
      .replace('#include <roughnessmap_fragment>', `
        float roughnessFactor = roughness * (texture2D(tpRgh, tuX).g * tpB.x + texture2D(tpRgh, tuY).g * tpB.y + texture2D(tpRgh, tuZ).g * tpB.z);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 nW = normalize(vTpNrm);
          vec3 tX = texture2D(tpNor, tuX).xyz * 2.0 - 1.0, tY = texture2D(tpNor, tuY).xyz * 2.0 - 1.0, tZ = texture2D(tpNor, tuZ).xyz * 2.0 - 1.0;
          tX.xy *= tpNs; tY.xy *= tpNs; tZ.xy *= tpNs;
          vec3 nX = vec3(tX.xy + nW.zy, abs(tX.z) * nW.x), nY = vec3(tY.xy + nW.xz, abs(tY.z) * nW.y), nZ = vec3(tZ.xy + nW.xy, abs(tZ.z) * nW.z);
          vec3 wn = normalize(nX.zyx * tpB.x + nY.xzy * tpB.y + nZ.xyz * tpB.z);
          normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`);
  };
  m.customProgramCacheKey = () => 'tp' + size + (params.normalStrength ?? 1);
  return m;
}

// glossy red enamel under clear lacquer + salt streaks low on the body + rare chips on edges
export function carPaint(color = 0xa8121c) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.2 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vTpPos; varying vec3 vTpNrm;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + TP_VERT);
    sh.fragmentShader = `varying vec3 vTpPos; varying vec3 vTpNrm;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ return vn(p)*0.5 + vn(p*2.1)*0.25 + vn(p*4.3)*0.125 + vn(p*8.7)*0.0625; }
      float saltM = 0.0, chipM = 0.0;\n` + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float lat = vTpPos.x + vTpPos.z * 0.7;
          float band = smoothstep(0.78, 0.42, vTpPos.y);                          // lower body only
          float streak = fb(vec2(lat * 9.0, vTpPos.y * 1.6)) * 0.7 + fb(vec2(lat * 34.0, vTpPos.y * 5.0)) * 0.5;
          saltM = clamp(band * smoothstep(0.42, 0.85, streak + band * 0.25), 0.0, 1.0);
          float edge = clamp(length(fwidth(normalize(vTpNrm))) * 6.0, 0.0, 1.0);    // high normal change = rib / edge
          chipM = edge * step(0.86, fb(vTpPos.xy * 22.0 + vTpPos.z * 13.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.72, 0.68), saltM * 0.75);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.42, 0.40), chipM); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.85, max(saltM * 0.9, chipM));`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>`)
      .replace('vec3 clearcoatNormal', 'vec3 clearcoatNormal');
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.clearcoat *= (1.0 - max(saltM * 0.8, chipM));`);
  };
  m.customProgramCacheKey = () => 'paint';
  return m;
}
export const chrome = () => new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1.0, roughness: 0.035, envMapIntensity: 1.4 });

// small environment cube captured from the street (truck hidden) -> PMREM -> scene.environment
export function streetEnvironment(renderer, scene, at, hide = []) {
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cc = new THREE.CubeCamera(0.2, 600, rt); cc.position.copy(at); scene.add(cc);
  hide.forEach(o => o.visible = false); const fog = scene.fog; scene.fog = null; cc.update(renderer, scene); scene.fog = fog; hide.forEach(o => o.visible = true);
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromCubemap(rt.texture).texture; pm.dispose(); scene.remove(cc);
  scene.environment = env; return env;
}
