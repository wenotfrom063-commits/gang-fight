// Fighter rig: limbs are drawn live as smooth tapered tubes, so joints always bend cleanly.
const RAD=Math.PI/180, INK='#1a1420';
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>v<a?a:v>b?b:v, hyp=Math.hypot;
const dirv=a=>[Math.cos(a*RAD),Math.sin(a*RAD)];
const rotv=(x,y,a)=>{const c=Math.cos(a*RAD),s=Math.sin(a*RAD);return[x*c-y*s,x*s+y*c]};
const shade=(hex,f)=>{const n=parseInt(hex.slice(1),16),c=[n>>16,n>>8&255,n&255].map(v=>Math.round(f<0?v*(1+f):v+(255-v)*f));return`rgb(${c})`};

const SPR={};            // rasterised art parts
function loadArt(scale){
  const jobs=[];
  for(const id in ART){SPR[id]={};for(const p in ART[id].parts){const a=ART[id].parts[p];
    jobs.push(new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=a.box[2]*scale;c.height=a.box[3]*scale;c.getContext('2d').drawImage(im,0,0,c.width,c.height);SPR[id][p]={c,b:a.box};ok()};im.onerror=no;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(a.svg)}))}}
  return Promise.all(jobs);
}
const put=(g,s)=>g.drawImage(s.c,s.b[0],s.b[1],s.b[2],s.b[3]);

// ---- tapered tube along A-B-C with a rounded joint
function spine(A,B,C,k){
  const m=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],p=m(B,A,k),q=m(B,C,k),o=[];
  for(let i=0;i<5;i++)o.push(m(A,p,i/5));
  for(let i=0;i<=14;i++){const t=i/14,u=1-t;o.push([u*u*p[0]+2*u*t*B[0]+t*t*q[0],u*u*p[1]+2*u*t*B[1]+t*t*q[1]])}
  for(let i=1;i<=5;i++)o.push(m(q,C,i/5));
  let L=0;o[0][2]=0;for(let i=1;i<o.length;i++){L+=hyp(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]);o[i][2]=L}
  for(const v of o)v[2]/=L||1;return o;
}
function at(sp,t){for(let i=1;i<sp.length;i++)if(t<=sp[i][2]+1e-6){const a=sp[i-1],b=sp[i],u=(t-a[2])/((b[2]-a[2])||1);return[lerp(a[0],b[0],u),lerp(a[1],b[1],u),Math.atan2(b[1]-a[1],b[0]-a[0])]}const n=sp.length;return[sp[n-1][0],sp[n-1][1],Math.atan2(sp[n-1][1]-sp[n-2][1],sp[n-1][0]-sp[n-2][0])]}
function tube(sp,rs,t0,t1,flat){
  const R=t=>{for(let i=1;i<rs.length;i++)if(t<=rs[i][0]){let u=(t-rs[i-1][0])/(rs[i][0]-rs[i-1][0]);u=u*u*(3-2*u);return lerp(rs[i-1][1],rs[i][1],u)}return rs[rs.length-1][1]};
  const ts=[t0];for(const v of sp)if(v[2]>t0+.01&&v[2]<t1-.01)ts.push(v[2]);ts.push(t1);const P=new Path2D(),n=ts.length-1,l=[],r=[];let a0,a1,p0,p1;
  for(let i=0;i<=n;i++){const t=ts[i],p=at(sp,t),q=R(t),nx=-Math.sin(p[2]),ny=Math.cos(p[2]);l.push([p[0]+nx*q,p[1]+ny*q]);r.push([p[0]-nx*q,p[1]-ny*q]);if(!i){a0=p[2];p0=[p[0],p[1],q]}if(i==n){a1=p[2];p1=[p[0],p[1],q]}}
  P.moveTo(l[0][0],l[0][1]);for(const v of l)P.lineTo(v[0],v[1]);
  if(flat)P.lineTo(r[n][0],r[n][1]);else P.arc(p1[0],p1[1],p1[2],a1+Math.PI/2,a1-Math.PI/2,true);
  for(let i=n;i>=0;i--)P.lineTo(r[i][0],r[i][1]);
  P.arc(p0[0],p0[1],p0[2],a0-Math.PI/2,a0-Math.PI*1.5,true);P.closePath();return P;
}
function outline(g,P,w=10){g.strokeStyle=INK;g.lineWidth=w;g.lineJoin='round';g.stroke(P)}
function fillLit(g,P,col,dk,lt,off=7){ // dark base, light body shifted to the upper left, soft rim
  g.fillStyle=dk;g.fill(P);g.save();g.clip(P);g.translate(-off,-off*.7);g.fillStyle=col;g.fill(P);
  g.restore();
}

