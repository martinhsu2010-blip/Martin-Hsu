// T-044: append the eight CMU-captured jump clips to an existing models/people/hero.glb without requiring bpy.
// Mesh, skin, textures, and existing animations stay identical.
//   node tools/people/append_jumps.mjs [--cache DIR] [--in FILE] [--out FILE]
import {statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';
import {EXTTextureWebP} from '@gltf-transform/extensions';
import {CMU_COMMIT, bvhSources} from './sources.mjs';
import {appendJumpClips} from './jump_clips.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../..');
const arg = (name, value) => { const i = process.argv.indexOf(name); return i < 0 ? value : process.argv[i + 1]; };
const cache = resolve(arg('--cache', join(tmpdir(), 'vh-people')));
const IN = resolve(arg('--in', join(root, 'models/people/hero.glb')));
const OUT = resolve(arg('--out', IN));

const io = new NodeIO().registerExtensions([EXTTextureWebP]);
const bvh = bvhSources(cache);
const doc = await io.read(IN);
const report = appendJumpClips(doc, bvh);
await io.write(OUT, doc);

console.log(JSON.stringify({
    cmuCommit: CMU_COMMIT,
    bytes: statSync(OUT).size,
    clips: report,
}, null, 1));
