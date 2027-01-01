// SWEAT 3D coach. Bundled with three.js into ../coach3d.js (see src/README.md).
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {buildBody} from './body.js';
import {ROOMS} from './rooms.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q0=new THREE.Quaternion(),RAD=Math.PI/180;
const lerp=(a,b,u)=>a+(b-a)*u;
let R,S,cam,env,app,floorG,ringG,shadowG,gear={},bodies={},W=0,Hh=0;

function init(){
  if(R)return;
  R=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
  S=new THREE.Scene();S.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.38;
  const key=new THREE.DirectionalLight('#ffe6cc',2.5);key.position.set(2,3.5,2.5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-2,right:2,top:2.8,bottom:-1.5});key.shadow.bias=-.0003;key.shadow.normalBias=.015;S.add(key);
  const rim=new THREE.DirectionalLight('#d6fb41',.9);rim.position.set(-2.5,2,-2.5);S.add(rim);
  const rim2=new THREE.DirectionalLight('#9dc0ff',.9);rim2.position.set(2.5,1.5,-2);S.add(rim2);
  const fill=new THREE.DirectionalLight('#ffffff',.45);fill.position.set(0,1,3);S.add(fill);
  // floor: a soft round stage that fades into the background
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),gr=g.createRadialGradient(128,128,10,128,128,128);
  gr.addColorStop(0,'rgba(58,62,66,1)');gr.addColorStop(.55,'rgba(40,43,47,.92)');gr.addColorStop(1,'rgba(20,22,24,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  floorG=new THREE.Mesh(new THREE.CircleGeometry(2.4,48),new THREE.MeshStandardMaterial({map:tex,transparent:true,roughness:.85}));floorG.rotation.x=-Math.PI/2;floorG.receiveShadow=true;floorG.position.y=-.002;S.add(floorG);
  ringG=new THREE.Mesh(new THREE.RingGeometry(1.28,1.295,96),new THREE.MeshBasicMaterial({color:'#d6fb41',transparent:true,opacity:.28}));ringG.rotation.x=-Math.PI/2;ringG.position.y=.001;S.add(ringG);
  // in a painted room only his shadow falls on the floor
  shadowG=new THREE.Mesh(new THREE.CircleGeometry(2.4,48),new THREE.ShadowMaterial({opacity:.38}));shadowG.rotation.x=-Math.PI/2;shadowG.receiveShadow=true;shadowG.position.y=-.001;S.add(shadowG);
  cam=new THREE.PerspectiveCamera(28,1,.05,60);
}
function body(sex){
  if(!bodies[sex]){const b=buildBody(window.COACH_BODY[sex],sex);b.K=(b.H[b.B.thigh_l].y-b.floor)/(app.LEN.th+app.LEN.sh+4);b.mesh.visible=false;S.add(b.mesh);bodies[sex]=b}
  return bodies[sex]}

/* ---------------- posing ---------------- */
function poser(b){
  const {bones,B,names,H,data,mesh,geo,sample,floor,K}=b,Q={};
  const len=(a,c)=>H[B[c]].distanceTo(H[B[a]]);
  const restDir=(a,c)=>H[B[c]].clone().sub(H[B[a]]).normalize();
  const par=n=>data.bones[B[n]].p;
  const setWorld=(n,q)=>{const p=par(n);Q[n]=q.clone();const pq=p<0?Q0:(Q[names[p]]||Q0);bones[B[n]].quaternion.copy(pq).invert().multiply(q)};
  const inherit=n=>{const p=par(n);Q[n]=(Q[names[p]]||Q0).clone();bones[B[n]].quaternion.identity()};
  const aim=(n,child,dir,carry)=>{const r=restDir(n,child).applyQuaternion(carry);setWorld(n,new THREE.Quaternion().setFromUnitVectors(r,dir.clone().normalize()).multiply(carry))};
  const basis=(up,fr)=>{const y=up.clone().normalize(),x=V().crossVectors(y,fr).normalize(),z=V().crossVectors(x,y);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))};
  const joint=n=>{mesh.updateMatrixWorld(true);return bones[B[n]].getWorldPosition(V())};
  // two-bone reach: returns [upper direction, lower direction]
  const reach=(from,to,l1,l2,pole)=>{const d=to.clone().sub(from),L=THREE.MathUtils.clamp(d.length(),Math.abs(l1-l2)+.01,l1+l2-.004);d.normalize();
    const a=Math.acos(THREE.MathUtils.clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1)),side=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
    const u=d.clone().multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a)),el=from.clone().addScaledVector(u,l1);
    return [u,from.clone().addScaledVector(d,L).sub(el).normalize()]};
  /* p: {up,fr,hip:Vector3,headTilt,arms:[{u,f}|{to,pole},..],legs:[{u,f,foot}|{to,pole,foot}],hands:[dir|null], ground:number|null} */
  return function apply(p){
    for(const k in Q)delete Q[k];
    const T=basis(p.up,p.fr),pel=H[B.pelvis],mid=H[B.thigh_l].clone().add(H[B.thigh_r]).multiplyScalar(.5);
    const root=bones[B.Root];root.position.copy(H[B.Root]);bones[B.pelvis].position.copy(pel).sub(H[B.Root]);
    setWorld('Root',Q0);setWorld('pelvis',T);
    const curl=p.curl||0,side=V().crossVectors(p.up,p.fr).normalize();
    const bend=new THREE.Quaternion().setFromAxisAngle(side,curl);
    for(const s of ['spine_01','spine_02','spine_03'])setWorld(s,new THREE.Quaternion().setFromAxisAngle(side,curl*(s==='spine_01'?.25:s==='spine_02'?.65:1)).multiply(T));
    const Tc=bend.clone().multiply(T);
    for(const s of ['clavicle_l','clavicle_r'])inherit(s);
    setWorld('neck_01',new THREE.Quaternion().setFromAxisAngle(side,p.headTilt||0).multiply(Tc));inherit('head');
    root.position.add(p.hip.clone().sub(mid.clone().sub(pel).applyQuaternion(T).add(pel)));
    ['l','r'].forEach((s,i)=>{
      let a=p.arms[i],l=p.legs[i];
      if(p.behindHead){const sg=i?-1:1,frC=p.fr.clone().applyQuaternion(bend),upC=p.up.clone().applyQuaternion(bend);
        a={to:joint('head').addScaledVector(side,(side.x<0?-sg:sg)*.075).addScaledVector(frC,-.09).addScaledVector(upC,.06),pole:V(sg,0,0).addScaledVector(frC,.7)}}
      if(a.to){const from=joint('upperarm_'+s),[u,f]=reach(from,a.to,len('upperarm_'+s,'lowerarm_'+s),len('lowerarm_'+s,'hand_'+s),a.pole);a={u,f}}
      aim('upperarm_'+s,'lowerarm_'+s,a.u,Tc);aim('lowerarm_'+s,'hand_'+s,a.f,Q['upperarm_'+s]);
      const hd=p.hands&&p.hands[i];
      const hf=H[B['middle_01_'+s]].clone().sub(H[B['hand_'+s]]).normalize(),across=H[B['index_01_'+s]].clone().sub(H[B['pinky_01_'+s]]).normalize();
      const palm=V().crossVectors(across,hf).normalize();if(H[B['thumb_02_'+s]].clone().sub(H[B['hand_'+s]]).dot(palm)<0)palm.negate();
      let onFloor=false;
      if(hd)onFloor=Math.abs(hd.y)<.2;
      if(onFloor){const rest=basis(hf,palm),want=basis(V(hd.x,0,hd.z).normalize(),V(0,-1,0));setWorld('hand_'+s,want.multiply(rest.invert()))}
      else if(hd)aim('hand_'+s,'middle_01_'+s,hd,Q['lowerarm_'+s]);else inherit('hand_'+s);
      // fingers: wrapped round a weight, flat on the floor, otherwise softly curled
      const axis=V().crossVectors(hf,palm).normalize(),curlF=onFloor?.03:p.grip?1.05:.34;
      for(const fg of ['index','middle','ring','pinky','thumb']){let sum=0;const k=fg==='thumb'?(onFloor?0:p.grip?.4:.14):curlF*(fg==='pinky'?1.15:fg==='index'?.85:1);
        ['01','02','03'].forEach((j,n)=>{const nm=fg+'_'+j+'_'+s;sum+=k*[.75,1,.8][n];setWorld(nm,Q['hand_'+s].clone().multiply(new THREE.Quaternion().setFromAxisAngle(axis,sum)))})}
      if(l.to){const from=joint('thigh_'+s),[u,f]=reach(from,l.to,len('thigh_'+s,'calf_'+s),len('calf_'+s,'foot_'+s),l.pole);l={u,f,foot:l.foot}}
      aim('thigh_'+s,'calf_'+s,l.u,T);aim('calf_'+s,'foot_'+s,l.f,Q['thigh_'+s]);
      if(l.foot)setWorld('foot_'+s,l.foot);else inherit('foot_'+s);inherit('ball_'+s);
    });
    mesh.updateMatrixWorld(true);
    // rest the lowest real surface point on the floor (or keep a jump's height)
    if(p.ground!=null){let low=1e9;const v=V();for(const i of sample){v.fromBufferAttribute(geo.attributes.position,i);mesh.applyBoneTransform(i,v);low=Math.min(low,v.y)}
      root.position.y+=p.ground-low;mesh.updateMatrixWorld(true)}
    return {joint};
  };
}

