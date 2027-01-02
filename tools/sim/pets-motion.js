// Μετρά το κατοικίδιο πάνω στον ήρωα ΣΕ ΚΙΝΗΣΗ: ρολόι 60 βημάτων, τα αληθινά μοντέλα, οι αληθινές κινήσεις του HUMAN.tick και τα
// περάσματα ανάμεσά τους. Το σώμα μετριέται με τις κορυφές του όπως τις λυγίζει ο σκελετός, όχι με κουτιά.
// Το χρησιμοποιεί το pets.test.js. Μέσα στο παιχνίδι δεν φορτώνεται ποτέ.
const boot = require("./boot.js");
const wait = async (G, c, n) => { for (let i = 0; i < (n || 200) && !G.ev(c); i++) await G.run(0.25); if (!G.ev(c)) throw new Error("δεν φόρτωσε: " + c); };

// ---- Αυτό τρέχει μέσα στο παιχνίδι ----
const KIT = `var PETM=(()=>{
  const I=HUMAN.list.find((q)=>{let o=q.root;while(o&&o!==player)o=o.parent;return !!o}),V=THREE.Vector3,vis=(o)=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
  // ό,τι είναι σώμα: δέρμα, ρούχα, μαλλιά, κέρατα, στολές, καπέλα-δώρα
  const parts=()=>{const L=[];player.traverse((m)=>{if(!m.isMesh||!m.geometry.attributes.position||!vis(m)||m.material.depthWrite===false||m===player.userData.blob||m===knife)return;for(let o=m;o;o=o.parent){if(o.userData.pal)return;if(o===PRH)return}
    if(m.geometry.attributes.aS)return;const g=m.geometry,p=g.attributes.position,n=p.count,P=new Float32Array(n*3);for(let i=0;i<n;i++){P[i*3]=p.getX(i);P[i*3+1]=p.getY(i);P[i*3+2]=p.getZ(i)}
    const q={m,n,P,W:new Float32Array(n*3),ix:g.index?g.index.array.slice(0,Math.min(g.index.count,g.drawRange.count)):null};
    if(m.isSkinnedMesh){const a=g.attributes.skinIndex,b=g.attributes.skinWeight;q.S=new Uint16Array(n*4);q.w=new Float32Array(n*4);for(let i=0;i<n;i++)["getX","getY","getZ","getW"].forEach((f,j)=>{q.S[i*4+j]=a[f](i);q.w[i*4+j]=b[f](i)*(b.normalized?1/(b.array instanceof Uint8Array?255:65535):1)})}
    L.push(q)});return L};
  const M=new THREE.Matrix4();
  const skin=(L)=>{for(const q of L){const W=q.W,P=q.P;
    if(!q.S){const e=q.m.matrixWorld.elements;for(let i=0;i<q.n*3;i+=3){const x=P[i],y=P[i+1],z=P[i+2];W[i]=e[0]*x+e[4]*y+e[8]*z+e[12];W[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];W[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}continue}
    const sk=q.m.skeleton,B=new Float32Array(sk.bones.length*12);sk.bones.forEach((b,k)=>{const e=M.multiplyMatrices(b.matrixWorld,sk.boneInverses[k]).multiply(q.m.bindMatrix).elements;for(let r=0;r<3;r++)for(let c=0;c<4;c++)B[k*12+r*4+c]=e[c*4+r]});
    for(let i=0;i<q.n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let a=0,b=0,c=0;for(let j=0;j<4;j++){const w=q.w[i*4+j];if(!w)continue;const o=q.S[i*4+j]*12;a+=w*(B[o]*x+B[o+1]*y+B[o+2]*z+B[o+3]);b+=w*(B[o+4]*x+B[o+5]*y+B[o+6]*z+B[o+7]);c+=w*(B[o+8]*x+B[o+9]*y+B[o+10]*z+B[o+11])}W[i*3]=a;W[i*3+1]=b;W[i*3+2]=c}}
  };
  // κατοικίδιο: τρίγωνα για την ορατότητα, και αραιά σημεία για την απόσταση (χωρίς τα πόδια, που πρέπει να ακουμπούν)
  const FEET=[0x1c1714,0x2a2420].map((h)=>new THREE.Color(h).convertSRGBToLinear());
  const pet=(root,id)=>{const L=[];root.traverse((m)=>{if(!m.isMesh)return;const g=m.geometry,p=g.attributes.position,c=g.attributes.color,S=[],F=[],K=new Set(),leg=/spiderL/.test(m.userData.nm||"");
    for(let i=0;i<p.count;i++){if(leg)continue;if(c&&id==="raven"&&(g.userData.feet?g.userData.feet[i]:FEET.some((f)=>Math.abs(f.r-c.getX(i))+Math.abs(f.g-c.getY(i))+Math.abs(f.b-c.getZ(i))<1e-4))){if(p.getY(i)<0.003)F.push(p.getX(i),p.getY(i),p.getZ(i));continue}const k=[p.getX(i),p.getY(i),p.getZ(i)].map((v)=>Math.round(v/0.018)).join();if(!K.has(k))K.add(k),S.push(p.getX(i),p.getY(i),p.getZ(i))}
    L.push({m,p,S,F,FQ:new Float32Array(F.length),W:new Float32Array(p.count*3),Q:new Float32Array(S.length)})});return L};
  const put=(L)=>L.forEach((q)=>{const e=q.m.matrixWorld.elements,f=(A,W,n)=>{for(let i=0;i<n;i+=3){const x=A[i],y=A[i+1],z=A[i+2];W[i]=e[0]*x+e[4]*y+e[8]*z+e[12];W[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];W[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}};f(q.p.array,q.W,q.W.length);f(q.S,q.Q,q.S.length);f(q.F,q.FQ,q.F.length);q.on=vis(q.m)});
  const tri=(L,f)=>{for(const q of L){const W=q.W,X=q.ix,n=X?X.length:q.n;for(let i=0;i<n;i+=3)f(W,X?X[i]*3:i*3,X?X[i+1]*3:i*3+3,X?X[i+2]*3:i*3+6)}};
  // απόσταση σημείου από τρίγωνο, στο τετράγωνο (Ericson)
  const ptd=(px,py,pz,T,o)=>{const ax=T[o],ay=T[o+1],az=T[o+2],bx=T[o+3]-ax,by=T[o+4]-ay,bz=T[o+5]-az,cx=T[o+6]-ax,cy=T[o+7]-ay,cz=T[o+8]-az,qx=px-ax,qy=py-ay,qz=pz-az,d1=bx*qx+by*qy+bz*qz,d2=cx*qx+cy*qy+cz*qz,bb=bx*bx+by*by+bz*bz,bc=bx*cx+by*cy+bz*cz,cc=cx*cx+cy*cy+cz*cz;let v,w;
    const d3=d1-bb,d4=d2-bc,d5=d1-bc,d6=d2-cc,vc=d1*d4-d3*d2,vb=d5*d2-d1*d6,va=d3*d6-d5*d4;
    if(d1<=0&&d2<=0)v=w=0;else if(d3>=0&&d4<=d3)v=1,w=0;else if(vc<=0&&d1>=0&&d3<=0)v=d1/(d1-d3||1e-12),w=0;else if(d6>=0&&d5<=d6)v=0,w=1;else if(vb<=0&&d2>=0&&d6<=0)v=0,w=d2/(d2-d6||1e-12);else if(va<=0&&d4-d3>=0&&d5-d6>=0){w=(d4-d3)/((d4-d3)+(d5-d6)||1e-12);v=1-w}else{const k=1/(va+vb+vc||1e-12);v=vb*k;w=vc*k}
    const x=qx-bx*v-cx*w,y=qy-by*v-cy*w,z=qz-bz*v-cz*w;return x*x+y*y+z*z};
  const T=new Float32Array(9*60000),X=new Float32Array(6*60000),RM=0.12;
  // μικρότερη απόσταση (μέτρα, ως 12 εκατοστά) και αν κάποιο σημείο του είναι μέσα στο σώμα (αριθμός περιστροφών, αντέχει και ανοιχτά σχήματα)
  const gap=(L,A,deep)=>{const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const q of A)if(q.on)for(let i=0;i<q.Q.length;i++){const a=i%3;if(q.Q[i]<lo[a])lo[a]=q.Q[i];if(q.Q[i]>hi[a])hi[a]=q.Q[i]}
    let n=0;const x0=lo[0]-RM,y0=lo[1]-RM,z0=lo[2]-RM,x1=hi[0]+RM,y1=hi[1]+RM,z1=hi[2]+RM;
    tri(L,(W,a,b,c)=>{const ly=Math.min(W[a+1],W[b+1],W[c+1]),hy=Math.max(W[a+1],W[b+1],W[c+1]);if(hy<y0||ly>y1)return;const lx=Math.min(W[a],W[b],W[c]),hx=Math.max(W[a],W[b],W[c]);if(hx<x0||lx>x1)return;const lz=Math.min(W[a+2],W[b+2],W[c+2]),hz=Math.max(W[a+2],W[b+2],W[c+2]);if(hz<z0||lz>z1||n>=60000)return;
      const o=n*9,e=n++*6;for(let k=0;k<3;k++)T[o+k]=W[a+k],T[o+3+k]=W[b+k],T[o+6+k]=W[c+k];X[e]=lx;X[e+1]=hx;X[e+2]=ly;X[e+3]=hy;X[e+4]=lz;X[e+5]=hz});
    let best=RM*RM,r=RM;for(const q of A)if(q.on){const Q=q.Q;for(let i=0;i<Q.length;i+=3){const x=Q[i],y=Q[i+1],z=Q[i+2];for(let j=0,e=0;j<n;j++,e+=6){if(X[e+3]<y-r||X[e+2]>y+r||X[e+1]<x-r||X[e]>x+r||X[e+5]<z-r||X[e+4]>z+r)continue;const d=ptd(x,y,z,T,j*9);if(d<best)best=d,r=Math.sqrt(d)}}}
    let ins=0,all=0;if(deep)for(const q of A)if(q.on){const st=Math.max(1,Math.floor(q.Q.length/3/8))*3;for(let i=0;i<q.Q.length;i+=st){const x=q.Q[i],y=q.Q[i+1],z=q.Q[i+2];let s=0;tri(L,(W,a,b,c)=>{const ax=W[a]-x,ay=W[a+1]-y,az=W[a+2]-z,bx=W[b]-x,by=W[b+1]-y,bz=W[b+2]-z,cx=W[c]-x,cy=W[c+1]-y,cz=W[c+2]-z,la=Math.sqrt(ax*ax+ay*ay+az*az),lb=Math.sqrt(bx*bx+by*by+bz*bz),lc=Math.sqrt(cx*cx+cy*cy+cz*cz);s+=Math.atan2(ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx),la*lb*lc+(ax*bx+ay*by+az*bz)*lc+(bx*cx+by*cy+bz*cz)*la+(cx*ax+cy*ay+cz*az)*lb)});all++;if(Math.abs(s)/6.28318>0.5)ins++}}
    return [Math.sqrt(best),deep?ins/Math.max(1,all):null]};
  // πόσο απέχουν τα πόδια από αυτό που πατούν
  const foot=(L,A)=>gap(L,A.filter((q)=>q.F.length).map((q)=>({on:q.on,Q:q.FQ})),0)[0];
  // πόσο μέρος του φαίνεται από το σημείο E: μικρή εικόνα βάθους γύρω του
  const N=44,Z=new Float32Array(N*N),C=new Uint8Array(N*N);
  const seen=(L,A,E)=>{const c=new V(),lo=new V(1e9,1e9,1e9),hi=new V(-1e9,-1e9,-1e9);for(const q of A)if(q.on)for(let i=0;i<q.W.length;i+=3){c.set(q.W[i],q.W[i+1],q.W[i+2]);lo.min(c);hi.max(c)}
    if(lo.x>hi.x)return 1;c.addVectors(lo,hi).multiplyScalar(.5);const r=lo.distanceTo(hi)*.5,f=c.clone().sub(E),D=f.length();f.normalize();const rt=new V(f.z,0,-f.x).normalize(),up=new V().crossVectors(f,rt),k=N/2/(r/D);
    Z.fill(1e9);C.fill(0);const pr=(W,i,o)=>{const x=W[i]-E.x,y=W[i+1]-E.y,z=W[i+2]-E.z,d=x*f.x+y*f.y+z*f.z;o[2]=d;o[0]=(x*rt.x+y*rt.y+z*rt.z)/d*k+N/2;o[1]=(x*up.x+y*up.y+z*up.z)/d*k+N/2},a_=[0,0,0],b_=[0,0,0],c_=[0,0,0];
    const ras=(W,a,b,c,t)=>{pr(W,a,a_);pr(W,b,b_);pr(W,c,c_);if(a_[2]<.05||b_[2]<.05||c_[2]<.05)return;const x0=Math.max(0,Math.ceil(Math.min(a_[0],b_[0],c_[0])-.5)),x1=Math.min(N-1,Math.floor(Math.max(a_[0],b_[0],c_[0])-.5));if(x0>x1)return;const y0=Math.max(0,Math.ceil(Math.min(a_[1],b_[1],c_[1])-.5)),y1=Math.min(N-1,Math.floor(Math.max(a_[1],b_[1],c_[1])-.5));if(y0>y1)return;const ar=(b_[0]-a_[0])*(c_[1]-a_[1])-(b_[1]-a_[1])*(c_[0]-a_[0]);if(Math.abs(ar)<1e-9)return;
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const X=x+.5,Y=y+.5,u=((b_[0]-X)*(c_[1]-Y)-(b_[1]-Y)*(c_[0]-X))/ar,v=((c_[0]-X)*(a_[1]-Y)-(c_[1]-Y)*(a_[0]-X))/ar,w=1-u-v;if(u<0||v<0||w<0)continue;const z=u*a_[2]+v*b_[2]+w*c_[2],i=y*N+x;if(t){if(z<Z[i]-.004)C[i]=1;else if(!C[i])C[i]=2}else if(z<Z[i])Z[i]=z}};
    tri(L,(W,a,b,c)=>ras(W,a,b,c,0));for(const q of A)if(q.on)for(let i=0;i<q.W.length;i+=9)ras(q.W,i,i+3,i+6,1);let s=0,h=0;for(let i=0;i<N*N;i++)C[i]===1?s++:C[i]===2&&h++;return s+h?s/(s+h):0};
  return {foot,I,parts,skin,pet,put,gap,seen,tri,vis};
})()`;

