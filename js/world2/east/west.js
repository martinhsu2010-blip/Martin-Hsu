// T-051: the worker of Golden Shore (../westcoast/worker.js) while Palm Harbour is there: the same jobs, with the streets that join the two.
// The flag comes first: with it Golden Shore's own data has the streets that join the two (../westcoast/net.js). That module
// waits for ./data.js, and what is sent to a worker whose modules still wait is lost: so the handler does not wait for them.
self.__VH_EAST = true;
const ready = import('../westcoast/jobs.js');
self.onmessage = async ({ data: { id, job, args } }) => { try { const { JOBS } = await ready, it = JOBS[job](args || {}); let r; while (!(r = it.next()).done); self.postMessage({ id, value: r.value.value }, r.value.transfer || []); } catch (e) { self.postMessage({ id, error: String(e && e.stack || e) }); } };