/* ---------------- turning the app's drawings into 3D poses ---------------- */
const footQ=(z,y)=>new THREE.Quaternion().setFromUnitVectors(V(0,0,1),V(0,y,z).normalize());
const MACHINE=new Set(['seat','lowseat','press','pbench','ibench','cable','hyper','rower']);
// drawing coordinates: x forward, y down, floor at 178
const WIDE={chestpress:[.27,.75],shoulderm:[.33,.9],latpull:[.36,.7],incline:[.29,.7],bench:[.3,.6],pushup:[.27,.4],facepull:[.13,1],press:[.27,.7],row:[.22,.25],dbbench:[.3,.6]};
function fromDrawing(b,J,sc,pat){
  const K=b.K,P=(p,lat=0)=>V(lat,(178-p[1])*K,(p[0]-120)*K);
  const up=V(0,-J.d[1],J.d[0]),fr=V(0,-J.fr[1],J.fr[0]),hip=P(J.H);
  const hz=1-Math.abs(up.y),hipW=Math.abs(b.H[b.B.thigh_l].x),shW=Math.abs(b.H[b.B.upperarm_l].x);
  const p={up,fr,hip,headTilt:(fr.y<0?-.35:.14)*hz,arms:[],legs:[],hands:[],grip:false};
  const S0=P(J.S),touches=[];
  [['l',J.A,J.L,1],['r',J.B,J.R,-1]].forEach(([s,A,L,sg])=>{
    const W=P(A[1]),E=P(A[0]),S1=S0.clone();S1.x=sg*shW;
    const armIK=A[1][1]>168||sc==='bar'||sc==='bike'||sc==='dipb'||MACHINE.has(sc);
    if(A[0][1]>158&&A[1][1]>170){ // resting on the forearm: elbow under the shoulder, forearm along the floor
      const ua=b.H[b.B.lowerarm_l].distanceTo(b.H[b.B.upperarm_l]),sh=(178-J.S[1])*K,dz=(A[0][0]-J.S[0])*K,drop=Math.min(ua,Math.max(.02,sh-.045));
      const u=V(sg*.05,-drop,Math.sign(dz||1)*Math.sqrt(Math.max(0,ua*ua-drop*drop)));p.arms.push({u,f:V(-sg*.05,-.01,W.z>=E.z?1:-1)});p.hands.push(V(0,-.02,W.z>=E.z?1:-1))}
    else if(armIK){const to=W.clone();to.x=sg*(sc==='bar'?.33:sc==='bike'?.2:sc==='cable'?.13:shW*1.12);if(A[1][1]>168)to.y=.035;const wd=WIDE[pat];if(wd)to.x=sg*wd[0];
      to.z=W.z+(sc==='bike'?0:0);const pole=E.clone().sub(S0.clone().lerp(W,.5));pole.x=sg*.05;if(wd){pole.x=sg*wd[1]*.5;pole.y-=.12}if(pole.length()<.02)pole.set(sg*.2,0,-1);
      p.arms.push({to,pole});p.hands.push(A[1][1]>168&&!MACHINE.has(sc)?V(0,-.02,W.z>=S0.z-.25?1:-1):null)}
    else{const u=E.clone().sub(S0),f=W.clone().sub(E);u.x+=sg*.06;f.x-=sg*.012;p.arms.push({u,f});p.hands.push(null)}
    const H0=P(J.H),Kn=P(L[0]),An=P(L[1]),To=P(L[2]),legIK=L[1][1]>166||sc==='bike'||sc==='box'||MACHINE.has(sc);
    let toe=To.clone().sub(An);
    const flat=L[1][1]>166&&Math.abs(toe.y)<.05;
    const foot=flat?Q0.clone():footQ(toe.z,toe.y);
    if(legIK){const to=An.clone();to.x=sg*(hipW+.035);to.y=L[1][1]>172?.085:Math.max(.085,An.y);const pole=Kn.clone().sub(H0.clone().lerp(An,.5));pole.x=sg*.03;
      if(pole.length()<.02)pole.set(0,0,1);p.legs.push({to,pole,foot})}
    else{const u=Kn.clone().sub(H0),f=An.clone().sub(Kn);u.x+=sg*.05;f.x+=sg*.012;p.legs.push({u,f,foot})}
  });
  const low=Math.max(J.L[1][1],J.R[1][1],J.A[1][1],J.B[1][1],J.H[1]+8);
  p.ground=MACHINE.has(sc)&&sc!=='tread'&&sc!=='cable'||sc==='bike'||sc==='bar'||sc==='box'||sc==='bench'||sc==='lowb'||sc==='dipb'?null:low>=166?0:(178-low)*K;
  return p;
}

