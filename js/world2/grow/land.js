// T-050 stage 1: downtown grows west (?grow=1). What World 2 needs of the new quarter before downtown itself is
// loaded: the land graded for it, its names and its place on the map. Pure numbers, no three.js. The streets, blocks,
// stadium, market and park are part of downtown's own plan (cbd/city.js with ./index.js), so that they share its
// grid, ground, traffic lights, street furniture, streaming and materials.
//
// World metres, +x east, +z south. The street grid goes on by two columns (x -1080, -960); west of it lies the park
// strip up to x -1165, at the foot of the hills that ../resort/land.js raises; at x -1170 its region begins and
// nothing changes any more.
export const FILES = ['land', 'index', 'plan', 'works', 'stadium', 'places', 'paint'].map(f => 'grow/' + f + '.js');
export const REGION = { x0: -1170, x1: -720, z0: -640, z1: 200 };

// ---- the land. Only lowered, never raised: the plain of downtown goes on up to the park drive; behind it the hill is cut to
// a wooded slope; in the south the streets climb by 1.25 % and the mountain begins behind the last one.
const PARK = -1092, FOOT = 30, RISE = 0.64, SOUTH = 211;
export function level(x, z) {
    const y = 2.2 + Math.max(0, Math.min(z, SOUTH) + 20) * 0.0125, d = Math.max(0, PARK - x);
    return y + Math.min(d, FOOT) * 0.02 + Math.max(0, d - FOOT) * RISE + Math.max(0, z - SOUTH) * RISE;
}
export function dig(terrain) {
    const { heights: H, quantum, offset, GRID: G } = terrain, S = G.step, cut = new Set();
    for (let z = -640; z <= 340; z += S) for (let x = -1168; x <= -700; x += S) {
        const k = (z - G.z0) / S * G.nx + (x - G.x0) / S, y = Math.floor((level(x, z) - offset) / quantum);
        if (y < H[k]) { H[k] = Math.max(-32768, y); cut.add(k); }
    }
    // The land is drawn from every second node (../clipmap.js: squares of 8 m, two triangles each). The nodes between them
    // follow what is drawn, or feet would sink into the grass where the slopes begin.
    const node = (x, z) => (z - G.z0) / S * G.nx + (x - G.x0) / S;
    for (let z = -640; z <= 336; z += S) for (let x = -1168; x <= -704; x += S) {
        const u = x % 8 !== 0, v = z % 8 !== 0; if (!u && !v) continue;
        const a = u && v ? node(x + S, z - S) : node(x - (u ? S : 0), z - (v ? S : 0)), b = u && v ? node(x - S, z + S) : node(x + (u ? S : 0), z + (v ? S : 0));
        if (cut.has(node(x, z)) || cut.has(a) || cut.has(b)) H[node(x, z)] = Math.round((H[a] + H[b]) / 2);
    }
}

// ---- names on the HUD, English and Chinese (the text table of index.html knows none of them).
const V = { '-1080': ['Westpark Avenue', '西園大道'], '-960': ['Foundry Avenue', '鑄造大道'], '-840': ['Union Avenue', '聯合大道'] };
const H = { '-640': ['Tannery Street', '製革街'], '-520': ['Cooper Street', '桶匠街'], '-400': ['Stadium Street North', '球場北街'], '-160': ['Stadium Street South', '球場南街'], '-40': ['Market Street', '市集街'], '80': ['Kiln Street', '窯爐街'], '200': ['Hillfoot Street', '山腳街'] };
export const NAMES = { quarter: ['Foundry Quarter', '鑄造坊'], stadium: ['Union Park Stadium', '聯合球場'], market: ['Market Square', '市集廣場'], park: ['West Park', '西園'], drive: ['West Park Drive', '西園車道'] };
const say = n => n[globalThis.document?.documentElement.lang === 'en' ? 0 : 1];
export const nameOf = id => say(NAMES[id]);
// The name of the place at (x, z), null outside the new quarter. Streets are named between their junctions.
let last = null;
export function districtAt(x, z) { return last = place(x, z); }
function place(x, z) {
    if (x < -1168 || x > -720 || z < -650 || z > 210) return null;
    if (x < -1091) return nameOf('park');
    if (x < -840 && z > -393 && z < -167 && x > -1070 && x < -850) return nameOf('stadium');
    // Through a junction the street one came along keeps its name.
    const v = Object.keys(V).find(k => Math.abs(x - k) < 10), h = Object.keys(H).find(k => Math.abs(z - k) < 8), a = v && say(V[v]), b = h && say(H[h]);
    if (a || b) return a && b ? last === b ? b : a : a || b;
    if (x > -950 && x < -850 && z > -33 && z < 73) return nameOf('market');
    return x > -840 && z > -160 && z < 80 ? null : nameOf('quarter');
}

// ---- fast travel. The text table of index.html has no name for it: the label is kept in step with the language here.
const ICON = '\u{1F3DF}\uFE0F';
export function travel(list) {
    list.push({ id: 'STADIUM', get label() { return nameOf('stadium'); }, x: -864, z: -280, h: -Math.PI / 2, icon: ICON });
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
    const name = () => { const text = nameOf('stadium'), title = document.getElementById('wm-sel-name'); for (const el of [document.querySelector('[data-map-location="STADIUM"]'), document.getElementById('wm-sel-icon')?.textContent === ICON ? title : null]) if (el && el.textContent !== text) el.textContent = text; }, watch = new MutationObserver(name);
    for (const id of ['wm-chips', 'wm-panel']) { const el = document.getElementById(id); if (el) watch.observe(el, { childList: true, subtree: true, characterData: true }); }
}
