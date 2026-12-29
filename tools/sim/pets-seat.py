# Δεύτερο βήμα του πίνακα SEAT (js/33a-gifts.js): διαλέγει τις θέσεις πάνω στις μετρήσεις του pets-seat.js και τις γράφει στον πίνακα.
#   python3 tools/sim/pets-seat.py όλες,οι,μορφές     (από τη ρίζα· θέλει numpy και scipy). Μετά: node tools/sim/pets.test.js
# Ο πίνακας γράφεται ολόκληρος, άρα δίνονται πάντα όλες οι μορφές.
import numpy as np,sys,json,glob,os
from scipy.ndimage import distance_transform_edt as edt
NX,NY,NZ,S=74,90,74,0.015; O=np.array([-0.4,-0.6,-0.6])
def grid(g,f,k):
    a=np.fromfile(f'/tmp/occ/{g}.{f}.{k}',np.uint8).reshape(NY,NZ,NX).transpose(2,0,1)
    return a
def dt(a): return edt(a==0)*S if a.any() else np.full(a.shape,9.)
def look(D,P):  # απόσταση σημείων
    I=np.round((P-O)/S-0.5).astype(int)
    out=np.any((I<0)|(I>=[NX,NY,NZ]),axis=1); I=np.clip(I,0,[NX-1,NY-1,NZ-1]); r=D[I[:,0],I[:,1],I[:,2]].copy(); r[out]=0.3
    return r
P={k:np.array(v) for k,v in json.load(open('/tmp/occ/pts.json')).items()}
JY=dict(s=1.43,c=.77,a=1.3,l=1.45,p=.5)
def cam(k):
    if k=='p': return np.array([-.18,0.5-.55,-2.6])
    return np.array([-.8-.18,2.8-(.5 if k=='c' else 0)-JY[k],-3.3])
