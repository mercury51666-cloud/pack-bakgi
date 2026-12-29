/* 전국 밤 지도: AI가 추천한 캠핑장 텐트가 밤 9시부터 아침 6시까지 예보대로 버티거나 쓰러진다.
   땅 모양은 따로 그리지 않고, 고캠핑에 있는 텐트 캠핑장 자리를 점으로 찍어 만든다. */
(()=>{const box=$('#map');if(!box)return;
const cvs=box.querySelector('canvas'),g=cvs.getContext('2d'),slide=$('#mhour'),card=$('#mcard'),INK=['#456154','#4f6d5e','#5d7b6b','#6f8c7b','#829a89','#a1b4a3','#c1cebd','#dde3d2','#f3f0e2'];
let D=null,C=[],near=[],p=0,playing=false,down=false,pick=null,seen=true,last=0,w=0,h=0,ended=false;
const pegNow=()=>document.querySelector('[name=fpeg]:checked').value;
/* 지도 좌표(0~1000, 0~1810)를 그림 크기에 맞춘다 */
const fit=(W,H,top=0)=>{const s=Math.min((W-24)/1000,(H-top-20)/1810);return{s,x:(W-1000*s)/2,y:top+(H-top-1810*s)/2}};
const at=(a,q)=>{const i=Math.min(8,Math.floor(q));return a[i]+(a[i+1]-a[i])*(q-i)};
function judge(){const peg=pegNow();for(const x of C){x.w=nightWind(FCS[x.id]);x.v=x.w?verdict(x,peg,x.w):null}}
const fell=(x,q)=>x.v&&(x.v.s==='no'||x.v.s==='out'&&q>=x.v.i);
function draw(g,W,H,q,now,top=0){const f=fit(W,H,top),r=Math.max(1.1,f.s*4.6),B=INK.map(()=>[]);
 for(let i=0;i<near.length;i++){const n=near[i];let v=0;if(C[n[0]].w)v=(at(C[n[0]].w.g,q)*2+at(C[n[1]].w.g,q)+at(C[n[2]].w.g,q))/4;
  B[Math.min(8,Math.floor(v/2.3))].push(f.x+D[i*2]*f.s+(now?Math.sin(now*.0035+D[i*2]*.02+D[i*2+1]*.011)*Math.min(3.2,v*.2):0),f.y+D[i*2+1]*f.s)}
 B.forEach((b,i)=>{g.fillStyle=INK[i];g.beginPath();for(let k=0;k<b.length;k+=2){g.moveTo(b[k]+r,b[k+1]);g.arc(b[k],b[k+1],r,0,7)}g.fill()});
 const t=Math.max(5.5,f.s*21);
 for(const x of [...C].sort((a,b)=>a.my-b.my)){const X=f.x+x.mx*f.s,Y=f.y+x.my*f.s,d=x.f||0,no=x.v&&x.v.s==='no';
  g.save();g.translate(X,Y);g.beginPath();
  if(no){g.moveTo(-t*.8,t*.3);g.lineTo(t*.8,t*.3);g.lineWidth=Math.max(1.6,t*.26);g.strokeStyle='#16211c';g.stroke();g.lineWidth=Math.max(1.2,t*.2);g.strokeStyle='#b98a5e';g.stroke()}
  else{if(d>.02)g.scale(1+d*.45,1+d*.45);g.moveTo(-t*.85,t*.55);g.lineTo(d*t*.9,-t*(.95-d*.75));g.lineTo(t*.85,t*.55);g.closePath();g.lineWidth=1.4;g.strokeStyle='#16211c';g.stroke();g.fillStyle=!x.v?'#8d9a8e':d>.02?'#ff7340':'#f0b93a';g.fill()}
  if(x===pick){g.beginPath();g.arc(0,0,t*1.9,0,7);g.lineWidth=2;g.strokeStyle='#fff8e6';g.stroke()}g.restore()}}
const nightLabel=()=>$('#fnight').selectedOptions[0].textContent;
function words(){const q=Math.round(p),out=C.filter(x=>x.v&&x.v.s==='out'),no=C.filter(x=>x.v&&x.v.s==='no').length,n=out.filter(x=>x.v.i<=q).length,ok=C.filter(x=>x.v&&x.v.s==='ok').length,all=C.filter(x=>x.v).length;
 $('#mclock').textContent=clock(HOURS[q]);slide.value=q;slide.setAttribute('aria-valuetext',`${clock(HOURS[q])}, ${n}곳에서 뽑힘`);
 $('#mcount').innerHTML=all?`<b>${n}</b>곳에서 뽑힘`:'';
 const s=$('#msay');if(down&&!all)s.innerHTML='바람 예보를 못 불러왔어요. <button type="button" id="mretry">다시 받기</button> 강풍주의보 밤은 예보 없이도 볼 수 있어요.';
 else if(!all)s.textContent=C.length?`캠핑장 ${C.length}곳의 바람 예보를 받는 중이에요`:'지도를 준비하고 있어요';
 else s.innerHTML=`${esc(nightLabel())}, ${all}곳 중 <b class="${ok>all/2?'good':''}">${ok}곳</b>만 아침까지 버텨요`+`<small>바람에 뽑히는 곳 ${out.length}곳${no?`, 판자라 ${pegNow()==='v'?'V팩을 ':''}못 박는 곳 ${no}곳`:''}</small>`;
 if(all&&!ok)s.innerHTML=`${esc(nightLabel())}, ${all}곳 <b>모두</b> ${pegNow()==='v'?'기본 팩으로 안 돼요':'팩을 바꿔도 뽑혀요'}`+s.querySelector('small').outerHTML;
 if(ok===all&&all)s.innerHTML=`${esc(nightLabel())}, ${all}곳 모두 아침까지 <b class="good">버텨요</b>`;
 const r=$('#mretry');if(r)r.onclick=load}
/* 어젯밤부터 닷새 뒤까지, 몇 곳에서 뽑히는지 */
function week(){const peg=pegNow(),W='일월화수목금토',L=[-1,0,1,2,3,4,5].map(n=>{let k=0,c=0;for(const x of C){const v=windOn(FCS[x.id],n);if(v){c++;if(verdict(x,peg,v).s==='out')k++}}return{n,k,c}}).filter(x=>x.c),mx=Math.max(1,...L.map(x=>x.k));
 $('#mweek').hidden=L.length<2;if(L.length<2)return;
 $('#mbars').innerHTML=L.map(({n,k})=>{const d=new Date(kst(n)+'T00:00:00Z'),t=n<0?'어젯밤':n===0?'오늘 밤':n===1?'내일 밤':W[d.getUTCDay()]+'요일';
  return`<li><button type="button" data-n="${n}"${n<0?' disabled':''} aria-pressed="${String(n)===NIGHT}" aria-label="${t}, ${k}곳에서 뽑힘"><b>${k}</b><i style="height:${Math.round(4+k/mx*52)}px"></i><span>${t}</span></button></li>`}).join('');
 const y=L.find(x=>x.n<0),t=L.find(x=>x.n===0),df=y&&t?t.k-y.k:0;
 $('#mdiff').textContent=y&&t?(df?`오늘 밤은 어젯밤보다 ${Math.abs(df)}곳 ${df>0?'더':'덜'} 뽑혀요. 예보가 바뀌면 이 숫자도 바뀌어요.`:'오늘 밤은 어젯밤과 같은 수가 뽑혀요. 예보가 바뀌면 이 숫자도 바뀌어요.'):'예보가 바뀌면 이 숫자도 바뀌어요.';
 $('#mbars').querySelectorAll('button').forEach(b=>b.onclick=()=>{const s=$('#fnight');s.value=b.dataset.n;s.dispatchEvent(new Event('change'))})}
function show(x){pick=x;card.hidden=!x;if(!x)return;const mx=x.w?Math.max(...x.w.g):0;
 const t=!x.v?'예보를 받는 중이에요':x.v.s==='out'?`${clock(HOURS[x.v.i])}에 뽑혀요. 최고 돌풍 ${mx}m/s`:x.v.s==='no'?`판자 바닥이라 V팩은 안 박혀요. 최고 돌풍 ${mx}m/s`:`아침까지 버텨요. 최고 돌풍 ${mx}m/s`;
 card.innerHTML=`<p><b>${esc(x.n)}</b> ${esc(x.r)}, ${KN[x.k]} 바닥</p><p class="mv">${t}</p><p><a class="go2" href="${BASE}?${new URLSearchParams({camp:x.id,ground:x.k,date:nightDate()})}">이 바닥에 팩 박아 보기</a><a class="gl" href="https://www.genrank.com/ko-kr/e/${encodeURIComponent(x.e)}">AI 답변 ${x.c}편에서 추천, GenRank.com에서 보기</a></p>`}
const worst=()=>C.filter(x=>x.w).sort((a,b)=>(b.v.s==='out')-(a.v.s==='out')||Math.max(...b.w.g)-Math.max(...a.w.g)||b.c-a.c)[0];
function play(){judge();week();ended=false;for(const x of C)x.f=0;if(!C.some(x=>x.v)){p=0;playing=false;words();return}
 p=calm?9:0;playing=!calm;$('#mplay').textContent='멈추기';if(calm)end();words();if(calm)paint(0)}
function end(){playing=false;ended=true;$('#mplay').textContent='밤 다시 보기';if(!pick)show(worst());else show(pick)}
function size(){const r=cvs.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return;w=r.width;h=r.height;cvs.width=w*d;cvs.height=h*d;g.setTransform(d,0,0,d,0,0);if(calm&&D)paint(0)}
function paint(now){g.clearRect(0,0,w,h);for(const x of C){const to=fell(x,p)?1:0;x.f=now?(x.f||0)+(to-(x.f||0))*.14:to}draw(g,w,h,p,now)}
function loop(now){requestAnimationFrame(loop);if(!D||!seen||document.body.dataset.view==='play')return;if(!w){size();return}
 const dt=Math.min(60,now-last);last=now;if(playing){const a=Math.round(p);p=Math.min(9,p+dt/1050);if(Math.round(p)!==a)words();if(p>=9)end()}
 if(!calm)paint(now)}
async function load(){down=false;words();try{if(!D){const r=await fetch(BASE+'map.json');if(!r.ok)throw 0;const j=await r.json();C=j.c.map(a=>({id:a[0],n:a[1],r:a[2],y:a[3],x:a[4],k:KINDS[a[5]],c:a[6],e:a[7],mx:a[8],my:a[9]}));
   near=[];for(let i=0;i<j.d.length;i+=2){const b=[];C.forEach((x,k)=>{const q=(x.mx-j.d[i])**2+(x.my-j.d[i+1])**2;if(b.length<3||q<b[2][0]){b.push([q,k]);b.sort((m,n)=>m[0]-n[0]);b.length=Math.min(3,b.length)}});near.push(b.map(m=>m[1]))}
   D=j.d;size();words()}
  await getWinds(C)}catch{down=true}play()}
cvs.onclick=e=>{if(!C.length)return;const r=cvs.getBoundingClientRect(),f=fit(w,h),X=(e.clientX-r.left-f.x)/f.s,Y=(e.clientY-r.top-f.y)/f.s;const b=C.map(x=>[(x.mx-X)**2+(x.my-Y)**2,x]).sort((a,b)=>a[0]-b[0])[0];if(Math.sqrt(b[0])*f.s<30){show(b[1]);if(calm)paint(0)}};
$('#mplay').onclick=()=>{if(playing){playing=false;$('#mplay').textContent='이어 보기'}else if(ended||p>=9)play();else{playing=true;$('#mplay').textContent='멈추기'}};
slide.oninput=()=>{playing=false;p=+slide.value;ended=p>=9;$('#mplay').textContent=ended?'밤 다시 보기':'이어 보기';words();if(calm)paint(0)};
$('#fnight').addEventListener('change',()=>{pick=null;card.hidden=true;play()});
document.querySelectorAll('[name=fpeg]').forEach(r=>r.addEventListener('change',()=>{judge();week();words();if(pick)show(pick);if(calm)paint(0)}));
/* 지도 한 장을 그림으로 만들어 보낸다 */
$('#mshare').onclick=async e=>{const b=e.target,keep=b.textContent,k=document.createElement('canvas'),q=k.getContext('2d'),F='"Black Han Sans","Malgun Gothic",sans-serif',ok=C.filter(x=>x.v&&x.v.s==='ok').length,all=C.filter(x=>x.v).length;if(!all)return;
 k.width=1080;k.height=1350;q.fillStyle='#16211c';q.fillRect(0,0,1080,1350);const fs=C.map(x=>x.f),pk=pick;C.forEach(x=>x.f=fell(x,9)?1:0);pick=null;draw(q,1080,1290,9,0,250);C.forEach((x,i)=>x.f=fs[i]);pick=pk;
 q.fillStyle='#efe6d2';q.font=`58px ${F}`;q.fillText(`${NIGHT==='storm'?'강풍주의보 밤':`${+nightDate().slice(5,7)}월 ${+nightDate().slice(8)}일 밤`}, 내 텐트 팩은 버틸까?`,60,110);
 q.fillStyle='#f0b93a';q.font=`46px ${F}`;q.fillText(`AI가 추천한 캠핑장 ${all}곳 중 ${ok}곳만 버텨요`,60,185);
 q.fillStyle='#b9c4b4';q.font='26px "IBM Plex Sans KR","Malgun Gothic",sans-serif';q.fillText('팩 박기 · 출처: GenRank.com, 고캠핑, Open-Meteo · 추정값',60,1312);
 const blob=await new Promise(r=>k.toBlob(r,'image/png')),file=new File([blob],'pack-night.png',{type:'image/png'}),u=location.origin+location.pathname;
 if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'팩 박기',text:'오늘 밤 전국 캠핑장, 팩이 몇 곳에서 뽑힐까 '+u})}catch{}}
 else{const a=document.createElement('a'),o=URL.createObjectURL(blob);a.href=o;a.download='pack-night.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(o),4e3);b.textContent='그림을 저장했어요';setTimeout(()=>b.textContent=keep,2500)}};
addEventListener('resize',size);new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(box);
if(document.body.dataset.view!=='play'){load();requestAnimationFrame(loop)}
})();
