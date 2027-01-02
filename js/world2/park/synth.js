// T-060 stage D: the raw matter of every sound the park makes itself: noise, crackle, and a few short ways to strike a note. Nothing is recorded. Works in a
// live audio context and in an offline one (the same sounds can be written to a file).
const dice = seed => { let h = seed | 0 || 1; return () => { h = Math.imul(h ^ h >>> 15, 2246822519) + 0x9e3779b9 | 0; const t = Math.imul(h ^ h >>> 13, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296; }; };
export { dice };
const kept = new WeakMap(), shelf = ctx => { let s = kept.get(ctx); if (!s) kept.set(ctx, s = {}); return s; };
// Three seconds of soft noise, deep and light mixed, without a seam.
export function noise(ctx) {
    const s = shelf(ctx); if (s.noise) return s.noise; const n = ctx.sampleRate * 3 | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = dice(41); let a = 0, c = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; a = 0.985 * a + 0.12 * w; c = 0.8 * c + 0.2 * w; d[i] = 0.5 * a + 0.5 * c; } for (let i = 0; i < 3000; i++) { const t = i / 3000; d[i] = d[i] * t + d[n - 3000 + i] * (1 - t); } return s.noise = b;
}
// White noise: for what is sharp.
export function hiss(ctx) { const s = shelf(ctx); if (s.hiss) return s.hiss; const n = ctx.sampleRate * 2 | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = dice(97); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1; return s.hiss = b; }
// Stars that burst one by one: many small cracks, dense at first, then fewer; `form` 0 dry and quick, 1 long and sparkling.
export function crackle(ctx, form = 0) {
    const s = shelf(ctx), k = 'crackle' + form; if (s[k]) return s[k]; const rate = ctx.sampleRate, long = form ? 2.7 : 1.3, n = rate * long | 0, b = ctx.createBuffer(1, n, rate), d = b.getChannelData(0), r = dice(7 + form * 31), many = form ? 210 : 90;
    for (let i = 0; i < many; i++) { const t = form ? 0.12 + Math.pow(r(), 1.25) * (long - 0.3) : Math.pow(r(), 1.7) * (long - 0.15), at = t * rate | 0, l = (0.0025 + 0.009 * r() * r()) * rate, loud = (0.25 + 0.75 * r() * r()) * (1 - 0.72 * t / long), ring = 1800 + 5200 * r(); let low = 0; for (let j = 0; j < l * 5 && at + j < n; j++) { const e = Math.exp(-j / l), w = r() * 2 - 1; low = 0.55 * low + 0.45 * w; d[at + j] += loud * e * (0.75 * (w - low * 0.4) + 0.35 * Math.sin(6.2832 * ring * j / rate)); } }
    let most = 0; for (let i = 0; i < n; i++) most = Math.max(most, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= 0.9 / (most || 1); return s[k] = b;
}
const LOW = 0.0006;
// A tone from f to f1 (Hz) at the time t. out: where to.
export function tone(ctx, out, t, { f, f1 = f, long = 0.3, wave = 'sine', level = 0.1, attack = 0.006, slide = long, detune = 0, table = null }) { const o = ctx.createOscillator(), g = ctx.createGain(); if (table) o.setPeriodicWave(table); else o.type = wave; o.detune.value = detune; o.frequency.setValueAtTime(f, t); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(12, f1), t + slide); g.gain.setValueAtTime(LOW, t); g.gain.linearRampToValueAtTime(level, t + attack); g.gain.exponentialRampToValueAtTime(LOW, t + Math.max(long, attack + 0.01)); o.connect(g); g.connect(out); o.start(t); o.stop(t + Math.max(long, attack + 0.01) + 0.03); return o; }
// A burst of noise through a filter whose pitch slides from f to f1.
export function rush(ctx, out, t, { type = 'bandpass', f = 800, f1 = f, q = 0.8, long = 0.3, level = 0.2, attack = 0.004, buffer = noise(ctx), at = 0.2, rate = 1, loop = false }) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buffer; s.playbackRate.value = rate; s.loop = loop || long > buffer.duration - at; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f1 !== f) b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + long); g.gain.setValueAtTime(LOW, t); g.gain.linearRampToValueAtTime(level, t + attack); g.gain.exponentialRampToValueAtTime(LOW, t + Math.max(long, attack + 0.01)); s.connect(b); b.connect(g); g.connect(out); s.start(t, at % buffer.duration); s.stop(t + long + 0.05); return s; }
export function panner(ctx) { return ctx.createStereoPanner ? ctx.createStereoPanner() : null; }
