"""The giant eraser and the ragged edge it leaves on the page. Writes dist/eraser/."""
import cairocffi as cairo,os
from boomerang_items import *
OUTE=D+'eraser/';W,H=130,220;q=6
def path(c,pts,r=0):
    c.new_path();n=len(pts)
    for i in range(n):
        p0,p1,p2=pts[i-1],pts[i],pts[(i+1)%n];rr=p1[2] if len(p1)>2 else r
        def tow(a,b,d):
            l=math.hypot(b[0]-a[0],b[1]-a[1]);return a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l
        a=tow(p1,p0,rr);b=tow(p1,p2,rr)
        c.line_to(*a) if i else c.move_to(*a);c.curve_to(*tow(p1,p0,rr*.45),*tow(p1,p2,rr*.45),*b)
    c.close_path()
BODY=[(15,12,9),(107,12,9),(110,176,30),(84,200,16),(22,196,20),(13,170,14)]
SLEEVE=[(15,12,9),(107,12,9),(109,118,3),(13,122,3)]
def hatch(c,col,rng,x0,x1,y0,y1,step,w,a,slope=.55):
    for y in np.arange(y0,y1+(x1-x0)*slope,step):
        j=rng.uniform(-2,2,4);c.move_to(x0-4,y+j[0]);c.curve_to(x0+(x1-x0)*.3,y-(x1-x0)*.3*slope+j[1],x0+(x1-x0)*.7,y-(x1-x0)*.7*slope+j[2],x1+4,y-(x1-x0)*slope+j[3])
        c.set_source_rgba(*rgb(col),a*rng.uniform(.4,1));c.set_line_width(w*rng.uniform(.4,1.2));c.stroke()
def eraser():
    sf,c=canvas(W,H,q);rng=np.random.default_rng(12);ink=rgb('#10205f')
    c.save();c.translate(5,7);path(c,BODY);c.set_source_rgba(*rgb('#6f8797'),.7);c.set_line_width(9);c.stroke_preserve();c.fill();c.restore()
    path(c,BODY);c.set_source_rgb(*rgb('#fdfff8'));c.set_line_width(13);c.stroke_preserve();c.fill()
    path(c,BODY);c.set_source_rgb(*rgb('#f58a9c'));c.fill_preserve();c.save();c.clip()
    hatch(c,'#ffc3cb',rng,10,112,120,205,7,4.2,.75);hatch(c,'#d9576f',rng,60,114,128,214,9,3,.55)
    # worn, graphite-stained rubbing end
    for _ in range(26):
        x=rng.uniform(18,92);y=rng.uniform(184,200);c.move_to(x,y);c.line_to(x+rng.uniform(8,22),y-rng.uniform(2,7));c.set_source_rgba(*rgb('#5a4a63'),rng.uniform(.12,.4));c.set_line_width(rng.uniform(1,3));c.stroke()
    c.restore()
    path(c,SLEEVE);c.set_source_rgb(*rgb('#1c86e0'));c.fill_preserve();c.save();c.clip()
    hatch(c,'#63c6f8',rng,10,112,10,130,8,4.6,.7);hatch(c,'#0a4fa6',rng,74,114,20,140,9,3.4,.5)
    for y0,h,col in((86,13,'#fdfff8'),(103,5,'#fdfff8')):
        c.move_to(8,y0+2);c.line_to(114,y0);c.line_to(114,y0+h);c.line_to(8,y0+h+2);c.close_path();c.set_source_rgb(*rgb(col));c.fill()
    c.restore()
    for pts in(BODY,SLEEVE):
        for k,(w,a) in enumerate(((4.2,1),(1.3,.6))):
            c.save();c.translate(*(rng.uniform(-1.3,1.3,2)*k));path(c,pts);c.set_source_rgba(*ink,a);c.set_line_width(w);c.stroke();c.restore()
    r,a=arr(sf)
    # OOPS lettering in the game's own hand, running up the sleeve
    t=title('OOPS').rotate(-3,Image.BICUBIC,expand=True);t=t.resize((int(84*q),int(84*q*t.height/t.width)),Image.LANCZOS);ta=np.array(t).astype(np.float32)/255
    X,Y=int(18*q),int(28*q);hh,ww=ta.shape[:2];rr,aa=over(r[Y:Y+hh,X:X+ww],a[Y:Y+hh,X:X+ww],ta[...,:3],ta[...,3]);r[Y:Y+hh,X:X+ww]=rr;a[Y:Y+hh,X:X+ww]=aa
    yy,xx=np.mgrid[0:H*q,0:W*q].astype(np.float32);ux,uy=xx/q,yy/q
    pm=cv2.remap(np.dstack([r*a[...,None],a]).astype(np.float32),(xx+(noise(ux,uy,5,3)-.5)*1.6*q).astype(np.float32),(yy+(noise(ux,uy,5,5)-.5)*1.6*q).astype(np.float32),cv2.INTER_LINEAR)
    pm=cv2.resize(pm,(W*2,H*2),interpolation=cv2.INTER_AREA);A=pm[...,3];return Image.fromarray((np.clip(np.dstack([pm[...,:3]/np.maximum(A,1e-3)[...,None],A]),0,1)*255+.5).astype(np.uint8))
if __name__=='__main__':
    os.makedirs(OUTE,exist_ok=True);eraser().save(OUTE+'eraser.webp',quality=92,alpha_quality=100,method=6)
    title('THE ERASER').save(D+'mode-art/title-eraser.png')
