// T-032 L3b-2: the shops of the old town: trades and invented names. The rooms behind the panes and the sets on the
// pavement are those of T-036 (../shops.js), chosen by the trade on the sign. Every shop of the plan gets a trade its neighbours do not have and a name
// no other shop has.
import { T, SETS } from '../shops.js';

export const TRADES = {
    cafe: ['CAFE MARLENE', 'THE BLUE CUP', 'CAFE ORSINO', 'MOKA & MILK', 'CAFE VIOLETTE', 'THE SLOW SPOON', 'CAFE LINDEN', 'KAFFEE HOF', 'CAFE DEL PONT', 'SUGAR LANE', 'CAFE AURORA', 'THE COPPER POT'],
    bakery: ['GOLDEN CRUST', 'PAIN & PLUM', 'THE FLOUR LOFT', 'BREZEL HAUS', 'LA MIGA', 'OVEN NO. 9', 'WHEATSHEAF', 'BUTTER & RYE', 'PETIT FOURNIL', 'THE EARLY LOAF'],
    deli: ['OLIVE & SON', 'THE CHEESE BELL', 'CASA PIMIENTO', 'FIG & FENNEL', 'LARDER LANE', 'MONTE VERDE', 'THE PICKLE JAR', 'DELI NORDWIND', 'SALT & THYME', 'HAM & HONEY'],
    restaurant: ['LA LANTERNE', 'THE GILDED CARP', 'TRATTORIA SOLE', 'ZUM HIRSCHEN', 'CASA ROSALIA', 'THE OAK TABLE', 'CHEZ MIREILLE', 'EL PATIO AZUL', 'RIVERGATE GRILL', 'THE LONG SUPPER'],
    bar: ['THE BRASS OWL', 'BODEGA LUNA', 'THE CROOKED KEY', 'BAR CELESTE', 'KELLER 12', 'THE NIGHT FERRY', 'VERMUT & CO', 'THE THIRSTY FOX', 'BAR QUIMERA', 'THE SNUG'],
    noodles: ['RED BOWL', 'NOODLE ARCADE', 'STEAM & BROTH', 'LUCKY LADLE', 'THE LONG NOODLE', 'WOK CORNER'],
    books: ['PAPER MOON', 'THE THIRD SHELF', 'LIBRERIA FARO', 'INK & VELLUM', 'THE BOOK STAIR', 'OLD PAGES', 'FOLIO HOUSE', 'THE READING CAT'],
    records: ['SIDE B', 'NEEDLE & GROOVE', 'THE VINYL CELLAR', 'BLUE NOTE LANE', 'ECHO RECORDS', 'TURNTABLE 45'],
    fashion: ['MAISON CLAIR', 'THREAD & THIMBLE', 'ATELIER NOVA', 'MODAS ELENA', 'THE GREY COAT', 'LODEN & LACE', 'SILK ROW', 'TAILOR FINCH', 'STUDIO MARELLA', 'THE HAT BOX'],
    shoes: ['SOLE MATES', 'THE COBBLER', 'CALZADOS RIO', 'HEEL & TOE', 'BOOT & BUCKLE', 'THE RED SHOE'],
    jeweller: ['AMBER & ASH', 'CLOCKWORK LANE', 'THE PEARL DIVER', 'ORFEBRE', 'TICK & TOLL', 'GILT & GLASS'],
    florist: ['WILD ROSE', 'BLUMEN ECK', 'LA CAMELIA', 'PETAL & STEM', 'THE GREEN ARCH', 'FLOR DE MAYO', 'IVY & FERN'],
    icecream: ['GELATO NUVOLA', 'POLAR BEAR', 'THE FROZEN SPOON', 'HELADOS SUR', 'EIS ZAPFEN', 'PISTACHIO'],
    gym: ['IRON YARD', 'THE CLIMBING HALL', 'CORNER RING', 'STUDIO PULSE'],
    gallery: ['GALLERY NORD', 'THE WHITE ROOM', 'SALA ONCE', 'ATELIER 27', 'PRINT & FRAME', 'THE BLUE EASEL', 'CLAY & KILN'],
    grocer: ['THE GREEN CART', 'OBST & MEHR', 'LA HUERTA', 'APPLE & PEAR', 'CORNER PANTRY', 'THE LEMON TREE'],
    hotel: ['HOTEL BELLEVUE', 'GRAND HOTEL AURELIA', 'HOTEL ZUR LINDE', 'THE RIVERSIDE', 'HOTEL MIRADOR', 'THE OLD MINT']
};
export const KEYS = Object.keys(TRADES), LET = KEYS.filter(k => k !== 'hotel');     // LET: trades of an ordinary shop
// Two signs share a room of T-036: a bakery is a cafe with its cakes and loaves, a greengrocer a delicatessen with its
// crates of fruit. Two shops near each other never have the same room, whatever their signs say.
export const roomOf = trade => ({ bakery: 'cafe', grocer: 'deli' })[trade] || trade, roomIndex = trade => T[roomOf(trade)], setsOf = trade => SETS[roomOf(trade)];
const FIRST = ['OLD', 'LITTLE', 'GRAND', 'GREEN', 'SILVER', 'HARBOUR', 'NORTH', 'CORNER', 'BELL', 'SWAN', 'ANCHOR', 'LINDEN', 'MARBLE', 'TOWER', 'GARDEN', 'STAR', 'ORANGE', 'CASTLE', 'RIVER', 'QUEENS', 'LION', 'ROSE', 'HALF MOON', 'MILLERS', 'COPPER', 'IVORY', 'WILLOW', 'DOVE', 'RAVEN', 'SAFFRON', 'AMBER', 'WINDMILL', 'HERON', 'CHESTNUT', 'LANTERN', 'BRIDGE', 'FOUNTAIN', 'CLOVER', 'TWO MOONS', 'GATE'];
const LAST = { cafe: ['CAFE', 'COFFEE', 'TEA ROOM'], bakery: ['BAKERY', 'BREAD', 'PASTRY'], deli: ['DELI', 'CHEESE', 'PROVISIONS'], restaurant: ['KITCHEN', 'BISTRO', 'TABLE'], bar: ['TAVERN', 'WINE BAR', 'CELLAR'], noodles: ['NOODLES', 'DUMPLINGS', 'SOUP'], books: ['BOOKS', 'PRESS', 'MAPS'], records: ['RECORDS', 'MUSIC', 'SOUND'], fashion: ['TAILORS', 'DRESSES', 'KNITS'], shoes: ['SHOES', 'BOOTS', 'LEATHER'], jeweller: ['WATCHES', 'JEWELS', 'GEMS'], florist: ['FLOWERS', 'ROSES', 'PLANTS'], icecream: ['GELATO', 'SORBET', 'ICES'], gym: ['GYM', 'BOXING', 'YOGA'], gallery: ['GALLERY', 'PRINTS', 'POTTERY'], grocer: ['GROCER', 'FRUIT', 'PANTRY'], hotel: ['HOTEL', 'INN', 'LODGE'] };
// next(trade): a name not given before.
export function naming() {
    const used = {}, all = new Set();
    return t => {
        const k = used[t] = (used[t] ?? -1) + 1, L = TRADES[t];
        const n = k < L.length ? L[k] : `${FIRST[((k - L.length) * 7 + KEYS.indexOf(t) * 11) % FIRST.length]} ${LAST[t][Math.floor((k - L.length) / FIRST.length)]}`;
        if (all.has(n)) throw Error('oldtown: name given twice ' + n); all.add(n);
        return n;
    };
}
