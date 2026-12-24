// T-037: the house types of the cliff town and their colours. Read by the planner, the meshes and the checks.
// roof: gable (ridge along the street), front (gable to the street), hip, flat, vault, dome, step, shed, loggia, tower
// ground: shop, arch, door, arcade, vault, stair, gate; win: window kind; bal: share of windows with a balcony.
export const TYPES = [
    // pastel harbour
    { id: 'quayGable', zone: 'h', roof: 'front', ground: 'shop', win: 'tall', floors: [4, 5], w: [5.4, 6.8], bal: 0.30, band: 1, dormer: 0 },
    { id: 'quayDormer', zone: 'h', roof: 'gable', ground: 'shop', win: 'tall', floors: [4, 6], w: [6.6, 8.8], bal: 0.18, band: 1, dormer: 1 },
    { id: 'quayLoggia', zone: 'h', roof: 'loggia', ground: 'arcade', win: 'french', floors: [4, 5], w: [6.8, 8.8], bal: 0.12, band: 1, dormer: 0 },
    { id: 'quayBalcony', zone: 'h', roof: 'hip', ground: 'arch', win: 'french', floors: [4, 5], w: [6.2, 8.2], bal: 1.0, band: 0, dormer: 0 },
    { id: 'quayTerrace', zone: 'h', roof: 'flat', ground: 'shop', win: 'small', floors: [4, 5], w: [5.6, 7.4], bal: 0.35, band: 0, dormer: 0, pergola: 1 },
    // white cliff village
    { id: 'cube', zone: 'w', roof: 'flat', ground: 'door', win: 'deep', floors: [1, 2], w: [5.2, 7.6], bal: 0, band: 0 },
    { id: 'vault', zone: 'w', roof: 'vault', ground: 'arch', win: 'round', floors: [1, 2], w: [4.6, 6.4], bal: 0, band: 0 },
    { id: 'dome', zone: 'w', roof: 'dome', ground: 'door', win: 'deep', floors: [1, 2], w: [5.8, 7.6], bal: 0, band: 0 },
    { id: 'stepped', zone: 'w', roof: 'step', ground: 'stair', win: 'deep', floors: [2, 3], w: [6.2, 8.6], bal: 0.15, band: 0 },
    { id: 'pergola', zone: 'w', roof: 'flat', ground: 'arch', win: 'french', floors: [1, 2], w: [6.4, 8.8], bal: 0, band: 0, pergola: 1 },
    // red-tiled hill town
    { id: 'palazzo', zone: 'o', roof: 'hip', ground: 'arch', win: 'gothic', floors: [3, 5], w: [7.0, 9.2], bal: 0, band: 2, merlon: 1 },
    { id: 'brickGable', zone: 'o', roof: 'gable', ground: 'door', win: 'brick', floors: [3, 4], w: [5.4, 7.6], bal: 0.08, band: 1 },
    { id: 'towerHouse', zone: 'o', roof: 'tower', ground: 'door', win: 'slit', floors: [6, 8], w: [5.0, 5.8], bal: 0, band: 0 },
    { id: 'arcade', zone: 'o', roof: 'gable', ground: 'arcade', win: 'brick', floors: [3, 4], w: [7.0, 9.0], bal: 0.06, band: 1 },
    { id: 'jetty', zone: 'o', roof: 'front', ground: 'shop', win: 'small', floors: [3, 4], w: [5.4, 7.0], bal: 0.10, band: 0, jetty: 1 },
    // shared
    { id: 'shopHouse', zone: 's', roof: 'gable', ground: 'shop', win: 'tall', floors: [3, 4], w: [6.0, 8.0], bal: 0.12, band: 1 },
    { id: 'gateHouse', zone: 's', roof: 'hip', ground: 'gate', win: 'tall', floors: [3, 4], w: [6.6, 8.6], bal: 0.10, band: 1 },
    { id: 'lowShed', zone: 's', roof: 'shed', ground: 'shop', win: 'small', floors: [2, 2], w: [5.6, 8.0], bal: 0, band: 0 },
    { id: 'eavesHouse', zone: 's', roof: 'gable', ground: 'door', win: 'small', floors: [2, 4], w: [5.6, 7.6], bal: 0.16, band: 0, dormer: 1 }
];
export const WALLS = {
    h: [0xecc27c, 0xe3a67e, 0xeccd94, 0xd98f78, 0xf3e3bd, 0xe09a8a, 0xecb898, 0xe6c088, 0xcf7a68, 0xf3d6b4, 0xccd4b6, 0xe9b09a],
    w: [0xfbf9f3, 0xf7f3ea, 0xfdfcf8, 0xf3ece0, 0xf9f1e2],
    o: [0xd89c78, 0xdeaa82, 0xcf9270, 0xe4c092, 0xd6a07e, 0xe8cc9e, 0xc88c6c, 0xdeb288]
};
export const SHUTTERS = { h: [0x2f6b4f, 0x3f7f63, 0x2f5f7a, 0x7a3b2a, 0x4f7f8f, 0x6b7f3f], w: [0x1f63b5, 0x2a78c4, 0x1b4f98, 0x3b8fd0], o: [0x2f5d45, 0x5f3a26, 0x3c6a78, 0x6f7a4a, 0x7f4a30] };
export const DOORS = { h: [0x2f4f7a, 0x5a3322, 0x2f6b4f, 0x7a2f2a], w: [0x1f63b5, 0x2a78c4, 0x174a90], o: [0x5a3322, 0x44301f, 0x2f4f3f, 0x6b3a22] };
export const FLOOR = { h: 3.05, w: 3.0, o: 3.15, s: 3.05 }, GROUND = { h: 3.7, w: 3.0, o: 3.7, s: 3.6 };
// Invented shop names, each with the trade of js/world2/shops.js (T-036) that its room shows. A house holds the number
// of its name + 1; the plan gives no shop the trade of a neighbour.
export const TRADES = [['deli', 'Forno Nerina'], ['icecream', 'Gelo Limone'], ['restaurant', 'Osteria Onda'], ['cafe', 'Caffe Ventola'], ['restaurant', 'Da Mirtilla'], ['gallery', 'Terra Azzurra'], ['deli', 'Orto Piccolo'], ['bar', 'Cantina Selce'],
    ['florist', 'Fiori di Gesso'], ['books', 'Libreria Risacca'], ['fashion', 'Lino Bianco'], ['shoes', 'Cuoio Dorato'], ['cafe', 'Dolce Brina'], ['fashion', 'Sarta Celeste'], ['bar', 'Bar Ventaglio'], ['records', 'Dischi Marea'],
    ['deli', 'Olio Antico'], ['restaurant', 'Cacio Vecchio'], ['gallery', 'La Trottola'], ['florist', 'Erbe di Salvia'], ['icecream', 'Casa Limoncina'], ['jeweller', 'Corallo Fino'], ['shoes', 'Passo Lento'], ['books', 'Carta Marina']];
// Tables stand only where something is served.
export const SERVES = ['bar', 'cafe', 'restaurant', 'icecream', 'deli'];
