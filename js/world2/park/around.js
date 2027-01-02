// T-060 stage D: what is to be heard where the player stands: every source of sound.js with its place, so that the organ swells as one comes near and the coaster
// goes by from one side to the other; the sellers who call, and the announcements of the park (a chime and a text; spoken lines may come later).
import { PLAZA, FALLS, landAt, offWater, clamp } from './plan.js';
import { land, groundAt, say } from './land.js';
import { dice } from './synth.js';
const hyp = Math.hypot, FIRST = 20, EVERY = 150;
// [from hour, to hour, text]; without hours: at any time.
export const NEWS = [
    [null, null, ['Welcome to Starlight Park! One day pass opens every ride. Ticket booths are at the gate.', '歡迎來到星光樂園！一日券可以搭乘所有設施，售票處在大門口。']],
    [null, null, ['Collect a stamp on every ride. Press T or the card button to see your stamp card.', '每搭一項設施就能集一個章。按 T 或樂園卡按鈕查看集章卡。']],
    [6, 19, ['Tonight at nightfall: lights, parade and fireworks over Starlight Castle.', '今晚入夜後：燈光、遊行與煙火，就在星光城堡。']],
    [19, 30, ['The parade is on its way round Starlight Castle. Please keep the route clear.', '遊行隊伍正繞行星光城堡，請勿站在路線上。']],
    [null, null, ['Duck gallery and ring toss: plush foxes, owls and dragons are looking for a home.', '鴨子射擊和套圈圈：狐狸、貓頭鷹和小龍玩偶等您帶回家。']],
    [null, null, ['The Haunted Manor is open. Those who like it gentle may ask for the gentle tour inside.', '鬼屋開放中。怕嚇的朋友可以在裡面選擇溫和模式。']],
    [null, null, ['Six photo spots wait for you. Collect all pictures for a giant plush owl.', '園內有六個拍照點，全部拍完可獲得特大貓頭鷹玩偶。']],
    [10, 20, ['Hungry? Food courts are marked with parasols in every land.', '肚子餓了嗎？每個園區的遮陽傘下都有美食廣場。']]
];
export function noiseMaker({ sound, play, crowd, kit, view, carts, hour, phase }) {
    const r = dice(77), stats = { news: 0, calls: 0, last: '' }; let heard = 0, bone = -1, rush = 0, hx = 0, hy = 0, hz = 0, here = 0, news = FIRST, turn = 0, call = 6;
    // How far something is, and on which side: [metres, { pan }].
    const place = ([x, y, z], own = view()) => { const e = own.matrixWorld.elements, dx = x - own.position.x, dy = y - own.position.y, dz = z - own.position.z, far = hyp(dx, dy, dz); return [far, clamp((dx * e[0] + dy * e[1] + dz * e[2]) / (far + 6), -1, 1)]; };
    const dull = (far, near = 45) => 700 + 9500 * Math.exp(-far / near), from = (p, reach, k = 1) => { const [far, pan] = place(p); return [k * clamp(1 - far / reach, 0, 1) ** 2, dull(far), pan]; };
    function step(dt, d) {
        if ((heard += dt) < 0.1) return; const t = heard, K = kit(), eye = view().position; heard = 0; const inside = !!play?.now?.inside, up = eye.y - groundAt(eye.x, eye.z), near = clamp(1 - (d - 5) / 60, 0, 1) * (inside ? 1 : clamp(1 - (up - 25) / 120, 0, 1)), M = K.motion.M;
        let best = 1e9, b0 = -1; for (const c of K.cars) { if (!carts[c.r.id] || c.r.id === 'cups' || c.r.id === 'carousel') continue; for (let b = c.r.from; b < c.r.from + c.r.count; b += 3) { const k = b * 12, e = hyp(M[k + 3] - eye.x, M[k + 7] - eye.y, M[k + 11] - eye.z); if (e < best) { best = e; b0 = b; } } }
        let speed = 0, ride = [0, 9000, 0]; if (b0 >= 0) { const k = b0 * 12, x = M[k + 3], y = M[k + 7], z = M[k + 11]; rush = speed = bone === b0 ? Math.min(40, hyp(x - hx, y - hy, z - hz) / t) : rush * 0.97; bone = b0; hx = x; hy = y; hz = z; ride = from([x, y, z], 75); ride[0] *= clamp(speed / 14, 0, 1); }
        const w = offWater(eye.x, eye.z); let water = [clamp(1 - w / 40, 0, 1) ** 2 * 0.7, dull(w), 0]; FALLS.forEach(([x, z, k], i) => { const q = from([x, land.level[i < 2 ? 'riverWater' : 'creekWater'] + 2, z], 70, Math.min(1, k * 0.35)); if (q[0] > water[0]) water = q; });
        // People: as many as are near, from where most of them are.
        let n = 0, px = 0, py = 0, pz = 0; if (K.folk?.on) for (const p of K.folk.visitors.near().people) { const k = 1 / (1 + (p.dist / 9) ** 2); n += k; px += p.x * k; py += p.y * k; pz += p.z * k; } const people = n > 0.05 ? [clamp(n / 7, 0, 1), 4200, place([px / n, py / n + 1.5, pz / n])[1] * 0.6] : [0, 4000, 0];
        let far = 1e9; for (const f of K.motion.parade.floats) if (f.show === 1) far = Math.min(far, hyp(f.x - eye.x, f.y - eye.y, f.z - eye.z)); const C = PLAZA.carousel, night = K.mats.shared.uNight.value;
        sound.tick({ near, land: landAt(eye.x, eye.z), speed, night, march: clamp(1 - (far - 6) / 60, 0, 1), inside, at: { ride, water, crowd: people, organ: from([C.x, land.level.carousel + 4, C.z], 95), manor: from([-84, 17, 2152], 62, 0.5 + 0.5 * night) } });
        if (near <= 0 || inside) { if (near <= 0) { here = 0; news = FIRST; } return; } here += t;
        // Somebody at a stall calls: a bell, a horn, a fanfare; and the seller himself, where there are voices (../people/voice.js).
        if ((call -= t) <= 0) { call = 7 + 9 * r(); let s = null, d0 = 30; for (const q of K.where.stalls || []) { const e = hyp(q[2] - eye.x, q[4] - eye.z); if (e < d0) { d0 = e; s = q; } } if (s) { const [f, pan] = place([s[2], s[3] + 1.6, s[4]]); if (sound.call(Math.floor(r() * 3), clamp(1 - f / 32, 0, 1), dull(f, 20), pan)) stats.calls++; const who = K.folk?.on ? K.folk.visitors.near().people.find(p => p.staff && hyp(p.x - s[2], p.z - s[4]) < 4) : null; if (who) crowd?.voice?.say('chatter', who); } }
        if ((news -= t) <= 0) { if (phase() !== 'foot' || play?.panel?.cardOpen) { news = 6; return; } news = EVERY; const h = hour(), L = NEWS.filter(([a, b]) => a === null || h >= a && h < b || h + 24 < b); const [, , text] = L[turn++ % L.length]; stats.news++; stats.last = say(text); sound.chime(); play?.panel?.note(stats.last, { news: true, seconds: 7 }); }
    }
    return { step, where: p => { const [far, pan] = place(p); return [far, { ...p[3], pan }]; }, stats, get here() { return here; } };
}
