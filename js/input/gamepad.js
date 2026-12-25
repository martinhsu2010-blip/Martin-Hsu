// Gamepad state is separate from the keyboard/touch flags. Only transitions
// allocate (new device, DOM navigation), never the steady driving poll.
const byId = id => document.getElementById(id);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const trigger = v => clamp((v - .05) / .95, 0, 1);
const pressed = (bits, i) => !!(bits & (1 << i));
function stickScale(x, y) {
    const r = Math.sqrt(x*x + y*y);
    return r <= .12 ? 0 : Math.min(1, (r - .12) / .88) / r;
}

function sample(slot, pad) {
    const standard = pad.mapping === 'standard';
    const axes = pad.axes, buttons = pad.buttons;
    const x = axes[0] || 0, y = axes[1] || 0;
    const u = standard && axes[2] || 0, v = standard && axes[3] || 0;
    const l = stickScale(x, y), r = stickScale(u, v);
    const lt = trigger(buttons[6]?.value ?? +!!buttons[6]?.pressed);
    const rt = trigger(buttons[7]?.value ?? +!!buttons[7]?.pressed);
    let bits = 0;
    for (let i = 0; i < Math.min(buttons.length, standard ? 16 : 10); i++) {
        if (buttons[i]?.pressed || buttons[i]?.value > .5) bits |= 1 << i;
    }
    slot.down = bits & ~slot.bits;
    slot.changed = slot.down || (l && (x*l !== slot.x || y*l !== slot.y)) ||
        (r && (u*r !== slot.u || v*r !== slot.v)) || lt > slot.lt || rt > slot.rt;
    slot.bits = bits;
    slot.x = x*l; slot.y = y*l; slot.u = u*r; slot.v = v*r;
    slot.lt = lt; slot.rt = rt;
    if (slot.blocked && !(bits || l || r || lt || rt)) slot.blocked = false;
}

