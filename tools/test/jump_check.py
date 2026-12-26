"""T-044: browser acceptance gates for player jump, fall, landing and animation blending.
Run at repository root with Playwright 1.55.0:
  python3 tools/test/jump_check.py [--only j1,j2,j3,j4,j5,j6] [--media DIR] [PROFILE]

j1  Table numbers (press-to-takeoff, visible foot rise, going up, coming down, recovery, move-cancel)
    for standing (0 m/s), walking (1.7 m/s), fast walk (4.2 m/s), and sprinting (8.8 m/s) on BOTH maps.
j2  Keyboard Space, touch button #btn-foot-jump, and gamepad X (pad.space): one press one jump; held button one jump;
    no re-jump mid-air or during recovery.
j3  60 s walking and sprinting over kerbs, stairs and slopes across all 6 World 2 cities:
    zero fall or landing state triggers.
j4  Drops of 1 m, 3 m and 10 m: JumpFall pose, fall speed cap near 20 m/s, deep landing > 2.0 m
    (0.60 s, movement held 0.35 s, no damage), no passing through floors.
j5  Car entry mid-air, teleport mid-air, menu open mid-air: no stuck pose or stuck movement.
j6  Side-view screenshot strips of standing & running jumps + short game-camera MP4 video (into --media).
"""
import argparse
import base64
import http.server
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'world2'))
from hw2_check import INIT, Quiet, SAVE  # noqa: E402

NEW, OLD = '?', '?world=1'

HELPERS = r"""() => {
    const {PLAYER: P, THREE: T, INPUT, CAM, STATE, WORLD, physicsWorld: pw, updateTrafficPhysics,
           toggleEnterExitCar, teleportTo, openGameHub, closeModals, renderer, scene, camera,
           updateCameraAndLights, __th} = __VH;
    const v = new T.Vector3();
    const bodyMesh = (() => { let found = null; P.group.traverse(o => { if (o.isSkinnedMesh && o.name === 'Body') found = o; }); return found; })();
    const footIdx = [];
    if (bodyMesh) {
        const pos = bodyMesh.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.25) footIdx.push(i);
    }
    const J = window.J = {};
    J.step = (n = 1, dt = 1 / 60) => {
        for (let i = 0; i < n; i++) {
            updateTrafficPhysics();
            pw.step(1 / 60, dt, 3);
            P.updatePlayer(dt);
            WORLD.vehicles.forEach(veh => veh.update(dt));
        }
    };
    J.soleY = () => {
        P.group.updateMatrixWorld(true);
        if (!bodyMesh) return P.group.position.y;
        bodyMesh.skeleton.update();
        let lo = 1e9;
        for (const i of footIdx) {
            bodyMesh.getVertexPosition(i, v);
            bodyMesh.localToWorld(v);
            if (v.y < lo) lo = v.y;
        }
        return lo;
    };
    J.totalWeight = () => {
        let w = 0;
        for (const a of Object.values(P.actions)) if (a.enabled && a.getEffectiveWeight() > 0) w += a.getEffectiveWeight();
        for (const a of Object.values(P.jumpActions || {})) if (a.enabled && a.getEffectiveWeight() > 0) w += a.getEffectiveWeight();
        return w;
    };
    J.go = (speed, yaw = 0) => {
        const run = speed > 4.2;
        const mag = speed > 0 ? speed / (run ? 8.8 : 4.2) : 0;
        INPUT.shift = run;
        INPUT.joyActive = speed > 0;
        INPUT.joyX = 0;
        INPUT.joyY = speed > 0 ? -mag : 0;
        INPUT.forward = INPUT.backward = INPUT.left = INPUT.right = false;
        CAM.yaw = yaw;
    };
    J.clearInput = () => {
        INPUT.forward = INPUT.backward = INPUT.left = INPUT.right = INPUT.space = INPUT.shift = INPUT.joyActive = false;
        INPUT.joyX = INPUT.joyY = 0;
    };
    J.flatSpot = () => {
        J.clearInput();
        if (globalThis.__VH_W2_ACTIVE) {
            // Wide, flat, unobstructed north-south roadway center in Tokyo (flat asphalt for > 40 m along heading 0)
            teleportTo(824, -1258, 0);
        } else {
            teleportTo(98, 22, 0);
        }
        J.step(60);
    };
}"""


