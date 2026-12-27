// T-050 stage 2: plans the uptown quarter and builds its meshes off the main thread. Asked by ../oldtown/index.js: { id, job, args }.
import { quarter } from './build.js';
const waiting = [], failed = e => String(e && e.stack || e);
let run = m => waiting.push(m);
self.onmessage = ({ data }) => run(data);
const go = f => { run = f; waiting.splice(0).forEach(f); };
quarter().then(JOBS => go(({ id, job, args }) => {
    try {
        const it = JOBS[job](args || {}); let r;
        while (!(r = it.next()).done);
        self.postMessage({ id, value: r.value.value }, r.value.transfer || []);
    } catch (e) { self.postMessage({ id, error: failed(e) }); }
})).catch(e => go(({ id }) => self.postMessage({ id, error: failed(e) })));
