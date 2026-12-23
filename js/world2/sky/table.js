// T-034: what the World 2 sky and its light look like at every hour and in the five fixed weathers.
// Sky and cloud colours are written as they appear on the screen; scene() turns them into the scene
// value that the game's ACES tone mapping shows as that colour, so nothing in the sky can burn out.
// Light colours (sun, hemisphere) are ordinary sRGB hex values, as in index.html.

// Columns: zenith, middle (about 15 degrees up), horizon away from the sun, horizon under the sun,
// lit cloud, cloud shade, sun or moon light [colour, intensity], hemisphere [sky, ground, intensity],
// exposure, cumulus amount, high cloud amount, stars, moon, sun disc [colour, strength], halo.
// The hemisphere sky colour is also the colour the water mirrors (water.js reads it without the
// intensity), so at night it is dark with a high intensity.
const night = { z: 0x0b1738, m: 0x142a5c, h: 0x2a4274, g: 0x2a4274, lit: 0x4a5f8e, shade: 0x1b2c55,
    sun: [0xb4c8f0, 0.95], hemi: [0x35567e, 0x181e28, 3.05], ev: 1.0, cu: 0.4, ci: 0.11, stars: 1, moon: 1, disc: [0xffd0a0, 0], halo: 0 };
const KEYS = [
    [0, night],
    [4.2, night],
    [4.95, { z: 0x16295a, m: 0x33508c, h: 0x7686a6, g: 0xca9c6a, lit: 0x8c8ca8, shade: 0x344672,
        sun: [0xb4c8f0, 0.25], hemi: [0x5a6e94, 0x242a38, 2.3], ev: 1.0, cu: 0.42, ci: 0.12, stars: 0.35, moon: 0.66, disc: [0xffb070, 0], halo: 0.25 }],
    [5.55, { z: 0x204780, m: 0x5680b0, h: 0xaaa6ac, g: 0xf0b87c, lit: 0xd8c2ae, shade: 0x5e729a,
        sun: [0xffb088, 0], hemi: [0x8088b0, 0x2c3044, 1.95], ev: 1.02, cu: 0.42, ci: 0.14, stars: 0.08, moon: 0.38, disc: [0xffa860, 0], halo: 0.6 }],
    [5.8, { z: 0x2a5c9a, m: 0x74a2c8, h: 0xccbcb0, g: 0xf8c084, lit: 0xf2dabc, shade: 0x768eb2,
        sun: [0xffb084, 0.6], hemi: [0x98a4c4, 0x383a48, 1.75], ev: 1.05, cu: 0.42, ci: 0.14, stars: 0, moon: 0.24, disc: [0xffa850, 0.7], halo: 0.85 }],
    [6.4, { z: 0x3a72b8, m: 0x8cb8dc, h: 0xdaccc0, g: 0xf8cc92, lit: 0xf2dec4, shade: 0x8ca2c0,
        sun: [0xffc490, 1.6], hemi: [0xa8bedc, 0x4c4a48, 1.45], ev: 1.12, cu: 0.42, ci: 0.12, stars: 0, moon: 0, disc: [0xffc470, 1], halo: 0.8 }],
    [7, { z: 0x3a80cc, m: 0x86bee8, h: 0xd0dee4, g: 0xf4e0b8, lit: 0xeceae2, shade: 0x9cb4d0,
        sun: [0xffdab2, 1.95], hemi: [0xb0cee8, 0x56564e, 1.45], ev: 1.2, cu: 0.42, ci: 0.11, stars: 0, moon: 0, disc: [0xffdc9c, 1], halo: 0.65 }],
    [9.5, { z: 0x2874d0, m: 0x6ab0ec, h: 0xcee4f0, g: 0xe0ecec, lit: 0xe8eef4, shade: 0xa0bada,
        sun: [0xfff0d8, 2.15], hemi: [0xc4d8e8, 0x6e6e60, 1.6], ev: 1.25, cu: 0.42, ci: 0.10, stars: 0, moon: 0, disc: [0xfff0cc, 1], halo: 0.4 }],
    [13, { z: 0x1e66c8, m: 0x58a2ea, h: 0xc4e0f0, g: 0xcee2ee, lit: 0xeaf0f6, shade: 0x9cb8dc,
        sun: [0xfff8ec, 2.25], hemi: [0xc6d8e8, 0x707062, 1.65], ev: 1.25, cu: 0.46, ci: 0.09, stars: 0, moon: 0, disc: [0xfff8e4, 1], halo: 0.35 }],
    [16.3, { z: 0x2870c8, m: 0x6aace6, h: 0xcadee8, g: 0xe6e6da, lit: 0xeeeeea, shade: 0x9cb4d4,
        sun: [0xffeccc, 2.2], hemi: [0xc6d4e2, 0x6e6a5c, 1.6], ev: 1.25, cu: 0.44, ci: 0.12, stars: 0, moon: 0, disc: [0xfff0cc, 1], halo: 0.45 }],
    [17.4, { z: 0x3274c2, m: 0x7cb2de, h: 0xc8d8e0, g: 0xf6deac, lit: 0xf2e6cc, shade: 0x98aeca,
        sun: [0xffdca8, 2.1], hemi: [0xb0c8e0, 0x5c564a, 1.5], ev: 1.2, cu: 0.43, ci: 0.16, stars: 0, moon: 0, disc: [0xffe2a4, 1], halo: 0.65 }],
    [18.2, { z: 0x366eb6, m: 0x86aed2, h: 0xccccc4, g: 0xf6ca82, lit: 0xf6dcac, shade: 0x8ca2c0,
        sun: [0xffc886, 1.9], hemi: [0xa8b8d4, 0x544c46, 1.45], ev: 1.14, cu: 0.43, ci: 0.20, stars: 0, moon: 0, disc: [0xffd070, 1], halo: 0.85 }],
    [18.8, { z: 0x2a66aa, m: 0x76a2c6, h: 0xc6bcb0, g: 0xf8bc66, lit: 0xf6d298, shade: 0x7690b2,
        sun: [0xffac64, 1.4], hemi: [0x98a6c6, 0x46404a, 1.6], ev: 1.08, cu: 0.43, ci: 0.21, stars: 0, moon: 0, disc: [0xffb450, 1], halo: 1 }],
    [19.05, { z: 0x225a9c, m: 0x6690b8, h: 0xb4a8a6, g: 0xf6ac56, lit: 0xf4c288, shade: 0x6480a8,
        sun: [0xff984e, 0.8], hemi: [0x8694ba, 0x3a3846, 1.8], ev: 1.05, cu: 0.42, ci: 0.21, stars: 0, moon: 0, disc: [0xff983c, 1], halo: 1 }],
    [19.4, { z: 0x1d4684, m: 0x5074a4, h: 0x908ea2, g: 0xeea05c, lit: 0xc89c84, shade: 0x4c6494,
        sun: [0xff8c50, 0], hemi: [0x7080b0, 0x2e3042, 2.05], ev: 1.02, cu: 0.42, ci: 0.19, stars: 0.05, moon: 0.2, disc: [0xff8434, 0.4], halo: 0.75 }],
    [20.1, { z: 0x132c62, m: 0x2c4e8c, h: 0x566c9e, g: 0xc29068, lit: 0x707a9e, shade: 0x2c4070,
        sun: [0xb4c8f0, 0.5], hemi: [0x48648e, 0x222834, 2.5], ev: 1.0, cu: 0.42, ci: 0.15, stars: 0.4, moon: 0.7, disc: [0xff7c34, 0], halo: 0.35 }],
    [20.8, { z: 0x0e1d46, m: 0x1b346c, h: 0x344e82, g: 0x54597e, lit: 0x54689a, shade: 0x20325e,
        sun: [0xb4c8f0, 0.85], hemi: [0x3b5a84, 0x1a202c, 2.9], ev: 1.0, cu: 0.42, ci: 0.12, stars: 0.85, moon: 1, disc: [0xff7c34, 0], halo: 0.1 }],
    [21.5, night],
    [24, night]
];
// The five fixed weathers of index.html (SKY_PRESETS), in its order: [elevation, azimuth] of its sun,
// the moon of the night one, and the look.
const WEATHERS = [
    [[7.5, 145], null, { z: 0x336ab0, m: 0x84a6cc, h: 0xcac4b8, g: 0xf8c474, lit: 0xf6cc96, shade: 0x8898b8,
        sun: [0xffc07c, 1.85], hemi: [0xa4b4d0, 0x504a46, 1.5], ev: 1.12, cu: 0.44, ci: 0.21, stars: 0, moon: 0, disc: [0xffbc60, 1], halo: 0.95 }],
    [[56, 165], null, { z: 0x1e66c8, m: 0x58a2ea, h: 0xc4e0f0, g: 0xcee2ee, lit: 0xeaf0f6, shade: 0x9cb8dc,
        sun: [0xfff8ec, 2.25], hemi: [0xc6d8e8, 0x707062, 1.65], ev: 1.25, cu: 0.46, ci: 0.09, stars: 0, moon: 0, disc: [0xfff8e4, 1], halo: 0.35 }],
    [[2.2, 125], null, { z: 0x245e9e, m: 0x6a92b8, h: 0xb8aca8, g: 0xf6b05a, lit: 0xf4bc84, shade: 0x6880a8,
        sun: [0xff9e58, 1.05], hemi: [0x8a98be, 0x3e3a48, 1.75], ev: 1.06, cu: 0.43, ci: 0.21, stars: 0, moon: 0, disc: [0xff9644, 1], halo: 1 }],
    [[-6.5, 180], [32, 150], night],
    [[22, 200], null, { z: 0x24344c, m: 0x40566e, h: 0x768a9c, g: 0x84969e, lit: 0x7e94a8, shade: 0x26364e,
        sun: [0x4c5866, 3.6], hemi: [0x64788c, 0x3a4148, 3.1], ev: 1.06, cu: 0.3, ci: 0, storm: 1, stars: 0, moon: 0, disc: [0xffffff, 0], halo: 0.1 }]
];

