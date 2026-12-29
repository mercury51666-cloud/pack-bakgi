/* 풍경 그리기. 상태 S와 캔버스 c, 크기 W·H는 app.js에 있다.
   풍경은 고캠핑의 입지(CAMP.l), 비와 눈은 그날 밤 예보(S.sky)를 따른다. */
let perf=0,GC=null,GK='';
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')};
/* 시간의 흐름: 0 해 질 녘, 가운데 한밤, 1 아침 */
const SKY=[[0,'#17242b','#35464a','#d07a45','#23332f'],[.16,'#0b1318','#14232a','#27404a','#15241f'],[.76,'#0b1318','#15252d','#2b4550','#15241f'],[.9,'#1d3040','#5c6470','#d18a68','#223530'],[1,'#33566b','#c08f78','#f6c883','#3a5145']];
function pal(){const t=S.tod||0;let i=0;while(i<SKY.length-2&&t>SKY[i+1][0])i++;const a=SKY[i],b=SKY[i+1],k=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));return[1,2,3,4].map(j=>mix(a[j],b[j],k))}
const darkness=()=>{const t=S.tod||0;return t<.16?.12+t/.16*.3:t<.76?.42:.42*(1-(t-.76)/.24)};
function rock(x,y,r,q,g=c){g.beginPath();for(let i=0;i<7;i++){const a=i/7*6.28+q,k=r*(.78+.3*Math.abs(Math.sin(q*9+i*2.3)));g.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k*.8)}g.closePath();g.fill()}
function stone(g,x,y,r,q,col){g.fillStyle='rgba(20,14,10,.55)';rock(x+.8,y+2.2,r*1.04,q,g);g.fillStyle=col;rock(x,y,r,q,g);g.save();g.clip();g.fillStyle='rgba(255,255,245,.2)';rock(x-r*.25,y-r*.45,r*.75,q+1,g);g.restore()}