function hubControls(dialog, tabs, map, draw, pick, close) {
    let focus = null, direction = 0, repeat = 0;
    function mark(el) {
        focus?.classList.remove('pad-focus');
        focus = el;
        if (!el) return;
        el.classList.add('pad-focus');
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    function move(step) {
        const items = Array.from(dialog.querySelectorAll('button,select,input'))
            .filter(el => !tabs.includes(el.id) && !el.disabled && el.getClientRects().length);
        const i = items.indexOf(focus);
        mark(items[i < 0 ? (step > 0 ? 0 : items.length - 1) : (i + step + items.length) % items.length]);
    }
    function adjust(el, step) {
        if (el.tagName === 'SELECT') {
            el.selectedIndex = (el.selectedIndex + step + el.length) % el.length;
        } else if (el.type === 'range') {
            el.stepUp(step);
            el.dispatchEvent(new Event('input', { bubbles: true }));
        } else if (el.type === 'checkbox') {
            if (el.checked !== (step > 0)) el.click();
            return;
        } else return move(step);
        el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function reset() {
        mark(null);
        direction = 0;
    }
    function update(s, dt) {
        const down = s.down;
        if (pressed(down, 1) || pressed(down, 9) || (map.open && pressed(down, 8))) return close();
        if (pressed(down, 4) || pressed(down, 5) || pressed(down, 8)) {
            const i = tabs.findIndex(id => byId(id).getAttribute('aria-selected') === 'true');
            const next = pressed(down, 8) ? 0 : (i + (pressed(down, 5) ? 1 : -1) + tabs.length) % tabs.length;
            reset();
            byId(tabs[next]).click();
            return;
        }
        if (focus && !focus.getClientRects().length) reset();
        if (map.open) {
            if (s.x || s.y || s.rt !== s.lt) {
                reset();
                map.cx += s.x * 360 * dt / map.scale;
                map.cz += s.y * 360 * dt / map.scale;
                if (s.rt !== s.lt) map.scale = clamp(map.scale * Math.exp((s.rt - s.lt)*dt*2), .08, 2.5);
                draw();
            }
            if (pressed(down, 2) || pressed(down, 3) || (!focus && pressed(down, 0))) {
                pick();
                if (map.sel && pressed(down, 2)) byId('wm-waypoint').click();
                if (map.sel && pressed(down, 3)) byId('wm-travel').click();
                return;
            }
        }
        const horizontal = pressed(s.bits, 14) ? -1 : pressed(s.bits, 15) ? 1 : 0;
        const vertical = pressed(s.bits, 12) ? -1 : pressed(s.bits, 13) ? 1 : 0;
        let dir = vertical * 2 || horizontal;
        if (!dir && !map.open) {
            if (Math.abs(s.y) > .45 && Math.abs(s.y) >= Math.abs(s.x)) dir = 2 * Math.sign(s.y);
            else if (Math.abs(s.x) > .45) dir = Math.sign(s.x);
        }
        if (dir && (dir !== direction || (repeat -= dt) <= 0)) {
            repeat = dir !== direction ? .38 : .12;
            if (focus && Math.abs(dir) === 1) adjust(focus, dir);
            else move(Math.sign(dir));
        }
        direction = dir;
        if (pressed(down, 0) && focus) {
            if (focus.matches('select,input[type=range]')) adjust(focus, 1);
            else focus.click();
        }
    }
    return { reset, update };
}

export function createGamepad({ state, cam, minPitch, maxPitch, heading, radio, tabs, map, draw, pick, close, notify }) {
    const dialog = byId('quick-actions');
    const hub = hubControls(dialog, tabs, map, draw, pick, close);
    const output = { poll, release, x: 0, y: 0, steer: 0, gas: 0, brake: 0, shift: false, space: false };
    const slots = [];
    let active = -1, connected = false, blurred = false, mode = state.mode, menu = dialog.open;
    function clear() {
        output.x = output.y = output.steer = output.gas = output.brake = 0;
        output.shift = output.space = false;
    }
    function release() {
        clear();
        hub.reset();
        for (let i = 0; i < slots.length; i++) if (slots[i]) slots[i].blocked = true;
        mode = state.mode;
        menu = dialog.open;
    }
    function presence(on) {
        if (on === connected) return;
        connected = on;
        document.body.classList.toggle('has-pad', on);
        if (!on) release();
        notify(on);
    }
    function remove(i) {
        slots[i] = null;
        if (active === i) { active = -1; clear(); }
    }
    window.addEventListener('gamepaddisconnected', e => {
        remove(e.gamepad.index);
        presence(slots.some(Boolean));
    });
    window.addEventListener('blur', () => { blurred = true; release(); });
    window.addEventListener('focus', () => { blurred = false; release(); });
    document.addEventListener('visibilitychange', release);
    function poll(dt) {
        let pads;
        try { pads = navigator.getGamepads?.(); } catch { pads = null; } // Permissions Policy
        if (!pads) { if (connected) { slots.length = 0; presence(false); } return; }
        if (menu !== dialog.open || mode !== state.mode) release();
        let first = -1;
        for (let i = 0; i < Math.max(slots.length, pads.length); i++) {
            const pad = pads[i];
            if (!pad || pad.connected === false) { if (slots[i]) remove(i); continue; }
            if (first < 0) first = i;
            if (!slots[i] || slots[i].id !== pad.id) slots[i] = { id: pad.id, blocked: true, bits: 0 };
            const slot = slots[i];
            sample(slot, pad);
            if (slot.changed && !slot.blocked) active = i;
        }
        presence(first >= 0);
        if (!connected) return;
        if (active < 0) active = first;
        const s = slots[active];
        clear();
        if (blurred || document.hidden || s.blocked) return;
        if (menu) {
            hub.update(s, dt);
            if (!dialog.open) release();
            return;
        }
        const down = s.down;
        if (pressed(down, 8) || pressed(down, 9)) {
            byId(pressed(down, 8) ? tabs[0] : 'hub-world-tab').click();
            return release();
        }
        if (pressed(down, 3)) { byId('btn-car-action').click(); return release(); }
        if (pressed(down, 5)) byId('pill-cam').click();
        if (pressed(down, 12)) byId('pill-cop-chase').click();
        if (pressed(down, 14) || pressed(down, 15)) radio(pressed(down, 14) ? -1 : 1);
        if (pressed(down, 11)) {
            cam.yaw = heading();
            if (cam.profile) cam.pitch = cam.profile.pitch;
            cam.lastInput = state.time;
        } else if (s.u || s.v) {
            const angle = dt * cam.sens * Math.PI * 5 / 6;
            cam.yaw -= s.u * angle;
            cam.pitch = clamp(cam.pitch + (cam.invertY ? -s.v : s.v) * angle, minPitch, maxPitch);
            cam.lastInput = state.time;
        }
        if (mode === 'CAR') {
            if (pressed(down, 10)) byId('btn-horn').click();
            output.steer = -s.x * (.75 + .25 * Math.abs(s.x));
            output.gas = s.rt; output.brake = s.lt;
            output.shift = pressed(s.bits, 2); output.space = pressed(s.bits, 0);
        } else {
            output.x = s.x; output.y = s.y;
            output.shift = pressed(s.bits, 0); output.space = pressed(down, 2);
        }
    }
    return output;
}
