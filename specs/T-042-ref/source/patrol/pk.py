import pickle, decals; from car import car
decals.atlas('atlas.png'); b, W = car(); pickle.dump((b, W), open('car.pkl', 'wb'))