/* 땅은 한 번만 그려 두고 다시 쓴다 */
function ground(gy){
 const key=[S.site,W,H].join(),d=cv.width/W;if(GK===key)return GC;GK=key;GC=document.createElement('canvas');GC.width=cv.width;GC.height=cv.height;
 const g=GC.getContext('2d'),site=S.site||'soil',r=rnd({gravel:71,turf:37,deck:53,pebble:29,soil:43}[site]);g.scale(d,d);
 const dirt=g.createLinearGradient(0,gy,0,H);if(site==='deck'){dirt.addColorStop(0,'#1b130d');dirt.addColorStop(1,'#2c2016')}else{dirt.addColorStop(0,'#7a5a3d');dirt.addColorStop(.22,'#644830');dirt.addColorStop(.6,'#4a3425');dirt.addColorStop(1,'#33241b')}
 g.fillStyle=dirt;g.fillRect(0,gy,W,H-gy);
 if(site!=='deck'){
  for(const [o,col] of [[.3,'rgba(48,31,21,.4)'],[.62,'rgba(30,20,15,.45)']]){g.fillStyle=col;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W+12;x+=12)g.lineTo(x,gy+(H-gy)*o+Math.sin(x*.026+o*9)*9+Math.sin(x*.07)*3);g.lineTo(W,H);g.fill()}
  for(let i=0;i<900;i++){g.fillStyle=r()>.5?'rgba(255,225,180,.09)':'rgba(0,0,0,.14)';g.fillRect(r()*W,gy+r()*(H-gy),1+r()*2.4,1+r()*1.6)}
  for(let i=0;i<34;i++)stone(g,r()*W,gy+34+r()*(H-gy),2+r()*(site==='turf'?4:7),r()*6,['#8a7057','#6c5645','#97816a','#5d4b3d'][i%4]);
 }
 if(site==='gravel')for(let k=4;k>=0;k--)for(let x=-8;x<W+10;x+=10.5)stone(g,x+r()*8,gy+3+k*9.5+r()*4,5.5+r()*4.5,r()*6,['#a9aaa1','#878b85','#c3c2b7','#72777a','#98948a'][Math.floor(r()*5)]);
 if(site==='pebble')for(let k=3;k>=0;k--)for(let x=-10;x<W+16;x+=19){const X=x+r()*11,Y=gy+5+k*13+r()*5,a=9+r()*7,b=6.5+r()*3.5,q=r()*.8-.4,col=['#8b9190','#a69f91','#6f7779','#b9ae9b','#7f7469'][Math.floor(r()*5)];
  g.fillStyle='rgba(20,14,10,.5)';g.beginPath();g.ellipse(X+1,Y+2.5,a,b,q,0,7);g.fill();g.fillStyle=col;g.beginPath();g.ellipse(X,Y,a,b,q,0,7);g.fill();g.fillStyle='rgba(255,255,245,.24)';g.beginPath();g.ellipse(X-a*.2,Y-b*.35,a*.55,b*.3,q,0,7);g.fill()}
 if(site==='soil'){g.fillStyle='#8b694a';g.beginPath();g.moveTo(0,gy+9);for(let x=0;x<=W+8;x+=8)g.lineTo(x,gy-1+Math.sin(x*.09)*1.4);g.lineTo(W,gy+9);g.fill();for(let i=0;i<26;i++)stone(g,r()*W,gy+1+r()*5,1.4+r()*2.6,r()*6,'#a58a6b')}
 if(site==='turf'){g.fillStyle='#3d5a2b';g.fillRect(0,gy-3,W,12);g.fillStyle='rgba(36,52,24,.7)';for(let x=0;x<W;x+=7){g.beginPath();g.moveTo(x,gy+6);g.lineTo(x+3,gy+12+r()*8);g.lineTo(x+7,gy+6);g.fill()}
  g.strokeStyle='rgba(196,158,112,.5)';for(let i=0;i<70;i++){const x=r()*W,l=14+r()*30;g.lineWidth=.6+r()*.7;g.beginPath();g.moveTo(x,gy+8);g.bezierCurveTo(x+r()*10-5,gy+8+l*.4,x+r()*14-7,gy+8+l*.7,x+r()*20-10,gy+8+l);g.stroke()}}
 if(site==='deck'){
  for(let i=0;i<60;i++)stone(g,r()*W,H-20+r()*30,4+r()*8,r()*6,'#4b3a2c');
  g.fillStyle='#4a3120';for(const x of[.12,.55,.95]){g.fillRect(W*x-13,gy+46,26,H);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(W*x+5,gy+46,8,H);g.fillStyle='#4a3120'}
  g.fillStyle='#6b482b';g.fillRect(0,gy+24,W,26);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(0,gy+24,W,7);g.fillStyle='#3e2918';g.fillRect(0,gy+47,W,3);
  const bw=W*.16;for(let i=-1;i<9;i++){const x=W*.8+4+(i-5)*bw,w=bw-8;const wood=g.createLinearGradient(0,gy,0,gy+24);wood.addColorStop(0,i%2?'#c48a52':'#b97f49');wood.addColorStop(1,i%2?'#8d5d33':'#84562e');g.fillStyle=wood;g.fillRect(x,gy,w,24);g.fillStyle='rgba(255,226,178,.45)';g.fillRect(x,gy,w,2);
   g.strokeStyle='rgba(74,44,20,.55)';g.lineWidth=1;for(let k=0;k<3;k++){const y=gy+7+k*6;g.beginPath();g.moveTo(x+3,y);g.bezierCurveTo(x+w*.3,y-2+r()*4,x+w*.6,y-2+r()*4,x+w-3,y);g.stroke()}g.fillStyle='#3a2716';for(const q of[6,w-6]){g.beginPath();g.arc(x+q,gy+5,1.5,0,7);g.fill()}}}
 const v=g.createLinearGradient(0,gy,0,H);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(8,8,10,.5)');g.fillStyle=v;g.fillRect(0,gy,W,H-gy);
 return GC}

