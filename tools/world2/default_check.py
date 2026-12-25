"""T-038 gates: the new world is the default. Run at the repository root with Playwright 1.55.0:
    python3 tools/world2/default_check.py [--only a,b] [--part i/n] [--baseline] [PROFILE ...]
table   every row of the behaviour table: world, cities, files fetched, places, spawn (`?world=2` rows against BASE)
old     ?world=1 against BASE without a parameter: every object, body and light, draw calls and triangles, save handling
menu    names in both languages, arrival by the menu's own buttons, hidden buttons, texts, the line that changes the map
saves   vh_save byte for byte and never written by the new world, with no save, the old one, both
offline one start online, then a start without network and a visit to all four cities; js/world2 completely in the cache
play    time until the player can move, planning on the main thread, longest tasks, against BASE with the three flags
hitch   the slowest frame and slice while each city appears, against BASE with the three flags
heap    at the start, in each city and after leaving it, three rounds, against BASE with the three flags
draws   draw calls and triangles of every city within its own limits
tour    by the travel menu through all cities: floor, black or NaN frames
drive   by car round the island (default_route.mjs), in 8 pieces of 3 km, --part i/8 is one
--baseline runs the head side on BASE too: table, menu, saves and offline must then fail.
BASE is the main this branch was merged with (T-032 L3b-2 included)."""
import argparse
import http.server
import json
import re
import subprocess
import sys
import tempfile
import threading
from pathlib import Path
from statistics import median

from playwright.sync_api import sync_playwright
import town_check as tc
import town_black_check as tb
import bay_check as bc
import cbd_check as cc
import cbd_oldtown_check as co
import resort_check as rc
from expand_check import heap
from hw2_check import SAVE

BASE = 'bdca3fd4a4eea545ed611b550d498f95eb039b37'
FLAGS, MIB = '?world=2&cbd=1&bay=1&resort=1', 2 ** 20
CITIES = ['cbd', 'old', 'bay', 'resort']
IDS = dict(cbd='START', old='OLDTOWN', bay='BAY', resort='RESORT', tokyo='TOKYO', west='WEST')
FOLDER = dict(cbd='js/world2/cbd/', old='js/world2/oldtown/', bay='js/world2/bay/', resort='js/world2/resort/')
PHONE = dict(viewport=dict(width=480, height=222), user_agent='Android Mobile')
WORLD = "() => window.__VH && __VH.STATE && __VH.STATE.time > 0"


class Tree(http.server.SimpleHTTPRequestHandler):
    """Files of `root`; what BASE has unchanged and large (models) comes from the working tree."""
    root = Path.cwd()

    def translate_path(self, path):
        rel = path.split('?')[0].split('#')[0].lstrip('/')
        p = self.root / rel
        return str(p if p.exists() else Path.cwd() / rel)

    def log_message(self, *args):
        pass

    def copyfile(self, *args):
        try:
            super().copyfile(*args)
        except (ConnectionResetError, BrokenPipeError):
            pass


def serve(root):
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), type('T', (Tree,), dict(root=Path(root))))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{server.server_port}/index.html'


def held(a, profile, query='', side='head', viewport=(480, 222)):
    """A page whose frames stop after the first: the test draws and steps (as in the gates of the cities)."""
    ctx, page, errors, cdp = tc.open_page(a.browser, a.base if side == 'base' else a.url, profile, query=query, viewport=viewport)
    page.evaluate('__VH.world2.ready')
    bc.preset(page, profile)
    page.evaluate(tb.SETUP)
    page.evaluate(TOWNS)
    return ctx, page, errors, cdp


def live(a, profile, url, storage=None, viewport=(480, 222), sw='block', ctx=None):
    """A page as a player has it, frames running. storage: what localStorage holds before the first load."""
    device, quality = profile.split('_')
    store = {'vh_settings': json.dumps(dict(quality=quality, qualityDevice=device)), **(storage or {})}
    if not ctx:
        ctx = a.browser.new_context(viewport=dict(width=viewport[0], height=viewport[1]), user_agent='Android Mobile' if device == 'PHONE' else 'iPad' if device == 'TABLET' else 'Desktop', service_workers=sw)
        ctx.add_init_script('(s => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const k in s) localStorage.setItem(k, s[k]); } window.writes = []; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { writes.push(k); return set.call(this, k, v); }; })(' + json.dumps(store) + ')')
    page, errors, seen = ctx.new_page(), [], []
    page.set_default_timeout(120000)
    page.on('pageerror', lambda e: errors.append(str(e)[:300]))
    page.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' else None)
    page.on('request', lambda q: seen.append(re.sub(r'^https?://[^/]+/', '', q.url).split('?')[0]) if not q.url.startswith(('blob:', 'data:')) else None)
    page.goto(url, wait_until='commit')
    page.wait_for_function(WORLD)
    page.evaluate('() => window.__VH.world2?.ready')
    return ctx, page, errors, seen


