// T-039: plans the city and builds its meshes and pictures off the main thread. Asked by index.js: { id, job, args }.
import { JOBS } from './jobs.js';
self.onmessage = ({ data: { id, job, args } }) => {
    try {
        const it = JOBS[job](args || {});
        let r;
        while (!(r = it.next()).done);
        self.postMessage({ id, value: r.value.value }, r.value.transfer || []);
    } catch (e) { self.postMessage({ id, error: String(e && e.stack || e) }); }
};
