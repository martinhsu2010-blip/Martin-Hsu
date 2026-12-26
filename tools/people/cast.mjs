// T-041 stage 2: who walks in the streets, and the edits per person. Used by build_people.mjs only; the game reads
// js/world2/people/cast.js. waist: metres above the hips where the upper cloth ends. skin: how close to the colour of the hands a
// texel must be to count as skin (0: this body shows none). regions 1: one piece of clothing (dress, robe). sharp: the split is only
// the waist, not the colour. hem: nothing below this height is cloth (bare legs, boots). arms: false = sleeveless. top: false = bare.
// paint: marks covered with clean cloth, [part, x0, y0, x1, y1, dx, dy] in thousandths of the source texture.
const F = 'f', M = 'm';
export const CAST = {
    Female_Adult_01: {sex: F, paint: [['body', 62, 625, 142, 700, 0, 90], ['body', 840, 625, 918, 700, 0, 90]]}, Female_Adult_02: {sex: F, hem: .52}, Female_Adult_03: {sex: F, arms: false, skin: 16}, Female_Adult_04: {sex: F}, Female_Adult_05: {sex: F}, Female_Adult_06: {sex: F, regions: 1},
    Female_Adult_08: {sex: F, paint: [['body', 420, 465, 575, 630, 0, -365]]}, Female_Adult_09: {sex: F}, Female_Adult_11: {sex: F, hem: .5, regions: 1}, Female_Adult_12: {sex: F, paint: [['body', 512, 555, 612, 645, 0, -400], ['body', 160, 565, 205, 592, 0, 40], ['body', 72, 570, 142, 615, 0, 60], ['body', 852, 570, 928, 615, 0, 60]], hem: .5}, Female_Adult_14: {sex: F}, Female_Adult_15: {sex: F, hem: .48}, Female_Adult_17: {sex: F, paint: [['body', 512, 540, 606, 582, 0, 60]]},
    Female_Party_01: {sex: F, paint: [['body', 545, 725, 615, 768, -90, 0]], arms: false, hem: .72, skin: 20}, Female_Party_02: {sex: F, hem: .62}, Business_Female_01: {sex: F, skin: 0}, Business_Female_03: {sex: F, hem: .5}, Chef_Female_01: {sex: F, skin: 0}, Sports_Female_01: {sex: F, arms: false, hem: .7, skin: 26},
    Male_Adult_01: {sex: M, hem: .42}, Male_Adult_02: {sex: M, skin: 0}, Male_Adult_03: {sex: M, skin: 0}, Male_Adult_04: {sex: M, skin: 0}, Male_Adult_05: {sex: M, skin: 0}, Male_Adult_08: {sex: M}, Male_Adult_12: {sex: M, paint: [['body', 62, 48, 158, 130, 0, 110], ['body', 866, 48, 954, 130, 0, 110]], skin: 0}, Male_Adult_13: {sex: M, paint: [['body', 48, 55, 126, 132, 0, 100], ['body', 890, 55, 964, 132, 0, 100]], skin: 0},
    Male_Adult_15: {sex: M, skin: 0, regions: 1}, Male_Adult_17: {sex: M, paint: [['body', 515, 494, 566, 527, 0, 55]], skin: 0}, Male_Adult_18: {sex: M, paint: [['body', 72, 26, 140, 62, 0, 60]], skin: 0}, Male_Adult_19: {sex: M, skin: 0, regions: 1}, Business_Male_01: {sex: M, skin: 0}, Business_Male_02: {sex: M, skin: 0}, Business_Male_05: {sex: M, skin: 0}, Business_Male_07: {sex: M, paint: [['body', 62, 52, 134, 128, 0, 100], ['body', 884, 52, 958, 128, 0, 100]], skin: 0},
    Police_Male_07: {sex: M, skin: 0}, Construction_Male_07: {sex: M, paint: [['body', 836, 122, 860, 156, 0, 40]], skin: 0}, Delivery_Male_01: {sex: M, paint: [['body', 62, 45, 146, 118, 0, 100], ['body', 868, 45, 950, 118, 0, 100]], skin: 0}, Sports_Male_01: {sex: M, top: false, hem: .6, skin: 16}, Sports_Male_04: {sex: M, arms: false, hem: .45},
};
// Rectangles of the atlas [x, y, w, h]. Without hair cards the head takes the whole lower strip.
export const ATLAS = {size: 1024, body: [0, 0, 1024, 608], head: [0, 608, 640, 416], extra: [640, 608, 384, 416], wide: [0, 608, 1024, 416]};

const side = s => [`Bip01 ${s} Clavicle`, `Bip01 ${s} UpperArm`, `Bip01 ${s} Forearm`, `Bip01 ${s} Hand`], leg = s => ['Thigh', 'Calf', 'Foot', 'Toe0'].map(b => `Bip01 ${s} ${b}`), hand = s => ['0', '01', '1', '11', '2', '21'].map(b => `Bip01 ${s} Finger${b}`);
export const JOINTS = ['Bip01 Pelvis', 'Bip01 Spine', 'Bip01 Spine1', 'Bip01 Spine2', 'Bip01 Neck', 'Bip01 Head', ...side('L'), ...side('R'), ...leg('L'), ...leg('R'), ...hand('L'), ...hand('R')];
const at = n => JOINTS.indexOf('Bip01 ' + n);
export const PARENT = JOINTS.map(j => { const [, s, b] = /^Bip01 (?:([LR]) )?(.*)$/.exec(j); if (!s) return ({Pelvis: -1, Spine: 0, Spine1: 1, Spine2: 2, Neck: 3, Head: 4})[b];
    return at({Clavicle: 'Neck', UpperArm: s + ' Clavicle', Forearm: s + ' UpperArm', Hand: s + ' Forearm', Thigh: 'Spine', Calf: s + ' Thigh', Foot: s + ' Calf', Toe0: s + ' Foot'}[b] || (/^Finger\d$/.test(b) ? s + ' Hand' : s + ' ' + b.slice(0, 7))); });

// Clips of the release. loop: the best closing window of s seconds; near: it begins in the common standing pose.
export const CLIPS = {
    idle: {from: 'idle', kind: 'loop', s: [6, 9], near: true}, look: {from: 'idle_look_around', kind: 'loop', s: [4, 4.6], near: true},
    stroll: {from: 'walk', kind: 'gait', fine: true}, walk: {file: '_walk_neutral_02', kind: 'gait', fine: true}, brisk: {file: '_walk_fast_01', kind: 'gait', fine: true},
    start: {from: 'walk_start', kind: 'go', fine: true}, stop: {from: 'walk_stop', kind: 'go', fine: true},
    left: {from: 'turn_left_90', kind: 'turn'}, right: {from: 'turn_right_90', kind: 'turn'},
    talk: {from: 'talk', kind: 'loop', s: [7, 10]}, listen: {from: 'listen', kind: 'loop', s: [6, 9]}, call: {from: 'phone_talk', kind: 'loop', s: [6, 9]}, text: {from: 'phone_text', kind: 'loop', s: [5, 8]},
    sit: {from: 'sit_chair_idle', kind: 'loop', s: [6, 9], sit: true},
};
// Where the telephone lies: metres from the palm's bones towards its inner side.
export const PHONE = {out: -.032};
