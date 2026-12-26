// T-046: builds the port off the main thread.
import { run, finish } from './jobs.js';
import { restore } from './land.js';
self.onmessage = async ({ data: { id, name, args, state } }) => {
    if (state) { restore(state); return; }
    try { const it = run(name, args); let r; do r = it.next(); while (!r.done); const { value, transfer } = await finish(r.value); self.postMessage({ id, value }, transfer); }
    catch (e) { self.postMessage({ id, error: String(e && e.stack || e) }); }
};