class Page:
    def __init__(self, a, profile, query=NEW, viewport=(640, 360)):
        self.ctx = a.browser.new_context(
            viewport={'width': viewport[0], 'height': viewport[1]},
            service_workers='block',
            user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[profile.split('_')[0]],
        )
        self.errors = []
        self.page = p = self.ctx.new_page()
        p.set_default_timeout(120000)
        p.on('pageerror', lambda e: self.errors.append(e.stack or str(e)))
        p.add_init_script('(' + INIT + ')(' + json.dumps(dict(profile=profile, save=SAVE)) + ')')
        p.goto(a.url + query, wait_until='domcontentloaded')
        p.wait_for_function('window.firstFrame?.done')
        p.wait_for_load_state('networkidle')
        p.wait_for_function('!!__VH.PLAYER.mixer && Object.keys(__VH.PLAYER.jumpActions || {}).length === 8')
        p.evaluate('() => { __VH.STATE.pauseRender = true; }')
        p.evaluate(HELPERS)

    def __call__(self, code, arg=None):
        return self.page.evaluate(code, arg)

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.ctx.close()


MEASURE_JUMP = r"""(cfg) => {
    const {PLAYER: P, INPUT} = __VH, dt = 1 / 60;
    const yaw = 0;
    J.flatSpot();
    // Measure standing reference sole offset relative to body Y.
    J.step(30);
    const standSoleOffset = J.soleY() - P.body.position.y;

    // Bring player to requested horizontal speed along flat road axis.
    if (cfg.speed > 0) {
        J.go(cfg.speed, yaw);
        J.step(30);
    }
    const baseBodyY = P.body.position.y;
    const baseStandSole = baseBodyY + standSoleOffset;
    const speedAtPress = Math.hypot(P.body.velocity.x, P.body.velocity.z);
    const standVariant = speedAtPress <= 2.4;

    // Press jump for 2 frames then release. For walking (<= 2.4 m/s), release walk on landing so full 0.28 s recovery is measured.
    let tTakeoff = null, tApex = null, tLand = null, tRecDone = null;
    let maxSole = -1e9, maxBodyY = baseBodyY, minCrouchSole = 1e9, maxCrouchSole = -1e9;
    let minW = 1e9, maxW = -1e9;
    const states = new Set();

    INPUT.space = true;
    for (let i = 1; i <= 140; i++) {
        if (i === 3) INPUT.space = false;
        if (standVariant && tLand !== null) J.go(0, yaw);
        J.step(1, dt);
        const t = i * dt;
        const st = P._jmp.state;
        states.add(st);
        const sole = J.soleY();
        const w = J.totalWeight();
        if (w < minW) minW = w;
        if (w > maxW) maxW = w;
        if (st === 'ANTICIPATE') {
            minCrouchSole = Math.min(minCrouchSole, sole - baseStandSole);
            maxCrouchSole = Math.max(maxCrouchSole, sole - baseStandSole);
        }
        if (tTakeoff === null && P.body.position.y > baseBodyY + 0.015) tTakeoff = t;
        if (tTakeoff !== null && tLand === null) {
            if (sole > maxSole) maxSole = sole;
            if (P.body.position.y > maxBodyY) { maxBodyY = P.body.position.y; tApex = t; }
            if (st === 'LAND') tLand = t;
        }
        if (tLand !== null && tRecDone === null && st === 'GROUND') {
            tRecDone = t;
            break;
        }
    }
    J.clearInput();

    // Also test standing recovery move-cancel after 0.10 s when speed === 0.
    let cancelTime = null;
    if (cfg.speed === 0) {
        J.flatSpot();
        INPUT.space = true;
        let landAt = null;
        for (let i = 1; i <= 140; i++) {
            if (i === 3) INPUT.space = false;
            if (landAt !== null) J.go(4.2, yaw);
            J.step(1, dt);
            const t = i * dt;
            if (landAt === null && P._jmp.state === 'LAND') landAt = t;
            else if (landAt !== null && P._jmp.state === 'GROUND') { cancelTime = +(t - landAt).toFixed(3); break; }
        }
        J.clearInput();
    }

    return {
        speedAtPress: +speedAtPress.toFixed(2),
        variant: standVariant ? 'stand' : 'move',
        pressToTakeoff: tTakeoff !== null ? +tTakeoff.toFixed(3) : null,
        riseVisibleFeet: +(maxSole - baseStandSole).toFixed(3),
        riseBody: +(maxBodyY - baseBodyY).toFixed(3),
        goingUp: (tApex !== null && tTakeoff !== null) ? +(tApex - tTakeoff).toFixed(3) : null,
        comingDown: (tLand !== null && tApex !== null) ? +(tLand - tApex).toFixed(3) : null,
        recovery: (tRecDone !== null && tLand !== null) ? +(tRecDone - tLand).toFixed(3) : null,
        cancelTime,
        crouchSoleDelta: minCrouchSole < 1e8 ? [+minCrouchSole.toFixed(3), +maxCrouchSole.toFixed(3)] : null,
        weightRange: [+minW.toFixed(3), +maxW.toFixed(3)],
        states: [...states],
    };
}"""


