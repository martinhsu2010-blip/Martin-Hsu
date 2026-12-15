import { fwdHw2 } from './hw2_lock.mjs';
// T-020A2ab lock maintenance (D-199): maps the PRE-section BASE index.html text forward by the exact accepted T-020A2a/b runtime hunks, so the WE-03 outside-section locks stay byte-exact for everything else. Applied only when the repo index.html contains the accepted change; any other player-branch edit still fails the locks.
import fs from 'node:fs';
export const A2AB_HUNKS = [
 [
  "                    const shiftCut = this.shiftTimer > 0 ? 0.35 : 1.0;\n\n                    let engineForce = 0;\n                    let brakeForce = 0;\n\n                    if (gas) {",
  "                    const shiftCut = this.shiftTimer > 0 ? 0.35 : 1.0;\n\n                    const handbrake = INPUT.space;\n                    let engineForce = 0;\n                    let brakeForce = 0;\n                    let boostRearGrip = false;\n                    const monsterRamp = !handbrake && !gas && brk && forwardSpeed > 2.0 && this.archetype === 'MONSTER';\n\n                    if (gas) {"
 ],
 [
  "                    } else if (brk) {\n                        if (forwardSpeed > 2.0) {\n                            brakeForce = 100;\n                        } else if (forwardSpeed > -22) {\n                            engineForce = 1950;\n                        }\n                    } else {\n                        brakeForce = 6;\n                    }\n\n                    // 手煞車甩尾\n                    const handbrake = INPUT.space;\n                    if (handbrake) {\n                        this.vehicle.wheelInfos[2].frictionSlip = 0.85;\n                        this.vehicle.wheelInfos[3].frictionSlip = 0.85;\n                        this.vehicle.setBrake(65, 2);\n                        this.vehicle.setBrake(65, 3);",
  "                    } else if (brk) {\n                        if (forwardSpeed > 2.0) {\n                            if (monsterRamp) {\n                                this._rampT = (this._rampT || 0) + dt;\n                                brakeForce = 100 * Math.min(1, this._rampT / 0.30);\n                            } else {\n                                brakeForce = 100;\n                            }\n                            boostRearGrip = true;\n                        } else if (forwardSpeed > -22) {\n                            engineForce = 1950;\n                        }\n                    } else {\n                        brakeForce = 6;\n                        boostRearGrip = true;\n                    }\n                    if (!monsterRamp && this._rampT) this._rampT = 0;\n\n                    // 手煞車甩尾\n                    if (handbrake) {\n                        this.vehicle.wheelInfos[2].frictionSlip = 0.85;\n                        this.vehicle.wheelInfos[3].frictionSlip = 0.85;\n                        this._a2RearGripOwned = false;\n                        this.vehicle.setBrake(65, 2);\n                        this.vehicle.setBrake(65, 3);"
 ],
 [
  "                        }\n                    } else {\n                        this.vehicle.wheelInfos[2].frictionSlip = 3.1;\n                        this.vehicle.wheelInfos[3].frictionSlip = 3.1;\n                        for (let i = 0; i < 4; i++) {\n                            this.vehicle.setBrake(brakeForce, i);",
  "                        }\n                    } else {\n                        const rearGrip = boostRearGrip ? 3.1 * 1.10 : 3.1;\n                        this.vehicle.wheelInfos[2].frictionSlip = rearGrip;\n                        this.vehicle.wheelInfos[3].frictionSlip = rearGrip;\n                        this._a2RearGripOwned = boostRearGrip;\n                        for (let i = 0; i < 4; i++) {\n                            this.vehicle.setBrake(brakeForce, i);"
 ],
 [
  "            } else {\n                const car = STATE.currentVehicle;\n                STATE.mode = 'FOOT';\n                const cPos = car.chassisBody.position;",
  "            } else {\n                const car = STATE.currentVehicle;\n                if (car._a2RearGripOwned) {\n                    car.vehicle.wheelInfos[2].frictionSlip = 3.1;\n                    car.vehicle.wheelInfos[3].frictionSlip = 3.1;\n                    car._a2RearGripOwned = false;\n                }\n                if (car._rampT > 0) {\n                    for (let i = 0; i < 4; i++) car.vehicle.setBrake(100, i);\n                    car._rampT = 0;\n                }\n                STATE.mode = 'FOOT';\n                const cPos = car.chassisBody.position;"
 ]
];
// T-020C1 S1 (D-219/D-221): ring-only ordinary lookahead; forward-maps the pre-section BASE by the exact accepted hunk, keyed on its unique marker line.
export const C1_MARKER = "if (route.surface === 'ring' && !tightTurn) {";
export const C1_HUNK = [
  "                const tgt = route[(best + lookAhead) % n];\n",
  "                let tgt = route[(best + lookAhead) % n];\n                if (route.surface === 'ring' && !tightTurn) {\n                    const want = 7 + speed * 0.55; let c = 0, k = 0;\n                    for (; k < 16; k++) {\n                        const a = route[(best + k) % n], b = route[(best + k + 1) % n], sg = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.z - a.z) * (b.z - a.z));\n                        if (want < c + sg * 0.5) break;\n                        c += sg;\n                    }\n                    if (k < 16) tgt = route[(best + k) % n];\n                }\n"
];
export function fwdA2ab(s) {
    const cur = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    if (!cur.includes('const monsterRamp = ')) return s;
    for (const [o, n] of A2AB_HUNKS) { if (s.split(o).length - 1 !== 1) throw new Error('A2AB lock: pre-section BASE lacks the expected unchanged hunk'); s = s.replace(o, () => n); }
    if (cur.includes(C1_MARKER)) { if (s.split(C1_HUNK[0]).length - 1 !== 1) throw new Error('C1 lock: pre-section BASE lacks the expected unchanged line'); s = s.replace(C1_HUNK[0], () => C1_HUNK[1]); }
    return fwdHw2(s);
}
