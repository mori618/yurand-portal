// 案3: 縦に送ると、たい焼きが横へ走って、ゲームごとの世界を通りぬける。画面を押すと跳ぶ
if(!CALM){
document.body.classList.add('live');
const S=scroller();makeDock(i=>S.go(i));
const cv=document.createElement('canvas');cv.className='way';pin.prepend(cv);const c=cv.getContext('2d');
const hv=document.createElement('canvas');hv.className='hero';pin.append(hv);const hc=hv.getContext('2d');
for(const g of GAMES){split(g);g.chars.forEach((s,k)=>s.style.setProperty('--k',k))}
const I={};for(const n of['bg-street','bg-battle','bg-puzzle','noren','lantern','sea-l','sea-r','town','islet','t00','t02','t04','t07','t08','t12','t13','t29','t30','t36','t37'])I[n]=pic(n);
const ok=i=>i.complete&&i.naturalWidth;
let W,H,G,U,cw,ch,cy,pos=-.55,jump=0,jv=0,sq=0,prev=-1,cam=0,vel=0,rot=0,T=0;const dust=[];
if(!c.roundRect)c.roundRect=(x,y,w,h)=>c.rect(x,y,w,h);
const INK='#1d1730';
function fit(){W=innerWidth;H=innerHeight;const L=pin.offsetHeight;fitWords(Math.min(64,H*.075));const tx=Math.max(...GAMES.map(g=>g.tx.offsetHeight));
  G=H-74-tx-22;const top=132;ch=clamp(G-top-22,150,470);cw=Math.min(ch*.7,W*.58);ch=Math.min(ch,cw/.66);cy=G-ch-26;U=clamp(W*1.25,470,980);
  pin.style.setProperty('--cy',cy+'px');pin.style.setProperty('--ch',ch+'px');pin.style.setProperty('--cw',cw+'px');
  const d=Math.min(devicePixelRatio||1,2);for(const[v,k]of[[cv,c],[hv,hc]]){v.width=W*d;v.height=L*d;v.style.height=L+'px';k.setTransform(d,0,0,d,0,0)}H=L}
fit();document.fonts?.ready.then(fit);addEventListener('resize',fit);
const signX=i=>i*U+U*.62,heroX=()=>Math.max(W*.17,W*.5-cw*.85);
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
// 世界: d(描く x, 幅, 視点のずれ0..1, 時間, 世界の左端), g(地面の高さのずれ), who(たい焼きの姿)
const Z={
'taiyaki-match':{who:'t37',d(x,w,s,t){sky(x,w,'#7d6bb0','#f0a878');cover(I['bg-street'],x,w,G+40,s);lamps(x-20+s*60,w+60,96,4,t);rect(x,G,w,H,'#6b2a5e');rect(x,G,w,9,'#4a1a42')}},
'ggdemon':{who:'t04',d(x,w,s,t){sky(x,w,'#e9b48a','#f6cf9a');cover(I['bg-battle'],x,w,G+90,s,W>700?-120:-30);rect(x,G,w,H,'#a8421c');rect(x,G,w,10,'#7c2c10');c.strokeStyle='#7c2c1088';c.lineWidth=3;for(let k=1;k<6;k++){c.beginPath();c.moveTo(x,G+k*52);c.lineTo(x+w,G+k*52);c.stroke()}}},
'taiyaki-run':{who:'t37',d(x,w,s,t,x0){sky(x,w,'#3ba4e8','#d3efff');cloud(x+w*.1-s*60,150,1.1);cloud(x+w*.62-s*70,118,1.5);cloud(x+w*.9-s*50,210,.8);
   im(I.town,x+w*.3+(.5-s)*50,G-128,250);rect(x,G-62,w,80,'#1f86e0');c.strokeStyle='#bfe3ff';c.lineWidth=3;c.lineCap='round';for(let k=0;k<16;k++){const X=x+((k*97+t*22)%(w+40)),y=G-52+k*31%44;c.beginPath();c.moveTo(X,y);c.lineTo(X+22,y);c.stroke()}
   for(let k=0;k<6;k++){const X=x+w*(k+.25)/6;rect(X-4,G-86,8,90,'#7a3d0c');im(I.lantern,X,G-96,34,0,Math.sin(t*2+k)*.1)}
   rect(x,G,w,H,'#c4640c');c.strokeStyle='#8f4306';c.lineWidth=4;const st=54;for(let X=x0-Math.floor((x0-x)/st)*st-st;X<x+w;X+=st){c.beginPath();c.moveTo(X,G);c.lineTo(X-34,H);c.stroke()}rect(x,G,w,10,'#8f4306')}},
'taiyaki-slide':{who:'t04',g:(X,t)=>wave(X,t),d(x,w,s,t,x0){sky(x,w,'#2f8fd6','#cdeafb');c.fillStyle='#fff3c4';c.beginPath();c.arc(x+w*.72+(.5-s)*40,170,34,0,7);c.fill();cloud(x+w*.12-s*50,140,1.3);
   im(I.islet,x+w*.86+(.5-s)*60,G-92,150);hill(x,w,G-34,12,70,t*30,'#5fb4ea');hill(x,w,G-14,14,58,-t*42+90,'#3795dc');
   c.fillStyle='#1467b8';c.beginPath();c.moveTo(x-4,H);for(let k=-4;k<=w+8;k+=8)c.lineTo(x+k,G-wave(x+k-x0,t));c.lineTo(x+w+8,H);c.fill();c.strokeStyle='#fff';c.lineWidth=6;c.beginPath();for(let k=-4;k<=w+8;k+=8)c.lineTo(x+k,G-wave(x+k-x0,t));c.stroke()}},
'fishing':{who:'t13',swim:1,d(x,w,s,t){sky(x,w,'#35c3e6','#0a6f9c');c.fillStyle='#ffffff1f';for(let k=0;k<5;k++){const X=x+w*(k+.2)/5+Math.sin(t*.5+k)*20;c.beginPath();c.moveTo(X,0);c.lineTo(X+46,0);c.lineTo(X-60,G);c.lineTo(X-150,G);c.fill()}
   for(let k=0;k<4;k++){const X=x+((k*230+t*(26+k*9))%(w+160))-80;im(I[['t02','t07','t29','t08'][k]],x+w-(X-x),190+k*83%170,44,0,Math.sin(t*2+k)*.15)}
   c.strokeStyle='#ffffffb0';c.lineWidth=2.5;for(let k=0;k<20;k++){const y=G-((t*(30+k*7%34)+k*71)%G);c.beginPath();c.arc(x+w*((k*.618)%1)+Math.sin(t*2+k)*8,y,3+k%4*2.4,0,7);c.stroke()}
   rect(x,G,w,H,'#0a7ba6');hill(x,w,G+2,8,60,0,'#0a7ba6');im(I['sea-l'],x+82,G-50,190);im(I['sea-r'],x+w-70,G-44,190)}},
'swing-jump':{who:'t12',g:X=>Math.sin(X/110)*14,d(x,w,s,t,x0){sky(x,w,'#9fdcec','#e6f6d4');cloud(x+w*.3-s*60,150,1.2);cloud(x+w*.75-s*60,200,.9);hill(x,w,G-70,26,80,s*60,'#b9e08a');hill(x,w,G-34,18,56,s*110+200,'#7cc65a');
   const bx=x+20;rect(bx,-10,42,G+40,'#8a5a34');rect(bx+10,-10,7,G+30,'#6f4526');rect(bx,132,190,17,'#8a5a34');c.fillStyle='#4fa63c';for(const[a,b,r]of[[bx,132,46],[bx+44,108,40],[bx+192,136,34],[bx+160,118,26]]){c.beginPath();c.arc(a,b,r,0,7);c.fill()}
   const q=Math.sin(t*2)*.75,X=bx+120,L=130;c.save();c.translate(X,146);c.rotate(q);c.strokeStyle='#5b3a1c';c.lineWidth=4;c.beginPath();c.moveTo(-3,0);c.lineTo(-3,L);c.stroke();rect(-26,L,52,8,'#5b3a1c');im(I.t02,0,L-22,60);c.restore();
   c.fillStyle='#2a7d38';c.beginPath();c.moveTo(x-4,H);for(let k=-4;k<=w+12;k+=12)c.lineTo(x+k,G-Math.sin((x+k-x0)/110)*14);c.lineTo(x+w+12,H);c.fill()}},
'taiyaki-slot':{who:'t08',d(x,w,s,t){rect(x,0,w,G+20,'#b3152f');rays(x,w,x+w*.62,G*.5,14,t*.25,'#d42a42');rain(x,w,t,['t00','t37','t02','t07'],54);rect(x,G,w,H,'#7a0c22');rect(x,G,w,12,'#ffd23f')}},
'taiyaki-slot2':{who:'t07',d(x,w,s,t){rect(x,0,w,G+20,'#0c7a50');rays(x,w,x+w*.62,G*.5,14,-t*.25,'#149463');rain(x,w,t,['t29','t30','t36','t04'],54);rect(x,G,w,H,'#075038');rect(x,G,w,12,'#ffd23f')}},
'puzzle-rogue':{who:'t30',d(x,w,s,t){rect(x,0,w,G+20,'#14093a');cover(I['bg-puzzle'],x,w,G*1.7,s);const f=['#ff4a4a','#3f8cff','#39c95c','#ffc425','#a855f7','#ff5fa2'];for(let k=0;k<12;k++){const X=x+w*((k*.618+.1)%1),y=120+((k*131)%Math.max(60,G-200))+Math.sin(t*1.5+k)*16,r=15+k%3*7;c.save();c.translate(X,y);c.rotate(t*.8*(k%2?1:-1)+k);c.fillStyle=f[k%6];c.beginPath();k%3?c.roundRect(-r,-r,r*2,r*2,[r,r,k%3>1?2:r*.6,r]):c.arc(0,0,r,0,7);c.fill();c.restore()}
   rect(x,G,w,H,'#2a0f78');c.strokeStyle='#a46bff';c.lineWidth=2;for(let k=1;k<7;k++){const y=G+k*k*7;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.stroke()}for(let k=-9;k<20;k++){c.beginPath();c.moveTo(x+w*k/11,G);c.lineTo(x+w*.5+(w*k/11-w*.5)*3,H);c.stroke()}rect(x,G,w,5,'#d9bcff')}},
};
const edge=22; // 世界の境目はななめ
const ground=(X,t)=>{const i=clamp(Math.floor(X/U),0,N-1),f=X/U-i,z=Z[GAMES[i].id];return z.g?z.g(X-i*U,t)*clamp(Math.min(f,1-f)*9,0,1):0};
pin.addEventListener('click',e=>{if(e.target.closest('a,button'))return;if(jump<=0)jv=620});
const fine=[];
loop((t,dt)=>{T=t;
  const goal=S.goal(),o=pos;pos+=(goal-pos)*(1-Math.exp(-dt*5.5));cam=signX(0)+pos*U-(W*.5+(W>700?0:W*.09));const v=(pos-o)*U/Math.max(dt,.004);vel+=(v-vel)*(1-Math.exp(-dt*10));
  setCur(clamp(Math.round(goal),0,N-1));
  c.clearRect(0,0,W,H);
  const a=Math.floor((cam-edge*2)/U),b=Math.floor((cam+W+edge*2)/U);
  for(let i=a;i<=b;i++){const k=clamp(i,0,N-1),z=Z[GAMES[k].id];let x=i*U-cam;const x0=x;
    c.save();c.beginPath();c.moveTo(i<=0?-50:x+edge,0);c.lineTo(i>=N-1?W+50:x+U+edge,0);c.lineTo(i>=N-1?W+50:x+U-edge,H);c.lineTo(i<=0?-50:x-edge,H);c.closePath();c.clip();
    if(i===k)z.d(x-edge,U+edge*2,clamp((W-x)/(W+U),0,1),t,x0);else{const q=i<0?0:N-1,xx=q*U-cam+(i<0?-U:U);z.d(xx-edge,U+edge*2+4,i<0?0:1,t,xx)}
    c.restore();
    if(i>0&&i<N){c.strokeStyle='#fff';c.lineWidth=8;c.beginPath();c.moveTo(x+edge,-10);c.lineTo(x-edge,H+10);c.stroke()}}
  // 看板の足と画面
  for(const g of GAMES){const x=signX(g.i)-cam,on=x>-cw&&x<W+cw;g.shot.style.visibility=on?'visible':'hidden';if(!on)continue;
    const gy=-ground(signX(g.i),t),sw=clamp(-vel*.006,-9,9)+Math.sin(t*1.6+g.i)*1.2;
    c.strokeStyle='#fff';c.lineWidth=11;c.lineCap='round';for(const q of[-.26,.26]){c.beginPath();c.moveTo(x+cw*q,cy+ch-20+gy);c.lineTo(x+cw*q*1.15,G+gy+6);c.stroke()}
    g.shot.style.transform=`translate3d(${x}px,${gy}px,0) rotate(${sw}deg)`}
  // たい焼き
  const hx=heroX(),X=cam+hx,zi=clamp(Math.floor(X/U),0,N-1),z=Z[GAMES[zi].id];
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