def j1(a, profile):
    row, ok = {}, True
    cases = [('standing', 0), ('walking', 1.7), ('fastwalk', 4.2), ('sprinting', 8.8)]
    for map_name, query in (('new', NEW), ('old', OLD)):
        row[map_name] = {}
        with Page(a, profile, query) as p:
            for label, spd in cases:
                m = p(MEASURE_JUMP, dict(speed=spd))
                row[map_name][label] = m
                stand = spd <= 2.4
                pt = m['pressToTakeoff']
                up = m['goingUp']
                dn = m['comingDown']
                rec = m['recovery']
                pt_ok = pt is not None and ((0.10 <= pt <= 0.16) if stand else (0.05 <= pt <= 0.09))
                rise_ok = 0.50 <= m['riseVisibleFeet'] <= 0.60
                up_ok = up is not None and (0.31 <= up <= 0.37)
                dn_ok = dn is not None and (0.185 <= dn <= 0.245)
                rec_ok = rec is not None and ((0.25 <= rec <= 0.32) if stand else (0.06 <= rec <= 0.12))
                cancel_ok = (m['cancelTime'] is None) or (0.09 <= m['cancelTime'] <= 0.14)
                w_ok = m['weightRange'][0] >= 0.95 and m['weightRange'][1] <= 1.05
                c_ok = m['crouchSoleDelta'] is None or (abs(m['crouchSoleDelta'][0]) <= 0.06 and abs(m['crouchSoleDelta'][1]) <= 0.06)
                case_ok = pt_ok and rise_ok and up_ok and dn_ok and rec_ok and cancel_ok and w_ok and c_ok and not p.errors
                m['pass'] = case_ok
                ok = ok and case_ok
    return ok, row


