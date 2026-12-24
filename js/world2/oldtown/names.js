// T-032 L3b-2: the shops of the old town: trades and invented names. Trades are those of T-036 (js/world2/shops.js),
// so that its interiors can follow the sign. Every shop of the plan gets a trade its neighbours do not have and a name
// no other shop has.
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
    grocer: ['THE GREEN CART', 'OBST & MEHR', 'LA HUERTA', 'APPLE & PEAR', 'CORNER PANTRY', 'THE LEMON TREE']
};
export const KEYS = Object.keys(TRADES);
// Trades that put tables, flowers or crates before their door.
export const OUTSIDE = { cafe: 'cafe', bakery: 'cafe', restaurant: 'cafe', bar: 'cafe', icecream: 'cafe', noodles: 'cafe', deli: 'crates', grocer: 'crates', florist: 'flowers' };
const FIRST = ['OLD', 'LITTLE', 'GRAND', 'GREEN', 'SILVER', 'HARBOUR', 'NORTH', 'CORNER', 'BELL', 'SWAN', 'ANCHOR', 'LINDEN', 'MARBLE', 'TOWER', 'GARDEN', 'STAR', 'ORANGE', 'CASTLE', 'RIVER', 'QUEENS', 'LION', 'ROSE', 'HALF MOON', 'MILLERS', 'COPPER', 'IVORY', 'WILLOW', 'DOVE', 'RAVEN', 'SAFFRON', 'AMBER', 'WINDMILL', 'HERON', 'CHESTNUT', 'LANTERN', 'BRIDGE', 'FOUNTAIN', 'CLOVER', 'TWO MOONS', 'GATE'];
const LAST = { cafe: ['CAFE', 'COFFEE', 'TEA ROOM'], bakery: ['BAKERY', 'BREAD', 'PASTRY'], deli: ['DELI', 'CHEESE', 'PROVISIONS'], restaurant: ['KITCHEN', 'BISTRO', 'TABLE'], bar: ['TAVERN', 'WINE BAR', 'CELLAR'], noodles: ['NOODLES', 'DUMPLINGS', 'SOUP'], books: ['BOOKS', 'PRESS', 'MAPS'], records: ['RECORDS', 'MUSIC', 'SOUND'], fashion: ['TAILORS', 'DRESSES', 'KNITS'], shoes: ['SHOES', 'BOOTS', 'LEATHER'], jeweller: ['WATCHES', 'JEWELS', 'GEMS'], florist: ['FLOWERS', 'ROSES', 'PLANTS'], icecream: ['GELATO', 'SORBET', 'ICES'], gym: ['GYM', 'BOXING', 'YOGA'], gallery: ['GALLERY', 'PRINTS', 'POTTERY'], grocer: ['GROCER', 'FRUIT', 'PANTRY'] };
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
