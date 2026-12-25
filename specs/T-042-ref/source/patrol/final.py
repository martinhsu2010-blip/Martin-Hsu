import pickle, view as V
from car import *
b, W = pickle.load(open('car.pkl', 'rb')); V.reset(); V.add(b, 'body', PAL); [V.add_decal(q, 'atlas.png') for q in b.decals]
for s, n in ((1, 'f'), (-1, 'r')):
    for sy in (1, -1): m = join(W[n]).copy(); m = m if sy > 0 else mirror(m); move(m, (s*AX, WY[s]*sy, RW)); V.add(m, 'w', PAL)
V.studio(); V.views('F', ['q', 'rq', 'side', 'front'], spp=14, res=(1300, 650)); V.sheet('警車樣品_棚拍.jpg', [f'F_{n}.png' for n in ['q', 'rq', 'side', 'front']], 2, 1300)
