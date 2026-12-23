'use strict';
const $=q=>document.querySelector(q), S=.56, ids=Object.keys(ART);
const store={get(k,d){try{const v=localStorage.getItem('gf_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('gf_'+k,JSON.stringify(v))}catch(e){}}};
// ---------- roster
const INFO={
 volt:{n:'VOLT',c:'#2fa8ff',c2:'#a6ecff',sp:'Gigawatt Beam',d:'A full-screen lightning blast',spd:1.02,pow:1},
 duke:{n:'DUKE',c:'#ffb21e',c2:'#ffe9a0',sp:'Golden Quake',d:'Leaps up and slams the ground',spd:1.08,pow:1.42},
 titan:{n:'TITAN',c:'#ff4a2e',c2:'#ffb070',sp:'Meteor Rush',d:'A burning charge and a fist flurry',spd:.9,pow:.93},
 storm:{n:'STORM',c:'#a45bff',c2:'#e2c4ff',sp:'Violet Cyclone',d:'Spins into a drilling tornado',spd:1.08,pow:.96},
 blaze:{n:'BLAZE',c:'#ff8a1e',c2:'#fff0a0',sp:'Solar Barrage',d:'Fires a storm of tiny suns',spd:1.04,pow:.94},
 bloom:{n:'BLOOM',c:'#ff4f9e',c2:'#ffc4e0',sp:'Petal Nova',d:'A ring of petals that explodes',spd:1.06,pow:.97}};
const names=store.get('names',{}), NAME=id=>names[id]||INFO[id].n;
// ---------- moves: k = [time, pose], on = active window
const MV={
 jab:{d:.27,k:[[.035,'jabW'],[.075,'jab'],[.14,'jab'],[.27,'guard']],on:[.06,.13],lim:'wl',reach:226,hh:300,dmg:42,kb:230,stun:.27,stop:.055,step:300,next:'cross',pw:0},
 cross:{d:.34,k:[[.06,'crossW'],[.115,'cross'],[.19,'cross'],[.34,'guard']],on:[.09,.17],lim:'wr',reach:244,hh:300,dmg:54,kb:280,stun:.32,stop:.075,step:460,next:'upper',pw:.3},
 upper:{d:.52,k:[[.09,'upW'],[.16,'upper'],[.3,'upper'],[.52,'guard']],on:[.12,.24],lim:'wr',reach:205,hh:290,dmg:78,kb:260,stun:.5,stop:.13,step:420,launch:900,pw:.9},
 kick:{d:.38,k:[[.08,'kickW'],[.135,'kick'],[.21,'kick'],[.38,'guard']],on:[.11,.2],lim:'al',reach:282,hh:240,dmg:60,kb:380,stun:.33,stop:.08,step:260,next:'round',pw:.4},
 round:{d:.56,k:[[.1,'roundW'],[.19,'round'],[.3,'round'],[.56,'guard']],on:[.15,.27],lim:'al',reach:286,hh:320,dmg:92,kb:760,stun:.6,stop:.14,step:420,spin:[.02,.17],launch:520,pw:1},
 cpunch:{d:.26,k:[[.07,'cpunch'],[.13,'cpunch'],[.26,'crouch']],on:[.05,.12],lim:'wl',reach:215,hh:150,dmg:38,kb:240,stun:.26,stop:.05,step:120,crouch:1,next:'upper',pw:0},
 sweep:{d:.48,k:[[.09,'sweepW'],[.15,'sweep'],[.25,'sweep'],[.48,'crouch']],on:[.12,.24],lim:'al',reach:276,hh:20,dmg:66,kb:300,stun:.5,stop:.1,step:200,crouch:1,low:1,launch:380,pw:.6},
 airP:{d:.34,k:[[.07,'airP'],[.24,'airP'],[.34,'fall']],on:[.05,.26],lim:'wl',reach:205,hh:190,dmg:56,kb:260,stun:.36,stop:.08,air:1,pw:.4},
 airK:{d:.42,k:[[.08,'airK'],[.32,'airK'],[.42,'fall']],on:[.06,.34],lim:'al',reach:255,hh:120,dmg:70,kb:420,stun:.42,stop:.1,air:1,pw:.6}};
const G={mode:'load',f:[],pr:[],t:0,stop:0,slow:1,slowT:0,freeze:null,cam:{x:1100,y:0,z:1.08},stage:0,time:60,round:1,wins:[0,0],demo:true,lvl:1,msg:null,arc:null,hits:[0,0]};
const outE=t=>1-Math.pow(1-t,4), inOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

class Fighter{
  constructor(id,x,dir,cpu){this.id=id;this.I=INFO[id];this.k=S*ART[id].k;this.cpu=cpu;this.in={l:0,r:0,u:0,d:0,b:0};this.buf={};this.en=0;this.ai={t:0,go:0};this.reset(x,dir)}
  reset(x,dir){Object.assign(this,{x,y:0,vx:0,vy:0,dir,st:'idle',t:0,hp:1000,lag:1000,ph:rnd(6),pose:Object.assign({},POSES.guard),from:null,mv:null,did:false,sq:1,sv:0,hair:0,hv:0,head:0,hdv:0,flash:0,tr:[],stun:0,inv:0,combo:0,comboT:0,comboD:0,comboS:0,spin:0,sup:null,rot:0,fullS:0,blk:0,tap:{k:0,t:-9},gT:0,face:null,face0:0})}
  set(st){this.st=st;this.t=0;this.from=Object.assign({},this.pose)}
  start(n){const m=MV[n];this.mv=m;this.mn=n;this.did=false;this.tr.length=0;this.set('atk');if(!m.air)this.vx=this.dir*m.step*this.I.spd;AU.play('swing',m.pw);if(m.pw>.8)FX.dust(this.x-this.dir*40,GY,5,-this.dir)}
  want(k){if(G.t-(this.buf[k]??-9)<.2){this.buf[k]=-9;return true}return false}
  get air(){return this.y>0||this.vy>0}
  get busy(){return this.st!='idle'}
  pt(lim){ // world position of a joint
    const p=this.pose,j=solve(this.id,p);let v=j[lim]||[0,-300];if(lim=='wl'||lim=='wr'){const d=dirv(p[lim=='wl'?'lf':'rf']);v=[v[0]+d[0]*24,v[1]+d[1]*24]}
    if(p.rot){const r=rotv(v[0]-p.ox,v[1]+p.hy,p.rot);v=[r[0]+p.ox,r[1]-p.hy]}
    return[this.x+v[0]*Math.cos(p.spin)*this.dir*this.k,GY-this.y+v[1]*this.k*this.sq]}
  step(dt){
    const e=this.foe,i=this.in;this.t+=dt;this.inv=Math.max(0,this.inv-dt);this.flash=Math.max(0,this.flash-dt*9);
    this.lag+=(this.hp-this.lag)*(this.st=='hit'||this.st=='launch'?0:Math.min(1,dt*5));
    if(G.mode=='fight'&&G.live&&!this.sup){this.en=Math.min(100,this.en+dt*2.2)}
    if(this.en>=100&&!this.fullS){this.fullS=1;if(!G.demo&&!this.cpu)AU.play('full')}if(this.en<100)this.fullS=0;
    const live=G.live,g=2700;let tgt=null,rate=20;
    if(this.st=='idle'){
      if(!this.air){if(e&&Math.abs(e.x-this.x)>12&&e.st!='down')this.dir=e.x>this.x?1:-1;
        const mv=live?(i.r?1:0)-(i.l?1:0):0,cr=live&&i.d,bl=live&&i.b;this.blk=bl;
        if(live&&this.en>=100&&this.want('s'))return this.superStart();
        if(live&&this.want('p')){this.start(cr?'cpunch':'jab');return}
        if(live&&this.want('k')){this.start(cr?'sweep':'kick');return}
        if(live&&!bl&&(i.u||this.want('j'))){this.vy=1120;this.vx=mv*430*this.I.spd;this.sv=5;AU.play('jump');FX.dust(this.x,GY,6);this.y=.1;return}
        if(live&&this.dq){const d=this.dq;this.dq=0;this.vx=d*1050*this.I.spd;this.dd=d;this.set('dash');AU.play('dash');FX.dust(this.x,GY,9,-d);this.gT=0;return}
        const sp=(mv==this.dir?330:270)*this.I.spd,v=bl||cr?0:mv*sp;this.vx+=(v-this.vx)*Math.min(1,dt*16);
        this.ph+=dt*(Math.abs(this.vx)>30?this.vx*this.dir/34:0);tgt=this.loco(cr,bl);rate=bl||cr?26:18}
      else{if(live&&this.want('p')){this.start('airP');return}if(live&&this.want('k')){this.start('airK');return}
        if(live)this.vx+=((i.r?1:0)-(i.l?1:0))*620*dt;tgt=this.vy>-80?POSES.rise:POSES.fall;rate=15}
    }else if(this.st=='dash'){tgt=this.dd==this.dir?POSES.dash:POSES.back;rate=30;this.vx*=Math.exp(-3.2*dt);this.gT-=dt;if(this.gT<0){this.gT=.045;this.ghost()}
      if(this.t>.05&&live){if(this.want('p')){this.start('cross');this.vx=this.dir*700;return}if(this.want('k')){this.start('round');this.vx=this.dir*760;return}}
      if(this.t>.24)this.set('idle')
    }else if(this.st=='atk'){const m=this.mv;tgt=null;this.keys(m.k);
      if(m.spin){const u=clamp((this.t-m.spin[0])/(m.spin[1]-m.spin[0]),0,1);this.pose.spin=u*TAU}
      if(!this.air)this.vx*=Math.exp(-7*dt);
      if(this.t>m.on[0]-.05&&this.t<m.on[1]+.03){const p=this.pt(m.lim);this.tr.push([p[0],p[1],G.t])}
      if(!this.did&&this.t>=m.on[0]&&this.t<=m.on[1])this.tryHit(m);
      if(this.did&&live&&this.t>m.on[0]+.03){ // cancels make combos flow
        if(this.en>=100&&!m.air&&this.want('s'))return this.superStart();
        if(this.want('p')){const n=this.mn=='jab'?'cross':this.mn=='cross'||this.mn=='cpunch'||this.mn=='kick'?'upper':null;if(n){this.start(n);return}}
        if(this.want('k')){const n=this.mn=='kick'||this.mn=='cross'||this.mn=='upper'?'round':this.mn=='jab'?'kick':this.mn=='cpunch'?'sweep':null;if(n){this.start(n);return}}}
      if(this.t>=m.d){this.pose.spin=0;this.set('idle')}
    }else if(this.st=='hit'){tgt=this.hl?POSES.hitL:POSES.hitH;rate=34;this.vx*=Math.exp(-6*dt);if(this.t>this.stun)this.set('idle')
    }else if(this.st=='bstun'){tgt=i.d?POSES.cblock:POSES.block;rate=30;this.vx*=Math.exp(-8*dt);if(this.t>.2)this.set('idle')
    }else if(this.st=='launch'){tgt=POSES.fly;rate=16;if(this.y<=0&&this.vy<=0&&this.t>.08){FX.dust(this.x,GY,14,0,1.3);AU.play('land');FX.shake=Math.max(FX.shake,9);this.sq=.8;this.vx*=.4;this.set('down')}
    }else if(this.st=='down'){tgt=POSES.down;rate=24;this.vx*=Math.exp(-6*dt);this.inv=.1;if(this.t>.5&&this.hp>0&&G.live)this.set('getup')
    }else if(this.st=='getup'){tgt=this.t<.18?POSES.getup:POSES.guard;rate=16;this.inv=.35;if(this.t>.36)this.set('idle')
    }else if(this.st=='super'){this.sup.t+=dt;SUPER[this.id](this,this.sup,dt);if(!this.sup){this.pose.spin=0;this.set('idle')}
    }else if(this.st=='win'){tgt=this.t%2.4<1.2?POSES.win:POSES.win2;rate=9;this.vx*=Math.exp(-9*dt)}
    else if(this.st=='lose'){tgt=POSES.lose;rate=7;this.vx*=Math.exp(-9*dt)}
    if(tgt){const u=1-Math.exp(-rate*dt);for(const k of PKEYS)this.pose[k]+=(tgt[k]-this.pose[k])*u;this.pose.ex=this.face||tgt.ex;if(this.st!='super')this.pose.spin=0}
    // physics
    if(this.air||this.vy){this.vy-=g*dt*(this.st=='launch'?.9:1);this.y+=this.vy*dt;if(this.y<=0){this.y=0;const v=this.vy;this.vy=0;if(this.st=='idle'||this.st=='atk'){this.sq=.84;this.sv=0;FX.dust(this.x,GY,7);AU.play('land');if(this.st=='atk'&&this.mv.air)this.set('idle')}}}
    this.x+=this.vx*dt;this.x=clamp(this.x,270,SW_-270);
    // soft body springs: squash, hair and head follow-through
    this.sv+=((1-this.sq)*420-this.sv*20)*dt;this.sq=clamp(this.sq+this.sv*dt,.72,1.2);
    const lagT=clamp(-this.vx*this.dir*.035+this.vy*.012,-26,26);this.hv+=((lagT-this.hair)*190-this.hv*13)*dt;this.hair+=this.hv*dt;
    while(this.tr.length&&G.t-this.tr[0][2]>.12)this.tr.shift();
    if(this.comboT>0){this.comboT-=dt;if(this.comboT<=0){this.comboS=this.combo;this.combo=0}}
  }
  loco(cr,bl){const o=this._o||(this._o={}),t=G.t*1+this.x*.0001+(this.dir>0?0:1.7),P=POSES;Object.assign(o,bl?(cr?P.cblock:P.block):cr?P.crouch:P.guard);
    if(!bl&&!cr){const v=clamp(Math.abs(this.vx)/200,0,1),b=Math.sin(t*6.2),b2=Math.sin(t*3.1);o.hy+=(-7+7*b)*(1-v*.4);o.lean+=b2*1.6+v*(this.vx*this.dir>0?5:-5);o.ox+=b2*5;o.rf+=b*4;o.lf+=Math.sin(t*6.2+1)*5;o.lu+=b2*3;o.head-=b2*1.2;
      if(v>.05){const p=this.ph;const c=Math.cos(p),s=Math.sin(p);o.rx=lerp(o.rx,-20-62*c,v);o.ry=Math.max(0,s)*34*v;o.ra=Math.max(0,s)*16*v;o.fx=lerp(o.fx,40+62*c,v);o.fy=Math.max(0,-s)*34*v;o.fa=-Math.max(0,-s)*8*v;o.hy+=Math.abs(s)*9*v-4;o.ru+=c*7*v;o.lu-=c*7*v}}
    else{const b=Math.sin(t*5);o.hy+=b*3}return o}
  keys(k){let a=0,from=this.from;for(let i=0;i<k.length;i++){const[b,n]=k[i];if(this.t<=b||i==k.length-1){const u=clamp((this.t-a)/(b-a||1),0,1),last=i==k.length-1;mixPose(this.pose,from,POSES[n],last?inOut(u):outE(u));return}a=b;from=POSES[n]}}
  ghost(){if(FX.ghosts.length<9)FX.ghosts.push({t:0,l:.26,f:this,x:this.x,y:this.y,dir:this.dir,p:Object.assign({},this.pose),c:this.I.c,sq:this.sq})}
  can(e,reach,hh){if(!e||e.inv>0||e.st=='down'||e.st=='getup')return false;const dx=(e.x-this.x)*this.dir;if(dx<-40||dx>reach)return false;const top=(e.st=='launch'?230:e.pose.hy<240?285:425)+e.y,y=this.y+hh;return y>e.y-60&&y<top}
  tryHit(m){const e=this.foe;if(!this.can(e,m.reach*(this.k/S*.5+.5),m.hh))return;this.did=true;const p=this.pt(m.lim),hx=lerp(p[0],e.x-this.dir*24,.45);strike(this,e,{dmg:m.dmg,kb:m.kb,stun:m.stun,stop:m.stop,launch:m.launch,low:m.low,pw:m.pw,x:hx,y:p[1],hl:m.hh<250})}
  superStart(){this.en=0;this.inv=.12;this.sup={t:0,n:0};this.set('super');this.mv=null;this.vx=0;this.tr.length=0;G.freeze={f:this,t:0};AU.play('charge');FX.darkT=.72;this.foe.buf={}}
  superEnd(){this.sup=null;this.face=null}
}
function strike(a,e,o){
  const guard=(e.st=='idle'||e.st=='bstun')&&e.in.b&&!e.air&&(e.x-a.x)*e.dir<0&&!(o.low&&!e.in.d);
  const dir=o.dir||a.dir,pw=o.pw||0;
  if(guard){e.hp=Math.max(1,e.hp-o.dmg*(o.sup?.22:.1));e.vx=dir*(o.sup?160:o.kb*.8+90);if(!o.sup)a.vx-=dir*120;e.set('bstun');FX.guard(o.x,o.y,dir);AU.play('block');G.stop=Math.max(G.stop,.04);e.en=Math.min(100,e.en+3);a.en=Math.min(100,a.en+(o.sup?0:2));return}
  const sc=Math.max(o.sup?.62:.35,Math.pow(.9,a.combo)),dmg=o.dmg*sc*a.I.pow*(a.cpu&&!G.demo?[.62,.85,1][G.lvl]:1);
  e.hp=Math.max(0,e.hp-dmg);a.combo++;a.comboT=1;a.comboD=(a.combo==1?0:a.comboD)+dmg;a.comboP=1;
  if(!o.sup){a.en=Math.min(100,a.en+dmg*.14+1.5)}e.en=Math.min(100,e.en+dmg*.09);
  e.flash=o.sup&&pw<.9?.55:1;e.sup&&e.superEnd();e.pose.spin=0;e.hl=o.hl;e.sq=.9;e.hdv=0;e.dir=-dir;
  FX.hit(o.x,o.y,pw,dir,o.c||(pw>.5?'#ff7a1e':'#ffc02e'));AU.play('hit',pw);
  G.stop=Math.max(G.stop,o.stop||.05);
  if(o.launch||e.air||e.hp<=0){e.vy=Math.max(o.launch||420,e.air?430:0);if(e.hp<=0)e.vy=Math.max(e.vy,760);e.vx=dir*(e.hp<=0?620:o.kb);e.y=Math.max(e.y,1);e.set('launch')}
  else{e.stun=o.stun||.3;e.vx=dir*o.kb;e.set('hit');if((e.x<290||e.x>SW_-290)&&!o.sup)a.vx=-dir*o.kb*.7}
  if(e.hp<=0&&G.live)ko(a,e)
}
// ---------- six special moves. Each runs after the charge-up freeze.
const pop=(f,s,kf)=>{let a=0,from=s.from||(s.from=Object.assign({},f.pose));for(let i=0;i<kf.length;i++){if(s.t<=kf[i][0]||i==kf.length-1){mixPose(f.pose,from,POSES[kf[i][1]],outE(clamp((s.t-a)/(kf[i][0]-a||1),0,1)));break}a=kf[i][0];from=POSES[kf[i][1]]}};
const every=(s,k,dt)=>{s[k]=(s[k]||0)-dt;return s[k]<=0};
const SUPER={
 volt(f,s,dt){pop(f,s,[[.09,'blast'],[1.25,'blast'],[1.5,'guard']]);const h=f.pt('wl');h[0]+=f.dir*30;
  if(s.t>.07&&!s.b){s.b=1;AU.play('beam');FX.flash=.7;FX.flashCol=f.I.c2;f.vx=-f.dir*160;FX.dust(f.x,GY,16,-f.dir,1.4)}
  if(s.b&&s.t<1.2){const e=f.foe,on=e.y<250&&(e.x-f.x)*f.dir>0&&e.inv<=0&&e.st!='down'&&!(e.pose.hy<190&&0);const end=f.x+f.dir*1700;s.beam={x:h[0],y:h[1],x1:lerp(s.beam?s.beam.x1:h[0],end,Math.min(1,dt*16)),r:36+24*Math.min(1,s.t*5)+Math.sin(G.t*50)*3+(s.t>1?-(s.t-1)*260:0)};FX.shake=Math.max(FX.shake,8);
    if(on&&every(s,'h',dt)){s.h=.1;s.n++;strike(f,e,{dmg:s.n>9?70:26,kb:s.n>9?900:90,stun:.3,stop:.012,launch:s.n>9?700:0,pw:s.n>9?1:.35,x:e.x-f.dir*20,y:h[1],c:f.I.c,sup:1})}}else s.beam=null;
  if(s.t>1.5)f.superEnd()},
 duke(f,s,dt){const e=f.foe;if(!s.a){s.a=1;f.vy=1500;f.y=1;AU.play('jump');FX.dust(f.x,GY,18,0,1.5);s.x=f.x}
  if(!s.land){f.x+=clamp(e.x-f.dir*20-f.x,-1500*dt,1500*dt);if(f.vy<0){f.vy-=6500*dt;mixPose(f.pose,f.pose,POSES.slamD,Math.min(1,dt*22))}else mixPose(f.pose,f.pose,POSES.slamU,Math.min(1,dt*16));f.pose.ex='atk';if(every(s,'g',dt)){s.g=.04;f.ghost()}
   if(f.y<=0&&s.t>.2){s.land=s.t;f.sq=.74;FX.boom(f.x+f.dir*40,GY-10,f.I.c,1.1);AU.play('boom');FX.rings.push({x:f.x,y:GY,r:40,v:2000,t:0,l:.6,c:f.I.c,w:46,fl:.2});const c=[];for(let i=0;i<7;i++){const v=[];let x=0,y=0;const a=i*TAU/7;for(let k=0;k<4;k++){x+=Math.cos(a)*rnd(30,64);y+=Math.sin(a)*rnd(5,13)+rnd(-3,3);v.push([x,y])}c.push(v)}FX.decals.push({x:f.x,y:GY+6,t:0,l:2.2,c});
    if(f.can(e,330,60)||(Math.abs(e.x-f.x)<330&&e.y<130&&e.inv<=0&&e.st!='down'))strike(f,e,{dmg:185,kb:260,launch:1050,stop:.16,pw:1,x:e.x,y:GY-150-e.y,c:f.I.c,sup:1,dir:e.x>=f.x?1:-1})}}
  else{const u=s.t-s.land;mixPose(f.pose,f.pose,u<.75?POSES.slamD:POSES.guard,Math.min(1,dt*18));if(u<.62&&every(s,'p',dt)){s.p=.1;s.i=(s.i||0)+1;for(const d of[-1,1]){const x=f.x+d*(90+s.i*115);G.pr.push({k:'pillar',x,t:0,l:.5,c:f.I.c,c2:f.I.c2,f});FX.dust(x,GY,6,0,1.3);if(Math.abs(e.x-x)<80&&e.y<420&&e.st!='down')strike(f,e,{dmg:60,kb:180,launch:620,stop:.04,pw:.6,x:e.x,y:GY-170-e.y,c:f.I.c,sup:1,dir:d})}FX.shake=Math.max(FX.shake,14);AU.play('hit',1)}
   if(u>1)f.superEnd()}},
 titan(f,s,dt){const e=f.foe;if(!s.c){pop(f,s,[[.08,'cross']]);f.vx=f.dir*1500;if(!s.a){s.a=1;AU.play('dash');AU.play('boom');FX.dust(f.x,GY,20,-f.dir,1.5)}if(every(s,'g',dt)){s.g=.035;f.ghost()}const h=f.pt('wr');for(let i=0;i<4;i++)FX.add({x:h[0]+rnd(-30,20)*f.dir,y:h[1]+rnd(-34,34),vx:-f.dir*rnd(300,900),vy:rnd(-160,60),d:2,r:rnd(26,60),l:rnd(.18,.4),c:rnd()<.5?'#ff4a1e':'#ffb21e'});
   if(f.can(e,215,250)){s.c=s.t;f.vx=0;strike(f,e,{dmg:50,kb:60,stun:.5,stop:.1,pw:1,x:h[0],y:h[1],c:f.I.c,sup:1});if(e.st=='bstun')s.blk=1}else if(s.t>.62){f.vx*=.3;f.superEnd()}}
  else{const u=s.t-s.c;if(u<.75&&!s.blk){f.x=lerp(f.x,e.x-f.dir*150,Math.min(1,dt*14));e.vx=0;const q=Math.floor(u/.085);mixPose(f.pose,f.pose,q%2?POSES.jab:POSES.cross,Math.min(1,dt*44));if(q!=s.q){s.q=q;const h=[e.x-f.dir*rnd(6,40),GY-e.y-rnd(150,340)];strike(f,e,{dmg:23,kb:40,stun:.45,stop:.02,pw:.45,x:h[0],y:h[1],c:'#ff7a1e',sup:1,hl:q%2});e.y=0;e.vy=0;if(e.st=='launch'&&e.hp>0){e.stun=.4;e.set('hit')}AU.play('swing')}}
   else if(u<.95&&!s.blk)mixPose(f.pose,f.pose,POSES.upW,Math.min(1,dt*30));
   else if(!s.z){s.z=1;if(!s.blk){f.start0=1;FX.boom(e.x,GY-220,f.I.c,1);AU.play('boom');strike(f,e,{dmg:90,kb:620,launch:1050,stop:.18,pw:1,x:e.x,y:GY-240,c:f.I.c,sup:1})}}
   else mixPose(f.pose,f.pose,u<1.3?POSES.upper:POSES.guard,Math.min(1,dt*28));f.pose.ex='atk';if(u>1.5||(s.blk&&u>.4))f.superEnd()}},
 storm(f,s,dt){const e=f.foe;if(s.t<1.35){mixPose(f.pose,f.pose,POSES.spinA,Math.min(1,dt*20));f.pose.spin=(s.sp=(s.sp||0)+dt*26);f.pose.ex='atk';f.y=lerp(f.y,34+Math.sin(G.t*9)*10,Math.min(1,dt*10));f.vy=0;f.vx=f.dir*(520+140*Math.sin(s.t*4));if(every(s,'w',dt)){s.w=.24;AU.play('swing',1)}
    s.tor=Math.min(1,s.t*6);for(let i=0;i<2;i++){const a=rnd(TAU);FX.add({x:f.x+Math.cos(a)*90,y:GY-rnd(0,400),vx:Math.cos(a)*260,vy:-rnd(80,320),d:1.5,r:rnd(10,30),l:.35,c:rnd()<.6?f.I.c:f.I.c2})}FX.dust(f.x,GY,1,0,1.4);
    if(Math.abs(e.x-f.x)<210&&e.y<380&&e.st!='down'&&e.inv<=0&&every(s,'h',dt)){s.h=.135;s.n++;const dd=e.x>=f.x?1:-1;strike(f,e,{dmg:31,kb:300,stun:.35,stop:.02,pw:.4,x:e.x-dd*30,y:GY-rnd(140,320)-e.y,c:f.I.c,sup:1,dir:f.dir})}}
  else if(!s.z){s.z=1;s.tor=0;FX.boom(f.x,GY-200,f.I.c,.9);AU.play('boom');f.pose.spin=0;s.from=null;if(Math.abs(e.x-f.x)<300&&e.y<420&&e.st!='down')strike(f,e,{dmg:80,kb:760,launch:900,stop:.15,pw:1,x:e.x,y:GY-220-e.y,c:f.I.c,sup:1,dir:e.x>=f.x?1:-1});f.vx=0}
  else{f.vx=0;f.y=Math.max(0,f.y-300*dt);if(f.y<=0)f.vy=0;mixPose(f.pose,f.pose,s.t<1.65?POSES.round:POSES.guard,Math.min(1,dt*24));if(s.t>1.9)f.superEnd()}},
 blaze(f,s,dt){const q=s.t%.2;if(s.t<1.15){mixPose(f.pose,f.pose,Math.floor(s.t/.1)%2?POSES.jab:POSES.cross,Math.min(1,dt*38));if(every(s,'h',dt)){s.h=.1;const h=f.pt(s.n++%2?'wl':'wr');G.pr.push({k:'sun',x:h[0],y:h[1],vx:f.dir*rnd(950,1200),vy:rnd(-300,260),t:0,l:1.4,r:24,dmg:25,c:f.I.c,c2:f.I.c2,f});FX.rings.push({x:h[0],y:h[1],r:8,v:380,t:0,l:.2,c:f.I.c,w:10});AU.play('shot');f.vx=-f.dir*40}}
  else if(s.t<1.5){mixPose(f.pose,f.pose,POSES.cast,Math.min(1,dt*18));s.orb=clamp((s.t-1.15)/.35,0,1)}
  else{if(!s.z){s.z=1;s.orb=0;const h=f.pt('wl');G.pr.push({k:'sun',x:f.x+f.dir*80,y:h[1]-40,vx:f.dir*1050,vy:330,t:0,l:1.6,r:84,dmg:95,big:1,c:f.I.c,c2:f.I.c2,f});AU.play('beam')}mixPose(f.pose,f.pose,s.t<1.8?POSES.blast:POSES.guard,Math.min(1,dt*24))}f.pose.ex='atk';if(s.t>2)f.superEnd()},
 bloom(f,s,dt){const e=f.foe;mixPose(f.pose,f.pose,s.t<1.15?POSES.cast:s.t<1.6?POSES.blast:POSES.guard,Math.min(1,dt*18));f.pose.ex='atk';if(!s.a){s.a=1;s.x=e.x;s.y=GY-210;AU.play('dash')}
  if(s.t<1.15){s.x+=clamp(e.x-s.x,-560*dt,560*dt);const R=230-150*inOut(s.t/1.15);for(let i=0;i<5;i++){const a=rnd(TAU);FX.add({k:'petal',x:s.x+Math.cos(a)*R,y:s.y+Math.sin(a)*R*.85,vx:-Math.sin(a)*460-Math.cos(a)*120,vy:Math.cos(a)*400-Math.sin(a)*100,d:1,r:rnd(9,19),l:rnd(.3,.6),w:rnd(-12,12),c:['#ff4f9e','#ff8fc2','#ffd0e6','#ff2f7e','#ffb02e'][rnd(5)|0]})}
    for(let i=0;i<2;i++){const h=f.pt(i?'wl':'wr');FX.add({x:h[0],y:h[1],vx:f.dir*rnd(200,700),vy:rnd(-300,100),r:rnd(14,30),l:.3,c:f.I.c})}
    if(Math.abs(e.x-s.x)<120&&e.y<430&&e.st!='down'&&e.inv<=0&&every(s,'h',dt)){s.h=.15;strike(f,e,{dmg:23,kb:10,stun:.34,stop:.015,pw:.2,x:e.x+rnd(-40,40),y:GY-rnd(120,330)-e.y,c:f.I.c,sup:1,dir:e.x>=f.x?1:-1})}s.R=R}
  else if(!s.z){s.z=1;s.R=0;FX.boom(s.x,s.y,f.I.c,1.15);AU.play('boom');for(let i=0;i<60;i++){const a=rnd(TAU),v=rnd(200,1100);FX.add({k:'petal',x:s.x,y:s.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-100,g:320,d:2.4,r:rnd(10,22),l:rnd(.7,1.6),w:rnd(-10,10),c:['#ff4f9e','#ff8fc2','#ffd0e6','#ff2f7e'][rnd(4)|0]})}
    if(Math.abs(e.x-s.x)<210&&e.y<460&&e.st!='down')strike(f,e,{dmg:120,kb:520,launch:1000,stop:.17,pw:1,x:e.x,y:s.y-e.y*.5,c:f.I.c,sup:1,dir:e.x>=f.x?1:-1})}
  if(s.t>1.95)f.superEnd()}
};
function stepProj(dt){for(let i=G.pr.length-1;i>=0;i--){const p=G.pr[i];p.t+=dt;let die=p.t>p.l;
  if(p.k=='sun'){const e=p.f.foe,ty=GY-e.y-(e.pose.hy<240?120:220);p.x+=p.vx*dt;p.vy+=(ty-p.y)*(p.big?2:9)*dt;p.y+=p.vy*dt;p.vy*=Math.exp(-3*dt);if(rnd()<.6)FX.add({x:p.x,y:p.y,vx:rnd(-60,60),vy:rnd(-60,60),r:p.r*rnd(.6,1.1),l:.25,c:p.c});
    if(p.y>GY-14&&p.big)p.y=GY-14;if(Math.abs(e.x-p.x)<40+p.r&&Math.abs(ty-p.y)<170+p.r&&e.st!='down'&&e.inv<=0){die=true;if(p.big){FX.boom(p.x,p.y,p.c,1);AU.play('boom')}strike(p.f,e,{dmg:p.dmg,kb:p.big?680:70,stun:.36,launch:p.big?900:0,stop:p.big?.16:.015,pw:p.big?1:.3,x:p.x,y:p.y,c:p.c,sup:1,dir:Math.sign(p.vx)})}if(p.x<0||p.x>SW_)die=true}
  if(die)G.pr.splice(i,1)}}
function drawProj(g){for(const p of G.pr){if(p.k=='pillar'){const u=p.t/p.l,h=430*outE(Math.min(1,u*2.4)),w=66*(1-u);g.save();g.globalCompositeOperation='lighter';for(const[c,k,a]of[[p.c,1.5,.4],[p.c,1,.7],['#fff6d0',.45,.95]]){g.globalAlpha=a*(1-u*u);const q=g.createLinearGradient(0,GY-h,0,GY);q.addColorStop(0,'rgba(255,200,60,0)');q.addColorStop(.35,c);q.addColorStop(1,'#ffffff');g.fillStyle=q;g.beginPath();g.moveTo(p.x-w*k,GY+8);g.quadraticCurveTo(p.x-w*k*.5,GY-h*.5,p.x,GY-h);g.quadraticCurveTo(p.x+w*k*.5,GY-h*.5,p.x+w*k,GY+8);g.fill()}halo(g,p.x,GY,150*(1-u),p.c,.8);g.restore()}
  else{g.save();g.globalCompositeOperation='lighter';halo(g,p.x,p.y,p.r*3,p.c,1);g.translate(p.x,p.y);g.rotate(G.t*7);g.fillStyle=p.c;g.globalAlpha=.85;g.beginPath();for(let i=0;i<24;i++){const a=i*TAU/24,r=p.r*(i%2?1.05:1.6+.2*Math.sin(G.t*30+i));g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();g.globalAlpha=1;g.fillStyle=p.c2;g.beginPath();g.arc(0,0,p.r*1.02,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,0,p.r*.62,0,TAU);g.fill();g.restore()}}}
function tornado(g,f,a){g.save();g.globalCompositeOperation='lighter';for(let i=0;i<15;i++){const u=i/14,y=GY-u*450,r=(46+u*125)*(1+.12*Math.sin(G.t*13+i))*a,x=f.x+Math.sin(G.t*8+i*.55)*20*u;g.globalAlpha=.34*a;g.strokeStyle=i%3?f.I.c:f.I.c2;g.lineWidth=20-u*6;const s=G.t*17+i*.9;g.beginPath();g.ellipse(x,y,r,r*.2,0,s,s+3.9);g.stroke();g.globalAlpha=.8*a;g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.ellipse(x,y,r,r*.2,0,s+2.6,s+3.8);g.stroke()}g.restore();halo(g,f.x,GY-200,280*a,f.I.c,.28)}
// ---------- computer opponent
function think(f,dt){const a=f.ai,e=f.foe,i=f.in,L=G.demo?1.4:G.lvl;a.t-=dt;if(!G.live){i.l=i.r=i.u=i.d=i.b=0;return}
  const dx=Math.abs(e.x-f.x),fw=e.x>f.x?'r':'l',bk=fw=='r'?'l':'r',press=k=>f.buf[k]=G.t;
  const threat=(e.st=='atk'&&dx<330&&!e.did&&e.t<.2)||(e.st=='super')||G.pr.some(p=>p.f==e&&Math.abs(p.x-f.x)<420);
  if(threat&&!a.saw){a.saw=1;a.bl=rnd()<[.22,.5,.72][Math.min(2,Math.round(L))]?rnd(.25,.5):0;if(e.st=='super'&&a.bl)a.bl=1.4;a.low=e.mv&&e.mv.low&&rnd()<.3+L*.3}if(!threat)a.saw=0;
  if(a.bl>0){a.bl-=dt;i.b=1;i.d=a.low?1:0;i.l=i.r=i.u=0;return}i.b=0;
  if(f.st=='atk'&&f.did&&a.ch!=f.mv){a.ch=f.mv;if(rnd()<[.3,.62,.86][Math.min(2,Math.round(L))]){if(f.en>=100&&rnd()<.6)press('s');else press(rnd()<.6?'p':'k')}}
  if(a.t>0)return;a.t=rnd(.1,[.42,.26,.17][Math.min(2,Math.round(L))]);i.l=i.r=i.u=i.d=0;const r=rnd();
  if(f.en>=100&&dx<620&&dx>120&&!e.air&&r<.3+L*.15){press('s');return}
  if(dx>420){i[fw]=1;if(r<.13+L*.05)f.dq=fw=='r'?1:-1;else if(r<.24){i.u=1}}
  else if(dx>255){if(r<.55)i[fw]=1;else if(r<.68)press('k');else if(r<.76){i[fw]=1;i.u=1;a.jk=1}else if(r<.86)i[bk]=1;else if(r<.9+L*.03)f.dq=fw=='r'?1:-1}
  else{if(r<.36)press('p');else if(r<.6)press('k');else if(r<.72){i.d=1;press(r<.67?'k':'p')}else if(r<.84-L*.03)i[bk]=1;else if(r<.9){i.u=1;i[fw]=1;a.jk=1}else if(r<.95)f.dq=fw=='r'?-1:1}
  if(f.air&&a.jk){a.jk=0;press(rnd()<.6?'k':'p')}
}
// ---------- match flow
function newFight(p1,p2,stage,demo){G.demo=!!demo;G.stage=stage;G.f=[new Fighter(p1,900,1,demo),new Fighter(p2,1300,-1,true)];G.f[0].foe=G.f[1];G.f[1].foe=G.f[0];G.wins=[0,0];G.round=0;ensureStage(stage);nextRound()}
function nextRound(){G.round++;G.f[0].reset(900,1);G.f[1].reset(1300,-1);G.pr.length=0;FX.clear();G.time=60;G.live=false;G.freeze=null;G.stop=0;G.slowT=0;G.slow=1;G.phase='intro';G.pt=0;G.over=false;G.cam.x=1100;G.cam.z=1.3;if(G.demo){G.phase='go';G.live=true}else say(G.wins[0]==1&&G.wins[1]==1?'FINAL ROUND':'ROUND '+G.round,1.15,'#ffffff')}
function say(t,l,c,s=1){G.msg={t,l,a:0,c,s}}
function ko(a,e){G.live=false;G.phase='ko';G.pt=0;G.slowT=1.5;FX.flash=.9;FX.flashCol='#ffffff';AU.play('ko');G.winner=a;FX.lines=1.4;FX.lineCol='#fff';if(!G.demo)say(a.hp>=1000?'PERFECT!':'K.O.!',2.1,a.hp>=1000?'#ffe14a':'#ff3b3b',1.5)}
function flow(dt){G.pt+=dt;if(G.demo){if(G.phase=='ko'&&G.pt>3)newFight(ids[rnd(6)|0],ids[rnd(6)|0],G.stage,1);return}
  if(G.phase=='intro'&&G.pt>1.2){G.phase='fight0';say('FIGHT!',.8,'#ffd52e',1.35);AU.play('go')}
  else if(G.phase=='fight0'&&G.pt>1.5){G.phase='go';G.live=true}
  else if(G.phase=='go'){G.time-=dt;if(G.time<=0){G.time=0;G.live=false;G.phase='ko';G.pt=0;const[a,b]=G.f;G.winner=a.hp==b.hp?null:a.hp>b.hp?a:b;say('TIME UP',1.8,'#fff',1.2)}}
  else if(G.phase=='ko'&&G.pt>1.9&&(!G.winner||!G.winner.air)){G.phase='end';G.pt=0;const w=G.winner;if(w){w.superEnd();w.set('win');w.face=null;const i=G.f.indexOf(w);G.wins[i]++;AU.play('win');if(w.foe.st!='down'&&w.foe.hp>0)w.foe.set('lose');say(NAME(w.id)+' WINS',2.2,w.I.c2)}else{G.wins[0]++;G.wins[1]++}}
  else if(G.phase=='end'&&G.pt>2.7){const[a,b]=G.wins;if((a>=2||b>=2)&&a!=b){G.phase='done';UI.result(a>b)}else if(a>=3)nextRound();else nextRound()}}
function step(dt){G.t+=dt;FX.step(dt);if(G.msg){G.msg.a+=dt;if(G.msg.a>G.msg.l)G.msg=null}
  if(G.freeze){const z=G.freeze,f=z.f;if(!f.sup){G.freeze=null;FX.darkT=0;return}z.t+=dt;const q=['volt','blaze'].includes(f.id)?POSES.charge:f.id=='bloom'?POSES.cast:POSES.power;mixPose(f.pose,f.pose,q,1-Math.exp(-14*dt));f.pose.ex='atk';f.pose.ox=Math.sin(z.t*90)*2.5;f.flash=0;
    for(let i=0;i<2;i++){const a=rnd(TAU),r=rnd(140,300);const cx=f.x,cy=GY-f.y-190;FX.add({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r,vx:-Math.cos(a)*r*3.4,vy:-Math.sin(a)*r*3.4,d:0,r:rnd(8,20),l:.28,c:rnd()<.6?f.I.c:f.I.c2})}if(rnd()<.5)FX.add({x:f.x+rnd(-70,70),y:GY-rnd(0,60),vy:-rnd(300,800),d:.6,r:rnd(20,50),l:.45,c:f.I.c});
    FX.shake=Math.max(FX.shake,3+z.t*5);if(z.t>.95){G.freeze=null;FX.darkT=.42;f.t=0;f.sup.from=Object.assign({},f.pose);FX.flash=.6;FX.flashCol=f.I.c2}return}
  if(!G.f.some(f=>f.sup))FX.darkT=0;
  if(G.stop>0){G.stop-=dt;for(const f of G.f)f.jit=f.flash>.3;return}
  for(const f of G.f){f.jit=0;if(f.cpu)think(f,dt)}
  for(const f of G.f)f.step(dt);stepProj(dt);
  const[a,b]=G.f;if(a.y<240&&b.y<240&&Math.abs(a.y-b.y)<230&&a.st!='down'&&b.st!='down'){const d=b.x-a.x,m=96;if(Math.abs(d)<m){const p=(m-Math.abs(d))/2*(d>=0?1:-1)*Math.min(1,dt*22);a.x-=p;b.x+=p}}
  const w=VW/G.cam.z*.5-90,mid=(a.x+b.x)/2;if(Math.abs(a.x-b.x)>w*2){a.x=clamp(a.x,mid-w,mid+w);b.x=clamp(b.x,mid-w,mid+w)}
  flow(dt)}
// ---------- drawing
const cv=$('#cv'),g=cv.getContext('2d',{alpha:false});let VW=1280,RS=1,ghostC=document.createElement('canvas'),gg=ghostC.getContext('2d');
ghostC.width=ghostC.height=560;
function size(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,2.5);let s=h*d/720;s=Math.min(s,Q.max);RS=s;VW=clamp(720*w/h,960,1720);cv.width=Math.round(VW*s);cv.height=Math.round(720*s)}
const DROP=52;
const Q={max:1.35,slow:0};
const stageC={};function ensureStage(i){if(!stageC[i]){const k=Object.keys(stageC);if(k.length>1)delete stageC[k[0]];stageC[i]=STAGES[i].lay(Math.min(1.25,Math.max(1,Q.max*.85)))}return stageC[i]}
function applyRig(c,f,p,x,y,dir,sq){c.translate(x,GY-y);c.scale(dir*f.k*(2-sq),f.k*sq);if(p.spin)c.scale(Math.cos(p.spin)||.01,1);if(p.rot){c.translate(p.ox,-p.hy);c.rotate(p.rot*RAD);c.translate(-p.ox,p.hy)}}
function silhouette(f,p,col,dir){gg.setTransform(1,0,0,1,0,0);gg.globalCompositeOperation='source-over';gg.clearRect(0,0,560,560);gg.save();gg.translate(280,500-GY);applyRig(gg,f,p,0,0,dir,1);drawRig(gg,f.id,p,f.hair,0);gg.restore();gg.globalCompositeOperation='source-in';gg.fillStyle=col;gg.fillRect(0,0,560,560);return ghostC}
function drawFighter(c,f){const j=f.jit?(rnd()-.5)*12:0;c.save();applyRig(c,f,f.pose,f.x+j,f.y,f.dir,f.sq);drawRig(c,f.id,f.pose,f.hair,-f.hair*.25);c.restore();
  if(f.flash>.05){const s=silhouette(f,f.pose,'#ffffff',f.dir);c.globalAlpha=f.flash*.75;c.drawImage(s,f.x+j-280,GY-f.y-500);c.globalAlpha=1}}
function bgDraw(cx,z,cy){const L=ensureStage(G.stage);for(const l of L){const lz=lerp(1,z,.35+.65*l.par),px=(cx-SW_/2)*l.par+SW_/2;g.save();g.translate(VW/2,GY+DROP+cy*l.par);g.scale(lz,lz);g.translate(-px,-GY);g.drawImage(l.c,0,-TOP,SW_,SH_);g.restore()}}
function draw(dt){
  g.setTransform(RS,0,0,RS,0,0);
  if(G.mode=='select'){drawSelect(dt);return}
  const[a,b]=G.f,C=G.cam;let tx=(a.x+b.x)/2,tz=clamp(VW/(Math.abs(a.x-b.x)+700),1,1.2),ty=clamp((Math.max(a.y,b.y)-150)*.35,0,130);
  if(G.freeze){tx=G.freeze.f.x+G.freeze.f.dir*70;tz=1.44;ty=0}else if(G.phase=='ko'&&G.slowT>0){tx=lerp(tx,G.winner?G.winner.foe.x:tx,.5);tz=1.34}else if(G.phase=='end'&&G.winner){tx=G.winner.x;tz=1.32}
  const k=1-Math.exp(-dt*(G.freeze?9:5));C.x+=(tx-C.x)*k;C.z+=(tz-C.z)*k;C.y+=(ty-C.y)*k;const hw=VW/2/C.z;C.x=clamp(C.x,hw+40,SW_-hw-40);
  const sx=(rnd()-.5)*FX.shake*1.6,sy=(rnd()-.5)*FX.shake*1.3;g.save();g.translate(sx,sy);const bz=C.z*1.02;
  bgDraw(C.x,bz,C.y);
  g.translate(VW/2,GY+DROP+C.y);g.scale(bz,bz);g.translate(-C.x,-GY);
  STAGES[G.stage].amb(g,G.t,C.x);
  if(FX.dark>.01){g.fillStyle=`rgba(6,3,20,${FX.dark})`;g.fillRect(C.x-1000,-400,2000,1300)}
  const S1=G.f.find(f=>f.sup);if(S1){const r=G.freeze?G.freeze.t:.6;halo(g,S1.x,GY-S1.y-180,(260+Math.sin(G.t*40)*24)*Math.min(1,r*2.2),S1.I.c,.75);if(G.freeze){g.save();g.globalCompositeOperation='lighter';g.translate(S1.x,GY-S1.y-190);for(let i=0;i<20;i++){const an=i*TAU/20+G.t*1.1,r0=150+((G.t*900+i*131)%260);g.globalAlpha=.5;g.fillStyle=i%2?S1.I.c:S1.I.c2;g.save();g.rotate(an);g.beginPath();g.moveTo(r0,-5);g.lineTo(r0+260,0);g.lineTo(r0,5);g.fill();g.restore()}g.restore()}}
  for(const f of G.f){const w=(f.st=='down'?150:92)*(1-Math.min(.6,f.y/700));g.save();g.translate(f.x+(f.st=='down'?0:f.dir*6),GY+4);g.scale(1,.15);g.globalAlpha=.5;g.fillStyle='#0d0716';g.beginPath();g.arc(0,0,w,0,TAU);g.fill();g.globalAlpha=.25;g.beginPath();g.arc(0,0,w*1.25,0,TAU);g.fill();g.restore();
    if(f.en>=100&&!f.sup&&G.live){halo(g,f.x,GY-f.y-160,200+Math.sin(G.t*8)*14,f.I.c,.28);if(rnd()<.35)FX.add({x:f.x+rnd(-60,60),y:GY-f.y-rnd(0,120),vy:-rnd(120,300),r:rnd(8,18),l:.5,c:f.I.c})}}
  FX.back(g);
  for(const q of FX.ghosts){const s=silhouette(q.f,q.p,q.c,q.dir);g.globalAlpha=.42*(1-q.t/q.l);g.drawImage(s,q.x-280,GY-q.y-500)}g.globalAlpha=1;
  const ord=G.f.slice().sort((p,q)=>(p.st=='atk'||p.st=='super'?1:0)-(q.st=='atk'||q.st=='super'?1:0));
  for(const f of ord){if(f.sup&&f.sup.tor)tornado(g,f,f.sup.tor*.8);drawFighter(g,f);if(f.tr.length>2)ribbon(g,f.tr,f.mv&&f.mv.pw>.5?f.I.c:f.I.c2,f.mv&&f.mv.pw>.5?30:20);
    if(f.sup&&G.freeze){const p1=f.pt('wl'),p2=f.pt('wr'),m=[(p1[0]+p2[0])/2,(p1[1]+p2[1])/2],r=40+G.freeze.t*95;g.save();g.globalCompositeOperation='lighter';if(['volt','blaze'].includes(f.id)){halo(g,m[0],m[1],r*1.5,f.I.c,1);halo(g,m[0],m[1],r*.8,'#ffffff',.9)}else for(const p of[p1,p2]){halo(g,p[0],p[1],r,f.I.c,1);halo(g,p[0],p[1],r*.5,'#ffffff',.9)}for(let i=0;i<3;i++)bolt(g,m[0]+rnd(-20,20),m[1]+rnd(-20,20),f.x+rnd(-150,150),GY-rnd(0,420),14,3,f.I.c2);g.restore()}
    if(f.sup&&f.sup.beam)beamDraw(g,f.sup.beam.x,f.sup.beam.y,f.sup.beam.x1,Math.max(4,f.sup.beam.r),G.t,f.I.c,f.I.c2);
    if(f.sup&&f.sup.orb){halo(g,f.x,GY-520,210*f.sup.orb,f.I.c,1);halo(g,f.x,GY-520,120*f.sup.orb,'#ffffff',1)}
    if(f.sup&&f.id=='titan'&&!f.sup.c&&!G.freeze){const h=f.pt('wr');g.save();g.globalCompositeOperation='lighter';halo(g,h[0],h[1],150,'#ff4a1e',1);halo(g,h[0]+f.dir*14,h[1],80,'#fff0b0',1);g.restore()}
    if(f.sup&&f.id=='bloom'&&f.sup.R)halo(g,f.sup.x,f.sup.y,f.sup.R*1.5,f.I.c,.5)}
  drawProj(g);FX.front(g);g.restore();
  // colour grade and vignette
  if(!draw.v||draw.w!=VW){draw.w=VW;draw.v=g.createRadialGradient(VW/2,360,360,VW/2,360,VW*.66);draw.v.addColorStop(0,'rgba(10,4,24,0)');draw.v.addColorStop(1,'rgba(10,4,24,.55)')}g.fillStyle=draw.v;g.fillRect(0,0,VW,720);
  if(FX.lines>0){g.save();g.translate(VW/2,360);g.globalAlpha=Math.min(.6,FX.lines);g.fillStyle=FX.lineCol;for(let i=0;i<34;i++){const an=rnd(TAU),r=rnd(330,480);g.save();g.rotate(an);g.beginPath();g.moveTo(r,0);g.lineTo(1100,-rnd(4,16));g.lineTo(1100,rnd(4,16));g.fill();g.restore()}g.restore()}
  if(FX.flash>0){g.globalAlpha=Math.min(1,FX.flash);g.fillStyle=FX.flashCol;g.fillRect(0,0,VW,720);g.globalAlpha=1}
  if(!G.demo){if(G.freeze)cutin(G.freeze);hud(dt)}
}
const F1="Bangers, Impact, sans-serif",F2="'Chakra Petch', 'Trebuchet MS', sans-serif";
function txt(t,x,y,s,c,al='left',o=7,f=F1){g.font=`${f==F1?400:700} ${s}px ${f}`;g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';if(o){g.strokeStyle='#120a1e';g.lineWidth=o;g.strokeText(t,x,y)}g.fillStyle=c;g.fillText(t,x,y)}
function face(id,x,y,r,flip,ex='g'){const I=INFO[id];g.save();g.beginPath();g.arc(x,y,r,0,TAU);const q=g.createLinearGradient(x,y-r,x,y+r);q.addColorStop(0,I.c2);q.addColorStop(1,I.c);g.fillStyle=q;g.fill();g.clip();g.translate(x,y+r*.26);g.scale(flip?-1:1,1);const s=r/100;g.scale(s,s);if(SPR[id].back)put(g,SPR[id].back);put(g,SPR[id]['h_'+ex]);g.restore();g.beginPath();g.arc(x,y,r,0,TAU);g.strokeStyle='#120a1e';g.lineWidth=8;g.stroke();g.strokeStyle='#fff';g.lineWidth=3.5;g.stroke()}
function hud(dt){const pad=UI.safe,W=VW/2-pad-150;
  G.f.forEach((f,i)=>{g.save();if(i){g.translate(VW,0);g.scale(-1,1)}const x=pad+108,y=30,h=30,sk=16;
    const bar=(x0,y0,w,hh,k)=>{g.beginPath();g.moveTo(x0+k,y0);g.lineTo(x0+w+k,y0);g.lineTo(x0+w,y0+hh);g.lineTo(x0,y0+hh);g.closePath()};
    bar(x-12,y-6,W+18,h+12,sk+3);g.fillStyle='#120a1e';g.fill();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2.5;g.stroke();
    bar(x,y,W,h,sk);g.fillStyle='#3a1020';g.fill();g.save();bar(x,y,W,h,sk);g.clip();
    const v=f.hp/1000,l=f.lag/1000,X=u=>x+(W+sk)*(1-u);
    if(l>v){g.fillStyle='#ffffff';g.fillRect(X(l),y,(W+sk)*(l-v)+2,h);g.fillStyle='rgba(255,60,60,.65)';g.fillRect(X(l),y,(W+sk)*(l-v)+2,h)}
    const q=g.createLinearGradient(0,y,0,y+h),lo=v<.25;const c=lo?['#ffb0a0','#ff3b2e','#a80f1e']:v<.55?['#fff2a8','#ffb21e','#d9640a']:['#e6ffb0','#7be026','#1f9a3a'];q.addColorStop(0,c[0]);q.addColorStop(.42,c[1]);q.addColorStop(1,c[2]);g.fillStyle=q;g.globalAlpha=lo?.75+.25*Math.sin(G.t*12):1;g.fillRect(X(v),y,W+sk+4,h);g.globalAlpha=.5;g.fillStyle='#fff';g.fillRect(X(v),y+3,W+sk+4,6);g.globalAlpha=.55;const sh=(G.t*260)%1400-200;g.beginPath();g.moveTo(x+sh,y);g.lineTo(x+sh+46,y);g.lineTo(x+sh+26,y+h);g.lineTo(x+sh-20,y+h);g.globalAlpha=v>0?.16:0;g.fill();g.globalAlpha=1;if(v>0&&v<1){g.fillStyle='#fff';g.fillRect(X(v)-2,y,4,h)}g.restore();
    // energy
    const ew=W*.62,ex=x+22,ey=y+h+34,eh=15,full=f.en>=100;bar(ex-7,ey-4,ew+12,eh+8,10);g.fillStyle='#120a1e';g.fill();g.strokeStyle=full?'#fff':'rgba(255,255,255,.5)';g.lineWidth=2;g.stroke();g.save();bar(ex,ey,ew,eh,8);g.clip();g.fillStyle='#1c2140';g.fillRect(ex,ey,ew+10,eh);const eq=g.createLinearGradient(ex,0,ex+ew,0);eq.addColorStop(0,f.I.c);eq.addColorStop(1,f.I.c2);g.fillStyle=full&&Math.sin(G.t*14)>0?'#fff':eq;g.fillRect(ex,ey,(ew+10)*f.en/100,eh);g.globalAlpha=.45;g.fillStyle='#fff';g.fillRect(ex,ey+2,(ew+10)*f.en/100,3);g.globalAlpha=1;g.restore();g.restore();
    const al=i?'right':'left',px=u=>i?VW-u:u;txt(NAME(f.id),px(x+20),y+h+19,27,'#fff',al,6);if(full)txt('SPECIAL READY',px(ex+ew+22),ey+8,19,f.I.c2,al,5);
    face(f.id,px(pad+60),66,48,i,f.st=='hit'||f.st=='launch'||f.st=='down'?'hit':f.st=='atk'||f.sup?'atk':f.st=='win'?'win':'g');
    for(let k=0;k<2;k++){const sx=px(x+W-14-k*32),sy=y+h+20;g.beginPath();for(let q=0;q<10;q++){const an=q*Math.PI/5-Math.PI/2,r=q%2?5.5:12;g.lineTo(sx+Math.cos(an)*r,sy+Math.sin(an)*r)}g.closePath();g.fillStyle=G.wins[i]>k?'#ffd52e':'#2a2140';g.strokeStyle='#120a1e';g.lineWidth=6;g.stroke();g.fill()}
    if(f.combo>1){f.cp=(f.cn!=f.combo)?1:Math.max(0,(f.cp||0)-dt*6);f.cn=f.combo;const s=1+f.cp*.5,cx=px(pad+40),cy=215;g.save();g.translate(cx,cy);g.rotate(i?.06:-.06);g.scale(s,s);txt(f.combo+' HITS',0,0,58,'#ffd52e',al,10);txt(f.combo>7?'UNREAL!':f.combo>5?'BRUTAL!':f.combo>3?'NICE!':'COMBO',0,44,30,'#fff',al,7);g.restore()}else f.cn=0;
  });
  const T=Math.ceil(G.time);g.save();g.translate(VW/2,54);g.beginPath();for(let i=0;i<6;i++)g.lineTo(Math.cos(i*Math.PI/3)*44,Math.sin(i*Math.PI/3)*40);g.closePath();g.fillStyle='#120a1e';g.fill();g.strokeStyle=T<=10?'#ff4b3a':'#ffd52e';g.lineWidth=4;g.stroke();g.restore();txt(T,VW/2,57,44,T<=10?'#ff6a5a':'#fff','center',0);
  if(G.msg){const m=G.msg,u=clamp(m.a/.16,0,1),o=clamp((m.l-m.a)/.2,0,1),s=lerp(2.6,1,outE(u))*m.s*(1+m.a*.04);g.save();g.translate(VW/2,300);g.globalAlpha=u*o;g.fillStyle='rgba(12,5,26,.55)';g.beginPath();g.moveTo(-VW,-64*m.s);g.lineTo(VW,-78*m.s);g.lineTo(VW,64*m.s);g.lineTo(-VW,78*m.s);g.fill();g.rotate(-.035);g.scale(s,s);txt(m.t,5,8,118,'#120a1e','center',26);const gr=g.createLinearGradient(0,-50,0,50);gr.addColorStop(0,'#fff');gr.addColorStop(.55,m.c);gr.addColorStop(1,m.c);txt(m.t,0,0,118,gr,'center',14);g.restore()}
}
function cutin(z){const f=z.f,I=f.I,i=G.f.indexOf(f),u=outE(clamp(z.t/.22,0,1)),o=clamp((.95-z.t)/.12,0,1),D=i?-1:1;g.save();g.globalAlpha=o;g.translate(VW/2,0);g.scale(D,1);g.translate(-VW/2,0);g.beginPath();const y=452,h=170;g.moveTo(-40,y+24);g.lineTo(VW*u+60,y-26);g.lineTo(VW*u+20,y+h-46);g.lineTo(-40,y+h);g.closePath();const q=g.createLinearGradient(0,0,VW,0);q.addColorStop(0,I.c);q.addColorStop(.7,shade(I.c,-.45));q.addColorStop(1,'rgba(10,4,24,.4)');g.fillStyle=q;g.fill();g.strokeStyle='#fff';g.lineWidth=6;g.stroke();g.save();g.clip();g.globalAlpha=.35*o;g.fillStyle=I.c2;for(let k=0;k<16;k++){const x=((k*197-z.t*2600)%(VW+400)+VW+400)%(VW+400)-200,yy=y-20+k*13%h;g.fillRect(x,yy,220,4)}g.globalAlpha=o;g.translate(lerp(-300,170+UI.safe,u),y+92);g.scale(1.06,1.06);if(SPR[f.id].back)put(g,SPR[f.id].back);put(g,SPR[f.id].h_atk);g.restore();g.restore();g.globalAlpha=o;g.save();g.translate(i?lerp(-600,VW-330-UI.safe,u):lerp(VW+600,330+UI.safe,u),y+72);g.rotate(i?.03:-.03);txt(I.sp.toUpperCase(),0,0,80,'#fff',i?'right':'left',16);g.restore();g.globalAlpha=1}
// ---------- select screen art
const PV=[null,null];
function drawSelect(dt){G.t+=dt;const a=INFO[UI.pick[0]||'volt'],b=UI.pick[1]?INFO[UI.pick[1]]:null;g.fillStyle='#140b26';g.fillRect(0,0,VW,720);
  const side=(I,d)=>{g.save();if(d){g.translate(VW,0);g.scale(-1,1)}g.beginPath();g.moveTo(0,0);g.lineTo(VW*.56,0);g.lineTo(VW*.44,720);g.lineTo(0,720);g.clip();const q=g.createLinearGradient(0,0,VW*.5,720);q.addColorStop(0,I?I.c:'#3a2a66');q.addColorStop(1,I?shade(I.c,-.68):'#1a1033');g.fillStyle=q;g.fillRect(0,0,VW,720);g.globalAlpha=.13;g.fillStyle='#fff';for(let k=-3;k<14;k++){const x=k*130+(G.t*46)%130;g.beginPath();g.moveTo(x,0);g.lineTo(x+52,0);g.lineTo(x-108,720);g.lineTo(x-160,720);g.fill()}g.globalAlpha=1;g.restore()};
  side(b,1);side(a,0);g.save();g.strokeStyle='#fff';g.lineWidth=8;g.beginPath();g.moveTo(VW*.56,-10);g.lineTo(VW*.44,730);g.stroke();g.restore();
  UI.pick.forEach((id,i)=>{if(!id)return;let p=PV[i];if(!p||p.id!=id){p=PV[i]=new Fighter(id,0,i?-1:1);p.pop=0;p.st='x'}p.pop=Math.min(1,p.pop+dt*3.2);const t=p.pop<1||G.t%7<1.1?POSES.win:p.loco(0,0),u=1-Math.exp(-13*dt);for(const k of PKEYS)p.pose[k]+=(t[k]-p.pose[k])*u;p.pose.ex=t.ex;const x=i?VW*.79:VW*.21,sl=(1-outE(p.pop))*420*(i?1:-1);halo(g,x+sl,330,300,p.I.c2,.55);g.save();g.translate(x+sl,508);g.globalAlpha=.4;g.fillStyle='#0d0716';g.beginPath();g.ellipse(0,0,120,17,0,0,TAU);g.fill();g.globalAlpha=1;g.scale(.98,.98);g.translate(0,-GY);applyRig(g,p,p.pose,0,0,p.dir,1);drawRig(g,id,p.pose,Math.sin(G.t*3)*3,0);g.restore();
    txt(NAME(id),i?VW-UI.safe-26:UI.safe+26,112,66,'#fff',i?'right':'left',12);txt(p.I.sp,i?VW-UI.safe-26:UI.safe+26,162,22,p.I.c2,i?'right':'left',5,F2)});
  const s=1+.05*Math.sin(G.t*4);g.save();g.translate(VW/2,300);g.scale(s,s);g.rotate(-.06);txt('VS',0,0,130,'#ffd52e','center',20);g.restore()}
// ---------- main loop
let last=0,acc=0;const DT=1/120;
function frame(n){requestAnimationFrame(frame);const d=Math.min(.05,(n-last)/1000||0);last=n;tick(d)}
function tick(d){if(G.mode=='load')return;if(d>.024)Q.slow+=1;else Q.slow=Math.max(0,Q.slow-.25);if(Q.slow>45&&Q.max>.75){Q.max-=.2;Q.slow=0;size()} // drop resolution before dropping frames
  if(G.mode=='select'){draw(d);return}
  if(G.mode!='pause'){if(G.slowT>0)G.slowT-=d;acc+=d*(G.slowT>0?.26:1);let n=0;while(acc>=DT&&n++<8){step(DT);acc-=DT}if(n>=8)acc=0}draw(G.mode=='pause'?0:d)}
addEventListener('resize',()=>{if(G.mode=='load')return;size();UI.fit()});