// Moves that open to the sides cannot be read from a side drawing: posed here. t = 0..1 across the move.
const D=(x,y,z)=>V(x,y,z).normalize();
const both=f=>[f(1),f(-1)];
const SPECIAL={
  // machines where the thigh stays put and only the shin travels
  legcurl:(b,t,p)=>{const a=lerp(4,112,t)*RAD;p.legs=both(s=>({u:D(s*.03,-.02,-1),f:D(s*.01,Math.sin(a),-Math.cos(a)),foot:null}));p.ground=null;return p},
  legext:(b,t,p)=>{const a=lerp(-12,80,t)*RAD;p.legs=both(s=>({u:D(s*.07,-.03,1),f:D(s*.01,-Math.cos(a),Math.sin(a)),foot:null}));return p},
  warrior1:(b,t,p)=>{const a=lerp(6,174,t)*RAD;p.arms=both(s=>({u:D(s*.13,-Math.cos(a),Math.sin(a)),f:D(s*.07,-Math.cos(a),Math.sin(a))}));p.hands=[null,null];return p},
  chair:(b,t,p)=>{p.arms=both(s=>({u:D(s*.16,.93,lerp(.1,.62,t)),f:D(s*.08,.93,lerp(.08,.6,t))}));p.hands=[null,null];return p},
  backsquat:(b,t,p)=>{const u=p.up,fr=p.fr;p.arms=both(s=>({u:V(s*.62,0,0).addScaledVector(u,-.72).addScaledVector(fr,-.34),f:V(-s*.04,0,0).addScaledVector(u,.95).addScaledVector(fr,.18)}));p.hands=[null,null];return p},
  downdog:(b,t)=>({up:D(0,-lerp(.5,.66,t),lerp(.87,.75,t)),fr:D(0,-lerp(.87,.75,t),-lerp(.5,.66,t)),hip:V(0,lerp(.74,.8,t),-.12),ground:0,headTilt:.1,
    arms:both(s=>({u:D(s*.08,-lerp(.8,.76,t),lerp(.6,.65,t)),f:D(0,-lerp(.8,.76,t),lerp(.6,.65,t))})),hands:both(()=>D(0,-.05,1)),
    legs:both(s=>({u:D(s*.03,-lerp(.88,.87,t),-lerp(.47,.5,t)),f:D(0,-lerp(.9,.88,t),-lerp(.43,.48,t)),foot:footQ(1,-lerp(.25,.05,t))}))}),
  forwardfold:(b,t)=>({up:D(0,lerp(.45,-.93,t),lerp(.9,.36,t)),fr:D(0,-lerp(.9,.36,t),lerp(.45,-.93,t)),hip:V(0,.88,-lerp(.04,.12,t)),ground:0,
    arms:both(s=>({u:D(s*.12,-1,.06),f:D(s*.04,-1,lerp(.25,.1,t))})),hands:[null,null],
    legs:both(s=>({u:D(s*.04,-1,.03),f:D(s*.03,-1,-.03),foot:Q0.clone()}))}),

  warrior2:(b,t)=>{const y=lerp(.82,.68,t),x=lerp(0,.14,t),side=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),V(1,0,0));
    return {up:D(0,1,0),fr:D(0,0,1),hip:V(x,y,0),ground:0,
    arms:both(s=>({u:D(s,lerp(-.8,0,t),0),f:D(s,lerp(-.8,0,t),.02)})),hands:[null,null],
    legs:[{to:V(.6,.085,0),pole:V(.4,0,1),foot:side},{to:V(-.6,.085,0),pole:V(-.2,0,1),foot:Q0.clone()}]}},
  triangle:(b,t)=>{const a=lerp(0,68,t)*RAD,arm=lerp(90,8,t)*RAD;return {up:D(Math.sin(a),Math.cos(a),0),fr:D(0,0,1),hip:V(lerp(0,-.08,t),.76,0),ground:0,
    arms:[{u:D(Math.sin(arm),-Math.cos(arm),.08),f:D(Math.sin(arm)*.6,-Math.cos(arm),.08)},{u:D(-lerp(1,.05,t),lerp(0,1,t),0),f:D(-lerp(1,.05,t),lerp(0,1,t),0)}],hands:[null,null],
    legs:[{u:D(.52,-.85,0),f:D(.52,-.85,0),foot:new THREE.Quaternion().setFromUnitVectors(V(0,0,1),V(1,0,0))},{u:D(-.52,-.85,0),f:D(-.52,-.85,0),foot:Q0.clone()}]}},
  tree:(b,t)=>({up:D(0,1,0),fr:D(0,0,1),hip:V(0,.9,0),ground:0,
    arms:both(s=>({u:D(s*lerp(.15,.28,t),lerp(-1,1,t),.04),f:D(s*lerp(.05,-.4,t),lerp(-1,1,t),.04)})),hands:[null,null],
    legs:[{u:D(lerp(.15,.78,t),lerp(-1,-.62,t),.08),f:D(lerp(0,-.88,t),lerp(-1,-.47,t),-.06),foot:footQ(.4,-1)},{u:D(.03,-1,0),f:D(.02,-1,0),foot:Q0.clone()}]}),
  supinetwist:(b,t)=>({up:D(0,0,-1),fr:D(0,1,0),hip:V(0,.15,.1),ground:0,headTilt:0,
    arms:both(s=>({u:D(s,-.06,0),f:D(s,-.03,0)})),hands:[null,null],
    legs:both(s=>({u:D(lerp(s*.08,.9,t),lerp(1,.08+s*.06,t),.4),f:D(lerp(0,.25,t),lerp(-.25,-.05,t),1),foot:null}))}),
  pigeon:(b,t)=>({up:D(0,lerp(1,.4,t),lerp(.05,.92,t)),fr:D(0,lerp(-.05,-.92,t),lerp(1,.4,t)),hip:V(0,.2,-.1),ground:0,headTilt:lerp(0,-.3,t),
    arms:both(s=>({to:V(s*.22,.05,lerp(.24,.55,t)),pole:V(s,.4,-.4)})),hands:both(()=>D(0,-.1,1)),
    legs:[{u:D(.5,-.22,.84),f:D(-.97,-.03,.1),foot:footQ(-.4,-1)},{u:D(-.06,-.16,-1),f:D(0,-.05,-1),foot:footQ(-1,-.4)}]}),
  seatedfold:(b,t)=>({up:D(0,1,lerp(.02,1.5,t)),fr:D(0,-lerp(.02,1.5,t),1),hip:V(0,.12,-.2),ground:0,headTilt:lerp(0,-.3,t),
    arms:both(s=>({to:V(s*.17,lerp(.14,.12,t),lerp(.14,.6,t)),pole:V(s,.2,-.4)})),hands:[null,null],
    legs:both(s=>({u:D(s*.07,-.04,1),f:D(s*.04,-.03,1),foot:footQ(.25,1)}))}),
  quadstretch:(b,t)=>({up:D(0,1,0),fr:D(0,0,1),hip:V(0,.9,0),ground:0,
    arms:[{u:D(.75,-.5,.25),f:D(.75,-.1,.5)},{u:D(-.08,lerp(-1,-.9,t),lerp(0,-.45,t)),f:D(.03,lerp(-1,-.6,t),lerp(0,-.8,t))}],hands:[null,null],
    legs:[{u:D(.03,-1,0),f:D(.02,-1,0),foot:Q0.clone()},{u:D(-.02,-1,lerp(0,-.12,t)),f:D(0,lerp(-1,.92,t),lerp(0,-.4,t)),foot:null}]}),
  chestopener:(b,t)=>({up:D(0,1,lerp(0,-.14,t)),fr:D(0,lerp(0,.14,t),1),hip:V(0,.9,0),ground:0,headTilt:lerp(0,-.12,t),
    arms:both(s=>({u:D(s*.16,-1,lerp(0,-.6,t)),f:D(-s*lerp(0,.62,t),-1,lerp(0,-.5,t))})),hands:[null,null],
    legs:both(s=>({u:D(s*.03,-1,0),f:D(s*.02,-1,0),foot:Q0.clone()}))}),
  shoulderstretch:(b,t)=>({up:D(0,1,0),fr:D(0,0,1),hip:V(0,.9,0),ground:0,
    arms:[{u:D(lerp(.1,-.8,t),lerp(-1,-.15,t),lerp(0,.6,t)),f:D(lerp(.05,-1,t),lerp(-1,-.05,t),lerp(0,.15,t))},{u:D(lerp(-.1,-.12,t),lerp(-1,-.75,t),lerp(0,.65,t)),f:D(lerp(-.05,.7,t),lerp(-1,.62,t),lerp(0,.25,t))}],hands:[null,null],
    legs:both(s=>({u:D(s*.05,-1,0),f:D(s*.02,-1,0),foot:Q0.clone()}))}),
  tricepstretch:(b,t)=>({up:D(0,1,0),fr:D(0,0,1),hip:V(0,.9,0),ground:0,
    arms:[{u:D(lerp(.1,.12,t),lerp(-1,1,t),lerp(0,-.12,t)),f:D(lerp(.05,-.5,t),lerp(-1,-.75,t),lerp(0,-.45,t))},{u:D(lerp(-.1,.15,t),lerp(-1,.9,t),lerp(0,.35,t)),f:D(lerp(-.05,1,t),lerp(-1,.25,t),lerp(0,-.45,t))}],hands:[null,null],
    legs:both(s=>({u:D(s*.05,-1,0),f:D(s*.02,-1,0),foot:Q0.clone()}))}),
  sidebend:(b,t)=>{const a=lerp(0,28,t)*RAD,a2=a*1.5;return {up:D(Math.sin(a),Math.cos(a),0),fr:D(0,0,1),hip:V(-lerp(0,.06,t),.9,0),ground:0,
    arms:both(s=>({u:D(s*.22+Math.sin(a2),Math.cos(a2),0),f:D(-s*.3+Math.sin(a2),Math.cos(a2),0)})),hands:[null,null],
    legs:both(s=>({u:D(s*.03+lerp(0,.07,t),-1,0),f:D(s*.02+lerp(0,.06,t),-1,0),foot:Q0.clone()}))}},
  mountain:(b,t)=>({up:D(0,1,0),fr:D(0,0,1),hip:V(0,.9,0),ground:0,headTilt:lerp(0,-.12,t),
    arms:both(s=>{const a=lerp(8,172,t)*RAD;return {u:D(s*Math.sin(a),-Math.cos(a),.04),f:D(s*Math.sin(a),-Math.cos(a),.05)}}),hands:[null,null],
    legs:both(s=>({u:D(s*.02,-1,0),f:D(s*.01,-1,0),foot:Q0.clone()}))}),
  butterfly:(b,t)=>({up:D(0,1,lerp(.08,.32,t)),fr:D(0,-.2,1),hip:V(0,.13,0),ground:0,headTilt:.1,
    arms:both(s=>({to:V(s*.05,.12,.36),pole:V(s,0,-.2)})),hands:[null,null],grip:true,
    legs:both(s=>({u:D(s*.86,lerp(.1,-.14,t),.5),f:D(-s*.88,-.05,-.28),foot:footQ(1,0)}))}),
  straddle:(b,t)=>({up:D(0,1,lerp(.12,.85,t)),fr:D(0,-lerp(.1,.7,t),1),hip:V(0,.12,-.12),ground:0,headTilt:lerp(0,-.3,t),
    arms:both(s=>({to:V(s*.16,.05,lerp(.16,.48,t)),pole:V(s,.3,-.3)})),hands:both(()=>D(0,-.1,1)),
    legs:both(s=>({u:D(s*.76,-.03,.65),f:D(s*.76,-.02,.65),foot:footQ(.2,1)}))}),
  frog:(b,t)=>({up:D(0,.05,1),fr:D(0,-1,.05),hip:V(0,.24,lerp(-.05,-.2,t)),ground:0,headTilt:-.35,
    arms:both(s=>({u:D(s*.08,-1,.12),f:D(-s*.12,-.05,1)})),hands:both(()=>D(0,-.05,1)),
    legs:both(s=>({u:D(s,-.24,.12),f:D(s*.06,-.04,-1),foot:footQ(-1,-.15)}))}),
  hip9090:(b,t)=>{const k=t*2-1,yaw=k*.35;const leg=s=>{const lead=s*k>0,a=Math.abs(k);
      const u=lead?D(s*lerp(.5,.1,a),-.05,lerp(.6,1,a)):D(s*lerp(.5,1,a),-.05,lerp(.6,-.05,a));
      const f=lead?D(-s*lerp(.2,1,a),-.03,lerp(-.4,.05,a)):D(s*lerp(-.3,.05,a),-.03,-1);
      return {u:D(u.x,u.y+(1-a)*1.1,u.z),f:D(f.x,f.y-(1-a)*1.1,f.z),foot:footQ(lead?.3:-1,0)}};
    return {up:D(k*.06,1,.08),fr:D(Math.sin(yaw),-.05,Math.cos(yaw)),hip:V(0,.13,0),ground:0,
      arms:both(s=>({to:V(s*.3,.04,-.3),pole:V(s*.3,0,-1)})),hands:both(s=>D(s*.6,-.05,-1)),legs:both(leg)}},
  sideplank:(b,t,knees)=>{const up=D(0,lerp(.22,.34,t),1),hy=lerp(.22,.34,t);return {up,fr:D(1,0,0),hip:V(0,hy,0),ground:0,
    // lying on the right side: the right forearm is the support, the left arm rests along the body
    arms:[{u:D(0,1,-.6),f:D(.1,-1,-.6)},{u:D(0,-1,.06),f:D(1,-.02,.1)}],hands:[null,D(1,-.05,0)],
    legs:both(s=>knees?{u:D(0,-lerp(.22,.34,t),-1),f:D(-1,0,-.25),foot:null}:{u:D(s>0?.02:0,-lerp(.16,.27,t)+(s>0?.03:-.03),-1),f:D(0,-lerp(.16,.27,t),-1),foot:null})}},
  sideplankk:(b,t)=>SPECIAL.sideplank(b,t,true),
  sideleg:(b,t)=>({up:D(0,.16,1),fr:D(1,0,0),hip:V(0,.17,0),ground:0,
    arms:[{u:D(.25,-.5,-.6),f:D(.5,-.8,.35)},{u:D(0,-.18,1),f:D(0,.9,.25)}],hands:[D(0,-1,0),null],
    legs:[{u:D(0,lerp(.02,.6,t),-1),f:D(0,lerp(.02,.6,t),-1),foot:null},{u:D(.35,-.1,-1),f:D(-.1,-.02,-1),foot:null}]}),
  latraise:(b,t)=>{const a=lerp(8,90,t)*RAD;return {up:D(0,1,0),fr:D(0,0,1),hip:V(0,.9,0),ground:0,grip:true,
    arms:both(s=>({u:D(s*Math.sin(a),-Math.cos(a),.08),f:D(s*Math.sin(a),-Math.cos(a),.2)})),hands:[null,null],legs:both(s=>({u:D(s*.05,-1,0),f:D(s*.02,-1,0),foot:Q0.clone()}))}},
  pecdeck:(b,t)=>{const a=lerp(88,8,t)*RAD,h=.45;return {up:D(0,1,-.03),fr:D(0,0,1),hip:V(0,.47,-.2),ground:null,grip:true,
    arms:both(s=>({u:D(s*Math.sin(a),-.12,Math.cos(a)),f:D(s*Math.sin(a*.8)*.35,.55,Math.cos(a)+.25)})),hands:[null,null],
    legs:both(s=>({to:V(s*.17,.09,.28),pole:V(0,0,1),foot:Q0.clone()}))}},
  abductor:(b,t)=>{const a=lerp(6,40,t)*RAD;return {up:D(0,1,.08),fr:D(0,-.08,1),hip:V(0,.5,-.1),ground:null,grip:true,
    arms:both(s=>({to:V(s*.25,.46,-.05),pole:V(s,0,-1)})),hands:[null,null],
    legs:both(s=>({u:D(s*Math.sin(a),-.05,Math.cos(a)),f:D(0,-1,0),foot:Q0.clone()}))}},
  hydrant:(b,t,drawn)=>{const p=drawn;const a=t*70*RAD;p.legs[0]={u:D(Math.sin(a),-Math.cos(a),.05),f:D(Math.sin(a)*.25,-.05,-1),foot:footQ(-1,-.4)};
    p.legs[1]={u:D(0,-1,.05),f:D(0,-.04,-1),foot:footQ(-1,-.3)};return p}
};