# Helpers of this file on a held page: a city by its name, there and gone.
TOWNS = """(() => {
    const {world2: w, PLAYER, camera, renderer, STATE, physicsWorld} = __VH, P = PLAYER.body.position, D = window.D = {}, all = ['cbd', 'old', 'bay', 'resort'];
    D.wait = ms => new Promise(r => setTimeout(r, ms));
    D.r = v => +v.toFixed(2);
    D.floor = (x, z, y) => w.deckHeightAt(x, z, y) ?? w.heightAt(x, z);
    D.states = () => Object.fromEntries(all.map(k => [k, w[k] ? w[k].state : null]));
    D.at = {cbd: [-60, -45, 40], old: [-75, 625, 9], bay: [1052, 2046, 9], resort: [-1428, 6, 9], far: [1800, -900, 60]};
    // Until the city is there and every other one in reach is finished (far: until all are gone).
    D.until = async name => { const ok = () => all.every(k => !w[k] || (name === 'far' ? w[k].state === 'idle' : k === name ? w[k].settled : w[k].state === 'idle' || w[k].settled));
        for (let n = 0; n < 25 || !ok(); n++) { if (n > 9000) throw Error('timeout ' + name + ' ' + JSON.stringify(D.states())); w.update(P.x, P.z, 1 / 60); if (n % 5 === 0) S.draw(); await D.wait(1); } };
    D.go = async name => { const [x, z, y] = D.at[name]; if (name !== 'far') w.prime(x, z); P.set(x, D.floor(x, z) + 1.22, z); camera.position.set(x, D.floor(x, z) + y, z); camera.lookAt(x - 40, D.floor(x, z) + 4, z - 30); camera.updateMatrixWorld(true); if (name === 'far') w.prime(x, z); await D.until(name); S.draw(); return D.count(); };
    D.count = () => { const m = renderer.info.memory; return {bodies: physicsWorld.bodies.length, geometries: m.geometries, textures: m.textures}; };
})()"""


# ---- table
STATE = """() => { const w = __VH.world2, P = __VH.PLAYER.body.position; return {active: !!globalThis.__VH_W2_ACTIVE && !!w, cities: w ? ['cbd', 'old', 'bay', 'resort'].filter(k => w[k]) : [], towns: w ? w.TOWNS.map(t => t.id).join(' ') : '',
    places: w ? w.PLACES.teleports.map(t => [t.id, Math.round(t.x), Math.round(t.z)].join(' ')) : [], start: [P.x, P.z].map(Math.round), writes: [...new Set(writes)].filter(k => k.startsWith('vh_save')), sky: !!w?.sky, diag: !!w?.diag, fps: !!document.getElementById('fps-meter')}; }"""
SPAWN = dict(cbd=[-56, -49], bay=[1052, 2046], resort=[-1428, 6], none=[818, -1262])     # none: the large city alone, beside its crossing
ALL = CITIES
OLDMAP = None
ROWS = [('', ALL), ('?fps=1', ALL), ('?world=3', ALL), ('?cbd=0', ['bay', 'resort']), ('?bay=0', ['cbd', 'old', 'resort']), ('?resort=0', ['cbd', 'old', 'bay']), ('?cbd=0&bay=0', ['resort']), ('?cbd=0&bay=0&resort=0', []), ('?town=capeside', ALL),
        ('?sky=0', ALL), ('?world=2', []), ('?world=2&cbd=1', ['cbd', 'old']), ('?world=2&bay=1', ['bay']), ('?world=2&resort=1', ['resort']), (FLAGS, ALL), ('?world=2&cbd=1&town=capeside', []), ('?world=2&sky=0', []),
        ('?world=1', OLDMAP), ('?world=1&fps=1', OLDMAP), ('?world=1&cbd=1&bay=1&resort=1', OLDMAP), ('?we03chunks=1', OLDMAP), ('?fixture=1', OLDMAP), ('?scriptedPose=1', OLDMAP), ('?world=2&fixture=1', OLDMAP)]


def table(a, profile):
    part, parts = map(int, a.part.split('/'))
    out, bad = {}, []
    for query, want in ROWS[part::parts]:
        ctx, page, errors, seen = live(a, profile, a.url + query)
        r = page.evaluate(STATE)
        ctx.close()
        files = {f for f in seen if f.startswith('js/world2/')}
        r['files'] = dict(world2=len(files), **{k: sum(f.startswith(p) for f in files) for k, p in FOLDER.items()}, entry=[k for k, p in FOLDER.items() if p + 'index.js' in files])
        why = []
        if want is OLDMAP:
            why += ['world'] * bool(r['active']) + ['files'] * bool(files)
        else:
            why += ['world'] * (not r['active']) + ['cities'] * (r['cities'] != want)
            why += ['city files'] * (r['files']['entry'] != want)     # the cities share a few modules, their index.js belongs to one
            # The default address also has the large city and the west-coast city; ?world=2 asks for each by name.
            more = [] if query.startswith('?world=2') else [IDS['tokyo'], IDS['west']]
            why += ['places'] * (sorted(p.split()[0] for p in r['places']) != sorted(['START'] + [IDS[k] for k in want if k != 'cbd'] + more))
        why += ['errors'] * bool(errors) + ['vh_save written'] * (r['active'] and 'vh_save' in r['writes'])
        if want is not OLDMAP and not query.startswith('?world=2'):
            home = SPAWN[next((k for k in ('cbd', 'bay', 'resort') if k in want), 'none')]
            r['fromSpawn'] = round(((r['start'][0] - home[0]) ** 2 + (r['start'][1] - home[1]) ** 2) ** 0.5)
            why += ['start'] * (r['fromSpawn'] > 40 and 'town=' not in query)
        if query.startswith('?world=2') and want is not OLDMAP:
            ctx, page, e0, seen0 = live(a, profile, a.base + query)
            m = page.evaluate(STATE)
            ctx.close()
            f0 = {f for f in seen0 if f.startswith('js/world2/')}
            why += ['BASE ' + k for k in ('cities', 'towns', 'places', 'start', 'sky') if m[k] != r[k]] + ['BASE files'] * (f0 != files)
        if why:
            bad.append([query, why, errors[:2]])
        out[query or '(none)'] = [r['active'], ' '.join(r['cities']) or '-', r['files'], r['start']]
    return not bad, dict(part=a.part, rows=out, bad=bad)


