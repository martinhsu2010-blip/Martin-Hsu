import pickle, view as V
from car import *
b, W = pickle.load(open('car.pkl', 'rb')); PAL['drl']['emit'] = 4; PAL['tail']['emit'] = 2; PAL['tail']['col'] = (1, .015, .008); V.reset(); V.add(b, 'body', PAL)
for s, n in ((1, 'f'), (-1, 'r')):
    for sy in (1, -1): m = join(W[n]).copy(); m = m if sy > 0 else mirror(m); move(m, (s*AX, WY[s]*sy, RW)); V.add(m, 'w', PAL)
V.studio(); V.views('F', ['q', 'rq', 'side', 'front'], spp=24, res=(1400, 700)); V.sheet('車樣品_棚拍.jpg', [f'F_{n}.png' for n in ['q', 'rq', 'side', 'front']], 2, 1300)
