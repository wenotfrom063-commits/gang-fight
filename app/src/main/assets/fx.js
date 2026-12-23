// Particles, glows, beams, screen effects
const TAU=Math.PI*2, rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const GLOW={};
function glow(col){ // pre-rendered soft light, one per colour
  if(GLOW[col])return GLOW[col];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64),n=parseInt(col.slice(1),16),q=`${n>>16},${n>>8&255},${n&255}`;
  r.addColorStop(0,`rgba(255,255,255,1)`);r.addColorStop(.14,`rgba(255,255,255,.85)`);r.addColorStop(.3,`rgba(${q},.7)`);r.addColorStop(.6,`rgba(${q},.22)`);r.addColorStop(1,`rgba(${q},0)`);g.fillStyle=r;g.fillRect(0,0,128,128);return GLOW[col]=c}
function halo(g,x,y,r,col,a=1){if(r<=0||a<=0)return;g.globalAlpha=Math.min(1,a);g.drawImage(glow(col),x-r,y-r,r*2,r*2);g.globalAlpha=1}
const FX={p:[],rings:[],stars:[],trails:[],texts:[],ghosts:[],decals:[],shake:0,flash:0,flashCol:'#fff',dark:0,darkT:0,lines:0,lineCol:'#fff',
  clear(){this.p.length=this.rings.length=this.stars.length=this.texts.length=this.ghosts.length=this.decals.length=0;this.trails.length=0;this.shake=this.flash=this.dark=this.darkT=this.lines=0},
  add(o){if(this.p.length<420)this.p.push(Object.assign({x:0,y:0,vx:0,vy:0,g:0,d:1,r:6,t:0,l:.5,c:'#ffffff',k:'glow',a:rnd(TAU),w:0},o))},
  hit(x,y,pow,dir,col='#ffb02e'){
    this.stars.push({x,y,r:46+pow*46,t:0,l:.16+pow*.07,a:rnd(TAU),c:col});
    this.rings.push({x,y,r:20,v:520+pow*500,t:0,l:.26+pow*.1,c:col,w:16+pow*12});
    for(let i=0;i<10+pow*18;i++){const a=rnd(-1.1,1.1)+(dir>0?0:Math.PI),v=rnd(260,900)*(.7+pow*.6);this.add({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120,g:900,d:3,r:rnd(5,12),l:rnd(.2,.5),c:col,k:'spark'})}
    for(let i=0;i<4;i++)this.add({x,y,vx:rnd(-160,160),vy:rnd(-160,160),r:rnd(40,80)*(1+pow),l:.22,c:col,d:4});
    this.shake=Math.max(this.shake,6+pow*16)},
  guard(x,y,dir){this.rings.push({x,y,r:16,v:420,t:0,l:.25,c:'#7fd4ff',w:14});for(let i=0;i<12;i++){const a=rnd(-1.4,1.4)+(dir>0?0:Math.PI);this.add({x,y,vx:Math.cos(a)*rnd(200,560),vy:Math.sin(a)*rnd(200,560),d:4,r:rnd(5,9),l:.28,c:'#9fe0ff',k:'spark'})}halo;this.shake=Math.max(this.shake,4)},
  dust(x,y,n,dir=0,s=1){for(let i=0;i<n;i++)this.add({x:x+rnd(-24,24),y:y-rnd(0,10),vx:dir*rnd(60,260)+rnd(-110,110)*s,vy:-rnd(20,130)*s,d:3.2,g:-60,r:rnd(14,34)*s,l:rnd(.35,.7),k:'dust',c:'#d9c9b8'})},
  boom(x,y,col,s=1){this.rings.push({x,y,r:30,v:1500*s,t:0,l:.45,c:col,w:40},{x,y,r:10,v:900*s,t:0,l:.5,c:'#ffffff',w:22});for(let i=0;i<34;i++){const a=rnd(TAU),v=rnd(200,1300)*s;this.add({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,d:3,r:rnd(6,16),l:rnd(.3,.8),c:col,k:'spark'})}for(let i=0;i<9;i++)this.add({x:x+rnd(-50,50),y:y+rnd(-50,50),vx:rnd(-200,200),vy:rnd(-260,60),d:3,r:rnd(90,190)*s,l:rnd(.25,.5),c:col});this.shake=Math.max(this.shake,30*s);this.flash=.55;this.flashCol='#ffffff'},
  step(dt){
    for(const L of[this.p,this.rings,this.stars,this.texts,this.ghosts,this.decals])for(let i=L.length-1;i>=0;i--){const q=L[i];q.t+=dt;if(q.t>=q.l){L[i]=L[L.length-1];L.pop();continue}
      if(L===this.p){const f=Math.exp(-q.d*dt);q.vx*=f;q.vy=q.vy*f+q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.a+=q.w*dt;if(q.fn)q.fn(q,dt)}else if(q.v)q.r+=q.v*dt*(1-q.t/q.l)}
    this.shake*=Math.exp(-9*dt);if(this.shake<.3)this.shake=0;this.flash=Math.max(0,this.flash-dt*3.4);this.dark+=(this.darkT-this.dark)*Math.min(1,dt*9);this.lines=Math.max(0,this.lines-dt*2)},
  back(g){for(const q of this.decals){const u=1-q.t/q.l;g.globalAlpha=u*.8;g.strokeStyle='#1b1220';g.lineWidth=5;g.lineCap='round';for(const c of q.c){g.beginPath();g.moveTo(q.x,q.y);for(const v of c)g.lineTo(q.x+v[0],q.y+v[1]);g.stroke()}}g.globalAlpha=1;
    for(const q of this.p)if(q.k=='dust'){const u=q.t/q.l;g.globalAlpha=.42*(1-u);g.fillStyle=q.c;g.beginPath();g.arc(q.x,q.y,q.r*(.5+u),0,TAU);g.fill()}g.globalAlpha=1},
  front(g){
    g.save();g.globalCompositeOperation='lighter';
    for(const q of this.p){const u=q.t/q.l;
      if(q.k=='glow')halo(g,q.x,q.y,q.r*(1-u*.5),q.c,(1-u)*(q.o||.9));
      else if(q.k=='spark'){const v=hyp(q.vx,q.vy),L=Math.min(70,v*.05)+q.r;g.globalAlpha=1-u*u;g.strokeStyle=q.c;g.lineWidth=q.r*.8*(1-u)+1;g.lineCap='round';g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-q.vx/(v||1)*L,q.y-q.vy/(v||1)*L);g.stroke();g.strokeStyle='#fff';g.lineWidth=q.r*.3*(1-u)+.5;g.stroke()}}
    g.globalAlpha=1;g.globalCompositeOperation='source-over';
    for(const q of this.p)if(q.k=='petal'){const u=q.t/q.l;g.save();g.translate(q.x,q.y);g.rotate(q.a);g.scale(1,Math.cos(q.a*2.3)*.6+.5);g.globalAlpha=Math.min(1,(1-u)*2);g.fillStyle=q.c;g.beginPath();g.moveTo(-q.r,0);g.quadraticCurveTo(0,-q.r*.9,q.r,0);g.quadraticCurveTo(0,q.r*.9,-q.r,0);g.fill();g.restore()}
    g.globalAlpha=1;
    for(const q of this.rings){const u=q.t/q.l;g.globalAlpha=(1-u)*.9;g.strokeStyle=q.c;g.lineWidth=q.w*(1-u)+1;g.beginPath();g.ellipse(q.x,q.y,q.r,q.r*(q.fl||1),0,0,TAU);g.stroke();g.strokeStyle='#fff';g.lineWidth*=.35;g.stroke()}
    for(const q of this.stars){const u=q.t/q.l,R=q.r*(.55+Math.sqrt(u)*.75),n=9;g.save();g.translate(q.x,q.y);g.rotate(q.a);g.globalAlpha=1-u*u;for(const[k,c]of[[1.18,INK],[1,q.c],[.6,'#fff']]){g.fillStyle=c;g.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n,r=R*k*(i%2?.36:(i%4?1.25:.86));g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill()}g.restore()}
    g.restore()}
};
function ribbon(g,pts,col,w){ // swoosh that follows a fist or a foot
  if(pts.length<3)return;g.save();g.globalCompositeOperation='lighter';const n=pts.length;
  for(const[c,k,a]of[[col,1,.55],['#ffffff',.42,.8]]){g.fillStyle=c;g.globalAlpha=a;g.beginPath();const L=[],R=[];
    for(let i=0;i<n;i++){const p=pts[i],q=pts[Math.min(n-1,i+1)],o=pts[Math.max(0,i-1)],dx=q[0]-o[0],dy=q[1]-o[1],m=hyp(dx,dy)||1,z=w*k*Math.pow(i/(n-1),1.4);L.push([p[0]-dy/m*z,p[1]+dx/m*z]);R.push([p[0]+dy/m*z,p[1]-dx/m*z])}
    for(const v of L)g.lineTo(v[0],v[1]);for(let i=n-1;i>=0;i--)g.lineTo(R[i][0],R[i][1]);g.fill()}g.restore()}
