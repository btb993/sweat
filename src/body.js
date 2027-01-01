// 3D coach prototype: skinned athlete posed from the app's 2D keyframe joints
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};

function taubin(pos,idx,mask,it){ // smooth masked vertices without shrinking
  const n=pos.length/3,nb=Array.from({length:n},()=>new Set());
  for(let i=0;i<idx.length;i+=3)for(let k=0;k<3;k++){const a=idx[i+k],b=idx[i+(k+1)%3];nb[a].add(b);nb[b].add(a)}
  for(let s=0;s<it*2;s++){const f=s%2?-.53:.5,src=pos.slice();for(let i=0;i<n;i++){if(!mask(i)||!nb[i].size)continue;for(let c=0;c<3;c++){let m=0;nb[i].forEach(j=>m+=src[j*3+c]);pos[i*3+c]=src[i*3+c]+f*(m/nb[i].size-src[i*3+c])}}}
}

function subdivide(m){ // one level of Loop subdivision, carrying skin weights
  const {pos,idx,si,sw}=m,n=pos.length/3,E=new Map(),nb=Array.from({length:n},()=>new Set());
  const key=(a,b)=>a<b?a*1e6+b:b*1e6+a;
  for(let i=0;i<idx.length;i+=3)for(let k=0;k<3;k++){const a=idx[i+k],b=idx[i+(k+1)%3],c=idx[i+(k+2)%3];nb[a].add(b);nb[b].add(a);
    let e=E.get(key(a,b));if(!e)E.set(key(a,b),e={a,b,o:[]});e.o.push(c)}
  const N=n+E.size,P=new Float32Array(N*3),SI=new Uint8Array(N*4),SW=new Uint8Array(N*4);
  for(let i=0;i<n;i++){const k=nb[i].size,be=k>3?3/(8*k):3/16;
    for(let c=0;c<3;c++){let t=0;nb[i].forEach(j=>t+=pos[j*3+c]);P[i*3+c]=k?(1-k*be)*pos[i*3+c]+be*t:pos[i*3+c]}}
  SI.set(si);SW.set(sw);let v=n;
  for(const e of E.values()){e.v=v;const {a,b,o}=e;
    for(let c=0;c<3;c++)P[v*3+c]=o.length>1?.375*(pos[a*3+c]+pos[b*3+c])+.125*(pos[o[0]*3+c]+pos[o[1]*3+c]):.5*(pos[a*3+c]+pos[b*3+c]);
    const w=new Map();for(const q of [a,b])for(let c=0;c<4;c++)if(sw[q*4+c])w.set(si[q*4+c],(w.get(si[q*4+c])||0)+sw[q*4+c]/2);
    const top=[...w].sort((x,y)=>y[1]-x[1]).slice(0,4),tot=top.reduce((x,y)=>x+y[1],0);
    top.forEach(([bn,x],c)=>{SI[v*4+c]=bn;SW[v*4+c]=Math.round(255*x/tot)});v++}
  const I=new Uint32Array(idx.length*4);let q=0;
  for(let i=0;i<idx.length;i+=3){const a=idx[i],b=idx[i+1],c=idx[i+2],ab=E.get(key(a,b)).v,bc=E.get(key(b,c)).v,ca=E.get(key(c,a)).v;
    I.set([a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca],q);q+=12}
  return {pos:P,idx:I,si:SI,sw:SW}}

