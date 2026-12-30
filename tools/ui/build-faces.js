// Πορτρέτα των πέντε παικτών που δεν είναι στο looks_c.webp (Survivor, Cleaner, Grandpa, General, Shadow), από τα ίδια τα μοντέλα.
//   AUDIT_LIB=<lib.js που ανοίγει το παιχνίδι με Playwright> OUT=<φάκελος> node tools/ui/build-faces.js [lady]
// Βγάζει πέντε PNG 448×448. Ενώνονται σε 5×2 τετράγωνα των 224 (πάνω άντρας, κάτω γυναίκα) στο assets/ui/faces_c.webp.
// Με δεύτερη λέξη dark (man dark, lady dark): οι σκοτεινές του General και του Deathbringer. Ενώνονται σε 2×2 στο assets/ui/mythic_c.webp.
// Θέλει ξανατρέξιμο όταν αλλάξουν τα χρώματα ή τα ρούχα τους.
const open=require(process.env.AUDIT_LIB),fs=require('fs');const girl=process.argv[2]==='lady',dark=process.argv[3]==='dark';(async()=>{const o=await open(require('path').join(__dirname,'../..'),{wait:300,init:girl?()=>localStorage.setItem('sg_girl','1'):undefined});const p=o.pg;
for(let i=0;i<500;i++){if(await p.evaluate(()=>document.documentElement.classList.contains('ready')&&MON.done).catch(()=>0))break;await p.waitForTimeout(250)}await p.waitForTimeout(1500);
for(const k of dark?['santa2','shade2']:['survivor','elf','reindeer','santa','shade']){await p.evaluate(k=>{SG_FORM.show(k);LOOKS.dark(false)},k);await p.waitForTimeout(k==='survivor'?500:5000);
const u=await p.evaluate(k=>{const S=SG_STAGE().scene;window.__c=document.createElement('canvas');const c=window.__R||(window.__R=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true}));c.setSize(448,448);c.setClearColor(0,0);c.outputEncoding=THREE.sRGBEncoding;c.toneMapping=THREE.ACESFilmicToneMapping;c.toneMappingExposure=({santa:1.45,shade:2.3,santa2:1.1,shade2:1.2})[k]||1.02;
const G=S.children.find(x=>x.isGroup),hid=S.children.filter(x=>x.isMesh);hid.forEach(m=>m.visible=false);const r=G.rotation.y;G.rotation.y=-0.45;S.updateMatrixWorld(true);
const box=new THREE.Vector3();let hd=null;G.traverse(b=>{if(b.isBone&&/head/i.test(b.name)&&!hd)hd=b});hd.getWorldPosition(box);
const cam=new THREE.PerspectiveCamera(/2$/.test(k)?29:22,1,.1,20);const up=/2$/.test(k)?.1:k==='santa'||k==='shade'?.045:0;cam.position.set(box.x,box.y+.03+up,1.82);cam.lookAt(box.x,box.y-.055+up,0);c.render(S,cam);const d=c.domElement.toDataURL('image/png');hid.forEach(m=>m.visible=true);G.rotation.y=r;return d},k);
fs.writeFileSync(process.env.OUT+'/face-'+(girl?'l':'m')+'-'+k+'.png',Buffer.from(u.split(',')[1],'base64'))}
console.log([...new Set(o.errs)].slice(0,4));await o.close()})().catch(e=>{console.log(e.message);process.exit(1)})
