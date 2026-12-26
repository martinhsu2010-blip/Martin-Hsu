// T-041: every file the people are built from, with its hash. Both projects are MIT (models/people/LICENSE-ROCKETBOX.md).
// Nothing is taken from anywhere else. Downloaded at build time only.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

export const RELEASE = 'v0.3.0';                                          // ch-bas/rocketbox-threejs
export const UPSTREAM = '0943055db6ec570bcef9f2c8b41c9e5467c808f9';       // microsoft/Microsoft-Rocketbox
const REL = `https://github.com/ch-bas/rocketbox-threejs/releases/download/${RELEASE}/`;
const PIPE = `https://raw.githubusercontent.com/ch-bas/rocketbox-threejs/${RELEASE}/pipeline/`;
const RBX = `https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/${UPSTREAM}/Assets/`;
const XY = 'Animations/all_animations_max_motextr_xy/', STATIC = 'Animations/all_animations_max_motextr_static/';

export const FILES = {
    'high.zip': [REL + 'rocketbox-threejs-high.zip', '11dca88d1f10cdb4e16c42748d7416cbdc8573a6845bc615f402cd7862c30134'],
    'animations.zip': [REL + 'rocketbox-threejs-animations.zip', '7a7393b4a99b693ed82b77b6f24e0bed4c73ed591253f4b87b5b5aaf144e1d63'],
    'convert-anim.py': [PIPE + 'convert-anim.py', '25b8e78aa4cb8808c4fc10e7a84eaa2752950cf5d9ad2c49029e7200e8bba441'],
    'Male_Adult_01.fbx': [RBX + 'Avatars/Adults/Male_Adult_01/Export/Male_Adult_01.fbx', '8d1edb51b4dc3427ae2456f4407fc105532c145dd019e53cd42bab31cc948a29'],
    'Female_Adult_01.fbx': [RBX + 'Avatars/Adults/Female_Adult_01/Export/Female_Adult_01.fbx', '8cbaf86576004b96469bc80df123b97fef788f4a7bb3f3eaa616fcfaf55698a3'],
};
export const MEMBERS = {
    'Male_Adult_07.high.glb': ['high.zip', '82dd4fdb39ac205aac4fa2bdcdcf027fa5d95ad8abb570a2145ff9e38c0d6bac'],
    'rocketbox-anims-male.glb': ['animations.zip', 'a561be52345e83d78f624c2ddc633feffb0c569a84cb0c4675c9666564dca887'],
};
// Clips the release does not have, converted from the FBX files with the release's own convert-anim.py.
export const CLIPS = {
    m_walk_neutral_02: [XY + 'm_walk_neutral_02.max.fbx', '6a4e6f2c8e78214cc3e3b7d85a1ad12c3580b61fb7b429451387ea40db7421d2'],
    m_run_fast_02: [XY + 'm_run_fast_02.max.fbx', '8156275a9d350bfc2cd2a4d00b5177a33d530c7f458919de4f0f0c92155911f1'],
    m_idle_neutral_09: [STATIC + 'm_idle_neutral_09.max.fbx', '22f9a3134facf62df770ebb3eb38c7d1d1872056ff6a3c09a2a8df4761185554'],
    m_idle_shake_leg_01: [STATIC + 'm_idle_shake_leg_01.max.fbx', 'b4698a459de2f8cd9b71527bcca77937c52427638acd462f95f40fed020f5f5b'],
};

export const CMU_COMMIT = '09a07f54f3bbb58797325f009282d0b2048a2871';     // una-dinosauria/cmu-mocap
const CMU = `https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/${CMU_COMMIT}/`;
export const BVH = {
    '16_10.bvh': [CMU + 'data/016/16_10.bvh', 'b3227c54397c748bdfcf8e79e6e4fc39052d3a4232056566c09fd3b955fccebf'],
    '49_04.bvh': [CMU + 'data/049/49_04.bvh', '471a7a929f669ed68fad4e592369f4122e09f0ce7639ea7529dc4388795cfc5f'],
};

