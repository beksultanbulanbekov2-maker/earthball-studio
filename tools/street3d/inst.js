// Instancer: collects matrices + colours per (geometry, material) key and emits one InstancedMesh per key.
import * as THREE from 'three';
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
export class Inst {
  constructor() { this.map = new Map(); this.count = 0; }
  // base: Matrix4 of the parent frame; pos/rot/scl are local (rot = Euler xyz in radians)
  add(key, geo, mat, base, pos, scl = [1, 1, 1], rot = [0, 0, 0], color = null) {
    let e = this.map.get(key);
    if (!e) { e = { geo, mat, ms: [], cs: [] }; this.map.set(key, e); }
    _e.set(rot[0], rot[1], rot[2]); _q.setFromEuler(_e); _p.set(pos[0], pos[1], pos[2]); _s.set(scl[0], scl[1], scl[2]);
    _m.compose(_p, _q, _s);
    e.ms.push(base ? base.clone().multiply(_m) : _m.clone()); e.cs.push(color);
  }
  addM(key, geo, mat, m, color = null) {
    let e = this.map.get(key);
    if (!e) { e = { geo, mat, ms: [], cs: [] }; this.map.set(key, e); }
    e.ms.push(m.clone()); e.cs.push(color);
  }
  build(parent) {
    const c = new THREE.Color(); let total = 0, meshes = 0;
    for (const [, e] of this.map) {
      const im = new THREE.InstancedMesh(e.geo, e.mat, e.ms.length);
      e.ms.forEach((m, i) => { im.setMatrixAt(i, m); if (e.cs[i] != null) { c.set(e.cs[i]); im.setColorAt(i, c); } });
      if (e.cs.some(v => v != null)) e.ms.forEach((m, i) => { if (e.cs[i] == null) { c.set(0xffffff); im.setColorAt(i, c); } });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.frustumCulled = false; parent.add(im); total += e.ms.length; meshes++;
    }
    this.count = total; return { instances: total, meshes };
  }
}
