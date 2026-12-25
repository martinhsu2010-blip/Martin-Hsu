"""Livery atlas: our own force, shield and lettering."""
from PIL import Image, ImageDraw, ImageFont
import math
X = '/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'; W, H = 2048, 1024
RECT = {'door': (0, 0, 1000, 620), 'police': (1010, 0, 2040, 250), 'num': (1010, 260, 1390, 560), 'unit': (1400, 260, 2040, 470), 'tail': (1010, 580, 2040, 760), 'plate': (0, 640, 620, 860), 'roof': (640, 640, 1000, 1000)}
def text(im, xy, t, size, col, anchor='mm', wide=1.0, stroke=0, sc=None):
    f = ImageFont.truetype(X, size); L = Image.new('RGBA', (int(f.getlength(t))+80, int(size*1.6)), (*col, 0)); ImageDraw.Draw(L).text((40, L.height/2), t, font=f, fill=(*col, 255), anchor='lm', stroke_width=stroke, stroke_fill=sc); L = L.resize((int(L.width*wide), L.height), Image.LANCZOS); im.alpha_composite(L, (int(xy[0]-L.width/2), int(xy[1]-L.height/2)))
def arc(im, c, r, t, size, col, a0, a1, edge):
    f = ImageFont.truetype(X, size); w = [f.getlength(q)+size*.10 for q in t]; tot = sum(w); s = 0
    for q, k in zip(t, w):
        a = a0+(a1-a0)*(s+k/2)/tot; s += k; G = Image.new('RGBA', (size*2, size*2), (*col, 0)); ImageDraw.Draw(G).text((size, size), q, font=f, fill=(*col, 255), anchor='mm', stroke_width=5, stroke_fill=edge); G = G.rotate(-a, Image.BICUBIC); x, y = c[0]+r*math.sin(math.radians(a)), c[1]-r*math.cos(math.radians(a)); im.alpha_composite(G, (int(x-size), int(y-size)))
def shield(im, cx, cy, s):
    L = Image.new('RGBA', (400, 440), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    def sh(k): 
        p = []; 
        for i in range(41): t = -1+i/20; p.append((200+t*170*k, 210-(170-26*math.cos(t*math.pi*2)*.6)*k))
        for i in range(41): t = 1-i/20; p.append((200+170*k*t, 210+(200*k)*math.sqrt(max(0, 1-abs(t)**2.2))-10*k))
        return p
    d.polygon(sh(1), fill=(20, 26, 40, 255)); d.polygon(sh(.95), fill=(214, 170, 78, 255)); d.polygon(sh(.85), fill=(18, 40, 78, 255))
    M = Image.new('L', L.size, 0); ImageDraw.Draw(M).polygon(sh(.62), fill=255); I = Image.new('RGBA', L.size); q = ImageDraw.Draw(I)
    for y in range(440): t = min(1, max(0, (y-100)/170)); q.line((0, y, 400, y), fill=(int(70+185*t), int(50+110*t), int(130-50*t), 255))
    q.ellipse((140, 165, 260, 285), fill=(255, 214, 120, 255)); q.rectangle((0, 236, 400, 440), fill=(24, 92, 128, 255))
    for k in range(4): q.line((60+k*14, 254+k*20, 340-k*14, 254+k*20), fill=(120, 190, 205, 255), width=5)
    q.line((158, 330, 170, 180), fill=(20, 26, 40, 255), width=9)
    for a in (-160, -125, -90, -50, -15, 20, 200): x, y = 170+52*math.cos(math.radians(a)), 180+40*math.sin(math.radians(a))+10; q.polygon([(166, 174), (174, 186), (x, y)], fill=(20, 26, 40, 255)); q.line((170, 180, x, y), fill=(20, 26, 40, 255), width=9)
    L.paste(I, (0, 0), M); L = L.resize((int(400*s), int(440*s)), Image.LANCZOS); im.alpha_composite(L, (int(cx-L.width/2), int(cy-L.height/2)))
def atlas(path):
    im = Image.new('RGBA', (W, H), (255, 255, 255, 0)); gold, ink, white = (196, 148, 56), (28, 30, 36, 255), (244, 246, 248)
    arc(im, (500, 640), 500, 'HORIZON PATROL', 112, gold, -50, 50, ink); shield(im, 500, 410, .92)
    text(im, (1525, 125), 'POLICE', 230, white, wide=1.18); text(im, (1200, 410), '27', 270, white); text(im, (1720, 320), 'VHPD', 110, white, wide=1.2); text(im, (1720, 425), 'UNIT 27', 78, white, wide=1.1)
    text(im, (1525, 670), 'HORIZON PATROL', 112, white, wide=1.05); d = ImageDraw.Draw(im); d.rounded_rectangle((4, 644, 616, 856), 22, fill=(236, 238, 240, 255), outline=(20, 34, 70, 255), width=8); text(im, (310, 762), 'VH 0027', 128, (20, 34, 70)); text(im, (310, 672), 'HORIZON BAY', 34, (20, 34, 70)); text(im, (820, 820), '27', 300, (24, 26, 30))
    im.save(path); return im
if __name__ == '__main__': atlas('atlas.png')
