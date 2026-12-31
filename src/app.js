const app=$('.app'),cv=$('.scene canvas'),c=cv.getContext('2d');
let W=390,H=600,S={},DATA=null,CAMP=JSON.parse($('#first').textContent),FC=null,FCID=0,kind='',showAll=false,saved=null;
const bestPeg=(site,mx,wet)=>site==='deck'?'d':holds('v',site,1,wet)>mx*1.2?'v':'f';
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v));return true}catch{return null}}
function reset(){S={site:kind,peg:$('[name=peg]:checked').value,depth:.1,shown:.1,bend:0,phase:'hammer',swing:0,shake:0,t:0,gust:0,sway:0,out:null,fall:0,fly:0,bits:[],hits:0,wind:[],wet:false,lead:0,hold:0,tod:0,drift:0,sky:null};
 app.dataset.phase='hammer';$('#sheet').classList.remove('on');ready();say(kind?'화면을 두드려 팩을 박으세요':'먼저 내 자리 바닥을 골라 주세요')}
function say(t){if($('#say').textContent!==t)$('#say').textContent=t}
function rnd(seed){let a=seed;return()=>{a=a*16807%2147483647;return a/2147483647}}

/* 밤바람 */
async function forecast(){const id=++FCID,x=CAMP;FC=null;ready();
 try{await getWinds([x]);if(id===FCID){FC=FCS[x.id];ready()}}
 catch{if(id===FCID){FC=false;ready();say('바람 예보를 못 불러왔어요. 강풍주의보 밤으로 연습하거나 다시 시도하세요')}}}
const windOf=()=>nightWind(FC);
function ready(){const w=windOf(),b=$('#go');b.innerHTML=w?'밤<br>보내기':FC===null?'예보<br>받는 중':'예보<br>다시 받기';
 b.disabled=!w&&FC===null||(!!w&&(S.depth<.35||S.phase!=='hammer'))}

/* 바닥: 아는 곳은 자동, 모르는 곳은 직접 */
function grounds(){const f=$('#ground'),g=CAMP.g,known=g?KINDS.map((k,i)=>[k,g[i]]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]):[];
 const all=showAll||!known.length;if(!all&&!known.some(x=>x[0]===kind))kind=known[0][0];
 f.className='ground'+(all&&!kind?' ask':'');
 f.innerHTML=`<legend>${known.length?(all?'내 자리 바닥':'고캠핑에 적힌 바닥'):'바닥 정보가 없어요. 직접 고르세요'}</legend>`+(all?KINDS.map(k=>[k]):known).map(([k,n])=>`<label><input type="radio" name="ground" value="${k}"${k===kind?' checked':''}>${KN[k]}${n?` ${n}면`:''}</label>`).join('')+(all?'':'<button type="button" id="other">다른 바닥이에요</button>');
 f.querySelectorAll('input').forEach(r=>r.onchange=()=>{kind=r.value;f.classList.remove('ask');reset()});
 const o=$('#other');if(o)o.onclick=()=>{showAll=true;grounds();f.querySelector(':checked,input').focus()}}
function setCamp(x,k){CAMP=x;kind=k||'';showAll=!!(k&&x.g&&!x.g[KINDS.indexOf(k)]);$('#camp').textContent=x.n;grounds();reset();forecast();url()}
const FROM=(new URLSearchParams(location.search).get('q')||'').replace(/[^a-z0-9-]/g,'');
function url(){const q=new URLSearchParams({camp:CAMP.id});if(kind)q.set('ground',kind);q.set('date',nightDate());if(FROM)q.set('q',FROM);history.replaceState(null,'','?'+q)}

/* 소리 */
let ac,wg,muted=false;
function audio(){if(ac)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
 const b=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const n=ac.createBufferSource();n.buffer=b;n.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=380;f.Q.value=.7;wg=ac.createGain();wg.gain.value=0;n.connect(f).connect(wg).connect(ac.destination);n.start()}
