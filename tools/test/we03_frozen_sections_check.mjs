// WE-03 frozen accepted sections (Claude tooling; T-018C3 C3-C11 D-092, re-pinned after T-018C4 D-096 and T-018D D-099).
// The outside-block locks of A2/B/C1/C2a/C2b/C3 strip every authorized section, so they cannot see an edit
// inside an accepted section. This check pins each accepted section's exact text to FROZEN_AT.
// A later task may change an accepted section only through an approved, exact update of this file
// (for a bounded edit, re-add a bounded mode whose self-controls pick lines the task did not change).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FROZEN_AT = '32fee428b5e6eb3a88157648b00ff6e316873724'; // main after the T-018D merge (#199); A2..C2b identical to 7961aa8 (D-091), C3/C4 to a4966fc (D-096)
const ACCEPTED = ['WE03A2-DIAG', 'WE03B-CHUNK-REGISTRY', 'WE03C1-ASSET-REGISTRY', 'WE03C2-FIXTURE', 'WE03C2B-REPLAY', 'WE03C3-VISUAL-LIFECYCLE', 'WE03C4-LOD-CONTROLLER', 'WE03D-COLLISION-LIFECYCLE'];

function section(text, name) {
    const begin = `// === ${name} BEGIN ===`, end = `// === ${name} END ===`;
    const b = text.indexOf(begin), e = text.indexOf(end);
    assert.ok(b >= 0 && e > b, `${name} markers present`);
    assert.equal(text.indexOf(begin, b + 1), -1, `${name} BEGIN appears once`);
    assert.equal(text.indexOf(end, e + 1), -1, `${name} END appears once`);
    return text.slice(b, e + end.length);
}
function check(html, base) {
    for (const name of ACCEPTED) assert.equal(section(html, name), section(base, name), `accepted section ${name} unchanged since ${FROZEN_AT.slice(0, 7)}`);
}

const base = execFileSync('git', ['show', FROZEN_AT + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 });
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
check(html, base);
// the A2..C2b text is the D-091 text (re-pinning moved no accepted line)
const old = execFileSync('git', ['show', '7961aa8605477c96b11966d4aa28f0f73d7b480a:index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 });
for (const name of ACCEPTED.slice(0, 5)) assert.equal(section(base, name), section(old, name), `${name} identical at 7961aa8 and ${FROZEN_AT.slice(0, 7)}`);
const c4pin = execFileSync('git', ['show', 'a4966fccc9e8112121fd39fcb3af059e4c9f4934:index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 });
for (const name of ACCEPTED.slice(5, 7)) assert.equal(section(base, name), section(c4pin, name), `${name} identical at a4966fc and ${FROZEN_AT.slice(0, 7)}`);

// self-controls
const c2b = section(html, 'WE03C2B-REPLAY');
assert.throws(() => check(html.replace(c2b, c2b.replace('INTERRUPT_MS = 1000', 'INTERRUPT_MS = 999')), base), /WE03C2B-REPLAY unchanged/, 'edit inside an accepted section is caught');
const c1 = section(html, 'WE03C1-ASSET-REGISTRY');
assert.throws(() => check(html.replace(c1, c1 + '\n        // === WE03C1-ASSET-REGISTRY END ==='), base), /END appears once/, 'duplicated marker is caught');
const c3 = section(html, 'WE03C3-VISUAL-LIFECYCLE');
assert.throws(() => check(html.replace(c3, c3.replace('MAX_ACTIVATIONS: 2', 'MAX_ACTIVATIONS: 3')), base), /WE03C3-VISUAL-LIFECYCLE unchanged/, 'edit inside C3 is caught');
const dsec = section(html, 'WE03D-COLLISION-LIFECYCLE');
assert.throws(() => check(html.replace(dsec, dsec.replace('CLEAR_STEPS: 2', 'CLEAR_STEPS: 1')), base), /WE03D-COLLISION-LIFECYCLE unchanged/, 'edit inside D is caught');
const c4 = section(html, 'WE03C4-LOD-CONTROLLER');
assert.throws(() => check(html.replace(c4, c4.replace('COOLDOWN_MS: 500', 'COOLDOWN_MS: 400')), base), /WE03C4-LOD-CONTROLLER unchanged/, 'edit inside C4 is caught');
assert.doesNotThrow(() => check(html.replace('    </script>\n', '        // === WE03C5-NEXT BEGIN ===\n        const x = 1;\n        // === WE03C5-NEXT END ===\n    </script>\n'), base), 'a new section elsewhere is not this check\'s concern');
console.log(`RESULT: PASS (WE-03 accepted sections ${ACCEPTED.join(', ')} unchanged since ${FROZEN_AT.slice(0, 7)}; 6 self-controls)`);
