// T-040: the kinds of building. f = family; p = what the builder of the family (homes.js, shops.js, tower.js) makes of it; cols =
// walls [wall, trim, accent], roofs = colours of the roof. One entry is one variant: no two have the same set of parts.
const VIC = [[0xe9d9a8, 0xfffaf0, 0x8a3b34], [0x7fa3b8, 0xffffff, 0x27445e], [0xd98f7a, 0xfff4e2, 0x5a2f3a], [0x9db58a, 0xfffbe8, 0x4a5f3c], [0xe7c3c6, 0xffffff, 0x8a4a62], [0xc9b7dc, 0xffffff, 0x57457c], [0xf2ead6, 0x5b7f86, 0xb5532f], [0x5f7f86, 0xf3e6c8, 0xc8963c], [0xe3a95a, 0xfff6e0, 0x7a3a22], [0xb9d3cf, 0xffffff, 0xc05a48], [0xa85a4a, 0xf4e3c4, 0x2f4a4a], [0xf4d9b0, 0x7a5a44, 0x2f6a68]];
const BUN = [[0xe6dcc3, 0xffffff, 0x3f6a5a], [0x8fa58c, 0xf6f0dc, 0x7a3a2c], [0xb98f62, 0xf4ead2, 0x35524e], [0xd9e0d8, 0xffffff, 0x2f5a78], [0x6f7f74, 0xf0e6cc, 0xb8642e], [0xe8c79a, 0xffffff, 0x8a3a34], [0xa7b8c2, 0xffffff, 0x9a4a38], [0xf0e6d2, 0x6a4a36, 0x2f5f5c], [0x9a6a4c, 0xf2e4c6, 0x2f4a3a], [0xcfc4a4, 0xffffff, 0x5a3f5a]];
const SPA = [[0xf6efe0, 0x8a5a3a, 0x2f6a78], [0xf0dcc0, 0x6f452e, 0x3f6a4c], [0xeccfae, 0x7a4a30, 0x9a3a2a], [0xf8e8dc, 0x5f3f2c, 0x2f5486], [0xe9bf9a, 0x6a3f2a, 0x24595c], [0xfbf6ec, 0x9a6844, 0xb4562e]], CLAY = [0xc4643c, 0xb8553a, 0xcf7a4a, 0xa84c34];
const APT = [[0xf0d8b8, 0xffffff, 0x2f8a8f], [0xa9d3cc, 0xffffff, 0xd8643e], [0xf3c6b4, 0xfffaf0, 0x3a6a8a], [0xe9e4d6, 0x5a6a70, 0xd89a2e], [0xf4e3a6, 0xffffff, 0xb8434a], [0xc9d6df, 0xffffff, 0x2f4f6a], [0xe6b49a, 0xfff3e2, 0x3f6f52]];
const COT = [[0xf4f7f4, 0x2f6f8f, 0xe06a4a], [0x9fcbd3, 0xffffff, 0xe3a83a], [0xf5d98a, 0xffffff, 0x2f7f86], [0xe9a08c, 0xffffff, 0x2f5a6e], [0xb8cfc0, 0xffffff, 0xb8483e], [0x8fa7b0, 0xf8f4e6, 0xd0603a], [0xd9c7a2, 0xffffff, 0x35687c]];
const SHO = [[0xe9dcc4, 0x4a5a5c, 0xc0472f], [0xa9573f, 0xf0e4cc, 0x24494a], [0xd8a25c, 0xfff6e2, 0x6a2f2a], [0x8fb2ab, 0xfff8e8, 0xb4432e], [0xf4ece0, 0x23323c, 0xe0a030], [0xc77f63, 0xf8ead0, 0x2f5568], [0xb9b2a2, 0x2f3236, 0x9a2f2f], [0xefc9b5, 0xffffff, 0x1f7f88]];
const WAR = [[0x9a4c38, 0xe6dcc6, 0x2f4a44], [0x7f4434, 0xd8ccb2, 0x37506a], [0xa8765a, 0xf0e8d4, 0x7a2f28], [0x8f9a92, 0xf2ead6, 0x9a3f2c], [0x5f7680, 0xe8e2d0, 0xc0702e]], TIM = [[0x8c4a38, 0xf0e6d0, 0x2f4a44], [0x6f8088, 0xf4ecd8, 0x9a3f2c], [0xa88a62, 0xf4ecd8, 0x35524e], [0x4f6a5c, 0xeee4cc, 0xb8642e]];
const MID = [[0xb0654a, 0xe6dac2, 0x2f4442], [0xe0cfae, 0xf6eeda, 0x5a3a2e], [0xc9a27a, 0xf4e8d0, 0x35484e], [0xd9d6cc, 0xffffff, 0x3a4650], [0x9a5442, 0xdccdb0, 0x2c3a40], [0xe8c9ac, 0xfff4e4, 0x6a3a30], [0xa9b2b0, 0xf0eee6, 0x34424a]];
const SLATE = [0x6a6f76, 0x7a6a5e, 0x5a6a62, 0x8a7a68, 0x5f5a66], ASPH = [0x8a7a68, 0x6a6e70, 0x9a6a54, 0x5f6f62, 0x7f7468], FLAT = [0xb8b0a2, 0x9a9890, 0xc8bfae];
const TOW = [[0x6f93ac, 0xd8dad6, 0x8a9aa2], [0xb8c4c6, 0xeceae2, 0x9aa4a8], [0x5f8a92, 0xe0dccf, 0x7f8f90], [0xc9a98a, 0xe9dcc6, 0xa8886a], [0x4a6a86, 0xc8ced2, 0x6a7a88], [0x8a7a72, 0xdfd3c2, 0x8a7a6a], [0xa9b9a9, 0xe6e4d8, 0x8a9a8c]];
export const KITS = [], FAMILY = {}, FAMILIES = ['vict', 'bung', 'span', 'apts', 'cott', 'shop', 'ware', 'mid', 'tower'], LOW = new Set(['vict', 'bung', 'span', 'apts', 'cott', 'shop', 'ware']);
const add = (f, cols, roofs, list) => { FAMILY[f] = []; for (const p of list) { FAMILY[f].push(KITS.length); KITS.push({ id: KITS.length, f, name: p.id, cols, roofs, p }); } };
// Houses on the hills: walls, bay, roof, stairs, garage.
add('vict', VIC, SLATE, [
    { id: 'queen anne gable', wall: 'clap', bay: 'angled', top: 'gable', gab: 'fish', vent: 'window', garage: 1, porch: 'gable', posts: 'turned', hood: 2, truss: 1 },
    { id: 'italianate', wall: 'clap', bay: 'angled', top: 'cornice', garage: 1, porch: 'flat', posts: 'round', hood: 2, big: 1 },
    { id: 'stick style', wall: 'clap', bay: 'square', top: 'gable', gab: 'stick', vent: 'round', garage: 0, porch: 'gable', posts: 'turned', hood: 1, truss: 2 },
    { id: 'corner turret', wall: 'clap', bay: 'round', top: 'turret', gab: 'fish', vent: 'round', garage: 0, porch: 'shed', posts: 'turned', hood: 1 },
    { id: 'mansard', wall: 'clap', bay: 'square', top: 'mansard', garage: 1, porch: 'flat', posts: 'round', hood: 2 },
    { id: 'edwardian pair', wall: 'clap', bay: 'round', bays: 2, top: 'cornice', garage: 1, porch: 'recess', posts: 'round', hood: 0, min: 7.7 },
    { id: 'narrow gable', wall: 'fish', bay: 'none', top: 'gable', gab: 'clap', vent: 'window', garage: 0, porch: 'full', posts: 'turned', hood: 2, truss: 1, max: 7.4 },
    { id: 'marina', wall: 'stucco', bay: 'round', top: 'tilecap', garage: 1, porch: 'recess', posts: 'round', hood: 0, arch: 1 },
    { id: 'gable with balcony', wall: 'clap', bay: 'square', bayFrom: 1, top: 'gable', gab: 'fish', vent: 'round', garage: 1, porch: 'flat', posts: 'turned', hood: 1, balcony: 1 },
    { id: 'mission front', wall: 'stucco', bay: 'angled', top: 'mission', garage: 1, porch: 'recess', posts: 'round', hood: 0, arch: 1 },
    { id: 'shingle style', wall: 'shake', bay: 'angled', top: 'gable', gab: 'shake', vent: 'window', garage: 1, porch: 'shed', posts: 'square', hood: 1 },
    { id: 'steep cross gable', wall: 'clap', bay: 'angled', top: 'cross', gab: 'fish', vent: 'round', garage: 0, porch: 'gable', posts: 'turned', hood: 1, truss: 1 },
    { id: 'stepped parapet', wall: 'brick', bay: 'square', top: 'stepped', garage: 1, porch: 'flat', posts: 'round', hood: 0 }]);