# ---- old: the map of ?world=1 is that of BASE. Both pages draw the same random numbers.
RANDOM = "(() => { let s = 7; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; const D = Date, t = 1766000000000; Date.now = () => t; })()"
SCENE = """async poses => {
    const {scene, physicsWorld, camera, renderer, STATE, PLAYER, WORLD, SAVE} = __VH, hash = a => { let v = 2166136261; for (let i = 0; i < a.length; i++) { v ^= Math.round(a[i] * 1000) | 0; v = Math.imul(v, 16777619); } return (v >>> 0).toString(36); };
    scene.updateMatrixWorld(true); const objects = {}, bodies = {}; let n = 0;
    const add = (o, k) => { o[k] = (o[k] || 0) + 1; };
    scene.traverse(o => { n++; const g = o.geometry?.attributes?.position, m = [o.material].flat()[0]; add(objects, [o.type, o.name, o.visible, o.layers.mask, hash(o.matrixWorld.elements), g ? g.count + ':' + hash(g.array) : '', o.instanceMatrix ? o.count + ':' + hash(o.instanceMatrix.array) : '', m ? m.type + (m.color ? m.color.getHex() : '') + m.transparent : ''].join('|')); });
    for (const b of physicsWorld.bodies) add(bodies, [b.type, b.mass, b.shapes.length, b.position.x.toFixed(2), b.position.y.toFixed(2), b.position.z.toFixed(2)].join('|'));
    const views = []; for (const [x, y, z, lx, ly, lz] of poses) { camera.position.set(x, y, z); camera.lookAt(lx, ly, lz); camera.updateMatrixWorld(true); const i = renderer.info; S.draw(); i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; views.push([i.render.calls, i.render.triangles]); }
    return {objects, bodies, n, views, memory: {...renderer.info.memory}, vehicles: WORLD.vehicles.length, player: [PLAYER.body.position.x, PLAYER.body.position.y, PLAYER.body.position.z].map(v => +v.toFixed(2)), places: [...document.querySelectorAll('[data-tp]')].length,
        buttons: ['pill-mission', 'pill-cop-chase', 'pill-garage', 'pill-settings', 'explore-picks'].map(k => document.getElementById(k).classList.contains('hidden'))};
}"""
SAVING = """() => { const {SAVE, STATE, CAR_MODELS} = __VH, before = localStorage.getItem('vh_save'); STATE.cash += 321; (window.__persist || (() => {}))(); document.getElementById('pill-quality').click(); window.dispatchEvent(new Event('pagehide')); document.dispatchEvent(new Event('visibilitychange'));
    return {before, keys: Object.keys(localStorage).sort(), writes: [...new Set(writes)].sort(), cash: STATE.cash, save: SAVE}; }"""
OLD_VIEWS = [[0, 6, 40, 0, 6, -60], [120, 14, 120, 0, 8, 0], [-160, 40, 160, 0, 5, 0], [0, 180, 260, 0, 0, 0], [-300, 8, -200, 100, 8, 100], [260, 10, -260, 0, 10, 0], [40, 5, 300, 40, 5, 0], [-420, 60, 60, 0, 0, 0]]


def old(a, profile):
    rows = {}
    for side, url in (('head', a.url + '?world=1'), ('base', a.base)):
        device = profile.split('_')[0]
        ctx = a.browser.new_context(viewport=dict(width=480, height=222), user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device], service_workers='block')
        page, errors, seen = ctx.new_page(), [], []
        page.set_default_timeout(180000)
        page.on('pageerror', lambda e: errors.append(str(e)[:300]))
        page.on('request', lambda q: seen.append(re.sub(r'^https?://[^/]+/', '', q.url).split('?')[0]) if not q.url.startswith(('blob:', 'data:')) else None)
        page.add_init_script(RANDOM)
        if side == 'base':  # T-041: the same player on both sides
            page.route('**/models/Soldier.glb', lambda route: route.fulfill(path='models/people/hero.glb'))
        page.add_init_script('(' + tc.INIT + ')(' + json.dumps(dict(profile=profile, save=SAVE)) + ')')
        page.goto(url, wait_until='domcontentloaded')
        page.wait_for_function('window.firstFrame?.done && !!window.__VH')
        page.wait_for_load_state('networkidle')
        page.wait_for_function('!!__VH.PLAYER.mixer')
        page.wait_for_function("__VH.WORLD.vehicles.every(v => v.customApplied || v.hasFerrariMesh)")
        bc.preset(page, profile)
        page.evaluate(tb.SETUP)
        rows[side] = dict(page.evaluate(SCENE, OLD_VIEWS), saving=page.evaluate(SAVING), files=sorted({'models/people/hero.glb' if side == 'base' and f == 'models/Soldier.glb' else f for f in seen}), errors=errors[:3])
        ctx.close()
    h, b = rows['head'], rows['base']
    lost = {k: sum(abs(h[k].get(q, 0) - b[k].get(q, 0)) for q in {*h[k], *b[k]}) for k in ('objects', 'bodies')}
    sample = [q for q in {*h['objects'], *b['objects']} if h['objects'].get(q) != b['objects'].get(q)][:4]
    different = [k for k in h if k not in ('objects', 'bodies') and h[k] != b[k]]
    return not any(lost.values()) and not different and h['n'] > 500 and not h['errors'], dict(objects=h['n'], kinds=len(h['objects']), bodies=sum(h['bodies'].values()), differentObjects=lost, different=different, sample=sample, views=h['views'], memory=h['memory'], files=len(h['files']), saveWrites=h['saving']['writes'], errors=h['errors'])