// Offsets in a look: a flat Float32Array, so blending two of them allocates nothing.
export const L = { z: 0, m: 3, h: 6, g: 9, lit: 12, shade: 15, disc: 18, sun: 21, hemi: 24, ground: 27,
    sunI: 30, hemiI: 31, ev: 32, cu: 33, ci: 34, storm: 35, stars: 36, moon: 37, discI: 38, halo: 39, size: 40 };

const linear = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const rgb = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => linear(v / 255));
// Inverse of ACESFilmicToneMapping of three r160 (its two matrices, inverted, and the curve between).
const OUT = [[0.6430386, 0.3111870, 0.0457756], [0.0592687, 0.9314364, 0.0092949], [0.0059619, 0.0639288, 0.9301182]];
const IN = [[1.7647410, -0.6757777, -0.0889633], [-0.1470279, 1.1602515, -0.0132237], [-0.0363368, -0.1624364, 1.1987733]];
const apply = (m, c) => m.map(r => r[0] * c[0] + r[1] * c[1] + r[2] * c[2]);
function curve(a) {
    const A = 1 - 0.983729 * a, B = 0.0245786 - 0.4329510 * a, C = -0.000090537 - 0.238081 * a;
    return (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
}
export const scene = (hex, exposure) => apply(IN, apply(OUT, rgb(hex)).map(curve)).map(v => Math.max(0, v) * 0.6 / exposure);

function pack(k) {
    const o = new Float32Array(L.size);
    for (const name of ['z', 'm', 'h', 'g', 'lit', 'shade']) o.set(scene(k[name], k.ev), L[name]);
    o.set(rgb(k.disc[0]), L.disc); o.set(rgb(k.sun[0]), L.sun); o.set(rgb(k.hemi[0]), L.hemi); o.set(rgb(k.hemi[1]), L.ground);
    o[L.sunI] = k.sun[1]; o[L.hemiI] = k.hemi[2]; o[L.ev] = k.ev; o[L.cu] = k.cu; o[L.ci] = k.ci; o[L.storm] = k.storm || 0;
    o[L.stars] = k.stars; o[L.moon] = k.moon; o[L.discI] = k.disc[1]; o[L.halo] = k.halo;
    return o;
}
const looks = KEYS.map(([t, k]) => [t, pack(k)]);

// The look at an hour (0-24), written into out.
export function lookAt(hour, out) {
    let i = 0;
    while (i < looks.length - 2 && hour >= looks[i + 1][0]) i++;
    const a = looks[i][1], b = looks[i + 1][1], t = Math.min(1, Math.max(0, (hour - looks[i][0]) / (looks[i + 1][0] - looks[i][0])));
    for (let k = 0; k < L.size; k++) out[k] = a[k] + (b[k] - a[k]) * t;
    return out;
}

export function direction(elevation, azimuth, out, at = 0) {
    const e = elevation * Math.PI / 180, a = azimuth * Math.PI / 180;
    out[at] = Math.cos(e) * Math.sin(a); out[at + 1] = Math.sin(e); out[at + 2] = Math.cos(e) * Math.cos(a);
    return out;
}
export const weathers = WEATHERS.map(([sun, moon, k]) => ({ sun: direction(...sun, new Float32Array(3)), moon: direction(...(moon || [-60, 0]), new Float32Array(3)), look: pack(k) }));

// The sun's path of index.html (DAY_KEYS: hour, elevation, azimuth), so the hour can be read back from
// the sun vector the game applied. The sun, and with it every switching time, stays the game's own.
const PATH = [[0, -12, 300], [4.8, -8, 430], [5.8, -1.5, 440], [6.6, 3, 448], [8.5, 20, 475], [12.5, 62, 540], [16.3, 32, 600],
    [18.2, 7.5, 622], [19.1, 0.5, 632], [20.2, -7, 650], [24, -12, 660]];
export function sunAt(hour, out, at = 0) {
    let i = 0;
    while (i < PATH.length - 2 && hour >= PATH[i + 1][0]) i++;
    const a = PATH[i], b = PATH[i + 1], u = (hour - a[0]) / (b[0] - a[0]), t = u * u * (3 - 2 * u);
    return direction(a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, out, at);
}
// The moon is up from 18.9 to 5.9 h, opposite the sun: it rises over the sea and sets in the west.
export function moonAt(hour, out) {
    const t = ((hour + 5.1) % 24) / 11;
    return direction(t <= 1 ? 44 * Math.sin(Math.PI * t) - 1 : -20, 92 + 176 * Math.min(1, t), out);
}
// The light is the sun's between these hours and the moon's outside; both keys above have intensity 0.
export const SUNRISE = 5.55, SUNSET = 19.4;
