// T-051: letters for the street names and the signs at the gates, drawn as small flat bars (5 by 7 squares each), because the
// sheets of signs of Golden Shore, which this district shares, hold that city's names only.
const COL = '7E1111117E7F494949363E414141227F4141221C7F494949417F090909013E4149497A7F0808087F00417F4100204041 3F017F081422417F404040407F020C027F7F0408107F3E4141413E7F090909063E4151215E7F09192946464949493101017F01013F4040403F1F2040201F3F4038403F63140814630708700807 6151494543'.replace(/ /g, '');
const bits = ch => { const k = ch.charCodeAt(0) - 65; return k < 0 || k > 25 ? null : [0, 1, 2, 3, 4].map(i => parseInt(COL.substr((k * 5 + i) * 2, 2), 16)); };
export const widthOf = (text, h) => text.length * h * 6 / 7 - h / 7;
// Upright text facing +z in the frame of g, its middle at x, its foot at y.
export function write(g, text, x, y, z, h, m) {
    const u = h / 7; let X = x - widthOf(text, h) / 2;
    for (const ch of text) { const B = bits(ch); if (B) for (let i = 0; i < 5; i++) for (let r = 0; r < 7;) { if (!(B[i] >> r & 1)) { r++; continue; } let e = r; while (e < 7 && B[i] >> e & 1) e++; let w = 1; if (e - r === 1) while (i + w < 5 && B[i + w] >> r & 1 && !(B[i + w] >> r + 1 & 1) && !(r && B[i + w] >> r - 1 & 1)) { B[i + w] &= ~(1 << r); w++; } g.face(X + i * u, X + (i + w) * u, y + (7 - e) * u, y + (7 - r) * u, z, m); r = e; } X += 6 * u; }
}