function clink(fr,vol=.25,len=.16){if(!ac||muted)return;const t=ac.currentTime;for(const [m,v] of [[1,1],[2.76,.4],[5.4,.15]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=fr*m;g.gain.setValueAtTime(vol*v,t);g.gain.exponentialRampToValueAtTime(.001,t+len/m**.4);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.05)}}

/* 망치질 */
function hit(power=1){
 if(S.phase!=='hammer')return;audio();if(ac&&ac.state==='suspended')ac.resume();
 if(!S.site){if(!$('#ground').children.length)return;say('먼저 내 자리 바닥을 골라 주세요');const f=$('#ground').querySelector('input');if(f)f.focus();return}
 const fit=FIT[S.site][S.peg],hard=S.site==='gravel'||S.site==='pebble';S.swing=1;S.hits++;S.shake=calm?0:6*power;
 if(navigator.vibrate)navigator.vibrate(fit?28:[12,30,12]);
 const e=entry();
 if(!fit){clink(S.site==='deck'?190:240,.3,.09);say(S.site==='deck'?'데크 판자에는 이 팩이 안 들어가요. 데크팩을 골라 보세요':'데크팩은 판자 틈에 끼우는 팩이에요. 땅에는 안 박혀요');return}
 if(S.depth>=1){clink(900);say('끝까지 박혔어요. 이제 밤을 보내 보세요');return}
 if(S.depth>=fit[1]){S.bend=Math.min(1,S.bend+.4);clink(300,.3,.12);say('돌에 걸려 휘었어요. 더는 안 들어가요')}
 else{S.depth=Math.min(fit[1],S.depth+fit[0]*power);clink((hard?620:420)+S.depth*380);
  say(S.depth>=1?'끝까지 박혔어요. 이제 밤을 보내 보세요':hard?'돌 사이로 파고드는 중':S.site==='deck'?'판자 틈에 끼우는 중':'잘 들어가요')}
 for(let i=0;i<(calm?0:9);i++)S.bits.push({x:e.x,y:e.y,vx:(Math.random()-.5)*5,vy:-2-Math.random()*4,r:1.5+Math.random()*3,l:1});
 ready();
}
function entry(){return{x:W*.75,y:H*.64}}