function gloss(g,sp,r,col,a,b){g.strokeStyle=col;g.globalAlpha*=.5;g.lineWidth=5;g.beginPath();for(let i=0;i<=6;i++){const v=at(sp,lerp(a,b,i/6)),n=v[2]+Math.PI/2,s=Math.cos(n)*-.7+Math.sin(n)*-.7>0?1:-1;g.lineTo(v[0]+Math.cos(n)*r*s,v[1]+Math.sin(n)*r*s)}g.stroke();g.globalAlpha/=.5}
// ---- poses. Arms are angles; legs are foot targets solved with IK so feet stay planted.
const POSE0={hy:300,lean:8,head:0,ru:116,rf:-52,lu:58,lf:-66,rx:-92,ry:0,ra:0,fx:86,fy:0,fa:0,rot:0,spin:0,ox:0,ex:'g'};
const POSES={
 guard:{},
 walk:{lean:10},
 crouch:{hy:200,lean:20,head:-10,ru:104,rf:-60,lu:50,lf:-84,rx:-104,fx:96},
 block:{hy:286,lean:-4,head:8,ru:64,rf:-88,lu:30,lf:-104,rx:-108,fx:80,ex:'hit'},
 cblock:{hy:196,lean:10,head:4,ru:62,rf:-90,lu:30,lf:-104,rx:-104,fx:92,ex:'hit'},
 rise:{hy:330,lean:6,head:-4,ru:140,rf:-10,lu:40,lf:-50,rx:-40,ry:70,ra:40,fx:60,fy:130,fa:10},
 fall:{hy:330,lean:10,head:6,ru:170,rf:-60,lu:10,lf:-70,rx:-70,ry:40,ra:24,fx:60,fy:20,fa:14},
 jabW:{hy:296,lean:2,ru:124,rf:-58,lu:92,lf:-86,ox:-8,ex:'atk'},
 jab:{hy:292,lean:18,head:-8,ru:128,rf:-58,lu:-6,lf:-3,rx:-122,ra:0,fx:104,ox:26,ex:'atk'},
 crossW:{hy:290,lean:-4,ru:158,rf:-30,lu:50,lf:-70,ox:0,ex:'atk'},
 cross:{hy:276,lean:30,head:-16,ru:2,rf:-6,lu:96,lf:-96,rx:-150,ra:18,ry:6,fx:120,ox:52,ex:'atk'},
 upW:{hy:226,lean:24,head:-4,ru:140,rf:50,lu:66,lf:-60,rx:-100,fx:104,ex:'atk'},
 upper:{hy:338,lean:-14,head:-12,ru:-62,rf:-86,lu:100,lf:-50,rx:-62,ra:26,ry:8,fx:70,ox:44,ex:'atk'},
 kickW:{hy:304,lean:-8,head:4,ru:130,rf:-40,lu:70,lf:-70,rx:-40,fx:70,fy:150,fa:-6,ex:'atk'},
 kick:{hy:308,lean:-26,head:14,ru:150,rf:-6,lu:80,lf:-50,rx:-34,fx:372,fy:312,fa:-72,ox:28,ex:'atk'},
 roundW:{hy:280,lean:10,ru:110,rf:-30,lu:40,lf:-60,rx:-60,fx:40,fy:60,ex:'atk'},
 round:{hy:318,lean:-38,head:20,ru:168,rf:10,lu:110,lf:-10,rx:-20,fx:345,fy:478,fa:-84,ox:40,ex:'atk'},
 cpunch:{hy:196,lean:30,head:-14,ru:120,rf:-58,lu:2,lf:0,rx:-116,fx:100,ox:20,ex:'atk'},
 sweepW:{hy:190,lean:6,ru:150,rf:60,lu:60,lf:-60,rx:-80,fx:60,fy:20,ex:'atk'},
 sweep:{hy:168,lean:-24,head:14,ru:140,rf:96,lu:60,lf:-40,rx:-60,fx:345,fy:10,fa:-24,ox:20,ex:'atk'},
 airK:{hy:330,lean:-10,head:4,ru:160,rf:30,lu:60,lf:-40,rx:-20,ry:150,ra:50,fx:330,fy:120,fa:-44,ex:'atk'},
 airP:{hy:330,lean:30,head:-14,ru:150,rf:-40,lu:34,lf:30,rx:-90,ry:90,ra:50,fx:30,fy:120,fa:20,ex:'atk'},
 hitH:{hy:292,lean:-26,head:-24,ru:140,rf:70,lu:70,lf:-14,rx:-126,fx:60,fa:-8,ox:-26,ex:'hit'},
 hitL:{hy:272,lean:34,head:14,ru:100,rf:10,lu:80,lf:50,rx:-110,fx:70,ox:-34,ex:'hit'},
 fly:{hy:150,lean:-20,head:-18,ru:60,rf:20,lu:26,lf:-6,rx:20,ry:-150,ra:10,fx:120,fy:-110,fa:0,rot:-62,ex:'hit'},
 down:{hy:66,lean:-4,head:-4,ru:120,rf:84,lu:40,lf:86,rx:-10,ry:-270,ra:20,fx:86,fy:-230,fa:20,rot:-86,ex:'hit'},
 getup:{hy:170,lean:44,head:-14,ru:80,rf:60,lu:60,lf:80,rx:-90,ra:40,ry:10,fx:70,ex:'hit'},
 dash:{hy:270,lean:34,head:-18,ru:170,rf:120,lu:40,lf:-40,rx:-170,ra:40,ry:30,fx:110,ex:'atk'},
 back:{hy:290,lean:-14,head:6,ru:110,rf:-60,lu:50,lf:-90,rx:-60,fx:140,fa:-14,fy:14},
 charge:{hy:250,lean:-6,head:0,ru:116,rf:34,lu:98,lf:158,rx:-130,fx:110,ex:'atk'},
 blast:{hy:262,lean:22,head:-10,ru:14,rf:-8,lu:12,lf:-6,rx:-160,ra:14,fx:124,ox:20,ex:'atk'},
 power:{hy:268,lean:-10,head:-14,ru:150,rf:-40,lu:30,lf:-140,rx:-120,fx:110,ex:'atk'},
 cast:{hy:312,lean:-8,head:-10,ru:-130,rf:-80,lu:-50,lf:-100,rx:-80,fx:80,ex:'atk'},
 slamU:{hy:330,lean:-18,head:-10,ru:-110,rf:-70,lu:-80,lf:-110,rx:-50,ry:130,ra:40,fx:70,fy:150,fa:10,ex:'atk'},
 slamD:{hy:176,lean:44,head:-20,ru:70,rf:66,lu:66,lf:80,rx:-130,ra:20,fx:110,ex:'atk'},
 spinA:{hy:330,lean:4,ru:178,rf:176,lu:2,lf:4,rx:-10,fx:345,fy:300,fa:-74,ex:'atk'},
 win:{hy:346,lean:-4,head:-4,ru:126,rf:42,lu:-66,lf:-94,rx:-38,fx:44,ex:'win'},
 win2:{hy:338,lean:-6,head:-6,ru:-118,rf:-84,lu:-62,lf:-96,rx:-56,fx:60,ex:'win'},
 lose:{hy:150,lean:36,head:26,ru:92,rf:80,lu:80,lf:92,rx:-90,ra:40,ry:10,fx:70,ex:'hit'}
};
for(const k in POSES)POSES[k]=Object.assign({},POSE0,POSES[k]);
const PKEYS=Object.keys(POSE0).filter(k=>k!='ex');
const mixPose=(o,a,b,t)=>{for(const k of PKEYS)o[k]=a[k]+(b[k]-a[k])*t;o.ex=t>.35?b.ex:a.ex;return o};