const DRAWN=new Set(['hydrant','legcurl','legext','warrior1','chair','backsquat']);

/* ---------------- equipment ---------------- */
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.45,metalness:.35,...o});
const iron=M('#2a2d31'),lime=M('#d6fb41',{metalness:.1}),chrome=M('#b9bec4',{metalness:.85,roughness:.25}),pad=M('#1c1e22',{metalness:0,roughness:.8}),matM=M('#33401a',{metalness:0,roughness:.95});
const mk=(g,m,x=0,y=0,z=0,rz=0,rx=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.castShadow=true;o.receiveShadow=true;return o};
const cyl=(r,l,m,x,y,z,rz=0,rx=0)=>mk(new THREE.CylinderGeometry(r,r,l,24),m,x,y,z,rz,rx);
const box=(w,h,d,m,x,y,z)=>mk(new THREE.BoxGeometry(w,h,d),m,x,y,z);
const rod=(a,b,r,m)=>{const d=b.clone().sub(a),o=cyl(r,d.length(),m,0,0,0);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o};
const dumbbell=()=>{const g=new THREE.Group();g.add(cyl(.016,.2,chrome,0,0,0,Math.PI/2));for(const s of [-1,1])g.add(cyl(.062,.055,iron,s*.1,0,0,Math.PI/2),cyl(.064,.012,lime,s*.1,0,0,Math.PI/2));return g};
const kettle=()=>{const g=new THREE.Group();g.add(mk(new THREE.SphereGeometry(.105,24,18),iron,0,-.16,0));const h=mk(new THREE.TorusGeometry(.065,.017,12,28),iron,0,-.055,0);g.add(h,cyl(.106,.02,lime,0,-.16,0));return g};
const barbell=()=>{const g=new THREE.Group();g.add(cyl(.015,1.5,chrome,0,0,0,Math.PI/2));for(const s of [-1,1])g.add(cyl(.2,.05,iron,s*.62,0,0,Math.PI/2),cyl(.07,.06,lime,s*.62,0,0,Math.PI/2));return g};
// fixed furniture, placed from the same drawing coordinates the poses use
function scenery(sc,K){
  const g=new THREE.Group(),z=x=>(x-120)*K,y=v=>(178-v)*K;
  const slab=(x0,x1,y0,h,w,m)=>g.add(box(w,h,(x1-x0)*K,m,0,y(y0)-h/2,z((x0+x1)/2)));
  const legs=(x0,x1,top)=>{for(const x of [x0,x1])for(const s of [-.14,.14])g.add(box(.04,y(top),.04,iron,s,y(top)/2,z(x)))};
  if(sc==='mat')g.add(box(.82,.012,(212)*K+.25,matM,0,-.004,z(120)));
  if(sc==='bench'){slab(40,160,150,.07,.34,pad);legs(52,146,157)}
  if(sc==='dipb'){slab(34,100,150,.07,.75,pad);legs(44,91,157)}
  if(sc==='lowb'){slab(16,74,147,.08,.9,pad);legs(28,63,158)}
  if(sc==='box'){slab(132,202,151,y(151),.55,iron);slab(132,202,150,.015,.56,lime)}
  if(sc==='wall')g.add(box(1.6,2.4,.1,M('#2b2e33',{metalness:0,roughness:.95}),0,1.2,z(60)));
  if(sc==='post')g.add(cyl(.045,2.3,chrome,0,1.15,z(196)));
  if(sc==='bar'){g.add(cyl(.018,1.1,chrome,0,y(21),z(122),Math.PI/2));for(const s of [-.55,.55])g.add(box(.06,y(19),.06,iron,s,y(19)/2,z(122)))}
  const frameM=M('#30343a'),hy=v=>y(v);
  const seatAt=(hx,hyy,back)=>{g.add(box(.4,.07,.4,pad,0,y(hyy)-.085,z(hx)+.03),rod(V(0,0,z(hx)),V(0,y(hyy)-.11,z(hx)),.035,frameM),box(.55,.05,.5,frameM,0,.025,z(hx)));
    if(back!=null){const o=box(.36,.62,.07,pad,0,y(hyy)+.22,z(hx)-.19);o.rotation.x=-back;g.add(o)}};
  const stack=zz=>{g.add(box(.06,2.1,.06,frameM,-.28,1.05,zz),box(.06,2.1,.06,frameM,.28,1.05,zz),box(.62,.06,.06,frameM,0,2.1,zz),box(.3,.55,.09,iron,0,.4,zz),box(.31,.03,.1,lime,0,.52,zz))};
  if(sc==='seat'){seatAt(100,138,.04);stack(z(60))}
  if(sc==='lowseat'){g.add(box(.34,.09,.9,pad,0,y(148)-.14,z(86)),box(.06,y(148)-.18,.06,frameM,0,(y(148)-.18)/2,z(86)),box(.5,.3,.05,iron,0,y(163),z(170)));stack(z(196))}
  if(sc==='press'){const o=box(.4,.75,.09,pad,0,y(126),z(52));o.rotation.x=-.84;g.add(o,box(.42,.08,.36,pad,0,y(148)-.15,z(86)),box(.7,.05,1.7,frameM,0,.03,z(112)),rod(V(.3,.05,z(150)),V(.3,y(70),z(180)),.03,chrome),rod(V(-.3,.05,z(150)),V(-.3,y(70),z(180)),.03,chrome));
    const plate=new THREE.Group();plate.add(box(.62,.5,.05,iron,0,0,0),cyl(.14,.05,lime,.36,0,0,Math.PI/2),cyl(.14,.05,lime,-.36,0,0,Math.PI/2));g.add(plate);g.userData.plate=plate}
  if(sc==='pbench'){g.add(box(.36,.09,(178-40)*K*.9,pad,0,y(138)-.17,z(112)));for(const x of [60,160])g.add(box(.08,y(138)-.2,.08,frameM,0,(y(138)-.2)/2,z(x)))}
  if(sc==='ibench'){const o=box(.32,.09,.85,pad,0,y(122),z(86));o.rotation.x=.72;g.add(o,box(.32,.08,.3,pad,0,y(142)-.13,z(112)),box(.08,y(142)-.16,.08,frameM,0,(y(142)-.16)/2,z(108)),box(.5,.05,.9,frameM,0,.025,z(96)))}
  if(sc==='cable'){stack(z(200))}
  if(sc==='hyper'){const o=box(.34,.14,.24,pad,0,y(118),z(118));o.rotation.x=.75;g.add(o,rod(V(0,.03,z(138)),V(0,y(122),z(119)),.035,frameM),rod(V(0,.03,z(56)),V(0,y(162),z(64)),.035,frameM),box(.34,.1,.1,pad,0,y(170),z(62)),box(.6,.05,1.4,frameM,0,.025,z(96)))}
  if(sc==='rower'){g.add(box(.08,.06,1.9,chrome,0,y(163),z(104)),box(.3,y(166),.06,frameM,0,y(166)/2,z(40)),cyl(.24,.12,iron,0,y(140),z(182),Math.PI/2),cyl(.07,.13,lime,0,y(140),z(182),Math.PI/2),box(.4,.04,.16,frameM,0,y(166),z(146)));
    const seat=box(.3,.06,.26,pad);g.add(seat);g.userData.seat=seat}
  if(sc==='tread'){g.add(box(.65,.08,1.6,iron,0,-.045,0),box(.5,.005,1.45,M('#101113',{roughness:.9,metalness:0}),0,.001,0),rod(V(.32,0,.7),V(.32,1.15,.78),.025,chrome),rod(V(-.32,0,.7),V(-.32,1.15,.78),.025,chrome),box(.72,.18,.08,iron,0,1.18,.8),box(.3,.1,.02,lime,0,1.2,.755))}
  if(sc==='bike'){const c=V(0,y(152),z(128)),seat=V(0,y(106),z(97)),bar=V(0,y(84),z(166));
    const fly=mk(new THREE.TorusGeometry(.2,.035,14,48),iron,0,y(148),z(158));fly.rotation.y=Math.PI/2;g.add(fly,cyl(.17,.03,M('#15171a'),0,y(148),z(158),Math.PI/2),cyl(.045,.06,lime,0,y(148),z(158),Math.PI/2));
    g.add(rod(c,seat,.028,iron),rod(c,V(0,y(148),z(158)),.03,iron),rod(V(0,y(148),z(158)),bar,.026,iron),rod(c,V(0,.03,z(100)),.028,iron),rod(V(0,y(148),z(158)),V(0,.03,z(175)),.028,iron));
    g.add(cyl(.03,.5,iron,0,.03,z(100),Math.PI/2),cyl(.03,.5,iron,0,.03,z(175),Math.PI/2),box(.15,.05,.26,pad,0,seat.y-.02,seat.z),cyl(.016,.46,chrome,0,bar.y,bar.z,Math.PI/2),box(.17,.1,.02,M('#111418',{emissive:'#1c2a06'}),0,bar.y+.09,bar.z+.04));
    g.userData.pedals=[box(.09,.025,.11,lime),box(.09,.025,.11,lime)];g.userData.cranks=[cyl(.012,1,chrome),cyl(.012,1,chrome)];g.userData.c=c;g.add(...g.userData.pedals,...g.userData.cranks)}
  return g;
}

