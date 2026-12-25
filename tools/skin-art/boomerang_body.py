"""Bodies without the gun arm, so the boomerang arm can be animated live on top."""
from geo import *
BODIES=[f'CHR_RunNGun_{i:02d}' for i in range(1,18)]+['CHR_JumpNGun_01']
# gun arm centre line relative to the head centre, in sprite pixels
ARM=[(1,16.5),(5,17.5),(9,19.5),(16,20.5),(23,19.5),(30,17)]
SHOULDER=(-3.5,17.2)
LIFT={'CHR_RunNGun_10':-2.5}  # this frame holds the arm higher
def zones(f):
    """arm+gun (True = remove) for the figure and the wider zone its border/shadow covers"""
    H,W=f['A'].shape;hx,hy=f['hc'][0],f['hc'][1]+LIFT.get(f['name'],0)*Z;m=np.zeros((H,W),np.uint8)
    p=[(int(hx+x*Z),int(hy+y*Z)) for x,y in ARM]
    for a,b in zip(p,p[1:]):cv2.line(m,a,b,1,int((8.4 if f['name'] not in LIFT else 9.6)*Z))
    cv2.rectangle(m,(int(hx+24*Z),int(hy+3*Z)),(W,int(hy+26*Z)),1,-1)
    xx=np.mgrid[0:H,0:W][1];m[xx<hx-.5*Z]=0
    m[f['hd']<f['hc'][2]+.3*Z]=0
    return m>0
def armless(n):
    f=figure(n);z=zones(f);b=f['body']&~z
    k,lab,st,_=cv2.connectedComponentsWithStats(b.astype(np.uint8))
    big=1+int(np.argmax(st[1:,4]))
    for i in range(1,k):
        if i!=big and st[i,4]<60*Z*Z:b[lab==i]=False
    q=cv2.GaussianBlur(b.astype(np.float32),(0,0),.7*Z)>.5
    o=cv2.morphologyEx(q.astype(np.uint8),cv2.MORPH_OPEN,disk(2.0*Z))>0  # no stub left at the shoulder
    near=cv2.dilate(z.astype(np.uint8),disk(3.5*Z))>0;q=np.where(near,o,q)
    q|=f['hd']<f['hc'][2]-.2*Z
    g=dict(f);g['removed']=f['body']&~q&near;g['body']=q;g['ink']=f['ink']&~z;return g
if __name__=='__main__':
    T=[]
    for n in BODIES:
        g=armless(n);im=g['rgb'].astype(np.uint8).copy();im[g['A']<100]=230;im[g['body']]=im[g['body']]//2+[60,0,0];im[g['removed']]=[0,220,0]
        c=(int(g['hc'][0]+SHOULDER[0]*Z),int(g['hc'][1]+SHOULDER[1]*Z));cv2.circle(im,c,6,(255,0,0),-1)
        o=np.full((143*Z,132*Z,3),230,np.uint8);v=S[n]['v'];h,w=im.shape[:2];h=min(h,o.shape[0]-v[12]*Z);w=min(w,o.shape[1]-v[11]*Z);o[v[12]*Z:v[12]*Z+h,v[11]*Z:v[11]*Z+w]=im[:h,:w];T.append(cv2.resize(o,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA));print(n,[round(t/Z+q,1) for t,q in zip(g['hc'][:2],(v[11],v[12]))])
    Image.fromarray(np.vstack([np.hstack(T[i:i+6]) for i in(0,6,12)])).save('/tmp/work/body.png')
