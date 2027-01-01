// Training rooms painted behind the 3D coach. hy = horizon line in pixels, s = sideways shift as you drag round him.
const grad=(g,y0,y1,stops)=>{const l=g.createLinearGradient(0,y0,0,y1);stops.forEach((c,i)=>l.addColorStop(i/(stops.length-1),c));return l};
const glow=(g,x,y,r,c)=>{const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,c);l.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=l;g.fillRect(x-r,y-r,2*r,2*r)};
const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const circle=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
const rnd=n=>{const v=Math.sin(n*91.7)*43758.5453;return v-Math.floor(v)};
// repeat something across the wall every `step` pixels
const across=(w,s,step,fn)=>{const off=((s%step)+step)%step;for(let i=-1;i*step+off<w+step;i++)fn(i*step+off,i-Math.floor(s/step))};
// floor boards running towards the horizon
function boards(g,w,h,hy,s,line){g.strokeStyle=line;g.lineWidth=Math.max(1,h*.002);const vx=w/2+s*.15;for(let i=-14;i<=14;i++){g.beginPath();g.moveTo(vx+i*w*.012,hy);g.lineTo(vx+i*w*.2,h);g.stroke()}}
const floor=(g,w,h,hy,stops)=>rect(g,0,hy,w,h-hy,grad(g,hy,h,stops));