# ---- menu
NAMES = {'en': ['Downtown CBD', 'Riverside Old Town', 'Bay City', 'Cliff Harbour'], 'zh-TW': ['市中心 CBD', '河岸舊城', '海灣城', '西岸崖城']}
LABELS = """async lang => { const {changeLanguage, openGameHub, closeModals} = __VH; if (document.documentElement.lang !== lang) changeLanguage(lang); await D.wait(100); openGameHub('world-map'); await D.wait(300); const out = {chips: [], titles: []};
    for (const id of ['START', 'OLDTOWN', 'BAY', 'RESORT']) { const b = document.querySelector(`[data-map-location="${id}"]`); out.chips.push(b ? b.textContent.trim() : null); b?.click(); await D.wait(120); out.titles.push(document.getElementById('wm-sel-name').textContent.trim()); }
    const shown = e => { for (; e; e = e.parentElement) if (getComputedStyle(e).display === 'none') return false; return true; }; out.tabs = [...document.querySelectorAll('#quick-actions [role=tab]')].filter(shown).map(e => e.id);
    openGameHub('hub-world'); out.world = [...document.querySelectorAll('#hub-world button')].filter(shown).map(e => e.id || e.textContent.trim().slice(0, 30)); out.hidden = ['pill-mission', 'pill-cop-chase', 'explore-picks'].filter(k => !shown(document.getElementById(k)));
    openGameHub('settings-modal'); await D.wait(50); out.line = document.getElementById('world-switch').textContent.trim(); out.lineShown = shown(document.getElementById('world-switch'));
    closeModals(); out.text = [document.title, document.body.innerText, ...[...document.querySelectorAll('[title],[aria-label]')].map(e => (e.title || '') + ' ' + (e.getAttribute('aria-label') || ''))].join('\\n').match(/World 2|世界 ?2/g); return out; }"""
# The place's button, then the travel button, as a player presses them; the player ends standing on the floor of a finished city.
ARRIVE = """async ([id, city]) => { const {world2: w, STATE, PLAYER, openGameHub} = __VH, P = PLAYER.body.position; STATE.mode = 'FOOT'; STATE.currentVehicle = null; openGameHub('world-map'); await D.wait(150); document.querySelector(`[data-map-location="${id}"]`).click(); await D.wait(80); document.getElementById('wm-travel').click();
    const t = w.PLACES.teleports.find(t => t.id === id); let low = 99, first = null; const step = () => { H.step(); const gap = P.y - 1.22 - D.floor(P.x, P.z, P.y - 1.22); if (first === null) first = gap; low = Math.min(low, gap); };
    // What a phone does: the world goes on while the city is being built.
    let n = 0; for (; n < 9000 && (n < 90 || !w[city].settled); n++) { step(); if (n % 6 === 0) { S.draw(); await D.wait(1); } } for (let i = 0; i < 120; i++) step(); S.draw();
    return {id, from: D.r(Math.hypot(P.x - t.x, P.z - t.z)), feet: D.r(P.y - 1.22 - D.floor(P.x, P.z, P.y - 1.22)), low: D.r(low), frames: n, state: w[city].state, settled: w[city].settled, black: D.r(S.black()), bad: S.bad}; }"""


def menu(a, profile):
    ctx, page, errors, _ = held(a, profile, '?fps=1')
    bad, out = [], {}
    for lang, names in NAMES.items():
        r = out[lang] = page.evaluate(LABELS, lang)
        if [re.sub(r'^\W+', '', c or '') for c in r['chips']] != names or r['titles'] != names:
            bad.append([lang, 'names', r['chips'], r['titles']])
        if r['text'] or 'pill-mission' in r['tabs'] or r['hidden'] != ['pill-mission', 'pill-cop-chase', 'explore-picks'] or not r['lineShown']:
            bad.append([lang, r['text'], r['tabs'], r['hidden'], r['line']])
    out['arrive'] = [page.evaluate(ARRIVE, [IDS[k], k]) for k in ('resort', 'bay', 'old', 'cbd')]
    for r in out['arrive']:
        if not r['settled'] or abs(r['feet']) > 0.25 or r['low'] < -0.3 or r['from'] > 6 or r['black'] > 0.9 or r['bad']:
            bad.append(r)
    ctx.close()
    # The line in the settings: to the old map and back, each with its own text; fps stays.
    ctx, page, e2, _ = live(a, profile, a.url + '?fps=1&bay=0')
    for want in ('?world=1&fps=1', '?fps=1'):
        line = page.evaluate("() => { __VH.openGameHub('settings-modal'); return document.getElementById('world-switch').textContent.trim(); }")
        with page.expect_navigation(wait_until='commit'):
            page.evaluate("document.getElementById('world-switch').click()")
        page.wait_for_function(WORLD)
        got = page.evaluate('[location.search, !!__VH.world2]')
        out.setdefault('switch', []).append([line, *got])
        if got != [want, want == '?fps=1']:
            bad.append(['switch', want, got])
    ctx.close()
    return not bad and not errors + e2, dict(bad=bad, **out, errors=(errors + e2)[:3])


