/* AI가 추천한 캠핑장 마당: 오늘 밤 예보로 텐트마다 팩이 버티는지 보여 준다 */
{const box=$('#field'),L=JSON.parse($('#camps').textContent),li=id=>box.querySelector(`[data-id="${id}"]`);
let peg='v',down=false;
const own=k=>k==='deck'?'d':'f';
function verdict(x,p,w){if(!x.k)return{s:'un'};const q=p==='v'?'v':own(x.k);if(!FIT[x.k][q])return{s:'no'};
 const i=w.g.findIndex(v=>v>holds(q,x.k,1,w.wet));return i<0?{s:'ok'}:{s:'out',i}}
const nightWord=()=>NIGHT==='storm'?'강풍주의보 밤에는':$('#fnight').selectedOptions[0].textContent.replace(/ 밤$/,' 밤')+'에는';
function paint(){let known=0,bad=0;const say=$('#tally');
 for(const x of L){const el=li(x.id),w=nightWind(FCS[x.id]),st=el.querySelector('.st');
  el.querySelector('a').href=BASE+'?'+new URLSearchParams({camp:x.id,...(x.k&&{ground:x.k}),date:nightDate(),q:box.dataset.q});
  if(!w){el.dataset.s=x.k?'wait':'un';st.textContent=down?'예보 없음':x.k?'예보 받는 중':'바닥 모름';continue}
  const v=verdict(x,peg,w),mx=Math.max(...w.g);el.dataset.s=v.s;el.style.setProperty('--d',(v.i||0)*140+'ms');
  if(x.k)known++;if(v.s==='out'||v.s==='no')bad++;
  st.textContent={ok:`버텨요, 최고 ${mx}m/s`,out:`${clock(HOURS[v.i])}에 뽑혀요`,no:'판자에 안 박혀요',un:`바닥 모름, 최고 ${mx}m/s`}[v.s]}
 if(down)say.innerHTML='바람 예보를 못 불러왔어요. <button type="button" id="retry">다시 받기</button>';
 else if(!known)say.textContent=L.some(x=>x.k)?'캠핑장마다 바람 예보를 받는 중이에요':'이 답변에 나온 곳은 바닥 정보가 없어요. 텐트를 눌러 바닥을 직접 골라 보세요';
 else if(peg==='v')say.innerHTML=bad?bad===known?`바닥을 아는 ${known}곳 <b>모두</b> 기본 팩으로 안 돼요`:`바닥을 아는 ${known}곳 중 <b>${bad}곳</b>은 기본 팩으로 안 돼요`:`바닥을 아는 ${known}곳 모두 기본 팩으로 <b class="good">버텨요</b>`;
 else say.innerHTML=bad?`팩을 바꿔도 <b>${bad}곳</b>은 뽑혀요. 날짜를 옮기세요`:`바닥에 맞는 팩이면 ${known}곳 모두 <b class="good">버텨요</b>`;
 const r=$('#retry');if(r)r.onclick=get}
async function get(){down=false;paint();try{await getWinds(L)}catch{down=true}paint()}
nights($('#fnight'));
$('#fnight').onchange=e=>{NIGHT=e.target.value;if(NIGHT==='storm')down=false;paint()};
box.querySelectorAll('[name=fpeg]').forEach(r=>r.onchange=()=>{peg=r.value;paint()});
$('#fq').onchange=e=>location.href=BASE+'q/'+e.target.value+'/?date='+nightDate();
if(document.body.dataset.view!=='play')get()}