def j2(a, profile):
    row, ok = {}, True
    with Page(a, profile, NEW) as p:
        p('J.flatSpot()')
        # 1) Keyboard Space: short press = 1 jump
        p('() => { __VH.PLAYER._jmp.jumpCount = 0; }')
        p.page.keyboard.down('Space')
        p('() => J.step(4)')
        p.page.keyboard.up('Space')
        p('() => J.step(90)')
        kb_short = p('() => ({count: __VH.PLAYER._jmp.jumpCount, state: __VH.PLAYER._jmp.state})')

        # 2) Keyboard Space held continuously for 2.0 s = still 1 jump
        p('() => { __VH.PLAYER._jmp.jumpCount = 0; }')
        p.page.keyboard.down('Space')
        p('() => J.step(120)')
        kb_hold = p('() => ({count: __VH.PLAYER._jmp.jumpCount, state: __VH.PLAYER._jmp.state})')
        p.page.keyboard.up('Space')
        p('() => J.step(10)')

        # 3) Keyboard Space pressed again mid-air and during recovery = still 1 jump
        p('() => { __VH.PLAYER._jmp.jumpCount = 0; }')
        p.page.keyboard.down('Space'); p('() => J.step(2)'); p.page.keyboard.up('Space')
        p('() => { for (let i = 0; i < 40 && __VH.PLAYER._jmp.state !== "AIR"; i++) J.step(1); }')
        mid_st = p('() => __VH.PLAYER._jmp.state')
        p.page.keyboard.down('Space'); p('() => J.step(2)'); p.page.keyboard.up('Space')
        p('() => { for (let i = 0; i < 60 && __VH.PLAYER._jmp.state !== "LAND"; i++) J.step(1); }')
        rec_st = p('() => __VH.PLAYER._jmp.state')
        p.page.keyboard.down('Space'); p('() => J.step(2)'); p.page.keyboard.up('Space')
        p('() => J.step(40)')
        kb_mid = p('() => ({count: __VH.PLAYER._jmp.jumpCount, state: __VH.PLAYER._jmp.state})')
        kb_mid['midState'] = mid_st
        kb_mid['recState'] = rec_st

        # 4) Touch button #btn-foot-jump: tap = 1 jump, hold 2.0 s = 1 jump, release + tap = 2 jumps
        touch = p(r"""() => {
            const btn = document.getElementById('btn-foot-jump');
            const fire = type => btn.dispatchEvent(new Event(type, {bubbles: true, cancelable: true}));
            __VH.PLAYER._jmp.jumpCount = 0;
            fire('pointerdown'); J.step(4); fire('pointerup'); J.step(90);
            const tap1 = __VH.PLAYER._jmp.jumpCount;
            fire('pointerdown'); J.step(120);
            const hold1 = __VH.PLAYER._jmp.jumpCount;
            fire('pointerup'); J.step(6);
            fire('pointerdown'); J.step(4); fire('pointerup'); J.step(90);
            const tap2 = __VH.PLAYER._jmp.jumpCount;
            return {tap1, hold1, tap2, state: __VH.PLAYER._jmp.state};
        }""")

        # 5) Gamepad X button (button 2 -> pad.space): tap = 1 jump, hold 2.0 s = 1 jump, mid-air/recovery press = 0 extra, release + tap = 1 jump
        gamepad = p(r"""() => {
            const orig = navigator.getGamepads;
            const btns = Array.from({length: 16}, () => ({pressed: false, value: 0}));
            const mock = {id: 'Mock Standard Gamepad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: btns};
            navigator.getGamepads = () => [mock];
            const setX = on => { btns[2].pressed = !!on; btns[2].value = on ? 1 : 0; };
            __VH.PLAYER._jmp.jumpCount = 0;
            J.step(4);
            // Short tap X
            setX(true); J.step(4); setX(false); J.step(90);
            const tap1 = __VH.PLAYER._jmp.jumpCount;
            // Hold X continuously for 2.0 s
            setX(true); J.step(120);
            const hold1 = __VH.PLAYER._jmp.jumpCount;
            setX(false); J.step(10);
            // Tap X, then re-press X mid-air and during recovery
            setX(true); J.step(2); setX(false);
            for (let i = 0; i < 40 && __VH.PLAYER._jmp.state !== 'AIR'; i++) J.step(1);
            const midSt = __VH.PLAYER._jmp.state;
            setX(true); J.step(2); setX(false);
            for (let i = 0; i < 60 && __VH.PLAYER._jmp.state !== 'LAND'; i++) J.step(1);
            const recSt = __VH.PLAYER._jmp.state;
            setX(true); J.step(2); setX(false);
            J.step(45);
            const afterMid = __VH.PLAYER._jmp.jumpCount;
            // Cleanly disconnect mock gamepad
            navigator.getGamepads = orig;
            J.step(4);
            return {tap1, hold1, midSt, recSt, afterMid, state: __VH.PLAYER._jmp.state};
        }""")

        row = dict(kbShort=kb_short, kbHold=kb_hold, kbMidAirAndRec=kb_mid, touch=touch, gamepad=gamepad, errors=p.errors[:2])
        ok = (kb_short['count'] == 1 and kb_hold['count'] == 1
              and kb_mid['midState'] == 'AIR' and kb_mid['recState'] == 'LAND' and kb_mid['count'] == 1
              and touch['tap1'] == 1 and touch['hold1'] == 2 and touch['tap2'] == 3 and touch['state'] == 'GROUND'
              and gamepad['tap1'] == 1 and gamepad['hold1'] == 2
              and gamepad['midSt'] == 'AIR' and gamepad['recSt'] == 'LAND' and gamepad['afterMid'] == 3
              and gamepad['state'] == 'GROUND' and not p.errors)
    return ok, row


