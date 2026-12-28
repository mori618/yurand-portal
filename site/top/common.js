// 3案で共通: ゲームの行を読む、下のアイコン、文字を1つずつに分ける、縦に送った量を「何番目か」に直す
const CALM=matchMedia('(prefers-reduced-motion:reduce)').matches,$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const stage=$('.stage'),pin=$('.pin'),list=$('.games');
const RAW=list.innerHTML,HEAD1=$('h1');let dead=false,dock;
// 動きが途中で止まったら、ふつうの一覧に戻す
function bail(){if(dead)return;dead=true;document.body.classList.remove('live');stage.removeAttribute('style');pin.removeAttribute('style');list.innerHTML=RAW;pin.replaceChildren(HEAD1,list);dock?.remove()}
addEventListener('error',e=>{if(e.message)bail()});
const GAMES=$$('li',list).map((li,i)=>({i,li,id:li.dataset.id,name:li.dataset.name,shot:$('.shot',li),tx:$('.tx',li),rgb:li.dataset.color.match(/\w\w/g).map(h=>parseInt(h,16))}));
const N=GAMES.length,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,m)=>a+(b-a)*m,smooth=m=>{m=clamp(m,0,1);return m*m*(3-2*m)};
// 色は色相でつなぐ（途中が灰色にならない）
const hsl=([r,g,b])=>{r/=255;g/=255;b/=255;const x=Math.max(r,g,b),n=Math.min(r,g,b),d=x-n,l=(x+n)/2;return[((x===r?(g-b)/d:x===g?(b-r)/d+2:(r-g)/d+4)*60+360)%360,d/(1-Math.abs(2*l-1))*100,l*100]};
const mixH=(a,b,m)=>[a[0]+(((b[0]-a[0])%360+540)%360-180)*m,lerp(a[1],b[1],m),lerp(a[2],b[2],m)],css=h=>`hsl(${h[0].toFixed(1)} ${h[1].toFixed(1)}% ${h[2].toFixed(1)}%)`;
for(const g of GAMES)g.color=hsl(g.rgb);
let cur=-1;
function setCur(i){if(i===cur)return;cur=i;GAMES.forEach(g=>g.li.classList.toggle('on',g.i===i));$$('button',dock).forEach((b,k)=>k===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
function makeDock(go){stage.prepend($('h1'));dock=document.createElement('nav');dock.className='dock';dock.setAttribute('aria-label','ゲームを選ぶ');
  for(const g of GAMES){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',g.name.replace('/',''));b.innerHTML=`<img src="/top/img/i-${g.id}.webp" alt="" width="36" height="36">`;b.onclick=()=>go(g.i);dock.append(b)}
  document.body.append(dock);const hide=()=>dock.classList.toggle('off',$('.sheet').getBoundingClientRect().top<innerHeight-90);addEventListener('scroll',hide,{passive:true});hide()}
// 名前を1文字ずつの span にする。見出しは読み上げ用に残す
function split(g){const h=$('h2',g.tx);h.classList.add('sr');const w=document.createElement('div');w.setAttribute('aria-hidden','true');
  const lines=g.name.split('/').map(l=>{const d=document.createElement('span');d.className='word';for(const c of l){const s=document.createElement('span');s.textContent=c===' '?'\u00a0':c;d.append(s)}w.append(d);return d});
  h.after(w);g.word=w;g.lines=lines;g.chars=$$('.word span',w);return w}
function fitWords(max){const W=Math.min(innerWidth-36,760);for(const g of GAMES){const n=Math.max(...g.name.split('/').map(l=>[...l].reduce((a,c)=>a+(/[ -~]/.test(c)?.66:1),0)));const f=Math.min(W/n,g.lines.length>1?max*.72:max);g.lines.forEach(l=>l.style.fontSize=f+'px');g.f=f}}
// 縦に送る案: 1本ぶん送るごとに次へ。真ん中では少し止まる
const SEG=.8;
function scroller(){const px=()=>pin.offsetHeight*SEG;stage.style.height=100+(N-1)*SEG*100+'vh';stage.style.boxSizing='content-box';stage.style.paddingBottom='32px';stage.style.height=100+(N-1)*SEG*100+'lvh';
  // 途中で手を離しても、進んだ向きの1本で止まる
  let tm,down=false,from=0,on=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(down||dead)return;const s=(scrollY-stage.offsetTop)/px();if(s<=0||s>=N-1){from=clamp(Math.round(s),0,N-1);return}
    const f=s-Math.floor(s),d=s-from,to=f<.16||f>.84?Math.round(s):d>0?Math.ceil(s):Math.floor(s);from=to;if(Math.abs(to-s)>.01)scrollTo({top:stage.offsetTop+to*px(),behavior:'smooth'})},150)};
  addEventListener('scroll',on,{passive:true});addEventListener('touchstart',()=>{down=true},{passive:true});for(const n of['touchend','touchcancel'])addEventListener(n,()=>{down=false;on()},{passive:true});
  return{raw:()=>clamp((scrollY-stage.offsetTop)/px(),0,N-1),
    goal(){const s=this.raw(),r=Math.round(s),f=s-r,a=Math.abs(f);return r+Math.sign(f)*.5*smooth((a-.16)/.34)},
    go(i){scrollTo({top:stage.offsetTop+i*px(),behavior:Math.abs(i-this.raw())>3?'auto':'smooth'})}}}
function loop(f){let last=performance.now(),on=true;new IntersectionObserver(e=>{on=e[0].isIntersecting}).observe(pin);
  const run=t=>{if(dead)return;requestAnimationFrame(run);const dt=Math.min((t-last)/1000,.05);last=t;if(on)f(t/1000,dt)};requestAnimationFrame(run)}
const rnd=(a,b)=>a+Math.random()*(b-a);
const pic=n=>{const i=new Image();i.src=`/top/img/${n}.webp`;i.alt='';i.draggable=false;return i};
// 下のアイコンと、画面の下のバーのぶん
document.documentElement.style.setProperty('--gap','calc(100lvh - 100svh)');
