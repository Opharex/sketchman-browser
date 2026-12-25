from sprites import *
from multiprocessing import Pool
KS=['frost_runner','toxic_lime','royal_gold','neon_synthwave','obsidian_ember','deep_ocean','sunset_blaze','cosmic_drifter','shadow']
def one(n):
    f=figure(n);return n,{k:down(*paint_sprite(k,f,n)) for k in KS}
if __name__=='__main__':
    import pickle
    with Pool(2) as p:R=dict(p.imap(one,NAMES,8))
    pickle.dump(R,open('skin-frames.pkl','wb'))
