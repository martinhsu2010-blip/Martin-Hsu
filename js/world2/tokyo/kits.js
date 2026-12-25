// T-039: the kits: every entry is one way to build a house, with its own wall, windows, front, ground floor and roofs.
// wall: material; tile: decimetres; win: painted pattern of far and middle distance, w = [half width, foot, head] of the real
// openings in parts of a bay and storey; bay, fh, g: metres of a bay, a storey, the ground floor; front: what stands out.
import { L, S } from './paint.js';
import { BAY, STOREY } from './geo.js';
const C = { P: L.PLASTER, C: L.CONCRETE, T: L.CERAMIC, B: L.BRICK, W: L.TIMBER, S: L.STONE, M: L.SHUTTER };
const W = { [S.SASH]: [0.33, 0.30, 0.80], [S.BALCONY]: [0.42, 0.04, 0.82], [S.RIBBON]: [0.47, 0.30, 0.80], [S.SQUARE]: [0.24, 0.36, 0.76], [S.TALL]: [0.27, 0.08, 0.86], [S.GRID]: [0.43, 0.14, 0.88], [S.LATTICE]: [0.37, 0.26, 0.82], [S.SHOJI]: [0.44, 0.08, 0.82], [S.LOUVRE]: [0.42, 0.18, 0.84], [S.GALLERY]: [0.5, 0.0, 0.86], [S.PAIR]: [0.38, 0.26, 0.82] };
export const FAMILIES = ['neon', 'electric', 'mid', 'old', 'low', 'ware', 'tower'];
export const KITS = [], FAMILY = { neon: [], electric: [], mid: [], old: [], low: [], ware: [], tower: [] };
const add = (fams, name, wall, win, bay, fh, g, front, ground, roofs, cols, more = {}) => { const id = KITS.length; KITS.push({ id, name, wall: C[wall], win, w: W[win], bay: BAY(bay), fh: STOREY(fh), g, front, ground, roofs, cols, tile: wall === 'T' ? 16 : wall === 'B' ? 20 : 26, ...more }); for (const f of fams.split(' ')) FAMILY[f].push(id); };
const LIGHT = [0xe9e4d8, 0xd9d6cf, 0xf1efe8, 0xcfd6d6, 0xe3d3bd], WARM = [0xb9785a, 0xc99a74, 0xa86a52, 0xd8b48a, 0x8f5a48], COOL = [0x8fa3ad, 0x6f8792, 0xa9b8ba, 0x5c6f7c, 0xc3cfd0], DARK = [0x4a4d52, 0x3a3f46, 0x5d5a57, 0x2f3338, 0x6b625a], POP = [0xc85a4a, 0xe0a640, 0x4a8f96, 0x7a5a94, 0xd87a94, 0x5a8a5c];
// ---- narrow houses of the bright streets
add('neon', 'pencil', 'T', S.SASH, 2.4, 3.1, 3.7, 'flat', 'shop', ['tank', 'board', 'plant'], LIGHT, { blade: 2, stair: 'side' });
add('neon electric', 'zigzag stair', 'P', S.PAIR, 2.6, 3.0, 3.6, 'stair', 'shop', ['tank', 'shed', 'board'], LIGHT, { blade: 3 });
add('neon', 'snack tower', 'T', S.RIBBON, 2.6, 3.1, 3.6, 'signs', 'bar', ['board', 'plant'], DARK, { blade: 4 });
add('neon electric', 'glass slot', 'C', S.GRID, 2.0, 3.3, 3.9, 'fins', 'shop', ['plant', 'terrace'], DARK, { blade: 2 });
add('neon', 'terrace step', 'P', S.BALCONY, 2.9, 3.0, 3.6, 'step', 'shop', ['terrace', 'garden'], WARM, { blade: 2 });
add('neon', 'red tile', 'T', S.SQUARE, 1.9, 3.0, 3.6, 'sills', 'bar', ['tank', 'plant', 'shed'], WARM, { blade: 3 });
add('neon electric', 'net front', 'C', S.RIBBON, 2.4, 3.2, 3.8, 'mesh', 'shop', ['plant', 'board'], COOL, { blade: 2 });
add('neon', 'bay window', 'P', S.PAIR, 2.8, 3.1, 3.7, 'bays', 'shop', ['shed', 'garden'], POP, { blade: 2 });
add('neon', 'karaoke box', 'T', S.LOUVRE, 2.4, 3.2, 3.8, 'panel', 'bar', ['board', 'plant'], POP, { blade: 3, big: 1 });
add('neon electric', 'capsule', 'P', S.SQUARE, 2.4, 2.8, 3.6, 'pods', 'shop', ['tank', 'plant'], LIGHT, { blade: 1 });
add('neon', 'izakaya stack', 'W', S.SHOJI, 2.4, 2.9, 3.2, 'eaves', 'noren', ['pitched', 'shed'], [0x9a7350, 0x7a5638, 0xb08a60], { blade: 2, lantern: 1 });
add('neon', 'old brick loft', 'B', S.TALL, 2.3, 3.4, 3.9, 'cornice', 'shop', ['tank', 'terrace'], [0xb06a50, 0x96523c, 0xc4805e, 0x7a4a3c], { blade: 1 });
add('neon electric', 'pachinko front', 'P', S.LOUVRE, 3.0, 3.4, 4.2, 'marquee', 'wide', ['board', 'plant'], POP, { blade: 2, big: 1, min: 9.5 });
add('neon', 'round corner', 'T', S.RIBBON, 2.6, 3.1, 3.7, 'round', 'shop', ['tank', 'garden'], LIGHT, { blade: 2 });
// ---- electric town
add('electric', 'parts tower', 'P', S.RIBBON, 2.8, 3.2, 4.0, 'signs', 'wide', ['board', 'plant'], LIGHT, { blade: 3, big: 1 });
add('electric', 'anime megastore', 'T', S.LOUVRE, 3.2, 3.6, 4.4, 'panel', 'wide', ['board', 'terrace'], POP, { blade: 2, big: 2, min: 10 });
add('electric', 'radio hall', 'C', S.GRID, 2.6, 3.4, 4.0, 'grid', 'wide', ['mast', 'plant'], COOL, { blade: 2 });
add('electric neon', 'duct wall', 'C', S.SASH, 2.6, 3.0, 3.7, 'ducts', 'shop', ['plant', 'tank'], DARK, { blade: 2 });
// ---- middle-sized blocks: offices, flats, hotels, department stores
add('mid', 'balcony flats', 'T', S.BALCONY, 3.4, 2.9, 3.6, 'balcony', 'lobby', ['tank', 'plant'], WARM, { ac: 1 });
add('mid', 'gallery flats', 'P', S.GALLERY, 3.2, 2.85, 3.4, 'gallery', 'garage', ['tank', 'shed'], LIGHT, { ac: 1 });
add('mid', 'band office', 'C', S.RIBBON, 3.0, 3.6, 4.4, 'bands', 'lobby', ['plant', 'mast'], COOL);
add('mid', 'grid office', 'S', S.GRID, 3.0, 3.6, 4.6, 'grid', 'lobby', ['plant', 'penthouse'], LIGHT);
add('mid', 'fin office', 'C', S.GRID, 2.4, 3.6, 4.6, 'fins', 'shop', ['plant', 'terrace'], DARK);
add('mid', 'stone hotel', 'S', S.TALL, 2.8, 3.3, 5.0, 'cornice', 'hotel', ['penthouse', 'garden'], [0xd8cbb2, 0xc8b89a, 0xe0d8c8, 0xb8a488]);
add('mid', 'step flats', 'P', S.BALCONY, 3.4, 3.0, 3.8, 'step', 'shop', ['garden', 'terrace'], LIGHT);
add('mid', 'department store', 'T', S.LOUVRE, 3.6, 4.0, 5.0, 'panel', 'wide', ['garden', 'board'], [0xf0ece2, 0xe2dccd, 0xd8c8a8], { big: 1 });
add('mid', 'brick flats', 'B', S.SASH, 2.8, 3.0, 3.8, 'sills', 'shop', ['tank', 'shed'], [0xa8604a, 0x8a4a3a, 0xc08a68, 0x6e5148]);
add('mid', 'wave balconies', 'P', S.BALCONY, 3.2, 3.1, 4.2, 'wave', 'lobby', ['terrace', 'garden'], LIGHT);
add('mid', 'dark lattice', 'C', S.PAIR, 2.6, 3.3, 4.2, 'mesh', 'lobby', ['terrace', 'plant'], DARK);
add('mid', 'lilong block', 'B', S.TALL, 2.6, 3.4, 4.2, 'arches', 'shop', ['pitched', 'mansard'], [0xa85a44, 0x6f6f72, 0xc09a78]);
add('mid neon', 'green front', 'C', S.SASH, 2.8, 3.2, 3.9, 'plants', 'shop', ['garden', 'terrace'], LIGHT);
add('mid', 'deco bank', 'S', S.TALL, 3.0, 3.7, 5.2, 'piers', 'lobby', ['crown', 'penthouse'], [0xcdbf9f, 0xb9a684, 0xdcd3bf]);
// ---- grey brick and curved roofs
const GREY = [0xa9aaa8, 0x949796, 0xbcbab4, 0x868a8a], RED = [0x9c3a2c, 0x8a2f26, 0xa64a34];
add('old', 'hutong row', 'B', S.LATTICE, 3.0, 3.0, 3.3, 'row', 'gate', ['curved', 'hung'], GREY);
add('old', 'red gate house', 'B', S.LATTICE, 3.2, 3.1, 3.5, 'gate', 'gate', ['curved'], GREY, { lantern: 1 });
add('old', 'tea house', 'W', S.LATTICE, 2.6, 3.1, 3.4, 'veranda', 'tea', ['swept', 'curved'], RED, { lantern: 1 });
add('old', 'medicine shop', 'W', S.LATTICE, 2.8, 3.2, 3.6, 'shopfront', 'tea', ['curved', 'swept'], [0x6a4430, 0x57382a, 0x7c5238], { lantern: 1 });
add('old', 'grey lane house', 'B', S.SQUARE, 2.6, 3.0, 3.2, 'plain', 'gate', ['hung', 'flatparapet'], GREY);
add('old', 'machiya', 'W', S.SHOJI, 2.4, 2.9, 3.1, 'lattice', 'noren', ['tiled', 'hung'], [0x4c372a, 0x5e4433, 0x3b2c24], { lantern: 1 });
add('old', 'kura storehouse', 'P', S.SQUARE, 3.4, 3.2, 3.4, 'kura', 'gate', ['tiled'], [0xf2f0ea, 0xe8e4da]);
add('old', 'painted gallery', 'W', S.LATTICE, 2.8, 3.1, 3.4, 'veranda', 'gate', ['swept', 'pavilion'], RED);
add('old', 'dumpling house', 'B', S.LATTICE, 2.8, 3.0, 3.3, 'awning', 'noren', ['curved', 'hung'], GREY, { lantern: 1 });
add('old', 'shikumen', 'B', S.PAIR, 2.8, 3.2, 3.6, 'stonegate', 'gate', ['hung', 'tiled'], [0x9a5b48, 0x8b8c8a, 0xa87258]);
// ---- houses with gardens
add('low', 'tiled home', 'P', S.SASH, 2.7, 2.8, 2.9, 'home', 'porch', ['tiled', 'hip'], [0xe8dfcb, 0xd8ccb4, 0xf0ebe0, 0xc9bfae]);
add('low', 'box home', 'P', S.PAIR, 2.8, 2.8, 2.9, 'cube', 'garage', ['flatparapet', 'terrace'], [0xf2f1ed, 0x4b4f55, 0xd6d2c8]);
add('low', 'timber home', 'W', S.SHOJI, 2.5, 2.8, 2.9, 'home', 'porch', ['tiled', 'hung'], [0x8a6546, 0x6b4c36, 0xa88660]);
add('low', 'gable home', 'C', S.SASH, 2.7, 2.8, 2.9, 'gable', 'garage', ['gable', 'hung'], [0xc9b79a, 0x9fb0b2, 0xd8a88a, 0xb8c0a4]);
add('low', 'corner shop home', 'P', S.SASH, 2.6, 2.8, 3.1, 'home', 'shop', ['hip', 'tiled'], [0xf0e2c4, 0xdcc8a4, 0xc8d4cc], { lantern: 1 });
add('low', 'walk-up flats', 'P', S.BALCONY, 3.0, 2.8, 2.9, 'walkup', 'porch', ['hip', 'gable'], LIGHT, { ac: 1 });
// ---- the harbour
add('ware', 'brick godown', 'B', S.SQUARE, 3.4, 4.0, 5.4, 'arches', 'gates', ['gable', 'saw'], [0x9c4f3c, 0x86422f, 0xb0674c]);
add('ware', 'steel shed', 'M', S.NONE, 4.0, 4.5, 6.0, 'plain', 'gates', ['barrel', 'gable'], [0x8fa6ae, 0xb8bcb4, 0x6f8a7c, 0xc4a468]);
add('ware', 'fish hall', 'C', S.LOUVRE, 3.6, 4.0, 5.6, 'canopy', 'gates', ['saw', 'barrel'], LIGHT);
add('ware', 'dock office', 'P', S.RIBBON, 3.0, 3.4, 4.2, 'bands', 'wide', ['mast', 'terrace'], COOL);
add('ware', 'loft studios', 'B', S.GRID, 3.4, 4.0, 5.0, 'grid', 'shop', ['saw', 'terrace'], [0x7c4a3c, 0x5e5a58, 0xa8705a]);
// ---- towers: form = the silhouette (tower.js), cols = tints of the glass
const GLASS = [0x5f8597, 0x4a7a86, 0x6c7f94, 0x3f5f78, 0x77949a, 0x8a8f94];
[['tapered', 0], ['twisted', 1], ['stepped', 5], ['twin bridge', 2], ['open crown', 0], ['lens', 1], ['diagrid', 3], ['sail', 0], ['stacked boxes', 1], ['pagoda tower', 5], ['media slab', 4], ['cylinder', 2], ['notched', 6], ['wedge', 0], ['gate tower', 1]].forEach(([form, skin], i) => add('tower', form, 'C', S.GRID, 3, 3.6, 9, form, 'podium', ['crown', 'mast'], i % 3 === 2 ? GLASS.slice(2) : GLASS, { form: i, skin }));
export const VARIANTS = KITS.length;
