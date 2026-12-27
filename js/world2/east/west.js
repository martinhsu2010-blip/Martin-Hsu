// T-051: the worker of Golden Shore (../westcoast/worker.js) while Palm Harbour is there: the same jobs, with the streets that join the two.
// The flag comes first: with it Golden Shore's own data has the streets that join the two (../westcoast/net.js). That module
// waits for ./data.js, and what is sent to a worker whose modules still wait is lost: so the handler does not wait for them.
self.__VH_EAST = true;
// The three roads between that city and this district run outside of both lines for a while. The heights of that part come from the
// older roads, which only the main thread knows, and its squares are none of the city's: here both are handed over.
export const ready = import('../westcoast/jobs.js').then(async jobs => {
    const [{ LINKS }, land, ground, net] = await Promise.all([import('./field.js'), import('../westcoast/land.js'), import('../westcoast/ground.js'), import('../westcoast/net.js')]);
    land.setLinks(new Map(LINKS)); const S = new Set(); for (const [id, l] of LINKS) for (let q = 0; q < l.q; q += 2) { const a = net.along(net.byId[id], q); S.add(ground.cellOf(a.x, a.z)); } ground.alsoUsed(S); return jobs;
});
if (!self.__COAST) self.onmessage = async ({ data: { id, job, args } }) => { try { const { JOBS } = await ready, it = JOBS[job](args || {}); let r; while (!(r = it.next()).done); self.postMessage({ id, value: r.value.value }, r.value.transfer || []); } catch (e) { self.postMessage({ id, error: String(e && e.stack || e) }); } };
