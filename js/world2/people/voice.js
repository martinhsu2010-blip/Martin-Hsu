// T-055: what one hears of people. Recordings only (the maintainer adds them); without audio/people/manifest.json, or with a file of it
// missing, all of this is silent. The game's own Web Audio context is used and never made or resumed here: it exists from the first
// touch on, and the sound setting suspends it.
//   manifest  { "bed": [files], "chatter": { "m": [], "f": [] }, "bump": { "m": [], "f": [] }, "scream": { "m": [], "f": [] }, "thud": [] }, names against its folder
//   bed       the murmur of a crowd, a loop: the more people within 25 m the louder
//   chatter   now and then, by somebody the player passes; bump: pushed or shoved; scream: struck, or running from it
//   thud      a body meets the ground
export const VOICES = 4, AGAIN = 20, BED = 0.16, NEAR = 25;
const THUDS = 3, KINDS = ['chatter', 'bump', 'scream'], hyp = Math.hypot;
const root = new URL('../../../audio/people/', import.meta.url).href;

export function createVoice({ audio, random, busy = () => false }) {
    let state = 'none', master = null, bed = null, bedGain = null, quiet = true, asked = 0, chat = 4;
    const clips = { bed: [], thud: [], chatter: { m: [], f: [] }, bump: { m: [], f: [] }, scream: { m: [], f: [] } }, voices = [], thuds = [], ear = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
    const stats = { state, playing: 0, played: 0, bed: 0, clips: 0, last: null };
    const running = () => audio?.ctx?.state === 'running';

    async function load(ctx) {
        state = 'loading'; let list; try { const r = await fetch(root + 'manifest.json'); if (!r.ok) throw 0; list = await r.json(); } catch (_) { state = 'silent'; return; }
        const one = async (to, name) => { try { const r = await fetch(root + name); if (!r.ok) return; const buffer = await ctx.decodeAudioData(await r.arrayBuffer()); to.push({ name, buffer, at: -1e9 }); stats.clips++; } catch (_) { /* a clip that is not there is not heard */ } };
        const names = l => Array.isArray(l) ? l.filter(n => typeof n === 'string') : [];
        for (const n of names(list?.bed)) await one(clips.bed, n); for (const n of names(list?.thud)) await one(clips.thud, n); for (const k of KINDS) for (const s of ['m', 'f']) for (const n of names(list?.[k]?.[s])) await one(clips[k][s], n);
        state = stats.clips ? 'ready' : 'silent';
    }
    // The lines that stay: a master, the bed, and for each voice how loud and from which side.
    function wire(ctx) {
        master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination); bedGain = ctx.createGain(); bedGain.gain.value = 0; bedGain.connect(master);
        const line = () => { const gain = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pan) { gain.connect(pan); pan.connect(master); } else gain.connect(master); return { gain, pan, source: null, clip: null, who: null, x: 0, y: 0, z: 0, loud: 1, kind: '' }; };
        for (let i = 0; i < VOICES; i++) voices.push(line()); for (let i = 0; i < THUDS; i++) thuds.push(line());
    }
    function place(v, now) { const p = v.who; if (p) { v.x = p.x; v.y = p.y + 1.5; v.z = p.z; } const x = v.x - ear.x, y = v.y - ear.y, z = v.z - ear.z, d = hyp(x, y, z), g = v.loud / (1 + (d / 5) ** 2) * Math.max(0, 1 - d / 60), s = Math.max(-0.9, Math.min(0.9, (x * ear.rx + z * ear.rz) / (d + 1.5))); if (now) { v.gain.gain.value = g; if (v.pan) v.pan.pan.value = s; } else { const t = audio.ctx.currentTime; v.gain.gain.setTargetAtTime(g, t, 0.05); v.pan?.pan.setTargetAtTime(s, t, 0.05); } }
    function stop(v) { const s = v.source; if (!s) return; v.source = v.who = v.clip = null; s.onended = null; try { s.stop(); } catch (_) { /* never started */ } s.disconnect(); }
    function start(v, clip, kind, who, x, y, z, loud) {
        const s = audio.ctx.createBufferSource(); s.buffer = clip.buffer; s.connect(v.gain); s.playbackRate.value = 0.95 + 0.1 * random(); s.onended = () => { if (v.source === s) { s.disconnect(); v.source = v.who = v.clip = null; } };
        v.source = s; v.clip = clip; v.kind = kind; v.who = who; v.x = x; v.y = y; v.z = z; v.loud = loud; place(v, true); s.start(); clip.at = audio.ctx.currentTime; stats.played++; stats.last = kind + ':' + clip.name;
    }
    // The clip that has rested longest, if that is twenty seconds.
    function rested(list, wait) { let best = null, n = 0; const t = audio.ctx.currentTime; for (const c of list) if (t - c.at >= wait) { if (!best || c.at < best.at) { best = c; n = 1; } else if (c.at === best.at && random() < 1 / ++n) best = c; } return best; }
    function say(kind, p, loud = 1) {
        if (quiet || !running() || !master) return false; const clip = rested(clips[kind][p.sex] || [], AGAIN); if (!clip) return false; let line = null;
        for (const v of voices) if (v.source && v.who === p) { if (kind !== 'scream' || v.kind === 'scream') return false; stop(v); line = v; break; }
        if (!line) for (const v of voices) if (!v.source) { line = v; break; }
        if (!line && kind !== 'chatter') for (const v of voices) if (v.kind === 'chatter') { stop(v); line = v; break; }      // who shouts comes before who chats
        if (!line) return false; start(line, clip, kind, p, p.x, p.y + 1.5, p.z, loud); return true;
    }
    function thud(p, loud) { if (quiet || !running() || !master) return; const clip = rested(clips.thud, 0.05), v = thuds.find(t => !t.source); if (clip && v) start(v, clip, 'thud', null, p.x, p.y, p.z, loud); }
    function hush() { quiet = true; if (!master) return; for (const v of voices) stop(v); for (const v of thuds) stop(v); if (bed) { try { bed.stop(); } catch (_) { /* never started */ } bed.disconnect(); bed = null; } bedGain.gain.value = 0; master.gain.value = 0; stats.bed = stats.playing = 0; }
    const hidden = () => { if (document.hidden) hush(); };
    document.addEventListener('visibilitychange', hidden); window.addEventListener('pagehide', hush);

    // Where the ear is: the camera.
    function listen(camera) { const e = camera.matrixWorld.elements, l = hyp(e[0], e[2]) || 1; ear.x = e[12]; ear.y = e[13]; ear.z = e[14]; ear.rx = e[0] / l; ear.rz = e[2] / l; }
    // people: the crowd; x, z: the player; speed: of the player, m/s.
    function update(people, x, z, speed, dt) {
        stats.state = state; const silent = document.hidden || busy() || !running(); if (silent) { if (!quiet) hush(); return; }
        if (state === 'none') { load(audio.ctx); return; } if (state !== 'ready') return; if (!master) wire(audio.ctx); if (quiet) { quiet = false; master.gain.setTargetAtTime(1, audio.ctx.currentTime, 0.15); }
        let n = 0; for (const v of voices) if (v.source) { place(v, false); n++; } stats.playing = n; for (const v of thuds) if (v.source) place(v, false);
        if ((asked -= dt) <= 0) {      // five times a second
            asked = 0.2; let near = 0; for (const p of people) { const d = hyp(p.x - x, p.z - z); if (d < NEAR && p.fade > 0.5) near += 1 - 0.7 * d / NEAR; }
            stats.bed = clips.bed.length ? BED * Math.min(1, near / 22) : 0;
            if (stats.bed > 0 && !bed) { const c = clips.bed[Math.floor(random() * clips.bed.length)]; bed = audio.ctx.createBufferSource(); bed.buffer = c.buffer; bed.loop = true; bed.connect(bedGain); bed.start(0, random() * c.buffer.duration); }
            bedGain.gain.setTargetAtTime(stats.bed, audio.ctx.currentTime, 0.6);
        }
        if ((chat -= dt) <= 0) {      // somebody within 5 m, sooner one who talks anyway; not from a fast car
            chat = 0.6; if (speed < 6 && n < VOICES) { let who = null, best = 5; for (const p of people) { if (p.held || p.fade < 1) continue; const d = hyp(p.x - x, p.z - z) - (p.act === 'talk' || p.act === 'call' ? 1.5 : 0); if (d < best) { best = d; who = p; } } if (who && say('chatter', who, 0.7)) chat = 4 + 7 * random(); }
        }
    }
    function dispose() { hush(); }
    return { update, listen, say, thud, hush, dispose, stats, clips, voices, thuds, get quiet() { return quiet; }, get master() { return master; }, get bed() { return bed; } };
}