def j3(a, profile):
    """60 s of walking and sprinting over kerbs, stairs and slopes across all 6 World 2 cities."""
    with Page(a, profile, NEW) as p:
        res = p(r"""() => {
            const {PLAYER: P, teleportTo, world2: W2} = __VH;
            const tps = W2.PLACES.teleports;
            const pick = id => tps.find(t => t.id === id) || tps[0];
            // Visit all 6 cities (10 s each = 60 s total: 5 s walk + 5 s sprint over kerbs, stairs & slopes,
            // steering away from sheer > 0.6 m cliffs/quay walls so we test walkable surfaces, not cliff jumps).
            const stops = [
                ['cbd', pick('START')],
                ['old', pick('OLDTOWN')],
                ['bay', pick('BAY')],
                ['resort', pick('RESORT')],
                ['tokyo', pick('TOKYO')],
                ['west', pick('WEST')],
            ];
            const hAt = (x, z, y) => W2.deckHeightAt(x, z, y) ?? __VH.__th(x, z);
            const log = {};
            let totalSec = 0, totalFalls = 0, totalLands = 0;
            for (const [name, pt] of stops) {
                teleportTo(pt.x, pt.z, 0);
                J.step(30);
                const f0 = P._jmp.fallCount, l0 = P._jmp.landCount;
                let badState = null, minY = 1e9, maxY = -1e9, yaw = 0.35;
                for (let k = 0; k < 600; k++) {
                    const spd = k < 300 ? 4.2 : 8.8;
                    if (k % 150 === 0 && k > 0) yaw += 1.45;
                    const pos = P.body.position;
                    const curH = hAt(pos.x, pos.z, pos.y);
                    // Look 1.5 m ahead: turn back from sheer > 0.6 m drop-offs (cliffs/quay walls), stay on kerbs/stairs/slopes.
                    const nx = pos.x + Math.sin(yaw) * 1.5, nz = pos.z + Math.cos(yaw) * 1.5;
                    const nextH = hAt(nx, nz, pos.y);
                    if (curH - nextH > 0.6) yaw += Math.PI * 0.75;
                    J.go(spd, yaw);
                    J.step(1, 1 / 60);
                    if (P._jmp.state === 'FALL' || P._jmp.state === 'LAND') badState = P._jmp.state;
                    minY = Math.min(minY, P.body.position.y);
                    maxY = Math.max(maxY, P.body.position.y);
                }
                J.clearInput();
                const df = P._jmp.fallCount - f0, dl = P._jmp.landCount - l0;
                totalSec += 10; totalFalls += df; totalLands += dl;
                log[name] = {sec: 10, falls: df, lands: dl, badState, ySpan: +(maxY - minY).toFixed(2)};
            }
            return {totalSec, totalFalls, totalLands, cities: log};
        }""")
        ok = res['totalSec'] == 60 and res['totalFalls'] == 0 and res['totalLands'] == 0 and not p.errors
        res['errors'] = p.errors[:2]
        return ok, res