function bolt(g,x0,y0,x1,y1,j,w,col){g.beginPath();g.moveTo(x0,y0);const n=Math.max(3,hyp(x1-x0,y1-y0)/46|0);for(let i=1;i<n;i++)g.lineTo(lerp(x0,x1,i/n)+rnd(-j,j),lerp(y0,y1,i/n)+rnd(-j,j));g.lineTo(x1,y1);g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';g.stroke();g.strokeStyle='#fff';g.lineWidth=w*.4;g.stroke()}
function beamDraw(g,x,y,x1,r,t,col,col2){ // wide energy beam with a churning edge
  const d=x1>x?1:-1,L=Math.abs(x1-x);g.save();g.translate(x,y);g.scale(d,1);g.globalCompositeOperation='lighter';
  const edge=(R,am,sp,a,c)=>{g.fillStyle=c;g.globalAlpha=a;g.beginPath();g.moveTo(-R*.5,0);g.quadraticCurveTo(-R*.4,-R,R*.7,-R);const n=22;for(let i=1;i<=n;i++){const u=i/n;g.lineTo(R*.7+(L-R*.7)*u,-R*(1+Math.sin(u*16-t*sp)*am+Math.sin(u*37-t*sp*1.7)*am*.5))}for(let i=n;i>=1;i--){const u=i/n;g.lineTo(R*.7+(L-R*.7)*u,R*(1+Math.sin(u*14-t*sp+2)*am+Math.sin(u*33-t*sp*1.5)*am*.5))}g.lineTo(R*.7,R);g.quadraticCurveTo(-R*.4,R,-R*.5,0);g.fill()};
  edge(r*1.7,.1,30,.22,col);edge(r*1.25,.12,38,.4,col);edge(r*.92,.1,46,.65,col2);edge(r*.6,.08,52,.95,'#ffffff');
  g.globalAlpha=.8;for(let i=0;i<3;i++)bolt(g,0,rnd(-r,r),L,rnd(-r*1.2,r*1.2),r*.5,4,col2);
  g.globalAlpha=1;g.restore();g.save();g.globalCompositeOperation='lighter';halo(g,x,y,r*3.4,col,1);halo(g,x,y,r*1.8,'#ffffff',.8);halo(g,x1,y,r*4,col,1);halo(g,x1,y,r*2.2,'#ffffff',.9);g.restore()}
