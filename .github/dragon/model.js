import * as T from './three.module.js';
const V=(x,y,z=0)=>new T.Vector3(x,y,z), C=h=>new T.Color(h), PI=Math.PI, mix=(a,b,t)=>a+(b-a)*t, sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const HIDE=C('#b3150f'),DARK=C('#4a0708'),BELLY=C('#f2a93b'),HORN=C('#f6dfb4'),HORND=C('#5a2a18'),MEM=C('#f97316'),MEM2=C('#a3160f');
function scaleTex(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#555';g.fillRect(0,0,256,256);
 for(let r=9;r>=-1;r--)for(let i=-1;i<9;i++){const x=i*32+(r&1?16:0)+16,y=r*32+16;const q=g.createRadialGradient(x,y-6,2,x,y,25);q.addColorStop(0,'#fff');q.addColorStop(.7,'#999');q.addColorStop(1,'#111');g.fillStyle=q;g.beginPath();g.moveTo(x-17,y-18);g.quadraticCurveTo(x-18,y+12,x,y+25);g.quadraticCurveTo(x+18,y+12,x+17,y-18);g.fill()}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
const bump=scaleTex();
const skin=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.42,metalness:.12,clearcoat:.45,clearcoatRoughness:.35,bumpMap:bump,bumpScale:3.2,side:T.DoubleSide});
const horn=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.35,clearcoat:.5,side:T.DoubleSide});
const memb=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,side:T.DoubleSide,emissive:'#5a1200',emissiveIntensity:.55});
const flat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.4,side:T.DoubleSide,...o});
// tube through points p with [height,width] radii
function loft(p,r,{mat=skin,n=60,m=28,up=V(0,1,0),color,uv=[1,1],shape}={}){
 const cv=new T.CatmullRomCurve3(p,false,'centripetal'),rh=new T.CatmullRomCurve3(r.map((q,i)=>V(q[0],q[1]??q[0],0)),false,'catmullrom',.5);
 const pos=[],col=[],uvs=[],idx=[];let len=0,prev;
 for(let i=0;i<=n;i++){const t=i/n,c=cv.getPoint(t),tan=cv.getTangent(t),q=rh.getPoint(t);const side=new T.Vector3().crossVectors(tan,up).normalize(),u=new T.Vector3().crossVectors(side,tan).normalize();
  if(prev)len+=c.distanceTo(prev);prev=c;
  for(let j=0;j<=m;j++){const a=j/m*2*PI;let s=Math.sin(a),k=Math.cos(a);if(shape)[k,s]=shape(k,s,t);
   const v=c.clone().addScaledVector(side,k*Math.max(q.y,.004)).addScaledVector(u,s*Math.max(q.x,.004));pos.push(v.x,v.y,v.z);const cc=color(t,Math.sin(a),k);col.push(cc.r,cc.g,cc.b);uvs.push(len*uv[0],j/m*uv[1])}}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(idx);g.computeVertexNormals();
 const M=new T.Mesh(g,mat);M.castShadow=M.receiveShadow=true;return M}
const hide=(t,s)=>{const c=HIDE.clone().lerp(DARK,sm(.25,1,s)*.75);const b=sm(-.5,-.72,s);const stripe=.82+.18*Math.sign(Math.sin(t*170));return c.lerp(BELLY.clone().multiplyScalar(stripe),b)};
const limb=(t,s)=>HIDE.clone().lerp(DARK,sm(.3,1,s)*.5+t*.25);
const hornC=t=>HORND.clone().lerp(HORN,sm(0,.45,t));
const spike=(p,r=.1)=>loft(p,p.map((_,i)=>[r*(1-i/(p.length-1))]),{mat:horn,n:14,m:12,color:hornC});
function fin(base,tip,w,d){ // flat dorsal plate
 const g=new T.BufferGeometry(),a=base.clone().addScaledVector(d,w),b=base.clone().addScaledVector(d,-w),z=w*.32;
 const mid=base.clone().lerp(tip,.35);const P=[a,V(mid.x,mid.y,z),b,V(mid.x,mid.y,-z),tip];const I=[[0,1,4],[1,2,4],[2,3,4],[3,0,4]];
 g.setAttribute('position',new T.Float32BufferAttribute(I.flat().flatMap(i=>[P[i].x,P[i].y,P[i].z]),3));g.computeVertexNormals();const m=new T.Mesh(g,flat('#f0a030',{roughness:.35}));m.castShadow=true;return m}
