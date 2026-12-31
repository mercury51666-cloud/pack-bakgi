/* 전국 밤 지도: AI가 추천한 캠핑장마다 텐트에 불이 켜져 있고, 예보대로 팩이 뽑히는 시각에 불이 꺼진다.
   땅 모양은 따로 그리지 않고, 고캠핑에 있는 텐트 캠핑장 자리를 점으로 찍어 만든다.
   흐르는 선은 바람결이다. 캠핑장마다 받은 풍향과 돌풍을 가까운 네 곳끼리 이어서 그린다. */
(()=>{const box=$('#map');if(!box)return;
const cvs=box.querySelector('canvas'),g=cvs.getContext('2d'),slide=$('#mhour'),card=$('#mcard');
let D=null,C=[],land=null,p=0,playing=false,down=false,pick=null,seen=true,last=0,w=0,h=0,ended=false;
const pegNow=()=>document.querySelector('[name=fpeg]:checked').value;
/* 지도 좌표(0~1000, 0~1810)를 그림 크기에 맞춘다 */
const fit=(W,H,top=0)=>{const s=Math.min((W-28)/1000,(H-top-26)/1810);return{s,x:(W-1000*s)/2,y:top+(H-top-1810*s)/2}};
const at=(a,q)=>{const i=Math.min(8,Math.floor(q));return a[i]+(a[i+1]-a[i])*(q-i)};
function judge(){const peg=pegNow();for(const x of C){x.w=nightWind(FCS[x.id]);x.v=x.w?verdict(x,peg,x.w):null}flow=null}
const full=()=>C.length&&C.filter(x=>x.v).length>C.length*.9;
const fell=(x,q)=>x.v&&(x.v.s==='no'||x.v.s==='out'&&q>=x.v.i);

/* 바람결: 지도를 성긴 칸으로 나누고 칸마다 가까운 네 곳의 바람을 거리로 섞는다 */
const GX=21,GY=37;let flow=null,mixes=null,dust=[];
function wind(){const L=C.filter(x=>x.w&&x.w.d&&x.w.d.length===10);if(L.length<4)return null;
 if(!mixes||mixes.n!==L.length){mixes=[];mixes.n=L.length;for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){const X=i*50,Y=j*50;mixes.push(L.map((x,k)=>[(x.mx-X)**2+(x.my-Y)**2+900,k]).sort((a,b)=>a[0]-b[0]).slice(0,4))}}
 const U=[];for(let h=0;h<10;h++){const u=new Float32Array(GX*GY),v=new Float32Array(GX*GY);
  const E=L.map(x=>{const a=(x.w.d[h]+180)*Math.PI/180;return[Math.sin(a)*x.w.g[h],-Math.cos(a)*x.w.g[h]]});
  mixes.forEach((m,c)=>{let s=0;for(const [q,k] of m){s+=1/q;u[c]+=E[k][0]/q;v[c]+=E[k][1]/q}u[c]/=s;v[c]/=s});U.push([u,v])}
 return U}
function gust(X,Y,q){const i=Math.max(0,Math.min(GX-1,Math.round(X/50))),j=Math.max(0,Math.min(GY-1,Math.round(Y/50))),c=j*GX+i,h=Math.min(8,Math.floor(q)),t=q-h,A=flow[h],B=flow[h+1];return[A[0][c]+(B[0][c]-A[0][c])*t,A[1][c]+(B[1][c]-A[1][c])*t]}
function streams(g,f,q,dt,n){if(!flow)flow=wind();if(!flow)return;
 while(dust.length<n)dust.push({l:0,m:1+Math.random()*90});
 const B=[[],[],[]];
 for(const d of dust){if(d.l<=0){d.x=-60+Math.random()*1120;d.y=-60+Math.random()*1900;d.m=d.l=40+Math.random()*70;d.t=[]}
  const [u,v]=gust(d.x,d.y,q),k=dt*.034;d.x+=u*k;d.y+=v*k;d.l-=dt/16;d.t.push(f.x+d.x*f.s,f.y+d.y*f.s);if(d.t.length>36)d.t.splice(0,2);
  const w=Math.hypot(u,v);if(w>1.5)B[w<7?0:w<12?1:2].push(d)}
 g.lineCap='round';B.forEach((b,i)=>{g.strokeStyle=['#7fa39a','#b4cfc4','#fff3d6'][i];g.lineWidth=[.9,1.2,1.7][i];for(const d of b){const a=Math.min(1,d.l/20,(d.m-d.l)/12);if(a<=0||d.t.length<4)continue;g.globalAlpha=a*[.42,.55,.62][i];g.beginPath();g.moveTo(d.t[0],d.t[1]);for(let k=2;k<d.t.length;k+=2)g.lineTo(d.t[k],d.t[k+1]);g.stroke()}});g.globalAlpha=1}

/* 등불 하나를 미리 그려 두고 텐트마다 겹친다 */
const lamp=(()=>{const k=document.createElement('canvas');k.width=k.height=96;const q=k.getContext('2d'),r=q.createRadialGradient(48,48,1,48,48,48);r.addColorStop(0,'rgba(255,214,130,.62)');r.addColorStop(.28,'rgba(255,176,70,.26)');r.addColorStop(1,'rgba(255,150,40,0)');q.fillStyle=r;q.fillRect(0,0,96,96);return k})();
function dots(g,f){const r=Math.max(.9,f.s*3.9);g.fillStyle='#4a6a60';g.beginPath();for(let i=0;i<D.length;i+=2){const X=f.x+D[i]*f.s,Y=f.y+D[i+1]*f.s;g.moveTo(X+r,Y);g.arc(X,Y,r,0,7)}g.fill()}
function draw(g,W,H,q,now,top=0,dt=0){const f=fit(W,H,top),t=Math.max(5,f.s*19);
 const dawn=Math.max(0,(q-7.4)/1.6);if(dawn){const a=g.createLinearGradient(W,top,W*.2,H*.8);a.addColorStop(0,`rgba(232,150,96,${.42*dawn})`);a.addColorStop(.55,`rgba(120,110,120,${.2*dawn})`);a.addColorStop(1,'rgba(40,60,70,0)');g.fillStyle=a;g.fillRect(0,top,W,H-top)}
 if(top)dots(g,f);else{if(!land){land=document.createElement('canvas');land.width=cvs.width;land.height=cvs.height;const l=land.getContext('2d');l.scale(cvs.width/W,cvs.height/H);dots(l,f)}g.drawImage(land,0,0,W,H)}
 if(dt)streams(g,f,q,dt,W>420?300:220);
 const L=[...C].sort((a,b)=>a.my-b.my);g.globalCompositeOperation='lighter';
 for(const x of L){const d=x.f||0;if(x.v&&x.v.s==='no'||d>.98)continue;const R=t*2.7*(1-d)*(now?1+.05*Math.sin(now*.004+x.mx):1);g.drawImage(lamp,f.x+x.mx*f.s-R,f.y+x.my*f.s-R,R*2,R*2)}
 g.globalCompositeOperation='source-over';
 for(const x of L){const X=f.x+x.mx*f.s,Y=f.y+x.my*f.s,d=x.f||0;g.save();g.translate(X,Y);g.beginPath();
  if(x.v&&x.v.s==='no'){g.moveTo(-t*.7,t*.4);g.lineTo(t*.7,t*.4);g.lineWidth=Math.max(1.2,t*.2);g.strokeStyle='#8f7458';g.stroke()}
  else{const e=t*(1+d*.3);g.moveTo(-e*.85,e*.55);g.lineTo(d*e*.8,-e*(.95-d*.85));g.lineTo(e*.85,e*.55);g.closePath();g.lineWidth=1.2;g.strokeStyle='#10191a';g.stroke();g.fillStyle=d>.02?'#f0603a':'#ffc65a';g.fill();
   if(d<=.02){g.beginPath();g.moveTo(-t*.24,t*.55);g.lineTo(0,-t*.2);g.lineTo(t*.24,t*.55);g.closePath();g.fillStyle='#fff4cf';g.fill()}
   if(d>.02&&d<.93&&now){g.beginPath();g.arc(0,0,t*(1+d*2.6),0,7);g.strokeStyle='#ff8a5c';g.globalAlpha=1-d;g.lineWidth=2;g.stroke()}}
  g.restore()}
 if(pick&&C.includes(pick)){const X=f.x+pick.mx*f.s,Y=f.y+pick.my*f.s;g.beginPath();g.arc(X,Y,t*1.8,0,7);g.lineWidth=2;g.strokeStyle='#fff8e6';g.stroke();
  g.font='700 14px "IBM Plex Sans KR","Malgun Gothic",sans-serif';const m=g.measureText(pick.n).width/2+4;g.textAlign='center';g.lineJoin='round';g.lineWidth=5;g.strokeStyle='#10191a';const tx=Math.max(m,Math.min(W-m,X)),ty=Y-t*1.8-8;g.strokeText(pick.n,tx,ty);g.fillStyle='#fff8e6';g.fillText(pick.n,tx,ty);g.textAlign='left'}}
/* 땅 단면마다 그 바닥의 캠핑장이 아침까지 몇 곳 버티는지 */
function soils(){document.querySelectorAll('.cuts a').forEach(a=>{const L=C.filter(x=>x.k===KINDS[a.dataset.k]),n=L.filter(x=>x.v&&x.v.s==='ok').length;if(L.length)a.querySelector('small').innerHTML=`<i>${L.length}곳 중</i> <i>${n}곳 버팀</i>`})}
const nightLabel=()=>$('#fnight').selectedOptions[0].textContent;
function words(){const q=Math.round(p),out=C.filter(x=>x.v&&x.v.s==='out'),no=C.filter(x=>x.v&&x.v.s==='no').length,n=out.filter(x=>x.v.i<=q).length,ok=C.filter(x=>x.v&&x.v.s==='ok').length,all=C.filter(x=>x.v).length,on=full();
 $('#mclock').textContent=clock(HOURS[q]);slide.value=q;slide.setAttribute('aria-valuetext',`${clock(HOURS[q])}, ${n}곳에서 뽑힘`);slide.style.setProperty('--p',p/9*100+'%');
 $('#mcount').textContent=on&&n?`${n}곳 뽑힘`:'';$('#mbig').innerHTML=on?`<b>${ok+out.length-n}</b>곳 ${q>8?'버텨요':'버티는 중'}<small>${all}곳 가운데</small>`:'';
 const s=$('#msay');if(down&&!on)s.innerHTML='바람 예보를 못 불러왔어요. <button type="button" id="mretry">다시 받기</button> 강풍주의보 밤은 예보 없이도 볼 수 있어요.';
 else if(!on)s.textContent=C.length?`캠핑장 ${C.length}곳의 바람 예보를 받는 중이에요`:'지도를 준비하고 있어요';
 else{const t=`<small>바람에 뽑히는 곳 ${out.length}곳${no?`, 판자라 ${pegNow()==='v'?'V팩을 ':''}못 박는 곳 ${no}곳`:''}${NIGHT!=='storm'&&FCAT?`. ${stamp()} 예보`:''}</small>`;
  s.innerHTML=(!ok?`${esc(nightLabel())}, ${all}곳 <b>모두</b> ${pegNow()==='v'?'기본 팩으로 안 돼요':'팩을 바꿔도 뽑혀요'}`:ok===all?`${esc(nightLabel())}, ${all}곳 모두 아침까지 <b class="good">버텨요</b>`:`${esc(nightLabel())}, ${all}곳 중 <b class="${ok>all/2?'good':''}">${ok}곳</b>만 아침까지 버텨요`)+t}
 const r=$('#mretry');if(r)r.onclick=load}
const stamp=()=>{const d=new Date(FCAT+9*36e5);return`${d.getUTCMonth()+1}월 ${d.getUTCDate()}일 ${d.getUTCHours()}시에 받은`};
/* 어젯밤부터 닷새 뒤까지, 몇 곳에서 뽑히는지 */
function week(){const peg=pegNow(),W='일월화수목금토',L=[-1,0,1,2,3,4,5].map(n=>{let k=0,c=0;if(full())for(const x of C){const v=windOn(FCS[x.id],n);if(v){c++;if(verdict(x,peg,v).s==='out')k++}}return{n,k,c}}).filter(x=>x.c),mx=Math.max(1,...L.map(x=>x.k));
 $('#mweek').hidden=L.length<2;if(L.length<2)return;
 $('#mbars').innerHTML=L.map(({n,k})=>{const d=new Date(kst(n)+'T00:00:00Z'),t=n<0?'어젯밤':n===0?'오늘 밤':n===1?'내일 밤':W[d.getUTCDay()]+'요일';
  return`<li><button type="button" data-n="${n}"${n<0?' disabled':''} aria-pressed="${String(n)===NIGHT}" aria-label="${t}, ${k}곳에서 뽑힘"><b>${k}</b><i style="height:${Math.round(4+k/mx*52)}px"></i><span>${t}</span></button></li>`}).join('');
 const y=L.find(x=>x.n<0),t=L.find(x=>x.n===0),df=y&&t?t.k-y.k:0;
 $('#mdiff').textContent=y&&t?(df?`오늘 밤은 어젯밤보다 ${Math.abs(df)}곳 ${df>0?'더':'덜'} 뽑혀요. 예보가 바뀌면 이 숫자도 바뀌어요.`:'오늘 밤은 어젯밤과 같은 수가 뽑혀요. 예보가 바뀌면 이 숫자도 바뀌어요.'):'예보가 바뀌면 이 숫자도 바뀌어요.';
 $('#mbars').querySelectorAll('button').forEach(b=>b.onclick=()=>{const s=$('#fnight');s.value=b.dataset.n;s.dispatchEvent(new Event('change'))})}
function show(x){pick=x;card.hidden=!x;if(!x)return;const mx=x.w?Math.max(...x.w.g):0;
 const t=!x.v?'예보를 받는 중이에요':x.v.s==='out'?`${clock(HOURS[x.v.i])}에 뽑혀요. 최고 돌풍 ${mx}m/s`:x.v.s==='no'?`판자 바닥이라 V팩은 안 박혀요. 최고 돌풍 ${mx}m/s`:`아침까지 버텨요. 최고 돌풍 ${mx}m/s`;
 card.innerHTML=`<p class="mn"><b>${esc(x.n)}</b><span>${esc(x.r)}, ${KN[x.k]} 바닥</span></p><p class="mv">${t}</p><p><a class="go2" href="${BASE}?${new URLSearchParams({camp:x.id,ground:x.k,date:nightDate()})}">이 바닥에 팩 박아 보기</a><a class="gl" href="https://www.genrank.com/ko-kr/e/${encodeURIComponent(x.e)}">AI 답변 ${x.c}편에서 추천, GenRank.com에서 보기</a></p><p class="from">추천이 나온 질문: <a href="https://www.genrank.com/ko-kr/q/${x.q}">${esc(x.qt)}</a></p>`}
const worst=()=>C.filter(x=>x.w).sort((a,b)=>(b.v.s==='out')-(a.v.s==='out')||Math.max(...b.w.g)-Math.max(...a.w.g)||b.c-a.c)[0];
/* 밤을 소리로 듣기: 바람 소리는 그 시각 전국 돌풍의 평균만큼 커지고, 팩이 뽑힐 때마다 쇳소리가 난다.
   북쪽 캠핑장은 높은 음, 남쪽은 낮은 음. 한꺼번에 뽑히면 차례로 울리고, 많을수록 빨라진다. */
const NOTES=[1319,1175,988,880,784,659,587,494,440,392];let sound=false,air=null,queue=[],ring=0;
function breeze(){audio();if(!ac)return;if(ac.state==='suspended')ac.resume();if(air)return;const b=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<d.length;i++){v=.97*v+(Math.random()*2-1)*.09;d[i]=v}
 const n=ac.createBufferSource(),f=ac.createBiquadFilter();air=ac.createGain();air.gain.value=0;n.buffer=b;n.loop=true;f.type='lowpass';f.frequency.value=500;air.f=f;n.connect(f).connect(air).connect(ac.destination);n.start()}
