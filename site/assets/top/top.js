// トップページ: たい焼きがゲームごとの世界を走りぬける。横にすべらせても、縦に送っても進む
// ゲームの並びは site/pages/index.html の <li>。世界の絵は下の WORLDS（ないゲームは行の色だけの世界になる）
const CALM=matchMedia('(prefers-reduced-motion:reduce)').matches,$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const stage=$('.stage'),pin=$('.pin'),list=$('.games');
const RAW=list.innerHTML,HEAD1=$('h1');let dead=false,dock;
// 動きが途中で止まったら、ふつうの一覧に戻す
function bail(){if(dead)return;dead=true;document.body.classList.remove('live');stage.removeAttribute('style');pin.removeAttribute('style');list.innerHTML=RAW;pin.replaceChildren(HEAD1,list);dock?.remove()}
addEventListener('error',e=>{if(e.message&&(e.filename||'').includes('/assets/top/'))bail()});
const GAMES=$$('li',list).map((li,i)=>({i,li,id:li.dataset.id,name:li.dataset.name,shot:$('.shot',li),tx:$('.tx',li),color:li.dataset.color}));
const N=GAMES.length,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,m)=>a+(b-a)*m,smooth=m=>{m=clamp(m,0,1);return m*m*(3-2*m)};
let cur=-1;
function setCur(i){if(i===cur)return;cur=i;GAMES.forEach(g=>g.li.classList.toggle('on',g.i===i));$$('button',dock).forEach((b,k)=>k===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
function makeDock(go){stage.prepend($('h1'));dock=document.createElement('nav');dock.className='dock';dock.setAttribute('aria-label','ゲームを選ぶ');
  for(const g of GAMES){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',g.name.replace('/',''));b.innerHTML=`<img src="/assets/top/img/i-${g.id}.webp" alt="" width="36" height="36">`;b.onclick=()=>go(g.i);dock.append(b)}
  document.body.append(dock);const hide=()=>dock.classList.toggle('off',$('.sheet').getBoundingClientRect().top<innerHeight-90);addEventListener('scroll',hide,{passive:true});hide()}
// 名前を1文字ずつの span にする。見出しは読み上げ用に残す
function split(g){const h=$('h2',g.tx);h.classList.add('sr');const w=document.createElement('div');w.setAttribute('aria-hidden','true');
  const lines=g.name.split('/').map(l=>{const d=document.createElement('span');d.className='word';for(const c of l){const s=document.createElement('span');s.textContent=c===' '?'\u00a0':c;d.append(s)}w.append(d);return d});
  h.after(w);g.lines=lines;g.chars=$$('.word span',w);return w}
function fitWords(max){const W=Math.min(innerWidth-48,760);for(const g of GAMES){const n=Math.max(...g.name.split('/').map(l=>[...l].reduce((a,c)=>a+(/[ -~]/.test(c)?.66:1),0)));const f=Math.min(W/n,g.lines.length>1?max*.72:max);g.lines.forEach(l=>l.style.fontSize=f+'px')}}
// 今どのゲームかは縦の送り位置で決まる。横にすべらせたときも、指を離したら送り位置をそろえる
const SEG=.8;
function scroller(){const px=()=>pin.offsetHeight*SEG;stage.style.height=100+(N-1)*SEG*100+'vh';stage.style.boxSizing='content-box';stage.style.paddingBottom='32px';stage.style.height=100+(N-1)*SEG*100+'lvh';
  // 途中で手を離しても、進んだ向きの1本で止まる
  let tm,down=false,from=0,on=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(down||dead)return;const s=(scrollY-stage.offsetTop)/px();if(s<=0||s>=N-1){from=clamp(Math.round(s),0,N-1);return}
    const f=s-Math.floor(s),d=s-from,to=f<.16||f>.84?Math.round(s):d>0?Math.ceil(s):Math.floor(s);from=to;if(Math.abs(to-s)>.01)scrollTo({top:stage.offsetTop+to*px(),behavior:'smooth'})},150)};
  addEventListener('scroll',on,{passive:true});addEventListener('touchstart',()=>{down=true},{passive:true});for(const n of['touchend','touchcancel'])addEventListener(n,()=>{down=false;on()},{passive:true});
  return{raw:()=>clamp((scrollY-stage.offsetTop)/px(),0,N-1),
    goal(){const s=this.raw(),r=Math.round(s),f=s-r,a=Math.abs(f);return r+Math.sign(f)*.5*smooth((a-.16)/.34)},
    jump(i){i=clamp(i,0,N-1);from=i;if(Math.abs(i-this.raw())>.01)scrollTo({top:stage.offsetTop+i*px(),behavior:'auto'})}}}
