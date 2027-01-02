// T-060 stage D: what the player spends and collects in the park: tickets and the day pass, food, games, the stamp card, prizes, photo places. All of it lives in
// the save of the game under the one key `park` (older saves simply have none of it) and is paid from the cash of the game.
//
// Nobody is ever locked out: who cannot pay a ticket is handed a day pass for nothing, in the same press of the button; food and games for an empty
// purse are on the house.
export const PASS = { price: 60, hours: 24 }, MANOR = 'manor';
// What one ride costs without a pass.
const BIG = 9, MIDDLE = 7, LITTLE = 4;
export const FARES = { steel: BIG, wood: BIG, flume: BIG, drop: BIG, kart: BIG, mine: BIG, manor: BIG, family: MIDDLE, wheel: MIDDLE, ship: MIDDLE, swing: MIDDLE, bumper: MIDDLE, slides: MIDDLE, train: LITTLE, carousel: LITTLE, cups: LITTLE, tubes: LITTLE, spin0: LITTLE, spin1: LITTLE, spin2: LITTLE, spin3: LITTLE };
// The card: a field for everything one can ride, and the haunted house.
export const STAMPS = ['steel', 'wood', 'mine', 'flume', 'drop', 'kart', 'family', 'ship', 'swing', 'wheel', 'slides', 'tubes', 'train', 'carousel', 'cups', 'bumper', 'spin0', 'spin1', 'spin2', 'spin3', MANOR];
export const REWARDS = [{ at: 5, cash: 100 }, { at: 12, prize: 'sheep', size: 3 }, { at: STAMPS.length, cash: 1000, prize: 'fox', size: 3, gold: true }];
// Plush toys of the park, its own animals. Sizes 1 to 3.
export const PLUSH = { fox: ['Twinkle the fox', '狐狸閃閃'], owl: ['Pip the owl', '貓頭鷹小皮'], sheep: ['Nimbus the cloud sheep', '雲朵羊棉棉'], octopus: ['Coral the octopus', '章魚珊珊'], penguin: ['Rocket the penguin', '企鵝火箭'], dragon: ['Ember the dragon', '小龍火火'] };
export const KINDS = Object.keys(PLUSH), SIZES = [null, ['small', '小'], ['medium', '中'], ['giant', '特大']];
export const PLACES = 6;      // photo spots (snaps.js); all of them together bring a prize

const count = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
// state: of the game (cash); save: () => its save, or null; write: keeps it and shows the cash; now: () => milliseconds.
export function createWallet({ state, save = () => null, write = () => {}, now }) {
    const own = {}; let used = null;
    // The part of the save that is the park's, whatever was in there before.
    function book() {
        const s = save() || own; if (used && used.s === s && s.park === used.p) return used.p; const p = s.park && typeof s.park === 'object' && !Array.isArray(s.park) ? s.park : s.park = {};
        p.until = count(p.until); p.gold = !!p.gold; if (!Array.isArray(p.stamps)) p.stamps = []; p.stamps = p.stamps.filter((id, i, a) => STAMPS.includes(id) && a.indexOf(id) === i); for (const k of ['prizes', 'tastes', 'best']) if (!p[k] || typeof p[k] !== 'object' || Array.isArray(p[k])) p[k] = {}; if (!Array.isArray(p.photos)) p.photos = []; p.given = count(p.given); p.album = !!p.album; used = { s, p }; return p;
    }
    const cash = () => Number.isFinite(state?.cash) ? state.cash : 0, keep = () => write();
    function pay(price) { if (cash() < price) return false; state.cash = cash() - price; keep(); return true; }
    const left = () => { const p = book(); return p.gold ? Infinity : Math.max(0, p.until - now()); };
    const wallet = {
        get cash() { return cash(); }, book, pay, left, get pass() { const p = book(); return p.gold ? 'gold' : left() > 0 ? 'day' : null; }, fare: id => FARES[id] ?? LITTLE,
        // The day pass: bought, or for nothing if there is too little in the purse. -> 'bought' | 'free'
        buyPass() { const p = book(), paid = pay(PASS.price); p.until = Math.max(now(), p.until) + PASS.hours * 3600e3; keep(); return paid ? 'bought' : 'free'; },
        // Getting on: { how: 'pass' | 'ticket' | 'free', price }. It never refuses.
        admit(id) { if (wallet.pass) return { how: 'pass', price: 0 }; const price = wallet.fare(id); if (pay(price)) return { how: 'ticket', price }; book().until = now() + PASS.hours * 3600e3; keep(); return { how: 'free', price: 0 }; },
        // Food and games: paid, or on the house.
        spend(price) { return pay(price) ? 'paid' : 'free'; },
        prize(kind, size) { const p = book(), k = kind + size; p.prizes[k] = count(p.prizes[k]) + 1; keep(); return { kind, size }; },
        taste(id) { const p = book(); p.tastes[id] = count(p.tastes[id]) + 1; keep(); return p.tastes[id]; },
        best(id, v) { const p = book(), was = count(p.best[id]); if (v > was) { p.best[id] = v; keep(); return true; } return false; },
        // A place where one was photographed. -> { first, count, prize }
        photo(id) { const p = book(), first = !p.photos.includes(id); if (first) p.photos.push(id); let prize = null; if (p.photos.length >= PLACES && !p.album) { p.album = true; prize = wallet.prize('owl', 3); } keep(); return { first, count: p.photos.length, prize }; },
        // A ride ridden to its end. -> null if the field is full already, else { count, all, rewards }
        stamp(id) { const p = book(); if (!STAMPS.includes(id) || p.stamps.includes(id)) return null; p.stamps.push(id); const rewards = []; while (p.given < REWARDS.length && p.stamps.length >= REWARDS[p.given].at) { const r = REWARDS[p.given++]; rewards.push(r); if (r.cash) state.cash = cash() + r.cash; if (r.prize) wallet.prize(r.prize, r.size); if (r.gold) p.gold = true; } keep(); return { count: p.stamps.length, all: STAMPS.length, rewards }; },
        get stamps() { return book().stamps; }, get next() { return REWARDS[book().given] || null; }
    };
    return wallet;
}