function ridge(gy,base,amp,f,o,col){c.fillStyle=col;c.beginPath();c.moveTo(0,gy);for(let x=0;x<=W+6;x+=6)c.lineTo(x,gy-H*(base+amp*(Math.sin(x*f+o)*.6+Math.sin(x*f*2.3+o*2)*.28+Math.sin(x*f*5.1+o)*.1)));c.lineTo(W+6,gy);c.fill()}
function pine(x,y,h,col,lean){c.fillStyle=col;c.fillRect(x-h*.025,y-h*.16,h*.05,h*.16);c.beginPath();for(let k=0;k<4;k++){const b=y-h*(.12+k*.2),w=h*(.23-k*.045),t=b-h*.32,s=lean*(k+1)*.35;c.moveTo(x-w+s*.6,b);c.lineTo(x+s,t);c.lineTo(x+w+s*.6,b);c.quadraticCurveTo(x+s*.6,b+h*.03,x-w+s*.6,b)}c.fill()}
/* 해송: 휜 줄기에 뭉친 잎 */
function seapine(x,y,h,col,lean){c.strokeStyle=col;c.lineWidth=h*.05;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+h*.07,y-h*.5,x+lean,y-h*.8);c.stroke();c.fillStyle=col;for(const [a,b,r] of[[0,.86,.22],[-.17,.74,.16],[.19,.72,.17]]){c.beginPath();c.ellipse(x+a*h+lean,y-b*h,r*h,r*h*.5,0,0,7);c.fill()}}
function backdrop(gy){
 const P=pal(),t=S.tod||0,w=S.gust,g=c.createLinearGradient(0,0,0,gy);g.addColorStop(0,P[0]);g.addColorStop(.52,P[1]);g.addColorStop(.93,P[2]);c.fillStyle=g;c.fillRect(0,0,W,gy+6);
 const wet=S.sky&&S.sky.rain>.3,nightly=t<.16?t/.16:t>.76?Math.max(0,1-(t-.76)/.14):1,r=rnd(19);
 c.fillStyle='#f2f0dc';for(let i=0;i<90;i++){const x=r()*W,y=r()*gy*.82,s=.4+r()*r()*1.5,b=.35+r()*.6;c.globalAlpha=(.25+nightly*.75)*b*(wet?.12:1)*(1-y/gy*.6)*(calm?1:.8+.2*Math.sin(perf*.002+i));c.beginPath();c.arc(x,y,s,0,7);c.fill()}c.globalAlpha=1;
 if(t>.8){const k=(t-.8)/.2,y=gy-H*.05-k*H*.13,s=c.createRadialGradient(W*.72,y,4,W*.72,y,W*.5);s.addColorStop(0,'rgba(255,238,190,.95)');s.addColorStop(.09,'rgba(255,214,140,.7)');s.addColorStop(1,'rgba(255,190,110,0)');c.globalAlpha=k*(wet?.35:1);c.fillStyle=s;c.fillRect(0,0,W,gy);c.globalAlpha=1}
 /* 구름: 비 예보면 많고 돌풍만큼 빨리 흐른다 */
 const q=rnd(7),n=wet?9:4;for(let i=0;i<n;i++){const y=gy*(.3+q()*.42),l=W*(.22+q()*.3),x=W*1.4-((q()*W*2+S.drift*(.5+q()*.6))%(W*2.1)),cl=mix(P[1],P[2],.35);c.globalAlpha=wet?.5:.3;c.fillStyle=cl;c.beginPath();c.ellipse(x,y,l,8+q()*9,0,0,7);c.ellipse(x+l*.3,y-7,l*.5,9,0,0,7);c.fill()}c.globalAlpha=1;
 /* 글자가 놓이는 위쪽은 늘 어둡게 */
 const sc=c.createLinearGradient(0,0,0,Math.max(150,H*.3));sc.addColorStop(0,'rgba(9,18,24,.78)');sc.addColorStop(.6,'rgba(9,18,24,.5)');sc.addColorStop(1,'rgba(9,18,24,0)');c.fillStyle=sc;c.fillRect(0,0,W,Math.max(150,H*.3));
 const L=CAMP.l||'',far=mix(P[2],P[3],.55),mid=mix(P[2],P[3],.8),near=P[3];
 if(L==='s'){
  ridge(gy-H*.09,.012,.018,.02,1,far);const hy=gy-H*.1,sea=c.createLinearGradient(0,hy,0,gy);sea.addColorStop(0,mix(P[2],'#1d4450',.55));sea.addColorStop(1,mix(P[3],'#12323c',.6));c.fillStyle=sea;c.fillRect(0,hy,W,gy-hy);
  const z=rnd(31);for(let i=0;i<46;i++){const y=hy+3+z()*(gy-hy-8),k=(y-hy)/(gy-hy),l=(8+z()*22)*(.4+k),x=(z()*W*1.3+perf*(.004+.003*w)*(.3+k))%(W+40)-20;c.strokeStyle=w>9&&i%3===0?'#eef3ea':mix(P[2],'#f3ead0',.35);c.globalAlpha=.2+.35*k+(w>9?.15:0);c.lineWidth=1+k*(w>9?1.6:.6);c.beginPath();c.moveTo(x-l/2,y);c.quadraticCurveTo(x,y-1-k*Math.min(7,w*.55),x+l/2,y);c.stroke()}c.globalAlpha=1;
  for(const [x,h] of[[.03,.2],[.11,.15],[.62,.13],[.93,.23],[.99,.17]])seapine(W*x,gy+2,H*h,near,-Math.min(14,w)*.9)}
 else if(L==='c'){
  ridge(gy,.075,.02,.011,1,far);const z=rnd(23);for(let k=0;k<2;k++){let x=-10;while(x<W){const bw=16+z()*24,bh=H*(k?.05:.1)+z()*H*(k?.08:.13);c.fillStyle=k?mix(P[3],'#0c1216',.35):mid;c.fillRect(x,gy-bh,bw,bh);for(let a=x+4;a<x+bw-4;a+=6)for(let b=gy-bh+6;b<gy-6;b+=8)if(z()>.62){c.fillStyle='#ffd989';c.globalAlpha=(.2+.6*nightly)*(k?1:.6);c.fillRect(a,b,2.6,3.4);c.globalAlpha=1}x+=bw+1+z()*7}}
  for(const [x,h] of[[.04,.12],[.9,.13],[.98,.1]])pine(W*x,gy+2,H*h,near,-Math.min(14,w)*.8)}
 else{
  const big=L==='m';ridge(gy,big?.2:.12,big?.085:.03,big?.013:.008,2.2,far);ridge(gy,big?.12:.075,.04,.018,.6,mid);
  if(L==='w'){const hy=gy-H*.055;c.fillStyle=mix(P[2],'#2a4d57',.45);c.fillRect(0,hy,W,H*.055);const z=rnd(31);c.strokeStyle=mix(P[2],'#ffffff',.35);for(let i=0;i<24;i++){const y=hy+3+z()*H*.045,l=8+z()*30,x=(z()*W*1.2+perf*(.003+.002*w))%(W+40)-20;c.globalAlpha=.35;c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y);c.stroke()}c.globalAlpha=1}
  const z=rnd(5),lean=-Math.min(14,w)*.9+(calm?0:Math.sin(perf*.004)*w*.12);if(L!=='w')for(let i=0;i<20;i++)pine(z()*W,gy+1,H*(.07+z()*.06),mix(mid,near,.5),lean*.6);
  for(const [x,h] of[[.01,.23],[.09,.15],[.6,.12],[.68,.16],[.9,.2],[.98,.26]])pine(W*x,gy+3,H*h*(L==='w'?.75:1),mix(near,'#0c1613',.35),lean)}
}

