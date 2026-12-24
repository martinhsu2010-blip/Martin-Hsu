// T-039: every sign, screen and board of the city. All names are invented; three languages. Read by paint.js (which draws
// them) and by the builders (which pick them). No real brand, no real place.
// [text, second line, style, trade of the shop behind it (shops.js), or null]
export const WIDE = [
    ['喫茶 ミルク座', 'MILK-ZA COFFEE', 1, 'cafe'], ['らーめん 龍灯', 'RYUTO NOODLES', 0, 'noodles'], ['福滿堂 餅舖', 'FUKUMANDO', 2, 'deli'], ['電器の星', 'HOSHI ELECTRIC', 3, 'records'],
    ['夜航書店', 'NIGHT FERRY BOOKS', 4, 'books'], ['ゲーム天橋', 'SKYBRIDGE GAMES', 5, 'records'], ['居酒屋 とんぼ', 'TONBO', 0, 'bar'], ['雲上咖啡', 'ABOVE THE CLOUDS', 1, 'cafe'],
    ['薬 ミドリ屋', 'MIDORIYA DRUGS', 6, 'deli'], ['カラオケ 月光', 'GEKKO KARAOKE', 5, 'bar'], ['寿し 汐見', 'SUSHI SHIOMI', 7, 'restaurant'], ['牛肉麵 老周', 'OLD ZHOU BEEF NOODLE', 0, 'noodles'],
    ['みなと市場', 'MINATO MARKET', 2, 'deli'], ['ORBIT RECORDS', '中古レコード', 4, 'records'], ['KUMO TOWER', '雲大樓', 8, 'office'], ['HOTEL SORA', 'ホテル空', 8, 'hotel'],
    ['花房 小春', 'KOHARU FLOWERS', 9, 'florist'], ['眼鏡 ひかり', 'HIKARI OPTICAL', 6, 'jeweller'], ['靴の山田堂', 'YAMADADO SHOES', 7, 'shoes'], ['ANIME 横丁', 'ALLEY OF PICTURES', 5, 'books'],
    ['ロボット工房', 'ROBOT WORKS', 3, 'records'], ['豆漿大王', 'KING OF SOY MILK', 2, 'restaurant'], ['珍珠茶舖', 'PEARL TEA', 9, 'icecream'], ['湯 鶴の湯', 'CRANE BATH', 7, 'gym'],
    ['PIXEL PALACE', '遊戯場', 5, 'gym'], ['コンビニ 24', 'NIJUYON', 6, 'deli'], ['焼肉 大門', 'DAIMON GRILL', 0, 'restaurant'], ['茶館 清和', 'SEIWA TEA HOUSE', 7, 'cafe'],
    ['NEON WARDROBE', '古着', 4, 'fashion'], ['着物 藤', 'FUJI KIMONO', 9, 'fashion'], ['時計 刻', 'KOKU WATCHES', 8, 'jeweller'], ['鮮魚 潮丸', 'SHIOMARU FISH', 3, 'deli'],
    ['MIRAI BANK', '未来銀行', 8, 'office'], ['HARBOUR ONE', '港口一號', 8, 'office'], ['ASTRAL EXCHANGE', '星辰交易所', 8, 'office'], ['画廊 無', 'GALLERY MU', 4, 'gallery'],
    ['たこ焼き 八助', 'HACHISUKE', 0, 'deli'], ['火鍋 紅門', 'RED GATE HOT POT', 2, 'restaurant'], ['楽器 音羽', 'OTOWA MUSIC', 4, 'records'], ['カメラ 銀河', 'GINGA CAMERA', 3, 'jeweller'],
    ['BAR 地下鉄', 'UNDERGROUND', 5, 'bar'], ['理容 すずき', 'SUZUKI BARBER', 6, 'gym'], ['包子舖 東來', 'DONGLAI BUNS', 2, 'deli'], ['甜品 芒果屋', 'MANGO HOUSE', 9, 'icecream'],
    ['文具 えんぴつ', 'ENPITSU PAPER', 1, 'books'], ['MOON DINER', '月球餐廳', 4, 'restaurant'], ['模型 小宇宙', 'MICRO COSMOS', 3, 'books'], ['旅館 竹泉', 'TAKEIZUMI INN', 7, 'hotel']];
// Upright signs, one character below the other.
export const TALL = [['夜航', 0], ['天橋遊戲', 1], ['光之塔', 2], ['龍門茶', 3], ['居酒屋', 0], ['電脳館', 4], ['カラオケ', 1], ['拉麵', 3], ['喫茶店', 5], ['麻雀荘', 2], ['薬局', 6], ['焼鳥', 0],
    ['書店', 7], ['ゲーム', 4], ['寿司', 5], ['漫画', 1], ['質屋', 2], ['映画館', 3], ['酒場', 0], ['眼科', 6], ['歯科', 6], ['美髪', 1], ['火鍋', 3], ['甜品', 5],
    ['ホテル', 2], ['無線', 4], ['部品街', 4], ['時計', 7], ['花屋', 1], ['中華', 3], ['劇場', 0], ['音楽', 1], ['旅館', 5], ['電玩城', 4], ['茶館', 7], ['大楼', 6],
    ['TOKIO', 2], ['ARCADE', 4], ['JAZZ', 0], ['SAKE', 3], ['24H', 6], ['CINEMA', 1], ['質', 2], ['湯', 5], ['米', 7], ['福', 3], ['灯', 0], ['空', 4]];