export function dragon(ph){const G=new T.Group(),w=2*PI*ph;
 const wave=(k,a)=>Math.sin(w-k)*a;
 // body: tail -> hips -> chest -> neck -> skull
 const P=[V(-8.9,1.5+wave(3.2,.75),wave(2.6,.5)),V(-7.6,.75+wave(2.6,.6),wave(2,.4)),V(-6,.05+wave(2,.4),wave(1.4,.25)),V(-4.3,-.2+wave(1.4,.2)),V(-2.6,-.05+wave(.8,.07)),V(-1,-.05),V(.7,.12),V(1.9,.6),V(2.75,1.45),V(3.35,2.35),V(4.05,2.95),V(4.8,3.05)];
 const R=[[.05,.05],[.16,.15],[.3,.28],[.5,.46],[.88,.8],[.95,.84],[1.24,1.05],[1.05,.82],[.72,.6],[.57,.5],[.52,.5],[.5,.5]];
 G.add(loft(P,R,{n:150,m:40,color:hide,uv:[1.15,7]}));
 const cv=new T.CatmullRomCurve3(P,false,'centripetal'),rr=new T.CatmullRomCurve3(R.map(q=>V(q[0],0)),false,'catmullrom',.5);
 for(let i=0;i<27;i++){const t=.09+i*.0325,c=cv.getPoint(t),tan=cv.getTangent(t),u=V(-tan.y,tan.x).normalize(),r=rr.getPoint(t).x;const h=.2+.42*Math.sin(PI*Math.min(1,t*1.02))+(t>.72?.12:0);
  G.add(fin(c.clone().addScaledVector(u,r*.93),c.clone().addScaledVector(u,r+h).addScaledVector(tan,-h*.75),.17+h*.14,tan))}
 // tail blade
 {const c=P[0],d=P[0].clone().sub(P[1]).normalize(),n=V(-d.y,d.x);const s=new T.Shape(),pt=(a,b)=>[d.x*a+n.x*b,d.y*a+n.y*b];
  s.moveTo(...pt(-.35,0));s.quadraticCurveTo(...pt(-.1,.3),...pt(-.25,.75));s.quadraticCurveTo(...pt(.7,.55),...pt(1.45,0));s.quadraticCurveTo(...pt(.7,-.55),...pt(-.25,-.75));s.quadraticCurveTo(...pt(-.1,-.3),...pt(-.35,0));
  const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.04,bevelEnabled:true,bevelSize:.05,bevelThickness:.09,bevelSegments:3}),flat('#ea6a12'));m.position.copy(c);m.castShadow=true;G.add(m)}
 // legs
 for(const z of[1,-1]){
  const k=wave(z>0?0:.5,.1);
  G.add(loft([V(-2.1,.25,.45*z),V(-2.35,-.55,.85*z),V(-2.75,-1.35+k,.95*z),V(-3.55,-1.75+k,.9*z),V(-4.3,-1.65+k,.88*z),V(-4.85,-1.95+k,.88*z)],[[.55,.5],[.72,.5],[.46,.36],[.27,.24],[.18,.18],[.2,.24]],{n:44,m:22,up:V(.3,0,1),color:limb,uv:[1.3,4]}));
  for(const q of[-.2,0,.2])G.add(loft([V(-4.75,-1.9+k,(.88+q*.7)*z),V(-5.1,-2.1+k,(.88+q*1.5)*z),V(-5.3,-2.4+k,(.88+q*1.7)*z)],[[.12],[.09],[.01]],{mat:horn,n:12,m:10,up:V(0,0,1),color:hornC}));
  G.add(loft([V(1.0,-.1,.6*z),V(.75,-.85,.98*z),V(.35,-1.45+k*.6,1.02*z),V(1.05,-1.85+k*.6,1.02*z),V(1.45,-2.05+k*.6,1.02*z)],[[.42,.36],[.4,.32],[.25,.22],[.17,.16],[.17,.2]],{n:40,m:20,up:V(0,0,1),color:limb,uv:[1.3,4]}));
  for(const q of[-.2,0,.2])G.add(loft([V(1.4,-2.0+k*.6,(1.02+q*.6)*z),V(1.72,-2.2+k*.6,(1.02+q*1.4)*z),V(1.75,-2.52+k*.6,(1.02+q*1.5)*z)],[[.1],[.08],[.01]],{mat:horn,n:12,m:10,up:V(0,0,1),color:hornC}));
 }
 // head
 const H=new T.Group();H.position.set(4.75,3.02,0);H.rotation.z=-.36;H.scale.setScalar(1.28);G.add(H);
 const upper=loft([V(-.55,.02),V(-.05,.16),V(.5,.24),V(1.0,.14),V(1.6,.06),V(2.15,.03),V(2.42,-.03)],[[.4,.42],[.56,.6],[.5,.6],[.34,.42],[.26,.33],[.24,.29],[.07,.12]],{n:60,m:32,uv:[1.8,5],color:(t,s)=>s<-.5?C('#5c0d10'):HIDE.clone().lerp(DARK,sm(.3,1,s)*.6),shape:(k,s)=>[k,s<0?s*.55:s]});H.add(upper);
 const J=new T.Group();J.position.set(.05,-.12,0);J.rotation.z=-.44+wave(0,.03);H.add(J);
 J.add(loft([V(-.25,.05),V(.3,-.06),V(1.0,-.05),V(1.6,0),V(1.98,.06)],[[.3,.44],[.26,.46],[.17,.32],[.14,.24],[.05,.1]],{n:40,m:26,uv:[1.8,5],color:(t,s)=>s>.45?C('#7a1214'):HIDE.clone().lerp(BELLY,sm(-.2,-.75,s)),shape:(k,s)=>[k,s>0?s*.4:s]}));
 J.add(loft([V(.2,.08),V(.8,.16),V(1.35,.18),V(1.7,.3)],[[.06,.16],[.06,.15],[.05,.1],[.01,.02]],{mat:horn,n:20,m:12,color:()=>C('#ef5a6a')}));
 for(const z of[1,-1]){
  for(let i=0;i<8;i++){const x=.72+i*.2,wd=mix(.38,.2,i/7),L=(i==6?.34:i==1?.26:.17);H.add(spike([V(x,-.02,wd*z),V(x+.02,-.02-L*.6,wd*z*1.02),V(x-.03,-.05-L,wd*z)],.055))}
  for(let i=0;i<7;i++){const x=.6+i*.2,wd=mix(.34,.16,i/6),L=(i==6?.27:.14);J.add(spike([V(x,.02,wd*z),V(x+.01,.02+L*.6,wd*z),V(x-.03,.05+L,wd*z)],.045))}
  // main horns, brow, cheek spikes
  H.add(loft([V(-.05,.5,.3*z),V(-.6,.92,.45*z),V(-1.35,1.12,.62*z),V(-2.05,1.02,.68*z),V(-2.5,1.22,.62*z)],[[.21],[.18],[.13],[.075],[.008]],{mat:horn,n:44,m:18,color:t=>hornC(t).multiplyScalar(.86+.14*Math.sign(Math.sin(t*70)))}));
  H.add(spike([V(-.25,.2,.52*z),V(-.75,.3,.76*z),V(-1.3,.2,.88*z)],.13));H.add(spike([V(-.3,-.08,.5*z),V(-.72,-.14,.72*z),V(-1.1,-.3,.8*z)],.11));
  H.add(loft([V(-.15,.6,.4*z),V(.3,.66,.47*z),V(.75,.5,.43*z),V(1.05,.28,.28*z)],[[.06,.08],[.09,.13],[.08,.11],[.02,.03]],{n:24,m:14,color:()=>DARK,uv:[2,2]}));
  const eye=new T.Mesh(new T.SphereGeometry(.18,24,16),new T.MeshStandardMaterial({color:'#ffd21f',emissive:'#ffb300',emissiveIntensity:1.1,roughness:.15}));eye.position.set(.5,.36,.47*z);eye.scale.set(1.15,.8,.75);H.add(eye);
  const pu=new T.Mesh(new T.SphereGeometry(.1,16,12),new T.MeshBasicMaterial({color:'#140303'}));pu.position.set(.54,.36,.585*z);pu.scale.set(.32,1,.4);H.add(pu);
  const no=new T.Mesh(new T.SphereGeometry(.07,14,10),new T.MeshBasicMaterial({color:'#1c0405'}));no.position.set(2.12,.17,.17*z);no.scale.set(1.4,.7,.7);H.add(no);
  
 }
 const mouth=new T.Object3D();mouth.position.set(1.9,-.35,0);H.add(mouth);G.userData.mouth=mouth;
 // wings: laid out flat (x, span), then bent around the body axis by the flap
 const flap=s=>.42+.78*Math.cos(w-s*.17)+.03*s;
 const path=[[],[]];
 const bend=(x,s,z,lift=0)=>{let y=0,q=0;const n=24;for(let i=0;i<n;i++){const a=flap(s*(i+.5)/n);y+=Math.sin(a)*s/n;q+=Math.cos(a)*s/n}const a=flap(s);return V(x+.55,y+.72+lift*Math.cos(a),(q+.45-lift*Math.sin(a))*z)};
 const sh=[.35,0],el=[-.35,2.0],wr=[1.1,3.7],tips=[[.1,8.2],[-2.6,7.4],[-4.3,5.6],[-4.7,3.5]],att=[-3.3,.15];
 const quad=(a,b,k,t)=>{const m=[(a[0]+b[0])/2+k[0],(a[1]+b[1])/2+k[1]];return[0,1].map(i=>(1-t)*(1-t)*a[i]+2*t*(1-t)*m[i]+t*t*b[i])};
 const bow=[[.9,.5],[.5,.75],[.1,.8],[-.3,.6]];
 const F=tips.map((q,i)=>t=>quad(wr,q,bow[i],t));
 const last=t=>t<.4?[mix(wr[0],el[0],t/.4),mix(wr[1],el[1],t/.4)]:quad(el,att,[-.2,-.1],(t-.4)/.6);
 for(const z of[1,-1]){
  const tube=(f,r0,r1,m=limb)=>{const a=[];for(let i=0;i<=8;i++){const q=f(i/8);a.push(bend(q[0],q[1],z))}G.add(loft(a,a.map((_,i)=>[mix(r0,r1,i/8)]),{n:36,m:14,up:V(1,0,0),color:m,uv:[1.5,3]}))};
  tube(t=>[mix(sh[0],el[0],t),mix(sh[1],el[1],t)],.36,.2);tube(t=>[mix(el[0],wr[0],t),mix(el[1],wr[1],t)],.22,.15);
  F.forEach((f,i)=>tube(f,.12,.025));
  {const a=bend(wr[0],wr[1],z);G.add(spike([a,bend(wr[0]+.45,wr[1]+.05,z,.15),bend(wr[0]+.8,wr[1]-.2,z,.05)],.11))}
  const panel=(A,B,scal,bil)=>{const nu=18,nv=26,pos=[],col=[],idx=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv*(1-scal*Math.sin(PI*u)),a=A(v),b=B(v);const x=mix(a[0],b[0],u),s=mix(a[1],b[1],u);const q=bend(x,s,z,bil*Math.sin(PI*u)*Math.sin(PI*Math.min(1,v*.9+.05)));pos.push(q.x,q.y,q.z);
    const c=MEM2.clone().lerp(MEM,sm(.05,.85,v)).lerp(C('#fdba4a'),sm(.72,1,v)*.55).multiplyScalar(.72+.28*Math.sin(PI*u));col.push(c.r,c.g,c.b)}
   for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();const m=new T.Mesh(g,memb);m.castShadow=m.receiveShadow=true;G.add(m)};
  for(let i=0;i<3;i++)panel(F[i],F[i+1],.17,.38);panel(F[3],last,.14,.3);
  panel(t=>[mix(sh[0]+.3,wr[0],t),mix(sh[1],wr[1],t)],t=>t<.54?[mix(sh[0],el[0],t/.54),mix(sh[1],el[1],t/.54)]:[mix(el[0],wr[0],(t-.54)/.46),mix(el[1],wr[1],(t-.54)/.46)],0,.05);
 }
 G.position.y=-Math.cos(w-.5)*.16;return G}
export function studio(W,Hh,view){const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(W,Hh);r.setClearColor(0,0);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.25;
 const s=new T.Scene();s.add(new T.HemisphereLight('#ffe9cf','#7a1f10',1.5));const k=new T.DirectionalLight('#fff4e0',3.6);k.position.set(6,12,11);k.castShadow=true;k.shadow.mapSize.set(2048,2048);Object.assign(k.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:40});k.shadow.bias=-.0008;k.shadow.normalBias=.04;s.add(k);
 const rim=new T.DirectionalLight('#ffb347',2.6);rim.position.set(-9,6,-8);s.add(rim);const f=new T.DirectionalLight('#ff7a2a',1.1);f.position.set(9,-5,6);s.add(f);
 const cam=new T.PerspectiveCamera(view.fov,W/Hh,1,100);cam.position.set(...view.pos);cam.lookAt(...view.at);return{r,s,cam}}
