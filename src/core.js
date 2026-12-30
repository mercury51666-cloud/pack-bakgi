/* 여러 화면이 함께 쓰는 것: 바닥과 팩의 계산, 밤바람 예보 */
const $=s=>document.querySelector(s);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,BASE=document.body.dataset.base;
const KINDS=['turf','gravel','deck','pebble','soil'];
const KN={turf:'잔디',gravel:'파쇄석',deck:'데크',pebble:'자갈',soil:'맨흙'};
/* step: 한 번 칠 때 깊이, max: 들어가는 한계. 버티는 힘의 근거는 basis/ 페이지에 공개한다 */
const FIT={turf:{v:[.26,1],f:[.2,1]},soil:{v:[.2,1],f:[.18,1]},gravel:{v:[.15,.5],f:[.17,1]},pebble:{v:[.18,.6],f:[.2,1]},deck:{d:[.5,1]}};
const RULE=JSON.parse($('#rule').textContent);
const PEG={v:{n:'기본 V팩',len:.66},f:{n:'단조팩 30cm',len:1},d:{n:'데크팩',len:.46}};
const HOURS=[21,22,23,0,1,2,3,4,5,6];
const esc=t=>String(t).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const clock=h=>h>=21?`밤 ${h-12}시`:h===0?'밤 12시':`새벽 ${h}시`;
/* 버티는 돌풍(m/s): 팩의 힘 × 바닥 × 깊이² ÷ 팩 하나가 받는 바람 */
function holds(peg,site,depth,wet){const f=(FIT[site]||{})[peg];if(!f)return 0;const d=Math.min(depth,f[1]),w=wet&&(site==='turf'||site==='soil')?RULE.wet:1;return Math.sqrt(RULE.peg[peg]*RULE.ground[site]*w*d*d/RULE.load)}

/* 밤 고르기. NIGHT는 오늘부터 며칠 뒤인지, 또는 storm */
let NIGHT='0';
const kst=n=>new Date(Date.now()+9*36e5+n*864e5).toISOString().slice(0,10);
const nightDate=()=>NIGHT==='storm'?'storm':kst(+NIGHT);
function nights(el){const w='일월화수목금토';el.innerHTML=[0,1,2,3,4,5].map(n=>{const d=new Date(kst(n)+'T00:00:00Z');return`<option value="${n}">${n===0?'오늘 밤':n===1?'내일 밤':`${d.getUTCMonth()+1}월 ${d.getUTCDate()}일(${w[d.getUTCDay()]}) 밤`}</option>`}).join('')+'<option value="storm">강풍주의보 밤</option>';el.value=NIGHT;el.addEventListener('change',()=>named(el));named(el)}
/* 고른 밤은 직접 글자로 쓴다. 고르는 칸은 휴대폰마다 모양이 달라 그 위에 투명하게 덮는다. 요일은 목록에서만 보인다 */
function named(el){el.nextElementSibling.textContent=el.selectedOptions[0].textContent.replace(/\(.\)/,'')}
{const v=new URLSearchParams(location.search).get('date');if(v==='storm')NIGHT=v;else if(v){const n=[0,1,2,3,4,5].find(n=>kst(n)===v);if(n!==undefined)NIGHT=String(n)}}

/* 예보: 미리 받아 둔 winds.json(scripts/forecast.py가 6시간마다)을 먼저 쓴다.
   파일이 12시간보다 오래됐거나 없는 곳은 Open-Meteo에서 직접 받고, 그것도 안 되면 지난 파일을 쓴다. */
