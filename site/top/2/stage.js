// 案2: 9つのゲームが輪になったメリーゴーラウンド。指ではじくと勢いよく回り、止まったところのゲームが選ばれる
if(!CALM){
document.body.classList.add('live');
const A=Math.PI*2/N;let a=-A*8,v=0,held=null,moved=0,to=0,rate=1.7,W,H,cy,R,cw,ch;
const norm=x=>Math.atan2(Math.sin(x),Math.cos(x));
const go=i=>{rate=7;to=a+norm(-i*A-a);v=0};
makeDock(go);
const cv=document.createElement('canvas');cv.className='ride';pin.prepend(cv);const c=cv.getContext('2d');
const space=document.createElement('div');space.className='space';const world=document.createElement('div');world.className='world';space.append(world);cv.after(space);
const LOOK=['t37','t12','t29','t13','t30','t07','t36','t08','t04'];
for(const g of GAMES){world.append(g.shot);g.rider=pic(LOOK[g.i%9]);g.rider.className='rider';world.append(g.rider);split(g);g.chars.forEach((s,k)=>s.style.setProperty('--k',k))}
const b=document.createElement('button');b.type='button';b.className='spin';b.textContent='おまかせで回す';b.onclick=()=>{rate=7;to=null;v=rnd(15,24)};pin.append(b);
function fit(){W=innerWidth;H=pin.offsetHeight;fitWords(Math.min(60,H*.07));const tx=Math.max(...GAMES.map(g=>g.tx.offsetHeight)),low=H<620,top=low?184:206,bottom=H-82-tx-(low?52:66);
  ch=clamp(bottom-top,104,470);cw=Math.min(ch*.7,W*.56);ch=Math.min(ch,cw/.66);cy=top+(bottom-top)/2;R=Math.max(cw/2/Math.tan(A/2)*(W>700?1.75:1.12),190);
  pin.style.setProperty('--cy',cy+'px');pin.style.setProperty('--ch',ch+'px');pin.style.setProperty('--sy',cy+ch/2+(low?18:30)+'px');pin.style.setProperty('--cw',cw+'px');
  const d=Math.min(devicePixelRatio||1,2);cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0)}
