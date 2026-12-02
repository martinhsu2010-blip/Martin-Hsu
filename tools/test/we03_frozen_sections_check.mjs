// WE-03 frozen accepted sections (Claude tooling; T-018C3 C3-C11 D-092, re-pinned after T-018C4 D-096 and T-018D D-099).
// The outside-block locks of A2/B/C1/C2a/C2b/C3 strip every authorized section, so they cannot see an edit
// inside an accepted section. This check pins each accepted section's exact text to FROZEN_AT.
// A later task may change an accepted section only through an approved, exact update of this file
// T-018E1 (D-102): C3 and D are frozen in bounded-edit mode (text pinned at FROZEN_AT; at most BOUNDED[name] base lines removed or
// changed, insertions allowed); the self-controls edit the pinned base text itself, so they never depend on where the task edits.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FROZEN_AT = '124d015429f87300719a3f2912d7b476a9180016'; // main after the T-018E1 merge (#205, D-103); A2..C2b identical to 7961aa8 (D-091), C4 to a4966fc (D-096); C3 and D carry the bounded E1 edits and are frozen as merged
const ACCEPTED = ['WE03A2-DIAG', 'WE03B-CHUNK-REGISTRY', 'WE03C1-ASSET-REGISTRY', 'WE03C2-FIXTURE', 'WE03C2B-REPLAY', 'WE03C3-VISUAL-LIFECYCLE', 'WE03C4-LOD-CONTROLLER', 'WE03D-COLLISION-LIFECYCLE', 'WE03E1-PREDICTIVE-SCHEDULER'];
const BOUNDED = { 'WE03C3-VISUAL-LIFECYCLE': 15, 'WE03D-COLLISION-LIFECYCLE': 20, 'WE03E1-PREDICTIVE-SCHEDULER': 25 }; // T-018E2 (D-105, spec v1.1 section 6): bounded env hooks, attach point, post-execution callback; FROZEN_AT text pinned
const STRICT = ACCEPTED.filter((n) => !(n in BOUNDED));

function section(text, name) {
    const begin = `// === ${name} BEGIN ===`, end = `// === ${name} END ===`;
    const b = text.indexOf(begin), e = text.indexOf(end);
    assert.ok(b >= 0 && e > b, `${name} markers present`);
    assert.equal(text.indexOf(begin, b + 1), -1, `${name} BEGIN appears once`);
    assert.equal(text.indexOf(end, e + 1), -1, `${name} END appears once`);
    return text.slice(b, e + end.length);
}
function changedBaseLines(baseText, text) { // base lines not in the longest common subsequence = removed or changed
    const a = baseText.split('\n'), b = text.split('\n'), m = a.length, n = b.length, L = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    return m - L[0][0];
}
function check(html, base) {
    for (const name of STRICT) assert.equal(section(html, name), section(base, name), `accepted section ${name} unchanged since ${FROZEN_AT.slice(0, 7)}`);
    const changed = {};
    for (const [name, max] of Object.entries(BOUNDED)) {
        changed[name] = changedBaseLines(section(base, name), section(html, name));
        assert.ok(changed[name] <= max, `${name} bounded edit: ${changed[name]} base lines removed or changed since ${FROZEN_AT.slice(0, 7)} (max ${max})`);
    }
    return changed;
}

const base = execFileSync('git', ['show', FROZEN_AT + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 });
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const changedNow = check(html, base);
// the A2..C2b text is the D-091 text (re-pinning moved no accepted line)
const old = execFileSync('git', ['show', '7961aa8605477c96b11966d4aa28f0f73d7b480a:index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 });
for (const name of ACCEPTED.slice(0, 5)) assert.equal(section(base, name), section(old, name), `${name} identical at 7961aa8 and ${FROZEN_AT.slice(0, 7)}`);
const c4pin = execFileSync('git', ['show', 'a4966fccc9e8112121fd39fcb3af059e4c9f4934:index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 });
for (const name of ['WE03C4-LOD-CONTROLLER']) assert.equal(section(base, name), section(c4pin, name), `${name} identical at a4966fc and ${FROZEN_AT.slice(0, 7)}`);

// self-controls
const c2b = section(html, 'WE03C2B-REPLAY');
assert.throws(() => check(html.replace(c2b, c2b.replace('INTERRUPT_MS = 1000', 'INTERRUPT_MS = 999')), base), /WE03C2B-REPLAY unchanged/, 'edit inside an accepted section is caught');
const c1 = section(html, 'WE03C1-ASSET-REGISTRY');
assert.throws(() => check(html.replace(c1, c1 + '\n        // === WE03C1-ASSET-REGISTRY END ==='), base), /END appears once/, 'duplicated marker is caught');

for (const [name, max] of Object.entries(BOUNDED)) { // bounded mode: k edited lines of the pinned base text count exactly k
    const cur = section(html, name), pinned = section(base, name), lines = pinned.split('\n'), edit = (k) => lines.map((l, i) => (i > 0 && i <= k ? l + ' /*x*/' : l)).join('\n');
    assert.equal(check(html.replace(cur, edit(max)), base)[name], max, `${name}: ${max} edited base lines tolerated`);
    assert.throws(() => check(html.replace(cur, edit(max + 1)), base), new RegExp(name + ' bounded edit'), `${name}: ${max + 1} edited base lines caught`);
    assert.equal(check(html.replace(cur, lines.flatMap((l, i) => (i > 0 && i % 7 === 0 ? [l, '        // inserted'] : [l])).join('\n')), base)[name], 0, `${name}: insertions only are free`);
}
const c4 = section(html, 'WE03C4-LOD-CONTROLLER');
assert.throws(() => check(html.replace(c4, c4.replace('COOLDOWN_MS: 500', 'COOLDOWN_MS: 400')), base), /WE03C4-LOD-CONTROLLER unchanged/, 'edit inside C4 is caught');
assert.doesNotThrow(() => check(html.replace('    </script>\n', '        // === WE03C5-NEXT BEGIN ===\n        const x = 1;\n        // === WE03C5-NEXT END ===\n    </script>\n'), base), 'a new section elsewhere is not this check\'s concern');
console.log(`RESULT: PASS (WE-03 accepted sections ${STRICT.join(', ')} unchanged since ${FROZEN_AT.slice(0, 7)}; bounded ${Object.entries(BOUNDED).map(([n, m]) => `${n} ${changedNow[n]}/${m}`).join(', ')}; 10 self-controls)`);
