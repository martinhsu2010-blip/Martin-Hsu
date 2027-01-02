import { ROADS2, JUNCTIONS, CROSS, DECKS } from './roads.js';
import { installRoads, deckIndex } from './roadmesh.js';
import { clipmap } from './clipmap.js';
import { LAND, bakeTerrain } from './terrain.js';
import { GRID } from './grid.js';
import { stream } from './chunks.js';
import * as waterModule from './water.js';
import { installSwim } from './swim.js';
import { installRails, deckJoints } from './rails.js';
import { TOWNS as ALL_TOWNS } from './towns/index.js';
import { installSky } from './sky/index.js';

// A namespace import: lagoonCurrent is new in S2c-4 and a test harness may serve an older water.js.
const { installWater, riverCenter, riverWidth } = waterModule;
// T-038: which cities are on, and the other switches, is decided in one place (index.html); this file reads the decision.
// A page without it (previews, older builds in the gates) gets the bare island.
const CHOICE = globalThis.__VH_WORLD || {};
// T-035-1: the bay city stands where two small towns would be; when it is off nothing of it is fetched.
const BAY = CHOICE.bay ? await import('./bay/land.js').catch(() => null) : null;
// T-057 (on by default since D-427, ?hill=0 leaves it out): the southwest mountain with its road from the cliff town to the vineyards; only with both of them.
// Settled before they are loaded: their streets meet that road (resort/land.js, uptown/map.js).
const asked = k => new URLSearchParams(location.search).get(k), HILL_ON = !!CHOICE.active && asked('hill') !== '0' && !!CHOICE.all && !!CHOICE.resort && !!CHOICE.cbd && asked('grow') !== '0' && asked('uptown') !== '0';
if (HILL_ON) globalThis.__HILL = true;
// T-059 stage A (on by default since D-434; ?desert=0 leaves it out): the northwest desert, with all cities round it. Loaded before the neighbours whose walls and plants
// make way for its roads (resort/plan.js, north/index.js); with ?desert=0 nothing of it is fetched.
const DESERT_ON = !!CHOICE.active && asked('desert') !== '0' && !!CHOICE.all && !!CHOICE.resort && asked('tokyo') !== '0' && asked('north') !== '0';
// T-059 stage B (?places=1, off by default): the town and the other places of the desert. The flag stands before its files are loaded.
const PLACES_ON = DESERT_ON && asked('places') === '1'; if (PLACES_ON) globalThis.__PLACES = true;
const DESERT = DESERT_ON ? await import('./desert/land.js').catch(e => { console.error('desert', e); return null; }) : null;
const DUST = PLACES_ON && DESERT ? await import('./desert/places/plan.js').catch(e => { console.error('places', e); return null; }) : null;
if (DESERT) globalThis.__DESERT = { settle: DESERT.settle };
const EDGE_TOKYO = DESERT ? (await import('./tokyo/net.js')).streets.filter(s => s.id === 'windridge') : [];
// T-060 (?park=1, off by default; ?park=0 always leaves it out): Starlight Park south of the old town. Without it nothing of it is fetched.
const PARK_ON = !!CHOICE.active && asked('park') === '1' && !!CHOICE.all && !!CHOICE.cbd;
// T-037: the cliff town on the west coast; when it is off nothing of it is fetched.
const RESORT = CHOICE.resort ? await import('./resort/land.js').catch(e => { console.error('resort', e); return null; }) : null;
// T-039: the large city in the north-east stands where six small towns would be; when it is off nothing of it is fetched.
// T-041 stage 2: pedestrians, only with ?people=1 until index.html has a `people` of its own.
// D-407: on by default with all cities (?people=0 and so on leaves one out); with ?world=2 only with its flag.
const onByDefault = k => { if (!CHOICE.active) return false; const v = new URLSearchParams(location.search).get(k); return CHOICE.all ? v !== '0' : v === '1'; };
// T-056: the light interface and the new map, on by default since D-420; ?ui2=0 keeps the old interface, ?map2=0 the old interface and map.
const UI2_ON = onByDefault('ui2') && new URLSearchParams(location.search).get('map2') !== '0', MAP2_ON = UI2_ON || onByDefault('map2');
globalThis.__UI2 = UI2_ON;
const PEOPLE_ON = CHOICE.people ?? onByDefault('people');
const PEOPLE = PEOPLE_ON ? await import('./people/index.js').catch(e => { console.error('people', e); return null; }) : null;
// The decision in index.html does not know this city yet: until it has a `tokyo` of its own, only ?tokyo=1 turns it on.
const TOKYO_ON = CHOICE.tokyo ?? (!!CHOICE.active && new URLSearchParams(location.search).get('tokyo') === '1');
const TOKYO = TOKYO_ON ? await import('./tokyo/land.js').catch(e => { console.error('tokyo', e); return null; }) : null;
// T-040: the west-coast city stands where four other small towns would be; the same rule: only ?west=1 turns it on.
const WEST_ON = CHOICE.west ?? (!!CHOICE.active && new URLSearchParams(location.search).get('west') === '1');
// T-051 stage 1: Palm Harbour between that city and the bay city; on by default since D-413, ?east=0 leaves it out. Asked before the west coast is loaded,
// because the streets that join the two belong to that city's own list (westcoast/net.js).
const EAST_ON = !!BAY && WEST_ON && onByDefault('east');
if (EAST_ON) globalThis.__VH_EAST = true;
// T-052 stage 1: the beach and sea of Golden Shore; on by default since D-417, ?coast=0 leaves them out. westcoast/land.js reads it.
// T-052 stage 2 (?shores=1, off by default): sand, waves, things and people on the island's other beaches and one sea round it; with ?coast=0 neither they nor the beach of stage 1, else both.
const SHORES_ON = !!CHOICE.active && new URLSearchParams(location.search).get('shores') === '1' && new URLSearchParams(location.search).get('coast') !== '0';
if (WEST_ON) globalThis.__COAST = SHORES_ON || onByDefault('coast');
const WEST = WEST_ON ? await import('./westcoast/land.js').catch(e => { console.error('west', e); return null; }) : null;
if (SHORES_ON) globalThis.__SHORES = true;      // asked by bay/ and resort/, whose old beaches make room
const SHORES = SHORES_ON ? await import('./coast/shores.js').catch(e => { console.error('shores', e); return null; }) : null;
// T-045: the forest between them, with roads of its own in place of the old ones; the same rule: only ?forest=1 turns it on.
const FOREST_ON = CHOICE.forest ?? onByDefault('forest');
const FOREST = FOREST_ON ? await import('./forest/land.js').catch(e => { console.error('forest', e); return null; }) : null;
// T-046: the north coast with its container port, where three small towns were; the same rule: only ?north=1 turns it on.
const NORTH_ON = CHOICE.north ?? onByDefault('north');
const NORTH = NORTH_ON ? await import('./north/land.js').catch(e => { console.error('north', e); return null; }) : null;
// T-050 stage 1 (?grow=1, with downtown): the Foundry Quarter west of downtown; cbd/city.js plans it on its own grid.
const GROW_ON = !!CHOICE.cbd && onByDefault('grow');
const GROW = GROW_ON ? await import('./grow/land.js').catch(e => { console.error('grow', e); return null; }) : null;
const GONE = [...(BAY ? BAY.REPLACES : []), ...(TOKYO ? TOKYO.REPLACES : []), ...(WEST ? WEST.REPLACES : []), ...(FOREST ? FOREST.REPLACES : []), ...(NORTH ? NORTH.REPLACES : [])];
const EAST = EAST_ON && WEST ? await import('./east/land.js').catch(e => { console.error('east', e); return null; }) : null;
const TOWNS = GONE.length ? ALL_TOWNS.filter(t => !GONE.includes(t.id)) : ALL_TOWNS;
// The island's roads; with that city without the pieces that the streets of the city take over.
const NET_EAST = TOKYO ? TOKYO.cut(ROADS2, JUNCTIONS, DECKS) : { roads: ROADS2, junctions: JUNCTIONS, decks: DECKS }, NET_CITY = WEST ? WEST.cut(NET_EAST) : NET_EAST;

// ?town=<id> starts on the green of that town. With ?world=2 it also takes downtown away.
const FLAG_TOWN = TOWNS.find(t => t.id === CHOICE.town) || null, CBD = !!CHOICE.cbd && (!!CHOICE.all || !FLAG_TOWN);
const FOREST_FLAGS = { cbd: CBD, tokyo: !!TOKYO, west: !!WEST }, NET = FOREST ? FOREST.cut(NET_CITY, FOREST_FLAGS) : NET_CITY;      // with the port one road more: see NETWORK
// T-032 L3b-1: with downtown the great river (river/plan.js) shapes terrain and water, so its
// plan is needed before the terrain is baked. Without the flag nothing of it is fetched.
const RIVER_PLAN = CBD ? await import('./river/world.js').catch(e => { console.error('river', e); return null; }) : null;
// T-032 L3b-2: the old town on its south bank (oldtown/) levels the land it stands on, with the same flag.
const OLD_PLAN = RIVER_PLAN ? await import('./oldtown/land.js').catch(e => { console.error('old town', e); return null; }) : null;

// T-050 stage 2: the uptown quarter with its vineyards and the brook park, west of the old town. On by default since D-415 (?uptown=0 leaves it out), and only with the quarter of stage 1.
const UPTOWN_ON = !!GROW && CBD && !!OLD_PLAN && onByDefault('uptown');
const UPTOWN = UPTOWN_ON ? await import('./uptown/land.js').catch(e => { console.error('uptown', e); return null; }) : null;
const HILL = HILL_ON && RESORT && UPTOWN ? await import('./hill/land.js').catch(e => { console.error('hill', e); return null; }) : null;
const PARK = PARK_ON && OLD_PLAN ? await import('./park/land.js').catch(e => { console.error('park', e); return null; }) : null;
if (UPTOWN || PARK) OLD_PLAN.join([...(UPTOWN ? UPTOWN.joints() : []), ...(PARK ? PARK.joints(OLD_PLAN) : [])]);
// T-057 stage C (on by default since D-429): the halls inside the castle; with ?palace=0 nothing of them is fetched. ?palace=plain: the bare rooms.
const PALACE = HILL && asked('palace') !== '0' ? await import('./hill/palace/index.js').catch(e => { console.error('palace', e); return null; }) : null;

// The files of the island itself and of downtown with its river; the other cities bring their lists (land.js).
export const FILES = ['index.js', 'grid.js', 'terrain.js', 'base.js', 'cresta-data.js', 'chunks.js', 'clipmap.js', 'water.js', 'swim.js', 'splash.js', 'rails.js', 'roads.js', 'roadmesh.js', 'graphs.js',
    'town.js', 'towns/index.js', 'towns/maps.js', 'sky/index.js', 'sky/table.js', 'sky/clouds.js', 'sky/shaders.js'];