// Bungalows: roof, porch, posts.
add('bung', BUN, ASPH, [
    { id: 'craftsman front gable', wall: 'clap', roof: 'front', porch: 'half', posts: 'pier', gab: 'shake', truss: 2, knees: 1, vent: 'louvre', base: 'stone' },
    { id: 'craftsman side gable', wall: 'shake', roof: 'side', porch: 'full', posts: 'pier', dormer: 1, base: 'brick' },
    { id: 'double gable', wall: 'clap', roof: 'front', porch: 'gable', posts: 'pier', gab: 'clap', truss: 1, knees: 1, vent: 'louvre', base: 'brick' },
    { id: 'hipped cottage', wall: 'clap', roof: 'hip', porch: 'entry', posts: 'round', chimney: 1 },
    { id: 'airplane bungalow', wall: 'clap', roof: 'side', porch: 'full', posts: 'square', upper: 1, knees: 1 },
    { id: 'stucco ranch', wall: 'stucco', roof: 'sidelow', porch: 'entry', posts: 'square', chimney: 1, shut: 1, picture: 1 },
    { id: 'storybook', wall: 'stucco', roof: 'steep', porch: 'none', archDoor: 1, chimney: 2, gab: 'stick', vent: 'round' },
    { id: 'l plan ranch', wall: 'clap', roof: 'ell', porch: 'ell', posts: 'turned', shut: 1, picture: 1, chimney: 1, gab: 'clap', vent: 'louvre' },
    { id: 'shingled wide porch', wall: 'shake', roof: 'hip', porch: 'full', posts: 'square', dormer: 1, base: 'stone' },
    { id: 'clipped colonial', wall: 'clap', roof: 'side', porch: 'entry', posts: 'round', shut: 1, dormer: 2, chimney: 1 },
    { id: 'atomic ranch', wall: 'board', roof: 'butterfly', porch: 'shed', posts: 'square', picture: 2, chimney: 1 }]);