function tent(gy){
 const cx=W*.35,b=W*.27,h=W*.41,f=S.fall,sw=-S.sway*(1+f*2),ax=cx+sw*3-f*b*.5,ay=gy-h*(1-f*.72),L=[cx-b,gy],R=[cx+b,gy],A=[ax,ay],flap=Math.sin(perf*.02)*S.gust*.45,g=Math.min(16,S.gust);
 const dark=darkness()/.42,lamp=(.25+.75*dark)*(calm?1:.96+.04*Math.sin(perf*.013));
 const gl=c.createRadialGradient(cx,gy-24,8,cx,gy-24,W*.55);gl.addColorStop(0,`rgba(255,200,105,${.34*lamp})`);gl.addColorStop(1,'rgba(255,200,105,0)');c.fillStyle=gl;c.fillRect(0,gy-W*.6,W,W*.6);
 /* 왼쪽 줄과 팩 */
 c.strokeStyle='#d6502a';c.lineWidth=2;c.beginPath();c.moveTo(...A);c.quadraticCurveTo((A[0]+W*.02)/2,(ay+gy)/2+6+f*24,W*.02,gy);c.stroke();
 const left=()=>c.quadraticCurveTo((L[0]+A[0])/2-g*.6+flap+4,(L[1]+A[1])/2+10,...A),right=()=>c.quadraticCurveTo((R[0]+A[0])/2-g*1.1+flap-4,(R[1]+A[1])/2+10,...R);
 c.beginPath();c.moveTo(...L);left();right();c.closePath();
 const cloth=c.createLinearGradient(L[0],0,R[0],0);cloth.addColorStop(0,'#c98a1c');cloth.addColorStop(.3,'#f0b93c');cloth.addColorStop(.55,'#e2a228');cloth.addColorStop(1,'#a96c12');c.fillStyle=cloth;c.fill();
 c.save();c.clip();
 c.fillStyle='rgba(120,66,6,.34)';c.beginPath();c.moveTo(...A);c.quadraticCurveTo(cx+b*.35-g*.5,gy-h*.42,cx+b*.46,gy);c.lineTo(R[0]+20,gy);c.lineTo(R[0]+20,ay);c.fill();
 const lg=c.createRadialGradient(cx-6,gy-30,4,cx-6,gy-30,b*1.25);lg.addColorStop(0,`rgba(255,244,200,${lamp})`);lg.addColorStop(.4,`rgba(255,212,120,${.55*lamp})`);lg.addColorStop(1,'rgba(255,190,80,0)');c.fillStyle=lg;c.fillRect(cx-b*1.3,ay-10,b*2.6,h+20);
 /* 천의 결과 주름 */
 c.lineWidth=1.3;for(const [k,a] of[[-.62,.3],[-.32,.22],[.3,.25],[.68,.34]]){c.strokeStyle=`rgba(110,62,8,${a})`;c.beginPath();c.moveTo(...A);c.quadraticCurveTo(cx+b*k*.45+flap*.7-g*.4,gy-h*.45,cx+b*k,gy);c.stroke()}
 if(g>6&&!f){c.strokeStyle='rgba(255,236,180,.35)';for(let i=0;i<3;i++){const y=gy-h*(.24+i*.17);c.beginPath();c.moveTo(cx+b*.12,y);c.quadraticCurveTo(cx+b*.4,y-6+Math.sin(perf*.018+i)*4,cx+b*.62,y+8);c.stroke()}}
 c.fillStyle='rgba(120,66,6,.55)';c.fillRect(L[0],gy-5,b*2,5);c.restore();
 if(f<.6){/* 문 안: 등불과 사람 */
  const door=()=>{c.beginPath();c.moveTo(ax,ay+h*.2);c.quadraticCurveTo(cx-b*.3,gy-h*.3,cx-b*.4,gy);c.lineTo(cx+b*.24,gy);c.quadraticCurveTo(cx+b*.13,gy-h*.35,ax,ay+h*.2);c.closePath()};
  door();const inn=c.createRadialGradient(cx-4,gy-h*.34,3,cx-4,gy-h*.3,b*.75);inn.addColorStop(0,'#ffe3a0');inn.addColorStop(.35,'#d98f35');inn.addColorStop(1,'#5b3211');c.fillStyle=inn;c.fill();c.save();c.clip();
  const lx=ax+Math.sin(perf*.004)*(1+g*.35)-g*.25,ly=ay+h*.47;c.strokeStyle='#3a200b';c.lineWidth=1;c.beginPath();c.moveTo(ax,ay+h*.2);c.lineTo(lx,ly-6);c.stroke();c.fillStyle='#3a200b';c.fillRect(lx-4,ly-7,8,3);c.fillStyle='#fff6d2';c.beginPath();c.ellipse(lx,ly,4.5,5.5,0,0,7);c.fill();
  c.fillStyle='#3b210e';const awake=S.phase!=='night'||S.gust>S.hold*.75||S.tod>.93;
  if(awake){c.beginPath();c.arc(cx-6,gy-34,8,0,7);c.fill();c.beginPath();c.moveTo(cx-23,gy);c.quadraticCurveTo(cx-20,gy-26,cx-6,gy-26);c.quadraticCurveTo(cx+9,gy-26,cx+12,gy);c.fill()}
  else{const br=calm?0:Math.sin(perf*.0016)*1.2;c.beginPath();c.arc(cx-23,gy-9,7,0,7);c.fill();c.beginPath();c.moveTo(cx-20,gy);c.quadraticCurveTo(cx-6,gy-20-br,cx+24,gy-7);c.lineTo(cx+26,gy);c.fill()}
  c.restore();
  c.fillStyle='#f3c559';c.beginPath();c.moveTo(ax,ay+h*.2);c.quadraticCurveTo(cx-b*.3,gy-h*.3,cx-b*.4,gy);c.lineTo(cx-b*.52,gy);c.quadraticCurveTo(cx-b*.44+flap*.4,gy-h*.28,ax,ay+h*.2);c.fill()}
 c.strokeStyle='#7e4f0d';c.lineWidth=2.5;c.beginPath();c.moveTo(...L);left();c.stroke();c.lineWidth=2;c.beginPath();c.moveTo(...A);right();c.stroke();
 return A}