// Stage 2: walks for the pedestrians, converted the same way; each sex on its own skeleton.
export const RIGS = {m: 'Male_Adult_01.fbx', f: 'Female_Adult_01.fbx'};
export const WALKS = {
    m_walk_neutral_02: CLIPS.m_walk_neutral_02,
    m_walk_fast_01: [XY + 'm_walk_fast_01.max.fbx', 'a8b7962c7dd016b1e9781a6c0983efbac62ad069feb2884d2b2e5686ffe90053'],
    f_walk_neutral_02: [XY + 'f_walk_neutral_02.max.fbx', '19b04eb0340dbb71ac6f284f3cd1bc01964ce5af34bcd586dc1d446aff3a77b6'],
    f_walk_fast_01: [XY + 'f_walk_fast_01.max.fbx', '3abb1346ade5949ba443aad90d28501cb0f3a85b3f25b7f9fb07475fac298891'],
};
export function fetchClip(cache, name) {
    const [file, hash] = WALKS[name], fbx = join(cache, name + '.fbx'), glb = join(cache, name + '.glb');
    if (!existsSync(fbx)) { console.log('download', RBX + file); execFileSync('curl', ['-fsSL', '--retry', '3', '-o', fbx, RBX + file], {stdio: 'inherit'}); }
    const got = sha(readFileSync(fbx)); if (got !== hash) throw Error(`${name}: sha256 ${got}, expected ${hash}`);
    if (!existsSync(glb)) execFileSync(process.env.BPY_PYTHON || 'python3', [fetchFile(cache, 'convert-anim.py'), '--', '--input', fbx, '--rig', fetchFile(cache, RIGS[name[0]]), '--name', name, '--output', glb], {stdio: ['ignore', 'ignore', 'inherit']});
    return glb;
}
// One of FILES alone (build_people.mjs needs only the two archives).
export function fetchFile(cache, name) {
    const [url, hash] = FILES[name], path = join(cache, name); mkdirSync(cache, {recursive: true});
    if (!existsSync(path)) { console.log('download', url); execFileSync('curl', ['-fsSL', '--retry', '3', '-o', path, url], {stdio: 'inherit'}); }
    if (!checked.has(path)) { const got = sha(readFileSync(path)); if (got !== hash) throw Error(`${name}: sha256 ${got}, expected ${hash}`); checked.add(path); }
    return path;
}
const checked = new Set();
const sha = b => createHash('sha256').update(b).digest('hex');

function fetchPinned(cache, name, url, hash) {
    mkdirSync(cache, {recursive: true});
    const path = join(cache, name);
    if (!existsSync(path)) {
        console.log('download', url);
        execFileSync('curl', ['-fsSL', '--retry', '3', '-o', path, url], {stdio: 'inherit'});
    }
    const got = sha(readFileSync(path));
    if (got !== hash) throw Error(`${name}: sha256 ${got}, expected ${hash}`);
    return path;
}

export function bvhSources(cache) {
    const out = {};
    for (const [name, [url, hash]] of Object.entries(BVH)) out[name] = fetchPinned(cache, name, url, hash);
    return out;
}

export function sources(cache) {
    mkdirSync(cache, {recursive: true});
    const need = (name, hash, make) => {
        const path = join(cache, name);
        if (!existsSync(path)) make(path);
        const got = sha(readFileSync(path));
        if (got !== hash) throw Error(`${name}: sha256 ${got}, expected ${hash}`);
        return path;
    };
    const get = (name, [url, hash]) => fetchPinned(cache, name, url, hash);
    const out = {};
    for (const [name, src] of Object.entries(FILES)) out[name] = get(name, src);
    for (const [name, [zip, hash]] of Object.entries(MEMBERS))
        out[name] = need(name, hash, () => execFileSync('unzip', ['-oq', out[zip], name, '-d', cache]));
    // `python3 -m pip install bpy==5.3.1` (Blender as a module); BPY_PYTHON names the interpreter that has it.
    for (const [name, [file, hash]] of Object.entries(CLIPS)) {
        const fbx = get(name + '.fbx', [RBX + file, hash]), glb = join(cache, name + '.glb');
        if (!existsSync(glb)) execFileSync(process.env.BPY_PYTHON || 'python3', [out['convert-anim.py'], '--',
            '--input', fbx, '--rig', out['Male_Adult_01.fbx'], '--name', name, '--output', glb], {stdio: ['ignore', 'ignore', 'inherit']});
        out[name] = glb;
    }
    Object.assign(out, bvhSources(cache));
    return out;
}
