"""Where shelters and stop signs may stand: off the asphalt, the aryks and the walls. Called by net.py, which writes the result
into net.json as `stand`; src/transport.js reads it there. Moves are estimated: the nearest free place along the street.

    x,z of the stop: [metres to move it along the line, metres further from the kerb, places for the sign along the line]
"""
import json
import numpy as np
from shapely import STRtree, points, polygons
from shapely.geometry import Polygon
from clear import footprints, resample
from geo import ROOT


def place(net):
    city=json.loads((ROOT/'public/data/city.json').read_text()); size=city['chunk']
    A,E_,W=[],[],[]
    for r in city['roads']:
        if r['k']=='pedestrian': continue
        p=np.array(r['p']).reshape(-1,2)/10; A.append(p[:-1]); E_.append(p[1:]-p[:-1]); W+=[r['w']]*(len(p)-1)
    A,E_,W=np.concatenate(A),np.concatenate(E_),np.array(W); LL=(E_**2).sum(1); LL[LL==0]=1
    def kerb(q,t):      # Path.kerb() of src/transport.js; t: unit vector along the line
        u=np.clip(((q-A)*E_).sum(1)/LL,0,1); c=A+E_*u[:,None]; d=np.hypot(*(q-c).T); i=int(d.argmin())
        if d[i]>=16: return 2
        return float(np.clip(W[i]/2-((c[i,0]-q[0])*t[1]-(c[i,1]-q[1])*t[0]),1.6,14))
    tri={n:[] for n in ('road','service','water','aryk','river')}; trees=[]
    for f in sorted((ROOT/'public/data/c').glob('*.json')):
        o=np.array(f.stem.split('_'),int)*size; d=json.loads(f.read_text())
        for n in tri: tri[n].append(np.array(d['ground'].get(n,[])).reshape(-1,3,2)/10+o)
        trees+=[(t[0]/10+o[0],t[1]/10+o[1]) for t in d['trees']]
    tree=lambda *n: STRtree(polygons(np.concatenate([q for k in n for q in tri[k]])))
    hard=tree('road','service','water','river'); aryk=tree('aryk'); trunk=STRtree(points(trees)); wall=STRtree([g for _,g in footprints()])
    far=lambda t,g,d: len(t.query(g,predicate='dwithin',distance=d))==0
    POLE=[4+1.4*k for k in range(6)]+[-4-1.4*k for k in range(6)]
    table={}
    for l in net['lines']:
        Q=resample(l['p']); N=len(Q); k=N/l['len']; gates=[round(g[0]*k)%N for g in l['gates']]
        for n,s0 in l['stops']:
            s0=int(s0*k+.5)%N; s=dict(s=s0,l=l['mode']+l['no'],n=n[2] or n[1]); key=','.join(str(int(np.floor(v+.5))) for v in Q[s0])
            if key in table: continue
            def frame(ds,out):
                i=(s['s']+ds)%N; t=Q[(i+1)%N]-Q[i]; t/=np.linalg.norm(t); r=np.array([-t[1],t[0]]); hw=kerb(Q[i],t)+out
                return lambda u,v: Q[i]+r*(hw+u)+t*v
            def box(at,a,b,l): return Polygon([at(a,-l),at(a,l),at(b,l),at(b,-l)])
            def signs(at,new): return [round(f,1) for f in POLE if far(hard,points(at(.6,f)),.2) and far(aryk,points(at(.6,f)),.1) and (not new or far(trunk,points(at(.6,f)),.4))]
            def shelter(at,new):
                legs=box(at,1.9,3.6,2.5); wait=box(at,1.2,3.6,3.7)
                return far(hard,legs,.1) and far(aryk,legs,.02) and far(wall,legs,.05) and (not new or (far(hard,wait,.05) and far(trunk,legs,.3) and far(wall,legs,.3)))
            at=frame(0,0); ok=shelter(at,False); g=signs(at,False)
            if ok and g[:4]==POLE[:4]: continue
            if ok and len(g)>=3: table[key]=(0,0,g[:4],s['l']+' '+s['n']); continue
            gate=[((q-s['s']+N//2)%N)-N//2 for q in gates]; before=[q for q in gate if q<0]; after=[q for q in gate if q>=0]
            lo=max(before,default=-99)+16; hi=min(after,default=99)-13
            best=None
            for ds in range(-48,49):
                if ds and not (lo<=ds<=hi): continue
                i=s['s']+ds; h=[np.arctan2(*(Q[(i+k+1)%N]-Q[(i+k)%N])) for k in (-9,9)]
                if ds and abs(np.sin(h[1]-h[0]))>.08: continue
                for out in np.arange(0,7,.3):
                    c=abs(ds)+4*out
                    if best and c>=best[0]: break
                    at=frame(ds,out)
                    if shelter(at,True) and len(g:=signs(at,True))>=3: best=(c,ds,round(float(out),1),g[:4]); break
            if best: table[key]=(*best[1:],s['l']+' '+s['n'])
    net['stand'] = {k: [ds, out, [round(float(v), 1) for v in g]] for k, (ds, out, g, n) in table.items()}
    print(len(table), 'stops moved to where they may stand')