const FCS={};let FCAT=0,filed=null;
const unpack=a=>({g:a.slice(0,10),d:a.slice(10,20),temps:a.slice(20,30),rains:a.slice(30,40),mean:a[40],rain:a[41],low:Math.min(...a.slice(20,30)),wet:a[41]>=5&&Math.max(...a.slice(20,30))>0});
/* 답이 안 오면 6초 뒤 끊고 한 번 더 받는다 */
async function grab(name){for(let i=0;;i++){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),6000);try{const r=await fetch(BASE+name,{signal:ac.signal});if(!r.ok)throw Error(r.status);return await r.json()}catch(e){if(i||/^\d/.test(e.message))throw e}finally{clearTimeout(t)}}}
const winds=()=>filed=filed||grab('winds.json').catch(()=>null);
function fromFile(f,list){for(const x of list){const nights={};for(const d in f.nights)if(f.nights[d][x.id])nights[d]=f.nights[d][x.id];if(nights[kst(0)])FCS[x.id]={nights,at:f.at}}FCAT=f.at}
try{for(const [id,v] of Object.entries(JSON.parse(sessionStorage.getItem('fc'))||{}))if(Date.now()-v.at<36e5)FCS[id]=v}catch{}
async function getWinds(list){let need=list.filter(x=>!FCS[x.id]);if(!need.length)return;
 const f=await winds();if(f&&Date.now()-f.at<12*36e5){fromFile(f,need);need=need.filter(x=>!FCS[x.id]);if(!need.length)return}
 try{await live(need)}catch(e){if(!f)throw e;fromFile(f,need);if(need.some(x=>!FCS[x.id]))throw e}}
async function live(need){let err;
 for(let i=0;i<3;i++){if(i)await new Promise(r=>setTimeout(r,i*1200));const ac=new AbortController(),t=setTimeout(()=>ac.abort(),8000);
  try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${need.map(x=>x.y)}&longitude=${need.map(x=>x.x)}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation,temperature_2m&wind_speed_unit=ms&timezone=Asia%2FSeoul&past_days=1&forecast_days=7`,{signal:ac.signal});
   if(!r.ok)throw Error(r.status);let j=await r.json();j=Array.isArray(j)?j:[j];
   if(j.length!==need.length||j.some(x=>!x.hourly||!x.hourly.wind_gusts_10m))throw Error('빈 예보');
   need.forEach((x,n)=>FCS[x.id]={...j[n].hourly,at:Date.now()});FCAT=Date.now();try{sessionStorage.setItem('fc',JSON.stringify(FCS))}catch{}return}
  catch(e){err=e}finally{clearTimeout(t)}}
 throw err}
function nightWind(fc){
 if(NIGHT==='storm')return{g:[8,11,14,16,18,20,20,17,13,10],d:Array(10).fill(290),mean:14,rain:0,low:5,rains:Array(10).fill(0),temps:Array(10).fill(5),wet:false,storm:true};
 return windOn(fc,+NIGHT)}
/* n일 뒤 밤 9시부터 아침 6시까지. -1은 어젯밤 */
function windOn(fc,n){
 if(!fc)return null;if(fc.nights){const a=fc.nights[kst(n)];return a?unpack(a):null}
 const i=fc.time.indexOf(kst(n)+'T21:00'),g=i<0?[]:fc.wind_gusts_10m.slice(i,i+10);
 if(g.length<10||g.some(v=>v==null))return null;
 const temps=fc.temperature_2m.slice(i,i+10),rain=fc.precipitation.slice(Math.max(0,i-12),i+10).reduce((a,b)=>a+(b||0),0);
 return{g:g.map(v=>Math.round(v)),d:(fc.wind_direction_10m||[]).slice(i,i+10),mean:Math.max(...fc.wind_speed_10m.slice(i,i+10)),rain,low:Math.min(...temps),rains:fc.precipitation.slice(i,i+10).map(v=>v||0),temps,wet:rain>=5&&Math.max(...temps)>0}}
/* 이 바닥에 끝까지 박은 팩이 그 밤을 버티나. own은 바닥에 맞는 팩 */
const own=k=>k==='deck'?'d':'f';
function verdict(x,p,w){if(!x.k)return{s:'un'};const q=p==='v'?'v':own(x.k);if(!FIT[x.k][q])return{s:'no'};
 const i=w.g.findIndex(v=>v>holds(q,x.k,1,w.wet));return i<0?{s:'ok'}:{s:'out',i}}
/* GenRank.com 새 주 측정이 2주 넘게 안 들어왔으면 지난 자료라고 알린다 */
{const o=$('#old'),wk=RULE.meta.weeks[1];if(o&&Date.now()-Date.parse(wk)>14*864e5){o.hidden=false;o.textContent=`GenRank.com의 새 주 측정을 아직 못 받아서 ${wk} 주 자료를 보여 드려요. 바람 예보는 지금 것이에요.`}}
addEventListener('load',()=>setTimeout(()=>{try{sessionStorage.removeItem('miss')}catch{}},5e3));