function hear(now){if(!air)return;const L=C.filter(x=>x.w),q=Math.min(9,p),m=L.length?L.reduce((s,x)=>s+at(x.w.g,q),0)/L.length:0,on=sound&&playing;
 air.gain.setTargetAtTime(on?Math.min(.9,m*.045):0,ac.currentTime,.25);air.f.frequency.setTargetAtTime(250+m*55,ac.currentTime,.3);
 for(const x of C){const d=fell(x,p)&&x.v.s==='out';if(d&&!x.rung&&on)queue.push(x);x.rung=d}
 if(!on)queue=[];else if(queue.length&&now-ring>Math.max(28,170-queue.length*5)){ring=now;const x=queue.splice(Math.floor(Math.random()*queue.length),1)[0];clink(NOTES[Math.max(0,Math.min(9,Math.floor(x.my/181)))],.09,.5)}}
$('#msnd').onclick=e=>{sound=!sound;e.target.setAttribute('aria-pressed',sound);e.target.textContent=sound?'소리 끄기':'이 밤을 소리로 듣기';if(sound){muted=false;breeze();if(!playing)play()}};
function play(){judge();week();if(full())soils();ended=false;for(const x of C){x.f=0;x.rung=false}queue=[];if(!full()){p=0;playing=false;words();return}
 p=calm?9:0;playing=!calm;$('#mplay').textContent='멈추기';if(calm)end();words();if(calm)paint(0)}
