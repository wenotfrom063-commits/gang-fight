'use strict';
const UI={pick:['volt',null],safe:18,step:0,mode:'arcade',
  show(id){for(const s of document.querySelectorAll('.scr'))s.hidden=s.id!=id;$('#touch').hidden=!!id||!this.isTouch;$('#pbtn').hidden=!!id;if(!id)this.fit()},
  fit(){const p=Math.max(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sl'))||0,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sr'))||0);this.safe=18+p*720/innerHeight},
  title(){G.mode='fight';document.body.classList.remove('play');newFight(ids[rnd(6)|0],ids[rnd(6)|0],rnd(3)|0,true);this.show('title')},
  select(m){this.mode=m;this.step=0;this.pick=[store.get('me','volt'),null];G.mode='select';this.show('sel');this.cards()},
  cards(){$('#seltitle').textContent=this.step?'Choose your rival':'Choose your fighter';$('#cards').innerHTML=ids.map(id=>`<button class="card${this.pick[0]==id?' me':''}${this.pick[1]==id?' op':''}" data-id="${id}" aria-label="${INFO[id].n}" style="--c:${INFO[id].c};--d:${INFO[id].c2}"><canvas width="150" height="150"></canvas><b></b></button>`).join('');
    document.querySelectorAll('#cards .card').forEach(b=>{const id=b.dataset.id,c=b.firstChild.getContext('2d');b.querySelector('b').textContent=NAME(id);c.translate(75,96);c.scale(.68,.68);if(SPR[id].back)put(c,SPR[id].back);put(c,SPR[id].h_g);b.onclick=()=>{AU.init();AU.play('ui');this.pick[this.step]=id;if(!this.step)store.set('me',id);this.mark()}});this.mark()},
  mark(){document.querySelectorAll('#cards .card').forEach(b=>{b.classList.toggle('me',b.dataset.id==this.pick[0]);b.classList.toggle('op',b.dataset.id==this.pick[1])});const id=this.pick[this.step];$('#spd').textContent=id?INFO[id].d:'';$('#okb').disabled=!id;$('#okb').textContent=this.step||this.mode=='arcade'?'Next':'Pick rival'},
  ok(){if(!this.step&&this.mode=='quick'){this.step=1;const r=ids.filter(i=>i!=this.pick[0]);this.pick[1]=r[rnd(5)|0];this.cards();return}this.setup()},
  back(){if(this.step){this.step=0;this.pick[1]=null;this.cards()}else this.title()},
  setup(){this.show('set');$('#stwrap').hidden=this.mode=='arcade';$('#settitle').textContent=this.mode=='arcade'?'How tough?':'Where, and how tough?';const st=$('#stages');if(!st.children.length){STAGES.forEach((s,i)=>{const b=document.createElement('button');b.className='st';b.innerHTML='<canvas width="320" height="180"></canvas><b></b>';b.querySelector('b').textContent=s.name;st.append(b);const c=b.firstChild.getContext('2d');s.lay(.4).forEach(l=>{const k=l.c.width/SW_;c.drawImage(l.c,(SW_/2-600)*k,(TOP+20)*k,1200*k,675*k,0,0,320,180)});b.onclick=()=>{AU.play('ui');this.st=i;this.mst()}})}this.st=this.st??0;this.mst()},
  mst(){[...$('#stages').children].forEach((b,i)=>b.classList.toggle('on',i==this.st));document.querySelectorAll('#diff button').forEach(b=>b.classList.toggle('on',+b.dataset.l==G.lvl))},
  go(){document.body.classList.add('play');AU.init();if(this.mode=='arcade'){const r=ids.filter(i=>i!=this.pick[0]).sort(()=>rnd()-.5);G.arc={list:r,i:0,base:G.lvl};this.arcNext()}else{G.arc=null;this.begin(this.pick[0],this.pick[1],this.st)}},
  arcNext(){const a=G.arc;G.lvl=Math.min(2,a.base+(a.i>=3?1:0));this.begin(this.pick[0],a.list[a.i],a.i%3)},
  begin(a,b,s){this.last=[a,b,s];G.mode='fight';acc=0;this.show(null);newFight(a,b,s,false)},
  result(win){const a=G.arc;const last=a&&win&&a.i>=a.list.length-1;$('#rt').textContent=last?'Champion!':win?'You win!':'You lose';$('#rt').className=win?'w':'l';$('#rs').textContent=last?'You beat the whole gang.':a?(win?`${a.i+1} of ${a.list.length} beaten. Next: ${NAME(a.list[a.i+1])}`:`Stopped by ${NAME(a.list[a.i])}`):`${NAME(this.last[0])} vs ${NAME(this.last[1])}`;$('#rn').textContent=a&&win&&!last?'Next fight':'Rematch';$('#rn').hidden=!!last;$('#rn').onclick=()=>{AU.play('ui');if(a){if(win)a.i++;this.arcNext()}else this.begin(...this.last)};this.show('res')},
  pause(v){if(G.demo||G.phase=='done')return;G.mode=v?'pause':'fight';this.show(v?'pau':null)},
  quit(){if(G.arc){G.lvl=G.arc.base;G.arc=null}this.title()},
  names(){$('#nlist').innerHTML=ids.map(id=>`<label style="--c:${INFO[id].c}"><canvas width="96" height="96"></canvas><span>${INFO[id].n}</span><input id="nm-${id}" data-id="${id}" maxlength="10" autocomplete="off" placeholder="${INFO[id].n}"></label>`).join('');document.querySelectorAll('#nlist label').forEach(l=>{const i=l.querySelector('input'),id=i.dataset.id,c=l.querySelector('canvas').getContext('2d');i.value=names[id]||'';i.oninput=()=>{const v=i.value.trim().toUpperCase();if(v)names[id]=v;else delete names[id];store.set('names',names)};c.translate(48,60);c.scale(.42,.42);if(SPR[id].back)put(c,SPR[id].back);put(c,SPR[id].h_g)});this.show('nam')}
};
UI.isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart'in window;
// ---------- keyboard
const KEY={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',KeyJ:'p',KeyK:'k',KeyL:'b',KeyI:'s',Space:'u'};
const me=()=>G.f[0];
function press(k,on,rep){const f=me();if(!f||G.demo)return;if('pks'.includes(k)){if(on&&!rep)f.buf[k]=G.t}else{f.in[k]=on?1:0;if(on&&!rep&&(k=='l'||k=='r'))tapDash(f,k)}}
function tapDash(f,k){const n=performance.now()/1000;if(f.tap.k==k&&n-f.tap.t<.26){f.dq=k=='r'?1:-1;f.tap.t=-9}else f.tap={k,t:n};setTimeout(()=>{f.dq=0},140)}
addEventListener('keydown',e=>{if(e.target.tagName=='INPUT')return;if(e.code=='Escape'||e.code=='KeyP'){if(G.mode=='fight')UI.pause(1);else if(G.mode=='pause')UI.pause(0);return}const k=KEY[e.code];if(k&&G.mode=='fight'&&!G.demo){e.preventDefault();press(k,1,e.repeat)}});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k)press(k,0)});
// ---------- touch: floating stick on the left, buttons on the right, any finger
const T={ids:new Map(),stick:null},touch=$('#touch');
function tdown(e){e.preventDefault();AU.init();const x=e.clientX,y=e.clientY;let b=near(x,y);if(b){T.ids.set(e.pointerId,b);bset(b,1)}else if(x<innerWidth*.46&&!T.stick){T.stick={id:e.pointerId,x,y,dx:0,dy:0};const s=$('#stick');s.style.left=x+'px';s.style.top=y+'px';s.classList.add('on');smove(x,y)}try{touch.setPointerCapture(e.pointerId)}catch(_){}}
function near(x,y){let r=null,m=1e9;for(const b of touch.querySelectorAll('.tb')){const q=b.getBoundingClientRect(),d=Math.hypot(x-q.x-q.width/2,y-q.y-q.height/2);if(d<q.width*.68&&d<m){m=d;r=b}}return r}
function bset(b,v){b.classList.toggle('dn',!!v);const k=b.dataset.k;if(k=='u'){if(v&&me())me().buf.j=G.t}else press(k,v)}
function smove(x,y){const s=T.stick,R=Math.min(62,innerHeight*.15);let dx=x-s.x,dy=y-s.y;const m=Math.hypot(dx,dy);if(m>R){dx*=R/m;dy*=R/m;s.x+=(x-s.x-dx)*.35;s.y+=(y-s.y-dy)*.35}$('#knob').style.transform=`translate(${dx}px,${dy}px)`;const f=me();if(!f)return;const h=dx/R,v=dy/R,set=(k,o)=>{if(!!f.in[k]!=o)press(k,o)};set('r',h>.32);set('l',h<-.32);set('d',v>.55);set('u',v<-.62)}
function tmove(e){if(T.stick&&T.stick.id==e.pointerId){smove(e.clientX,e.clientY);return}const c=T.ids.get(e.pointerId);if(c){const b=near(e.clientX,e.clientY);if(b&&b!=c){bset(c,0);T.ids.set(e.pointerId,b);bset(b,1)}}}
function tup(e){if(T.stick&&T.stick.id==e.pointerId){T.stick=null;const s=$('#stick');s.classList.remove('on');s.style.left=s.style.top='';$('#knob').style.transform='';for(const k of'lrud')press(k,0)}const b=T.ids.get(e.pointerId);if(b){bset(b,0);T.ids.delete(e.pointerId)}}
touch.addEventListener('pointerdown',tdown);touch.addEventListener('pointermove',tmove);for(const n of['pointerup','pointercancel'])touch.addEventListener(n,tup);
addEventListener('contextmenu',e=>e.preventDefault());
setInterval(()=>{const f=me();if(f)$('#bs').classList.toggle('full',f.en>=100)},120);
// ---------- buttons
const on=(q,f)=>$(q).onclick=()=>{AU.init();AU.play('ui');f()};
on('#arcb',()=>UI.select('arcade'));on('#qb',()=>UI.select('quick'));on('#nb',()=>UI.names());on('#hb',()=>{UI.prev='title';UI.show('how')});on('#okb',()=>UI.ok());on('#bk1',()=>UI.back());on('#bk2',()=>{G.mode='select';UI.show('sel')});on('#bk3',()=>UI.show(UI.prev));on('#bk4',()=>UI.show('title'));on('#gob',()=>UI.go());on('#pbtn',()=>UI.pause(1));on('#res1',()=>UI.pause(0));on('#pq',()=>UI.quit());on('#ph',()=>{UI.prev='pau';UI.show('how')});on('#rq',()=>UI.quit());
document.querySelectorAll('#diff button').forEach(b=>b.onclick=()=>{AU.play('ui');G.lvl=+b.dataset.l;UI.mst()});
const snd=()=>{$('#sb').textContent='Music: '+(AU.mus?'on':'off');$('#eb').textContent='Sounds: '+(AU.on?'on':'off')};AU.mus=store.get('mus',true);AU.on=store.get('sfx',true);snd();on('#sb',()=>{AU.mus=!AU.mus;store.set('mus',AU.mus);snd()});on('#eb',()=>{AU.on=!AU.on;store.set('sfx',AU.on);snd()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.mode=='fight'&&!G.demo)UI.pause(1);AU.ctx&&AU.ctx.suspend()}else AU.ctx&&AU.ctx.resume()});
window.appBack=()=>{ // Android back button. Returns true when the game handled it
  if(G.mode=='fight'&&!G.demo&&G.phase!='done'){UI.pause(1);return true}if(G.mode=='pause'){UI.pause(0);return true}if(!$('#title').hidden)return false;UI.quit();return true};
Promise.all([loadArt(1.6),document.fonts.load("40px Bangers"),document.fonts.load("700 20px 'Chakra Petch'")].map(p=>p.catch(e=>{throw e}))).then(()=>{size();UI.fit();UI.title();$('#load').remove();requestAnimationFrame(frame)}).catch(e=>{$('#load').textContent='The game could not load. Please close it and open it again.';console.error(e)});