# ---- saves
OLD_SAVE = json.dumps(dict(json.loads(SAVE), cash=19327)) if SAVE else json.dumps(dict(cash=19327))
SPEND = "cash => { const {STATE} = __VH; STATE.cash = cash; __VH.changeLanguage(document.documentElement.lang === 'en' ? 'zh-TW' : 'en'); window.dispatchEvent(new Event('pagehide')); }"
KEPT = "() => ({old: localStorage.getItem('vh_save'), w2: localStorage.getItem('vh_save_w2'), writes: [...new Set(writes)].filter(k => k.startsWith('vh_save')), cash: __VH.STATE.cash, lang: document.documentElement.lang})"


def saves(a, profile):
    out, bad = {}, []
    for name, store in (('none', {}), ('old only', dict(vh_save=OLD_SAVE)), ('both', dict(vh_save=OLD_SAVE, vh_save_w2=json.dumps(dict(json.loads(OLD_SAVE), cash=777)))), ('broken new', dict(vh_save=OLD_SAVE, vh_save_w2='{'))):
        ctx, page, errors, _ = live(a, profile, a.url, store)
        first = page.evaluate(KEPT)
        page.evaluate(SPEND, 4242)
        spent = page.evaluate(KEPT)
        page.goto(a.url, wait_until='commit')
        page.wait_for_function(WORLD)
        again = page.evaluate(KEPT)
        page.goto(a.url + '?world=1', wait_until='commit')
        page.wait_for_function(WORLD)
        back = page.evaluate(KEPT)
        ctx.close()
        out[name] = dict(newWorld=first['cash'], afterReload=again['cash'], oldMap=back['cash'], writes=sorted({*first['writes'], *spent['writes'], *again['writes']}))
        was = store.get('vh_save')
        ok = {'none': first['cash'] == back['cash'], 'old only': first['cash'] == back['cash'] == 19327, 'both': first['cash'] == 777 and back['cash'] == 19327, 'broken new': back['cash'] == 19327}[name]
        if not ok or any(r['old'] != was for r in (first, spent, again)) or 'vh_save' in out[name]['writes'] or again['cash'] != 4242 or not again['w2'] or errors:
            bad.append([name, out[name], errors[:2]])
    return not bad, dict(rows=out, bad=bad)


# ---- offline
def offline(a, profile):
    disk = sorted(str(p) for p in Path('js/world2').rglob('*.js'))
    unused = ['js/world2/towns/airport-town.js', 'js/world2/towns/southgate.js']      # the bay city stands there (REPLACES of bay/land.js); only bay=0 and ?world=2 ask for them
    ctx, page, errors, _ = live(a, profile, a.url, sw='allow', viewport=(160, 74))
    page.wait_for_function('!!navigator.serviceWorker.controller')
    page.wait_for_load_state('networkidle')
    cached = "async files => { const hit = await Promise.all(files.map(f => caches.match('./' + f))); return files.filter((f, i) => !hit[i]); }"
    for _ in range(40):
        missing = page.evaluate(cached, [f for f in disk if f not in unused])
        if not missing:
            break
        page.wait_for_timeout(500)
    ctx.set_offline(True)
    seconds, places = [], []
    try:
        for query in ('', '?fps=1'):
            page.goto(a.url + query, wait_until='commit')
            page.wait_for_function(WORLD, timeout=60000)
            seconds.append(page.evaluate('async () => { await __VH.world2.ready; return +(performance.now() / 1000).toFixed(1); }'))
        for k in ('old', 'bay', 'resort', 'cbd', 'tokyo', 'west'):
            page.evaluate("id => { const t = __VH.world2.PLACES.teleports.find(t => t.id === id); __VH.teleportTo(t.x, t.z, 0); }", IDS[k])
            page.wait_for_function('k => __VH.world2[k].settled', arg=k)
            places.append(k)
    except Exception as e:
        errors.append(str(e).split('\n')[0][:200])
    ctx.close()
    listed = set(re.findall(r'"\./(js/world2/[^"]+)"', Path('sw.js').read_text()))
    return not missing and set(unused) < set(disk) and len(seconds) == 2 and places == ['old', 'bay', 'resort', 'cbd', 'tokyo', 'west'] and not errors, dict(files=len(disk), missing=missing[:5], secondsOffline=seconds, cities=places, precachedBySw=len(listed), toPrecache=[f for f in disk if f not in listed] if a.list else len(disk) - len(listed), errors=errors[:3])


# ---- play
WATCH = """() => { window.long = []; new PerformanceObserver(l => { for (const e of l.getEntries()) long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({type: 'longtask', buffered: true});
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => cb.name === 'animate' && !window.began ? (window.began = performance.now(), raf(t => { cb(t); window.moved = performance.now(); })) : raf(cb); }"""