export const CBD_FILES = ['index', 'plan', 'city', 'axes', 'bright', 'far', 'geometry', 'homes', 'material', 'outskirts', 'paint', 'parks', 'pieces', 'residences', 'signals', 'signs', 'solids'].map(f => 'cbd/' + f + '.js')
    .concat(['index', 'world', 'plan', 'banks', 'life', 'stone', 'water', 'weir'].map(f => 'river/' + f + '.js'), 'fountains.js', 'shops.js');

const spawn = { x: 96, z: 24 }, home = { ...spawn };
export const PLACES = { spawn, teleports: [{ id: 'START', label: 'start_point', ...spawn, h: 0, icon: '📍' }] };
let quarter = null;      // the streets of Palm Harbour by name, once that district is there
export const districtAt = (x, z) => quarter && quarter(x, z) || PARK && PARK.districtAt(x, z) || GROW && CBD && GROW.districtAt(x, z) || HILL && HILL.districtAt(x, z) || DESERT && DESERT.districtAt(x, z) || UPTOWN && UPTOWN.districtAt(x, z) || 'world2_start';

function inLand(x, z) {
    let inside = false;
    for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
        const a = LAND[j], b = LAND[i];
        if ((a[1] > z) !== (b[1] > z) && x - a[0] < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])) inside = !inside;
    }
    return inside;
}

// Metres off the coast at sea, 0 on land (T-037: how far one may swim or sail from the cliff town).
function offshore(x, z) {
    let best = Infinity;
    if (inLand(x, z)) return 0;
    for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
        const a = LAND[j], dx = LAND[i][0] - a[0], dz = LAND[i][1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
        best = Math.min(best, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz));
    }
    return best;
}

// Until L1 S2, keep a 40 m buffer on the seaward side of the coast.
function limit(body, heightAt, clearance) {
    const p = body.position, v = body.velocity;
    let inside = false, best = Infinity, nx, nz;
    for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
        const a = LAND[j], b = LAND[i], dx = b[0] - a[0], dz = b[1] - a[1];
        const x = p.x - a[0], z = p.z - a[1];
        if ((a[1] > p.z) !== (b[1] > p.z) && x < dx * z / dz) inside = !inside;
        const t = Math.min(1, Math.max(0, (x * dx + z * dz) / (dx * dx + dz * dz)));
        const u = x - t * dx, w = z - t * dz, d = u * u + w * w;
        if (d < best) { best = d; nx = u; nz = w; }
    }
    if (inside || best <= 1600) return;
    const excess = 1 - 40 / Math.sqrt(best);
    p.x -= nx * excess;
    p.z -= nz * excess;
    p.y = Math.max(p.y, heightAt(p.x, p.z) + clearance);
    const out = Math.max(0, (nx * v.x + nz * v.z) / best);
    v.x -= nx * out;
    v.z -= nz * out;
    body.aabbNeedsUpdate = true;
}

// Minimap road strokes in baked pixels (8 m): light tones that read on land green and sea blue.
export const MAP_ROADS = { freeway: [3, 'rgb(244,236,206)'], coast: [2, 'rgb(236,220,168)'],
    lane: [1, 'rgb(222,222,214)'], mountain: [1.5, 'rgb(226,206,168)'] };

// L3-0 minimap tones: dark roof footprints, light streets (the lane tone), the green.
export const MAP_TOWN = { roof: [92, 58, 50], street: [222, 222, 214], green: [112, 150, 90] };

// L3-0: a town's stored map layer (towns/*.js map) written into the baked pixels. A pixel takes
// a layer when its centre is inside it (streets: within max(half, 0.71 px) of the centre line,
// so every pixel the line crosses is street); a footprint fills at least the pixel under its
// centre. Streets, the green, then footprints.
function townPixels(data, w, h, map, left, top, px) {
    const fill = (rgb, x0, z0, x1, z1, inside) => {
        for (let i = Math.max(0, Math.floor((x0 - left) / px)); i <= Math.min(w - 1, Math.floor((x1 - left) / px)); i++)
            for (let j = Math.max(0, Math.floor((z0 - top) / px)); j <= Math.min(h - 1, Math.floor((z1 - top) / px)); j++)
                if (inside(left + (i + 0.5) * px, top + (j + 0.5) * px)) data.set(rgb, 4 * (j * w + i));
    };
    for (const [ax, az, bx, bz, half, b0, b1] of map.streets) {
        const r = Math.max(half, px * 0.71), dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        fill(MAP_TOWN.street, Math.min(ax, bx) - r, Math.min(az, bz) - r, Math.max(ax, bx) + r, Math.max(az, bz) + r, (x, z) => {
            const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
            return Math.hypot(x - ax - t * dx, z - az - t * dz) <= r;
        });
        for (const [on, cx, cz] of [[b0, ax, az], [b1, bx, bz]]) if (on)
            fill(MAP_TOWN.street, cx - map.bulbR, cz - map.bulbR, cx + map.bulbR, cz + map.bulbR, (x, z) => Math.hypot(x - cx, z - cz) <= map.bulbR);
    }
    // [x, z, ry, w, d]: local x (cos ry, -sin ry) spans w, local z (sin ry, cos ry) spans d.
    const box = (rgb, [ox, oz, ry, bw, bd]) => {
        const r = Math.hypot(bw, bd) / 2, c = Math.cos(ry), s = Math.sin(ry);
        fill(rgb, ox - r, oz - r, ox + r, oz + r, (x, z) => Math.abs((x - ox) * c - (z - oz) * s) <= bw / 2 && Math.abs((x - ox) * s + (z - oz) * c) <= bd / 2);
        fill(rgb, ox, oz, ox, oz, () => true);
    };
    for (const [gx, gz, gry, gw, gd] of map.greens || [map.green]) box(MAP_TOWN.green, [gx, gz, gry, gd, gw]);
    for (const b of map.buildings) box(MAP_TOWN.roof, b);
    if (map.water) fill(map.water.colour, map.water.box[0], map.water.box[2], map.water.box[1], map.water.box[3], map.water.inside);
}