def j4(a, profile):
    """Drops of 1 m, 3 m, and 10 m: pose, fall speed cap, deep landing recovery & lock, no floor tunneling."""
    with Page(a, profile, NEW) as p:
        res = p(r"""() => {
            const {PLAYER: P, INPUT} = __VH, dt = 1 / 60;
            const out = {};
            for (const h of [1, 3, 10]) {
                J.flatSpot();
                const groundBodyY = P.body.position.y;
                P.body.position.y = groundBodyY + h;
                P.body.velocity.set(0, 0, 0);
                // Sync lastY so external-teleport reset happens before the drop starts cleanly from h.
                P.resetJump();
                P._jmp.lastX = P.body.position.x; P._jmp.lastY = P.body.position.y; P._jmp.lastZ = P.body.position.z; P._jmp.hasPos = true;
                P._jmp.grounded = false;
                let sawFall = false, fallClip = false, landVariant = null, landClip = null;
                let minVy = 0, minBodyY = 1e9, tLand = null, tRecDone = null;
                let lockedMoved = false, unlockedMoved = false;
                for (let i = 1; i <= 260; i++) {
                    const t = i * dt;
                    // After landing, hold forward to verify 0.35 s movement lock on > 2 m drops.
                    if (tLand !== null) J.go(8.8, 0);
                    J.step(1, dt);
                    const j = P._jmp;
                    minVy = Math.min(minVy, P.body.velocity.y);
                    minBodyY = Math.min(minBodyY, P.body.position.y);
                    if (j.state === 'FALL') {
                        sawFall = true;
                        if (j.curAction && j.curAction.getClip().name === 'JumpFall') fallClip = true;
                    }
                    if (tLand === null && j.state === 'LAND') {
                        tLand = t;
                        landVariant = j.variant;
                        landClip = j.curAction ? j.curAction.getClip().name : null;
                    }
                    if (tLand !== null) {
                        const dtLand = t - tLand;
                        const hs = Math.hypot(P.body.velocity.x, P.body.velocity.z);
                        if (dtLand >= 0.03 && dtLand <= 0.32 && hs > 0.2) lockedMoved = true;
                        if (dtLand >= 0.38 && dtLand <= 0.55 && hs > 2.0) unlockedMoved = true;
                        if (tRecDone === null && j.state === 'GROUND') {
                            tRecDone = t;
                            break;
                        }
                    }
                }
                J.clearInput();
                out[h + 'm'] = {
                    sawFall, fallClip, landVariant, landClip,
                    minVy: +minVy.toFixed(2),
                    tunneled: minBodyY < groundBodyY - 0.05,
                    dropMeasured: +P._jmp.lastDrop.toFixed(2),
                    recovery: (tRecDone !== null && tLand !== null) ? +(tRecDone - tLand).toFixed(3) : null,
                    lockedMoved, unlockedMoved,
                };
            }
            return out;
        }""")
        d1, d3, d10 = res['1m'], res['3m'], res['10m']
        ok = (
            d1['sawFall'] and d1['fallClip'] and d1['landVariant'] != 'deep' and not d1['tunneled']
            and d3['sawFall'] and d3['fallClip'] and d3['landVariant'] == 'deep' and d3['landClip'] == 'JumpLandDeep'
            and 0.57 <= d3['recovery'] <= 0.65 and not d3['lockedMoved'] and d3['unlockedMoved'] and not d3['tunneled']
            and d10['sawFall'] and d10['fallClip'] and d10['landVariant'] == 'deep' and d10['landClip'] == 'JumpLandDeep'
            and d10['minVy'] >= -20.5 and 0.57 <= d10['recovery'] <= 0.65
            and not d10['lockedMoved'] and d10['unlockedMoved'] and not d10['tunneled']
            and not p.errors
        )
        res['errors'] = p.errors[:2]
        return ok, res


def j5(a, profile):
    """Car entry mid-air, teleport mid-air, menu open mid-air: no stuck pose or stuck movement."""
    with Page(a, profile, NEW) as p:
        res = p(r"""() => {
            const {PLAYER: P, INPUT, STATE, WORLD, toggleEnterExitCar, teleportTo, openGameHub, closeModals} = __VH;
            const launchMidAir = () => {
                J.flatSpot();
                INPUT.space = true; J.step(2); INPUT.space = false;
                J.step(14); // now in AIR
                return P._jmp.state;
            };
            const checkFree = () => {
                J.step(5);
                const x0 = P.body.position.x, z0 = P.body.position.z;
                J.go(4.2, 0); J.step(20); J.clearInput();
                const moved = Math.hypot(P.body.position.x - x0, P.body.position.z - z0);
                const st = P._jmp.state, aw = +P._jmp.animWeight.toFixed(3);
                // Confirm can still jump cleanly afterwards.
                const c0 = P._jmp.jumpCount;
                INPUT.space = true; J.step(2); INPUT.space = false; J.step(15);
                const jumpedAgain = P._jmp.jumpCount > c0;
                J.step(70);
                return {state: st, animWeight: aw, moved: +moved.toFixed(2), jumpedAgain};
            };

            // 1) Car entry mid-air
            const s1 = launchMidAir();
            STATE.nearestVehicle = WORLD.vehicles[0];
            toggleEnterExitCar();
            const inCar = [STATE.mode, P._jmp.state, P._jmp.animWeight];
            J.step(10);
            toggleEnterExitCar();
            J.step(20);
            const afterCar = checkFree();

            // 2) Teleport mid-air
            const s2 = launchMidAir();
            teleportTo(842, -1255, 0);
            const afterTpImmediate = [P._jmp.state, P._jmp.animWeight];
            J.step(20);
            const afterTp = checkFree();

            // 3) Menu open mid-air
            const s3 = launchMidAir();
            openGameHub('world-map');
            J.step(75);
            closeModals();
            J.step(15);
            const afterMenu = checkFree();

            return {
                car: {midAirState: s1, inCar, afterCar},
                teleport: {midAirState: s2, afterTpImmediate, afterTp},
                menu: {midAirState: s3, afterMenu},
            };
        }""")
        ok = (
            res['car']['midAirState'] == 'AIR' and res['car']['inCar'] == ['CAR', 'GROUND', 0]
            and res['car']['afterCar']['state'] == 'GROUND' and res['car']['afterCar']['animWeight'] == 0
            and res['car']['afterCar']['moved'] > 0.8 and res['car']['afterCar']['jumpedAgain']
            and res['teleport']['midAirState'] == 'AIR' and res['teleport']['afterTpImmediate'] == ['GROUND', 0]
            and res['teleport']['afterTp']['state'] == 'GROUND' and res['teleport']['afterTp']['animWeight'] == 0
            and res['teleport']['afterTp']['moved'] > 0.8 and res['teleport']['afterTp']['jumpedAgain']
            and res['menu']['midAirState'] == 'AIR'
            and res['menu']['afterMenu']['state'] == 'GROUND' and res['menu']['afterMenu']['animWeight'] == 0
            and res['menu']['afterMenu']['moved'] > 0.8 and res['menu']['afterMenu']['jumpedAgain']
            and not p.errors
        )
        res['errors'] = p.errors[:2]
        return ok, res