function loop(f){let last=performance.now(),on=true;new IntersectionObserver(e=>{on=e[0].isIntersecting}).observe(pin);
  const run=t=>{if(dead)return;requestAnimationFrame(run);const dt=Math.min((t-last)/1000,.05);last=t;if(on)f(t/1000,dt)};requestAnimationFrame(run)}
const rnd=(a,b)=>a+Math.random()*(b-a);
const pic=n=>{const i=new Image();i.src=`/assets/top/img/${n}.webp`;i.alt='';i.draggable=false;return i};
// 下のアイコンと、画面の下のバーのぶん
document.documentElement.style.setProperty('--gap','calc(100lvh - 100svh)');

if(!CALM){
document.body.classList.add('live');
const S=scroller();makeDock(i=>S.jump(i));
addEventListener('load',()=>{for(const g of GAMES)$('img',g.shot).loading='eager'});
const cv=document.createElement('canvas');cv.className='way';pin.prepend(cv);const c=cv.getContext('2d');
const hv=document.createElement('canvas');hv.className='hero';pin.append(hv);const hc=hv.getContext('2d');
for(const g of GAMES){split(g);g.chars.forEach((s,k)=>s.style.setProperty('--k',k))}
const I={};for(const n of['bg-street','bg-battle','bg-puzzle','lantern','sea-l','sea-r','town','islet','t00','t02','t04','t07','t08','t12','t13','t29','t30','t36','t37'])I[n]=pic(n);
const ok=i=>i.complete&&i.naturalWidth;
let W,H,G,U,cw,ch,cy,pos=-.3,jump=0,jv=0,sq=0,prev=-1,cam=0,vel=0,rot=0,T=0;const dust=[];
if(!c.roundRect)c.roundRect=(x,y,w,h)=>c.rect(x,y,w,h);
const INK='#1d1730';
function fit(){W=innerWidth;H=innerHeight;const L=pin.offsetHeight;fitWords(Math.min(64,H*.075));const tx=Math.max(...GAMES.map(g=>g.tx.offsetHeight));
  G=H-74-tx-22;const top=132;ch=clamp(G-top-22,150,470);cw=Math.min(ch*.7,W*.58);ch=Math.min(ch,cw/.66);cy=G-ch-26;U=W>700?clamp(W*1.25,470,980):W*.985;
  pin.style.setProperty('--cy',cy+'px');pin.style.setProperty('--ch',ch+'px');pin.style.setProperty('--cw',cw+'px');
  const d=Math.min(devicePixelRatio||1,2);for(const[v,k]of[[cv,c],[hv,hc]]){v.width=W*d;v.height=L*d;v.style.height=L+'px';k.setTransform(d,0,0,d,0,0)}H=L}
fit();document.fonts?.ready.then(fit);addEventListener('resize',fit);
const signX=i=>i*U+U*(W>700?.62:.645),heroX=()=>Math.max(W*.17,W*.5-cw*.85);
// 描く部品
const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
const sky=(x,w,a,b)=>{const g=c.createLinearGradient(0,0,0,G);g.addColorStop(0,a);g.addColorStop(1,b);rect(x,0,w,G+60,g)};
const im=(i,x,y,w,h,r=0,k=c)=>{if(!ok(i))return;h=h||w*i.naturalHeight/i.naturalWidth;k.save();k.translate(x,y);k.rotate(r);k.drawImage(i,-w/2,-h/2,w,h);k.restore()};
const cover=(i,x,w,h,sh,top)=>{if(!ok(i))return;const k=Math.max(w*1.12/i.naturalWidth,h/i.naturalHeight),iw=i.naturalWidth*k,ih=i.naturalHeight*k;c.drawImage(i,x-(iw-w)*sh,top===undefined?h-ih:top,iw,ih)};
const cloud=(x,y,s,f='#fff')=>{c.fillStyle=f;c.beginPath();c.arc(x,y,20*s,0,7);c.arc(x+24*s,y-11*s,26*s,0,7);c.arc(x+54*s,y,20*s,0,7);c.rect(x,y,54*s,20*s);c.fill()};
const hill=(x,w,y,A,L,o,f)=>{c.fillStyle=f;c.beginPath();c.moveTo(x-4,H);for(let k=-4;k<=w+12;k+=12)c.lineTo(x+k,y-Math.sin((k+o)/L)*A-Math.sin((k+o)/L*.43+1)*A*.6);c.lineTo(x+w+12,H);c.fill()};
const HEAD=96;const lamps=(x,w,y,n,t)=>{c.strokeStyle=INK;c.lineWidth=2.5;for(let k=0;k<n;k++){const a=x+w*k/n,b=x+w*(k+1)/n,m=(a+b)/2;c.beginPath();c.moveTo(a,y);c.quadraticCurveTo(m,y+46,b,y);c.stroke();im(I.lantern,m,y+58,40,0,Math.sin(t*1.8+k)*.12)}};
const rays=(x,w,cx,y,n,r,a)=>{c.fillStyle=a;for(let k=0;k<n;k++){const p=r+k*Math.PI*2/n;c.beginPath();c.moveTo(cx,y);c.lineTo(cx+Math.cos(p)*1600,y+Math.sin(p)*1600);c.lineTo(cx+Math.cos(p+Math.PI/n)*1600,y+Math.sin(p+Math.PI/n)*1600);c.fill()}};
const rain=(x,w,t,names,s)=>{for(let k=0;k<11;k++){const sp=70+k*37%80,y=((t*sp+k*173)%(G+160))-80,px=x+w*((k*.618+.07)%1);im(I[names[k%names.length]],px,y,s*(1+k%3*.25),0,t*(k%2?1:-1)*1.3+k)}};
const wave=(X,t)=>Math.sin(X/92+t*1.5)*20+Math.sin(X/41-t*1.1)*6;
// スマホは看板の横がせまいので、止まっている絵は看板のふちから端だけのぞかない位置に置く
const narrow=()=>W<=700;
// 看板のふちにかかるか（x0=世界の左端、X,yは絵の中心、rは半径）
const onEdge=(x0,X,y,r)=>{const a=Math.abs(X-x0-signX(0))-cw/2,b=Math.abs(y-cy-ch/2)-ch/2;return Math.max(a,b)<r&&Math.max(a,b)>-r};
// 世界: d(描く x, 幅, 視点のずれ0..1, 時間, 世界の左端), g(地面の高さのずれ), who(たい焼きの姿)
const WORLDS={
'taiyaki-match':{who:'t37',d(x,w,s,t){sky(x,w,'#7d6bb0','#f0a878');cover(I['bg-street'],x,w,G+40,s);lamps(x-20+s*60,w+60,96,4,t);rect(x,G,w,H,'#6b2a5e');rect(x,G,w,9,'#4a1a42')}},
'ggdemon':{who:'t04',d(x,w,s,t){sky(x,w,'#e9b48a','#f6cf9a');cover(I['bg-battle'],x,w,G+90,W>700?.5+s*.5:s*.2,W>700?-120:-30);rect(x,G,w,H,'#a8421c');rect(x,G,w,10,'#7c2c10');c.strokeStyle='#7c2c1088';c.lineWidth=3;for(let k=1;k<6;k++){c.beginPath();c.moveTo(x,G+k*52);c.lineTo(x+w,G+k*52);c.stroke()}}},
'taiyaki-run':{who:'t37',d(x,w,s,t,x0){sky(x,w,'#3ba4e8','#d3efff');cloud(x+w*.1-s*60,150,1.1);if(!narrow()){cloud(x+w*.4-s*70,118,1.5);cloud(x+w*.9-s*50,210,.8)}
   im(I.town,x+w*.3+(.5-s)*(narrow()?20:50)-(narrow()?28:0),G-128,250);rect(x,G-62,w,80,'#1f86e0');c.strokeStyle='#bfe3ff';c.lineWidth=3;c.lineCap='round';for(let k=0;k<16;k++){const X=x+((k*97+t*22)%(w+40)),y=G-52+k*31%44;c.beginPath();c.moveTo(X,y);c.lineTo(X+22,y);c.stroke()}
   for(let k=0;k<6;k++){const X=x+w*(k+.25)/6;if(Math.abs(X-x0-signX(0))<cw/2+24)continue;rect(X-4,G-86,8,90,'#7a3d0c');im(I.lantern,X,G-96,34,0,Math.sin(t*2+k)*.1)}
   rect(x,G,w,H,'#c4640c');c.strokeStyle='#8f4306';c.lineWidth=4;const st=54;for(let X=x0-Math.floor((x0-x)/st)*st-st;X<x+w;X+=st){c.beginPath();c.moveTo(X,G);c.lineTo(X-34,H);c.stroke()}rect(x,G,w,10,'#8f4306')}},
'taiyaki-slide':{who:'t04',g:(X,t)=>wave(X,t),d(x,w,s,t,x0){sky(x,w,'#2f8fd6','#cdeafb');if(!narrow()){c.fillStyle='#fff3c4';c.beginPath();c.arc(x+w*.86+(.5-s)*40,170,34,0,7);c.fill()}cloud(x+w*.12-s*50,140,1.3);
   if(!narrow())im(I.islet,x+w*.86+(.5-s)*60,G-92,150);hill(x,w,G-34,12,70,t*30,'#5fb4ea');hill(x,w,G-14,14,58,-t*42+90,'#3795dc');
   c.fillStyle='#1467b8';c.beginPath();c.moveTo(x-4,H);for(let k=-4;k<=w+8;k+=8)c.lineTo(x+k,G-wave(x+k-x0,t));c.lineTo(x+w+8,H);c.fill();c.strokeStyle='#fff';c.lineWidth=6;c.beginPath();for(let k=-4;k<=w+8;k+=8)c.lineTo(x+k,G-wave(x+k-x0,t));c.stroke()}},
'fishing':{who:'t13',swim:1,d(x,w,s,t){sky(x,w,'#35c3e6','#0a6f9c');c.fillStyle='#ffffff1f';for(let k=0;k<5;k++){const X=x+w*(k+.2)/5+Math.sin(t*.5+k)*20;c.beginPath();c.moveTo(X,0);c.lineTo(X+46,0);c.lineTo(X-60,G);c.lineTo(X-150,G);c.fill()}
   for(let k=0;k<4;k++){const X=x+((k*230+t*(26+k*9))%(w+160))-80;im(I[['t02','t07','t29','t08'][k]],x+w-(X-x),190+k*83%170,44,0,Math.sin(t*2+k)*.15)}
   c.strokeStyle='#ffffffb0';c.lineWidth=2.5;for(let k=0;k<20;k++){const y=G-((t*(30+k*7%34)+k*71)%G);c.beginPath();c.arc(x+w*((k*.618)%1)+Math.sin(t*2+k)*8,y,3+k%4*2.4,0,7);c.stroke()}
   rect(x,G,w,H,'#0a7ba6');hill(x,w,G+2,8,60,0,'#0a7ba6');im(I['sea-l'],x+82,G-50,190);narrow()?im(I['sea-r'],x+w-62,G-14,112):im(I['sea-r'],x+w-70,G-44,190)}},
'swing-jump':{who:'t12',g:X=>Math.sin(X/110)*14,d(x,w,s,t,x0){sky(x,w,'#9fdcec','#e6f6d4');cloud(x+w*(narrow()?.2:.3)-s*60,150,1.2);if(!narrow())cloud(x+w*.86-s*60,200,.9);hill(x,w,G-70,26,80,s*60,'#b9e08a');hill(x,w,G-34,18,56,s*110+200,'#7cc65a');
   const bx=x+20;rect(bx,-10,42,G+40,'#8a5a34');rect(bx+10,-10,7,G+30,'#6f4526');const m=narrow();rect(bx,132,m?94:190,17,'#8a5a34');c.fillStyle='#4fa63c';for(const[a,b,r]of m?[[bx,132,46],[bx+40,108,34],[bx+98,136,19],[bx+82,124,15]]:[[bx,132,46],[bx+44,108,40],[bx+192,136,34],[bx+160,118,26]]){c.beginPath();c.arc(a,b,r,0,7);c.fill()}
   const q=Math.sin(t*2)*(m?.26:.75),X=bx+(m?66:120),L=m?88:130;c.save();c.translate(X,146);c.rotate(q);c.strokeStyle='#5b3a1c';c.lineWidth=4;c.beginPath();c.moveTo(-3,0);c.lineTo(-3,L);c.stroke();rect(m?-20:-26,L,m?40:52,8,'#5b3a1c');im(I.t02,0,L-(m?16:22),m?44:60);c.restore();
   c.fillStyle='#2a7d38';c.beginPath();c.moveTo(x-4,H);for(let k=-4;k<=w+12;k+=12)c.lineTo(x+k,G-Math.sin((x+k-x0)/110)*14);c.lineTo(x+w+12,H);c.fill()}},
'taiyaki-slot':{who:'t08',d(x,w,s,t){rect(x,0,w,G+20,'#b3152f');rays(x,w,x+w*.62,G*.5,14,t*.25,'#d42a42');rain(x,w,t,['t00','t37','t02','t07'],54);rect(x,G,w,H,'#7a0c22');rect(x,G,w,12,'#ffd23f')}},
'taiyaki-slot2':{who:'t07',d(x,w,s,t){rect(x,0,w,G+20,'#0c7a50');rays(x,w,x+w*.62,G*.5,14,-t*.25,'#149463');rain(x,w,t,['t29','t30','t36','t04'],54);rect(x,G,w,H,'#075038');rect(x,G,w,12,'#ffd23f')}},
'puzzle-rogue':{who:'t30',d(x,w,s,t,x0){rect(x,0,w,G+20,'#14093a');cover(I['bg-puzzle'],x,w,G*1.7,s);const f=['#ff4a4a','#3f8cff','#39c95c','#ffc425','#a855f7','#ff5fa2'];for(let k=0;k<12;k++){const X=x+w*((k*.618+.1)%1),y0=120+((k*131)%Math.max(60,G-200)),y=y0+Math.sin(t*1.5+k)*16,r=15+k%3*7;if(onEdge(x0,X,y0,r+18))continue;c.save();c.translate(X,y);c.rotate(t*.8*(k%2?1:-1)+k);c.fillStyle=f[k%6];c.beginPath();k%3?c.roundRect(-r,-r,r*2,r*2,[r,r,k%3>1?2:r*.6,r]):c.arc(0,0,r,0,7);c.fill();c.restore()}
   rect(x,G,w,H,'#2a0f78');c.strokeStyle='#a46bff';c.lineWidth=2;for(let k=1;k<7;k++){const y=G+k*k*7;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.stroke()}for(let k=-9;k<20;k++){c.beginPath();c.moveTo(x+w*k/11,G);c.lineTo(x+w*.5+(w*k/11-w*.5)*3,H);c.stroke()}rect(x,G,w,5,'#d9bcff')}},
};
const world=g=>WORLDS[g.id]||(g.plain??={who:'t37',d(x,w){rect(x,0,w,H,g.color);rect(x,G,w,H,'#0003')}});
const edge=22; // 世界の境目はななめ
const ground=(X,t)=>{const i=clamp(Math.floor(X/U),0,N-1),f=X/U-i,z=world(GAMES[i]);return z.g?z.g(X-i*U,t)*clamp(Math.min(f,1-f)*9,0,1):0};
// 横にすべらせる。世界は指と同じだけ動き、離したところに近いゲームで止まる。画面の端はブラウザの「戻る」にゆずる
let hold=null,id=null,sx,sy,p0,moved=false,tr=[];
stage.addEventListener('pointerdown',e=>{if(id!==null||e.button)return;moved=false;if(e.pointerType==='touch'&&(e.clientX<24||e.clientX>W-24))return;id=e.pointerId;sx=e.clientX;sy=e.clientY;tr=[[e.timeStamp,sx]]});
addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const dx=e.clientX-sx,dy=e.clientY-sy;
  if(hold===null){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;if(Math.abs(dy)>=Math.abs(dx)){if(e.pointerType==='touch')id=null;return}p0=pos;sx=e.clientX;moved=true;pin.classList.add('drag');hold=p0;return}
  let p=p0-dx/U;if(p<0)p*=.25;if(p>N-1)p=N-1+(p-N+1)*.25;hold=p;tr.push([e.timeStamp,e.clientX]);if(tr.length>8)tr.shift()});