// Bake the coastline once at 8 m per pixel. Both map scales then need just one canvas blit.
// S2c-3: water (sea and lagoon, grid <= 0) dark blue, land green, then the whole river as a blue ribbon
// (2 * riverWidth wide, waterfall strip included) from x = -1080 into the lagoon.
// L3-0: towns' stored minimap layers (towns/maps.js since L3-1) are written into the same pixels.
function landMask(grid, river2EndX, towns = TOWNS.map(t => t.map)) {
    const { x0, z0, step, nx, nz } = GRID, k = 2, px = step * k;
    const image = document.createElement('canvas');
    const w = image.width = Math.ceil(nx / k), h = image.height = Math.ceil(nz / k);
    const ctx = image.getContext('2d'), pixels = ctx.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const land = grid[Math.min(nz - 1, j * k) * nx + Math.min(nx - 1, i * k)] > 0;
        const p = 4 * (j * w + i);
        pixels.data[p] = land ? 80 : 24;
        pixels.data[p+1] = land ? 116 : 62;
        pixels.data[p+2] = land ? 85 : 92;
        pixels.data[p+3] = 255;
    }
    // Pixel (i,j) is centred on node (2i,2j).
    const left = x0 - px / 2, top = z0 - px / 2;
    const townStart = performance.now();
    for (const map of towns) townPixels(pixels.data, w, h, map, left, top, px);
    const townMs = performance.now() - townStart;
    ctx.putImageData(pixels,0,0);
    // The river ends where its centreline first reaches the sea (grid <= 0); overlap the lagoon by 24 m.
    const below = x => grid[Math.round((riverCenter(x) - z0) / step) * nx + Math.round((x - x0) / step)] <= 0;
    let end = -1080;
    while (end < 480 && !below(end)) end += 2;
    end = Math.min(480, end + 24);
    function ribbon(start, end, center, width, minHalf) {
        const bank = [];
        for (let x = start; ; x += 4) {
            const xc = Math.min(x, end), zc = center(xc), half = Math.max(width(xc), minHalf);
            bank.push([xc, zc - half]);
            if (xc === end) break;
        }
        ctx.fillStyle = 'rgb(70,130,165)';
        ctx.beginPath();
        bank.forEach(([x, z], i) => i ? ctx.lineTo((x - left) / px, (z - top) / px) : ctx.moveTo((x - left) / px, (z - top) / px));
        for (let i = bank.length - 1; i >= 0; i--) {
            const x = bank[i][0], zc = center(x), half = Math.max(width(x), minHalf);
            ctx.lineTo((x - left) / px, (zc + half - top) / px);
        }
        ctx.closePath();
        ctx.fill();
    }
    ribbon(-1080, end, riverCenter, riverWidth, px);
    if (river2EndX !== undefined)
        ribbon(waterModule.river2StartX, river2EndX + 24, waterModule.river2Center, waterModule.river2Width, px / 2);
    // L2a-3b: the road network on top (decks in their class colour), platforms as discs.
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const cls of ['mountain', 'lane', 'coast', 'freeway']) {
        const [width, colour] = MAP_ROADS[cls];
        ctx.lineWidth = width;
        ctx.strokeStyle = colour;
        ctx.beginPath();
        for (const r of NET.roads) {
            if (r.cls !== cls || r.needsDeck && !r.deck) continue;
            r.pts.forEach(([x, z], i) => i ? ctx.lineTo((x - left) / px, (z - top) / px) : ctx.moveTo((x - left) / px, (z - top) / px));
        }
        ctx.stroke();
    }
    ctx.fillStyle = MAP_ROADS.freeway[1];
    for (const d of NET.decks) if (d.kind === 'platform') {
        ctx.beginPath();
        ctx.arc((d.pts[0][0] - left) / px, (d.pts[0][1] - top) / px, d.half / px, 0, Math.PI * 2);
        ctx.fill();
    }
    // T-032 MD: grid is a Float32 decode of the Int16 terrain; draw shares this scope, so drop it.
    grid = null;
    const draw = (g,x,z,scale) => g.drawImage(image,(left-x)*scale,(top-z)*scale,w*px*scale,h*px*scale);
    draw.townMs = townMs;
    // T-032 L3a-1 (?cbd=1): one more town layer, written after the bake.
    draw.paint = map => { const data = ctx.getImageData(0, 0, w, h); townPixels(data.data, w, h, map, left, top, px); ctx.putImageData(data, 0, 0); };
    // T-045 (?forest=1): the woods where the map shows plain land, the reservoir, the roads.
    draw.forest = map => {
        const data = ctx.getImageData(0, 0, w, h), d = data.data, [r, g, b] = map.tint.colour;
        for (let j = Math.floor((map.tint.box[2] - top) / px); j <= (map.tint.box[3] - top) / px; j++) for (let i = Math.floor((map.tint.box[0] - left) / px); i <= (map.tint.box[1] - left) / px; i++) {
            const k = 4 * (j * w + i); if (d[k] === 80 && d[k + 1] === 116 && d[k + 2] === 85 && map.tint.inside(left + (i + 0.5) * px, top + (j + 0.5) * px)) { d[k] = r; d[k + 1] = g; d[k + 2] = b; }
        }
        ctx.putImageData(data, 0, 0); const [cx, cz, rx, rz] = map.lake; ctx.fillStyle = 'rgb(70,130,165)'; ctx.beginPath(); ctx.ellipse((cx - left) / px, (cz - top) / px, rx / px, rz / px, 0, 0, Math.PI * 2); ctx.fill();
        for (const [cls, P] of map.roads) { [ctx.lineWidth, ctx.strokeStyle] = MAP_ROADS[cls]; ctx.beginPath(); P.forEach(([x, z], i) => i ? ctx.lineTo((x - left) / px, (z - top) / px) : ctx.moveTo((x - left) / px, (z - top) / px)); ctx.stroke(); }
    };
    // T-046: the port (land won from the sea), its stacks, the ship, the new roads.
    draw.north = map => {
        const path = P => { ctx.beginPath(); P.forEach(([x, z], i) => i ? ctx.lineTo((x - left) / px, (z - top) / px) : ctx.moveTo((x - left) / px, (z - top) / px)); };
        for (const [P, colour] of map.areas) { path(P); ctx.closePath(); ctx.fillStyle = colour; ctx.fill(); }
        for (const [cls, P] of map.roads) { path(P); [ctx.lineWidth, ctx.strokeStyle] = MAP_ROADS[cls]; ctx.stroke(); }
    };
    // T-057: the woods of the southwest mountain and its road.
    draw.hill = map => {
        const { box: [x0, x1, z0, z1], colour, inside } = map.tint, a = Math.floor((x0 - left) / px), b = Math.floor((z0 - top) / px), patch = ctx.getImageData(a, b, Math.ceil((x1 - x0) / px) + 1, Math.ceil((z1 - z0) / px) + 1), d = patch.data;
        for (let j = 0, k = 0; j < patch.height; j++) for (let i = 0; i < patch.width; i++, k += 4) if (!(d[k] === 24 && d[k + 1] === 62 && d[k + 2] === 92) && inside(left + (a + i + 0.5) * px, top + (b + j + 0.5) * px)) for (let c = 0; c < 3; c++) d[k + c] = 0.45 * d[k + c] + 0.55 * colour[c];
        ctx.putImageData(patch, a, b); const trace = P => { ctx.beginPath(); P.forEach(([x, z], i) => i ? ctx.lineTo((x - left) / px, (z - top) / px) : ctx.moveTo((x - left) / px, (z - top) / px)); };
        for (const [cls, P] of map.roads) { [ctx.lineWidth, ctx.strokeStyle] = MAP_ROADS[cls]; trace(P); ctx.stroke(); }
        ctx.fillStyle = 'rgb(222,214,196)'; for (const P of [...map.castle, ...map.squares]) { trace(P); ctx.fill(); } ctx.fillStyle = 'rgb(96,112,138)'; for (const P of map.houses) { trace(P); ctx.fill(); }
        ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgb(179,52,43)'; trace(map.cable); ctx.stroke();
    };
    // T-060: the park: lawns, lakes, paths, rails, houses.
    draw.park = map => {
        const { box: [x0, x1, z0, z1], colour, inside } = map.tint, a = Math.floor((x0 - left) / px), b = Math.floor((z0 - top) / px), patch = ctx.getImageData(a, b, Math.ceil((x1 - x0) / px) + 1, Math.ceil((z1 - z0) / px) + 1), d = patch.data;
        for (let j = 0, k = 0; j < patch.height; j++) for (let i = 0; i < patch.width; i++, k += 4) if (inside(left + (a + i + 0.5) * px, top + (b + j + 0.5) * px)) for (let c = 0; c < 3; c++) d[k + c] = colour[c];
        ctx.putImageData(patch, a, b); const trace = P => { ctx.beginPath(); P.forEach(([x, z], i) => i ? ctx.lineTo((x - left) / px, (z - top) / px) : ctx.moveTo((x - left) / px, (z - top) / px)); }, lines = (all, width, colour) => { ctx.lineWidth = width; ctx.strokeStyle = colour; for (const P of all) { trace(P); ctx.stroke(); } }, areas = (all, colour) => { ctx.fillStyle = colour; for (const P of all) { trace(P); ctx.closePath(); ctx.fill(); } };
        for (const [k, P] of map.roads) lines([P], ...MAP_ROADS[k]); lines(map.rails, 0.9, 'rgb(92,66,48)'); areas(map.squares, 'rgb(236,222,190)'); lines(map.paths, 1.6, 'rgb(236,222,190)'); lines(map.kart, 1.6, 'rgb(96,98,106)'); areas(map.lakes, 'rgb(74,156,186)'); lines([[...map.river, map.river[0]]], 2.2, 'rgb(74,156,186)'); areas(map.houses, 'rgb(178,96,104)');
    };
    // T-032 L3b-1 (?cbd=1): the great river, its walks and its island.
    draw.river = ({ water, walks, island }) => {
        const trace = P => { ctx.beginPath(); P.forEach(([x, z], i) => i ? ctx.lineTo((x - left) / px, (z - top) / px) : ctx.moveTo((x - left) / px, (z - top) / px)); };
        // First the pixels of open sea about it (the lagoon and the edges of the polygon) in the colour of the river.
        const X = water.map(p => (p[0] - left) / px), Z = water.map(p => (p[1] - top) / px), x0 = Math.floor(Math.min(...X)) - 4, y0 = Math.floor(Math.min(...Z)) - 4;
        const patch = ctx.getImageData(x0, y0, Math.ceil(Math.max(...X)) + 4 - x0, Math.ceil(Math.max(...Z)) + 4 - y0), d = patch.data;
        for (let i = 0; i < d.length; i += 4) if (d[i] === 24 && d[i + 1] === 62 && d[i + 2] === 92) { d[i] = 42; d[i + 1] = 122; d[i + 2] = 150; }
        ctx.putImageData(patch, x0, y0);
        ctx.fillStyle = 'rgb(42,122,150)'; trace(water); ctx.closePath(); ctx.fill();
        ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgb(222,214,196)';
        for (const P of walks) { trace(P); ctx.stroke(); }
        ctx.fillStyle = 'rgb(112,150,90)'; trace(island); ctx.closePath(); ctx.fill(); ctx.lineWidth = 0.6; ctx.stroke();
    };
    // T-032 L3b-2 (?cbd=1): the old town, in the colours of the other towns.
    draw.oldTown = ({ blocks, streets, greens }) => {
        const trace = P => { ctx.beginPath(); P.forEach(p => ctx.lineTo((p[0] - left) / px, (p[1] - top) / px)); }, rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
        ctx.fillStyle = rgb(MAP_TOWN.roof); for (const P of blocks) { trace(P); ctx.fill(); }
        ctx.fillStyle = rgb(MAP_TOWN.green); for (const [x, z, r] of greens) { ctx.beginPath(); ctx.arc((x - left) / px, (z - top) / px, r / px, 0, 7); ctx.fill(); }
        ctx.strokeStyle = rgb(MAP_TOWN.street); for (const [P, half, loop] of streets) { trace(P); if (loop) ctx.closePath(); ctx.lineWidth = Math.max(1.1, 2 * half / px); ctx.stroke(); }
    };
    if (MAP2_ON) {
        const layers = towns.map(map => ['paint', map]);
        // Street plans exist before streamed block footprints arrive.
        const plan = lines => ({ blocks: [], greens: [], streets: lines.map(s => [s.line, s.h, s.loop]) });
        if (OLD_PLAN) layers.push(['oldTown', plan(OLD_PLAN.STREETS.concat(OLD_PLAN.JOINS))]);
        if (UPTOWN) layers.push(['oldTown', plan(UPTOWN.ALL)]);
        draw.sources = { layers, roads: NET.roads, decks: NET.decks };
        for (const key of ['paint', 'forest', 'north', 'river', 'oldTown', ...(HILL ? ['hill'] : []), ...(PARK ? ['park'] : [])]) {
            const paint = draw[key];
            draw[key] = map => {
                const row = key === 'oldTown' && layers.find(([k, m]) => k === key && m.streets[0][0] === map.streets[0][0]);
                if (row) row[1] = map;
                else layers.push([key, map]);
                draw.sources.changed?.(row || layers.at(-1));
                return paint(map);
            };
        }
    }
    return draw;
}