add('span', SPA, CLAY, [
    { id: 'villa with arcade', roof: 'hip', wing: 1, arcade: 3, balcony: 1 },
    { id: 'villa with tower', roof: 'gable', wing: 1, tower: 1, arcade: 2 },
    { id: 'monterey', roof: 'gable', wing: 0, gallery: 1 },
    { id: 'low hacienda', roof: 'gable', wing: 2, arcade: 4, low: 1 },
    { id: 'mission villa', roof: 'mission', wing: 1, arcade: 2, balcony: 1 },
    { id: 'andalusian', roof: 'hip', wing: 1, turret: 1, arcade: 2, balcony: 1 },
    { id: 'loggia above', roof: 'hip', wing: 0, loggia: 1, balcony: 0 },
    { id: 'terraced villa', roof: 'hip', wing: 2, arcade: 3, terrace: 1 }]);
add('apts', APT, FLAT, [
    { id: 'dingbat', form: 'dingbat', roof: 'flat', n: 2 }, { id: 'dingbat with fins', form: 'dingbat', roof: 'butterfly', n: 3, fins: 1 },
    { id: 'gallery court', form: 'gallery', roof: 'flat', n: 2 }, { id: 'spanish court', form: 'gallery', roof: 'tilecap', n: 2, arch: 1 },
    { id: 'balconies', form: 'balconies', roof: 'flat', n: 3 }, { id: 'streamline', form: 'streamline', roof: 'flat', n: 2 },
    { id: 'walk up with fire escape', form: 'walkup', roof: 'cornice', n: 3, wall: 'brick' }, { id: 'garden court', form: 'balconies', roof: 'hip', n: 2, court: 1 },
    { id: 'motel of two floors', form: 'motel', roof: 'flat', n: 2, sign: 1 }, { id: 'motel with office', form: 'motel', roof: 'butterfly', n: 1, sign: 1, office: 1 }]);
