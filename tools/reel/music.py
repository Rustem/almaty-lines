# original score: plucked two-string lute feel over a light beat, 100 bpm, 11 bars
import numpy as np
from scipy.signal import lfilter,butter,sosfilt
from scipy.io import wavfile
sr=48000; B=.6; L=int(26.4*sr); rng=np.random.default_rng(4); out=np.zeros((L+sr*3,2))
f=lambda m:440*2**((m-69)/12)
def add(x,t,g,pan=0):
    i=int(t*sr); n=min(len(x),len(out)-i); out[i:i+n,0]+=x[:n]*g*np.sqrt((1-pan)/2)*1.4; out[i:i+n,1]+=x[:n]*g*np.sqrt((1+pan)/2)*1.4
def pluck(m,d=.9,br=.5):
    N=int(sr/f(m)); n=int(d*sr); e=np.zeros(n); b=rng.uniform(-1,1,N); b=lfilter([br,1-br],[1],b); e[:N]=b-b.mean()
    a=np.zeros(N+2); a[0]=1; a[N]=-.498; a[N+1]=-.498; x=lfilter([1],a,e); return x*np.minimum(1,np.linspace(1,0,n)*6)
def env(n,a,r): t=np.arange(n)/sr; return np.minimum(1,t/a)*np.exp(-t/r)
def kick(): n=int(.35*sr); t=np.arange(n)/sr; return np.sin(2*np.pi*(48*t+ -110*.035*np.exp(-t/.035)))*np.exp(-t/.13)
def noise(d,lo,hi,r): n=int(d*sr); return sosfilt(butter(2,[lo,hi],'band',fs=sr,output='sos'),rng.normal(size=n))*np.exp(-np.arange(n)/sr/r)
def pad(ms,d): n=int(d*sr); t=np.arange(n)/sr; x=sum(np.sin(2*np.pi*f(m)*t*(1+k*.0016))+.35*np.sin(4*np.pi*f(m)*t) for m in ms for k in(-1,1)); return x*np.minimum(1,t/.25)*np.minimum(1,(d-t)/.3)/len(ms)
def bell(m): n=int(1.6*sr); t=np.arange(n)/sr; return sum(a*np.sin(2*np.pi*f(m)*r*t)*np.exp(-t/q) for r,a,q in((1,1,.5),(2.01,.5,.3),(2.9,.35,.2),(4.2,.2,.12)))
K,H,C=kick(),noise(.06,7000,14000,.018),noise(.25,1000,4500,.07)
ch=[(38,[62,65,69]),(36,[60,64,67]),(34,[58,62,65]),(36,[60,64,67])]           # Dm C Bb C
riff=[[74,69,69,72,74,69,77,74],[72,67,67,69,72,76,74,72],[70,65,65,69,70,74,72,69],[72,67,67,72,74,76,72,67]]
high=[[81,79,77,74,77,79,81,77],[79,76,72,74,76,79,76,72],[77,74,70,72,74,77,74,70],[79,76,72,76,79,81,79,76]]
for bar in range(11):
    t0=bar*4*B; root,tri=ch[bar%4]; last=bar==10; lift=bar in(6,7) or bar==9
    if last: add(pad([62,65,69,74],2.4),t0,.1); add(pluck(38,2.2),t0,.55); [add(pluck(m,2.2),t0+i*.05,.5,(i-1)*.3) for i,m in enumerate((62,69,74,77))]; add(K,t0,.8); add(bell(86),t0+.05,.12,.3); continue
    add(pad(tri,4*B),t0,.055+.03*lift)
    for i,m in enumerate((high if lift else riff)[bar%4]):
        t=t0+i*B/2; add(pluck(m,.8),t,.42 if i%2==0 else .33,.15); add(pluck(m-12 if i%2 else root+24,.5,.6),t+.012,.18,-.2)
        if i%2 and bar>1: add(pluck(m,.3),t+B/4,.2,.35)
    if bar>0:
        for b in range(4): add(K,t0+b*B,.75); add(H,t0+b*B+B/2,.22,.3); add(H,t0+b*B+B/4,.09,-.3)
        for b in(1,3): add(C,t0+b*B,.3)
        for i in(0,3,4,7): n=int(.32*sr); t=np.arange(n)/sr; add(np.tanh(1.8*np.sin(2*np.pi*f(root)*t))*env(n,.005,.2),t0+i*B/2,.34)
    else: add(K,t0,.6); add(bell(88),t0+1.2,.12,-.4); add(bell(88),t0+1.38,.1,-.4)
for t in(2.4,): add(bell(90),t+.1,.1,.4); add(bell(90),t+.26,.08,.4)          # tram bell at the doors
for t in(14.4,21.6): n=int(1.2*sr); x=sosfilt(butter(2,[500,6000],'band',fs=sr,output='sos'),rng.normal(size=n))*np.linspace(0,1,n)**2.5; add(x,t-1.2,.16)
w=noise(3.2,200,1400,9); add(w*np.minimum(1,np.arange(len(w))/sr/.5)*np.minimum(1,(3.2-np.arange(len(w))/sr)/.6),15.6,.1)
d=int(.31*sr); wet=np.zeros_like(out)
for k,g in((1,.2),(2,.09)): wet[d*k:]+=out[:-d*k][:,::-1]*g
x=np.tanh((out+wet)[:L]*.9); x*=np.minimum(1,(L-np.arange(L))/sr/.5)[:,None]; x*=.84/np.abs(x).max(); wavfile.write(__import__('pathlib').Path(__file__).with_name('music.wav'),sr,(x*32767).astype(np.int16)); print('rms',20*np.log10(np.sqrt((x**2).mean())))
