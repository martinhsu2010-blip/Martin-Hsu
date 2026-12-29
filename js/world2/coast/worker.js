// T-052: the city's worker (../westcoast/worker.js) for ?coast=1: the same jobs and those of the coast. It asks for its modules
// itself, so what is sent before they are there waits.
self.__COAST = true; let JOBS = null; const waiting = [];
// With Palm Harbour (?east, ../westcoast/index.js) the city's jobs are those of ../east/west.js. The flag stands before any import.
// Told by its name, not by its address: that loses what follows the ? when the service worker answers from the cache.
const EAST = self.name === 'east'; if (EAST) self.__VH_EAST = true;
function run({ id, job, args }) {
    try { const it = JOBS[job](args || {}); let r; while (!(r = it.next()).done); self.postMessage({ id, value: r.value.value }, r.value.transfer || []); } catch (e) { self.postMessage({ id, error: String(e && e.stack || e) }); }
}
self.onmessage = ({ data }) => { if (JOBS) run(data); else waiting.push(data); };
Promise.all([EAST ? import('../east/west.js').then(m => m.ready) : import('../westcoast/jobs.js'), import('./jobs.js')]).then(([a, b]) => { JOBS = { ...a.JOBS, ...b.JOBS }; waiting.splice(0).forEach(run); }, e => { for (const { id } of waiting.splice(0)) self.postMessage({ id, error: String(e && e.stack || e) }); });
