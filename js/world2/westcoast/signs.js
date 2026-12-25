// T-040: every sign of the city. All names are invented; no real brand, no real place. Read by paint.js (which draws them) and
// by the builders (which pick them by the trade of the shop, shops.js).
import { wideUv, tallUv, landUv, portUv, posterUv, SHEET, SHEETS } from '../tokyo/signs.js';
export { wideUv, tallUv, landUv, portUv, posterUv, SHEET, SHEETS };
// [text, second line, style, trade]
export const WIDE = [
    ['Sunny Side Diner', 'BREAKFAST ALL DAY', 1, 'restaurant'], ['Golden Coast', 'SURF & SKATE', 3, 'fashion'], ['Marigold Books', 'NEW & USED', 6, 'books'], ['Rosita\'s Tacos', 'HECHO A MANO', 2, 'noodles'],
    ['PELICAN COFFEE', 'ROASTED UP THE HILL', 7, 'cafe'], ['Blue Heron', 'COCKTAIL LOUNGE', 5, 'bar'], ['Palmetto Records', 'VINYL & TAPES', 4, 'records'], ['Tilly\'s Flowers', 'FRESH EVERY DAY', 9, 'florist'],
    ['Westlight Bakery', 'BREAD & PIES', 7, 'deli'], ['MOONTIDE', 'DANCING NIGHTLY', 5, 'bar'], ['Cypress Drugs', 'SODA FOUNTAIN', 0, 'deli'], ['Old Pier Fish House', 'CATCH OF THE DAY', 3, 'restaurant'],
    ['Lucky Lantern', 'CHOP SUEY', 0, 'noodles'], ['Vista Optical', 'EYES EXAMINED', 8, 'jeweller'], ['Coral Reef Motel', 'POOL  COLOR TV', 5, 'hotel'], ['THE SUNCREST', 'APARTMENTS', 8, 'hotel'],
    ['Scoops & Sons', 'ICE CREAM PARLOR', 9, 'icecream'], ['Harbor Hardware', 'NAILS TO SAILS', 2, 'records'], ['Bellflower Shoes', 'REPAIRS WHILE U WAIT', 6, 'shoes'], ['Red Canyon BBQ', 'SMOKED 14 HOURS', 0, 'restaurant'],
    ['CLUB MIRAGE', 'LIVE MUSIC', 4, 'bar'], ['Hillside Grocery', 'PRODUCE  WINE  CHEESE', 7, 'deli'], ['Juniper & Co', 'DRY GOODS', 6, 'fashion'], ['Sandpiper Toys', 'KITES & MODELS', 1, 'books'],
    ['Big Wave Burger', 'SHAKES  FRIES', 1, 'noodles'], ['Fernando Barber', 'SHAVES & CUTS', 3, 'gym'], ['Halcyon Theater', 'TONIGHT 8 PM', 5, 'gallery'], ['Seabright Bank', 'SINCE THE GOLD DAYS', 8, 'office'],
    ['PACIFICO TRUST', 'MEMBER ISLAND FUND', 8, 'office'], ['Gull & Anchor', 'ALE HOUSE', 7, 'bar'], ['Poppy Vintage', 'CLOTHING 1920-1980', 9, 'fashion'], ['Orchid Gallery', 'PAINTINGS & PRINTS', 6, 'gallery'],
    ['Iron Palm Gym', 'OPEN 24 HOURS', 4, 'gym'], ['Dune Buggy Rentals', 'BY THE HOUR', 2, 'records'], ['Silver Screen Video', 'RENT ME', 4, 'records'], ['Mission Tile Works', 'SHOWROOM', 6, 'gallery'],
    ['Pinecone Outfitters', 'TENTS  BOOTS  MAPS', 7, 'shoes'], ['Clementine Cafe', 'PATIO IN REAR', 9, 'cafe'], ['Starboard Marine', 'ROPE  PAINT  ENGINES', 3, 'records'], ['Neon Cactus', 'TEQUILA BAR', 5, 'bar'],
    ['GOLDEN GAS', 'FULL SERVICE', 2, 'office'], ['Foghorn Seafood', 'CHOWDER IN BREAD', 0, 'restaurant'], ['Tideline Cannery', 'WAREHOUSE No. 9', 6, 'office'], ['Bayleaf Pasta', 'SINCE FOREVER', 7, 'restaurant'],
    ['Jade Garden', 'TEA & DUMPLINGS', 2, 'noodles'], ['Sundown Guitars', 'BUY  SELL  TRADE', 4, 'records'], ['Laguna Laundry', 'COIN-OP', 3, 'gym'], ['Magnolia Hotel', 'ROOMS WITH A VIEW', 8, 'hotel']];
