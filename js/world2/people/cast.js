// T-041 stage 2: the people and their clothes. Bodies and pictures: models/people/cast (tools/people/build_people.mjs).
// Each has the clothes of the original (null) and other colours of the upper and the lower piece, [top, low]; 0 leaves a piece
// as it is. Skin, hair and shoes keep their colour. as: walks where such a person belongs (crowd.js), at most one at a time.
const J = 0x33475f, K = 0x1f2125, G = 0x6d7278, B = 0x8a7a5e, N = 0x252d42;      // denim, black, grey, khaki, navy
export const CAST = {
    Female_Adult_01: [null, [0x7fa3c4, K], [0xe8e2d6, J], [0x8a9a7a, B]],
    Female_Adult_02: [null, [0x7b2f3a, G], [0x2f4a5f, K], [0xd9c7a3, 0x5a4436]],
    Female_Adult_03: [null, [0xd86a4a, J], [0x2f7a78, K], [0xe9dfc9, J]],
    Female_Adult_04: [null, [0x2a2b2f, 0x4a5a6a], [0x6a6f4a, K], [0x8f6b48, J]],
    Female_Adult_05: [null, [0x9fb4c9, N], [0xd8cdb8, K], [0x5f6f66, 0x6a5a48]],
    Female_Adult_06: [null, [0x2c3a55, 0], [0x7a4a55, 0], [0x4f5a5c, 0]],
    Female_Adult_08: [null, [0xe6e6e2, J], [0xb5483f, K], [0x3f5a4a, J]],
    Female_Adult_09: [null, [0x3a4660, K], [0x8c3b45, G], [0xc9b99a, N]],
    Female_Adult_11: [null, [0x3f4a63, 0], [0x7a7f86, 0], [0x7a2f38, 0]],
    Female_Adult_12: [null, [0x8f9aa8, J], [0x6a4a78, K], [0xcfc8ba, 0x3a4250]],
    Female_Adult_14: [null, [0x4a5568, K], [0x9a5a4a, J], [0x6f7a62, 0x4a3d33]],
    Female_Adult_15: [null, [0xe4dccd, 0x4a3a34], [0x8a3f4a, K], [0x5f7f78, N]],
    Female_Adult_17: [null, [0xe9e6df, J], [0x3c5a86, K], [0xd9a04a, J], [0xb86a7a, B]],
    Female_Party_01: [null, [0x26272b, K], [0xc23f5a, J], [0x3f5fa0, 0xd8d4ca]],
    Female_Party_02: [null, [0xb8924a, K], [0x6f8a9a, N], [0xa04a5f, K]],
    Business_Female_01: [null, [0x5a5f66, 0x4a4f56], [0x2c3a58, 0x26324c], [0x7f7466, 0x6b6156]],
    Business_Female_03: [null, [0x3a3f48, 0x33383f], [0x7a3540, 0x33302f], [0x4a5f78, 0x3a4a5f]],
    Chef_Female_01: [null, [0x2a2c30, 0], [0xcfd4d6, 0x5a5f66]],
    Sports_Female_01: [null, [0x2a6f8a, 0x2a6f8a], [0x26272b, 0x26272b]],
    Male_Adult_01: [null, [0x7fa8c8, N], [0x4f7a5a, B], [0xc2574a, J]],
    Male_Adult_02: [null, [0x39465e, B], [0x6a2f38, G], [0x5f6f5a, J]],
    Male_Adult_03: [null, [0x2f3a52, G], [0x7a6a52, 0x3a3029], [0x3a4a40, B]],
    Male_Adult_04: [null, [0x5f6a3f, J], [0x39496b, B], [0x8a4a35, K]],
    Male_Adult_05: [null, [0x8c3f35, J], [0x4a5f78, B], [0x7a7f84, K]],
    Male_Adult_08: [null, [0xe8e6e0, B], [0xc88f8f, N], [0x6f8a72, J]],
    Male_Adult_12: [null, [0x2b2d31, 0], [0x6a5a42, J], [0x5f7f9f, B]],
    Male_Adult_13: [null, [0x7f8fa6, B], [0xa8655a, K], [0x8a9a72, J]],
    Male_Adult_15: [null, [0x8a98a8, 0], [0x7a6a56, 0], [0x5f6a62, 0]],
    Male_Adult_17: [null, [0x26282c, J], [0xa83a35, K], [0x4f7a62, B]],
    Male_Adult_18: [null, [0x36507a, J], [0x6f3038, K], [0x3a3c40, B]],
    Male_Adult_19: [null, [0xd8cba8, 0], [0xa9b4bc, 0], [0x8a7a66, 0]],
    Business_Male_01: [null, [0x4a4e55, 0x44484f], [0x2f3d5c, 0x2a3752], [0x6f6252, 0x645848]],
    Business_Male_02: [null, [0x62666d, 0x5a5e65], [0x26272a, 0x242528], [0x7a6b55, 0x4a4238]],
    Business_Male_05: [null, [0x37476a, 0x32405f], [0x6b6f76, 0x3a3d42], [0x5a4638, 0x4f3e32]],
    Business_Male_07: [null, [0x9dbad6, N], [0xd9b9b0, G], [0xcfd8c4, B]],
    Police_Male_07: [null, [0, N], [0, 0x3a3d42]],
    Construction_Male_07: [null, [0, 0x4a4f57], [0, 0x5f5442]],
    Delivery_Male_01: [null, [0x3f5f8a, 0], [0x5a7a4f, B]],
    Sports_Male_01: [null, [0, 0xa83a35], [0, 0x2f6f9a]],
    Sports_Male_04: [null, [0xd0573a, K], [0x4a9a72, G], [0xe4e2da, N]]
};
// More upper pieces for the crowd: each person gets four of these, which ones follows from the name. Suits stay sober.
const TOPS = [0x5b6f8f, 0x8f4f45, 0x4f6652, 0xb9a583, 0x466382, 0x7d6a86, 0xc9ced2, 0x9a7f4f, 0x3f7d86, 0x8c4450, 0xa9b89a, 0x6a6f78, 0xc78a5a, 0x8fa9bd, 0x786452, 0xd3b8a8], SUITS = [0x5b6574, 0x6f6962, 0x44567a, 0x8a857e, 0x62686b, 0x776b5e];
const more = id => { const from = id.startsWith('Business') ? SUITS : TOPS; let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 65521; return Array.from({ length: 4 }, (_, i) => from[(h + i * 5) % from.length]); };
// All looks of a person: the ones above first, then the upper piece of one with the lower piece of another, then the pieces of the crowd. [top, low, number of the top]
const FIXED = new Set(['police', 'works', 'delivery', 'cafe']);
const looks = {};
export const looksOf = id => looks[id] ||= (() => {
    const own = CAST[id].map(c => c || [0, 0]), all = own.map((c, i) => [c[0], c[1], i]); if (FIXED.has(JOBS[id])) return all;
    own.forEach((a, i) => own.forEach((b, j) => { if (i !== j && !all.some(c => c[0] === a[0] && c[1] === b[1])) all.push([a[0], b[1], i]); })); more(id).forEach((c, k) => own.forEach(b => { if (!all.some(q => q[0] === c && q[1] === b[1])) all.push([c, b[1], own.length + k]); })); return all;
})();
// What the colours of a piece in the atlas are on average is in the file of the body.
export const JOBS = { Police_Male_07: 'police', Construction_Male_07: 'works', Delivery_Male_01: 'delivery', Chef_Female_01: 'cafe', Sports_Female_01: 'beach', Sports_Male_01: 'beach' };
const PARTY = new Set(['Female_Party_01', 'Female_Party_02']);
// Weights by city. East Asian looks (Female_Adult_03, 05, 08, 12, Chef_Female_01, Business_Male_02) are the most frequent in tokyo.
export const ROSTER = {
    cbd: { Business_Male_01: 3, Business_Male_02: 3, Business_Male_05: 3, Business_Male_07: 2, Business_Female_01: 3, Business_Female_03: 3, Female_Adult_05: 2, Female_Adult_09: 2, Female_Adult_01: 1.5, Female_Adult_14: 1, Male_Adult_12: 1.5, Male_Adult_08: 1.5, Male_Adult_13: 1, Male_Adult_03: 1.5, Police_Male_07: 0.5, Construction_Male_07: 0.5, Delivery_Male_01: 0.5 },
    old: { Female_Adult_14: 2.5, Female_Adult_05: 2.5, Female_Adult_09: 2, Female_Adult_02: 2.5, Female_Adult_11: 2, Male_Adult_03: 3, Male_Adult_13: 2.5, Male_Adult_02: 2.5, Male_Adult_01: 2, Male_Adult_05: 2, Female_Adult_08: 1.5, Male_Adult_04: 1.5, Business_Male_07: 1, Female_Adult_15: 1.5, Chef_Female_01: 1, Police_Male_07: 0.4 },
    bay: { Business_Male_05: 2.5, Business_Male_02: 2, Business_Female_01: 2.5, Business_Female_03: 2, Female_Party_02: 2.5, Female_Adult_11: 2, Male_Adult_19: 1.6, Male_Adult_15: 1.3, Female_Adult_06: 1.6, Male_Adult_08: 2, Female_Adult_17: 1.5, Female_Adult_03: 1.5, Male_Adult_01: 1.5, Female_Adult_15: 2, Male_Adult_18: 1, Police_Male_07: 0.4 },
    resort: { Male_Adult_01: 3, Female_Adult_03: 3, Female_Adult_17: 3, Female_Party_01: 2.5, Female_Adult_08: 2, Female_Adult_01: 2, Male_Adult_08: 2, Sports_Male_04: 1.5, Female_Party_02: 1.5, Male_Adult_12: 1.5, Male_Adult_13: 1.2, Female_Adult_12: 1.2, Male_Adult_05: 1, Chef_Female_01: 0.7, Sports_Female_01: 2.5, Sports_Male_01: 2.5 },
    tokyo: { Female_Adult_12: 4, Business_Male_02: 4, Female_Adult_03: 3, Female_Adult_05: 3, Female_Adult_08: 3, Male_Adult_17: 2, Male_Adult_18: 1.8, Business_Male_01: 2, Business_Female_03: 2, Business_Male_07: 1, Male_Adult_04: 1.5, Male_Adult_02: 1.5, Female_Party_01: 2, Female_Party_02: 2, Chef_Female_01: 1, Delivery_Male_01: 0.4, Police_Male_07: 0.4 },
    west: { Male_Adult_01: 2, Male_Adult_12: 2, Male_Adult_17: 2, Male_Adult_18: 1.5, Male_Adult_04: 2, Female_Adult_17: 2, Female_Adult_08: 2, Female_Adult_12: 1.5, Female_Adult_04: 1.5, Female_Party_01: 2, Female_Party_02: 1.5, Male_Adult_08: 1.5, Male_Adult_05: 1.5, Sports_Male_04: 2, Business_Female_01: 1, Delivery_Male_01: 0.6 },
    shore: { Sports_Female_01: 4, Sports_Male_01: 4, Sports_Male_04: 2.5, Male_Adult_01: 2.5, Male_Adult_12: 1.8, Male_Adult_17: 1.5, Male_Adult_18: 1.2, Male_Adult_04: 1.5, Male_Adult_08: 1.5, Male_Adult_05: 1.2, Female_Adult_17: 2.5, Female_Adult_08: 2, Female_Adult_12: 1.5, Female_Adult_04: 1.2, Female_Party_01: 2.5, Female_Party_02: 1.8 },
    park: { Female_Adult_17: 3, Male_Adult_01: 3, Female_Adult_08: 2.5, Male_Adult_08: 2.5, Female_Adult_03: 2.5, Male_Adult_04: 2, Female_Adult_12: 2, Male_Adult_13: 2, Female_Adult_01: 2, Male_Adult_05: 2, Sports_Male_04: 1.5, Male_Adult_17: 1.5, Female_Adult_04: 1.5, Female_Adult_02: 1.3, Male_Adult_12: 1.3, Female_Party_01: 1, Male_Adult_18: 1 }
};
// Party clothes are for the evening, except by the sea.
export const weightNow = (city, id, night) => (ROSTER[city][id] || 0) * (PARTY.has(id) && city === 'tokyo' ? night > 0.4 ? 1.6 : 0 : 1);
export const lin = h => { const f = v => { v /= 255; return v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return [f(h >> 16), f(h >> 8 & 255), f(h & 255)]; };