def play(a, profile):
    device, quality = profile.split('_')
    rows = dict(head=[], base=[], old=[])
    urls = dict(head=a.url, base=a.base + FLAGS, old=a.base)
    for side in ('old', *('base', 'head', 'head', 'base') * 2, 'base', 'head', 'old'):
        ctx = a.browser.new_context(viewport=dict(width=480, height=222), user_agent='Android Mobile', service_workers='block')
        page, errors = ctx.new_page(), []
        page.on('pageerror', lambda e: errors.append(str(e)[:200]))
        page.add_init_script("localStorage.setItem('vh_settings', JSON.stringify({quality: '%s', qualityDevice: '%s'})); (%s)()" % (quality, device, WATCH))
        page.goto(urls[side], wait_until='commit')
        page.wait_for_function('window.moved', timeout=120000)
        page.wait_for_timeout(300)
        rows[side].append(page.evaluate("""() => { const w = __VH.world2, ms = ['cbd', 'old', 'bay', 'resort'].map(k => w && w[k] ? Math.round(w[k].stats.planMs) : 0), l = long.filter(e => e[0] < moved);
            return {play: Math.round(moved), install: w ? Math.round(w.installMs) : 0, plan: w ? Math.round(w.bakeMs + ms[0]) : 0, blocked: l.reduce((s, e) => s + e[1], 0), longest: l.map(e => e[1]).sort((p, q) => q - p).slice(0, 3), states: w ? ['cbd', 'old', 'bay', 'resort'].map(k => w[k] ? w[k].state : 0) : 0}; }"""))
        rows[side][-1]['errors'] = errors
        ctx.close()
    mid = {s: dict(**{k: round(median(r[k] for r in v)) for k in ('play', 'install', 'plan', 'blocked')}, longest=[round(median(r['longest'][i] if len(r['longest']) > i else 0 for r in v)) for i in range(3)]) for s, v in rows.items()}
    ok = mid['head']['play'] <= 10000 and mid['head']['play'] <= 1.15 * mid['base']['play'] + 200 and not any(r['errors'] for v in rows.values() for r in v)
    return ok, dict(limitMs=10000, **mid, runs={s: [r['play'] for r in v] for s, v in rows.items()}, citiesAtStart=rows['head'][-1]['states'])


# ---- hitch: the arrival measurements of the four cities' own gates, on the default world. --part i/4 is one city.
def hitch(a, profile):
    part, parts = map(int, a.part.split('/'))
    out, bad = {}, []
    for k in CITIES[part::parts]:
        for side in ('head', 'base'):
            ctx, page, errors, _ = held(a, profile, '' if side == 'head' else FLAGS, side)
            page.evaluate({'cbd': cc.HELP, 'old': co.HELP, 'bay': bc.HELP, 'resort': rc.HELP}[k])
            r = page.evaluate({'cbd': cc.APPEAR, 'old': co.APPEAR, 'bay': bc.APPEAR, 'resort': rc.APPEAR}[k])
            plan = page.evaluate('k => __VH.world2[k].stats.planMs', k)
            ctx.close()
            near = r.get('nearHitchMs', r.get('blockHitchMs'))
            out.setdefault(k, {})[side] = dict(hitchMs=r['hitchMs'], nearHitchMs=near, sliceMs=r['maxSliceMs'], planMs=round(plan))
            if errors or side == 'head' and (r['hitchMs'] > 100 or near > 100):
                bad.append([k, side, r['hitchMs'], near, errors[:2]])
    return not bad, dict(part=a.part, limitMs=100, **out, bad=bad)


# ---- heap
def settled(page, cdp):
    return bc.settled(page, cdp) / MIB


def rounds(a, profile, query, side, n):
    ctx, page, errors, cdp = held(a, profile, query, side, viewport=(320, 148))
    start = settled(page, cdp)
    for _ in range(2):          # warm up: code, caches, the shared worker modules
        for k in CITIES:
            page.evaluate("k => D.go(k)", k)
            page.evaluate("D.go('far')")
    first = page.evaluate("D.go('far')")
    ref, kept0, rows, there, leaks = settled(page, cdp), co.kept(cdp), [], {}, []
    for _ in range(n):
        row = {}
        for k in CITIES:
            page.evaluate("k => D.go(k)", k)
            there.setdefault(k, []).append(settled(page, cdp))
            gone = page.evaluate("D.go('far')")
            row[k] = round(settled(page, cdp) - ref, 3)
            if gone != first:
                leaks.append([k, gone, first])
        rows.append(row)
    kept1 = co.kept(cdp)
    page.evaluate("D.go('cbd')")
    after = settled(page, cdp)
    ctx.close()
    return dict(startMiB=round(start, 2), farMiB=round(ref, 2), inCityMiB={k: round(median(v), 2) for k, v in there.items()}, afterLeavingMiB=rows, objectsKeptMiB=round((kept1[0] - kept0[0]) / MIB, 3), compiledCodeMiB=round((kept1[1] - kept0[1]) / MIB, 3), backAtStartMiB=round(after, 2), counts=first, leaks=leaks[:3], errors=errors[:3])


def heaps(a, profile):
    out = dict(head=rounds(a, profile, '', 'head', a.cycles))
    if not a.fast:
        out['base'] = rounds(a, profile, FLAGS, 'base', a.cycles)
    h = out['head']
    most = max(h['startMiB'], h['backAtStartMiB'], *h['inCityMiB'].values())
    # Every single leaving is noise of +-0.2 MiB and the code the engine goes on compiling; what stays of the cities is in the snapshots.
    last = {k: round(median(r[k] for r in h['afterLeavingMiB']) - (h['compiledCodeMiB'] if h['compiledCodeMiB'] > 0 else 0), 3) for k in CITIES}
    return most <= 90 and max(last.values()) <= 0.25 and h['objectsKeptMiB'] <= 0.25 and not h['leaks'] and not h['errors'], dict(limitMiB=90, worstMiB=most, medianAfterLeavingLessCodeMiB=last, **out)