function end(){playing=false;ended=true;$('#mplay').textContent='밤 다시 보기';if(!pick)show(worst());else show(pick)}
function size(){const r=cvs.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return;w=r.width;h=r.height;cvs.width=w*d;cvs.height=h*d;land=null;dust.forEach(x=>x.l=0);g.setTransform(d,0,0,d,0,0);if(calm&&D)paint(0)}
function paint(now,dt=0){g.clearRect(0,0,w,h);for(const x of C){const to=fell(x,p)?1:0;x.f=now?(x.f||0)+(to-(x.f||0))*.14:to}draw(g,w,h,p,now,0,dt)}
function loop(now){requestAnimationFrame(loop);if(!D||!seen||document.body.dataset.view==='play')return;if(!w){size();return}
 hear(now);
 const dt=Math.min(60,now-last);last=now;if(playing){const a=Math.round(p);p=Math.min(9,p+dt/900);if(Math.round(p)!==a)words();if(p>=9)end()}
 if(playing)slide.style.setProperty('--p',p/9*100+'%');if(!calm)paint(now,dt)}
async function load(){down=false;words();try{if(!D){const j=await grab('map.json');C=j.c.map(a=>({id:a[0],n:a[1],r:a[2],y:a[3],x:a[4],k:KINDS[a[5]],c:a[6],e:a[7],mx:a[8],my:a[9],q:a[10],qt:a[11]}));
   D=j.d;size();words()}
  await getWinds(C)}catch{down=true}play()}
