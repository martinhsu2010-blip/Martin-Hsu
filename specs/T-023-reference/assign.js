// Reference copy for T-023 (prototype): district + height + a position hash.
const hash = (x, z, k) => { let n = (x * 73856093) ^ (z * 19349663) ^ (k * 83492791); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function assignType(b) {
    const x = Math.round(b.x), z = Math.round(b.z), r = hash(x, z, 1);
    if (!b.infill) return { CBD: 'A1', HOTEL: 'A2', OLD: 'A5' }[b.district] || (Math.round(x / 10 + z / 10) % 2 ? 'A3' : 'A4');
    if (b.h <= 12 && r < .45) return 'B1';
    if (b.district === 'CBD') return r < .12 ? 'B3' : (r < .2 ? 'B1' : 'B2');
    if (b.district === 'MID') return r < .08 ? 'B3' : (r < .14 ? 'B1' : (r < .34 ? 'B2' : 'B4'));
    return r < .12 ? 'B1' : 'B5';
}
