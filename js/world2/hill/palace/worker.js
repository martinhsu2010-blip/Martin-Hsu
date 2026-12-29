// T-057 stage C: builds the halls and the castle with its doors open off the main thread. Asked by index.js: { id, job, args }.
import { JOBS } from './jobs.js';
self.onmessage = ({ data: { id, job, args } }) => { try { const value = JOBS[job](args); self.postMessage({ id, value }, [value.data.buffer || value.data]); } catch (e) { self.postMessage({ id, error: String(e && e.stack || e) }); } };
