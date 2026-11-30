// Claude independent check of C2b poses (oracle written from the canonical JSON, not from the PR).
import fs from 'node:fs';
import * as THREE from '/home/claude/martin-hsu/libs/three/build/three.module.js';
const html = fs.readFileSync('/home/claude/martin-hsu/index.html', 'utf8');
const sec = (n) => { const b = `        // === ${n} BEGIN ===`, e = `        // === ${n} END ===`; return html.slice(html.indexOf(b), html.indexOf(e) + e.length); };
const win = { __VH: {} };
const c2 = new Function('window', 'location', `'use strict';\n${sec('WE03C2-FIXTURE')}\nreturn WE03C2_API;`)(win, { search: '' });
win.__VH.we03c2 = c2; win.__VH.__th = () => 0;
const api = new Function('window', 'location', `'use strict';\n${sec('WE03C2B-REPLAY')}\nreturn WE03C2B_API;`)(win, { search: '' });
const plan = JSON.parse(fs.readFileSync('/home/claude/martin-hsu/specs/we03/fixture_plan.json', 'utf8'));
let maxErr = 0, worst = null, n = 0, dirErr = 0; const notes = {};
const oracle = (s, t) => {
  t = Math.min(Math.max(t, 0), s.sim_seconds);
  if (s.kind !== 'path') { const i = t >= s.sim_seconds ? s.stops.length - 1 : Math.min(s.stops.length - 1, Math.floor(t / s.hold_seconds)); return s.stops[i]; }
  let d = s.speed_mps * t; const w = s.waypoints;
  for (let i = 0; i < w.length - 1; i++) { const L = Math.hypot(w[i+1][0]-w[i][0], w[i+1][1]-w[i][1]); if (d <= L || i === w.length - 2) { const f = Math.min(1, d / L); return [w[i][0] + (w[i+1][0]-w[i][0]) * f, w[i][1] + (w[i+1][1]-w[i][1]) * f]; } d -= L; }
};
for (const s of plan.replay_scenarios) {
  const times = []; for (let k = 0; k <= s.sim_seconds * 60; k++) times.push(k / 60);
  if (s.kind === 'path') { let c = 0; const w = s.waypoints; for (let i = 0; i < w.length - 1; i++) { c += Math.hypot(w[i+1][0]-w[i][0], w[i+1][1]-w[i][1]); const tb = c / s.speed_mps; times.push(tb - 1e-6, tb, tb + 1e-6); } }
  else times.push(19.999999, 20, 39.999999, 40, 60);
  for (const t of times) { if (t > s.sim_seconds + 1e-9) continue; const p = api.samplePose(s.name, t), o = oracle(s, t); n++;
    const e = Math.max(Math.abs(p.x - o[0]), Math.abs(p.z - o[1])); if (e > maxErr) { maxErr = e; worst = [s.name, t, p.x, p.z, o]; }
    const q = new THREE.Quaternion(); const yaw = Math.atan2(-Math.sin(p.heading), -Math.cos(p.heading));
    q.setFromEuler(new THREE.Euler(p.pitch, yaw, 0, 'YXZ'));
    // compare with the PR's camera quaternion via driver-independent path: recompute forward from PR heading/pitch
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q), want = new THREE.Vector3(Math.sin(p.heading) * Math.cos(p.pitch), Math.sin(p.pitch), Math.cos(p.heading) * Math.cos(p.pitch));
    dirErr = Math.max(dirErr, fwd.distanceTo(want)); }
  const end = api.samplePose(s.name, s.sim_seconds), wl = s.kind === 'path' ? s.waypoints.at(-1) : s.stops.at(-1);
  notes[s.name] = { endGap: +Math.hypot(end.x - wl[0], end.z - wl[1]).toFixed(4), y: end.y };
}
const s3 = api.samplePose('S3_B3_diagonal', 80);
console.log(JSON.stringify({ samples: n, maxErr, worst: maxErr > 1e-6 ? worst : null, forwardDirErr: dirErr, notes, s3At80: [s3.x, s3.z], scenariosMatch: JSON.stringify(api.listScenarios().map(s => [s.name, s.kind, s.sim_seconds, s.speed_mps ?? s.hold_seconds, s.waypoints ?? s.stops])) === JSON.stringify(plan.replay_scenarios.map(s => [s.name, s.kind, s.sim_seconds, s.speed_mps ?? s.hold_seconds, s.waypoints ?? s.stops])) }));
