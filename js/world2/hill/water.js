// T-057: the stream of the summit, the falls over the south cliff into the sea, foam and mist at their foot: one mesh, moved by its
// shader (material.js), and their sound: noise through two filters, no file.
import { stream, streamY, FALL, BED, groundAt, toStream, mix } from './land.js';
import { mulberry } from '../forest/random.js';

const hyp = Math.hypot;
// The way of the water through the air: [metres from the lip, height, seconds]. It falls free, and where the rock stands out it is thrown on.
export function falls() {
    const y0 = streamY(stream.y.length - 1) + 0.1, at = s => groundAt(FALL.x + FALL.tx * s, FALL.z + FALL.tz * s), out = [[0, y0, 0]]; let s = 0, y = y0, v = 1, w = 3.4, t = 0;
    while (y > -0.4 && t < 60) { const dt = 0.05; t += dt; v = Math.min(26, v + 9.8 * dt); y -= v * dt; s += w * dt; w = Math.max(1.1, w - 0.6 * dt); while (at(s) > y - 1.3 && s < 160) { s += 0.25; v = Math.max(9, v * 0.97); } if (t - out.at(-1)[2] > 0.16 || y <= -0.4) out.push([s, y, t]); }
    return out;
}
export function build() {
    const P = [], U = [], W = [], I = [], put = (p, uv, w) => { P.push(...p); U.push(...uv); W.push(...w); return P.length / 3 - 1; }, F = stream.p, n = F.length - 1;
    // The stream: a ribbon as wide as its bed, a little below the banks.
    for (let i = 0; i <= n; i++) { const a = F[Math.max(0, i - 1)], b = F[Math.min(n, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, w = mix(1.2, BED + 0.5, Math.min(1, i / 9)), y = stream.y[i] + 0.16, rough = Math.min(1, 6 * Math.abs(stream.y[Math.max(0, i - 1)] - stream.y[Math.min(n, i + 1)]) / l); for (const e of [-1, 0, 1]) put([F[i][0] + nx * w * e, y, F[i][1] + nz * w * e], [e, stream.s[i]], [0, rough, 0, 0]); if (i) for (const e of [0, 1]) { const k = (i - 1) * 3 + e; I.push(k, k + 1, k + 4, k, k + 4, k + 3); } }
    // Three sheets one before the other, wider the deeper they fall.
    const way = falls(), side = [-FALL.tz, FALL.tx], foot = way.at(-1), H = way[0][1]; for (let l = 0; l < 3; l++) for (let i = 0; i < way.length; i++) { const [s, y, t] = way[i], w = (2.7 + 5.2 * Math.pow(1 - Math.max(0, y) / H, 0.75)) * (1 - 0.2 * l), o = s + l * 0.8 * Math.min(1, t) ; const at = P.length / 3; for (const e of [-1, -0.5, 0, 0.5, 1]) put([FALL.x + FALL.tx * (o - e * e * 0.9) + side[0] * w * e, y + 0.05 * l, FALL.z + FALL.tz * (o - e * e * 0.9) + side[1] * w * e], [e, t], [1, Math.max(0, y) / 230, l, 0]); if (i) for (let e = 0; e < 4; e++) { const k = at + e; I.push(k - 5, k - 4, k + 1, k - 5, k + 1, k); } }
    const X = FALL.x + FALL.tx * foot[0], Z = FALL.z + FALL.tz * foot[0], R = 24, c = put([X, 0.42, Z], [0, 0], [2, 0, 0, 0]); for (let k = 0; k <= 32; k++) { const a = k / 32 * Math.PI * 2; put([X + Math.cos(a) * R, 0.42, Z + Math.sin(a) * R], [Math.cos(a), Math.sin(a)], [2, 0, 0, 0]); if (k) I.push(c, c + k + 1, c + k); }
    const r = mulberry(57), card = (x, y, z, size, rise) => { const p = r(), k = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put([x, y, z], [u, v], [3, size, p, rise]); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 13 * Math.sqrt(r()); card(X + Math.cos(a) * d, 1.5, Z + Math.sin(a) * d, 7 + 7 * r(), 10 + 24 * r()); }
    for (let i = 3; i < way.length; i += Math.ceil(way.length / 16)) { const [s, y] = way[i]; card(FALL.x + FALL.tx * (s + 1.5), y, FALL.z + FALL.tz * (s + 1.5), 3.5 + 6 * (1 - y / H), -9); }
    return { position: new Float32Array(P), uv: new Float32Array(U), flow: new Float32Array(W), index: new Uint16Array(I), foot: [X, 0, Z], lip: [FALL.x, H, FALL.z], way };
}
// Loudness by distance: from the foot of the falls, from the lip and, softly, from the stream.
export const loudness = (x, y, z, foot, lip) => { const g = (d, r) => { const k = Math.max(0, 1 - d / r); return k * k; }, a = Math.max(0, Math.min(1, (foot[1] - y) / (foot[1] - lip[1] || 1))), px = mix(foot[0], lip[0], a), pz = mix(foot[2], lip[2], a), b = toStream(x, z)[0]; return Math.min(1, Math.max(g(hyp(px - x, pz - z, mix(foot[1], lip[1], a) - y), 190), 0.30 * g(b, 32) * (Math.abs(y - lip[1]) < 45 ? 1 : 0))); };
export function installSound() {
    let ctx = null, gain = null, source = null, low = null, wanted = 0, dead = false, ready = false; const stats = { level: 0, playing: false };
    // Browsers let sound begin only after a touch or a key.
    const wake = () => { ready = true; if (ctx && ctx.state === 'suspended' && wanted > 0) ctx.resume?.(); }, events = ['pointerdown', 'keydown', 'touchend']; if (typeof addEventListener !== 'undefined') for (const e of events) addEventListener(e, wake, { passive: true });
    function begin() {
        const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) { dead = true; return; }
        try {
            ctx = new A(); const n = ctx.sampleRate * 2 | 0, buffer = ctx.createBuffer(1, n, ctx.sampleRate), d = buffer.getChannelData(0), r = mulberry(5757); let b = 0, p = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; b = 0.985 * b + 0.12 * w; p = 0.80 * p + 0.2 * w; d[i] = 0.55 * b + 0.55 * p; } for (let i = 0; i < 2000; i++) { const t = i / 2000; d[i] = d[i] * t + d[n - 2000 + i] * (1 - t); }
            source = ctx.createBufferSource(); source.buffer = buffer; source.loop = true; source.loopEnd = (n - 2000) / ctx.sampleRate; low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 900; const high = ctx.createBiquadFilter(); high.type = 'highpass'; high.frequency.value = 70; gain = ctx.createGain(); gain.gain.value = 0; source.connect(low); low.connect(high); high.connect(gain); gain.connect(ctx.destination); source.start();
        } catch (e) { console.warn('falls: no sound', e); dead = true; }
    }
    return { stats, set(level) { if (typeof document !== 'undefined' && document.hidden) level = 0; if (Math.abs(level - wanted) < 0.004 && !(level === 0 && wanted > 0)) return; wanted = level; stats.level = level; if (dead || !ready) return; if (!ctx) { if (level <= 0) return; begin(); if (!ctx || dead) return; }
        // Near by it is bright, far away a rumble.
        const t = ctx.currentTime; gain.gain.setTargetAtTime(level * 0.42, t, 0.25); low.frequency.setTargetAtTime(420 + 5200 * level, t, 0.3); stats.playing = level > 0; if (level > 0 && ctx.state === 'suspended') ctx.resume?.(); else if (level <= 0 && ctx.state === 'running') setTimeout(() => { if (wanted <= 0) ctx?.suspend?.(); }, 1500); },
        dispose() { if (typeof removeEventListener !== 'undefined') for (const e of events) removeEventListener(e, wake); try { source?.stop(); ctx?.close?.(); } catch (_) { /* closed already */ } ctx = null; dead = true; } };
}