// Ολόκληροι οι κύκλοι των αληθινών κινήσεων (οκτώ διαφορετικά βήματα).
// Το σενάριο: [όνομα, δευτερόλεπτα, τι γίνεται σε κάθε βήμα (t: δευτ. μέσα στο κομμάτι, k: 0-1)]. Με αυτή τη σειρά, χωρίς διακοπή.
const FREE = "climb=cPipe=cWall=false;jy=vy=0;crouchAmt=Math.max(0,crouchAmt-0.06);";
const ACT = [
  ["όρθιος", 2.5, FREE + "go(0)"], ["περπατά", 4.2, FREE + "go(1.5)"], ["περπατά αργά", 5, FREE + "go(0.8)"], ["τρέχει", 2.9, FREE + "go(3.6)"], ["στρίβει τρέχοντας", 1.2, FREE + "go(3.6);player.rotation.y+=0.05"],
  ["σταματά", 0.8, FREE + "go(0)"], ["σκύβει", 1.2, FREE + "crouchAmt=Math.min(1,crouchAmt+0.12);go(0)"], ["σκυφτός περπατά", 1.8, FREE + "crouchAmt=Math.min(1,crouchAmt+0.12);go(1.2)"], ["σηκώνεται", 0.7, FREE + "go(0)"],
  ["πηδά", 0.8, FREE + "vy=4.4-t*11;jy=Math.max(0.02,4.4*t-5.5*t*t);go(0)"], ["προσγειώνεται", 0.7, FREE + "go(0)"], ["πηδά τρέχοντας", 0.8, FREE + "vy=4.4-t*11;jy=Math.max(0.02,4.4*t-5.5*t*t);go(3.6)"], ["τρέχει ξανά", 0.6, FREE + "go(3.6)"],
  ["χτυπά", 0.7, FREE + "if(!i)atk=0.35;atk-=1/60;go(0)"], ["μετά το χτύπημα", 0.6, FREE + "go(0)"], ["σκάλα πάνω", 2.6, "climb=cWall=true;cPipe=false;cw='S';LAD.on=false;LAD.over=0;jy=0;vy=0;player.position.y=k*3.2;go(0)"], ["σκάλα κάτω", 1.8, "player.position.y=3.2-k*3.2;go(0)"],
  ["αφήνει τη σκάλα", 0.8, FREE + "player.position.y=0;go(0)"], ["σωλήνας", 2.2, "climb=cPipe=true;cWall=false;go(1)"], ["βγαίνει", 1, FREE + "go(0)"],
];
const load = async (girl) => {
  const G = boot({ stages: true, models: true, patch: [], store: new Map([["sg_girl", girl ? "1" : "0"], ["sg_lady", girl ? "survivor,elf,reindeer" : ""]]) });
  await wait(G, "STAGE.all()&&MON.done&&HUMAN.list.length>0&&HUMAN.list.every((I)=>I.hair)"); G.clock.raf = [];
  G.ev("LV.setTest(true);SPEED&&0;player.visible=true"); G.ev(KIT); return G;
};
// όλες οι κινήσεις μιας μορφής, με τα τρία κατοικίδια μαζί. o: { hat, eye: κάθε πόσα καρέ η ορατότητα, deep: κάθε πόσα το «μέσα», each }
const run = (G, form, o) => JSON.parse(G.ev(`(()=>{const o=${JSON.stringify(Object.assign({ hat: "", eye: 4, gap: 1, deep: 120, pals: ["raven", "skull", "spider"] }, o, { act: 0 }))},A={},I=PETM.I,cam=new THREE.Vector3(),keep=[];
  HUMAN.setForm("${form}");ROAD.data().on.hat=o.hat;ROAD.data().on.aura="";
  o.pals.forEach((id)=>{ROAD.data().on.pal=id;GIFTS.dress(true);I.gf.forEach((r)=>{r.traverse((q)=>q.userData.pal=0);});const n=I.gf.shift();n.userData.pal=id;keep.push([id,n,I.pal]);I.pal=null});
  ROAD.data().on.pal="";
  const P=keep.map(([id,n,pal])=>({id,pal,L:PETM.pet(n,id),n,r:{}})),B=PETM.parts();let ph_=0;
  const go=(v)=>{sp=v;player.position.x+=Math.sin(player.rotation.y)*v/60;player.position.z+=Math.cos(player.rotation.y)*v/60;ph+=v>0?0.15:0.02};let sp=0,f=0;
  player.position.set(-6,0,2);player.rotation.set(0,0,0);crouchAmt=0;atk=0;PRI.on=false;INT.on=false;
  const step=(fn,i,n)=>{const t=i/60,k=i/n;fn(t,k,i,go);CLK();player.position.y=climb&&!cPipe?player.position.y:jy;if(jy)player.position.y=jy;I.pal={dummy:1,seat:P.find((p)=>p.pal).pal.seat,k:[0,0,0,0,0],y:null,hop:0,run:0,root:new THREE.Group(),id:'raven'};HUMAN.tick(1/60,sp>0);I.pal=null;player.updateMatrixWorld(true);if(GIFTS.follow)P.forEach((p)=>{if(p.pal){I.pal=p.pal;GIFTS.follow(I,1/60,I.mode);I.pal=null}})};
  const CLK=()=>PETMclock();
  const ACT=[${((o && o.act) || ACT).map((a) => `[${JSON.stringify(a[0])},${a[1]},(t,k,i,go)=>{${a[2]}}]`).join()}];
  for(let i=0;i<60;i++)step(ACT[0][2],i,60);
  for(const [nm,s,fn] of ACT){const n=Math.round(s*60);for(let i=0;i<n;i++,f++){step(fn,i,n);
    P.forEach((p)=>p.L.forEach((q)=>q.m.onBeforeRender&&PETM.vis(q.m)&&q.m.onBeforeRender()));player.updateMatrixWorld(true);
    const dG=f%o.gap===0,dE=f%o.eye===0,dD=f%o.deep===0;if(!dG&&!dE&&!dD)continue;
    PETM.skin(B);const Y=player.rotation.y,fx=Math.sin(Y),fz=Math.cos(Y),pp=player.position;
    if(cPipe)cam.set(pp.x-fx*2.6,pp.y+0.5,pp.z-fz*2.6);else cam.set(pp.x-fx*3.3-fz*.8,pp.y+2.8-crouchAmt*.5,pp.z-fz*3.3+fx*.8);
    P.forEach((p)=>{PETM.put(p.L);const r=p.r[nm]=p.r[nm]||{d:9,hit:0,n:0,hid:0,vis:0,m:0,ins:0,df:0,up:0,yaw:0,ft:0,fn:0};if(p.id==='spider'){const e=p.L[0].m.matrixWorld.elements,h=I.bones.Head.matrixWorld.elements,d=new THREE.Vector3(h[12]-e[12],h[13]-e[13],h[14]-e[14]).angleTo(new THREE.Vector3(e[8],e[9],e[10]))*57.3;if(d>r.yaw)r.yaw=d}else{const e=p.L[0].m.matrixWorld.elements,l=Math.hypot(e[4],e[5],e[6]),u=Math.acos(Math.min(1,e[5]/l))*57.3,w=Math.abs(Math.atan2(Math.sin(Math.atan2(e[8],e[10])-Y),Math.cos(Math.atan2(e[8],e[10])-Y)))*57.3;if(u>r.up)r.up=u;if(w>r.yaw)r.yaw=w}if(dG||dD){const g=PETM.gap(B,p.L,dD);if(g[0]<r.d)r.d=g[0],r.df=i;r.n++;if(g[0]<0.004)r.hit++;if(dD&&g[1]>r.ins)r.ins=g[1]}if(dE){if(p.id==='raven'&&!(p.pal&&p.pal.air>.02)){r.ft+=PETM.foot(B,p.L);r.fn++}const v=PETM.seen(B,p.L,cam);r.m++;r.vis+=v;if(v<.25)r.hid++}});
  }}
  keep.forEach(([,n])=>n.parent&&n.parent.remove(n));
  return JSON.stringify(P.map((p)=>[p.id,p.r]))})()`));
