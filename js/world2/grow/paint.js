// T-050 stage 1: thirteen more layers of downtown's array texture (../cbd/paint.js calls `paint` at the end, only with
// ?grow=1): old brick, steel windows near and far, roller doors, painted wall adverts, signs, seats, awnings. The same
// conventions: walls near-white, alpha = mask (glass 1; brightness of lit letters). All names are invented.
export const L = { STEEL: 34, FAR: 35, FARARCH: 36, BRICKS: 37, ROLLER: 38, MURAL: 39, SIGNS: 42, SEATS: 44, STRIPE: 45, BOARD: 46 };
export const SIGNS = ['CASK BREWERY', 'HOP & ANVIL', 'KILN CAFE', 'FOUNDRY ROAST', 'PRINT WORKS', 'GLASS FORGE', 'BAKEHOUSE', 'SMOKEHOUSE', 'TYPE & PAPER', 'WAX & WIRE', 'IRON GYM', 'JOINERY', 'COOPER & SONS', 'No. 9 LOFTS', 'UNION DEPOT', 'TANNERY ROW'];
const MURALS = [['UNION ALE', 'brewed next door', '#f3dfae', '#1f4a46'], ['MASON BOOTS', 'built to last', '#fff1cf', '#8a2f24'], ['KILN BREAD', 'fresh every day', '#2b2622', '#d9a441'], ['COOPER COFFEE', 'strong & honest', '#f6e7c8', '#3b2a22'], ['STAR MATCHES', 'one strike only', '#f7d774', '#27405c'], ['TIDEWAY SOAP', 'washes the week off', '#fdf4e0', '#3f6f7a']];
const BOARDS = [['UNION PARK STADIUM', '#fff3cf', '#17303a'], ['TICKETS', '#fff3cf', '#8a2f24'], ['MARKET SQUARE', '#ffe2b0', '#23372c'], ['GATE', '#ffffff', '#17303a']];

