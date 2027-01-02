// T-060 stage D: what fireworks sound like. Each shell has two voices: the way up (the thud of the mortar, then a whistle that climbs, a screech that warbles or only
// a hiss) and the burst (a deep blow one feels, the crack, and what its stars do afterwards). The four kinds of shells of show.js differ: 0 the great
// round one, a single deep boom and a falling hiss; 1 glitter, a long crackle; 2 the double, two blows; 3 the ring, a short hard crack with a ring to it.
//
// Sound needs time: 340 metres a second. The farther off, the later, the softer and the duller; the castle and the hills give everything back twice. Runs live and offline.
import { hiss, crackle, tone, rush, panner, dice } from './synth.js';
export const SPEED = 340, UP = 1.9;      // metres a second; how long a shell climbs (RISE of show.js)
const REF = 120, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// How loud and how dull something is at so many metres.
export const loud = far => REF / (REF + Math.max(0, far)), dull = far => 380 + 15500 * Math.exp(-Math.max(0, far) / 240);

export function createBooms(ctx, out) {
    const stats = { launches: 0, bursts: 0, voices: [0, 0, 0], kinds: [0, 0, 0, 0], lastDelay: 0, lastLevel: 0 }, bus = ctx.createGain(), hold = ctx.createDynamicsCompressor(), echo = ctx.createGain(); hold.threshold.value = -13; hold.ratio.value = 5; hold.knee.value = 10; hold.attack.value = 0.004; hold.release.value = 0.28; bus.connect(hold); hold.connect(out);
    // From the front of the castle, and from the hills behind the park.
    for (const [late, cut, level, back, side] of [[0.36, 950, 0.34, 0.22, -0.55], [0.81, 480, 0.30, 0.34, 0.6]]) { const d = ctx.createDelay(2), f = ctx.createBiquadFilter(), g = ctx.createGain(), r = ctx.createGain(), p = panner(ctx); d.delayTime.value = late; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = level; r.gain.value = back; echo.connect(d); d.connect(f); f.connect(g); f.connect(r); r.connect(d); if (p) { p.pan.value = side; g.connect(p); p.connect(hold); } else g.connect(hold); }
    // One shell: its own loudness, dullness and side.
    function line(far, pan, level, wet) { const f = ctx.createBiquadFilter(), g = ctx.createGain(), p = panner(ctx), w = ctx.createGain(); f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.value = Math.min(dull(far), ctx.sampleRate * 0.45); g.gain.value = loud(far) * level; w.gain.value = wet; f.connect(g); if (p) { p.pan.value = clamp(pan, -0.9, 0.9); g.connect(p); p.connect(bus); } else g.connect(bus); g.connect(w); w.connect(echo); return f; }
    return {
        stats, bus,
        // t: when it leaves the mortar (time of the context); long: seconds of its climb. style: 0 whistle, 1 screech, 2 hiss.
        launch(t, { far = 200, pan = 0, seed = 1, long = UP, level = 1 } = {}) {
            const r = dice(seed * 7919 + 13), pick = r(), style = pick < 0.55 ? 0 : pick < 0.74 ? 1 : 2, at = t + far / SPEED, L = line(far, pan, level, 0.22), end = at + long; stats.launches++; stats.voices[style]++;
            tone(ctx, L, at, { f: 105, f1: 42, long: 0.22, level: 0.85, slide: 0.12 }); rush(ctx, L, at, { type: 'lowpass', f: 700, f1: 160, long: 0.16, level: 0.7, at: r() * 2 });
            // The air behind it.
            { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), top = style === 2 ? 0.34 : 0.15; s.buffer = hiss(ctx); s.loop = true; b.type = 'bandpass'; b.Q.value = 1.1; b.frequency.setValueAtTime(900, at); b.frequency.exponentialRampToValueAtTime(3600, at + long * 0.55); b.frequency.exponentialRampToValueAtTime(1700, end); g.gain.setValueAtTime(0.0006, at); g.gain.linearRampToValueAtTime(top, at + 0.18); g.gain.linearRampToValueAtTime(top * 0.5, at + long * 0.7); g.gain.linearRampToValueAtTime(0.0006, end); s.connect(b); b.connect(g); g.connect(L); s.start(at, r()); s.stop(end + 0.02); }
            if (style === 2) return style;
            // The whistle: up, over the top, a little down again before it goes off; a screech warbles as it goes.
            const f = (style ? 1150 : 820) + 520 * r(), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain(), peak = f * (style ? 1.9 : 2.35), top = style ? 0.10 : 0.13; o.type = 'sine'; o2.type = 'triangle';
            for (const [q, k] of [[o, 1], [o2, 2.01]]) { q.frequency.setValueAtTime(f * k, at + 0.06); q.frequency.exponentialRampToValueAtTime(peak * k, at + long * 0.62); q.frequency.exponentialRampToValueAtTime(peak * 0.62 * k, end); } v.type = 'sine'; v.frequency.value = style ? 27 : 7 + 4 * r(); vg.gain.value = f * (style ? 0.16 : 0.022); v.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
            g.gain.setValueAtTime(0.0006, at); g.gain.linearRampToValueAtTime(top * 0.35, at + 0.12); g.gain.linearRampToValueAtTime(top, at + long * 0.5); g.gain.linearRampToValueAtTime(top * 0.25, end - 0.08); g.gain.linearRampToValueAtTime(0.0006, end); g2.gain.value = 0.28; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(L); for (const q of [o, o2, v]) { q.start(at); q.stop(end + 0.02); } return style;
        },
        // size 0 to 1.
        burst(t, { far = 200, pan = 0, seed = 1, kind = 0, size = 0.5, level = 1 } = {}) {
            const r = dice(seed * 104729 + 5), at = t + far / SPEED, L = line(far, pan, level, 0.8), near = clamp(1 - far / 420, 0, 1), deep = 1 - 0.28 * size; stats.bursts++; stats.kinds[kind]++; stats.lastDelay = far / SPEED; stats.lastLevel = loud(far) * level;
            // The blow: a tone that falls under what one can hear, a higher one with it that small loudspeakers can give, and the rush of air.
            const blow = (q, k, low) => { tone(ctx, L, q, { f: 92 * low * deep, f1: 29 * low, long: 1.15 * (0.7 + 0.5 * size), level: 1.15 * k, attack: 0.005, slide: 0.55 }); tone(ctx, L, q, { f: 190 * low, f1: 58 * low, long: 0.4, level: 0.5 * k, wave: 'triangle', attack: 0.003, slide: 0.26 }); rush(ctx, L, q, { type: 'lowpass', f: 560 * low, f1: 70, long: 1.25, level: 1.5 * k, at: r() * 1.6, attack: 0.006 }); rush(ctx, L, q, { type: 'highpass', f: 1500, long: 0.06, level: 0.55 * k * (0.35 + near), buffer: hiss(ctx), at: r(), attack: 0.001 }); };
            const stars = (form, q, k, rate) => { const s = ctx.createBufferSource(), g = ctx.createGain(), h = ctx.createBiquadFilter(); s.buffer = crackle(ctx, form); s.playbackRate.value = rate; h.type = 'highpass'; h.frequency.value = 700; g.gain.value = k; s.connect(h); h.connect(g); g.connect(L); s.start(q); };
            if (kind === 0) { blow(at, 1.12, 0.86); rush(ctx, L, at + 0.12, { type: 'bandpass', f: 4200, f1: 1100, q: 0.5, long: 1.9, level: 0.13, attack: 0.25, buffer: hiss(ctx), at: r() }); stars(0, at + 0.55, 0.22, 0.9 + 0.2 * r()); }
            else if (kind === 1) { blow(at, 0.78, 1.08); stars(1, at + 0.35, 1.0, 0.88 + 0.3 * r()); stars(0, at + 1.0, 0.5, 1.15 + 0.2 * r()); }
            else if (kind === 2) { blow(at, 0.85, 1.0); blow(at + 0.17 + 0.05 * r(), 0.7, 1.3); stars(0, at + 0.3, 0.55, 1 + 0.25 * r()); }
            else { blow(at, 0.68, 1.35); rush(ctx, L, at, { type: 'bandpass', f: 2600, f1: 900, q: 1.4, long: 0.2, level: 0.8, buffer: hiss(ctx), at: r(), attack: 0.001 }); for (const k of [1, 1.51, 2.24]) tone(ctx, L, at + 0.01, { f: 640 * k, f1: 560 * k, long: 0.9 / k, level: 0.05, attack: 0.002 }); stars(0, at + 0.12, 0.38, 1.35); }
            return at;
        },
        dispose() { try { hold.disconnect(); } catch (_) { /* closed */ } }
    };
}
// The sound of a stretch of the show as it is heard from somewhere: for a file. shells: of show.js, [{ at, x, y, z, kind, speed }]; ear: [x, y, z] against the same place.
export function score(booms, shells, ear, t0 = 0) { const place = q => { const x = q[0] - ear[0], y = q[1] - ear[1], z = q[2] - ear[2], far = Math.hypot(x, y, z); return { far, pan: x / (far + 30) }; }; shells.forEach((s, i) => { booms.launch(t0 + s.at, { ...place([s.x * 0.55, 0, 0]), seed: i + 1, level: 0.8 }); booms.burst(t0 + s.at + UP, { ...place([s.x, s.y, s.z]), seed: i + 1, kind: s.kind, size: clamp((s.speed - 48) / 36, 0, 1) }); }); }