fit();document.fonts?.ready.then(fit);addEventListener('resize',fit);
// はじく
let px,pt,vs=[];
pin.addEventListener('pointerdown',e=>{if(e.target.closest('.go,.spin,.top'))return;held=e.pointerId;moved=0;px=e.clientX;vs=[];to=null;rate=7});
addEventListener('pointermove',e=>{if(e.pointerId!==held)return;const d=e.clientX-px;px=e.clientX;moved+=Math.abs(d);a+=d/R*1.05;vs.push([e.timeStamp,d]);if(vs.length>6)vs.shift();if(moved>8)v=0});
const up=e=>{if(e.pointerId!==held)return;held=null;const q=vs.filter(x=>e.timeStamp-x[0]<110),s=q.reduce((m,x)=>m+x[1],0);if(moved>8)v=clamp(s/R/.07,-26,26)};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
pin.addEventListener('dragstart',e=>e.preventDefault());
for(const g of GAMES)g.shot.addEventListener('click',e=>{if(moved>8&&e.detail){e.preventDefault();return}if(g.i!==cur){e.preventDefault();go(g.i)}});
addEventListener('keydown',e=>{if(e.key==='ArrowRight')go((cur+1)%N);if(e.key==='ArrowLeft')go((cur+N-1)%N)});
let bgc=GAMES[0].color.slice(),hop=0,was=-1;
const ST=18;
function roof(t){ // 屋根としま模様の垂れ。床の円板
  const cx=W/2,rx=Math.min(R*1.14,W*.62),sc=1200/(1200+R),y0=122,y1=cy-ch/2-46,ry=Math.min(26,R*.07),yb=cy+ch/2+16,q=s=>a+s*Math.PI*2/ST;
  c.lineWidth=3;c.strokeStyle='#1d1730';c.lineJoin='round';
  // 床
  for(let s=0;s<ST;s++){const p=q(s),n=q(s+1);c.beginPath();c.moveTo(cx,yb);for(let k=0;k<=4;k++){const w=lerp(p,n,k/4);c.lineTo(cx+Math.sin(w)*rx,yb+Math.cos(w)*ry*1.5)}c.closePath();c.fillStyle=s%2?'#ffd23f':'#fff8e7';c.fill()}
  c.beginPath();c.ellipse(cx,yb,rx,ry*1.5,0,0,Math.PI);c.lineTo(cx-rx,yb+15);c.ellipse(cx,yb+15,rx,ry*1.5,0,Math.PI,0,true);c.closePath();c.fillStyle='#e23b4e';c.fill();c.stroke();
  // 柱
  c.fillStyle='#fff8e7';c.fillRect(cx-9,y1-10,18,yb-y1+10);
  // 屋根（手前の半分）
  const segs=[];for(let s=0;s<ST;s++){const p=q(s),n=q(s+1),m=(p+n)/2;if(Math.cos(m)>-.12)segs.push([Math.cos(m),p,n,s])}segs.sort((x,y)=>x[0]-y[0]);
  for(const[,p,n,s]of segs){const X=w=>cx+Math.sin(w)*rx,Y=w=>y1+Math.cos(w)*ry;
    c.beginPath();c.moveTo(cx,y0);c.lineTo(X(p),Y(p));for(let k=1;k<=4;k++){const w=lerp(p,n,k/4);c.lineTo(X(w),Y(w))}c.closePath();c.fillStyle=s%2?'#e23b4e':'#fff8e7';c.fill();c.stroke();
    const xa=X(p),xb=X(n),h=22;if(xb>xa+1){c.beginPath();c.moveTo(xa,Y(p));for(let k=1;k<=4;k++){const w=lerp(p,n,k/4);c.lineTo(X(w),Y(w))}c.bezierCurveTo(xb,Y(n)+h,xa,Y(p)+h,xa,Y(p));c.closePath();c.fillStyle=s%2?'#fff8e7':'#ffd23f';c.fill();c.stroke()}}
  c.beginPath();c.arc(cx,y0-4,10,0,7);c.fillStyle='#ffd23f';c.fill();c.stroke()}
loop((t,dt)=>{
  if(held===null||moved<=8){
    if(to!==null){const d=to-a;a+=d*(1-Math.exp(-dt*rate));if(Math.abs(d)<.002){a=to;to=null}}
    else if(Math.abs(v)>1.5){a+=v*dt;v*=Math.exp(-dt*(Math.abs(v)>8?.75:1.5))}
    else if(held===null){const g=Math.round((a+v*.18)/A)*A;v=0;to=g}
  }
  const near=((Math.round(-a/A)%N)+N)%N;setCur(near);if(near!==was){was=near;hop=1}hop=Math.max(0,hop-dt*2.2);
  bgc=mixH(bgc,GAMES[near].color,1-Math.exp(-dt*5));stage.style.background=css(bgc);
  c.clearRect(0,0,W,H);roof(t);
  const lean=clamp((to!==null?(to-a)*3:v)*-.5,-7,7);
  world.style.transform=`translateZ(${-R}px)`;
  for(const g of GAMES){const w=g.i*A+a,z=Math.cos(w),x=Math.sin(w),bob=Math.sin(t*2.2+g.i*2.1)*9,front=smooth((z-.8)/.2);
    g.shot.style.transform=`rotateY(${w}rad) translate3d(0,${bob}px,${R+front*46}px) rotateZ(${lean}deg)`;g.shot.style.zIndex=Math.round(z*100);
    g.shot.style.filter=z<.55?`brightness(${lerp(.55,1,smooth((z+1)/1.55))})`:'none';
    g.rider.style.transform=`translate3d(${x*R}px,${-ch/2+bob+6-(g.i===near?Math.sin(hop*Math.PI)*34:0)}px,${z*(R+front*46)+4}px) rotate(${lean*2+Math.sin(t*2.2+g.i*2.1+1)*6}deg)`;g.rider.style.visibility=z>-.1?'visible':'hidden'}
});
}
