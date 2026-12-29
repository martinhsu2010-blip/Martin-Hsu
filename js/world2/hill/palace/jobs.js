// T-057 stage C: what is built for the halls, as named jobs with plain arrays as results: for worker.js, or without one on the page.
import { part, halls } from '../castle.js';
import { carve } from './carve.js';
import { outside } from './outside.js';
import { plain } from './shell.js';
halls.open = true;
export const JOBS = {
    part: ({ i, lod }) => carve(part(i, lod)),
    outside: ({ i, lod }) => outside(i, lod),
    room: ({ id, lod, bare }) => plain(id, lod)
};