export const layers = { layers: 13, *paint({ rgb, mask, S, rand, fill, speck, both, store, first }) {
    if (first !== L.STEEL) throw Error('grow: texture layers moved');
    // Steel window: four by five panes, a hopper in the middle, thin bars; the whole cell is the opening.
    const grid = (x, y, w, h, cols, rows, frame, bar) => { fill(rgb, frame, x, y, w, h); fill(mask, 0, x, y, w, h); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const hop = r > 0 && r < 3 && c > 0 && c < cols - 1, b = hop ? bar * 1.5 : bar, pw = w / cols, ph = h / rows, px = x + c * pw + b / 2, py = y + r * ph + b / 2; const v = rand() * 22; fill(rgb, `rgb(${36 + v},${50 + v},${58 + v})`, px, py, pw - b, ph - b); fill(mask, 255, px, py, pw - b, ph - b); } };
    grid(0, 0, S, S, 4, 5, 236, 7); yield* store(L.STEEL);
    // One bay of a storey as it looks from far away: brick with its window, straight or arched.
    const bricks = function* (lo, hi) { fill(mask, 255); fill(rgb, 176); for (let r = 0; r < 32; r++) { const head = r % 6 === 5, n = head ? 20 : 10; for (let c = -1; c < n; c++) { const t = rand(), v = lo + Math.floor(t * (hi - lo)) - (t < 0.07 ? 46 : 0); fill(rgb, `rgb(${v},${v - 5 + rand() * 6},${v - 9})`, (c + (r % 2) * 0.5) * S / n + 0.8, r * 8 + 0.8, S / n - 1.6, 6.4); } if (r === 16) yield; } };
    for (const arch of [false, true]) {
        yield* bricks(205, 246); fill(mask, 0); const x0 = 42, x1 = S - 42, y0 = 40, y1 = S - 58;
        for (const g of [rgb, mask]) { g.save(); g.beginPath(); if (arch) { g.moveTo(x0, y1); g.lineTo(x0, y0 + 46); g.quadraticCurveTo(x0 + 6, y0, S / 2, y0 - 4); g.quadraticCurveTo(x1 - 6, y0, x1, y0 + 46); g.lineTo(x1, y1); } else g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); }
        grid(x0, y0 - 6, x1 - x0, y1 - y0 + 6, 4, 5, 96, 6); for (const g of [rgb, mask]) g.restore();
        fill(rgb, 236, x0 - 8, y1, x1 - x0 + 16, 8); fill(rgb, 120, x0 - 8, y1 + 8, x1 - x0 + 16, 4); yield* store(arch ? L.FARARCH : L.FAR);
    }
    // Old brick, English bond, 2.6 m a tile: burnt headers, a few pale stains.
    yield* bricks(188, 252); for (let i = 0; i < 26; i++) fill(rgb, `rgba(${rand() > 0.5 ? '255,250,240' : '60,44,38'},0.07)`, rand() * S, rand() * S, 8 + rand() * 40, 20 + rand() * 70); yield* store(L.BRICKS);
    // Roller door: ribs, a number in a ring, scuffs at the foot.
    fill(mask, 0); for (let i = 0; i < 16; i++) { fill(rgb, 214, 0, i * 16, S, 16); fill(rgb, 244, 0, i * 16 + 2, S, 3); fill(rgb, 128, 0, i * 16 + 12, S, 3); } fill(rgb, 'rgba(40,34,30,0.35)', 0, S - 34, S, 34); rgb.strokeStyle = rgb.fillStyle = 'rgba(250,246,232,0.9)'; rgb.lineWidth = 7; rgb.beginPath(); rgb.arc(128, 104, 48, 0, 6.283); rgb.stroke(); rgb.font = 'bold 58px sans-serif'; rgb.textAlign = 'center'; rgb.textBaseline = 'middle'; rgb.fillText('7', 128, 107); yield* store(L.ROLLER);
    // Adverts painted on the brick itself, two a layer, worn by the weather.
    for (let l = 0; l < 3; l++) {
        yield* bricks(214, 250); rgb.globalCompositeOperation = 'multiply';
        for (let i = 0; i < 2; i++) { const [name, line, , ground] = MURALS[l * 2 + i]; fill(rgb, ground, 0, i * 128, S, 128); } rgb.globalCompositeOperation = 'source-over'; fill(mask, 70);
        for (let i = 0; i < 2; i++) { const [name, line, ink] = MURALS[l * 2 + i], y = i * 128; rgb.strokeStyle = rgb.fillStyle = ink; rgb.globalAlpha = 0.9; rgb.lineWidth = 3; rgb.strokeRect(6, y + 6, S - 12, 116); rgb.lineWidth = 1.2; rgb.strokeRect(11, y + 11, S - 22, 106); rgb.textAlign = 'center'; rgb.textBaseline = 'alphabetic'; rgb.font = 'bold 44px serif'; rgb.fillText(name, 128, y + 66, 224); rgb.font = 'italic 21px serif'; rgb.fillText(line, 128, y + 98, 200); for (const s of [-1, 1]) { rgb.beginPath(); rgb.moveTo(128 + s * 18, y + 26); rgb.lineTo(128 + s * 70, y + 23); rgb.lineTo(128 + s * 70, y + 29); rgb.fill(); } rgb.beginPath(); rgb.arc(128, y + 26, 7, 0, 6.283); rgb.fill(); rgb.globalAlpha = 1; }
        yield; for (let k = 0; k < 260; k++) fill(rgb, `rgba(150,96,76,${0.1 + rand() * 0.28})`, rand() * S, Math.floor(rand() * 32) * 8 + 1, 6 + rand() * 24, 6); yield* store(L.MURAL + l);
    }
    // Shop and house signs, eight a layer: enamel boards with a line round them.
    const G = ['#23372c', '#5a1f1b', '#1f2f3c', '#3b2a22', '#263238', '#123f42', '#6b3f1c', '#2b2b2b'], K = ['#ffe3ad', '#fff3d8', '#ffd28a', '#d9f2e4'];
    const board = (x, y, w, h, text, ink, ground, size) => { fill(rgb, ground, x, y, w, h); fill(mask, 0, x, y, w, h); rgb.strokeStyle = ink; rgb.lineWidth = 1.6; rgb.strokeRect(x + 4, y + 5, w - 8, h - 10); both((g, m) => { g.save(); g.translate(x + w / 2, y + h / 2 + 1); g.scale(0.5, 1); g.fillStyle = m ? '#fff' : ink; g.font = `bold ${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 0, w * 2 - 30); g.restore(); }); };
    for (let l = 0; l < 2; l++) { for (let i = 0; i < 8; i++) board((i % 2) * 128, (i >> 1) * 64, 128, 64, SIGNS[l * 8 + i], K[(i * 3 + l) % 4], G[(i * 5 + l * 3) % 8], 35); yield* store(L.SIGNS + l); }
    // Seats: four to a tile, red with a few of the club's cream ones; the step below them.
    fill(mask, 120); fill(rgb, 122); for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) { const cream = (c + r * 3) % 7 === 0, k = cream ? 'rgb(236,226,202)' : rand() > 0.5 ? 'rgb(176,44,38)' : 'rgb(158,36,34)', x = c * 64 + 7, y = r * 128 + 16; fill(rgb, k, x, y, 50, 84); fill(rgb, 'rgba(255,255,255,0.18)', x, y, 50, 10); fill(rgb, 'rgba(0,0,0,0.3)', x, y + 52, 50, 8); } yield* store(L.SEATS);
    // Awning cloth: eight stripes, tinted by the vertex colour.
    fill(mask, 255); for (let i = 0; i < 8; i++) fill(rgb, i % 2 ? 252 : 150, i * 32, 0, 32, S); speck(500, 230, 30); for (let i = 0; i < 8; i += 2) fill(rgb, 'rgba(110,110,110,0.55)', i * 32, 0, 32, S); yield* store(L.STRIPE);
    BOARDS.forEach(([text, ink, ground], i) => board(0, i * 64, S, 64, text, ink, ground, 46)); yield* store(L.BOARD);
} };
export const boardUv = n => { const v = 1 - n / 4; return [[0, v - 0.25], [1, v - 0.25], [1, v], [0, v]]; };