add('cott', COT, ASPH, [
    { id: 'gable with deck', roof: 'front', deck: 1, rail: 1 }, { id: 'on stilts', roof: 'front', deck: 1, stilts: 1, rail: 1, vent: 'round' }, { id: 'shed roof', roof: 'shed', deck: 1, big: 1 },
    { id: 'saltbox', roof: 'side', deck: 1, porch: 1 }, { id: 'boathouse', roof: 'front', deck: 0, boat: 1, vent: 'louvre' }, { id: 'widow walk', roof: 'hip', deck: 1, walk: 1, rail: 1 }, { id: 'two floors', roof: 'front', deck: 1, upper: 1, rail: 1, vent: 'window' }]);
add('shop', SHO, FLAT, [
    { id: 'stepped parapet shop', wall: 'brick', top: 'stepped', n: 1, awning: 1 }, { id: 'cornice shop', wall: 'stucco', top: 'cornice', n: 2, awning: 0, blade: 1 }, { id: 'deco fin', wall: 'stucco', top: 'fin', n: 1, blade: 0, deco: 1 },
    { id: 'spanish arcade shops', wall: 'stucco', top: 'tilecap', n: 1, arcade: 1 }, { id: 'brick block', wall: 'brick', top: 'cornice', n: 3, awning: 1, escape: 1 }, { id: 'false front', wall: 'clap', top: 'false', n: 1, awning: 0, porch: 1 },
    { id: 'bay above shop', wall: 'clap', top: 'cornice', n: 2, bay: 1, awning: 1 }, { id: 'roof sign shop', wall: 'stucco', top: 'board', n: 1, awning: 1 }, { id: 'mission shop', wall: 'stucco', top: 'mission', n: 1, awning: 1 },
    { id: 'theater', wall: 'stucco', top: 'fin', n: 2, marquee: 1, deco: 1, min: 10 }, { id: 'round corner', wall: 'stucco', top: 'stream', n: 1, blade: 1 }]);
add('ware', WAR, ASPH, [
    { id: 'brick gable warehouse', wall: 'brick', roof: 'gable', arch: 1 }, { id: 'timber gable warehouse', wall: 'clap', roof: 'gable', loft: 1 }, { id: 'sawtooth cannery', wall: 'brick', roof: 'saw' },
    { id: 'monitor shed', wall: 'clap', roof: 'monitor' }, { id: 'stepped brick store', wall: 'brick', roof: 'stepped', arch: 1, n: 2 }]);
add('mid', MID, FLAT, [
    { id: 'brick hotel', wall: 'brick', win: 0, top: 'cornice', escape: 1, sign: 1 }, { id: 'terracotta office', wall: 'stucco', win: 1, top: 'cornice', piers: 1 }, { id: 'bay front flats', wall: 'stucco', win: 0, top: 'cornice', bays: 1 },
    { id: 'deco block', wall: 'stucco', win: 2, top: 'fin', piers: 1 }, { id: 'ribbon office', wall: 'stucco', win: 3, top: 'flat', slabs: 1 }, { id: 'loft', wall: 'brick', win: 3, top: 'tank', piers: 1 }, { id: 'balcony flats', wall: 'stucco', win: 0, top: 'terrace', balcony: 1 }]);
add('tower', TOW, FLAT, ['spire', 'setback', 'crown', 'faceted', 'twin', 'cylinder', 'slab', 'slant', 'bundle', 'braced', 'terraced', 'lantern', 'fins', 'mansard', 'stack', 'sail'].map((id, i) => ({ id, form: i, skin: [5, 5, 1, 0, 2, 0, 2, 1, 1, 3, 5, 1, 0, 5, 2, 0][i], stone: [1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 0][i] })));
