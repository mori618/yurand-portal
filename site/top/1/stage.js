// 案1: 縦に送ると、次のゲームの画面と名前が奥から飛んできて組み上がり、手前へ抜けていく
if(!CALM){
document.body.classList.add('live');
const S=scroller();makeDock(i=>S.go(i));
const space=document.createElement('div');space.className='space';const world=document.createElement('div');world.className='world';space.append(world);pin.prepend(space);
const add=(t,c)=>{const e=document.createElement(t);e.className=c;world.append(e);return e};
const gates=Array.from({length:8},(_,k)=>({e:add('div','gate'),k}));
const LOOK=['t37','t12','t29','t13','t30','t07','t02','t36','t08','t04'];
const flies=Array.from({length:12},(_,k)=>{const e=pic(LOOK[k%LOOK.length]);e.className='fly';e.style.width='130px';e.style.margin='-55px 0 0 -65px';world.append(e);return{e,x:(k%2?-1:1)*rnd(.85,1.25),y:.28+Math.sin(k*2.4)*.62,z:k*300,r:rnd(-40,40),w:rnd(-50,50)}});
for(const g of GAMES){world.append(g.shot);split(g);g.side=g.i%2?-1:1;
  g.fl=g.lines.map((l,q)=>[...l.children].map(c=>{const s=add('span','ch');s.textContent=c.textContent;s.setAttribute('aria-hidden','true');return{s,c,q,dx:rnd(-1.2,1.2),dy:rnd(-1.1,1.1),dz:rnd(500,1700),r:rnd(-260,260)}})).flat()}
let W,H,cy,size,pos=-1.6,tilt=[0,0],aim=[0,0];
function fit(){W=innerWidth;H=innerHeight;const L=pin.offsetHeight;fitWords(Math.min(76,H*.085));
  const g0=Math.max(...GAMES.map(g=>g.tx.offsetHeight)),top=128,bottom=L-(L-H)-74-g0;size=clamp(bottom-top+26,190,620);const cw=Math.min(size*.72,W*.76);size=Math.min(size,cw/.66);
  cy=top+(bottom+20-top)/2;pin.style.setProperty('--cy',cy+'px');pin.style.setProperty('--ch',size+'px');pin.style.setProperty('--cw',cw+'px');
  const o=pin.getBoundingClientRect();
  for(const g of GAMES){for(const c of g.fl){const r=c.c.getBoundingClientRect();c.x=r.left+r.width/2-W/2;c.y=r.top-o.top+r.height/2-cy;c.w=r.width;c.s.style.fontSize=g.f+'px';c.s.style.width=c.w+'px';c.s.style.margin=`${-g.f/2}px 0 0 ${-c.w/2}px`}}}
fit();document.fonts?.ready.then(fit);addEventListener('resize',fit);
pin.addEventListener('pointermove',e=>{aim=[e.clientX/W*2-1,e.clientY/H*2-1]});
for(const n of['pointerup','pointercancel','pointerleave'])pin.addEventListener(n,()=>{aim=[0,0]});
for(const g of GAMES)g.shot.addEventListener('click',e=>{if(g.i!==cur){e.preventDefault();S.go(g.i)}});
loop((t,dt)=>{
  const goal=S.goal(),d=goal-pos;pos+=d*(1-Math.exp(-dt*6.5));tilt=tilt.map((v,k)=>v+(aim[k]-v)*(1-Math.exp(-dt*6)));
  const i=clamp(Math.floor(pos),0,N-1),j=Math.min(N-1,i+1),bg=css(mixH(GAMES[i].color,GAMES[j].color,smooth((pos-i-.25)*2)));
  pin.style.background=bg;setCur(clamp(Math.round(goal),0,N-1));
  for(const g of GAMES){
    const p=pos-g.i,a=Math.abs(p),near=p>0,o=near?clamp(1-(p-.3)*2.6,0,1):clamp((p+2.1)*1.6,0,1),vis=o>0;
    const s=g.shot.style;s.visibility=vis?'visible':'hidden';s.pointerEvents=vis&&a<1.2?'auto':'none';
    if(vis){s.opacity=o;const sw=Math.sin(t/1.7+g.i)*6;
      s.transform=`translate3d(${p*-g.side*W*(near?.55:.62)}px,${p*size*(near?-.25:.3)}px,${p*(near?760:620)}px) rotateY(${sw+tilt[0]*18-p*g.side*52}deg) rotateX(${-tilt[1]*12+Math.cos(t/2.1+g.i)*4}deg) rotateZ(${p*g.side*9}deg)`}
    const lo=near?clamp(1-p*2.2,0,1):clamp(1.15-a*1.5,0,1);
    g.fl.forEach((c,q)=>{const z=c.s.style;z.visibility=lo?'visible':'hidden';if(!lo)return;z.opacity=lo;
      z.transform=`translate3d(${c.x+c.dx*a*W*.8}px,${c.y+Math.sin(t*2.6+q*.7)*3+c.dy*a*H*.6}px,${p*c.dz}px) rotate(${c.r*p}deg)`});
  }
  for(const g of gates){const z=((g.k*420+pos*620+t*46)%3360+3360)%3360-2700;g.e.style.opacity=.16*clamp((z+2700)/900,0,1)*clamp((560-z)/500,0,1);g.e.style.transform=`translateZ(${z}px) rotate(${pos*9+g.k*4}deg)`}
  for(const f of flies){const z=((f.z+t*150+pos*1500)%3600+3600)%3600-3000;f.e.style.opacity=clamp((z+3000)/700,0,1)*clamp((620-z)/160,0,1);f.e.style.transform=`translate3d(${f.x*Math.max(W,430)*.66}px,${f.y*H*.46}px,${z}px) rotate(${f.r+t*f.w}deg)`}
});
}