export const ROOMS={
  gym(g,w,h,hy,s){const u=h/100;
    rect(g,0,0,w,hy,grad(g,0,hy,['#15171b','#2a2e35']));
    across(w,s,34*u,(x,i)=>{rect(g,x,hy-52*u,2.2*u,52*u,'#0f1114');rect(g,x+14*u,hy-52*u,2.2*u,52*u,'#0f1114');rect(g,x,hy-52*u,16*u,2*u,'#0f1114');rect(g,x,hy-34*u,16*u,1*u,'#c9ced6');
      for(const sx of [-1,18]){circle(g,x+sx*u,hy-33.5*u,5.5*u,'#0b0c0e');circle(g,x+sx*u,hy-33.5*u,1.4*u,'#d6fb41')}
      for(let k=0;k<4;k++){const y=hy-(4+k*0)*u;circle(g,x+(21+k*3.2)*u,y,1.9*u,'#101216')}});
    rect(g,0,hy-70*u,w,1.1*u,'#d6fb41');glow(g,w*.5,hy-70*u,55*u,'rgba(214,251,65,.16)');
    across(w,s*.5,44*u,x=>{rect(g,x,3*u,18*u,1.6*u,'#eef4ff');glow(g,x+9*u,4*u,20*u,'rgba(220,232,255,.22)')});
    floor(g,w,h,hy,['#23262b','#3a3e45','#202328']);boards(g,w,h,hy,s,'rgba(0,0,0,.22)')},
  loft(g,w,h,hy,s){const u=h/100;
    rect(g,0,0,w,hy,grad(g,0,hy,['#070b1d','#1c1840','#5a2b52']));
    for(let i=0;i<70;i++)rect(g,((rnd(i)*w*1.4+s*.2)%w+w)%w,rnd(i+7)*hy*.55,u*.35,u*.35,'rgba(255,255,255,.6)');
    circle(g,w*.78+s*.12,hy-66*u,5*u,'#f4ecd2');glow(g,w*.78+s*.12,hy-66*u,20*u,'rgba(244,236,210,.25)');
    across(w,s*.5,13*u,(x,i)=>{const bh=(14+rnd(i)*34)*u,bw=(9+rnd(i+3)*4)*u;rect(g,x,hy-bh,bw,bh,'#0c0d1a');
      for(let r=0;r<12;r++)for(let c=0;c<3;c++)if(rnd(i*31+r*7+c)>.62&&r*3.4*u<bh-4*u)rect(g,x+(1.4+c*2.8)*u,hy-bh+(2+r*3.4)*u,1.2*u,1.6*u,rnd(r+c+i)>.5?'#ffcf70':'#7fd8ff')});
    across(w,s,48*u,x=>rect(g,x,0,1.6*u,hy,'#0a0a0d'));rect(g,0,hy-46*u,w,1.1*u,'#0a0a0d');rect(g,0,hy-2.4*u,w,2.4*u,'#0a0a0d');
    floor(g,w,h,hy,['#4a2d28','#2c1b1c','#120d10']);boards(g,w,h,hy,s,'rgba(0,0,0,.35)');glow(g,w*.5,hy+8*u,60*u,'rgba(255,110,150,.14)')},
  beach(g,w,h,hy,s){const u=h/100,sx=w*.66+s*.12;
    rect(g,0,0,w,hy,grad(g,0,hy,['#2b3a72','#8c5a93','#f08a6a','#ffd08a']));
    glow(g,sx,hy-6*u,45*u,'rgba(255,214,140,.65)');circle(g,sx,hy-7*u,8*u,'#ffe2a8');
    rect(g,0,hy-5*u,w,5*u,grad(g,hy-5*u,hy,['#3d5b8c','#28456e']));
    for(let i=0;i<40;i++)rect(g,sx+(rnd(i)-.5)*26*u,hy-5*u+rnd(i+5)*4.6*u,(1+rnd(i+2)*4)*u,.35*u,'rgba(255,220,160,.75)');
    across(w,s*.6,120*u,x=>{g.strokeStyle='#241a2e';g.lineWidth=2.2*u;g.lineCap='round';g.beginPath();g.moveTo(x+10*u,hy);g.quadraticCurveTo(x+7*u,hy-26*u,x+15*u,hy-46*u);g.stroke();
      g.lineWidth=1.3*u;for(const [dx,dy] of [[-16,4],[-12,-7],[0,-11],[12,-6],[15,6]]){g.beginPath();g.moveTo(x+15*u,hy-46*u);g.quadraticCurveTo(x+(15+dx*.55)*u,hy+(-46+dy-6)*u,x+(15+dx)*u,hy+(-46+dy)*u);g.stroke()}});
    floor(g,w,h,hy,['#b98566','#9a6a52','#6b4638']);for(let i=0;i<260;i++)rect(g,rnd(i)*w,hy+rnd(i+1)*(h-hy),u*.4,u*.3,rnd(i+2)>.5?'rgba(255,225,190,.35)':'rgba(60,30,20,.25)')},
  park(g,w,h,hy,s){const u=h/100;
    rect(g,0,0,w,hy,grad(g,0,hy,['#6fb3e6','#b8ddf2','#e9f3e4']));
    across(w,s*.25,70*u,(x,i)=>{for(const [dx,dy,r] of [[0,0,5],[6,-2,6.5],[13,0,4.5]])circle(g,x+dx*u,(16+rnd(i)*10+dy)*u,r*u,'rgba(255,255,255,.85)')});
    across(w,s*.35,60*u,(x,i)=>{g.fillStyle='#8fb88a';g.beginPath();g.ellipse(x,hy,44*u,(14+rnd(i)*9)*u,0,Math.PI,0);g.fill()});
    across(w,s*.7,21*u,(x,i)=>{const t=(13+rnd(i)*13)*u;rect(g,x-.8*u,hy-t*.6,1.6*u,t*.6,'#5a4330');for(const [dx,dy,r,c] of [[0,-1,6,'#3f7a45'],[-4,.12,4.4,'#356a3c'],[4,.08,4.6,'#4a8a4d']])circle(g,x+dx*u,hy-t*.72+dy*u,r*u,c)});
    floor(g,w,h,hy,['#6f9a4c','#557f39','#3b5c2a']);for(let i=0;i<300;i++){const y=hy+rnd(i+1)*(h-hy);rect(g,rnd(i)*w,y,u*.3,u*(.6+(y-hy)/(h-hy)),'rgba(30,60,20,.4)')}},
  zen(g,w,h,hy,s){const u=h/100;
    rect(g,0,0,w,hy,grad(g,0,hy,['#d9cbb3','#efe4cf']));
    across(w,s,62*u,x=>{rect(g,x+6*u,hy-62*u,40*u,62*u,'#f8f2e4');g.strokeStyle='#8a6b48';g.lineWidth=.9*u;g.strokeRect(x+6*u,hy-62*u,40*u,62*u);
      for(let k=1;k<4;k++)rect(g,x+(6+k*10)*u,hy-62*u,.5*u,62*u,'#a8865c');for(let k=1;k<5;k++)rect(g,x+6*u,hy-k*12.4*u,40*u,.5*u,'#a8865c');
      rect(g,x+52*u,hy-7*u,5*u,7*u,'#6d4f37');for(const [dx,top] of [[53,26],[54.5,32],[56,22]]){rect(g,x+dx*u,hy-top*u,.5*u,(top-7)*u,'#5d7a3a');for(let k=0;k<5;k++){g.fillStyle='#6f9446';g.beginPath();g.ellipse(x+(dx+(k%2?1.8:-1.4))*u,hy-(top-k*3.4)*u,2*u,.55*u,k%2?-.5:.5,0,7);g.fill()}}});
    rect(g,0,hy-1.4*u,w,1.4*u,'#8a6b48');glow(g,w*.35,hy-40*u,60*u,'rgba(255,244,214,.55)');
    floor(g,w,h,hy,['#b48c60','#9c764f','#6f5238']);boards(g,w,h,hy,s,'rgba(60,40,20,.28)')}
};