def j6(a, profile):
    """Capture side-view strips of standing & running jumps and a short game-camera MP4 video."""
    out = Path(a.media or tempfile.mkdtemp(prefix='t044-media-'))
    out.mkdir(parents=True, exist_ok=True)
    with Page(a, profile, NEW, viewport=(640, 360)) as p:
        # Helper to render one frame from either side-view or game camera.
        p(r"""() => {
            const {PLAYER: P, camera, renderer, scene, updateCameraAndLights, DAY, applySkyParams, skyAtHour} = __VH;
            applySkyParams(skyAtHour(13));
            J.snapSide = () => {
                const pos = P.group.position;
                const a = P.heading + Math.PI / 2;
                camera.position.set(pos.x + Math.sin(a) * 4.4, pos.y + 1.05, pos.z + Math.cos(a) * 4.4);
                camera.lookAt(pos.x, pos.y + 1.0, pos.z);
                camera.updateMatrixWorld(true);
                renderer.render(scene, camera);
                return document.querySelector('canvas').toDataURL('image/png');
            };
            J.snapGame = (dt = 1 / 60) => {
                updateCameraAndLights(dt);
                renderer.render(scene, camera);
                return document.querySelector('canvas').toDataURL('image/jpeg', 0.88);
            };
        }""")

        def make_strip(label, speed, sample_frames, filename):
            p('() => { J.flatSpot(); J.snapSide(); }')
            p.page.wait_for_timeout(400)
            p('() => J.step(20)')
            if speed > 0:
                p(f'() => {{ J.go({speed}, 0); J.step(25); }}')
            imgs = []
            # Frame 0 before press
            data0 = p('() => J.snapSide()')
            imgs.append(('pre', Image.open(__import__('io').BytesIO(base64.b64decode(data0.split(',')[1])))))
            p('() => { __VH.INPUT.space = true; }')
            cur = 0
            for target_f in sample_frames:
                while cur < target_f:
                    cur += 1
                    if cur == 3:
                        p('() => { __VH.INPUT.space = false; }')
                    p('() => J.step(1, 1/60)')
                st = p('() => __VH.PLAYER._jmp.state')
                data = p('() => J.snapSide()')
                im = Image.open(__import__('io').BytesIO(base64.b64decode(data.split(',')[1])))
                imgs.append((f't={cur/60:.2f}s {st}', im))
            p('() => J.clearInput()')
            # Crop center 280x320 of each frame into a clean horizontal strip
            cw, ch = 280, 320
            strip = Image.new('RGB', (cw * len(imgs), ch + 24), (20, 26, 36))
            draw = ImageDraw.Draw(strip)
            for idx, (cap, im) in enumerate(imgs):
                w, h = im.size
                crop = im.crop(((w - cw) // 2, (h - ch) // 2, (w + cw) // 2, (h + ch) // 2))
                strip.paste(crop, (idx * cw, 24))
                draw.text((idx * cw + 8, 5), f'{label} | {cap}', fill=(235, 242, 250))
            dest = out / filename
            strip.save(dest)
            return str(dest), len(imgs)

        s1_path, s1_n = make_strip('Stand', 0, [3, 6, 12, 20, 27, 34, 41, 47, 55], 'standing_jump_strip.png')
        s2_path, s2_n = make_strip('Run', 8.8, [2, 4, 10, 18, 25, 32, 39, 44, 50], 'running_jump_strip.png')

        # Short 30 fps game-camera video: standing jump -> sprint + running jump -> 3 m deep-landing drop (~4.5 s)
        vid_frames = out / '_vid_frames'
        if vid_frames.exists():
            shutil.rmtree(vid_frames)
        vid_frames.mkdir()
        p('() => { J.flatSpot(); __VH.CAM.yaw = 0.55; __VH.CAM.pitch = 0.25; }')
        frame_idx = 0
        def grab(steps, pre_js=None):
            nonlocal frame_idx
            if pre_js:
                p(pre_js)
            for _ in range(steps):
                p('() => J.step(2, 1/60)')  # 30 fps video = 2 physics steps per frame
                data = p('() => J.snapGame(1/30)')
                (vid_frames / f'f{frame_idx:04d}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
                frame_idx += 1

        grab(10)  # idle
        grab(1, '() => { __VH.INPUT.space = true; }')
        grab(34, '() => { __VH.INPUT.space = false; }')  # standing jump + recovery
        grab(18, '() => J.go(8.8, 0)')  # sprint build-up
        grab(1, '() => { __VH.INPUT.space = true; }')
        grab(30, '() => { __VH.INPUT.space = false; }')  # running jump + straight back to run
        grab(6, '() => J.clearInput()')
        grab(1, '() => { const P = __VH.PLAYER; P.body.position.y += 3.0; P.body.velocity.set(0,0,0); P.resetJump(); P._jmp.lastY = P.body.position.y; P._jmp.hasPos = true; P._jmp.grounded = false; }')
        grab(45)  # 3 m drop + deep landing + recover

        mp4_path = out / 'jump_game_cam.mp4'
        subprocess.run(
            ['ffmpeg', '-y', '-v', 'error', '-framerate', '30', '-i', str(vid_frames / 'f%04d.jpg'),
             '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', str(mp4_path)],
            check=True,
        )
        shutil.rmtree(vid_frames)
        ok = Path(s1_path).exists() and Path(s2_path).exists() and mp4_path.exists() and mp4_path.stat().st_size > 10000 and not p.errors
        return ok, dict(standingStrip=s1_path, runningStrip=s2_path, video=str(mp4_path), videoBytes=mp4_path.stat().st_size, frames=frame_idx, errors=p.errors[:2])


GATES = dict(j1=j1, j2=j2, j3=j3, j4=j4, j5=j5, j6=j6)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='j1,j2,j3,j4,j5')
    ap.add_argument('--media')
    ap.add_argument('profiles', nargs='*')
    a = ap.parse_args()
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    a.url, ok = f'http://127.0.0.1:{server.server_port}/index.html', True
    with sync_playwright() as pw:
        exe = os.environ.get('CHROMIUM')
        a.browser = pw.chromium.launch(
            **({'executable_path': exe} if exe else {}),
            args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
                  '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'],
        )
        for profile in a.profiles or ['PHONE_MED']:
            for name in a.only.split(','):
                try:
                    good, row = GATES[name](a, profile)
                except Exception as e:  # noqa: BLE001
                    good, row = False, dict(error=str(e)[:900])
                ok = ok and good
                print(('PASS ' if good else 'FAIL ') + name + ' ' + profile + ' ' + json.dumps(row, ensure_ascii=False), flush=True)
        a.browser.close()
    print('RESULT:', 'PASS' if ok else 'FAIL', flush=True)
    raise SystemExit(0 if ok else 1)


if __name__ == '__main__':
    main()