/* ---------------- one figure per on-screen canvas, sharing a renderer ---------------- */
function poseAt(f,time){
  const b=f.b,fr=app.frame(f.c,time),J=app.joints(fr.v),sc=f.c.s;
  const E=f.c.E,e0=E[(fr.i-1+E.length)%E.length],e1=E[fr.i],eff=e0+(e1-e0)*Math.min(1,fr.u*3);
  let p;
  const sp=SPECIAL[f.pat];
  if(sp){const n=f.c.W.length,u=fr.u<.5?2*fr.u*fr.u:1-((-2*fr.u+2)**2)/2,k0=f.key[fr.i%n],k1=f.key[(fr.i+1)%n],t=lerp(k0,k1,u);
    p=sp(b,t,DRAWN.has(f.pat)?fromDrawing(b,J,sc,f.pat):undefined)}
  else p=fromDrawing(b,J,sc,f.pat);
  if(f.pat==='crunch'||f.pat==='bicycle')p.curl=p.curl||.38*eff+.12;
  if(f.pat==='crunch'||f.pat==='bicycle'){p.behindHead=true;p.hands=[null,null]}
  if(f.pat==='catcow')p.curl=lerp(.28,-.28,eff);
  if(f.grip)p.grip=true;
  if(f.breathe){p.curl=(p.curl||0)+Math.sin(time*1.6)*.012}
  return {p,fr,eff};
}
function place(f,time){
  const b=f.b;for(const k in bodies)bodies[k].mesh.visible=false;b.mesh.visible=true;
  for(const k in gear)gear[k].visible=false;
  const {p,fr,eff}=poseAt(f,time),{joint}=f.apply(p);
  const sc=f.c.s,g=gear[sc+f.sex]||(gear[sc+f.sex]=(()=>{const g=scenery(sc,b.K);S.add(g);return g})());g.visible=true;
  const prop=f.ex.prop;
  if(f.pat==='legext'||f.pat==='legcurl'){let r=gear.roller;if(!r){r=gear.roller=new THREE.Group();r.add(cyl(.055,.44,pad,0,0,0,Math.PI/2),cyl(.018,.52,chrome,0,0,0,Math.PI/2));S.add(r)}r.visible=true;
    const a=joint('foot_l').lerp(joint('foot_r'),.5),k=joint('calf_l').lerp(joint('calf_r'),.5),d=a.clone().sub(k).normalize();
    // pad rests on the front of the shin for extensions, behind the ankle for curls
    const n=f.pat==='legext'?V(0,d.z,-d.y):V(0,-d.z,d.y);r.position.copy(a).addScaledVector(d,-.07).addScaledVector(n,.1)}
  if(prop){const key='p'+prop;let pg=gear[key];if(!pg){pg=gear[key]=new THREE.Group();if(prop==='db')pg.add(dumbbell(),dumbbell());else if(prop==='kb')pg.add(kettle());else pg.add(barbell());S.add(pg)}pg.visible=true;
    const hl=joint('hand_l').lerp(joint('middle_01_l'),.6),hr=joint('hand_r').lerp(joint('middle_01_r'),.6);
    if(prop==='db'){const one=f.pat==='ohext'||f.pat==='goblet';pg.children[0].position.copy(one?hl.clone().lerp(hr,.5):hl);pg.children[1].position.copy(hr);pg.children[1].visible=!one;
      const q=f.pat==='press'||f.pat==='bench'||f.pat==='curl'?Q0:new THREE.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2);pg.children.forEach(c=>c.quaternion.copy(q))}
    else{const m=prop==='bbb'?joint('neck_01').add(V(0,0,-.09)):hl.clone().lerp(hr,.5);pg.children[0].position.copy(m)}}
  if(sc==='bike'&&g.userData.pedals){const c=g.userData.c;['l','r'].forEach((s,i)=>{const a=joint('foot_'+s),ped=g.userData.pedals[i],cr=g.userData.cranks[i],sg=i?-1:1;
      ped.position.set(sg*.13,a.y-.08,a.z+.05);const from=V(sg*.07,c.y,c.z),to=V(sg*.07,a.y-.08,a.z+.05),d=to.clone().sub(from);cr.scale.y=d.length();cr.position.copy(from).addScaledVector(d,.5);cr.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())})}
  const ANCHOR={latpull:[118,-14],pushdown:[196,-6],facepull:[196,46],cablecrunch:[196,-4],cablerow:[196,124],rower:[182,140]}[f.pat];
  for(const k of ['cbar','cline'])if(gear[k])gear[k].visible=false;
  if(ANCHOR){if(!gear.cbar){gear.cbar=cyl(.016,1,chrome,0,0,0);gear.cline=cyl(.006,1,iron,0,0,0);S.add(gear.cbar,gear.cline)}
    const hl=joint('middle_01_l'),hr=joint('middle_01_r'),mid=hl.clone().lerp(hr,.5),wide=f.pat==='latpull'?.95:Math.max(.3,hl.distanceTo(hr)+.14);
    gear.cbar.visible=gear.cline.visible=true;gear.cbar.position.copy(mid);gear.cbar.scale.y=wide;gear.cbar.rotation.set(0,0,Math.PI/2);
    const to=V(0,(178-ANCHOR[1])*b.K,(ANCHOR[0]-120)*b.K),d=to.clone().sub(mid);gear.cline.scale.y=d.length();gear.cline.position.copy(mid).addScaledVector(d,.5);gear.cline.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
  if(g.userData.plate){const a=joint('ball_l').lerp(joint('ball_r'),.5);g.userData.plate.position.set(0,a.y+.03,a.z+.08);g.userData.plate.rotation.x=.75}
  if(g.userData.seat){const a=joint('pelvis');g.userData.seat.position.set(0,a.y-.17,a.z)}
  const mw=b.U.mw.value;mw.fill(0);
  if(f.muscles){const pulse=.25+.75*eff*(.9+.1*Math.sin(time*5));
    for(const [list,k] of [[f.ex.hm,1],[f.ex.hs,.45]])for(const m of list||[])for(const i of MID[m]||[])mw[i]=Math.max(mw[i],k===1?.62+.38*pulse:.46*pulse)}
  return {fr,joint};
}
const MID={chest:[1],shoulders:[2],biceps:[3],triceps:[4],forearms:[5],core:[6],obliques:[7],traps:[8],back:[9],lowback:[10],glutes:[11],quads:[12],adductors:[13],hams:[14],calves:[15]};