/* 진행 */
let last=0;
function tick(now){
 requestAnimationFrame(tick); /* 먼저 예약해, 한 번 오류가 나도 그림이 멈추지 않게 한다 */
 if(!W||!H){size();return}
 const dt=Math.min(50,now-last||16),k=dt/16.7;last=now;perf=calm?0:now;S.drift+=(6+S.gust*5)*dt/1000;
 const goal=S.phase==='hammer'?0:S.lead*.16+S.t*.84;S.tod+=(goal-S.tod)*Math.min(1,.08*k);
 if(S.w){const n=S.phase==='hammer'?0:Math.round(S.t*9);S.sky={rain:S.w.rains[n],temp:S.w.temps[n]}}
 S.shown+=(S.depth-S.shown)*Math.min(1,.4*k);S.swing=Math.max(0,S.swing-.075*k);S.shake*=.8;
 S.bits=S.bits.filter(b=>{b.x+=b.vx*k;b.y+=b.vy*k;b.vy+=.35*k;b.l-=.028*k;return b.l>0});
 if(S.phase==='night'){
  const ws=S.wind;
  if(!S.out&&S.lead<1){S.lead=Math.min(1,S.lead+dt/(calm?300:1800));S.gust=ws[0]*S.lead*.8;$('#hour').textContent='21시';$('#gust').textContent='돌풍 '+ws[0]+'m/s';say('해가 졌어요. 바람이 불기 시작해요')}
  else if(!S.out){S.t=Math.min(1,S.t+dt/(calm?2500:8500));const p=S.t*9,i=Math.min(8,Math.floor(p)),v=ws[i]+(ws[i+1]-ws[i])*(p-i);
   S.gust=Math.max(0,v+(calm?0:Math.sin(now*.006)*Math.min(.8,v*.2)));const ni=Math.round(p);$('#hour').textContent=HOURS[ni]+'시';$('#gust').textContent='돌풍 '+ws[ni]+'m/s';
   const g=Math.min(14,S.gust);S.sway+=(g*.9+(calm?0:Math.sin(now*.013)*g*.22)-S.sway)*.12*k;
   if(v>S.hold){S.out={i:ws[ni]>S.hold?ni:Math.min(9,i+1),ok:false};clink(700,.3,.4);if(navigator.vibrate)navigator.vibrate([60,40,120]);say('뽑혔어요!');setTimeout(finish,calm?500:2100)}
   else{say(v>S.hold*.75?'줄이 팽팽해졌어요':v<4?'바람이 잔잔해요':'아직 괜찮아요');if(S.t>=1){S.out={i:-1,ok:true};say('해가 떴어요. 텐트가 그대로예요');setTimeout(finish,calm?700:2300)}}}
  else if(!S.out.ok){S.fly=Math.min(1.1,S.fly+.022*k);S.fall=Math.min(1,S.fall+.02*k);S.gust*=.995}
  if(wg)wg.gain.value=muted?0:Math.min(.35,S.gust*.026);
 }else if(wg)wg.gain.value*=.94;
 draw();
}
const josa=(w,a,b)=>{const x=w.charCodeAt(w.length-1)-44032;return w+(x>=0&&x%28?a:b)};
/* 같은 밤을 다른 팩으로 보냈다면 */
function compare(){const D={v:'돌에 걸려 반쯤만 들어가요',d:'판자 틈에 끼우는 팩이에요'};
 $('#cmp').innerHTML=['v','f','d'].map(p=>{const fit=(FIT[S.site]||{})[p],h=holds(p,S.site,1,S.wet),i=fit?S.wind.findIndex(v=>v>h):0,ok=fit&&i<0;
  const txt=!fit?(S.site==='deck'?'판자에 안 들어가요':'땅에 안 박혀요'):ok?'아침까지 버텨요':`${clock(HOURS[i])}에 뽑혀요`;
  return`<li class="${ok?'ok':'no'}${p===S.peg?' me':''}"><span><b>${PEG[p].n}</b><em>${txt}</em></span><i aria-hidden="true">${S.wind.map((v,n)=>`<u class="${fit&&(ok||n<i)?'on':n===i&&fit?'x':''}"></u>`).join('')}</i>${fit?`<small>약 ${Math.floor(h)}m/s까지${fit[1]<1?', '+D.v:''}</small>`:''}</li>`}).join('')}