def vis(A,pts,k,n=40):  # μέρος που φαίνεται από την κάμερα
    C=cam(k); Q=pts[::max(1,len(pts)//30)]; t=np.linspace(0,1,150)[1:-1]
    d=C-Q; d=d/np.linalg.norm(d,axis=1)[:,None]
    L=np.arange(.03,.9,.012)
    R=(Q[:,None,:]+d[:,None,:]*L[None,:,None]).reshape(-1,3)
    I=np.round((R-O)/S-.5).astype(int); ok=np.all((I>=0)&(I<[NX,NY,NZ]),axis=1); I=np.clip(I,0,[NX-1,NY-1,NZ-1])
    h=(A[I[:,0],I[:,1],I[:,2]]>0)&ok
    return 1-h.reshape(len(Q),-1).any(1).mean()
def best(A,D,pts,k,xs,ys,zs,home,need,feet=None,w=(1,1,1),run=None,tol=.034):
    out=[]
    for x in xs:
        for y in ys:
            for z in zs:
                o=np.array([x,y,z])
                if feet is not None:
                    f=look(feet,np.array([[.0,-.01,.02],[.03,-.01,.03],[-.03,-.01,.03]])+o).min()
                    if f>tol: continue
                c=np.sort(look(D,pts+o))[0]
                if c<need*.4: continue
                if run is not None:
                    c=min(c,look(run,pts+o+[.02,.05,0]).min()-.02) # τρέχοντας πατά πέντε εκατοστά πιο ψηλά
                    if c<need*.4: continue
                out.append((c,o))
    if not out: return None
    r=[]
    for c,o in out:
        sc=min(c,need)*60-np.linalg.norm((o-home)*np.array(w))*2.0
        r.append((sc,c,o))
    r.sort(key=lambda q:-q[0]); b=None
    for sc,c,o in r[:400:4]:
        v=vis(A,pts[pts[:,1]>.03]+o,k); q=sc+1.5*min(v,.8)
        if b is None or q>b[0]: b=(q,c,v,o)
    return b
R=np.arange
# όρθιος, σκυφτός, άλμα, σκάλα, σωλήνας: από πού ξεκινά η αναζήτηση για όποιον πετά
FLY=dict(raven=dict(s=[.31,.1,-.1],c=[.1,.2,-.15],a=[.3,.28,-.15],l=[.35,.24,-.27],p=[.05,.45,-.1]),
 skull=dict(s=[.36,.28,-.1],c=[.25,.35,-.1],a=[.38,.33,-.15],l=[.42,.3,-.25],p=[.05,.5,-.2]))
if __name__=='__main__':
    forms=sys.argv[1].split(','); out=[]
    for pid in ('raven','skull'):
        L=[]
        for f in forms:
            for g in 'ml':
                G={k:grid(g,f,k) for k in 'gahlpicr'}; G['s']=G['g']|G['i']|((G['h']|G['r']) if pid=='skull' else 0); run=dt(G['r']); G['s'],G['a']=G['s'],G['a']; C=[]; note=[]
                for k in 'scalp':
                    A=G[k]; D=dt(A); b=None
                    if pid=='raven' and k=='s':
                        b=best(A,D,P['raven0'],k,R(-.04,.34,.02),R(-.06,.44,.02),R(-.24,.16,.02),np.array([.06,.05,-.02]),.036 if f=='thermastis2' else .022,feet=dt(G['i']),w=(1,2.2,1),run=run,tol=.017) or None
                        if b is not None and b[3][1]>.25: b=None
                    if pid=='raven' and k=='c':
                        b=best(A,D,P['raven0'],k,R(-.35,.3,.025),R(-.06,.5,.02),R(-.4,.15,.03),np.array([-.02,.04,-.10]),.016,feet=dt(A),w=(1,.6,1),tol=.022)
                    if b is not None and (b[1]<((.03 if f=='thermastis2' else .0145) if k=='s' else .0145) or b[2]<.7): b=None
                    sit=b is not None
                    if b is None:
                        h=np.array(FLY[pid][k]); b=best(A,D,P[pid+'1'],k,h[0]+R(-.2,.36,.04),h[1]+R(-.16,.5,.04),h[2]+R(-.24,.25,.05),h,run=run if k=='s' and pid=='raven' else None,need=(.1 if pid=='raven' else .075) if pid=='skull' or k=='s' else .045)
                        if b is None: b=(0,0,0,h)
                    if pid=='raven' and k=='s' and f=='chasapis2': b[3][0]+=.06 # στις στροφές οι γάντζοι της πλάτης ανεμίζουν προς τα έξω
                    if k=='s': OO=np.round(b[3],2)
                    C.append(('' if sit or k in 'alp' or pid=='skull' else '~')+' '.join(str(int(round(100*x))) for x in b[3])); note.append(f'{b[1]*100:.0f}/{b[2]*100:.0f}')
                if pid=='raven': PP=P['raven1' if C[0][0]=='~' else 'raven0']; n=next((n for n in range(9) if look(run,PP+OO+np.array([.004,.01,0])*n).min()>=.05),8); n+=2*(C[0][0]!='~' and f not in ('survivor','elf','reindeer','santa','shade'))+3*(f=='elf' and g=='l'); C.append(str(min(8,n)))
                else: C.append('0')
                L.append(f'{f}{"_f" if g=="l" else ""}: "{"|".join(C)}",'); print(pid,g,f,C,note,flush=True)
        out.append('    '+pid+': {\n      '+'\n      '.join(L)+'\n    },\n')
    L=[]
    for f in forms:
        for g in 'ml':
            H=np.fromfile(f'/tmp/occ/{g}.{f}.b',np.float32).reshape(44,40)  # y από 1,19, x από -0,20
            def low(x,y,rx=.075,ry=.095):
                X=int(round((x+.2)/.01)); Y=int(round((y-1.19)/.01)); q=H[max(0,Y-9):Y+10,max(0,X-6):X+7]; return float(q.min()),float(np.median(q)-q.min())
            mid=lambda H,y: float(H[int(round((y-1.19)/.01))-8:int(round((y-1.19)/.01))+9,7:14].min())
            def pick(X0,Y0,fr):
                b=None
                for y in R(1.28,1.55,.02):
                    if not fr and y>1.41: continue
                    for x in R(-.14,.141,.02):
                        if fr and not .07<y-fr[1]<.25: continue
                        z,d=low(x,y); n=3*d+.15*abs(x-X0)+.12*abs(y-Y0)
                        if fr: n+=max(0,(z+fr[2])/2-low((x+fr[0])/2,(y+fr[1])/2)[0])*1.5
                        if b is None or n<b[0]: b=(n,[x,y,z],d)
                return b
            if f[-1]=='2': H=H-(.055 if f=='plasma2' else .035) # πάγος και αγκάθια κουνιούνται περισσότερο
            a=pick(-.04,1.3,None); c=pick(-.1,1.46,a[1])
            if f=='chasapis2': a,c=[(0,[.08,y,low(.08,y)[0]-.025],0) for y in (1.23,1.28)] # κάτω από τα μεγάλα κόκαλα της πλάτης: μόνο εκεί χωρά
            L.append(f'{f}{"_f" if g=="l" else ""}: "'+'|'.join(' '.join(str(int(round(100*v))) for v in q[1])for q in (a,c))+'",'); print('spider',g,f,L[-1],round(a[2]*100),round(c[2]*100))
    out.append('    spider: {\n      '+'\n      '.join(L)+'\n    },\n')
    p='js/33a-gifts.js'; s=open(p).read(); a=s.index('/*SEAT*/')+9; b=s.index('    /*END*/')
    open(p,'w').write(s[:a]+''.join(out)+s[b:])