export function buildBody(data,sex){
  const fem=sex==='f';
  const raw=dec(data.pos,Int16Array),M=subdivide({pos:Float32Array.from(raw),idx:dec(data.tri,Uint16Array),si:dec(data.si,Uint8Array),sw:dec(data.sw,Uint8Array)}),n=M.pos.length/3,{idx,si,sw}=M;
  const S=.1,pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=M.pos[i]/2000*S;
  const names=data.bones.map(b=>b.n),H=data.bones.map(b=>V(...b.h).multiplyScalar(S)),Tl=data.bones.map(b=>V(...b.t).multiplyScalar(S));
  const B=Object.fromEntries(names.map((q,i)=>[q,i]));
  const dom=i=>{let m=0,k=0;for(let c=0;c<4;c++)if(sw[i*4+c]>m){m=sw[i*4+c];k=si[i*4+c]}return names[k]};
  const D=Array.from({length:n},(_,i)=>dom(i));
  const floor=Math.min(...Array.from({length:n},(_,i)=>pos[i*3+1]));

  // sneakers: reshape each foot (toes included) into a smooth shoe
  const isFoot=new Uint8Array(n);
  for(const s of 'lr'){
    const ankle=H[B['foot_'+s]],set=[];
    for(let i=0;i<n;i++){const d=D[i];if((d==='foot_'+s||d==='ball_'+s||(d==='calf_'+s&&pos[i*3+1]<ankle.y+.015)))set.push(i)}
    let z0=1e9,z1=-1e9;set.forEach(i=>{z0=Math.min(z0,pos[i*3+2]);z1=Math.max(z1,pos[i*3+2])});
    const N=14,sl=Array.from({length:N},()=>({x0:1e9,x1:-1e9,y1:-1e9}));
    const si_=z=>Math.max(0,Math.min(N-1,Math.floor((z-z0)/(z1-z0+1e-6)*N)));
    set.forEach(i=>{const a=sl[si_(pos[i*3+2])];a.x0=Math.min(a.x0,pos[i*3]);a.x1=Math.max(a.x1,pos[i*3]);a.y1=Math.max(a.y1,Math.min(pos[i*3+1],ankle.y+.02))});
    const sm=k=>sl.map((a,j)=>(sl[Math.max(0,j-1)][k]+2*a[k]+sl[Math.min(N-1,j+1)][k])/4),x0=sm('x0'),x1=sm('x1'),y1=sm('y1');
    const at=(arr,z)=>{const f=Math.max(0,Math.min(N-1.001,(z-z0)/(z1-z0)*N-.5)),j=Math.floor(f);return arr[j]+(arr[j+1]-arr[j])*(f-j)};
    set.forEach(i=>{isFoot[i]=1;const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];
      const cx=(at(x0,z)+at(x1,z))/2,w=(at(x1,z)-at(x0,z))/2+.007,top=at(y1,z)+.008,cy=floor+(top-floor)*.46,h=(top-floor)*.56;
      let a=(x-cx)/w,b=(y-cy)/h;const r=Math.pow(Math.abs(a)**3.2+Math.abs(b)**3.2,1/3.2)||1;
      const t=y>ankle.y-.005?0:1;a/=r;b/=r;
      pos[i*3]=x+(cx+a*w-x)*t;pos[i*3+1]=Math.max(floor,y+(cy+b*h-y)*t);
      if(z>z1-.02)pos[i*3+2]=z1-.02+(z-(z1-.02))*.8+.004});
  }
  taubin(pos,idx,i=>isFoot[i],10);
  if(!fem){const ey=(data.eyes[0][1]+data.eyes[1][1])/2*S,hz=H[B.head].z,sm=THREE.MathUtils.smoothstep;
    for(let i=0;i<n;i++){if(!/head|neck/.test(D[i]))continue;const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];
      const jaw=sm(y,ey-.135,ey-.108)*(1-sm(y,ey-.078,ey-.045))*sm(z,hz-.012,hz+.025);
      pos[i*3]=x*(1+.055*jaw);pos[i*3+2]=z+.002*jaw*(1-sm(Math.abs(x),.012,.035))}
    // open the eyes a little: spread the lids apart
    for(const c of data.eyes){const cx=c[0]*S,cy=c[1]*S;for(let i=0;i<n;i++){const x=pos[i*3],y=pos[i*3+1];if(!/head/.test(D[i])||pos[i*3+2]<c[2]*S)continue;
      const r=Math.hypot((x-cx)/.021,(y-cy)/.014);if(r<1)pos[i*3+1]=y+(y-cy)*.42*(1-r*r)}}}


  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  geo.setIndex(new THREE.BufferAttribute(idx,1));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(Array.from(si),4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Array.from(sw,v=>v/255),4));
  geo.computeVertexNormals();

  // landmarks in the rest pose
  const eyeL=V(...data.eyes[0]).multiplyScalar(S),eyeR=V(...data.eyes[1]).multiplyScalar(S),eye=eyeL.clone().add(eyeR).multiplyScalar(.5);
  const hip=H[B.thigh_l].y,knee=H[B.calf_l].y,ankle=H[B.foot_l].y,waist=hip+.115;
  let top=-1e9,front=-1e9;for(let i=0;i<n;i++){top=Math.max(top,pos[i*3+1]);if(Math.abs(pos[i*3+1]-eye.y)<.02)front=Math.max(front,pos[i*3+2])}
  // lips / chin: measured from the profile
  const prof=y=>{let m=-1e9;for(let i=0;i<n;i++)if(Math.abs(pos[i*3])<.006&&Math.abs(pos[i*3+1]-y)<.004)m=Math.max(m,pos[i*3+2]);return m};
  const mouthY=eye.y-.068,chinY=eye.y-.115;

  // per-vertex region attributes: 0 skin, 1 shorts, 2 shoe, 3 tank
  const reg=new Float32Array(n),leg=/^(pelvis|thigh|calf|spine_01)/,torso=/^(pelvis|spine|clavicle|thigh)/;
  for(let i=0;i<n;i++){const y=pos[i*3+1],d=D[i];
    if(isFoot[i])reg[i]=2;else if(leg.test(d))reg[i]=1}
  geo.setAttribute('reg',new THREE.BufferAttribute(reg,1));
  // how far down the arm each vertex is: 0 torso, 0-1 upper arm, 1-2 forearm
  const armT=new Float32Array(n);
  for(let i=0;i<n;i++){const d=D[i],sd=d.slice(-2),seg=(a,c)=>{const p=H[B[a]],v=H[B[c]].clone().sub(p);return Math.min(.98,Math.max(.02,V(pos[i*3],pos[i*3+1],pos[i*3+2]).sub(p).dot(v)/v.lengthSq()))};
    if(d.startsWith('upperarm'))armT[i]=seg(d,'lowerarm'+sd);else if(d.startsWith('lowerarm'))armT[i]=1+seg(d,'hand'+sd);else if(/^(hand|thumb|index|middle|ring|pinky)/.test(d))armT[i]=2.2}
  geo.setAttribute('armT',new THREE.BufferAttribute(armT,1));
  // muscle group per vertex, from the bone it follows and which side it faces
  const mus=new Float32Array(n),nor0=geo.attributes.normal;
  for(let i=0;i<n;i++){const d=D[i],x=pos[i*3],y=pos[i*3+1],nz=nor0.getZ(i),nx=nor0.getX(i),sd=d.endsWith('_l')?1:-1,base=d.replace(/_[lr]$/,'');
    const along=(a,b)=>{const p=H[B[a]],q=H[B[b]],v=q.clone().sub(p);return V(x,y,pos[i*3+2]).sub(p).dot(v)/v.lengthSq()};
    let m=0;const sh=H[B.upperarm_l].y;
    if(base==='upperarm'){m=along(d,d.replace('upperarm','lowerarm'))<.3?2:(nz>0?3:4)}
    else if(base==='clavicle'){m=Math.abs(x)>.14?2:(nz>0?1:8)}
    else if(base==='lowerarm')m=5;
    else if(base==='neck_01')m=nz<0?8:0;
    else if(base==='spine_03'){m=nz>0?(y>sh-.17?1:6):(y>sh-.06?8:9);if(Math.abs(x)>.17&&y>sh-.09)m=2}
    else if(base==='spine_02'){m=nz>.35?6:(nz>-.2?7:9)}
    else if(base==='spine_01'){m=nz>.35?6:(nz>-.2?7:10)}
    else if(base==='pelvis'){m=nz<0?11:(y>hip+.03?6:12)}
    else if(base==='thigh'){m=nz<-.15?(y>hip-.09?11:14):(nx*sd<-.55?13:12)}
    else if(base==='calf'&&nz<0)m=15;
    mus[i]=m}
  geo.setAttribute('mus',new THREE.BufferAttribute(mus,1));

  const U={femK:{value:fem?1:0},shY:{value:H[B.upperarm_l].y},topKind:{value:fem?1:0},topC:{value:new THREE.Color('#101114')},shortC:{value:new THREE.Color('#101114')},trimC:{value:new THREE.Color('#b9e61a')},shoeC:{value:new THREE.Color('#bcbfbc')},hemY:{value:knee+.115},bandA:{value:0},wristA:{value:0},scalp:{value:1},hairK:{value:1},curl:{value:0},irisA:{value:new THREE.Color('#3a1d0a')},irisB:{value:new THREE.Color('#1a0c05')},skinC:{value:new THREE.Color(.52,.27,.165)},hairC:{value:new THREE.Color(.018,.011,.007)},beardA:{value:fem?0:1},mw:{value:new Float32Array(16)},eye:{value:eye},eyeL:{value:eyeL},eyeR:{value:eyeR},mouthY:{value:mouthY},chinY:{value:chinY},floorY:{value:floor},ankleY:{value:ankle},waistY:{value:waist},kneeY:{value:knee},
    headZ:{value:H[B.head].z},faceZ:{value:front},muscle:{value:new Float32Array(16)}};
  const mat=new THREE.MeshPhysicalMaterial({roughness:.56,sheen:.35,sheenColor:new THREE.Color('#ff9e7a'),sheenRoughness:.5,clearcoat:.08,clearcoatRoughness:.45});
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader='attribute float reg,mus,armT;uniform float mw[16];varying float vReg,vM,vArm;varying vec3 vRest;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvReg=reg;vArm=armT;vRest=position;vM=mw[int(mus+.5)];');
    sh.fragmentShader=`varying float vReg,vM,vArm;uniform vec3 skinC,hairC,topC,shortC,trimC,shoeC;uniform float femK,beardA,topKind,shY,hemY,bandA,wristA,scalp;varying vec3 vRest;uniform vec3 eye,eyeL,eyeR;uniform float mouthY,chinY,floorY,ankleY,waistY,kneeY,headZ,faceZ;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y);float b=mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y);return mix(a,b,f.z);}
`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{vec3 p=vRest;float x=p.x,y=p.y,z=p.z,ax=abs(x);
 vec3 skin=skinC*(0.93+0.14*noise(p*90.))*(0.97+0.06*noise(p*420.));
 vec3 col=skin;
 float face=step(headZ+.02,z);
 float abz=step(0.03,z)*(1.-smoothstep(.06,.085,ax))*smoothstep(waistY-.01,waistY+.03,y)*(1.-smoothstep(waistY+.16,waistY+.2,y));
 float grv=max(1.-smoothstep(.002,.008,ax),(1.-smoothstep(.003,.011,abs(fract((y-waistY)/.058)-.5)*.058))*(1.-smoothstep(.045,.07,ax)));
 col*=1.-.16*abz*grv;
 // lips
 float lip=(1.-smoothstep(.7,1.15,length(vec2(x/.025,(y-mouthY)/.0085))))*face;
 col=mix(col,mix(skin*vec3(.84,.54,.53),vec3(.42,.16,.14),femK>.5?.7:.22),lip*.85);
 col*=1.-0.35*lip*(1.-smoothstep(.0004,.0016,abs(y-mouthY)));
 // short boxed beard + moustache with a clean cheek line
 float jawTop=mix(mouthY-.006,eye.y-.04,smoothstep(.026,.07,ax));
 jawTop+=.004*(noise(p*450.)-.5);
 float beard=smoothstep(jawTop+.008,jawTop-.01,y)*smoothstep(chinY-.03,chinY-.012,y)*smoothstep(headZ-.008,headZ+.012,z)*(1.-lip);
 float must=(1.-smoothstep(.8,1.15,length(vec2(x/.031,(y-(mouthY+.0138-.006*smoothstep(.014,.03,ax)))/.0062))))*face*(1.-lip);
 float burn=smoothstep(.062,.068,ax)*(1.-smoothstep(.071,.074,ax))*(1.-smoothstep(headZ+.012,headZ+.026,z))*smoothstep(headZ-.006,headZ+.006,z)*smoothstep(eye.y-.065,eye.y-.045,y)*(1.-smoothstep(eye.y+.01,eye.y+.03,y));
 float st=max(max(beard,must*.92),.75*burn)*beardA;
 float grain=.65*noise(p*vec3(620.,330.,620.))+.35*noise(p*vec3(1250.,800.,1250.));
 float g2=noise(p*vec3(950.,520.,950.)+3.);
 vec3 bc=hairC*vec3(.82,.88,.95)*(.34+.14*noise(p*vec3(300.,170.,300.)+7.)+.16*g2*g2);
 float dens=clamp(st,0.,1.);
 col=mix(col,bc,dens*clamp(.86+.18*(grain-.5)*2.+.08*dens,0.,.97));
 // shade under the cheekbone and along the jaw
 col*=1.-.13*face*(1.-st)*(1.-smoothstep(.5,1.4,length(vec2((ax-.052)/.02,(y-(eye.y-.045))/.014))))*(1.-femK);
// brows
 float t=clamp((ax-.01)/.05,0.,1.);
 float by=eye.y+.0158+.0052*sin(t*2.1)-.0015*t;
 float bw=(femK>.5?.0038:.0054)*(1.-.55*t*t);
 float strand=noise(vec3((x*sign(x)-y*1.6)*1500.,(y+ax*.35)*420.,z*300.));
 float brow=smoothstep(.005,.018,ax)*(1.-smoothstep(.046,.066,ax))*(1.-smoothstep(.45,1.4,abs(y-by)/bw+(strand-.5)*.7))*face;
 col=mix(col,hairC*.32,brow*(.74+.26*smoothstep(.25,.75,strand)));
 col*=1.-.12*(1.-smoothstep(.6,1.5,length(vec2((ax-abs(eyeL.x))/.018,(y-(eye.y+.006))/.007))))*face;
// lash line
 float lx=(ax-abs(eyeL.x))/.017, ly=(y-(eye.y+.0065-0.004*lx*lx))/.0019;
 col=mix(col,vec3(.05,.03,.02),(1.-smoothstep(.6,1.2,length(vec2(lx,ly))))*face*.85);
 // hair hairline: high forehead, short faded sides
 float front=smoothstep(headZ-.03,faceZ-.015,z);
 float line=mix(eye.y-.035,eye.y+.062,front); line=mix(line,eye.y+.005,(1.-front)*smoothstep(.05,.075,ax)*step(headZ-.04,z));
 float hair=smoothstep(line-.003,line+.006,y)*smoothstep(headZ-.09,headZ-.07,z+y*.0)*step(eye.y-.04,y);
 col=mix(col,hairC*(0.8+1.4*noise(p*vec3(800.,300.,800.))),hair*scalp);
 // body hair: light on chest and forearms
 float chest=(1.-smoothstep(.6,1.25,length(vec2(x/.11,(y-(waistY+.28))/.085))))*step(0.04,z);
 col=mix(col,vec3(.09,.05,.03),chest*.34*beardA*step(.66,noise(p*vec3(900.,420.,900.))));
 float cloth=.85+.3*noise(p*600.);
 if(vReg<1.5&&topKind>.5){
   bool arm=vArm>(topKind<2.5?.16:.005), on=false;
   if(topKind<1.5) on=!arm&&ax<.17&&y>waistY+.2&&y<waistY+.375-1.4*max(0.,.055-ax)*step(0.,z);
   else { float neck=shY+.045-.09*max(0.,1.-ax/.075)*step(0.,z);
     on=!arm&&y>waistY-.015&&y<neck&&ax<.21;
     if(topKind<2.5) on=on&&!(ax>.125&&y>shY-.085)&&!(ax<.055&&y>shY-.045);
     if(topKind>2.5&&arm) on=vArm<(topKind<3.5?.55:1.9)&&y<shY+.07; }
   if(on){col=topC*cloth; if(topKind<1.5&&y<waistY+.22)col=trimC; if(topKind>1.5&&!arm&&y<waistY+.006)col=trimC; if(topKind>2.5&&arm&&vArm>(topKind<3.5?.5:1.84))col=trimC;} }
 if(vReg>.5&&vReg<1.5&&y<waistY&&y>hemY){
   col=shortC*cloth;
   if(y<hemY+.017||y>waistY-.028) col=trimC;
   if(abs(z)<.009&&ax>.13&&y<waistY-.05) col=trimC; }
 if(vReg>1.5){ col=shoeC*(.92+.12*noise(p*500.));
   if(y<floorY+.028) col=vec3(.80,.81,.78);
   if(y>floorY+.028&&y<floorY+.037) col=trimC;
   if(y>ankleY-.008) col=vec3(.03,.032,.036); }
 if(wristA>.5&&vArm>1.84&&vArm<1.975) col=trimC*cloth;
 if(bandA>.5&&vReg<.5&&y>eye.y+.04&&y<eye.y+.064&&ax<.13) col=trimC*cloth;
 float prim=smoothstep(.5,.6,vM),on=smoothstep(0.,.12,vM);diffuseColor.rgb=mix(col,mix(vec3(1.,.46,.0),vec3(1.,.035,.02),prim),on*mix(.34+.5*vM,.5+.3*vM,prim));}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(vec3(.12,.05,.0),vec3(.36,.012,.0),smoothstep(.5,.6,vM))*clamp(vM,0.,1.);')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(vReg>1.5||(vReg>.5&&vRest.y<waistY&&vRest.y>hemY))roughnessFactor=.8;\n{vec3 q=vRest;float jt=mix(mouthY-.006,eye.y-.04,smoothstep(.026,.07,abs(q.x)));if(q.z>headZ-.008&&q.y<jt&&q.y>chinY-.03&&femK<.5)roughnessFactor=.92;}');
  };

  // skeleton (bones keep identity rest rotation)
  const bones=names.map(q=>{const b=new THREE.Bone();b.name=q;return b});
  data.bones.forEach((b,i)=>{if(b.p<0){bones[i].position.copy(H[i])}else{bones[i].position.copy(H[i]).sub(H[b.p]);bones[b.p].add(bones[i])}});
  const mesh=new THREE.SkinnedMesh(geo,mat);mesh.add(bones[0]);mesh.bind(new THREE.Skeleton(bones));mesh.normalizeSkinWeights();mesh.castShadow=true;mesh.receiveShadow=false;mesh.frustumCulled=false;

  // eyes: one glossy ball each, iris painted by direction
  const head=bones[B.head];
  const em=new THREE.MeshPhysicalMaterial({roughness:.12,clearcoat:1,clearcoatRoughness:.05});
  em.onBeforeCompile=sh=>{sh.uniforms.irisA=U.irisA;sh.uniforms.irisB=U.irisB;sh.vertexShader='varying vec3 vD;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvD=normalize(position);');
    sh.fragmentShader='uniform vec3 irisA,irisB;varying vec3 vD;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float r=length(vD.xy)/max(vD.z,.0)*1.0; if(vD.z<=0.)r=9.;
      vec3 c=vec3(.52,.47,.44)*(1.-.4*smoothstep(.3,.75,abs(vD.y)));
      vec3 ir=mix(irisA,irisB,smoothstep(.22,.56,r))*1.25;
      c=mix(c,ir,1.-smoothstep(.57,.615,r));c*=1.-.6*smoothstep(.5,.57,r)*(1.-smoothstep(.6,.66,r));c=mix(c,vec3(.004),1.-smoothstep(.22,.25,r));c=mix(c,vec3(1.),1.-smoothstep(.055,.085,length(vD.xy-vec2(.11,.14))));
      diffuseColor.rgb=c;`)};
  for(const e of [eyeL,eyeR]){const ball=new THREE.Mesh(new THREE.SphereGeometry(.0126,40,30),em);ball.position.copy(e).sub(H[B.head]);ball.position.z-=.0004;head.add(ball)}

  // short textured hair: a shell over the scalp that fades out at a clean hairline
  {const p=[],I=[],R=[],L=[],G=[],map=new Map(),nor=geo.attributes.normal,sm=THREE.MathUtils.smoothstep,hz=H[B.head].z;
   const line=(x,z)=>{const f=sm(z,hz-.03,front-.015),ax=Math.abs(x);let l=THREE.MathUtils.lerp(eye.y-.03,eye.y+.062+.008*sm(ax,.02,.05),f);
     if(z>hz-.04)l=THREE.MathUtils.lerp(l,eye.y+.012,(1-f)*sm(ax,.05,.075));return l};
   const d=i=>/head|neck/.test(D[i])?pos[i*3+1]-line(pos[i*3],pos[i*3+2]):-1;
   const add=i=>{if(!map.has(i)){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];
       const up=sm(y,eye.y+.045,top-.012),fr=sm(z,hz-.01,front-.02),e=sm(d(i),0,.022);
       const t=.0012+e*(.002+.009*up+.009*up*fr),j=.0011*Math.sin(x*520+z*130)*up;
       map.set(i,p.length/3);L.push(d(i));G.push(nor.getX(i)*t*.6,nor.getY(i)*t+e*.008*up*fr,nor.getZ(i)*t*.6);R.push(x,y,z);
       p.push(x+nor.getX(i)*(t*.55+j)-H[B.head].x,y+nor.getY(i)*t+e*.008*up*fr+j-H[B.head].y,z+nor.getZ(i)*(t*.55)-H[B.head].z)}return map.get(i)};
   for(let i=0;i<idx.length;i+=3){const a=idx[i],b=idx[i+1],c=idx[i+2];if(Math.max(d(a),d(b),d(c))>0&&Math.min(d(a),d(b),d(c))>-.04)I.push(add(a),add(b),add(c))}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('edge',new THREE.Float32BufferAttribute(L,1));g.setAttribute('rest',new THREE.Float32BufferAttribute(R,3));g.setAttribute('grow',new THREE.Float32BufferAttribute(G,3));g.setIndex(I);g.computeVertexNormals();
   const hm=new THREE.MeshPhysicalMaterial({color:'#24140b',roughness:.55,sheen:.6,sheenColor:new THREE.Color('#9a6a44'),side:THREE.DoubleSide});
   hm.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{hairK:U.hairK,curl:U.curl,bandA:U.bandA,trimC:U.trimC,bandY:{value:eye.y}});sh.vertexShader='attribute vec3 grow;uniform float hairK,curl;attribute float edge;attribute vec3 rest;varying float vE;varying vec3 vR;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvE=edge;vR=rest;\ntransformed+=grow*(hairK-1.)+curl*.0065*vec3(sin(rest.y*420.+rest.z*310.),sin(rest.x*390.+rest.z*270.),sin(rest.x*350.+rest.y*300.))*step(.006,edge);');
     sh.fragmentShader=`uniform float bandA,bandY;uniform vec3 trimC;varying float vE;varying vec3 vR;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       float s=h2(floor(vec2(vR.x*1100.+sin(vR.z*90.)*3.,vR.z*180.+vR.y*160.)));
       if(vE<.0005+.004*h2(floor(vR.xz*1400.)))discard;
       float st2=h2(floor(vec2(vR.x*420.+sin(vR.z*55.)*2.,vR.y*60.)));diffuseColor.rgb*=(.6+.65*s)*(.78+.55*st2);
      float side=smoothstep(.045,.068,abs(vR.x))*(1.-smoothstep(bandY+.028,bandY+.062,vR.y));if(h2(floor(vR.xz*2600.+vR.y*1900.))<side*.62)discard;if(bandA>.5&&vR.y>bandY+.04&&vR.y<bandY+.064)diffuseColor.rgb=trimC;`)};
   const h=new THREE.Mesh(g,hm);h.castShadow=true;head.add(h);U.hairM=hm;U.hairMesh=h;
   {const tail=new THREE.CatmullRomCurve3([V(0,eye.y+.07,H[B.head].z-.07),V(0,eye.y+.085,H[B.head].z-.13),V(0,eye.y-.02,H[B.head].z-.165),V(0,eye.y-.15,H[B.head].z-.13)].map(v=>v.sub(H[B.head])));
     const tg=new THREE.TubeGeometry(tail,24,.03,12,false),tp=tg.attributes.position,c=V();
     for(let i=0;i<=24;i++){tail.getPointAt(i/24,c);const k=i/24,sc=(.55+1.1*Math.sin(Math.PI*Math.min(1,k*.9+.05)))*(1-.75*k*k);for(let j=0;j<=12;j++){const q=i*13+j;tp.setXYZ(q,c.x+(tp.getX(q)-c.x)*sc*1.25,c.y+(tp.getY(q)-c.y)*sc,c.z+(tp.getZ(q)-c.z)*sc)}}
     tg.computeVertexNormals();const pm=new THREE.MeshPhysicalMaterial({color:'#24140b',roughness:.5,sheen:.6,sheenColor:new THREE.Color('#9a6a44')});const t=new THREE.Mesh(tg,pm);t.castShadow=true;head.add(t);U.tailM=pm;U.tail=t;const bn=new THREE.Mesh(new THREE.SphereGeometry(.045,20,16),pm);bn.position.set(0,eye.y+.085,H[B.head].z-.105).sub(H[B.head]);bn.castShadow=true;head.add(bn);U.bun=bn}}

  // a few real surface points, used to rest the body on the floor
  const sample=[];for(let i=0;i<n;i+=23)sample.push(i);
  return {mesh,bones,B,names,H,data,geo,sample,U,floor,top};
}