const nightName=()=>NIGHT==='storm'?'강풍주의보 밤':$('#night').selectedOptions[0].textContent;
function finish(){
 if(S.phase!=='night')return;S.phase='done';const o=S.out,w=S.w,mx=Math.max(...S.wind),gn=KN[S.site],best=bestPeg(S.site,mx,S.wet);
 const bh=holds(best,S.site,1,S.wet),hr=o.ok?0:HOURS[o.i],when=clock(hr);
 const stuck=FIT[S.site][S.peg][1]<1;
 $('#rt').textContent=o.ok?'아침까지 버텼어요':when+', 팩이 뽑혔어요';
 $('#rp').textContent=o.ok?`${nightName()} 가장 센 돌풍은 ${mx}m/s예요. ${gn} 바닥에 박은 ${josa(PEG[S.peg].n,'은','는')} 약 ${Math.floor(S.hold)}m/s까지 버틸 것으로 봤어요.`+(S.peg==='v'&&best==='f'?' 여유가 적으니 단조팩이 더 안전해요.':'')
  :`돌풍 ${S.wind[o.i]}m/s에 졌어요. ${nightName()} 가장 센 돌풍은 ${mx}m/s예요. `+(bh<=mx?'이 바람은 더 좋은 팩으로도 버티기 어려워요.':stuck?`${gn} 바닥에서는 ${josa(PEG[S.peg].n,'이','가')} 돌에 걸려 끝까지 안 들어가요. ${PEG[best].n}으로 바꾸세요.`:S.depth<1?'끝까지 박으면 더 오래 버텨요.':`${PEG[best].n}으로 바꾸세요.`);
 const notes=[];if(mx>=20||w.mean>=14)notes.push('강풍주의보 수준의 바람이에요. 팩을 바꾸는 것보다 날짜를 옮기는 게 안전해요.');else if(bh<=mx)notes.push('팩만으로는 버티기 어려운 바람이에요. 캠핑장에 바람막이 자리를 물어보거나 날짜를 옮기세요.');
 if(S.wet)notes.push('비가 와서 땅이 물러져요. 팩을 두 개씩 박거나 돌로 눌러 두세요.');
 if(w.rain>=1&&!S.wet&&Math.max(...w.temps)<=0)notes.push('눈 예보가 있어요. 쌓이면 텐트가 눌리니 자기 전에 털어 주세요.');
 if(w.low<=-3&&S.site!=='deck')notes.push(`밤 기온이 영하 ${Math.abs(Math.round(w.low))}도까지 내려가요. 땅이 얼면 긴 팩이 안 들어가니 짧고 굵은 동계 팩도 챙기세요.`);
 $('#warn').hidden=!notes.length;$('#warn').textContent=notes.join(' ');
 const deck=S.site==='deck',items=[[PEG[best].n,'텐트 고리 수 + 2개'],[deck?'고리 달린 스트링':'스트링',mx>=10?'있는 대로 다':'4줄'],[deck?'장갑':'망치와 팩 뽑개','1개']];if(w.low<=-3&&!deck)items.push(['짧은 동계 팩','텐트 고리 수']);
 list(items.map(i=>[...i,false]));$('#save').textContent='준비물 저장';$('#share').textContent='이 결과를 그림으로 보내기';$('#ask').textContent='캠핑장에 물어볼 말 복사';
 const tel=(CAMP.tel||'').replace(/[^0-9-]/g,'');$('#call').hidden=!tel;$('#call').href='tel:'+tel;compare();$('#cmpbox').hidden=false;aiBox();trip();sheet();
}
function list(items){$('#list').innerHTML=items.map(i=>`<li><label><input type="checkbox"${i[2]?' checked':''}><span>${esc(i[0])}</span><b>${esc(i[1])}</b></label></li>`).join('')}
function sheet(){const sh=$('#sheet');sh.classList.add('on');sh.focus({preventScroll:true});sh.scrollIntoView({behavior:calm?'auto':'smooth',block:'start'})}
const GR='https://www.genrank.com/ko-kr/';
function aiBox(){const a=CAMP.ai,m=RULE.meta;let h;
 if(a){const n=a.n,Q=L=>L.map(q=>`<blockquote>${esc(q.t)}</blockquote><p class="src">${esc(m.models[q.m]||q.m)}, ${q.w} 주 측정 · 질문 <a href="${GR}q/${q.q}">${esc(q.qt)}</a></p>`).join('');
  h=`<p class="fact">${n?`추천 답변 ${a.c}편 중 ${n}편이 말했어요`:`추천 답변 ${a.c}편 모두 말하지 않았어요`}</p><p class="src">이 숫자의 출처: GenRank.com ${a.e.slice(0,3).map(e=>`<a href="${GR}e/${encodeURIComponent(e[1])}">${esc(e[0])}</a>`).join(', ')}${a.in?`<br>추천이 나온 질문: ${a.in.map(q=>`<a href="${GR}q/${q[0]}">${esc(q[1])}</a> ${q[2]}편`).join(', ')}`:''}</p>`+(S.wind.length&&NIGHT!=='storm'?`<p>${nightName()} 이곳의 가장 센 돌풍은 ${Math.max(...S.wind)}m/s예요. ${n?'AI가 한 말과 견줘 보세요.':'AI에게 캠핑장만 물으면 이런 이야기는 잘 안 해요.'}</p>`:'')+Q(a.wq)+(a.q.length?`<h3>AI가 대신 한 말</h3>`+Q(a.q):'')+`<p class="src"><a href="${BASE}camp/${CAMP.id}/">${esc(CAMP.n)} 바닥과 AI 답변 모두 보기</a></p>`}
 else h=`<p class="fact">AI 캠핑장 추천 답변 ${m.answers}편 중 텐트 팩을 말한 답은 ${m.peg}편, 바람은 ${m.wind}편</p><p>${esc(CAMP.n)}의 추천 답변은 아직 연결하지 못했어요.</p><p class="src">${m.weeks[0]}~${m.weeks[1]} 주 측정 · 출처: <a href="${GR}c/places-campsites">GenRank.com 캠핑장</a></p>`;
 /* AI가 빠뜨린 바닥과 바람을 넣어 다시 물을 말을 만들어 준다 */
 const mx=S.wind.length?Math.max(...S.wind):0,ask=`${CAMP.n} ${KN[S.site]} 자리에 텐트를 치려고 해. ${NIGHT==='storm'?`최고 ${mx}m/s 돌풍이 부는 밤이라면`:`${+nightDate().slice(5,7)}월 ${+nightDate().slice(8)}일 밤 돌풍 예보가 최고 ${mx}m/s인데${S.w&&S.w.rain>=1?', 비나 눈 예보도 있어.':''}`} 어떤 팩을 몇 개 챙겨야 하는지, 바람이 더 세지면 어떻게 해야 하는지 알려 줘.`;
 if(mx)h+=`<h3>AI에게 이렇게 다시 물어보세요</h3><p>캠핑장만 물으면 빠지는 바닥과 바람을 넣었어요.</p><blockquote id="re">${esc(ask)}</blockquote><div class="acts"><button type="button" id="recopy">질문 복사</button></div>`;
 $('#ai').innerHTML=h;const b=$('#recopy');if(b)b.onclick=()=>copy(b,ask)}