// Upright blades, one letter below the other: [text, look].
export const TALL = [['DINER', 0], ['MOTEL', 2], ['LIQUOR', 4], ['HOTEL', 2], ['TACOS', 3], ['BAR', 1], ['JAZZ', 4], ['CAFE', 5], ['BOWL', 2], ['MUSIC', 1], ['DRUGS', 6], ['PIZZA', 0], ['SURF', 6], ['BOOKS', 7], ['DELI', 3], ['LOANS', 5],
    ['CORAL', 2], ['REX', 4], ['ROXO', 1], ['THEATER', 4], ['BAKERY', 5], ['GRILL', 0], ['CLUB', 2], ['TATTOO', 1], ['SHOES', 7], ['PARK', 6], ['EATS', 3], ['FISH', 6], ['STUDIO', 7], ['OPEN', 4], ['ARCADE', 1], ['SODA', 0],
    ['GAS', 3], ['RADIO', 0], ['WINE', 7], ['TEA', 5], ['LOFTS', 6], ['POOL', 2], ['GYM', 4], ['STEAK', 0], ['MARKET', 3], ['HATS', 7], ['VINYL', 1], ['DANCE', 2], ['PIER', 6], ['CREPES', 5], ['KITES', 3], ['TIKI', 4]];
// Billboards of four pictures: [kind, words, colours].
export const SHOWS = [['car', ['MERIDIAN 88', 'DRIVE THE COAST', 'WIDE OPEN', 'TEST ONE TODAY'], ['#f28a3c', '#c81f2d', '#fff3d6']], ['surf', ['GOLDEN COAST', 'BOARDS & WAX', 'WAVE REPORT 4 FT', 'SEE YOU OUT THERE'], ['#17a2b8', '#ffd45c', '#ffffff']], ['film', ['MIDNIGHT ON MARKET', 'A FILM IN COLOR', 'FRIDAY', 'HALCYON THEATER'], ['#2a0f3d', '#ff4f8a', '#ffd86b']], ['soda', ['Citrola', 'ORANGE & ICE', 'TWIST. FIZZ. AH.', 'Citrola'], ['#ff8a1f', '#ffffff', '#b8320f']]];
export const POSTERS = [['SUNSET JAZZ', 'FREE ON THE PIER', '#e2603a', '#fff0d0'], ['VISIT THE STARS', 'OBSERVATORY OPEN 8-11', '#13234a', '#f6e3a0'], ['ORANGES', 'FROM THE VALLEY', '#f29a2e', '#7a2a0a'], ['SAVE THE CABLE CARS', 'RIDE ONE TODAY', '#a8232b', '#ffe9c4'], ['HARBOR DAYS', 'BOATS  FOOD  MUSIC', '#1c6f86', '#e9fbff'], ['FARMERS MARKET', 'SATURDAYS AT THE WHARF', '#4d7f3a', '#fbf3cf'], ['LOST CAT', 'ANSWERS TO BISCUIT', '#efe6d2', '#3c2c22'], ['ROOM FOR RENT', 'BAY WINDOW, SOME FOG', '#d9e2e4', '#2c3e50']];
// Names on the corner posts (sheet of the running text, which this city does not use).
export const NAMES = ['SUNSET AVE', 'MARKET ST', 'PALM DR', 'COAST HWY', 'CABLE ST', 'POPPY LN', 'ALDER ST', 'BUENA WAY', 'CYPRESS ST', 'DOLORITA ST', 'EUCALYPT RD', 'FERN ST', 'GOLD ST', 'HYACINTH ST', 'IVY ST', 'JUNIPER ST'];
const e = 0.002; export const nameUv = i => { const u = (i & 1) / 2, r = ((i & 15) >> 1) / 8; return [SHEET.TICKER, [[u + e, r + 0.125 - e], [u + 0.5 - e, r + 0.125 - e], [u + 0.5 - e, r + e], [u + e, r + e]]]; };
export const nameOf = s => ({ sunset: 0, market: 1, palm: 2, coast: 3, cable: 4 })[s.id] ?? 5 + s.i * 7 % 11;
