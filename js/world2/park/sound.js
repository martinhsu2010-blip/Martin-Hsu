// T-060: what one hears in the park, made in the browser: a tune for each land (own music: a few bars that follow a round of chords, with a second
// voice and light drums), the march of the parade while a float is near, the rumble of the nearest running ride, water, the bangs of the fireworks. Uses the audio of the game, so it is as loud and as
// silent as that; nothing plays before the player has touched the page.
const SCALE = [0, 2, 4, 5, 7, 9, 11], note = (root, d) => root * 2 ** ((SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12);
// By land: key, seconds of a step, wave, chords (degrees), figure (steps of the chord; -1 rests), length of a note, loudness.
const TUNES = [
    [261.63, 0.24, 'triangle', [0, 3, 4, 0, 5, 3, 1, 4], [0, 2, 4, 7, 4, 2, 9, 7], 0.30, 0.9], [293.66, 0.21, 'sine', [0, 4, 5, 3, 0, 1, 4, 0], [7, 4, 2, 7, 4, 2, 9, 4, 2], 0.42, 1.25], [220.0, 0.135, 'sawtooth', [5, 3, 0, 4], [0, 0, 7, 0, 4, 0, 7, 9], 0.10, 0.34],
    [246.94, 0.27, 'triangle', [0, 5, 3, 4], [0, -1, 4, 7, -1, 4, 9, -1], 0.34, 1.0], [196.0, 0.19, 'square', [0, 0, 3, 0, 4, 3, 0, 4], [0, 4, 2, 4, 7, 4, 2, 4], 0.09, 0.30], [233.08, 0.30, 'sine', [5, 3, 0, 4], [0, 4, 7, 11, 9, 7, 4, 2], 0.95, 1.1],
    [261.63, 0.17, 'triangle', [0, 0, 3, 4, 0, 5, 3, 4], [4, -1, 4, 5, 7, -1, 4, -1, 2, -1, 4, 2, 0, -1, -1, -1], 0.24, 1.7]      // the parade: a march
];
// The second voice of each (steps of the scale over the chord, every second bar) and its drums: k deep, s snare, h high, . rest.
const SECOND = [[9, -1, 7, -1, 9, 11, -1, -1], [11, -1, -1, 9, -1, -1, 7, -1, -1], [7, -1, 9, 7, -1, 4, -1, -1], [9, -1, -1, 11, -1, 9, 7, -1], [7, 9, 7, -1, 4, -1, 7, -1], [14, -1, -1, -1, 11, -1, -1, -1], [11, -1, 11, 9, 11, -1, 7, -1, 9, -1, 11, 9, 7, -1, -1, -1]], DRUMS = ['k.h.s.h.', '..h..h..h', 'k.hhs.hh', 'k..h.k.h', 'k.s.k.s.', '....h...', 'k.h.s.hhk.k.s.hs'];
export function createSound(audio) {
    let ctx = null, out = null, hum = null, humTone = null, wet = null, crowd = null, next = 0, step = 0, land = -1, tune = null, buffer = null; const stats = { land: -1, level: 0, notes: 0, playing: false };
    const loop = (from, type, f, q = 0.7) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buffer; s.loop = true; s.loopStart = from; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(0, from); return [g, b, s]; };
    function begin() {
        ctx = audio.ctx; out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); const n = ctx.sampleRate * 3 | 0; buffer = ctx.createBuffer(1, n, ctx.sampleRate); const d = buffer.getChannelData(0); let a = 0, b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = 0.985 * a + 0.12 * w; b = 0.8 * b + 0.2 * w; d[i] = 0.5 * a + 0.5 * b; } for (let i = 0; i < 3000; i++) { const t = i / 3000; d[i] = d[i] * t + d[n - 3000 + i] * (1 - t); }
        [hum, humTone] = loop(0.1, 'lowpass', 240); [wet] = loop(0.9, 'highpass', 900); [crowd] = loop(1.7, 'bandpass', 480, 0.6); next = ctx.currentTime + 0.1;
    }
    function play(t, f, long, wave, level) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = wave; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + long); o.connect(g); g.connect(out); o.start(t); o.stop(t + long + 0.02); stats.notes++; }
    function drum(t, kind, level) { if (kind === 'k') { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.11); g.gain.setValueAtTime(level * 1.5, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.16); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.18); return; } const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), long = kind === 's' ? 0.11 : 0.035; s.buffer = buffer; b.type = 'highpass'; b.frequency.value = kind === 's' ? 1500 : 5200; g.gain.setValueAtTime(level * (kind === 's' ? 1.6 : 1.1), t); g.gain.exponentialRampToValueAtTime(0.0008, t + long); s.connect(b); b.connect(g); g.connect(out); s.start(t, 0.3 + (t * 7) % 1.5, long + 0.02); }
    return {
        stats,
        // near: 0 outside of the park to 1; land; ride: loudness and speed of the nearest car; water: of the nearest water; night: 0 to 1; march: how near a float of the parade is, 0 to 1
        tick(near, where, ride, speed, water, night, march = 0) {
            if (!audio?.ctx || audio.ctx.state !== 'running') { stats.playing = false; return; } if (!ctx) { if (near <= 0) return; begin(); }
            const quiet = typeof document !== 'undefined' && document.hidden, t = ctx.currentTime, level = quiet ? 0 : near; stats.level = level; stats.playing = level > 0; out.gain.setTargetAtTime(level * 0.55, t, 0.4); if (level <= 0) { next = t + 0.2; return; }
            hum.gain.setTargetAtTime(ride * 0.75, t, 0.12); humTone.frequency.setTargetAtTime(140 + 34 * speed, t, 0.15); wet.gain.setTargetAtTime(water * 0.16, t, 0.3); crowd.gain.setTargetAtTime(0.045, t, 0.5);
            const on = march > (land === 6 ? 0.12 : 0.3); if (on) where = 6; const soft = on ? 0.45 + 0.75 * march : 1 - 0.25 * night;
            if (where !== land) { land = stats.land = where; tune = TUNES[where] || TUNES[0]; step = 0; next = Math.max(next, t + 0.35); } if (next < t - 1) next = t + 0.05;
            const [root, beat, wave, chords, figure, long, loud] = tune; for (let k = 0; k < 4 && next < t + 0.25; k++) { const n = figure.length, bar = Math.floor(step / n) % chords.length, i = step % n, d = chords[bar], f = figure[i]; if (f >= 0) play(next, note(root, d + f), long, wave, 0.030 * loud * soft); if (i === 0 || i === n >> 1) play(next, note(root / 2, d), beat * 3, 'triangle', 0.034 * soft); const s = SECOND[land][i % SECOND[land].length], q = DRUMS[land][i % DRUMS[land].length]; if (bar % 2 && s >= 0) play(next, note(root, d + s), long * 1.6, 'sine', 0.020 * soft); if (q !== '.') drum(next, q, (land === 6 ? 0.05 : 0.018) * soft); step++; next += beat; }
        },
        // A shell goes off at so many metres: it is heard later.
        bang(far) { if (!ctx || ctx.state !== 'running' || stats.level <= 0) return; const t = ctx.currentTime + far / 340, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buffer; b.type = 'lowpass'; b.frequency.setValueAtTime(900, t); b.frequency.exponentialRampToValueAtTime(120, t + 0.7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(1.1, 130 / Math.max(60, far)), t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 1.2, 1.3); },
        dispose() { if (!ctx) return; try { out.disconnect(); } catch (_) { /* closed */ } ctx = null; land = -1; }
    };
}
