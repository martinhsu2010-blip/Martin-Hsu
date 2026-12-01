// WE-03 frozen accepted sections (Claude tooling, T-018C3 C3-C11, D-092).
// The outside-block locks of A2/B/C1/C2a/C2b strip every authorized section, so they cannot see an edit
// inside an accepted section. This check pins each accepted section's exact text to FROZEN_AT.
// A later task may change an accepted section only through an approved, exact update of this file.
// C3 (accepted D-094) is frozen in bounded-edit mode for T-018C4 (D-095, C4-C13): its text at C3_FROZEN_AT is pinned and at most
// C3_MAX_CHANGED of its lines may be removed or changed (insertions allowed; they count in the task's line ceiling).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FROZEN_AT = '7961aa8605477c96b11966d4aa28f0f73d7b480a'; // main after T-018C2b/C2b1 acceptance (D-091)
const ACCEPTED = ['WE03A2-DIAG', 'WE03B-CHUNK-REGISTRY', 'WE03C1-ASSET-REGISTRY', 'WE03C2-FIXTURE', 'WE03C2B-REPLAY'];
const C3 = 'WE03C3-VISUAL-LIFECYCLE', C3_FROZEN_AT = 'e745be591f63fbaf1b89d71b1e965803aba7f9b5', C3_MAX_CHANGED = 40; // main after T-018C3 acceptance (D-094)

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
function check(html, base, c3base) {
    for (const name of ACCEPTED) assert.equal(section(html, name), section(base, name), `accepted section ${name} unchanged since ${FROZEN_AT.slice(0, 7)}`);
    const changed = changedBaseLines(section(c3base, C3), section(html, C3));
    assert.ok(changed <= C3_MAX_CHANGED, `${C3} bounded edit: ${changed} base lines removed or changed since ${C3_FROZEN_AT.slice(0, 7)} (max ${C3_MAX_CHANGED})`);
    return changed;
}

const base = execFileSync('git', ['show', FROZEN_AT + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 });
const c3base = execFileSync('git', ['show', C3_FROZEN_AT + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 });
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const c3changed = check(html, base, c3base);

// self-controls
const c2b = section(html, 'WE03C2B-REPLAY');
assert.throws(() => check(html.replace(c2b, c2b.replace('INTERRUPT_MS = 1000', 'INTERRUPT_MS = 999')), base, c3base), /WE03C2B-REPLAY unchanged/, 'edit inside an accepted section is caught');
const c1 = section(html, 'WE03C1-ASSET-REGISTRY');
assert.throws(() => check(html.replace(c1, c1 + '\n        // === WE03C1-ASSET-REGISTRY END ==='), base, c3base), /END appears once/, 'duplicated marker is caught');
assert.doesNotThrow(() => check(html.replace('    </script>\n', '        // === WE03C4-LOD-CONTROLLER BEGIN ===\n        const x = 1;\n        // === WE03C4-LOD-CONTROLLER END ===\n    </script>\n'), base, c3base), 'a new section elsewhere is not this check\'s concern');
{   // C3 bounded edit: insertions free, 40 changed lines tolerated, 41 caught
    const c3 = section(html, C3), lines = c3.split('\n'), edit = (k) => lines.map((l, i) => (i > 0 && i <= k ? l + ' // x' : l)).join('\n');
    assert.equal(check(html.replace(c3, lines.flatMap((l, i) => (i > 0 && i % 10 === 0 ? [l, '        // inserted'] : [l])).join('\n')), base, c3base), c3changed, 'C3 insertions only are allowed');
    assert.doesNotThrow(() => check(html.replace(c3, edit(C3_MAX_CHANGED - c3changed)), base, c3base), 'C3 changes up to the bound are allowed');
    assert.throws(() => check(html.replace(c3, edit(C3_MAX_CHANGED - c3changed + 1)), base, c3base), /bounded edit/, 'C3 changes over the bound are caught');
    assert.throws(() => check(html.replace(c3, c3.replace('// === WE03C3-VISUAL-LIFECYCLE END ===', '')), base, c3base), /markers present/, 'C3 marker removal is caught');
}
console.log(`RESULT: PASS (WE-03 accepted sections ${ACCEPTED.join(', ')} unchanged since ${FROZEN_AT.slice(0, 7)}; ${C3} ${c3changed}/${C3_MAX_CHANGED} base lines changed since ${C3_FROZEN_AT.slice(0, 7)}; 7 self-controls)`);
