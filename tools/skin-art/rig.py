"""Attaches skin patterns to the body. Every figure pixel gets texture coordinates measured along
and across the bone it belongs to, so a crack or facet travels with its limb instead of sliding."""
import math
import numpy as np
from geo import *
import geo
from joints import J
# name: (canonical bone lengths, texture-space origin). Canonical lengths keep patterns from stretching.
CHAINS={'torso':((30,),(11,7)),'armA':((17,16),(83,19)),'armB':((17,16),(19,71)),
        'legA':((27,27,15),(97,103)),'legB':((27,27,15),(151,37))}
_hc={}
def head_centre(n):
    if n not in _hc:
        h=geo.head(geo.orig(n));v=S[n]['v'];_hc[n]=(h[1]+v[11],h[2]+v[12])
    return _hc[n]
def joints(n):
    k=n[4:]
    if k.startswith('RunN'):
        w,i=k[4:].rsplit('_',1);base=J['CHR_Run_'+i];ref='CHR_RunN%s_01'%w;gun=J[ref]
        dx,dy=np.subtract(head_centre(n),head_centre(ref));mv=lambda p:(p[0]+dx,p[1]+dy)
        arms=[mv(p) for p in gun[2:6]]
        if w=='Gun':arms[0:2]=base[2:4]          # the free arm still swings
        return [mv(gun[0]),base[1]]+arms+base[6:]
    if k.startswith('JumpN'):return J[n]
    return J[n]
def chains(n):
    """chain name -> points in the trimmed sprite (sprite pixels)"""
    v=S[n]['v'];p=[(x-v[11],y-v[12]) for x,y in joints(n)];neck,hip=p[0],p[1]
    sh=(neck[0]+(hip[0]-neck[0])*.2,neck[1]+(hip[1]-neck[1])*.2)
    return {'torso':[neck,hip],'armA':[sh,p[2],p[3]],'armB':[sh,p[4],p[5]],'legA':[hip]+p[6:9],'legB':[hip]+p[9:12]}
def project(px,py,pts,lengths):
    """distance to the chain, and coordinates along/across it (blended across joints)"""
    n=len(lengths);best=np.full(px.shape,1e9,np.float32);U=np.zeros_like(best);V=np.zeros_like(best);W=np.zeros_like(best);start=0.
    for i,(a,b,L) in enumerate(zip(pts,pts[1:],lengths)):
        dx,dy=b[0]-a[0],b[1]-a[1];l=max(math.hypot(dx,dy),1e-3);dx/=l;dy/=l
        rx,ry=px-a[0],py-a[1];t=(rx*dx+ry*dy)/l;across=ry*dx-rx*dy
        tc=np.clip(t,0,1);d=np.hypot(rx-tc*dx*l,ry-tc*dy*l).astype(np.float32)
        # the two ends of a chain run on past the joint, so hands and feet keep texture
        te=np.clip(t,-.6 if i==0 else 0,1.6 if i==n-1 else 1)
        w=(1/(d+.6)**6).astype(np.float32);U+=w*(start+te*L);V+=w*across;W+=w;best=np.minimum(best,d);start+=L
    return best,U/W,V/W
def coords(n,xx,yy):
    """[(weight, u, v)] for pixel centres xx,yy (1-D, sprite pixels in the trimmed frame)"""
    if n.startswith('CHR_Roll'):
        # a tumbling ball: the texture turns with the head
        v=S[n]['v'];hx,hy=np.subtract(head_centre(n),(v[11],v[12]));cx,cy=66-v[11],76-v[12]
        a=math.atan2(hy-cy,hx-cx);c,s=math.cos(a),math.sin(a);rx,ry=xx-cx,yy-cy
        return [(np.ones_like(xx),rx*c+ry*s+40,-rx*s+ry*c+50)]
    out=[]
    for name,pts in chains(n).items():
        lengths,(ou,ov)=CHAINS[name];d,u,v=project(xx,yy,pts,lengths);out.append((d,u+ou,v+ov))
    low=np.minimum.reduce([o[0] for o in out])
    w=[np.exp(-(o[0]-low)/.8) for o in out];total=sum(w)
    return [(wi/total,o[1],o[2]) for wi,o in zip(w,out)]
def head_angle(f,n):
    """how far the head has turned from its running attitude"""
    fx,fy=geo.forward(n,f);return math.atan2(fy,fx)-math.atan2(.06,1)