// Screens: four frames each. [kind, words, colours]
export const SHOWS = [['cola', ['ソーダ波', 'NAMI SODA', '波のしゅわしゅわ', '一口、海'], ['#00b7d8', '#ffffff', '#ff4f8b']], ['idol', ['星 詩織', 'LIVE 3.21', '夜空ドーム', 'SHIORI'], ['#ff3f9a', '#ffe36b', '#5b2bd8']], ['car', ['KAZE E-1', '風になる。', 'SILENT CITY', '新登場'], ['#0c1530', '#6fe6ff', '#ffffff']], ['news', ['都市新聞', '明日 晴れ 21°', '櫻花季開始', 'BAY WALK OPEN'], ['#082c5c', '#ffffff', '#ffcf3f']],
    ['game', ['ドラゴン宇宙', 'STAGE 88', 'PRESS START', '天橋遊戲'], ['#1b0a3c', '#7dff6a', '#ff3b5c']], ['cat', ['ねこ特急', 'MEOW EXPRESS', '全島翌日達', 'にゃー!'], ['#ffb300', '#3a1b00', '#ffffff']], ['tea', ['龍門烏龍', 'DRAGON GATE TEA', '山の香り', '冰/熱'], ['#0d4d3a', '#f2e6b4', '#e4572e']], ['sky', ['空旅', 'SORA AIR', '島から島へ', 'TAKE OFF'], ['#2f7de1', '#ffffff', '#ff6f61']]];
export const POSTERS = [['夏祭り', 'SUMMER FESTIVAL', '#d8303a', '#ffe9c0'], ['MOON OVER BAY', '月光劇場', '#16264a', '#f6e27a'], ['新鮮牛乳', 'FRESH MILK', '#4aa8e0', '#ffffff'], ['港口夜市', 'NIGHT MARKET', '#5a1d6e', '#ffb347'], ['FUTURE EXPO', '未来博', '#0b7a75', '#e8fff6'], ['温泉特急', 'HOT SPRING LINE', '#e2703a', '#fff4dc'], ['猫の休日', 'A CAT ON HOLIDAY', '#f2c14e', '#3d2645'], ['静かな部屋', 'ROOMS TO LET', '#ece7da', '#2d3142']];
export const TICKERS = ['都市新聞 櫻花季開始 運河滿開 ★ ', 'ゲーム天橋 全館大特価 ★ SALE ★ ', 'KUMO +1.8  MIRAI +0.6  ASTRAL +2.4  ', '電車が参ります NEXT TRAIN 2 ', '歡迎光臨 いらっしゃいませ WELCOME ', '晴れ 21°/12°  WIND 2 M/S  ', '夜市 每晚開放 観覧車 23時まで ', '龍灯らーめん 替え玉無料 本日營業中 '];
// Sheets in the sign texture (512 px a layer).
export const SHEET = { WIDE: 0, TALL: 3, LAND: 6, PORT: 8, POSTER: 10, TICKER: 11 }, SHEETS = 12;
const box = (u0, u1, r0, r1, e = 0.0015) => [[u0 + e, r1 - e], [u1 - e, r1 - e], [u1 - e, r0 + e], [u0 + e, r0 + e]];      // rows from the top of the picture
export const wideUv = i => [SHEET.WIDE + (i >> 4), box((i & 1) / 2, (i & 1) / 2 + 0.5, ((i & 15) >> 1) / 8, ((i & 15) >> 1) / 8 + 0.125)];
export const tallUv = i => [SHEET.TALL + (i >> 4), box((i & 7) / 8, (i & 7) / 8 + 0.125, ((i & 15) >> 3) / 2, ((i & 15) >> 3) / 2 + 0.5)];
export const landUv = i => [SHEET.LAND + (i >> 1 & 1), box((i & 1) / 2, (i & 1) / 2 + 0.5, 0, 0.25)];            // the other frames lie below
export const portUv = i => [SHEET.PORT + (i >> 1 & 1), box(0, 0.25, (i & 1) / 2, (i & 1) / 2 + 0.5)];            // the other frames lie to the right
export const posterUv = i => [SHEET.POSTER, box((i & 1) / 2, (i & 1) / 2 + 0.5, (i >> 1) / 4, (i >> 1) / 4 + 0.25)];
export const tickerUv = (i, w, h) => [SHEET.TICKER, [[0, (i + 1) / 8 - 0.004], [w / h / 8, (i + 1) / 8 - 0.004], [w / h / 8, i / 8 + 0.004], [0, i / 8 + 0.004]]];