const release=(e,ok)=>{if(e.pointerId!==id)return;id=null;if(hold===null)return;const z=tr.at(-1),a=tr.find(q=>z[0]-q[0]<110),sp=ok&&e.timeStamp-z[0]<120?(z[1]-a[1])/Math.max(16,z[0]-a[0]):0,base=Math.round(p0),far=hold-base;
  // 5分の1動かすか、はじいたら次へ
  let to=Math.round(hold-sp*150/U);if(to===base){if(Math.abs(sp)>.3)to-=Math.sign(sp);else if(Math.abs(far)>.2)to+=Math.sign(far)}hold=null;pin.classList.remove('drag');S.jump(to)};
addEventListener('pointerup',e=>release(e,true));addEventListener('pointercancel',e=>release(e,false));
stage.addEventListener('dragstart',e=>e.preventDefault());
stage.addEventListener('click',e=>{if(moved&&e.detail){e.preventDefault();e.stopPropagation()}},true);
for(const g of GAMES)g.shot.addEventListener('click',e=>{if(g.i!==cur){e.preventDefault();S.jump(g.i)}});
// トラックパッドの横送りと、左右のキー
let wl=0,wt=0;stage.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();const n=e.timeStamp;if(n-wt>140)wl=0;wt=n;if(wl===null)return;wl+=e.deltaX;if(Math.abs(wl)>40){S.jump(cur+Math.sign(wl));wl=null}},{passive:false});
addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||stage.getBoundingClientRect().bottom<innerHeight/2)return;if(e.key==='ArrowRight')S.jump(cur+1);if(e.key==='ArrowLeft')S.jump(cur-1)});
pin.addEventListener('click',e=>{if(e.target.closest('a,button'))return;if(jump<=0)jv=620});
loop((t,dt)=>{T=t;
  const goal=hold??S.goal(),o=pos;pos+=(goal-pos)*(1-Math.exp(-dt*(hold===null?6:32)));cam=signX(0)+pos*U-(W*.5+(W>700?0:W*.09));const v=(pos-o)*U/Math.max(dt,.004);vel+=(v-vel)*(1-Math.exp(-dt*10));
  setCur(clamp(Math.round(goal),0,N-1));
  c.clearRect(0,0,W,H);
  const a=Math.floor((cam-edge*2)/U),b=Math.floor((cam+W+edge*2)/U);
  for(let i=Math.max(a,0);i<=Math.min(b,N-1);i++){const z=world(GAMES[i]),x=i*U-cam,L=i===0?W*(W>700?.12:.3):0,Q=i===N-1?W*.3:0; // 両はしの世界は外へのばす
    c.save();c.beginPath();c.moveTo(i===0?-50:x-edge,0);c.lineTo(i===N-1?W+50:x+U-edge,0);c.lineTo(i===N-1?W+50:x+U+edge,H);c.lineTo(i===0?-50:x+edge,H);c.closePath();c.clip();
    z.d(x-edge-L,U+edge*2+L+Q,clamp((W-x)/(W+U),0,1),t,x);
    c.restore();
    if(i>0){c.strokeStyle='#fff';c.lineWidth=8;c.beginPath();c.moveTo(x-edge,-10);c.lineTo(x+edge,H+10);c.stroke()}}
  // 看板の足と画面
  for(const g of GAMES){const x=signX(g.i)-cam,on=x>-cw&&x<W+cw;g.shot.style.visibility=on?'visible':'hidden';if(!on)continue;
    const gy=-ground(signX(g.i),t),sw=clamp(-vel*.006,-9,9)+Math.sin(t*1.6+g.i)*1.2;
    c.strokeStyle='#fff';c.lineWidth=11;c.lineCap='round';for(const q of[-.26,.26]){c.beginPath();c.moveTo(x+cw*q,cy+ch-20+gy);c.lineTo(x+cw*q*1.15,G+gy+6);c.stroke()}
    g.shot.style.transform=`translate3d(${x}px,${gy}px,0) rotate(${sw}deg)`}
  // たい焼き
  const hx=heroX(),X=cam+hx,zi=clamp(Math.floor(X/U),0,N-1),z=world(GAMES[zi]);
  if(prev>=0&&zi!==prev){jv=Math.max(jv,520);sq=1;for(let k=0;k<12;k++)dust.push({x:X,y:G-34,vx:rnd(-170,170),vy:rnd(-260,-40),l:1,r:rnd(5,13)})}prev=zi;
  if(jv||jump>0){jump+=jv*dt;jv-=1900*dt;if(jump<=0){jump=0;jv=0;sq=Math.max(sq,.8)}}sq=Math.max(0,sq-dt*3.2);
  const run=Math.min(1,Math.abs(vel)/260),step=X/26,size=clamp(W*.2,78,118),gy=ground(X,t),slope=Math.atan2(ground(X-20,t)-ground(X+20,t),40);
  let y=G-size*.42-gy-jump-(z.swim?70+Math.sin(t*1.7)*14:Math.abs(Math.sin(step))*15*run+Math.abs(Math.sin(t*2.4))*3*(1-run));
  const want=(z.swim?Math.sin(t*1.7+1)*.12:slope)+Math.sin(step)*.13*run-clamp(jv/1500,-.4,.4);rot+=(want-rot)*(1-Math.exp(-dt*14));
  if(run>.4&&!z.swim&&jump<=0&&Math.random()<.5)dust.push({x:X-size*.4,y:G-gy-4,vx:rnd(-60,10),vy:rnd(-70,-10),l:.8,r:rnd(4,9)});
  hc.clearRect(0,0,W,H);
  for(let k=dust.length;k--;){const d=dust[k];d.l-=dt*1.8;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=260*dt;if(d.l<=0){dust.splice(k,1);continue}hc.globalAlpha=Math.min(1,d.l*1.4);hc.fillStyle='#fff';hc.beginPath();hc.arc(d.x-cam,d.y,d.r*d.l,0,7);hc.fill()}hc.globalAlpha=1;
  if(!z.swim){hc.fillStyle='#0003';hc.beginPath();hc.ellipse(hx,G-gy+3,size*.36*(1-clamp(jump/500,0,.5)),6,0,0,7);hc.fill()}
  const i=I[z.who];if(ok(i)){const s=1+Math.sin(sq*Math.PI)*.22,w=size,h=w*i.naturalHeight/i.naturalWidth;hc.save();hc.translate(hx,y);hc.rotate(rot);hc.scale(vel<-120?s:-s,2-s);hc.drawImage(i,-w/2,-h/2,w,h);hc.restore()}
});
}