// T-032 TB2: ?diag=1 only. Per-frame ring buffer, GL error/context events and a canvas
// readback every 10th frame, so one phone screenshot shows black frames. No render state
// is changed; without the flag this function never runs. It lives here and not in index.html, which
// town_check TD9/TE5 lock: the composer and bloom passes are hooked on their classes.
async function installFrameDiag({ renderer, scene, camera, state, profile, townOf }) {
    const [{ EffectComposer }, { UnrealBloomPass }] = await Promise.all([
        import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/UnrealBloomPass.js')]);
    const gl = renderer.getContext(), info = renderer.info, preset = () => profile.split('_')[0] + '_' + state.quality, RING = 600, GRID = 16, EVERY = 10, ownInfo = !CHOICE.fps;
    const FIELDS = ['frame', 'ms', 'cpuMs', 'calls', 'triangles', 'geometries', 'textures', 'programs', 'glError', 'gpuMs', 'black', 'nonFinite'];
    const K = FIELDS.length, ring = new Float32Array(RING * K), grid = new Uint8Array(GRID);
    const s = { frames: 0, probes: 0, blackFrames: 0, nanFrames: 0, glErrors: 0, lastError: 0, lost: 0, restored: 0, zeroCalls: 0, maxMs: 0, probeMs: 0,
        lastBlack: null, events: [], cache: '-', loseContext: !!gl.getExtension('WEBGL_lose_context') };
    const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    let query = null, timing = false, gpu = -1, depth = 0, start = 0, last = 0, ms = 0, row = new Uint8Array(0), hdr = new Float32Array(0), probing = false, nan = -1, shown = 0;
    if (ownInfo) info.autoReset = false;   // count every pass of the frame (?fps=1 already does)
    renderer.domElement.addEventListener('webglcontextlost', () => { s.lost++; query = null; timing = false; });
    renderer.domElement.addEventListener('webglcontextrestored', () => { s.restored++; });
    if (window.caches) caches.keys().then(k => { s.cache = k.filter(n => n.startsWith('vh-')).join(' ') || '-'; }).catch(() => {});
    const box = document.createElement('div'), text = document.createElement('pre'), copy = document.createElement('button');
    box.id = 'frame-diag';
    box.style.cssText = 'position:fixed;left:50%;top:2px;transform:translateX(-50%);z-index:60;pointer-events:none;background:#111d;color:#fff;font:10px/1.2 monospace;padding:3px 5px;display:flex;gap:6px;align-items:center';
    text.style.cssText = 'margin:0;white-space:pre;font:inherit';
    copy.style.cssText = 'pointer-events:auto;font:inherit;padding:6px 8px;border:1px solid #fff8;border-radius:4px';
    copy.type = 'button'; copy.textContent = 'COPY';
    box.append(text, copy);
    document.body.appendChild(box);
    const rows = () => Array.from({ length: Math.min(RING, s.frames) }, (_, i) => {
        const at = ((s.frames - Math.min(RING, s.frames) + i) % RING) * K;
        return Array.from(ring.subarray(at, at + K), v => +v.toFixed(2));
    });
    const snapshot = () => ({ ...s, url: location.search, preset: preset(), postFX: state.usePostFX, resScale: state.resScale,
        size: [gl.drawingBufferWidth, gl.drawingBufferHeight], contextLost: gl.isContextLost(), gpuTimer: !!timer,
        town: townOf() && { fx: townOf().fx, state: townOf().state, ready: townOf().stats.ready, bodies: townOf().stats.live }, fields: FIELDS, rows: rows() });
    copy.addEventListener('click', async e => {
        e.stopPropagation();
        const json = JSON.stringify(snapshot());
        try { await navigator.clipboard.writeText(json); } catch (_) {
            const area = document.createElement('textarea');
            area.value = json; document.body.appendChild(area); area.select(); document.execCommand('copy'); area.remove();
        }
        copy.textContent = 'COPIED';
        setTimeout(() => { copy.textContent = 'COPY'; }, 1500);
    });
    for (const type of ['touchstart', 'pointerdown', 'mousedown']) copy.addEventListener(type, e => e.stopPropagation());
    // 16 rows of the default framebuffer (multisampled, so it cannot be blitted down), 16 samples each.
    function probe() {
        const t = performance.now(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
        if (row.length !== W * 4) row = new Uint8Array(W * 4);
        renderer.setRenderTarget(null);
        let black = 0;
        grid.fill(0);
        for (let j = 0; j < GRID; j++) {
            gl.readPixels(0, Math.floor((j + 0.5) * H / GRID), W, 1, gl.RGBA, gl.UNSIGNED_BYTE, row);
            for (let i = 0; i < GRID; i++) {
                const k = Math.floor((i + 0.5) * W / GRID) * 4;
                if (row[k] + row[k + 1] + row[k + 2] < 8) { black++; grid[i]++; }
            }
        }
        s.probes++;
        s.probeMs = performance.now() - t;
        black /= GRID * GRID;
        if (nan > 0) s.nanFrames++;
        // A quarter of the canvas: the reported frames are 25-100 % black.
        if (black >= 0.25) {
            s.blackFrames++;
            const c = camera.position, e = { frame: s.frames, black, columns: grid.reduce((m, n) => m + (n > GRID / 2 ? '#' : '.'), ''), nonFinite: nan, ms, x: +c.x.toFixed(1), y: +c.y.toFixed(1), z: +c.z.toFixed(1), yaw: +Math.atan2(-camera.matrixWorld.elements[8], -camera.matrixWorld.elements[10]).toFixed(2) };
            s.lastBlack = e;
            if (s.events.length < 32) s.events.push(e);
        }
        return black;
    }
    // The HDR buffer after bloom: a NaN/Inf pixel spreads there before the output passes clamp it.
    function probeHdr(target) {
        if (hdr.length !== target.width * 4) hdr = new Float32Array(target.width * 4);
        renderer.setRenderTarget(target);
        nan = 0;
        for (let j = 0; j < GRID; j++) {
            gl.readPixels(0, Math.floor((j + 0.5) * target.height / GRID), target.width, 1, gl.RGBA, gl.FLOAT, hdr);
            for (let i = 0; i < GRID; i++) {
                const k = Math.floor((i + 0.5) * target.width / GRID) * 4;
                if (!Number.isFinite(hdr[k] + hdr[k + 1] + hdr[k + 2])) nan++;
            }
        }
        nan /= GRID * GRID;
    }
    function begin() {
        start = performance.now();
        ms = last ? start - last : 0;
        last = start;
        if (ownInfo) info.reset();
        s.frames++;
        probing = s.frames % EVERY === 0;
        nan = -1;
        if (timer && query && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
            gpu = gl.getParameter(timer.GPU_DISJOINT_EXT) ? -1 : gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
            gl.deleteQuery(query); query = null;
        }
        if (timer && !query && !probing) { query = gl.createQuery(); gl.beginQuery(timer.TIME_ELAPSED_EXT, query); timing = true; }
    }
    function end() {
        if (timing) { gl.endQuery(timer.TIME_ELAPSED_EXT); timing = false; }
        const cpu = performance.now() - start, error = gl.getError(), at = ((s.frames - 1) % RING) * K;
        if (error) { s.glErrors++; s.lastError = error; }
        if (!info.render.calls || !info.render.triangles) s.zeroCalls++;
        s.maxMs = Math.max(s.maxMs, ms);
        const black = probing && !gl.isContextLost() ? probe() : -1;
        ring[at] = s.frames; ring[at + 1] = ms; ring[at + 2] = cpu; ring[at + 3] = info.render.calls; ring[at + 4] = info.render.triangles;
        ring[at + 5] = info.memory.geometries; ring[at + 6] = info.memory.textures; ring[at + 7] = info.programs.length;
        ring[at + 8] = error; ring[at + 9] = gpu; ring[at + 10] = black; ring[at + 11] = nan;
        if (start - shown < 500) return;
        shown = start;
        const t = townOf(), b = s.lastBlack;
        text.textContent = 'DIAG ' + s.cache + ' ' + preset() + ' x' + state.resScale.toFixed(2) + ' town ' + (t ? t.state + ' fx' + t.fx + ' bodies ' + t.stats.live : 'none') +
            '\nframe ' + s.frames + ' ' + ms.toFixed(1) + ' ms (max ' + s.maxMs.toFixed(0) + ') cpu ' + cpu.toFixed(1) + ' gpu ' + (gpu < 0 ? '-' : gpu.toFixed(1)) + ' probe ' + s.probeMs.toFixed(1) +
            '\ncalls ' + info.render.calls + ' tri ' + info.render.triangles + ' geo/tex/prog ' + info.memory.geometries + '/' + info.memory.textures + '/' + info.programs.length +
            '\nglErr ' + s.glErrors + (s.lastError ? ' (' + s.lastError + ')' : '') + ' lost/restored ' + s.lost + '/' + s.restored + ' isLost ' + gl.isContextLost() + ' loseExt ' + (s.loseContext ? 'yes' : 'no') +
            '\nBLACK ' + s.blackFrames + '/' + s.probes + ' NaN ' + s.nanFrames + '/' + s.probes +
            (b ? '\nlast black: frame ' + b.frame + ' ' + Math.round(b.black * 100) + '% [' + b.columns + '] ' + b.ms.toFixed(1) + ' ms before @ ' + b.x + ',' + b.z : '');
        box.style.background = s.blackFrames ? '#a00d' : '#111d';
    }
    const wrap = (object, outer) => {
        const render = object.render;
        object.render = function (...args) {
            // Only the frame's outermost render: the composer, or a direct main render to the canvas.
            const top = depth === 0 && (outer || args[0] === scene && args[1] === camera && !renderer.getRenderTarget());
            if (!top) return render.apply(this, args);
            depth++;
            begin();
            try { return render.apply(this, args); } finally { depth--; end(); }
        };
    };
    wrap(EffectComposer.prototype, true);
    wrap(renderer, false);
    const bloom = UnrealBloomPass.prototype.render;
    UnrealBloomPass.prototype.render = function (r, write, read, ...rest) {
        bloom.call(this, r, write, read, ...rest);
        if (probing && !this.renderToScreen) probeHdr(read);
    };
    window.__diag = { snapshot, stats: s, fields: FIELDS };
}

// The wheels of index.html damp the car against the world's vertical: going down a slope that pushed it up off the road, the
// wheels lost the ground and the car would not gather speed. Wheels on a deck (a body without shapes) are damped against the slope.
function slopeSuspension(CANNON, heightOf) {
    const P = CANNON.RaycastVehicle.prototype, old = P.updateSuspension;
    P.updateSuspension = function (dt) {
        for (const w of this.wheelInfos) {
            const hit = w.raycastResult; if (!hit.hasHit || !hit.body || hit.body.shapes.length) continue;
            const { x, z } = hit.hitPointWorld, y = w.chassisConnectionPointWorld.y, v = this.chassisBody.velocity;
            const a = heightOf(x + 0.5, z, y), b = heightOf(x - 0.5, z, y), c = heightOf(x, z + 0.5, y), d = heightOf(x, z - 0.5, y);
            if (a === null || b === null || c === null || d === null) continue;
            // A difference steeper than any road here is a step (the edge of a deck), not a slope.
            const sx = Math.abs(a - b) > 0.2 ? 0 : a - b, sz = Math.abs(c - d) > 0.2 ? 0 : c - d;
            // Only going down: climbing was never held back, and rail hits on a rising deck keep their old damping.
            const fall = sx * v.x + sz * v.z; if (fall < 0) w.suspensionRelativeVelocity -= fall * w.clippedInvContactDotSuspension;
        }
        old.call(this, dt);
    };
}

export function installWorld2({ THREE, CANNON, scene, physicsWorld, material, profile, player, state,
    camera, sunVector, sunLight, DETAIL_LAYER, showBanner, audio = null, vehicles = null }) {
    const installStart = performance.now();
    // What the chosen world can ask for, also in cities not visited yet, goes into the cache of the service worker, so
    // that the next start needs no network. On a first visit the imports can precede the worker's activation.
    const sw = navigator.serviceWorker;
    if (sw && globalThis.caches) {
        const files = [...FILES, ...(CBD ? CBD_FILES : []), ...(BAY ? BAY.FILES : []), ...(OLD_PLAN ? OLD_PLAN.FILES : []), ...(RESORT ? RESORT.FILES : []), ...(TOKYO ? TOKYO.FILES : []), ...(WEST ? WEST.FILES : []), ...(EAST ? EAST.FILES : []), ...(FOREST ? FOREST.FILES : []), ...(NORTH ? NORTH.FILES : []), ...(GROW && CBD ? GROW.FILES : []), ...(UPTOWN ? UPTOWN.FILES : []), ...(HILL ? HILL.FILES : []), ...(DESERT ? DESERT.FILES : []), ...(PARK ? PARK.FILES : []), ...(PALACE ? PALACE.FILES : []), ...(PEOPLE ? PEOPLE.FILES : []), ...(SHORES ? SHORES.FILES : []), ...TOWNS.map(t => 'towns/' + t.id + '.js')];
        const keep = () => { for (const file of new Set(files)) { const url = new URL(file, import.meta.url); caches.match(url).then(hit => hit || fetch(url)).catch(() => {}); } };
        if (sw.controller) setTimeout(keep, 8000); else sw.addEventListener('controllerchange', keep, { once: true });
    }
    // T-034: before any material exists. ?sky=0 keeps the original sky and light, for comparison.
    const sky = CHOICE.sky !== false && THREE.ShaderChunk && sunVector
        ? installSky({ THREE, scene, camera, state, sunVector, sunLight, profile }) : null;
    const start = performance.now();
    const terrain = bakeTerrain({roads: NET_CITY.roads, junctions: NET_CITY.junctions});
    if (RIVER_PLAN) RIVER_PLAN.dig(terrain);
    if (OLD_PLAN) OLD_PLAN.dig(terrain, NET_CITY.roads);
    if (BAY) BAY.dig(terrain);
    if (RESORT) RESORT.dig(terrain);
    if (TOKYO) TOKYO.dig(terrain, NET_CITY.roads);
    if (WEST) WEST.dig(terrain, NET_CITY.roads);
    if (EAST) EAST.dig(terrain, EAST.cut(NET_CITY).roads);
    if (FOREST) FOREST.dig(terrain, { flags: FOREST_FLAGS, TOKYO, WEST, net: NET_CITY, decks: NET_CITY.decks });      // last: it joins what the others have dug
    if (GROW && CBD) GROW.dig(terrain);
    if (UPTOWN) UPTOWN.dig(terrain);
    if (NORTH) NORTH.dig(terrain, { net: NET, flags: FOREST_FLAGS });
    if (HILL) HILL.dig(terrain, RESORT.highway);
    if (PARK) PARK.dig(terrain, (x, z) => OLD_PLAN.ground(x, z) - OLD_PLAN.KERB);
    const NET_NORTH = NORTH ? NORTH.cut(NET, terrain) : NET, NET_PALM = EAST ? EAST.cut(NET_NORTH) : NET_NORTH, NET_PARK = PARK ? PARK.cut(NET_PALM, terrain) : NET_PALM, NETWORK = DESERT ? DESERT.cut(NET_PARK, terrain) : NET_PARK, SPANS = PARK ? PARK.cut(NET).decks : NET.decks;
    if (DESERT) DESERT.dig(terrain, [...NETWORK.roads.map(r => ({ id: r.id, half: r.half, pts: r.pts })), ...RESORT.streets.map(s => ({ half: s.w / 2, pts: s.p.map(p => [p[0], p[2]]) })), ...EDGE_TOKYO.map(s => ({ half: s.half0, pts: s.p }))], { coast: [...RESORT.DESERT.start, ...RESORT.streets.find(s => s.n === 'coastN').p], wind: [EDGE_TOKYO[0], TOKYO.linkY] });
    const { heightAt } = terrain;
    // T-037: the streets and terraces of the cliff town lie above the dug terrain. The same function without the flag.
    const coastAt = RESORT ? RESORT.withTown(heightAt) : heightAt, eastAt = TOKYO ? TOKYO.withTown(coastAt) : coastAt, westLand = WEST ? WEST.withTown(eastAt) : eastAt, woodLand = FOREST ? FOREST.withTown(westLand) : westLand, northLand = NORTH ? NORTH.withTown(woodLand) : woodLand, palmLand = EAST ? EAST.withTown(northLand) : northLand, hillLand = HILL ? HILL.withTown(palmLand) : palmLand, dustLand = DESERT ? DESERT.withTown(hillLand) : hillLand, plainAt = PARK ? PARK.withTown(dustLand) : dustLand;
    const bakeMs = performance.now() - start;
    const chunks = stream(CANNON, physicsWorld, heightAt, profile, 'Trimesh', material);
    // L2a-3b: physics-only deck rails, streamed around the player and the driven car.
    const rails = installRails(CANNON, physicsWorld, SPANS, NETWORK.roads);
    const roads = installRoads(THREE, scene, NETWORK.roads, terrain.profiles, NETWORK.junctions, terrain.fills, CROSS, terrain.heightAt, SPANS);
    terrain.roadAt = roads.roadAt;
    const visual = clipmap(THREE, scene, terrain);
    const water = installWater(THREE, scene, terrain, { sunVector, sunLight, detailLayer: DETAIL_LAYER });
    if (RIVER_PLAN) RIVER_PLAN.joinWater(THREE, water, terrain);
    if (BAY) BAY.joinWater(water);
    if (RESORT) RESORT.joinWater(water);
    if (TOKYO) TOKYO.joinWater(water);
    if (WEST) WEST.joinWater(water);
    if (EAST) EAST.joinWater(water);
    if (FOREST) FOREST.joinWater(water);
    if (NORTH) NORTH.joinWater(water, { sky, sunLight, scene, low: profile === 'PHONE_LOW' });
    if (HILL) HILL.joinWater(water);
    if (DESERT) DESERT.joinWater(water);
    if (PARK) PARK.joinWater(water);
    // T-052 stage 2: the beaches lie on all of that; heights and water are asked through them.
    let bay = null, resort = null; const bodyCap = { live: 0, max: 80 };      // town colliders share one cap (rails keep their own pool)
    const shores = SHORES ? SHORES.installShores({ THREE, CANNON, scene, physicsWorld, profile, material: rails.material, sunVector, sunLight, bodyCap, sky, water, player, state, landAt: plainAt, meshAt: visual.meshHeightAt, free: SHORES.freeOf(NETWORK.roads, BAY, RESORT), cityOf: id => id === 'bay' ? bay : resort }) : null;
    if (shores) water.waterAt = shores.waterOver(water.waterAt);
    const landAt = shores ? shores.heightAt : plainAt;
    const maskStart = performance.now();
    const drawLand = landMask(terrain.grid, water.river2EndX);
    if (drawLand.sources && (EAST || PARK)) { drawLand.sources.roads = NETWORK.roads; if (PARK) drawLand.sources.decks = SPANS; } // Exclude island links replaced by city streets.
    // ms: the town layer alone; maskMs: the whole bake (TD7 compares it with main's installMs share).
    const townMap = { done: true, ms: drawLand.townMs, maskMs: performance.now() - maskStart };
    // L3-1 towns (L3-0 Capeside generalized): the minimap layers above come from towns/maps.js (no
    // planning at startup). town.js and a town's definition are imported when the player or the
    // driven car comes within its stream.unload (650 m) of the town's hub; each town then plans,
    // builds and streams itself (load 450 m, unload 650 m). At most two towns have an instance: a
    // third one within reach evicts the farther instance (disposed). ?town=<id> spawns on that
    // town's green and loads it before the first prime; unknown ids are ignored.
    const flagTown = FLAG_TOWN;
    if (flagTown) [spawn.x, spawn.z] = flagTown.map.spawn;
    const UNLOAD2 = 650 ** 2, MAX_TOWNS = 2, resident = new Map();
    let townModule = null, lastRenderer = null;
    let diagWanted = !!CHOICE.diag;
    const townFxFlag = CHOICE.townfx ?? null;
    // T-032 L3a: downtown (js/world2/cbd/), streamed; the game starts on a pavement of its demo block. When it is off nothing of it is fetched and `cbd` stays null.
    const cbdFlag = CBD;
    let cbd = null;
    const loadCbd = () => Promise.all([import('./cbd/index.js'), GROW ? import('./grow/index.js') : null]).then(([m, more]) => {
        cbd = m.installCbd({ THREE, CANNON, scene, physicsWorld, heightAt, profile, material: rails.material, sunVector, sunLight, bodyCap, river: RIVER_PLAN, water, keepClear: DESERT ? DESERT.keepClear(UPTOWN ? UPTOWN.keepClear(OLD_PLAN.keepClear) : OLD_PLAN && OLD_PLAN.keepClear) : UPTOWN ? UPTOWN.keepClear(OLD_PLAN.keepClear) : OLD_PLAN && OLD_PLAN.keepClear, grow: more && more.grow });
        if (GROW) GROW.travel(PLACES.teleports);
        const [x, z] = cbd.plan.spawn;
        Object.assign(PLACES.teleports[0], { x, z, label: 'downtown_cbd' });   // START of the travel menu: the old one is inside a building now
        if (!flagTown) Object.assign(spawn, { x, z });
        drawLand.paint(cbd.map);
        if (RIVER_PLAN) drawLand.river(RIVER_PLAN.mapLayer());
        if (!flagTown) return cbd.load();
    }).catch(e => console.error('cbd', e));
    // T-032 L3b-2: the old town, streamed like the bay city.
    let old = null;
    const loadOld = () => import('./oldtown/index.js').then(m => {
        old = m.installOld({ THREE, CANNON, scene, physicsWorld, profile, material: rails.material, sunVector, sunLight, bodyCap, sky, onPlan: drawLand.oldTown });
        PLACES.teleports.push({ id: 'OLDTOWN', label: 'riverside_old_town', x: m.SPAWN[0], z: m.SPAWN[1], h: 0, icon: m.ICON });
    }).catch(e => console.error('old town', e));
    // T-050 stage 2: the uptown quarter, by the same code.
    let uptown = null;
    const loadUptown = () => import('./uptown/index.js').then(m => {
        uptown = m.installUptown({ THREE, CANNON, scene, physicsWorld, profile, material: rails.material, sunVector, sunLight, bodyCap, sky, onPlan: drawLand.oldTown });
        UPTOWN.travel(PLACES.teleports);
    }).catch(e => console.error('uptown', e));
    const deckAt = deckJoints(SPANS, deckIndex(SPANS));
    // T-035-1: with ?cbd=1 one can wade in downtown's fountains and ponds.
    const waterAt = cbdFlag ? (x, z, out) => cbd?.waterAt(x, z, out) || OLD_PLAN?.waterAt(x, z, out) || UPTOWN?.waterAt(x, z, out) || water.waterAt(x, z, out) : water.waterAt;
    // T-035-1: the bay city, streamed like downtown. Alone (?bay=1) the game starts on its plaza.
    const loadBay = () => import('./bay/index.js').then(m => {
        bay = m.installBay({ THREE, CANNON, scene, physicsWorld, profile, material: rails.material, sunVector, sunLight, bodyCap, sky });
        PLACES.teleports.push({ id: 'BAY', label: 'bay_city', x: bay.spawn[0], z: bay.spawn[1], h: 0, icon: '🌇' });
        drawLand.paint(bay.map);
        if (!cbdFlag && !flagTown) { [spawn.x, spawn.z] = bay.spawn; return bay.load(); }
    }).catch(e => console.error('bay', e));
    // The highest floor the body can stand on: a road deck, or the bay city below, above or beside it.
    const bayAt = (x, z, yRef) => {
        const a = floorAt(x, z, yRef), b = BAY.floorAt(x, z, yRef);
        if (a === null || b === null) return a ?? b;
        const top = yRef === yRef && yRef !== undefined ? yRef + 0.6 : Infinity;
        return a <= top && b <= top ? Math.max(a, b) : a <= top ? a : b <= top ? b : Math.min(a, b);
    };
    // T-037: the cliff town, streamed like the bay city. Alone (?resort=1) the game starts on its harbour square.
    const loadResort = () => import('./resort/index.js').then(m => {
        resort = m.installResort({ THREE, CANNON, scene, physicsWorld, profile, material: rails.material, sunVector, sunLight, bodyCap, sky, woods: GROW && CBD ? 'woods:' + GROW.REGION.x0 : '' });
        PLACES.teleports.push({ id: 'RESORT', label: 'cliff_harbour', x: resort.spawn[0], z: resort.spawn[1], h: 0, icon: resort.icon });
        drawLand.paint(resort.map);
        if (!cbdFlag && !BAY && !flagTown) { [spawn.x, spawn.z] = resort.spawn; return resort.load(); }
    }).catch(e => console.error('resort', e));
    const resortAt = (x, z, yRef) => {
        const a = (BAY ? bayAt : cbdFlag ? floorAt : deckAt)(x, z, yRef), b = RESORT.floorAt(x, z, yRef);
        if (a === null || b === null) return a ?? b;
        const top = yRef === yRef && yRef !== undefined ? yRef + 0.6 : Infinity;
        return a <= top && b <= top ? Math.max(a, b) : a <= top ? a : b <= top ? b : Math.min(a, b);
    };
    // T-039: the large city, streamed like the cliff town. Alone (?tokyo=1) the game starts beside its great crossing.
    let tokyo = null;
    const loadTokyo = () => import('./tokyo/index.js').then(m => {
        tokyo = m.installTokyo({ THREE, CANNON, scene, physicsWorld, profile, material: rails.material, sunVector, sunLight, bodyCap, sky, ...(FOREST ? { links: true } : {}), ...(TOKYO?.linkEnds() ? { ends: new Map([...TOKYO.linkEnds()].map(([id, e]) => [id, Object.assign(e, { bare: EDGE_TOKYO.some(s => s.id === id) })])) } : {}) });
        PLACES.teleports.push({ id: 'TOKYO', label: tokyo.label, x: tokyo.spawn[0], z: tokyo.spawn[1], h: 0, icon: tokyo.icon });
        drawLand.paint(tokyo.map);
        if (!cbdFlag && !BAY && !RESORT && !flagTown) { [spawn.x, spawn.z] = tokyo.spawn; return tokyo.load(); }
    }).catch(e => console.error('tokyo', e));
    const tokyoAt = (x, z, yRef) => {
        const a = (RESORT ? resortAt : BAY ? bayAt : cbdFlag ? floorAt : deckAt)(x, z, yRef), b = TOKYO.floorAt(x, z, yRef);
        if (a === null || b === null) return a ?? b;
        const top = yRef === yRef && yRef !== undefined ? yRef + 0.6 : Infinity;
        return a <= top && b <= top ? Math.max(a, b) : a <= top ? a : b <= top ? b : Math.min(a, b);
    };
    // T-040: the west-coast city, streamed like the large city; in the default address (?west=0 leaves it out).
    // Alone (?world=2&west=1) the game starts by its central park.
    let west = null;
    const loadWest = () => import('./westcoast/index.js').then(m => {
        west = m.installWest({ THREE, CANNON, scene, physicsWorld, profile, material: rails.material, sunVector, sunLight, bodyCap, sky, ...(WEST.COAST ? { water, player, game: state, ...(shores ? { shores } : {}) } : {}) });
        PLACES.teleports.push({ id: 'WEST', label: west.label, x: west.spawn[0], z: west.spawn[1], h: 0, icon: west.icon });
        drawLand.paint(west.map);
        if (!cbdFlag && !BAY && !RESORT && !TOKYO && !flagTown) { [spawn.x, spawn.z] = west.spawn; return west.load(); }
    }).catch(e => console.error('west', e));
    // T-051: Palm Harbour, streamed like the west-coast city, whose pictures of walls and signs it shares.
    let east = null;
    const loadEast = () => import('./east/index.js').then(m => {
        east = m.installEast({ THREE, CANNON, scene, physicsWorld, profile, material: rails.material, sunVector, sunLight, bodyCap, sky, pictures: () => west?.kit || null });
        PLACES.teleports.push({ id: 'EAST', label: east.label, x: east.spawn[0], z: east.spawn[1], h: 0, icon: east.icon });
        drawLand.paint(east.map);
        quarter = m.streetAt;
    }).catch(e => console.error('east', e));
    // T-041 stage 2: the pedestrians, in whichever city the player is; see people/index.js.
    const people = PEOPLE ? PEOPLE.installPeople({ THREE, scene, profile, player, state, sunVector, sunLight, sky, waterAt, audio, vehicles, ...(shores ? { shores } : {}), cities: () => [...(shores ? shores.cities : []), ['cbd', cbd], ['old', old], ...(UPTOWN ? [['uptown', uptown]] : []), ['bay', bay], ['resort', resort], ['tokyo', tokyo], ['west', west], ...(EAST ? [['east', east]] : []), ...(FOREST ? [['forest', forest]] : []), ...(DUST ? [['desert', desert?.people]] : []), ...(park ? [['park', park.people]] : [])] }) : null;
    const westAt = (x, z, yRef) => {
        const a = (TOKYO ? tokyoAt : RESORT ? resortAt : BAY ? bayAt : cbdFlag ? floorAt : deckAt)(x, z, yRef), b = WEST.floorAt(x, z, yRef);
        if (a === null || b === null) return a ?? b;
        const top = yRef === yRef && yRef !== undefined ? yRef + 0.6 : Infinity;
        return a <= top && b <= top ? Math.max(a, b) : a <= top ? a : b <= top ? b : Math.min(a, b);
    };
    // T-045: the forest, streamed like the cities. Alone (?forest=1) the game starts on its highway.
    let forest = null;
    const loadForest = () => import('./forest/index.js').then(m => {
        forest = m.installForest({ THREE, CANNON, scene, physicsWorld, profile, material: rails.material, sunVector, sunLight, bodyCap, sky, roads: NET.roads });
        PLACES.teleports.push({ id: 'FOREST', label: forest.label, x: forest.spawn[0], z: forest.spawn[1], h: 0, icon: forest.icon });
        drawLand.forest(forest.map);
        if (!cbdFlag && !BAY && !RESORT && !TOKYO && !WEST && !flagTown) { [spawn.x, spawn.z] = forest.spawn; return forest.load(); }
    }).catch(e => console.error('forest', e));
    const forestAt = (x, z, yRef) => {
        const a = (WEST ? westAt : TOKYO ? tokyoAt : RESORT ? resortAt : BAY ? bayAt : cbdFlag ? floorAt : deckAt)(x, z, yRef), b = FOREST.floorAt(x, z, yRef);
        if (a === null || b === null) return a ?? b;
        const top = yRef === yRef && yRef !== undefined ? yRef + 0.6 : Infinity;
        return a <= top && b <= top ? Math.max(a, b) : a <= top ? a : b <= top ? b : Math.min(a, b);
    };
    // T-046: the north coast, streamed like the forest. Alone (?north=1) the game starts on the road along the port.
    let north = null;
    const loadNorth = () => import('./north/index.js').then(m => {
        north = m.installNorth({ THREE, CANNON, scene, physicsWorld, player, profile, material: rails.material, sunVector, bodyCap });
        PLACES.teleports.push({ id: 'NORTH', label: north.label, x: north.spawn[0], z: north.spawn[1], h: Math.PI / 2, icon: north.icon });
        drawLand.north(north.map);
        if (!cbdFlag && !BAY && !RESORT && !TOKYO && !WEST && !FOREST && !flagTown) { [spawn.x, spawn.z] = north.spawn; return north.load(); }
    }).catch(e => console.error('north', e));
    const southAt = FOREST ? forestAt : WEST ? westAt : TOKYO ? tokyoAt : RESORT ? resortAt : BAY ? bayAt : cbdFlag ? floorAt : deckAt;
    const northAt = (x, z, yRef) => {
        const a = southAt(x, z, yRef), b = NORTH.floorAt(x, z, yRef);
        if (a === null || b === null) return a ?? b;
        const top = yRef === yRef && yRef !== undefined ? yRef + 0.6 : Infinity;
        return a <= top && b <= top ? Math.max(a, b) : a <= top ? a : b <= top ? b : Math.min(a, b);
    };
    const mainAt = NORTH ? northAt : southAt;
    const eastFloorAt = (x, z, yRef) => {
        const a = mainAt(x, z, yRef), b = EAST.floorAt(x, z, yRef);
        if (a === null || b === null) return a ?? b;
        const top = yRef === yRef && yRef !== undefined ? yRef + 0.6 : Infinity;
        return a <= top && b <= top ? Math.max(a, b) : a <= top ? a : b <= top ? b : Math.min(a, b);
    };
    const palmAt = EAST ? eastFloorAt : mainAt;
    // T-057: the southwest mountain, streamed like the forest.
    let hill = null;
    const loadHill = () => import('./hill/index.js').then(m => {
        // T-060: a phone in the park lets go of the mountain soon after it is out of reach (it loads at 700 m): its trees cost as much as the crowd of the park.
        const leave = PARK && profile.startsWith('PHONE') ? (x, z) => PARK.inRing(PARK.REGION, x, z) ? 740 : m.REACH.unload : null;
        hill = m.installHill({ THREE, CANNON, scene, physicsWorld, profile, leave, material: rails.material, sunVector, sunLight, bodyCap, sky, player, playing: state, showBanner, palace: PALACE && { ...PALACE, audio, bare: asked('palace') === 'plain' }, roads: [...NETWORK.roads.map(r => ({ half: r.half, pts: r.pts })), ...UPTOWN.ALL.map(s => ({ half: s.b, pts: s.line }))] });
        PLACES.teleports.push({ id: 'HILL', label: hill.label, x: hill.spawn[0], z: hill.spawn[1], h: hill.spawn[2], icon: hill.icon });
        drawLand.hill(hill.map);
    }).catch(e => console.error('hill', e));
    const hillAt = (x, z, yRef) => {
        const a = palmAt(x, z, yRef), b = HILL.floorAt(x, z, yRef);
        if (a === null || b === null) return a ?? b;
        const top = yRef === yRef && yRef !== undefined ? yRef + 0.6 : Infinity;
        return a <= top && b <= top ? Math.max(a, b) : a <= top ? a : b <= top ? b : Math.min(a, b);
    };
    // T-059: the northwest desert, streamed like the mountain.
    let desert = null;
    const loadDesert = () => import('./desert/index.js').then(m => {
        desert = m.installDesert({ THREE, CANNON, scene, physicsWorld, profile, material: rails.material, sunVector, sunLight, bodyCap, sky, player, playing: state, vehicles, audio, ...(DUST ? { crowd: people } : {}) });
        drawLand.north(desert.map);
    }).catch(e => console.error('desert', e));
    const woodedAt = HILL ? hillAt : palmAt, desertAt = (x, z, yRef) => {
        const a = woodedAt(x, z, yRef), b = DESERT.floorAt(x, z, yRef);
        if (a === null || b === null) return a ?? b;
        const top = yRef === yRef && yRef !== undefined ? yRef + 0.6 : Infinity;
        return a <= top && b <= top ? Math.max(a, b) : a <= top ? a : b <= top ? b : Math.min(a, b);
    };
    // T-060: the park, streamed like the mountain.
    // Stage B: the player on its rides and on the big wheels of the west coast and of Tokyo, and his body in the cable car.
    let park = null, rides = null, wheels = null;
    const loadPark = () => Promise.all([import('./park/index.js'), import('./park/ride.js'), import('./park/wheels.js')]).then(([m, r, w]) => {
        // The player's figure, the inputs and the camera's angles come from the game's own handle, as in ../ui2 and ../map2: index.html stays as it is.
        const { PLAYER: hero, INPUT: input, CAM: cam } = window.__VH || {};
        rides = r.createRides({ THREE, scene, camera, hero, input, cam, state, player, audio, profile, sunVector });
        if (rides) wheels = w.createWheels({ THREE, rides, cityOf: id => id === 'west' ? west : tokyo, floorAt: cityFloor, heightAt: landAt });
        const left = r.leftAt(); if (left) { spawn.x = left[0]; spawn.z = left[1]; }
        park = m.installPark({ THREE, CANNON, scene, physicsWorld, profile, material: rails.material, sunVector, sunLight, bodyCap, sky, state, audio, rides, crowd: people });
        PLACES.teleports.push({ id: 'PARK', label: park.label, x: park.spawn[0], z: park.spawn[1], h: park.spawn[2], icon: park.icon });
        drawLand.park(park.map);
    }).catch(e => console.error('park', e));
    const landFloor = DESERT ? desertAt : woodedAt, parkAt = (x, z, yRef) => PARK.holds(x, z) ? PARK.floorAt(x, z, yRef) : landFloor(x, z, yRef);
    const cityFloor = PARK ? parkAt : landFloor, shoreFloor = (x, z, yRef) => {
        const a = cityFloor(x, z, yRef), b = shores.floorAt(x, z, yRef);
        if (a === null || b === null) return a ?? b;
        const top = yRef === yRef && yRef !== undefined ? yRef + 0.6 : Infinity;
        return a <= top && b <= top ? Math.max(a, b) : a <= top ? a : b <= top ? b : Math.min(a, b);
    };
    const d2 = (t, x, z) => (x - t.hub[0]) ** 2 + (z - t.hub[1]) ** 2;
    function loadTown(t) {
        const r = { t, town: null, dead: false };
        resident.set(t.id, r);
        r.ready = Promise.all([townModule || (townModule = import('./town.js')), import('./towns/' + t.id + '.js')]).then(([m, d]) => {
            if (r.dead) return;
            const def = { ...(d.TOWN || d.CAPESIDE), hub: t.hub };
            // T-032 MD (TB): ?townfx=<n> (town.js bit mask) replaces the profile default for phone A/B tests.
            r.town = m.installTown({ THREE, CANNON, scene, physicsWorld, def, roads: NET_EAST.roads, heightAt, waterAt: water.waterAt,
                profile, material: rails.material, sunVector, sunLight, laneMaterial: () => scene.getObjectByName('W2 road lane')?.material,
                bodyCap, ...(m.townFx ? { fx: m.townFx(profile, townFxFlag) } : {}) });
            if (lastRenderer) r.town.attach(lastRenderer, camera);
        });
        return r.ready;
    }
    function evict(r) {
        r.dead = true;
        if (r.town) r.town.dispose();
        resident.delete(r.t.id);
    }
    // Towns within reach of the player or the car get an instance, nearest first (no allocation
    // unless a town is added or evicted).
    function townsAt(x, z, u = x, v = z) {
        for (const t of TOWNS) {
            if (resident.has(t.id)) continue;
            const d = Math.min(d2(t, x, z), d2(t, u, v));
            if (d >= UNLOAD2) continue;
            if (resident.size >= MAX_TOWNS) {
                let far = null, fd = d;
                for (const r of resident.values()) { const e = Math.min(d2(r.t, x, z), d2(r.t, u, v)); if (e > fd) { fd = e; far = r; } }
                if (!far) continue;
                evict(far);
            }
            loadTown(t);
        }
    }
    function updateTowns(x, z, u, v, force, dt = 0) {
        townsAt(x, z, u, v);
        for (const r of resident.values()) if (r.town) force ? r.town.prime(x, z) : r.town.update(x, z, u, v);
        if (cbd) cbd.update(x, z, u, v, force, dt);
        // While downtown or its blocks are being built the old town waits its turn, unless it is near.
        if (old) old.update(x, z, u, v, force, dt, !!cbd && cbd.state !== 'idle' && !cbd.settled);
        if (uptown) uptown.update(x, z, u, v, force, dt, !!cbd && cbd.state !== 'idle' && !cbd.settled || !!old && old.state === 'loading');
        if (bay) bay.update(x, z, u, v, force, dt);
        if (resort) resort.update(x, z, u, v, force, dt);
        if (tokyo) tokyo.update(x, z, u, v, force, dt);
        if (west) west.update(x, z, u, v, force, dt);
        if (east) east.update(x, z, u, v, force, dt);
        if (forest) forest.update(x, z, u, v, force, dt);
        if (north) north.update(x, z, u, v, force);
        if (hill) hill.update(x, z, u, v, force, dt);
        if (desert) desert.update(x, z, u, v, force, dt);
        if (park) park.update(x, z, u, v, force, dt);
        if (shores) shores.update(x, z, u, v, force, dt);
        if (people && !force) people.update(x, z, u, v, dt);
    }
    // The resident town nearest the player (tests and the debug handle).
    function nearestTown() {
        let best = null, bd = Infinity;
        const p = player.position;
        for (const r of resident.values()) if (r.town) { const d = d2(r.t, p.x, p.z); if (d < bd) { bd = d; best = r.town; } }
        return best;
    }
    const cityLanding = BAY && RIVER_PLAN ? (x, z) => RIVER_PLAN.landing(x, z) || BAY.landing(x, z) : (BAY || RIVER_PLAN) && (BAY || RIVER_PLAN).landing;
    const coastLanding = RESORT ? (x, z) => RESORT.landing(x, z) || cityLanding && cityLanding(x, z) : cityLanding;
    const eastLanding = TOKYO ? (x, z) => TOKYO.landing(x, z) || coastLanding && coastLanding(x, z) : coastLanding;
    const westLanding = WEST ? (x, z) => WEST.landing(x, z) || eastLanding && eastLanding(x, z) : eastLanding;
    const woodLanding = FOREST ? (x, z) => FOREST.landing(x, z) || westLanding && westLanding(x, z) : westLanding;
    const northLanding = NORTH ? (x, z) => NORTH.landing(x, z) || woodLanding && woodLanding(x, z) : woodLanding;
    const palmLanding = EAST ? (x, z) => EAST.landing(x, z) || northLanding && northLanding(x, z) : northLanding, hillLanding = HILL ? (x, z) => HILL.landing(x, z) || palmLanding && palmLanding(x, z) : palmLanding, dustLanding = DESERT ? (x, z) => DESERT.landing(x, z) || hillLanding && hillLanding(x, z) : hillLanding, landing = PARK ? (x, z) => PARK.landing(x, z) || dustLanding && dustLanding(x, z) : dustLanding;
    const swim = installSwim({ THREE, CANNON, scene, physicsWorld, heightAt: landAt, waterAt, inLand, state,
        player, showBanner, onRecover: (x, z) => chunks.prime(x, z), lagoonCurrent: RIVER_PLAN ? RIVER_PLAN.current : waterModule.lagoonCurrent, landing });
    const before = scene.onBeforeRender;
    scene.onBeforeRender = function(renderer, scene, view, target) {
        before.call(this, renderer, scene, view, target);
        roads.update(view.position.x, view.position.z);
        if (!camera || view !== camera) return;
        // T-032 MD: road layers drop their CPU copies after upload; rebuild them on a context restore.
        if (rides && renderer !== lastRenderer && renderer.domElement) renderer.domElement.addEventListener('webglcontextlost', () => rides.lost());
        if (renderer !== lastRenderer && renderer.domElement && roads.restore)
            renderer.domElement.addEventListener('webglcontextrestored', () => { roads.restore(); for (const r of resident.values()) r.town?.dispose(); cbd?.dispose(); old?.dispose(); uptown?.dispose(); bay?.dispose(); resort?.dispose(); tokyo?.dispose(); west?.dispose(); east?.dispose(); forest?.dispose(); north?.dispose(); hill?.dispose(); desert?.dispose(); park?.dispose(); shores?.dispose(); people?.close(); });
        lastRenderer = renderer;
        if (diagWanted) {
            diagWanted = false;
            installFrameDiag({ renderer, scene, camera, state, profile, townOf: nearestTown }).catch(e => console.warn('diag unavailable', e));
        }
        for (const r of resident.values()) if (r.town) r.town.attach(renderer, camera);
        const driving = state.mode === 'CAR';
        const focus = driving ? state.currentVehicle.chassisBody.position : player.position;
        const y = landAt(focus.x, focus.z);
        if (sunLight && sunVector) {
            sunLight.target.position.y = y;
            sunLight.position.y = y + 175 * Math.max(.35, sunVector.y);
            sunLight.updateMatrixWorld();
            sunLight.target.updateMatrixWorld();
        }
        // Who rides (T-060) sees from his seat: nothing of the land or the houses moves that camera.
        const seated = rides ? rides.view(renderer) : false, cockpit = seated || driving && state.cameraMode >= 2;
        if (!cockpit) {
            const p = camera.position;
            if (cbd) cbd.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            if (old) old.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            if (uptown) uptown.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            if (bay) bay.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            if (resort) resort.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            if (tokyo) tokyo.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            if (west) west.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            if (east) east.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            if (north) north.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            if (hill) hill.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            if (desert) desert.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            if (park) park.clampCamera(p, focus.x, focus.y + (driving ? 1.1 : 1.55), focus.z);
            p.y = Math.max(p.y, landAt(p.x,p.z) + .6);
            // The land behind a quay wall is hollow: the camera stays above the walk, not above the terrain.
            if (RIVER_PLAN && p.y < 3) { const f = floorAt(p.x, p.z); if (f !== null) p.y = Math.max(p.y, f + .5); }
            if (OLD_PLAN) { const f = OLD_PLAN.floorAt(p.x, p.z); if (f !== null) p.y = Math.max(p.y, f + 0.5); }
            if (UPTOWN) { const f = UPTOWN.floorAt(p.x, p.z, Math.max(p.y, focus.y - 1)); if (f !== null) p.y = Math.max(p.y, f + 0.5); }
            if (BAY) { const f = BAY.floorAt(p.x, p.z, Math.max(p.y, focus.y - 1)); if (f !== null && f < focus.y + 2.5) p.y = Math.max(p.y, f + 0.5); }
            if (TOKYO) { const f = TOKYO.floorAt(p.x, p.z, Math.max(p.y, focus.y - 1)); if (f !== null && f < focus.y + 2.5) p.y = Math.max(p.y, f + 0.5); }
            if (WEST) { const f = WEST.floorAt(p.x, p.z, Math.max(p.y, focus.y - 1)); if (f !== null && f < focus.y + 2.5) p.y = Math.max(p.y, f + 0.5); }
            if (EAST) { const f = EAST.floorAt(p.x, p.z, Math.max(p.y, focus.y - 1)); if (f !== null && f < focus.y + 2.5) p.y = Math.max(p.y, f + 0.5); }
            if (HILL) { const f = HILL.floorAt(p.x, p.z, Math.max(p.y, focus.y - 1)); if (f !== null && f < focus.y + 2.5) p.y = Math.max(p.y, f + 0.5); }
            if (DESERT) { const f = DESERT.floorAt(p.x, p.z, Math.max(p.y, focus.y - 1)); if (f !== null && f < focus.y + 2.5) p.y = Math.max(p.y, f + 0.5); }
            if (PARK) { const f = PARK.floorAt(p.x, p.z, Math.max(p.y, focus.y - 1)); if (f !== null && f < focus.y + 2.5) p.y = Math.max(p.y, f + 0.5); }
            if (FOREST) { const f = FOREST.floorAt(p.x, p.z, Math.max(p.y, focus.y - 1)); if (f !== null && f < focus.y + 2.5) p.y = Math.max(p.y, f + 0.5); }
            if (rides) rides.cabin(hill && hill.ride);
            camera.updateMatrixWorld(true);
        }
        if (cbd) cbd.attach(renderer, camera);
        if (old) old.attach(renderer, camera);
        if (uptown) uptown.attach(renderer, camera);
        if (bay) bay.attach(renderer, camera);
        if (resort) resort.attach(renderer, camera);
        if (tokyo) tokyo.attach(renderer, camera);
        if (west) west.attach(renderer, camera);
        if (east) east.attach(renderer, camera);
        if (forest) forest.attach(renderer, camera);
        if (north) north.attach(renderer, camera);
        if (hill) hill.attach(renderer, camera);
        if (desert) desert.attach(renderer, camera);
        if (park) park.attach(renderer, camera);
        if (shores) shores.attach(renderer, camera);
        if (people) people.attach(renderer, camera);
        swim.underwater(camera.position, cockpit);
        if (sky) sky.render(renderer, target, cbd, resident);
    };
    const sleeping = new Set();
    const radius2 = chunks.load ** 2;
    let updateMs = 0;
    // T-032 TB3: a rotation or window change during the long World 2 load fired 'resize' before the game
    // attached its listener, leaving the canvas at the old size (phone: the 3D view filled the left half).
    // Once a second, if the canvas CSS size differs from the window, fire the game's own resize handler.
    let fitClock = 0;
    function fitCanvas(dt) {
        if ((fitClock += dt) < 1) return;
        fitClock = 0;
        const c = renderer_canvas || (renderer_canvas = document.getElementById('game-canvas'));
        if (c && (c.clientWidth !== innerWidth || c.clientHeight !== innerHeight)) window.dispatchEvent(new Event('resize'));
    }
    let renderer_canvas = null;
    function update(x, z, dt) {
        fitCanvas(dt);
        const t = performance.now();
        if (sky) sky.follow();
        const driving = state.mode === 'CAR';
        const focus = driving ? state.currentVehicle.chassisBody : player;
        // The mountain swimmer boundary crosses the viaduct. Never project a
        // vehicle on the deck sideways onto the shore.
        const aloft = rides !== null && (rides.on !== null && rides.phase !== 'in' || rides.aloft);      // on a ride: the body goes with the seat
        const onBridge = aloft || RESORT?.highway && RESORT.onHighway(focus.position);
        if (!onBridge && (!HILL || !HILL.hold(focus, offshore)) && (!RESORT || !RESORT.hold(focus, offshore)) && (!WEST || !WEST.hold(focus, offshore)) && (!NORTH || !NORTH.hold(focus, offshore))) limit(focus, heightAt, driving ? 0.17 : 1.22);
        // S2c-4: water depth rules on the focus body before the step (may move a recovered car).
        if (!aloft) swim.update(dt, driving);
        x = focus.position.x;
        z = focus.position.z;
        rails.focus = focus;
        rails.update(player.position.x, player.position.z, x, z);
        updateTowns(player.position.x, player.position.z, x, z, false, dt);
        if (rides) { wheels.tick(dt); rides.update(dt); }
        // Record ownership before S1 sleeps distant bodies. Never unpark the driver.
        for (const body of physicsWorld.bodies) {
            if (body.type !== CANNON.Body.DYNAMIC) continue;
            if (driving && body === player) { sleeping.delete(body); continue; }
            const p = body.position;
            if ((p.x - x) ** 2 + (p.z - z) ** 2 > radius2) {
                if (body.sleepState !== CANNON.Body.SLEEPING) sleeping.add(body);
            } else if (sleeping.delete(body)) body.wakeUp();
        }
        // An index.html cached before S2b passes no camera; follow the focus instead (D-320).
        const eye = camera ? camera.position : focus.position;
        if (chunks.update(x, z)) visual.update(eye.x, eye.z, t);
        else { visual.stats.level = -1; visual.stats.ms = 0; }
        water.update(eye.x, eye.z, dt);
        updateMs = performance.now() - t;
    }
    function prime(x,z) {
        if (rides) rides.called();
        if (sky) sky.apply();
        chunks.prime(x,z);
        rails.prime(x,z,x,z);
        updateTowns(x, z, x, z, true);
        visual.prime(x,z);
        water.prime(x,z);
        swim.prime();
    }
    // With ?cbd=1: decks, then the quays, steps and piers of the river, then the old town, then the pavements of downtown.
    function floorAt(x, z, yRef) {
        const deck = deckAt(x, z, yRef);
        if (deck !== null || !cbd) return deck;
        if (!RIVER_PLAN) return cbd.floorAt(x, z);
        return (cbd.fleet && cbd.fleet.floorAt(x, z, yRef)) ?? UPTOWN?.floorAt(x, z, yRef) ?? RIVER_PLAN.floorAt(x, z, yRef) ?? OLD_PLAN?.floorAt(x, z) ?? cbd.floorAt(x, z);
    }
    // L2a-3b: lane/sidewalk graphs for L5 traffic, loaded on first use only.
    let graphs;
    const loadGraphs = () => graphs || (graphs = import('./graphs.js').then(m => m.buildGraphs()));
    let installMs;
    const ready = (flagTown ? (townsAt(spawn.x, spawn.z), resident.get(flagTown.id)?.ready || loadTown(flagTown)) : Promise.resolve()).then(() => cbdFlag ? loadCbd().then(() => OLD_PLAN && cbd ? loadOld() : undefined).then(() => UPTOWN && old ? loadUptown() : undefined) : undefined).then(() => BAY ? loadBay() : undefined).then(() => RESORT ? loadResort() : undefined).then(() => TOKYO ? loadTokyo() : undefined).then(() => WEST ? loadWest() : undefined).then(() => EAST ? loadEast() : undefined).then(() => FOREST ? loadForest() : undefined).then(() => NORTH ? loadNorth() : undefined).then(() => HILL ? loadHill() : undefined).then(() => DESERT ? loadDesert() : undefined).then(() => PARK ? loadPark() : undefined).then(() => {
        prime(spawn.x, spawn.z);
        installMs = performance.now() - installStart;
    });
    const extent = Math.max(...LAND.map(([x, z]) => Math.max(Math.abs(x - home.x), Math.abs(z - home.z))));
    slopeSuspension(CANNON, shores ? shoreFloor : cityFloor);
    return { ready, PLACES, deckHeightAt: shores ? shoreFloor : cityFloor, heightAt: landAt, waterAt, meshHeightAt: visual.meshHeightAt,
        prime, update, districtAt, drawLand, extent, bakeMs, get installMs() { return installMs; },
        sky, swim, rails, roads, get town() { return nearestTown(); }, TOWNS, get cbd() { return cbd; }, get bay() { return bay; }, get old() { return old; }, get uptown() { return uptown; }, get resort() { return resort; }, get tokyo() { return tokyo; }, get west() { return west; }, get east() { return east; }, get forest() { return forest; }, get north() { return north; }, get hill() { return hill; }, get desert() { return desert; }, desertPlaces: !!DUST, get park() { return park; }, get rides() { return rides; }, get wheels() { return wheels; }, get people() { return people; }, get shores() { return shores; }, footAt: people ? people.footAt : null,
        // L3-1: the resident instances (id -> town), one by id (null when it has none).
        get towns() { const m = new Map(); for (const [id, r] of resident) if (r.town) m.set(id, r.town); return m; },
        townOf: id => resident.get(id)?.town || null, townsReady: () => Promise.all([...resident.values()].map(r => r.ready)), townMap, graphs: loadGraphs, surfaceAt: visual.surfaceAt, normalAt: visual.normalAt, setTint: visual.setTint, rebuild: visual.stats,
        get chunks() { return chunks.active.size; },
        get tris() { return chunks.active.size * 512; },
        get updateMs() { return updateMs; } };
}
