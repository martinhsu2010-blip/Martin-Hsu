const sv=d=>`<svg viewBox="0 0 24 24">${d}</svg>`;
export const icons={dust:sv('<path d="M10 21V6a2 2 0 014 0v15M10 15H7a2 2 0 01-2-2v-3M14 12h3a2 2 0 002-2V7M4 21h16"/>'),castle:sv('<path d="M3 21V9l3-4 3 4v3h6V9l3-4 3 4v12zM10 21v-5a2 2 0 014 0v5M12 12V4l3 1.500-3 1.500"/>'),cable:sv('<path d="M3 7l18-4M12 5v5M6 10h12v9a2 2 0 01-2 2H8a2 2 0 01-2-2zM6 15h12M12 10v5"/>'),summit:sv('<path d="M3 7l18-4M12 5v5M6 10h12v9a2 2 0 01-2 2H8a2 2 0 01-2-2zM6 15h12M12 10v5"/>'),tower:sv('<path d="M12 2v4M9.5 21L12 6l2.5 15M10.3 14h3.4M9.9 18h4.2M7 21l3-8M17 21l-3-8"/>'),wheel:sv('<circle cx="12" cy="10" r="7.5"/><path d="M12 2.500v15M4.500 10h15M6.700 4.700l10.600 10.600M17.300 4.700L6.700 15.300M12 10l-4 11M12 10l4 11"/>'),wine:sv('<path d="M7 3h10c0 6-2 9-5 9S7 9 7 3zM12 12v8M8 21h8M7.300 7h9.400"/>'),dome:sv('<path d="M5 20v-7h14v7M3 20h18M6 13c0-8 12-8 12 0M12 7V3M14 9l4-4"/>'),stadium:sv('<ellipse cx="12" cy="9" rx="9" ry="4"/><path d="M3 9v6c0 2 4 4 9 4s9-2 9-4V9"/>'),city:sv('<path d="M3 21V10h5v11M8 21V4h7v17M15 21v-9h6v9M2 21h20M11 8h1M11 12h1M11 16h1"/>'),anchor:sv('<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 11h8M4 14c0 9 16 9 16 0"/>'),church:sv('<path d="M12 2v5M10 4h4M6 21V12l6-5 6 5v9M3 21h18M10 21v-4a2 2 0 014 0v4"/>'),minster:sv('<path d="M12 3v3M6 13c0-9 12-9 12 0M5 13h14M7 13v8M17 13v8M12 13v8M3 21h18"/>'),fountain:sv('<path d="M3 17h18l-2 4H5zM12 17V9M8 9h8M12 9c0-6-6-6-6-1M12 9c0-6 6-6 6-1"/>'),opera:sv('<path d="M3 19h18M4 19c0-7 3-11 7-13-1 5 0 9 1 13M11 19c1-8 5-12 9-13-3 4-3 9-2 13"/>'),boat:sv('<path d="M12 3v11M12 4l7 10h-7M10 7l-5 7h5M3 17h18l-3 4H6z"/>'),tree:sv('<path d="M12 2l6 8h-3l5 7H4l5-7H6zM12 17v5"/>')};
export const tabs={map:sv('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>'),car:sv('<path d="M3 17v-4l2-5a2 2 0 012-1h10a2 2 0 012 1l2 5v4M3 13h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>'),world:sv('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),set:sv('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>')};

// Name, district, feature centre and a separate, unobstructed arrival facing it.
// Palm Harbour stage 1 has Marina View Street but no marina yet.
export const districts = [
    ['東京城','Tokyo',1100,-1150], ['市中心','Downtown',-330,-420],
    ['金岸城','Golden Shore',1450,800], ['海灣城','Bay City',200,2150],
    ['上城區','Uptown',-760,1310], ['河岸舊城','Riverside Old Town',-100,1100],
    ['峭壁港','Cliff Harbour',-1850,700], ['棕櫚港','Palm Harbour',2050,2200],
    ['北岸','North Shore',-550,-2100], ['森林公園','Forest Park'],
    ['南岸','South Shore'],
    ['西北沙漠','Northwest Desert']      // T-059, for the names of its places
];

export function landmarks({world, language}) {
    const rows = [
        ['tokyo','tower','東京鐵塔','Tokyo Tower',0,1570,-1680,1605,-1671],
        ['west','wheel','海邊遊樂場','Seaside Pier',2,2125,1152,2080,1160],
        ['uptown','wine','蒙克萊酒莊','Domaine Montclair',4,-860,1090,-884,1080],
        ['west','dome','天文台','Observatory',2,720,520,708,529],
        ['cbd','stadium','體育場','Stadium',1,-960,-280,-864,-280],
        ['cbd','city','市中心','Downtown',1,-60,-40,-84,-40],
        ['north','anchor','北岸貨港','North Port',8,256,-2104,256,-2058],
        ['resort','church','峭壁港大教堂','Cliff Cathedral',6,-1379,285,-1410,285],
        ['uptown','minster','大教堂廣場','Minster Square',4,-606,853,-594,867],
        ['old','fountain','河岸廣場','River Square',5,-92,642,-75,625],
        ['bay','opera','海灣城歌劇院','Bay Opera House',3,757,2050,710,2062],
        ['forest','tree','森林公園','Forest Park',9,1210,40,1215,11],
        // T-057: one arrives in the court behind the gatehouse, before the great stair; at the cable car before the open side.
        ['hill','castle','秋嶺城堡','Autumn Crest Castle',6,-1390,1072,-1386,1018],
        ['hill','cable','纜車海港站','Cable Car, Harbour Station',6,-1328,425,-1311,427],
        ['hill','summit','纜車山頂站','Cable Car, Summit Station',6,-1401,925,-1416,934],
        // T-059 stage B (?places=1): one arrives on the pavement across from the saloon, facing it.
        ['desertPlaces','dust','塵溪鎮主街','Dust Creek Main Street',11,-477,-1531,-469.5,-1501.5],
        // T-060: one arrives on the forecourt before the gate.
        ['park','wheel','星光樂園','Starlight Park',10,-100,1424,-100,1392],
        ['park','castle','星光城堡','Starlight Castle',10,-111,1628,-106,1572]
    ];
    return rows.filter(([area,key]) => world[area] && (key !== 'stadium' ||
        world.PLACES.teleports.some(t => t.id === 'STADIUM'))).map(([,key,zh,en,d,x,z,ax,az]) => ({
        key,x,z,d, get name() { return language() === 'en' ? en : zh; },
        arrival: { id:key, x:ax, z:az, h:Math.atan2(x-ax,z-az),
            get name() { return language() === 'en' ? en : zh; },
            y: () => (world.deckHeightAt(ax,az,Infinity) ?? world.heightAt(ax,az)) + 1.8 }
    }));
}
