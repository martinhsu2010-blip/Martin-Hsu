// T-059: the wind of the desert, synthesised: a loop of noise through two filters; a gust opens them. No files.
import { mulberry } from '../forest/random.js';
export function installWind(audio = null) {
    const stats = { level: 0, playing: false }; let ctx = null, source = null, low = null, band = null, gain = null, hiss = null, dead = false, ready = false, wanted = 0;
    const wake = () => { ready = true; if (ctx && ctx.state === 'suspended' && wanted > 0) ctx.resume?.(); }, events = ['pointerdown', 'keydown', 'touchend']; if (typeof addEventListener !== 'undefined') for (const e of events) addEventListener(e, wake, { passive: true });
    function begin() {
        const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) { dead = true; return; }
        try {
            ctx = new A(); const n = ctx.sampleRate * 3 | 0, buffer = ctx.createBuffer(1, n, ctx.sampleRate), d = buffer.getChannelData(0), r = mulberry(5959); let b = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; b = 0.965 * b + 0.10 * w; d[i] = 0.9 * b + 0.10 * w; } for (let i = 0; i < 3000; i++) { const t = i / 3000; d[i] = d[i] * t + d[n - 3000 + i] * (1 - t); }
            source = ctx.createBufferSource(); source.buffer = buffer; source.loop = true; source.loopEnd = (n - 3000) / ctx.sampleRate; low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 500; band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 420; band.Q.value = 2.4; hiss = ctx.createBiquadFilter(); hiss.type = 'highpass'; hiss.frequency.value = 2600; const h = ctx.createGain(); h.gain.value = 0.22; gain = ctx.createGain(); gain.gain.value = 0;
            source.connect(low); low.connect(gain); source.connect(band); band.connect(gain); source.connect(hiss); hiss.connect(h); h.connect(gain); gain.connect(ctx.destination); source.start();
        } catch (e) { console.warn('desert: no sound', e); dead = true; }
    }
    // level: 0 to 1, how open the place is; gust: 0 to 1.
    return { stats, set(level, gust = 0.5) {
        if (typeof document !== 'undefined' && document.hidden || audio && audio.enabled === false || audio && audio.muted) level = 0; if (Math.abs(level - wanted) < 0.01 && level === 0) return; wanted = level; stats.level = level; if (dead || !ready) return; if (!ctx) { if (level <= 0) return; begin(); if (!ctx || dead) return; }
        const t = ctx.currentTime; gain.gain.setTargetAtTime(level * (0.10 + 0.22 * gust), t, 0.5); low.frequency.setTargetAtTime(260 + 620 * gust * level, t, 0.6); band.frequency.setTargetAtTime(300 + 520 * gust, t, 0.7); stats.playing = level > 0; if (level > 0 && ctx.state === 'suspended') ctx.resume?.(); else if (level <= 0 && ctx.state === 'running') setTimeout(() => { if (wanted <= 0) ctx?.suspend?.(); }, 2500);
    }, dispose() { if (typeof removeEventListener !== 'undefined') for (const e of events) removeEventListener(e, wake); try { source?.stop(); ctx?.close?.(); } catch (_) { /* closed already */ } ctx = null; dead = true; } };
}
