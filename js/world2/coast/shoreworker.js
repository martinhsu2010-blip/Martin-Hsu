// T-052 stage 2: the worker of the beaches (shores.js); the jobs are in shorejobs.js. What is sent before they are there waits.
let JOBS = null; const waiting = [];
function run({ id, job, args }) { try { const it = JOBS[job](args || {}); let r; while (!(r = it.next()).done); self.postMessage({ id, value: r.value.value }, r.value.transfer || []); } catch (e) { self.postMessage({ id, error: String(e && e.stack || e) }); } }
self.onmessage = ({ data }) => { if (JOBS) run(data); else waiting.push(data); };
import('./shorejobs.js').then(m => { JOBS = m.JOBS; waiting.splice(0).forEach(run); }, e => { for (const { id } of waiting.splice(0)) self.postMessage({ id, error: String(e && e.stack || e) }); });