const FORMS = ["survivor", "elf", "santa", "reindeer", "shade", "santa2", "shade2", ...["nutcracker", "giatros", "archiereas", "chasapis", "thermastis", "plasma"].flatMap((k) => [k, k + "2"])];
// σύνοψη ενός κατοικιδίου σε μια μορφή
const sum = (r, not) => { const K = Object.keys(r).filter((k) => !(not || []).includes(k)), s = (f) => K.reduce((a, k) => a + r[k][f], 0), w = K.reduce((a, k) => (r[k].d < r[a].d ? k : a), K[0]); return { min: r[w].d, at: w, hit: s("hit") / Math.max(1, s("n")), hid: s("hid") / Math.max(1, s("m")), vis: s("vis") / Math.max(1, s("m")), ins: Math.max(...K.map((k) => r[k].ins)), up: Math.max(...K.map((k) => r[k].up)), ft: s("ft") / Math.max(1, s("fn")), yaw: Math.max(...K.map((k) => r[k].yaw)) }; };
module.exports = { load, run, sum, FORMS, ACT };
if (require.main === module)
  (async () => {
    const [who, forms, hats, eye, gap] = process.argv.slice(2);
    for (const girl of who === "both" ? [0, 1] : [who === "lady" ? 1 : 0]) {
      const G = await load(girl); G.ctx.PETMclock = () => { G.clock.now += 1000 / 60; };
      for (const f of forms === "all" || !forms ? FORMS : forms.split(",")) for (const hat of (hats || "-").split(",")) {
        const R = run(G, f, { hat: hat === "-" ? "" : hat, eye: +eye || 6, gap: +gap || 3 });
        console.log((girl ? "LADY " : "MAN  ") + f.padEnd(12) + hat.padEnd(8) + R.map(([id, r]) => { const s = sum(r); return id + " " + (s.min * 100).toFixed(1).padStart(5) + "cm hit" + (s.hit * 100).toFixed(0).padStart(4) + "% ins" + (s.ins * 100).toFixed(0).padStart(4) + "% hid" + (s.hid * 100).toFixed(0).padStart(4) + "% " + s.up.toFixed(0) + "/" + s.yaw.toFixed(0) + "°" + (id === "raven" ? " πόδια " + (s.ft * 100).toFixed(1) : "") + " (" + s.at + ")"; }).join(" | "));
        if (process.env.V) R.forEach(([id, r]) => { const h = Object.keys(r).filter((k) => r[k].hit); if (id === "raven") console.log("   πόδια: " + Object.keys(r).filter((k) => r[k].fn).map((k) => k + " " + ((100 * r[k].ft) / r[k].fn).toFixed(1)).join(" · ")); if (h.length) console.log("   " + id + " ακουμπά: " + h.map((k) => k + " " + r[k].hit + "/" + r[k].n + " (καρέ " + r[k].df + ")").join(" · ")); });
      }
      if (G.stats.errors.length) console.log(G.stats.errors.slice(0, 3));
    }
    process.exit(0);
  })();
