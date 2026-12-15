// Minimal orbit controls (the repo does not vendor three's OrbitControls). Mouse: drag = rotate, right-drag/shift = pan, wheel = zoom. Touch: 1 finger rotate, 2 fingers pinch zoom + pan.
import * as THREE from 'three';
export class Orbit {
  constructor(camera, el) {
    this.camera = camera; this.target = new THREE.Vector3(); this.el = el;
    this.yaw = 0; this.pitch = 0.8; this.dist = 2000; this.pointers = new Map(); this.last = null;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.pan = e.button === 2 || e.shiftKey; this.last = this.snapshot(); });
    el.addEventListener('pointermove', e => { if (!this.pointers.has(e.pointerId)) return; this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); const s = this.snapshot(), l = this.last; if (!l || s.n !== l.n) { this.last = s; return; }
      if (s.n === 1 && !this.pan) { this.yaw -= (s.cx - l.cx) * 0.005; this.pitch = Math.min(1.5, Math.max(0.08, this.pitch + (s.cy - l.cy) * 0.004)); }
      else { this.panBy(s.cx - l.cx, s.cy - l.cy); if (s.n === 2 && l.d > 0) this.dist = Math.min(9000, Math.max(60, this.dist * l.d / s.d)); }
      this.last = s; this.update(); });
    const up = e => { this.pointers.delete(e.pointerId); this.last = this.snapshot(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', e => { e.preventDefault(); this.dist = Math.min(9000, Math.max(60, this.dist * Math.exp(e.deltaY * 0.001))); this.update(); }, { passive: false });
  }
  snapshot() { const p = [...this.pointers.values()]; const n = p.length; if (!n) return { n: 0 }; const cx = p.reduce((a, b) => a + b.x, 0) / n, cy = p.reduce((a, b) => a + b.y, 0) / n; const d = n > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0; return { n, cx, cy, d }; }
  panBy(dx, dy) { const k = this.dist * 0.0012; const f = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), r = new THREE.Vector3(f.z, 0, -f.x); this.target.addScaledVector(r, -dx * k).addScaledVector(f, -dy * k); }
  lookFrom(pos, tgt) { this.target.copy(tgt); const d = pos.clone().sub(tgt); this.dist = d.length(); this.yaw = Math.atan2(d.x, d.z); this.pitch = Math.asin(d.y / this.dist); this.update(); }
  update() { const c = Math.cos(this.pitch); this.camera.position.set(this.target.x + Math.sin(this.yaw) * c * this.dist, this.target.y + Math.sin(this.pitch) * this.dist, this.target.z + Math.cos(this.yaw) * c * this.dist); this.camera.lookAt(this.target); }
}