function weather(gy){
 const s=S.sky,w=S.gust;if(!s||calm)return;const r=rnd(61);
 if(s.rain>.1){const snow=s.temp<=0,n=Math.min(110,30+s.rain*40);c.strokeStyle='#cfe0e4';c.fillStyle='#f5f7f2';c.lineWidth=1.1;for(let i=0;i<n;i++){const sp=(snow?.05:.55)*(.7+r()*.6),y=(r()*gy+perf*sp)%gy,x=(((r()*W*1.6-perf*w*(snow?.009:.02)-(snow?Math.sin(perf*.001+i)*9:0))%(W*1.2))+W*1.2)%(W*1.2);
   if(snow){c.globalAlpha=.75;c.beginPath();c.arc(x,y,1+r()*1.5,0,7);c.fill()}else{c.globalAlpha=.4;c.beginPath();c.moveTo(x,y);c.lineTo(x-w*.8,y+13);c.stroke()}}c.globalAlpha=1}
 if(S.phase!=='night'||w<2)return;
 c.lineCap='round';c.strokeStyle='#e9efe0';const q=rnd(88),k=Math.min(20,w);for(let i=0;i<k*1.5;i++){const y=gy*.34+q()*gy*.58,sp=.22+q()*.34,l=24+q()*k*9,x=W+90-((perf*sp+q()*900)%(W+240)),a=q();c.globalAlpha=(.08+k*.022)*(.4+a*.6);c.lineWidth=.8+a*1.2;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+l*.3,y-6,x+l*.65,y+5,x+l,y-1);c.stroke()}c.globalAlpha=1;
 if(w>5)for(let i=0;i<k*.7;i++){const x=W+20-((perf*(.16+q()*.2)+q()*900)%(W+60)),y=gy*.5+q()*gy*.46+Math.sin(perf*.006+i*2)*13;c.save();c.translate(x,y);c.rotate(perf*.008+i);c.fillStyle=['#9b6a34','#6e7c3c','#b5852f'][i%3];c.beginPath();c.ellipse(0,0,4.2,1.8,0,0,7);c.fill();c.restore()}
}

