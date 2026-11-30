// WE-03 frozen accepted sections (Claude tooling, T-018C3 C3-C11, D-092).
// The outside-block locks of A2/B/C1/C2a/C2b strip every authorized section, so they cannot see an edit
// inside an accepted section. This check pins each accepted section's exact text to FROZEN_AT.
// A later task may change an accepted section only through an approved, exact update of this file.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FROZEN_AT = '7961aa8605477c96b11966d4aa28f0f73d7b480a'; // main after T-018C2b/C2b1 acceptance (D-091)
const ACCEPTED = ['WE03A2-DIAG', 'WE03B-CHUNK-REGISTRY', 'WE03C1-ASSET-REGISTRY', 'WE03C2-FIXTURE', 'WE03C2B-REPLAY'];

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

// self-controls
const c2b = section(html, 'WE03C2B-REPLAY');
assert.throws(() => check(html.replace(c2b, c2b.replace('INTERRUPT_MS = 1000', 'INTERRUPT_MS = 999')), base), /WE03C2B-REPLAY unchanged/, 'edit inside an accepted section is caught');
const c1 = section(html, 'WE03C1-ASSET-REGISTRY');
assert.throws(() => check(html.replace(c1, c1 + '\n        // === WE03C1-ASSET-REGISTRY END ==='), base), /END appears once/, 'duplicated marker is caught');
assert.doesNotThrow(() => check(html.replace('    </script>\n', '        // === WE03C3-VISUAL-LIFECYCLE BEGIN ===\n        const x = 1;\n        // === WE03C3-VISUAL-LIFECYCLE END ===\n    </script>\n'), base), 'a new section elsewhere is not this check\'s concern');
console.log(`RESULT: PASS (WE-03 accepted sections ${ACCEPTED.join(', ')} unchanged since ${FROZEN_AT.slice(0, 7)}; 3 self-controls)`);