function ik(H,F,a,b,s){let dx=F[0]-H[0],dy=F[1]-H[1],d=hyp(dx,dy),m=(a+b)*.998;if(d>m){dx*=m/d;dy*=m/d;d=m}d=Math.max(d,60);const A=Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1)),t=Math.atan2(dy,dx)-A*s;const K=[H[0]+Math.cos(t)*a,H[1]+Math.sin(t)*a];return[K,[H[0]+dx,H[1]+dy]]}

// Work out every joint (local space, feet at y=0, facing right)
function solve(id,p,o){
  const C=ART[id],f=C.f,T=f?205:215,hw=f?26:24,U=f?104:112,L=f?100:106,root=[p.ox,-p.hy];
  const W=(x,y)=>{const r=rotv(x,y,p.lean);return[root[0]+r[0],root[1]+r[1]]};
  const j={root,neck:W(4,-T),sr:W(-C.sh+4,-T+30),sl:W(C.sh-2,-T+30)};
  for(const s of'rl'){const A=j['s'+s],a=dirv(p[s+'u']),b=dirv(p[s+'f']),E=[A[0]+a[0]*U,A[1]+a[1]*U];j['e'+s]=E;j['w'+s]=[E[0]+b[0]*L,E[1]+b[1]*L]}
  const h=dirv(p.lean-90);j.head=[j.neck[0]+h[0]*60,j.neck[1]+h[1]*60];
  j.hr=[root[0]-hw,root[1]+6];j.hl=[root[0]+hw,root[1]+6];
  [j.kr,j.ar]=ik(j.hr,[p.rx,-37-p.ry],158,160,1);[j.kl,j.al]=ik(j.hl,[p.fx,-37-p.fy],158,160,1);
  return j;
}
const LEGR={m:b=>[[0,43*b],[.25,41*b],[.52,32*b],[.7,31*b],[1,27*b]],f:()=>[[0,41],[.25,40],[.52,29],[.7,27],[1,25]]};
function drawRig(g,id,p,hair,lag){
  const C=ART[id],S=SPR[id],f=C.f,b=f?1:C.big,j=solve(id,p),k=C.skin,kd=C._kd||(C._kd=shade(k,-.24)),kl=C._kl||(C._kl=shade(k,.35)),bd=C._bd||(C._bd=shade(C.bot,-.3)),bl=C._bl||(C._bl=shade(C.bot,.22)),td=C._td||(C._td=shade(C.top,-.2));
  g.lineCap='round';
  const headA=p.lean*.35+p.head+(lag||0);
  if(S.back){g.save();g.translate(...j.head);g.rotate((headA+(hair||0))*RAD);put(g,S.back);g.restore()}
  // legs
  const rs=f?LEGR.f():LEGR.m(b),legs=[],shoes=()=>{for(const s of'rl'){g.save();g.translate(...j['a'+s]);g.rotate(p[s=='r'?'ra':'fa']*RAD);put(g,S.shoe);g.restore()}};
  const sp={r:spine(j.hr,j.kr,j.ar,.24),l:spine(j.hl,j.kl,j.al,.24)};
  for(const s of'rl')legs.push(tube(sp[s],C.shorts?[[0,46],[.4,46],[1,46]]:rs,0,C.shorts?.44:.965,1));
  if(C.shorts)for(const s of'rl'){const P=tube(sp[s],[[0,40],[.5,30],[.68,31],[1,17]],.3,1);outline(g,P);fillLit(g,P,k,kd,kl)}
  else for(const s of'rl'){const P=tube(sp[s],[[0,20],[1,16]],.92,1);outline(g,P);g.fillStyle=kd;g.fill(P)}
  shoes();
  const pel=new Path2D(),hb=36*b;pel.arc(j.hr[0],j.hr[1],hb,0,7);pel.moveTo(j.hl[0]+hb,j.hl[1]);pel.arc(j.hl[0],j.hl[1],hb,0,7);
  const pw=C.wa,w1=rotv(-pw,-50,p.lean*.7),w2=rotv(pw,-50,p.lean*.7),R0=j.root;
  const pb=new Path2D();pb.moveTo(j.hr[0]-hb,j.hr[1]);pb.lineTo(R0[0]+w1[0],R0[1]+w1[1]);pb.lineTo(R0[0]+w2[0],R0[1]+w2[1]);pb.lineTo(j.hl[0]+hb,j.hl[1]);pb.lineTo(j.hl[0],j.hl[1]+hb*.8);pb.lineTo(j.hr[0],j.hr[1]+hb*.8);pb.closePath();
  outline(g,legs[0]);outline(g,pel);outline(g,pb);fillLit(g,legs[0],C._b2||(C._b2=shade(C.bot,-.12)),bd,0);outline(g,legs[1]);
  g.fillStyle=C.bot;g.fill(pel);g.fill(pb);fillLit(g,legs[1],C.bot,bd);gloss(g,sp.l,24*b,bl,.14,C.shorts?.34:.4);
  g.strokeStyle=bd;g.lineWidth=3.5;g.beginPath();for(const s of'rl'){const q=at(sp[s],.5),n=q[2]+Math.PI/2;if(!C.shorts){g.moveTo(q[0]-Math.cos(n)*14,q[1]-Math.sin(n)*14);g.quadraticCurveTo(q[0]+Math.cos(q[2])*8,q[1]+Math.sin(q[2])*8,q[0]+Math.cos(n)*12,q[1]+Math.sin(n)*12)}}g.stroke();
  // torso
  g.save();g.translate(...j.root);g.rotate(p.lean*RAD);put(g,S.torso);g.restore();
  const arm=s=>{
    const q=spine(j['s'+s],j['e'+s],j['w'+s],.32),P=tube(q,f?[[0,21],[.2,21],[.5,17],[.66,17.5],[1,12.5]]:[[0,29*b],[.22,29*b],[.5,22*b],[.66,24*b],[1,16*b]],0,1);
    outline(g,P);fillLit(g,P,k,kd,0,6);gloss(g,q,f?9:12,kl,.55,.74);
    if(C.wrap){const w=tube(q,[[0,20],[1,20]],.8,1);outline(g,w,9);fillLit(g,w,'#f0eadb','#c9bfaa',0,5);g.strokeStyle='#b9ae98';g.lineWidth=2.5;g.beginPath();for(const t of[.85,.9,.95]){const v=at(q,t),nx=-Math.sin(v[2])*17,ny=Math.cos(v[2])*17;g.moveTo(v[0]-nx,v[1]-ny);g.lineTo(v[0]+nx,v[1]+ny)}g.stroke()}
    if(!C.wrap&&s=='l'){const v=at(q,.86),r=f?14:20,nx=-Math.sin(v[2])*r,ny=Math.cos(v[2])*r,cc={titan:'#c9ced8',blaze:'#d8c7a4',bloom:'#2a2a33',storm:'#8f8a92'}[id];g.beginPath();g.moveTo(v[0]-nx,v[1]-ny);g.lineTo(v[0]+nx,v[1]+ny);g.strokeStyle=INK;g.lineWidth=17;g.stroke();g.strokeStyle=cc;g.lineWidth=9;g.stroke();if(id=='titan'){g.beginPath();g.arc(v[0],v[1],11,0,7);g.fillStyle='#20242e';g.fill();g.strokeStyle='#dfe3ea';g.lineWidth=4;g.stroke()}}
    const a=p[s+'f'],w=j['w'+s],d=dirv(a),z=f?.86:1;g.save();g.translate(w[0]+d[0]*11,w[1]+d[1]*11);g.rotate(a*RAD);g.scale(z,s=='l'?z:-z);put(g,S.fist);g.restore();
    if(!f){const sl=tube(q,[[0,32*b],[.2,33*b],[1,35*b]],0,.37,1);outline(g,sl);fillLit(g,sl,C.top,td,0,6);
      if(id=='volt'){g.save();g.clip(sl);g.strokeStyle='#f5f2ee';g.lineWidth=7;g.beginPath();for(let i=0;i<6;i++){const v=at(q,.03+i*.06),r=[12,16,10,17,13,15][i],nx=-Math.sin(v[2])*r,ny=Math.cos(v[2])*r;g.moveTo(v[0]-nx,v[1]-ny);g.lineTo(v[0]+nx,v[1]+ny)}g.stroke();g.restore()}}
  };
  arm('r');
  g.save();g.translate(...j.head);g.rotate(headA*RAD);put(g,S['h_'+p.ex]);g.restore();
  arm('l');
  return j;
}