// fit the camera to everything the move passes through
function measure(f){
  const lo=V(1e9,1e9,1e9),hi=V(-1e9,-1e9,-1e9),T=f.c.T;
  for(let i=0;i<8;i++){const {joint}=place(f,T*i/8);
    for(const n of ['head','hand_l','hand_r','middle_03_l','middle_03_r','ball_l','ball_r','foot_l','foot_r','pelvis','calf_l','calf_r','lowerarm_l','lowerarm_r','upperarm_l','upperarm_r']){const q=joint(n);lo.min(q);hi.max(q)}}
  lo.addScalar(-.09);hi.y+=.19;hi.x+=.09;hi.z+=.09;lo.y=Math.max(-.03,lo.y);
  if(f.c.s==='bike'){hi.z=Math.max(hi.z,.72);lo.z=Math.min(lo.z,-.4)}
  if(f.headOnly){const {joint}=place(f,0),h=joint('head');lo.copy(h).add(V(-.12,-.06,-.12));hi.copy(h).add(V(.12,.21,.12))}
  f.lo=lo;f.hi=hi;f.target=lo.clone().lerp(hi,.5);
}
function frameCam(f,aspect){
  const a=f.az*RAD,e=f.el*RAD,dir=V(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)),right=V(Math.cos(a),0,-Math.sin(a)),up=V().crossVectors(dir,right);
  let dist=.5;const th=Math.tan(cam.fov*RAD/2)*.93,tw=th*aspect,c=V();
  for(let i=0;i<8;i++){c.set(i&1?f.hi.x:f.lo.x,i&2?f.hi.y:f.lo.y,i&4?f.hi.z:f.lo.z).sub(f.target);
    const d=c.dot(dir);dist=Math.max(dist,d+Math.abs(c.dot(right))/tw,d+Math.abs(c.dot(up))/th)}
  cam.aspect=aspect;cam.position.copy(f.target).addScaledVector(dir,dist/(f.zoom||1));cam.lookAt(f.target);cam.updateProjectionMatrix();
}
const SK={light:'#e9ad8a',tan:'#c98a63',olive:'#b07f55',brown:'#87552f',deep:'#55301c'},HC={black:'#15100d',dark:'#2a1a10',brown:'#4d3019',blond:'#a4814a',ginger:'#8a3f1a',grey:'#6e6a66',white:'#cfcac4',blue:'#1d4d9a',pink:'#b0366f'};
const CL={black:'#101114',white:'#e9e9e4',grey:'#5b5f66',lime:'#b9e61a',red:'#c4202c',blue:'#1e56c8',teal:'#0f9c8c',orange:'#e4671a',pink:'#d93d7e',purple:'#6a3fc4'};
const EY={brown:['#7a431a','#33190a'],hazel:['#7a5a1e','#33230c'],green:['#3f6b3a','#16301a'],blue:['#3c72a8','#12314f'],grey:['#6f7b86','#2a333d']};
const HAIRK={bald:0,buzz:.22,short:.6,quiff:1,curly:1.9,pony:.85,bun:.75};
const TOPK={none:0,bra:1,tank:2,tee:3,long:4};
function looks(f){
  const b=f.b,c=f.co||{},u=b.U,fem=f.sex==='f';
  u.skinC.value.set(SK[c.sk]||SK.tan);u.hairC.value.set(HC[c.hc]||HC.dark).multiplyScalar(.55);
  u.hairM&&u.hairM.color.set(HC[c.hc]||HC.dark);u.tailM&&u.tailM.color.set(HC[c.hc]||HC.dark);
  u.beardA.value=fem?0:c.bs==='none'?0:c.bs==='full'||!c.bs?1.15:c.bs==='stubble'?.6:1;
  let top=c.top||(fem?'bra':'none');if(fem&&top==='none')top='bra';if(!fem&&top==='bra')top='tank';
  u.topKind.value=TOPK[top]??0;u.topC.value.set(CL[c.topc]||CL.black);u.shortC.value.set(CL[c.shc]||CL.black);u.trimC.value.set(CL[c.trim]||CL.lime);u.shoeC.value.set(c.shoe?CL[c.shoe]:'#bcbfbc');
  u.hemY.value=c.len==='short'?u.kneeY.value+.2:c.len==='long'?u.ankleY.value+.06:u.kneeY.value+.115;
  u.bandA.value=c.band==='yes'?1:0;u.wristA.value=c.wrist==='yes'?1:0;
  const ey=EY[c.eyes]||EY.brown;u.irisA.value.set(ey[0]);u.irisB.value.set(ey[1]);
  const hs=HAIRK[c.hs]!=null?c.hs:(fem?'pony':'quiff');u.hairK.value=HAIRK[hs];u.curl.value=hs==='curly'?1:0;u.scalp.value=hs==='bald'?0:1;
  if(u.hairMesh)u.hairMesh.visible=hs!=='bald';if(u.tail)u.tail.visible=hs==='pony';if(u.bun)u.bun.visible=hs==='bun';
}
function draw(f,time){
  const cv=f.svg;let w=cv.clientWidth,h=cv.clientHeight;if(!w||!h){w=320;h=240}
  const dpr=Math.min(2,window.devicePixelRatio||1),k=Math.min(1,1100/(Math.max(w,h)*dpr));
  const pw=f.fixed?f.fixed[0]:Math.round(w*dpr*k),ph=f.fixed?f.fixed[1]:Math.round(h*dpr*k);
  if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
  looks(f);if(!f.lo)measure(f);
  const {fr}=place(f,time);
  if(W!==pw||Hh!==ph){W=pw;Hh=ph;R.setSize(pw,ph,false)}
  const room=f.headOnly?null:ROOMS[(f.co&&f.co.room)||''];
  floorG.visible=ringG.visible=!room;shadowG.visible=!!room;
  frameCam(f,pw/ph);R.render(S,cam);
  const g=cv.getContext('2d');g.clearRect(0,0,pw,ph);
  if(room){cam.updateMatrixWorld();const d=cam.getWorldDirection(V());d.y=0;d.normalize().multiplyScalar(500);d.x+=cam.position.x;d.z+=cam.position.z;d.project(cam);
    g.save();room(g,pw,ph,Math.max(ph*.48,Math.min(ph*.64,(1-d.y)/2*ph+ph*.28)),f.az*ph*.012);g.restore()}
  g.drawImage(R.domElement,0,0,pw,ph);
  return fr;
}
const SIDEON=new Set(['latraise','pushdown','facepull','walk','idle','highknees','squat','goblet','press','jumpsquat','backsquat','lunge','kneeraise','curl','legswing','calf','hipcircle','wallsit','stepup','swing','rdl','row','ohext','deepsquat']);
const AZ={mountain:20,warrior2:12,triangle:10,tree:18,supinetwist:68,pigeon:58,seatedfold:68,quadstretch:62,chestopener:62,shoulderstretch:18,tricepstretch:24,sidebend:10,downdog:78,cobra:70,forwardfold:72,warrior1:62,chair:58,calfstretch:72,savasana:70,latraise:18,pecdeck:28,abductor:22,latpull:62,legpress:74,legcurl:72,rower:80,treadmill:62,deadlift:58,backext:76,cablecrunch:68,idle:24,press:28,curl:40,squat:55,goblet:50,butterfly:12,straddle:22,frog:52,hip9090:22,sideplank:72,sideplankk:72,sideleg:78,hydrant:32,walk:55,pullup:150,row:68,highknees:42,backsquat:58,kneeraise:40,hipcircle:25,superman:70,birddog:62,bike:78,deadbug:64};
function make(a,host,ex,opt,f={}){
  app=a;init();
  const sex=opt.coach&&opt.coach.sex==='f'?'f':'m',b=body(sex),c=app.PC[ex.pat]||app.PC.squat,pat=app.PC[ex.pat]?ex.pat:'squat';
  const cv=document.createElement('canvas');cv.className='figsvg fig3d';cv.setAttribute('role','img');cv.setAttribute('aria-label',ex.name+' demonstration in 3D. Drag to rotate.');
  host.insertAdjacentElement('afterbegin',cv);
  // effort along the keyframes: 0 = start position, 1 = end position
  const key=c.E.map((e,i)=>c.W.length>1?(i%2):0);
  Object.assign(f,{host,svg:cv,c,ex,pat,b,sex,key,three:true,co:opt.coach,outfit:opt.outfit,grip:!!ex.prop||/^(pullup|bike|hangraise|latpull|cablerow|facepull|pushdown|cablecrunch|chestpress|shoulderm|pecdeck|rower|legext|abductor)$/.test(pat),breathe:pat==='idle'||c.T>6,
    az:opt.az!=null?opt.az:AZ[pat]!=null?AZ[pat]:SIDEON.has(pat)?48:68,el:c.s==='mat'?17:8,fixed:opt.fixed,muscles:opt.muscles!=null?opt.muscles:true,zoom:opt.zoom,headOnly:!!opt.headOnly,lo:null});
  f.apply=poser(b);
  // drag to look around
  let x=null,az0=0;
  cv.addEventListener('pointerdown',e=>{x=e.clientX;az0=f.az});
  addEventListener('pointerup',()=>{x=null});addEventListener('pointercancel',()=>{x=null});
  cv.addEventListener('pointermove',e=>{if(x==null)return;f.az=az0-(e.clientX-x)*.45;if(f.paused||f.manual)draw(f,f.t)});
  return f;
}
window.Coach3D={make,draw,probe(f,time){const {joint}=place(f,time),o={};for(const n of ["pelvis","spine_03","head","thigh_l","thigh_r","calf_l","calf_r","foot_l","foot_r","upperarm_l","upperarm_r","lowerarm_l","lowerarm_r","hand_l","hand_r"]){const v=joint(n);o[n]=[v.x,v.y,v.z]}return o}};
