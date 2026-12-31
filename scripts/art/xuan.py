# 無縫宣紙紋理：雲狀紙漿、長短纖維、細簾紋
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFilter
N=900; S=2; rng=np.random.default_rng(7)
def cloud(beta,lo=0,hi=1e9,ax=1,ay=1):
    f=np.fft.fftfreq(N)*N; r=np.hypot(f[:,None]*ay,f[None]*ax); r[0,0]=1
    a=np.where((r>=lo)&(r<=hi),r**-beta,0); a[0,0]=0
    z=np.fft.ifft2(np.fft.fft2(rng.standard_normal((N,N)))*a).real
    return z/z.std()
def fibres(n,L,w,op):
    im=Image.new('L',(N*S,N*S),0)
    for _ in range(n):
        x,y=rng.uniform(0,N,2); t=rng.uniform(0,2*np.pi); k=rng.normal(0,.012); l=rng.uniform(*L); pts=[]
        for _ in range(int(l/3)):
            pts.append((x,y)); t+=k; k+=rng.normal(0,.006); x+=3*np.cos(t); y+=3*np.sin(t)
        o=int(rng.uniform(*op)); xs=[p[0] for p in pts]; ys=[p[1] for p in pts]
        lay=Image.new('L',(N*S,N*S),0) if False else im
        for dx in (-N,0,N):
            for dy in (-N,0,N):
                if max(xs)+dx<0 or min(xs)+dx>N or max(ys)+dy<0 or min(ys)+dy>N: continue
                ImageDraw.Draw(lay).line([((a+dx)*S,(b+dy)*S) for a,b in pts],fill=o,width=w)
    a=np.asarray(im.resize((N,N),Image.LANCZOS),float)/255
    return a
base=np.array([245,238.5,228.])
d=1.5*cloud(1.3,2,40)+1.1*cloud(.5,40,300)+.9*cloud(0,200)
dark=fibres(420,(25,150),2,(60,190)); light=fibres(620,(40,220),3,(60,200)); speck=fibres(110,(5,14),4,(90,220))
out=base+d[...,None]*np.array([1,1.02,1.12])
out+=light[...,None]*np.array([11,13,17]); out-=dark[...,None]*np.array([20,28,40]); out-=speck[...,None]*np.array([30,40,56])
out=base+(out-base)*.8  # 紋理收淡，免礙閱讀
Image.fromarray(np.clip(out,0,255).astype('uint8')).save(sys.argv[1],quality=86,method=6)
