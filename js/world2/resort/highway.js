// T-058. Stations in metres from the town. The worker must never read its script URL.
import { along } from './net.js';

export const enabled = typeof document === 'undefined'
    ? !!globalThis.__HIGHWAY || /(?:^| )highway(?: |$)/.test(globalThis.name || '')
    : new URLSearchParams(location.search).get('highway') !== '0';      // on by default since D-427
export const chunks = 8, span = 24, first = 168, last = 1704;
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t*t*(3-2*t); };
export const halfAt = (s, length) => 5 + 6 * smooth((s - 26) / 114) - smooth((s - length + 110) / 100);
export function section(st, s) {
    const a = along(st, s - 6), b = along(st, s + 6), c = along(st, s);
    const dx = b.x-a.x, dz = b.z-a.z, l = Math.hypot(dx,dz);
    const h = halfAt(s, st.length);
    return { s, h, yaw: Math.atan2(-dz, dx), at: (o, y = 0) => [c.x-dz/l*o, c.y+y, c.z+dx/l*o] };
}
export function* intervals(st, chunk = 0, count = 1) {
    const start = chunk * 240, end = chunk === count-1 ? st.length : start+240;
    let a = section(st, start);
    for (let s = start; s < end; s += 4) {
        const b = section(st, Math.min(s+4,end));
        yield [a,b];
        a = b;
    }
}
export const guarded = (st, s) => s >= 24 && s < st.length-4;
export const lamp = s => s >= 48 && s % span === 0;

// Sample four traffic lanes once. No vector/array construction in the frame loop.
export function traffic(st, mesh, place) {
    const n = Math.ceil(st.length/4), lanes = new Float32Array((n+1)*12);
    for (let i = 0; i <= n; i++) {
        const a = section(st, st.length*i/n);
        for (let j = 0; j < 4; j++) {
            const offset = j%2 ? 2 + (a.h-5)*.16 : 2 + (a.h-5)*.86;
            lanes.set(a.at(j < 2 ? offset : -offset,.045), i*12+j*3);
        }
    }
    const count = mesh.instanceMatrix.count;
    let time = 0;
    return (dt,x,z) => {
        time += dt;
        let visible = 0;
        for (let i = 0; i < count; i++) {
            const j = i%4, dir = j < 2 ? 1 : -1;
            const s = (i/count + time*dir*19/st.length + 1) % 1;
            const u = (s < 0 ? s+1 : s)*n, k = Math.min(n-1,Math.floor(u)), t = u-k, p = k*12+j*3;
            const dx = lanes[p+12]-lanes[p], dz = lanes[p+14]-lanes[p+2];
            const X = lanes[p]+dx*t, Z = lanes[p+2]+dz*t;
            if ((X-x)**2 + (Z-z)**2 > 450**2) continue;
            const Y = lanes[p+1] + (lanes[p+13]-lanes[p+1])*t;
            place(mesh.instanceMatrix.array, visible*16, X,Y,Z,Math.atan2(dir*dx,dir*dz),1);
            visible++;
        }
        mesh.count = visible;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.visible = mesh.shown && visible > 0;
    };
}