# ---- draws: the views and limits of the cities' own gates. --part i/4 is one city.
def draws(a, profile):
    part, parts = map(int, a.part.split('/'))
    low, out, bad = profile == 'PHONE_LOW', {}, []
    for k in CITIES[part::parts]:
        ctx, page, errors, _ = held(a, profile, '', viewport=(844, 390))
        page.evaluate({'cbd': cc.HELP, 'old': co.HELP, 'bay': bc.HELP, 'resort': rc.HELP}[k])
        if k == 'cbd':
            rows = page.evaluate(cc.BUDGET, cc.CITY_VIEWS)['rows']
        elif k == 'old':
            rows = page.evaluate(co.BUDGET, [(co.SOUTH + co.ACROSS)[::3], [16, 21.5]])['rows']
        elif k == 'bay':
            rows = page.evaluate(bc.BUDGET, bc.VIEWS[::3])['rows']
        else:
            rows = page.evaluate(rc.BUDGET, list(rc.VIEWS.values())[::max(1, len(rc.VIEWS) // 14)])['rows']
        ctx.close()
        calls, triangles = (85, 250000 if low else 520000) if k == 'bay' else (90, 260000 if low else 550000)
        out[k] = dict(views=len(rows), calls=max(r['calls'] for r in rows), triangles=max(r['triangles'] for r in rows), limit=[calls, triangles])
        if out[k]['calls'] > calls or out[k]['triangles'] > triangles or len(rows) < 8 or errors:
            bad.append([k, errors[:2]])
    return not bad, dict(part=a.part, **out, bad=bad)


# ---- tour and drive: the floor under player and car, frames without content.
EYE = "D.eye = (x, y, z, yaw) => { const c = __VH.camera; c.position.set(x - Math.sin(yaw) * 9, y + 4, z - Math.cos(yaw) * 9); c.lookAt(x + Math.sin(yaw) * 12, y + 1, z + Math.cos(yaw) * 12); c.updateMatrixWorld(true); }; D.look = () => { S.draw(); const b = S.black(); D.frames = (D.frames || 0) + 1; if (S.bad) D.nan = (D.nan || 0) + 1; if (b > 0.9) (D.dark ||= []).push(D.states()); D.most = Math.max(D.most || 0, b); };"
TOUR = """async order => { const {world2: w, STATE, PLAYER, teleportTo, skyAtHour, applySkyParams, INPUT, CAM} = __VH, P = PLAYER.body.position, out = [];
    for (const [i, id, city] of order) { STATE.timeOfDay = i % 2 ? 21 : 14; applySkyParams(skyAtHour(STATE.timeOfDay)); STATE.mode = 'FOOT'; STATE.currentVehicle = null; const t = w.PLACES.teleports.find(t => t.id === id); teleportTo(t.x, t.z, t.h || 0); INPUT.forward = false; INPUT.joyActive = false; INPUT.joyY = 0;
        let low = 99, n = 0, y0 = null; for (; n < 9000 && (n < 60 || !w[city].settled); n++) { H.step(); low = Math.min(low, P.y - 1.22 - D.floor(P.x, P.z, P.y - 1.22)); if (n % 6 === 0) { D.eye(P.x, P.y, P.z, i); D.look(); await D.wait(1); } }
        // Then a walk of ten seconds in four directions.
        for (let d = 0; d < 4; d++) { CAM.yaw = d * Math.PI / 2 + 0.3; INPUT.joyActive = true; INPUT.joyX = 0; INPUT.joyY = -1; for (let k = 0; k < 150; k++) { H.step(); if (!(w.swim && STATE.swimming)) low = Math.min(low, P.y - 1.22 - D.floor(P.x, P.z, P.y - 1.22)); if (k % 15 === 0) { D.eye(P.x, P.y, P.z, CAM.yaw); D.look(); } } await D.wait(0); }
        INPUT.joyActive = false; INPUT.joyY = 0; out.push({id, low: D.r(low), frames: n, settled: w[city].settled, at: [P.x, P.y, P.z].map(D.r)}); }
    return {stops: out, drawn: D.frames, nan: D.nan || 0, dark: D.dark || [], darkest: D.r(D.most)}; }"""


def tour(a, profile):
    ctx, page, errors, _ = held(a, profile, '', viewport=(320, 148))
    page.evaluate(EYE)
    r = page.evaluate(TOUR, [[i, IDS[k], k] for i, k in enumerate(['old', 'bay', 'resort', 'cbd', 'resort', 'bay', 'cbd', 'old'])])
    ctx.close()
    bad = [s for s in r['stops'] if not s['settled'] or s['low'] < -0.6]
    return not bad and not r['nan'] and not r['dark'] and not errors, dict(**r, bad=bad, errors=errors[:3])


# The car follows the way at 18 m/s, its heading set, pitch and height left to its wheels. Where a parked car or a wall
# holds it, it goes on 12 m further: this gate is about the ground, the streets have gates of their own.
DRIVE = """async ([i, pieces]) => { const {world2: w, STATE, INPUT, skyAtHour, applySkyParams} = __VH, m = await import('/tools/world2/default_route.mjs'), R = m.piece(i, pieces), b = H.b, S0 = [0], states = new Set(), falls = [], held = [];
    for (let k = 1; k < R.length; k++) S0.push(S0[k - 1] + Math.hypot(R[k][0] - R[k - 1][0], R[k][1] - R[k - 1][1])); const long = S0.at(-1); let q = 1;
    const at = u => { u = Math.max(0, Math.min(long, u)); while (q > 1 && S0[q - 1] > u) q--; while (q < S0.length - 1 && S0[q] < u) q++; const l = S0[q] - S0[q - 1] || 1, t = (u - S0[q - 1]) / l, a0 = R[q - 1], c = R[q], ux = (c[0] - a0[0]) / l, uz = (c[1] - a0[1]) / l, off = /^cbd/.test(a0[2]) ? 2.3 : /^resort/.test(a0[2]) ? 0.35 : 2; return [a0[0] + (c[0] - a0[0]) * t - uz * off, a0[1] + (c[1] - a0[1]) * t + ux * off, ux, uz, a0[2]]; };
    const put = (u, y) => { const [x, z, ux, uz] = at(u); w.prime(x, z); H.place(x, z, Math.atan2(ux, uz), 10); b.position.y = D.floor(x, z, y) + 0.9; b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); b.aabbNeedsUpdate = true; };
    let u = 4, n = 0, mark = 0, slow = 0, gap = 0, where = null, wet = 0; STATE.timeOfDay = 14; applySkyParams(skyAtHour(14)); put(u); for (let k = 0; k < 30; k++) H.step();
    while (u < long - 8 && n++ < 60000) {
        const here = at(u), ahead = at(u + 16), top = here[2] * ahead[2] + here[3] * ahead[3] < 0.8 ? 8 : 18; INPUT.forward = Math.hypot(b.velocity.x, b.velocity.z) < top; H.step();
        for (let k = 0; k < 8 && u < long - 8; k++) { const p = at(u), d = (b.position.x - p[0]) * p[2] + (b.position.z - p[1]) * p[3]; if (d <= 0) break; u += Math.max(0.05, Math.min(d, 1)); }
        // Round a sharp corner the car is at the point ahead before it has passed the corner.
        { const p = at(u + 7); if (Math.hypot(b.position.x - p[0], b.position.z - p[1]) < 3) u += 1; }
        const p = at(u + 7), yaw = Math.atan2(p[0] - b.position.x, p[1] - b.position.z), v = Math.hypot(b.velocity.x, b.velocity.z), f = b.quaternion.vmult(new b.position.constructor(0, 0, 1)), d = yaw - Math.atan2(f.x, f.z), turn = new b.quaternion.constructor(0, Math.sin(d / 2), 0, Math.cos(d / 2));
        turn.mult(b.quaternion, b.quaternion); b.angularVelocity.y = 0; const go = Math.min(v, top + 2); b.velocity.x = Math.sin(yaw) * go; b.velocity.z = Math.cos(yaw) * go;
        const y = H.tire(), floor = D.floor(b.position.x, b.position.z, y + 0.4), g = floor - y; if (g > gap) { gap = g; where = [b.position.x, b.position.z].map(D.r).concat(at(u)[4]); }
        if (g > 1 || !Number.isFinite(y)) { falls.push([D.r(b.position.x), D.r(y), D.r(b.position.z), D.r(floor), at(u)[4]]); if (falls.length > 5) break; u += 12; put(u, floor); }
        slow = v < 2 ? slow + 1 : 0; if (n % 240 === 0) { if (u - mark < 6) slow = 99; mark = u; } if (slow > 60) { held.push([Math.round(b.position.x), Math.round(b.position.z), at(u)[4]]); u += 12; put(u, y); slow = 0; if (held.length > 60) break; }
        if (n % 20 === 0) { D.eye(b.position.x, b.position.y, b.position.z, yaw); D.look(); if (n % 40 === 0) await D.wait(1); for (const [k, s] of Object.entries(D.states())) if (s === 'ready') states.add(k); }
    }
    INPUT.forward = false; INPUT.joyActive = false;
    return {piece: i, way: [...new Set(R.map(p => p[2].replace(/#.*/, '')))].join(' | '), metres: Math.round(long), driven: Math.round(u), seconds: Math.round(n / 60), falls, deepest: D.r(gap), where, held: held.length, heldAt: held.slice(0, 8), cities: [...states], drawn: D.frames, nan: D.nan || 0, dark: D.dark || [], darkest: D.r(D.most)}; }"""


def drive(a, profile):
    out, bad = [], []
    part, parts = map(int, a.part.split('/'))
    for i in range(8)[part::parts]:
        ctx, page, errors, _ = held(a, profile, '', viewport=(240, 112))
        page.evaluate(EYE)
        r = page.evaluate(DRIVE, [i, 8])
        ctx.close()
        out.append(r)
        if r['falls'] or r['driven'] < r['metres'] - 9 or r['nan'] or r['dark'] or errors:
            bad.append([i, errors[:2]])
    return not bad, dict(part=a.part, pieces=out, bad=bad)


GATES = dict(table=table, old=old, menu=menu, saves=saves, offline=offline, play=play, hitch=hitch, heap=heaps, draws=draws, tour=tour, drive=drive)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(GATES))
    p.add_argument('--part', default='0/1')
    p.add_argument('--cycles', type=int, default=3)
    p.add_argument('--fast', action='store_true', help='heap: without BASE')
    p.add_argument('--list', action='store_true', help='offline: print the files for the precache list')
    p.add_argument('--baseline', action='store_true')
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
    ok = True
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        tar = subprocess.run(['git', 'archive', BASE, 'index.html', 'sw.js', 'js', 'css', 'libs', 'manifest.webmanifest', 'manifest.zh-TW.webmanifest'], capture_output=True, check=True).stdout
        subprocess.run(['tar', '-x', '-C', tmp], input=tar, check=True)
        a.base = serve(tmp)
        a.url = serve(tmp) if a.baseline else serve(Path.cwd())
        a.browser = tc.launch(pw)
        for profile in a.profiles or ['PHONE_MED']:
            for name in a.only.split(','):
                try:
                    good, detail = GATES[name](a, profile)
                except Exception as e:   # a gate that cannot run has failed
                    good, detail = False, dict(error=str(e).split('\n')[0][:300])
                ok &= tc.gate(name.upper(), bool(good), dict(profile=profile, **detail))
        a.browser.close()
    print('RESULT:', 'PASS' if ok else 'FAIL')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