function draw(){
 const e=entry(),gy=e.y;c.save();if(S.shake>.2){c.translate((Math.random()-.5)*S.shake*.4,(Math.random()-.5)*S.shake)}
 backdrop(gy);c.drawImage(ground(gy),0,0,W,H);
 const dk=darkness();c.fillStyle=`rgba(7,13,22,${dk})`;c.fillRect(0,gy-4,W,H-gy+4);
 const sp=c.createRadialGradient(W*.33,gy,4,W*.33,gy,W*.42);sp.addColorStop(0,`rgba(255,205,115,${.1+dk*.75})`);sp.addColorStop(1,'rgba(255,190,90,0)');c.save();c.beginPath();c.rect(0,gy-3,W,30);c.clip();c.fillStyle=sp;c.fillRect(0,gy-3,W,30);c.restore();
 c.fillStyle='rgba(0,0,0,.34)';c.beginPath();c.ellipse(W*.35,gy+2,W*.3,5,0,0,7);c.fill();
 const A=tent(gy);
 if(S.site==='turf'){const r=rnd(17),b0=Math.min(14,S.gust);for(let x=-4;x<W+4;x+=2.6){const h=6+r()*13,b=b0*.8+(calm?0:Math.sin(x*.05+perf*.005)*b0*.3)+r()*3-1.5;c.strokeStyle=mix(['#7da04a','#99ba5d','#5a7f3c','#b2c574'][Math.floor(r()*4)],'#0b151a',dk*.95);c.lineWidth=1.7;c.beginPath();c.moveTo(x,gy+2);c.quadraticCurveTo(x,gy-h*.55,x-b,gy-h);c.stroke()}}
 const L=W*.36*PEG[S.peg].len,a=.34,ux=-Math.sin(a),uy=Math.cos(a),fx=S.fly*W*-.5,fy=-Math.sin(Math.min(1,S.fly)*3.14)*H*.22+S.fly*10;
 const tip={x:e.x+ux*L*S.shown+fx,y:e.y+uy*L*S.shown+fy},hd={x:e.x-ux*L*(1-S.shown)+fx,y:e.y-uy*L*(1-S.shown)+fy};
 if(S.fly){hd.x=tip.x+Math.cos(S.fly*9)*L;hd.y=tip.y+Math.sin(S.fly*9)*L}
 /* 뽑힌 자리의 구멍 */
 if(S.fly){c.strokeStyle='#120b07';c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(e.x,e.y+2);c.lineTo(e.x+ux*L*S.depth*.8,e.y+uy*L*S.depth*.8);c.stroke()}
 /* 줄: 힘을 받을수록 팽팽하고 붉어진다 */
 const load=S.hold?Math.min(1,S.gust/S.hold):0,tight=Math.min(1,S.gust/8),sag=(1-tight)*22+S.fall*30,qx=(A[0]+hd.x)/2,qy=(A[1]+hd.y)/2+sag+(tight>.6&&!calm?Math.sin(perf*.09)*2:0);
 c.lineCap='round';c.strokeStyle='rgba(20,10,5,.5)';c.lineWidth=5;c.beginPath();c.moveTo(...A);c.quadraticCurveTo(qx,qy,hd.x,hd.y+4);c.stroke();c.strokeStyle=mix('#ea5a2f','#ffd9a0',S.phase==='night'?load*load*.8:0);c.lineWidth=3;c.stroke();
 /* 팩 */
 c.lineJoin='round';const mx=(tip.x+hd.x)/2+S.bend*18,my=(tip.y+hd.y)/2,w={v:9,f:8,d:6}[S.peg],col={v:'#cfd7d2',f:'#9da7a4',d:'#dcb653'}[S.peg];
 const rod=(lw,s,o=0)=>{c.strokeStyle=s;c.lineWidth=lw;c.beginPath();c.moveTo(hd.x+o,hd.y);c.quadraticCurveTo(mx+o,my,tip.x+o,tip.y);c.stroke()};
 rod(w+5,'#17100b');rod(w,col);rod(2,'rgba(255,255,255,.7)',-w*.22);if(S.peg==='v')rod(2,'#6f7b75',1.5);
 if(S.peg==='f'){c.strokeStyle='#17100b';c.lineWidth=12;c.beginPath();c.moveTo(hd.x-9,hd.y);c.lineTo(hd.x+9,hd.y);c.stroke();c.strokeStyle=col;c.lineWidth=7;c.stroke();c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1.6;c.beginPath();c.moveTo(hd.x-8,hd.y-2);c.lineTo(hd.x+8,hd.y-2);c.stroke()}
 if(S.peg==='d'){c.strokeStyle='#17100b';c.lineWidth=8;c.beginPath();c.arc(hd.x,hd.y-4,7,0,7);c.stroke();c.strokeStyle=col;c.lineWidth=4;c.stroke();c.lineWidth=5;c.beginPath();c.moveTo(tip.x-9,tip.y-6);c.lineTo(tip.x+9,tip.y+1);c.stroke()}
 /* 박힌 깊이 */
 if(S.site&&S.site!=='deck'&&S.peg!=='d'&&S.phase==='hammer'&&S.hits){const cm=Math.round(S.shown*(S.peg==='v'?18:30)),y=e.y+uy*L*S.shown;c.strokeStyle='#fff3d6';c.lineWidth=1.5;c.beginPath();c.moveTo(e.x+26,e.y+3);c.lineTo(e.x+26,y);c.moveTo(e.x+21,y);c.lineTo(e.x+31,y);c.stroke();c.font='700 15px "IBM Plex Sans KR","Malgun Gothic",sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='rgba(20,12,8,.85)';c.strokeText(cm+'cm',e.x+27,y+19);c.fillStyle='#fff3d6';c.fillText(cm+'cm',e.x+27,y+19)}
 /* 망치 */
 if(S.phase==='hammer'){const p=S.swing>0?1-S.swing:0,lift=S.swing>0?(p<.3?0:(p-.3)/.7):1;c.save();c.translate(hd.x+6,hd.y-9-lift*30);c.rotate(.34+lift*.55);
  c.fillStyle='#17100b';c.beginPath();c.roundRect(13,-20,86,14,5);c.fill();const wd=c.createLinearGradient(0,-17,0,-9);wd.addColorStop(0,'#dba763');wd.addColorStop(1,'#99622f');c.fillStyle=wd;c.beginPath();c.roundRect(15,-17.5,81,9,4);c.fill();c.fillStyle='#2b2f2d';c.fillRect(70,-18,24,10);
  c.fillStyle='#17100b';c.beginPath();c.roundRect(-20,-30,40,33,4);c.fill();const m=c.createLinearGradient(0,-27,0,0);m.addColorStop(0,'#99a49f');m.addColorStop(.25,'#5d6864');m.addColorStop(1,'#353d3a');c.fillStyle=m;c.beginPath();c.roundRect(-17,-27,34,27,3);c.fill();c.fillStyle='rgba(255,255,255,.35)';c.fillRect(-14,-24,28,2.5);c.restore();
  if(S.swing>.6&&!calm){const k=(1-S.swing)/.4;c.strokeStyle='#fff0c4';c.globalAlpha=1-k;c.lineWidth=2.5;for(let i=0;i<7;i++){const q=i/7*6.28+.3;c.beginPath();c.moveTo(hd.x+Math.cos(q)*(12+k*14),hd.y+Math.sin(q)*(12+k*14));c.lineTo(hd.x+Math.cos(q)*(18+k*26),hd.y+Math.sin(q)*(18+k*26));c.stroke()}c.globalAlpha=1}}
 for(const b of S.bits){c.globalAlpha=b.l;c.fillStyle={gravel:'#c0bfb2',pebble:'#b5aa97',turf:'#7a5636',soil:'#8c6a49',deck:'#c98f55'}[S.site]||'#8c6a49';c.fillRect(b.x,b.y,b.r,b.r)}c.globalAlpha=1;
 weather(gy);
 /* 밤새 돌풍 막대와 팩의 한계선 */
 if(S.phase!=='hammer'&&S.wind.length){const ws=S.wind,top=Math.max(...ws,1),k=Math.min(6,96/Math.max(top,Math.min(S.hold,top*1.35))),bx=20,bw=(W-40)/10,by=H-66;
  const bg=c.createLinearGradient(0,by-120,0,H);bg.addColorStop(0,'rgba(12,10,10,0)');bg.addColorStop(.5,'rgba(12,10,10,.55)');c.fillStyle=bg;c.fillRect(0,by-120,W,H-by+120);
  ws.forEach((v,i)=>{const on=S.lead>=1&&S.t*9>=i-.5;c.fillStyle=on?(S.out&&S.out.i===i?'#ff6b3c':'#efe6d2'):'rgba(239,230,210,.25)';c.beginPath();c.roundRect(bx+i*bw+3,by-Math.max(2,v*k),bw-6,Math.max(2,v*k),[3,3,0,0]);c.fill();c.font='500 13px "IBM Plex Sans KR","Malgun Gothic",sans-serif';c.textAlign='center';c.fillStyle='#efe6d2';if(i%3===0)c.fillText(HOURS[i]+'시',bx+i*bw+bw/2,by+18)});
  if(S.hold<=top*1.35){const y=by-S.hold*k;c.strokeStyle='#ffb48f';c.setLineDash([5,5]);c.lineWidth=1.5;c.beginPath();c.moveTo(bx,y);c.lineTo(W-20,y);c.stroke();c.setLineDash([]);c.textAlign='left';c.font='700 13px "IBM Plex Sans KR","Malgun Gothic",sans-serif';c.lineWidth=4;c.strokeStyle='rgba(20,12,8,.9)';c.strokeText('이 팩의 한계',bx,y-6);c.fillStyle='#ffcfb5';c.fillText('이 팩의 한계',bx,y-6)}}
 c.restore()}