/* 캠핑장 찾기 */
async function full(id){const y=DATA&&DATA.find(x=>x.id===id);if(y&&!y.c)return y;try{const r=await fetch(BASE+'camp/'+id+'/camp.json');if(r.ok)return await r.json()}catch{}return(await load()).find(x=>x.id===id)}
async function openCamp(id,k){view('play');kind='';reset();$('#camp').textContent='캠핑장';$('#ground').innerHTML='';say('캠핑장을 불러오는 중');try{const x=await full(id);x?setCamp(x,k):say('그 캠핑장을 못 찾았어요. 위에서 다시 골라 주세요')}catch{say('캠핑장을 못 불러왔어요. 위에서 다시 골라 주세요')}}
async function load(){if(DATA)return DATA;const r=await fetch(BASE+'camps.json');if(!r.ok)throw 0;return DATA=await r.json()}
const gtext=g=>g?KINDS.map((k,i)=>[KN[k],g[i]]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).join(', '):'바닥 모름';
async function search(){const ul=$('#found'),q=$('#q').value.trim().replace(/\s/g,'').toLowerCase();
 try{await load()}catch{ul.innerHTML='<li class="none">캠핑장 목록을 못 불러왔어요. 인터넷 연결을 확인하고 다시 열어 주세요.</li>';return}
 const L=(q?DATA.filter(x=>(x.n+x.r).replace(/\s/g,'').toLowerCase().includes(q)):DATA.filter(x=>x.c)).sort((a,b)=>(b.c||0)-(a.c||0)).slice(0,40);
 ul.innerHTML=L.length?L.map(x=>`<li><button data-id="${x.id}"><span><b>${esc(x.n)}</b><small>${esc(x.r)}${x.c?' · AI가 추천한 곳':''}</small></span><small>${gtext(x.g)}</small></button></li>`).join(''):'<li class="none">찾는 캠핑장이 없어요. 이름을 짧게 넣거나 시·군 이름으로 찾아보세요.</li>'}
