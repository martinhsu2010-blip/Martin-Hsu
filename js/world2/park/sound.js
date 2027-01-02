// T-060: what one hears in the park, made in the browser: a tune for each land (own music: a few bars that follow a round of chords, with a second
// voice and light drums), the march of the parade while a float is near. Uses the audio of the game, so it is as loud and as silent as that; nothing plays
// before the player has touched the page.
//
// Stage D: sounds have places. Each source is a small chain (loudness, dullness, side), set from where it stands against the camera: one hears the organ of the
// carousel (its own waltz) from afar and louder with every step, a coaster that comes and goes by, water, the murmur of people, bells and horns of the stalls,
// the manor. The fireworks are in booms.js.
import { noise, hiss, tone, rush, panner } from './synth.js';
import { createBooms, UP } from './booms.js';
const SCALE = [0, 2, 4, 5, 7, 9, 11], note = (root, d) => root * 2 ** ((SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// By land: key, seconds of a step, wave, chords (degrees), figure (steps of the chord; -1 rests), length of a note, loudness.
const TUNES = [
    [261.63, 0.24, 'triangle', [0, 3, 4, 0, 5, 3, 1, 4], [0, 2, 4, 7, 4, 2, 9, 7], 0.30, 0.9], [293.66, 0.21, 'sine', [0, 4, 5, 3, 0, 1, 4, 0], [7, 4, 2, 7, 4, 2, 9, 4, 2], 0.42, 1.25], [220.0, 0.135, 'sawtooth', [5, 3, 0, 4], [0, 0, 7, 0, 4, 0, 7, 9], 0.10, 0.34],
    [246.94, 0.27, 'triangle', [0, 5, 3, 4], [0, -1, 4, 7, -1, 4, 9, -1], 0.34, 1.0], [196.0, 0.19, 'square', [0, 0, 3, 0, 4, 3, 0, 4], [0, 4, 2, 4, 7, 4, 2, 4], 0.09, 0.30], [233.08, 0.30, 'sine', [5, 3, 0, 4], [0, 4, 7, 11, 9, 7, 4, 2], 0.95, 1.1],
    [261.63, 0.17, 'triangle', [0, 0, 3, 4, 0, 5, 3, 4], [4, -1, 4, 5, 7, -1, 4, -1, 2, -1, 4, 2, 0, -1, -1, -1], 0.24, 1.7]      // the parade: a march
];
// The second voice of each (steps of the scale over the chord, every second bar) and its drums: k deep, s snare, h high, . rest.
const SECOND = [[9, -1, 7, -1, 9, 11, -1, -1], [11, -1, -1, 9, -1, -1, 7, -1, -1], [7, -1, 9, 7, -1, 4, -1, -1], [9, -1, -1, 11, -1, 9, 7, -1], [7, 9, 7, -1, 4, -1, 7, -1], [14, -1, -1, -1, 11, -1, -1, -1], [11, -1, 11, 9, 11, -1, 7, -1, 9, -1, 11, 9, 7, -1, -1, -1]], DRUMS = ['k.h.s.h.', '..h..h..h', 'k.hhs.hh', 'k..h.k.h', 'k.s.k.s.', '....h...', 'k.h.s.hhk.k.s.hs'];
// The waltz of the carousel, written for it: bars of three beats, [chord, [step, beats]...]; 32 of them, then from the beginning.
export const WALTZ = { root: 174.61, beat: 0.345, bars: [
    [0, [4, 1], [7, 1], [9, 1]], [0, [11, 2], [9, 1]], [4, [8, 1], [10, 1], [8, 1]], [4, [6, 2], [4, 1]], [4, [4, 1], [6, 1], [8, 1]], [4, [10, 2], [8, 1]], [0, [9, 1], [8, 1], [7, 1]], [0, [7, 2], [4, 1]],
    [0, [4, 1], [7, 1], [9, 1]], [0, [11, 2], [12, 1]], [3, [12, 1], [10, 1], [7, 1]], [3, [5, 2], [7, 1]], [0, [9, 0.5], [8, 0.5], [7, 1], [4, 1]], [4, [8, 0.5], [7, 0.5], [6, 1], [4, 1]], [0, [7, 1], [9, 1], [11, 1]], [0, [7, 2], [-1, 1]],
    [5, [12, 1.5], [11, 0.5], [9, 1]], [5, [7, 1], [9, 1], [12, 1]], [1, [11, 1.5], [10, 0.5], [8, 1]], [1, [5, 1], [8, 1], [10, 1]], [4, [10, 1], [9, 1], [8, 1]], [4, [6, 1], [8, 1], [11, 1]], [0, [9, 0.5], [10, 0.5], [9, 1], [7, 1]], [0, [4, 3]],
    [3, [5, 1], [7, 1], [10, 1]], [3, [12, 2], [10, 1]], [0, [9, 1], [11, 1], [9, 1]], [0, [7, 2], [4, 1]], [1, [5, 1], [8, 1], [7, 1]], [4, [6, 1], [8, 1], [10, 1]], [0, [7, 1], [4, 1], [2, 1]], [0, [7, 3]]] };
// What announces a message: four bells.
const CHIME = [[659.25, 0], [523.25, 0.42], [587.33, 0.84], [392.0, 1.26]];

export function createSound(audio) {
    let ctx = null, out = null, tunes = null, wide = null, booms = null, next = 0, step = 0, land = -1, tune = null, screams = 0, pipe = null, bar = 0, turn = 0, calls = 0, ghosts = 0, E = null, lives = []; const stats = { land: -1, level: 0, notes: 0, playing: false, organ: 0, pipes: 0, calls: 0, chimes: 0, launches: 0, bangs: 0, screams: 0, at: {} };
    const live = o => { lives.push(o); return o; };      // what runs on and has to be stopped
    // A source with a place: into `in`; set(k loudness, dull Hz, pan).
    function source(to, level = 1) { const g = ctx.createGain(), f = ctx.createBiquadFilter(), p = panner(ctx); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 9000; f.Q.value = 0.2; g.connect(f); if (p) { f.connect(p); p.connect(to); } else f.connect(to); return { in: g, set(name, k, cut = 12000, pan = 0, soft = 0.18) { const t = ctx.currentTime; stats.at[name] = k; g.gain.setTargetAtTime(k * level, t, soft); f.frequency.setTargetAtTime(Math.min(cut, ctx.sampleRate * 0.45), t, soft); if (p) p.pan.setTargetAtTime(clamp(pan, -0.9, 0.9), t, soft); } }; }
    const loop = (to, from, type, f, q = 0.7, level = 1) => { const s = live(ctx.createBufferSource()), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(ctx); s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = level; s.connect(b); b.connect(g); g.connect(to); s.start(0, from); return [g, b, s]; };
    function begin() {
        ctx = audio.ctx; out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); tunes = ctx.createGain(); tunes.connect(out); wide = ctx.createGain(); wide.gain.value = 0; wide.connect(ctx.destination); booms = createBooms(ctx, wide); const t = ctx.currentTime; next = turn = t + 0.1;
        // Coaster: the deep roll, the rattle of the wheels, the rush of air; water: its body and its spray; people: three voices of a murmur that come and go.
        E = { ride: source(out), water: source(out), crowd: source(out), organ: source(out), stall: source(out), manor: source(out) }; E.roll = loop(E.ride.in, 0.1, 'lowpass', 240, 0.9); E.rattle = loop(E.ride.in, 0.7, 'bandpass', 620, 1.6, 0.3); E.air = loop(E.ride.in, 1.1, 'highpass', 1700, 0.5, 0.1); E.deep = loop(E.water.in, 1.3, 'bandpass', 420, 0.5, 0.8); E.spray = loop(E.water.in, 0.9, 'highpass', 1400, 0.5, 0.5);
        for (const [i, f] of [[0, 330], [1, 610], [2, 1150]]) { const [g] = loop(E.crowd.in, 0.3 + i * 0.8, 'bandpass', f, 2.2, [1, 0.8, 0.4][i]), o = live(ctx.createOscillator()), k = ctx.createGain(); o.frequency.value = [2.3, 3.1, 4.3][i]; k.gain.value = [0.5, 0.45, 0.25][i]; o.connect(k); k.connect(g.gain); o.start(); } { const m = loop(E.manor.in, 2.1, 'bandpass', 210, 7, 2.2), o = live(ctx.createOscillator()), k = ctx.createGain(); o.frequency.value = 0.13; k.gain.value = 70; o.connect(k); k.connect(m[1].frequency); o.start(); }
        // Organ pipes: a tone rich in the first few overtones, and the tremble of the bellows.
        pipe = ctx.createPeriodicWave(new Float32Array(10), Float32Array.from([0, 1, 0.55, 0.42, 0.2, 0.16, 0.08, 0.06, 0.03, 0.02])); const shake = live(ctx.createOscillator()), deep = ctx.createGain(); E.bellows = ctx.createGain(); E.bellows.connect(E.organ.in); shake.frequency.value = 5.6; deep.gain.value = 0.13; shake.connect(deep); deep.connect(E.bellows.gain); shake.start();
    }
    const play = (t, f, long, wave, level, to = tunes) => { tone(ctx, to, t, { f, long, wave, level, attack: 0.012 }); stats.notes++; };
    function drum(t, kind, level, to = tunes) { if (kind === 'k') tone(ctx, to, t, { f: 120, f1: 48, long: 0.16, slide: 0.11, level: level * 1.5, attack: 0.002 }); else rush(ctx, to, t, { type: 'highpass', f: kind === 's' ? 1500 : 5200, long: kind === 's' ? 0.11 : 0.035, level: level * (kind === 's' ? 1.6 : 1.1), at: 0.3 + (t * 7) % 1.5, attack: 0.001 }); }
    // The organ, a bar at a time: melody on pipes with a softer rank an octave up, the left hand oom-pah-pah, a bell on the first beat, a small cymbal.
    function waltz(now) {
        if (turn < now - 1) turn = now + 0.05; const { root, beat, bars } = WALTZ; while (turn < now + 0.4) { const [chord, ...line] = bars[bar % bars.length], to = E.bellows; let t = turn; for (const [d, n] of line) { const long = n * beat; if (d >= 0) { const f = note(root * 2, d); tone(ctx, to, t, { f, long: long * 0.96, level: 0.15, attack: 0.02, table: pipe }); tone(ctx, to, t, { f: f * 2, long: long * 0.8, level: 0.035, attack: 0.012 }); rush(ctx, to, t, { type: 'bandpass', f: f * 2, q: 4, long: 0.035, level: 0.05, buffer: hiss(ctx), at: 0.1 }); stats.pipes++; } t += long; }
            tone(ctx, to, turn, { f: note(root / 2, chord), long: beat * 1.1, level: 0.15, attack: 0.02, table: pipe }); for (const k of [1, 2]) { for (const d of [2, 4]) tone(ctx, to, turn + k * beat, { f: note(root, chord + d), long: beat * 0.55, level: 0.05, attack: 0.015, table: pipe }); drum(turn + k * beat, 'h', 0.05, to); } drum(turn, 'k', 0.08, to); if (bar % 2 === 0) tone(ctx, to, turn, { f: note(root * 4, chord + 4), long: 0.7, level: 0.05, wave: 'triangle' }); bar++; turn += 3 * beat; }
    }
    const awake = () => audio?.ctx?.state === 'running', hidden = () => typeof document !== 'undefined' && document.hidden;
    return {
        stats, WALTZ, get booms() { return booms; }, get ctx() { return ctx; }, get bus() { return out; },
        // near: 0 outside of the park to 1; land; ride: loudness and speed of the nearest car; night: 0 to 1; march: how near a float of the parade is, 0 to 1;
        // at: { ride, water, crowd, organ, manor: [loudness 0 to 1, dullness in Hz, side -1 to 1] }; inside: in the haunted house, where the park is far away.
        tick({ near = 0, land: where = 0, speed = 0, night = 0, march = 0, at = {}, inside = false }) {
            if (!awake()) { stats.playing = false; return; } if (!ctx) { if (near <= 0) return; begin(); }
            const quiet = hidden(), t = ctx.currentTime, level = quiet ? 0 : inside ? near * 0.07 : near; stats.level = level; stats.playing = level > 0; out.gain.setTargetAtTime(level * 0.55, t, 0.4); wide.gain.setTargetAtTime(quiet ? 0 : inside ? 0.12 : 0.8, t, 0.2); if (level <= 0) { next = turn = t + 0.2; return; }
            for (const [name, k, cut] of [['ride', 1.15, 9000], ['water', 0.42, 9000], ['crowd', 0.34, 5000], ['organ', 1, 9000], ['manor', 0.5, 4000]]) { const s = at[name] || [0, cut, 0]; E[name].set(name, s[0] * k, s[1], s[2]); } const v = clamp(speed / 22, 0, 1.4); E.roll[1].frequency.setTargetAtTime(130 + 210 * v, t, 0.12); E.rattle[1].frequency.setTargetAtTime(420 + 620 * v, t, 0.12); E.rattle[0].gain.setTargetAtTime(0.12 + 0.4 * v, t, 0.12); E.air[0].gain.setTargetAtTime(0.5 * v * v, t, 0.12);
            // Near the organ the tune of the land falls silent.
            const organ = at.organ ? at.organ[0] : 0; stats.organ = organ; if (organ > 0.02) waltz(t); else turn = t + 0.1; tunes.gain.setTargetAtTime(1 - clamp(organ * 2.4, 0, 1), t, 0.5);
            const on = march > (land === 6 ? 0.12 : 0.3); if (on) where = 6; const soft = on ? 0.45 + 0.75 * march : 1 - 0.25 * night;
            if (where !== land) { land = stats.land = where; tune = TUNES[where] || TUNES[0]; step = 0; next = Math.max(next, t + 0.35); } if (next < t - 1) next = t + 0.05;
            const [root, beat, wave, chords, figure, long, loud] = tune; for (let k = 0; k < 4 && next < t + 0.25; k++) { const n = figure.length, b = Math.floor(step / n) % chords.length, i = step % n, d = chords[b], f = figure[i]; if (f >= 0) play(next, note(root, d + f), long, wave, 0.030 * loud * soft); if (i === 0 || i === n >> 1) play(next, note(root / 2, d), beat * 3, 'triangle', 0.034 * soft); const s = SECOND[land][i % SECOND[land].length], q = DRUMS[land][i % DRUMS[land].length]; if (b % 2 && s >= 0) play(next, note(root, d + s), long * 1.6, 'sine', 0.020 * soft); if (q !== '.') drum(next, q, (land === 6 ? 0.05 : 0.018) * soft); step++; next += beat; }
            // The manor sighs now and then.
            const m = at.manor ? at.manor[0] : 0; if (m > 0.05 && t > ghosts) { ghosts = t + 6 + (t * 13) % 7; tone(ctx, E.manor.in, t, { f: 392, f1: 262, long: 2.6, slide: 2.3, level: 0.05, attack: 0.7 }); tone(ctx, E.manor.in, t + 0.1, { f: 415, f1: 277, long: 2.4, slide: 2.2, level: 0.035, attack: 0.8 }); }
        },
        // Somebody at a stall calls out: a hand bell, a rubber horn, a little fanfare. k: how near.
        call(kind, k, cut = 9000, pan = 0) { if (!ctx || !awake() || stats.level <= 0 || ctx.currentTime < calls) return false; const t = ctx.currentTime, to = E.stall.in; calls = t + 2; E.stall.set('stall', k, cut, pan, 0.01); stats.calls++;
            if (kind === 0) for (const q of [0, 0.17, 0.34, 0.62]) for (const f of [1568, 2350, 3730]) tone(ctx, to, t + 0.05 + q, { f, long: 0.5, level: 0.05 * 1568 / f }); else if (kind === 1) for (const [q, f] of [[0, 311], [0.24, 233]]) { tone(ctx, to, t + 0.05 + q, { f, f1: f * 0.94, long: 0.2, wave: 'sawtooth', level: 0.07, attack: 0.02 }); tone(ctx, to, t + 0.05 + q, { f: f * 1.5, long: 0.16, wave: 'square', level: 0.025, attack: 0.02 }); } else for (const [q, f, l] of [[0, 523, 0.12], [0.13, 659, 0.12], [0.26, 784, 0.12], [0.39, 1046, 0.45]]) { tone(ctx, to, t + 0.05 + q, { f, long: l, wave: 'triangle', level: 0.12, attack: 0.01 }); tone(ctx, to, t + 0.05 + q, { f: f * 1.005, long: l, wave: 'square', level: 0.025, attack: 0.01 }); } return true; },
        // Before an announcement.
        chime() { if (!ctx || !awake() || stats.level <= 0) return false; const t = ctx.currentTime + 0.05; for (const [f, q] of CHIME) for (const [k, l] of [[1, 0.10], [2.76, 0.022], [5.4, 0.008]]) tone(ctx, out, t + q, { f: f * k, long: 1.6 / Math.sqrt(k), level: l, attack: 0.004 }); stats.chimes++; return true; },
        // Those who ride go down: k 0 to 1, how near; n: how many of them. A handful of voices, each its own way up and down.
        scream(k, n) { if (!ctx || !awake() || stats.level <= 0 || k <= 0.02 || ctx.currentTime < screams) return; const t = ctx.currentTime; screams = t + 0.28 + 0.5 * Math.random(); stats.screams++; for (let i = 0; i < Math.min(3, 1 + n / 5); i++) { const o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain(), at = t + 0.2 * Math.random(), f = 620 + 520 * Math.random(), long = 0.5 + 0.7 * Math.random(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.8, at); o.frequency.linearRampToValueAtTime(f * 1.25, at + long * 0.3); o.frequency.linearRampToValueAtTime(f * 0.7, at + long); b.type = 'bandpass'; b.frequency.value = f * 1.9; b.Q.value = 1.6; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.05 * k, at + 0.07); g.gain.exponentialRampToValueAtTime(0.0008, at + long); o.connect(b); b.connect(g); g.connect(out); o.start(at); o.stop(at + long + 0.02); } },
        // A shell leaves its mortar, and goes off: so many metres away, on that side.
        whistle(far, o = {}) { if (!awake() || hidden()) return; if (!ctx) begin(); stats.launches++; booms.launch(ctx.currentTime, { far, long: UP, ...o }); },
        bang(far, o = {}) { if (!awake() || hidden()) return; if (!ctx) begin(); stats.bangs++; booms.burst(ctx.currentTime, { far, ...o }); },
        dispose() { if (!ctx) return; try { out.disconnect(); wide.disconnect(); booms.dispose(); for (const o of lives) o.stop(); } catch (_) { /* closed */ } ctx = null; land = -1; screams = calls = ghosts = 0; E = null; lives = []; }
    };
}
