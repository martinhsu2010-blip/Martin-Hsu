import fs from 'node:fs';
import { createHash } from 'node:crypto';

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export const bytes = fs.readFileSync(new URL('../world2/hw2_hunks.json', import.meta.url));
export const hunks = JSON.parse(bytes);

export function applyHw2(s, pairs = hunks) {
    for (const [old, next] of pairs) {
        if (!old || s.split(old).length !== 2) throw Error('H-W2 old count != 1: ' + old);
        s = s.replace(old, () => next);
    }
    return s;
}

export function fwdHw2(s) {
    const html = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    return html.includes('const WORLD2_ACTIVE =') ? applyHw2(s) : s;
}