const find=()=>{$('#dlg').showModal();$('#q').value='';search();$('#q').focus()};
$('#camp').onclick=find;$('#find').onclick=e=>{e.preventDefault();find()};
$('#q').oninput=search;$('#close').onclick=()=>$('#dlg').close();
$('#found').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('#dlg').close();openCamp(b.dataset.id)};

$('.scene').onclick=()=>hit();
$('#go').onclick=()=>{const w=windOf();if(!w){forecast();return}if(S.phase!=='hammer')return;S.w=w;S.wind=w.g;S.wet=w.wet;S.hold=holds(S.peg,S.site,S.depth,S.wet);S.phase='night';app.dataset.phase='night';$('#go').disabled=true;audio()};
$('#night').onchange=e=>{NIGHT=e.target.value;reset();url()};
document.querySelectorAll('[name=peg]').forEach(r=>r.onchange=reset);
$('#again').onclick=()=>{reset();scrollTo({top:0,behavior:calm?'auto':'smooth'})};
const done=(b,t)=>{b.textContent=t;say(t)};
const keep=()=>{const v={mx:S.wind.length&&NIGHT!=='storm'?Math.max(...S.wind):null,peg:S.w?bestPeg(S.site,Math.max(...S.wind),S.wet):null,camp:CAMP,kind:S.site||kind,date:$('#trip').value||null,rt:$('#rt').textContent,rp:$('#rp').textContent,items:[...document.querySelectorAll('#list label')].map(l=>[l.children[1].textContent,l.children[2].textContent,l.children[0].checked])};
 saved=v;return store('pack-list',v)};
$('#save').onclick=e=>done(e.target,keep()?'이 휴대폰에 저장했어요':'저장하지 못했어요');
$('#list').onchange=()=>{const v=store('pack-list');if(v&&v.camp.id===CAMP.id){v.items=[...document.querySelectorAll('#list label')].map(l=>[l.children[1].textContent,l.children[2].textContent,l.children[0].checked]);store('pack-list',v)}};
async function copy(b,t){try{await navigator.clipboard.writeText(t);done(b,'복사했어요')}catch{prompt('아래 글을 길게 눌러 복사하세요',t)}}
/* 결과 한 장: 방금 본 장면 위에 결과를 크게 적어 그림으로 만든다 */
async function card(){const k=document.createElement('canvas'),q=k.getContext('2d'),F='"Black Han Sans","Malgun Gothic",sans-serif',B='"IBM Plex Sans KR","Malgun Gothic",sans-serif';k.width=1080;k.height=1350;
 const sw=cv.width,sh=Math.min(cv.height,sw*1.02),sy=Math.max(0,Math.min(cv.height-sh,cv.height*.64-sh*.62));q.fillStyle='#0e191d';q.fillRect(0,0,1080,1350);q.drawImage(cv,0,sy,sw,sh,0,250,1080,1080*sh/sw);
 const g=q.createLinearGradient(0,250,0,430);g.addColorStop(0,'#0e191d');g.addColorStop(1,'rgba(14,25,29,0)');q.fillStyle=g;q.fillRect(0,248,1080,184);q.fillStyle='#0e191d';q.fillRect(0,1228,1080,122);
 const line=(t,size,y,col,f)=>{q.fillStyle=col;do q.font=`${size}px ${f}`;while(q.measureText(t).width>970&&size--);q.fillText(t,55,y)};
 line(CAMP.n,58,105,'#efe6d2',F);line($('#rt').textContent,84,205,S.out&&S.out.ok?'#b6d98f':'#ff8a5c',F);line(`${nightName()} 최고 돌풍 ${Math.max(...S.wind)}m/s, ${KN[S.site]} 바닥에 ${PEG[S.peg].n}`,34,268,'#ffd27a',B);line('팩 박기 · 출처: GenRank.com, 고캠핑, Open-Meteo · 버티는 바람은 추정값',26,1316,'#cdd6c8',B);
 return new File([await new Promise(r=>k.toBlob(r,'image/png'))],'pack-result.png',{type:'image/png'})}