cvs.onclick=e=>{if(!C.length)return;const r=cvs.getBoundingClientRect(),f=fit(w,h),X=(e.clientX-r.left-f.x)/f.s,Y=(e.clientY-r.top-f.y)/f.s;const b=C.map(x=>[(x.mx-X)**2+(x.my-Y)**2,x]).sort((a,b)=>a[0]-b[0])[0];if(Math.sqrt(b[0])*f.s<30){show(b[1]);if(calm)paint(0);card.scrollIntoView({behavior:calm?'auto':'smooth',block:'nearest'})}};
$('#mplay').onclick=()=>{if(playing){playing=false;$('#mplay').textContent='이어 보기'}else if(ended||p>=9)play();else{playing=true;$('#mplay').textContent='멈추기'}};
slide.oninput=()=>{playing=false;p=+slide.value;ended=p>=9;$('#mplay').textContent=ended?'밤 다시 보기':'이어 보기';words();if(calm)paint(0)};
$('#fnight').addEventListener('change',()=>{pick=null;card.hidden=true;play()});
document.querySelectorAll('[name=fpeg]').forEach(r=>r.addEventListener('change',()=>{$('#fpname').textContent=pegNow()==='v'?'기본 팩으로':'맞는 팩으로';judge();week();if(full())soils();words();if(pick)show(pick);if(calm)paint(0)}));
/* 지도 한 장을 그림으로 만들어 보낸다 */
$('#mshare').onclick=async e=>{const b=e.target,keep=b.textContent,k=document.createElement('canvas'),q=k.getContext('2d'),F='"Black Han Sans","Malgun Gothic",sans-serif',ok=C.filter(x=>x.v&&x.v.s==='ok').length,all=C.filter(x=>x.v).length;if(!full())return;
 k.width=1080;k.height=1350;q.fillStyle='#16211c';q.fillRect(0,0,1080,1350);const fs=C.map(x=>x.f),pk=pick;C.forEach(x=>x.f=fell(x,9)?1:0);pick=null;draw(q,1080,1290,7,0,250);C.forEach((x,i)=>x.f=fs[i]);pick=pk;
 q.fillStyle='#efe6d2';q.font=`58px ${F}`;q.fillText(`${NIGHT==='storm'?'강풍주의보 밤':`${+nightDate().slice(5,7)}월 ${+nightDate().slice(8)}일 밤`}, 내 텐트 팩은 버틸까?`,60,110);
 q.fillStyle='#f0b93a';q.font=`46px ${F}`;q.fillText(`AI가 추천한 캠핑장 ${all}곳 중 ${ok}곳만 버텨요`,60,185);
 q.fillStyle='#b9c4b4';q.font='26px "IBM Plex Sans KR","Malgun Gothic",sans-serif';q.fillText('팩 박기 · 출처: GenRank.com, 고캠핑, Open-Meteo · 추정값',60,1312);
 const blob=await new Promise(r=>k.toBlob(r,'image/png')),file=new File([blob],'pack-night.png',{type:'image/png'}),u=location.origin+location.pathname;
 if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'팩 박기',text:'오늘 밤 전국 캠핑장, 팩이 몇 곳에서 뽑힐까 '+u})}catch{}}
 else{const a=document.createElement('a'),o=URL.createObjectURL(blob);a.href=o;a.download='pack-night.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(o),4e3);b.textContent='그림을 저장했어요';setTimeout(()=>b.textContent=keep,2500)}};
addEventListener('resize',size);new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(box);
if(document.body.dataset.view!=='play'){load();requestAnimationFrame(loop)}
})();
