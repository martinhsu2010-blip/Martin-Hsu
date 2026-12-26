import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { applyHw2, bytes, digest, hunks } from './hw2_lock.mjs';

const PRE_HW2_SHA = '496583bd55cfe38129514f5b771630eb0aba894d';
const HASH = '1458551efcd51ea6fcc1faea41eba9a13baadded2f995992acae2c0feb95a936';
const root = new URL('../../', import.meta.url);
const git = (...args) => execFileSync('git', args, {cwd:root, encoding:'utf8', maxBuffer:4e6});
const base = git('show', PRE_HW2_SHA + ':index.html');
const html = fs.readFileSync(new URL('index.html', root), 'utf8');
const ids = 'F1 F1 A1 E1 T1 E2 E2 G1 G14 G14 G2 G12 G3 G3 G13 H1 G4 G5 G6 H1 B3b G7 P1 P1 C3 H2 H2 B4 H2 G8 C4 C3 C3 D3 C8 H2 C6 D1 D1 C9 C9 C9 B1 D2 D2 D4 D1 D3 D3 T2 G9 G9 A1 A1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 V1 G6 G6 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 T043 V1 V1 V1 V1 V1'.split(' ');
const gates = new Set([...ids.filter(id => id.startsWith('G')), 'G10', 'G11']);
const features = new Set([...ids.filter(id => !id.startsWith('G')), 'A2','B2','C1','C2','C5','C10','D5','D6']);
assert.ok(gates.size <= 15 && features.size <= 31); // 31: T-042 and T-043 each added one label
assert.equal(hunks.length, ids.length);
const [added, removed] = git('diff','--numstat',PRE_HW2_SHA,'--','index.html').split(/\s+/).map(Number);
assert.ok(added <= 600);
console.log({added,removed,gates:gates.size,features:features.size});
function strip(s) {
    return s.replace(/^        \/\/ === (T022-SITE-A-V2|T023-CITY-INSTALL|T032-WORLD2-INSTALL) BEGIN ===\n[\s\S]*?^        \/\/ === \1 END ===\n/gm, '');
}
const frozen = [...base.matchAll(/^        \/\/ === (WE03[\w-]+) BEGIN ===\n[\s\S]*?^        \/\/ === \1 END ===\n/gm)];
assert.equal(frozen.length, 10);
function site(old) {
    const pos = base.indexOf(old);
    assert.ok(pos >= 0 && !/WE03|T022|T023|T032|recordFps\.interrupt\("teleport"\)/.test(old));
    assert.ok(strip(base).includes(old));
    assert.ok(!frozen.some(m => pos < m.index + m[0].length && pos + old.length > m.index), 'frozen overlap');
}
hunks.forEach(([old],i) => {
    site(old);
    console.log(i+1, ids[i], 'line',base.slice(0,base.indexOf(old)).split('\n').length);
});
const pin = data => assert.equal(digest(data), HASH);
pin(bytes);
const expected = strip(applyHw2(base));
const verify = s => assert.ok(strip(s) === expected, 'unlisted edit');
verify(html);
const count = s => (strip(s).match(/SHOWCASE_SITE_A/g) || []).length;
assert.equal(count(base), count(html));
assert.throws(() => verify('x'+html), /unlisted edit/);
assert.throws(() => applyHw2(base+hunks[0][0]), /old count/);
assert.throws(() => site('        function createFpsReadout() {'), /frozen overlap/);
assert.throws(() => pin(bytes+' '), assert.AssertionError);
const checks = fs.readdirSync(new URL('tools/test/',root)).filter(n => /^we03_(a2|b|c1|c2|c2b|c3|c4|d|e1|e2)_.*_check\.mjs$/.test(n));
assert.equal(checks.length,10);
for (const name of checks) {
    console.log('Running',name);
    execFileSync(process.execPath,['tools/test/'+name],{cwd:root,stdio:'inherit'});
}
console.log('RESULT: PASS H-W2 lock');