$('#share').onclick=async e=>{const u=location.origin+location.pathname+'?'+new URLSearchParams({camp:CAMP.id,ground:S.site||kind}),t=`${CAMP.n}, ${$('#rt').textContent}`;if(S.phase==='done'&&S.wind.length){const f=await card();if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'팩 박기',text:t+' '+u})}catch{}return}
 if(!navigator.share){const a=document.createElement('a'),o=URL.createObjectURL(f);a.href=o;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(o),4e3);done(e.target,'그림을 저장했어요');return}}
 if(navigator.share){try{await navigator.share({title:'팩 박기',text:t,url:u})}catch{}}else copy(e.target,t+' '+u)};
$('#ask').onclick=e=>copy(e.target,`안녕하세요, 예약 전에 여쭤볼게요. 제가 쓸 자리 바닥이 ${KN[S.site||kind]}인가요? ${PEG[(S.site||kind)==='deck'?'d':'f'].n}을 써도 되는지, 바람을 막아 주는 자리가 있는지 궁금합니다.`);
/* 떠나기 전날 저녁 7시, 바람을 다시 보는 일정 */
const day=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
function trip(d){const el=$('#trip'),now=new Date(Date.now()+9*36e5),min=kst(now.getUTCHours()>=19?2:1);el.min=min;el.value=[d,NIGHT==='storm'?'':kst(+NIGHT),min].find(v=>v&&v>=min);plan()}
function plan(){const d=$('#trip').value,ok=d&&d>=$('#trip').min;$('#ics').disabled=!ok;$('#gcal').hidden=!ok;$('#when').textContent=ok?`${+day(d,-1).slice(5,7)}월 ${+day(d,-1).slice(8)}일 저녁 7시에 알려 드려요.`:'내일보다 뒤의 날짜를 고르세요.';if(!ok)return null;
 const u=location.origin+location.pathname+'?'+new URLSearchParams({camp:CAMP.id,ground:S.site||kind,date:d}),t=day(d,-1).replace(/-/g,''),v={title:`${CAMP.n} 밤바람 다시 보기`,text:`떠나기 전날이에요. 바뀐 예보로 팩을 다시 확인하세요.`,u,from:t+'T100000Z',to:t+'T101500Z'};
 $('#gcal').href='https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:v.title,details:v.text+'\n'+u,dates:v.from+'/'+v.to});return v}
$('#trip').onchange=plan;
/* 달력 파일은 한 줄이 75바이트를 넘으면 접어야 한다 */
const fold=l=>{let o='',n=0;for(const ch of l){const b=new TextEncoder().encode(ch).length;if(n+b>73){o+='\r\n ';n=1}o+=ch;n+=b}return o};
const ics=v=>{const x=t=>t.replace(/[\\;,]/g,m=>'\\'+m);return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//pack//ko','BEGIN:VEVENT',`UID:${CAMP.id}-${v.from}@pack`,'DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART:'+v.from,'DTEND:'+v.to,'SUMMARY:'+x(v.title),'DESCRIPTION:'+x(v.text)+'\\n'+x(v.u),'URL:'+v.u,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+x(v.title),'TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n'};
$('#ics').onclick=e=>{const v=plan();if(!v)return;const a=document.createElement('a'),u=URL.createObjectURL(new Blob([ics(v)],{type:'text/calendar;charset=utf-8'}));a.href=u;a.download='pack-reminder.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4e3);keep();done(e.target,'달력 파일을 받았어요. 열어서 추가하세요')};
$('#gcal').onclick=()=>keep();
$('#mute').onclick=e=>{muted=!muted;e.target.textContent=muted?'소리 켜기':'소리 끄기'};
/* 저장한 준비물: 다시 오면 첫 화면 맨 위에 */
saved=store('pack-list');if(saved&&saved.camp&&saved.items&&(!saved.date||saved.date>=kst(-1))){const b=$('#mine'),d=saved.date;b.hidden=false;
 b.textContent=(d?`${+d.slice(5,7)}월 ${+d.slice(8)}일 `:'')+`${saved.camp.n} 준비물 보기`;
 if(d)(async()=>{const x=saved.camp,n=[0,1,2,3,4,5].find(n=>kst(n)===d);if(n===undefined)return;try{await getWinds([x])}catch{return}const w=windOn(FCS[x.id],n);if(!w)return;const now=Math.max(...w.g),was=saved.mx,pg=saved.peg,hold=pg&&saved.kind?holds(pg,saved.kind,1,w.wet):0;
  b.innerHTML=`${esc(b.textContent)}<small>그날 밤 돌풍 ${was!=null&&was!==now?`${was}m/s에서 ${now}m/s로 ${now>was?'세졌어요':'약해졌어요'}`:`${now}m/s`}${hold?`. 챙긴 ${PEG[pg].n}이면 ${now>hold?'버티기 어려워요':'버텨요'}`:''}</small>`})();
 b.onclick=()=>{const v=store('pack-list'),n=[0,1,2,3,4,5].find(n=>kst(n)===v.date);if(n!==undefined){NIGHT=String(n);$('#night').value=NIGHT;named($('#night'))}view('play');setCamp(v.camp,v.kind);$('#rt').textContent='저장한 준비물';$('#rp').textContent=`${v.date?v.date+' 출발, ':''}${v.rp} 예보는 바뀌니 떠나기 전에 다시 밤을 보내 보세요.`;$('#warn').hidden=true;list(v.items);$('#cmpbox').hidden=true;aiBox();trip(v.date);const tel=(v.camp.tel||'').replace(/[^0-9-]/g,'');$('#call').hidden=!tel;$('#call').href='tel:'+tel;sheet()}}
/* 휘두르기: https 휴대폰에서만 */
if(isSecureContext&&'DeviceMotionEvent'in window&&matchMedia('(pointer:coarse)').matches){const b=$('#swing');b.hidden=false;let t0=0,on=false;
 b.onclick=async()=>{if(on)return;try{if(DeviceMotionEvent.requestPermission&&await DeviceMotionEvent.requestPermission()!=='granted')throw 0;on=true;audio();b.textContent='이제 휘두르세요. 화면을 두드려도 돼요';addEventListener('devicemotion',e=>{const a=e.acceleration;if(!a||a.x==null)return;const m=Math.hypot(a.x,a.y,a.z);if(m>14&&performance.now()-t0>380){t0=performance.now();hit(Math.min(1.5,m/20))}})}catch{b.textContent='센서를 못 써요. 화면을 두드리세요'}}}
function size(){const r=cv.parentElement.getBoundingClientRect(),d=Math.min(2.5,devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0)}
addEventListener('resize',()=>{if(document.body.dataset.view==='play')size()});
let run=false;
function view(v){document.body.dataset.view=v;if(v!=='play')return;if(!S.phase)reset();size();scrollTo(0,0);if(!run){run=true;requestAnimationFrame(tick)}}
nights($('#night'));if(FROM)$('#back').href=BASE+'q/'+FROM+'/?date='+nightDate();
{const q=new URLSearchParams(location.search),id=q.get('camp'),g=KINDS.includes(q.get('ground'))?q.get('ground'):'';
 if(id||g){view('play');id&&id!==CAMP.id?openCamp(id,g):setCamp(CAMP,g)}
 else if(q.has('find'))find()}
