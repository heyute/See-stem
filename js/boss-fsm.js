// 시 스템 :: 딥 다이브 — 레이드 보스 1 【추락한 별의 악의】 (「보스 설계 - 추락한 별의 악의」 v2)
// 전투 엔진(js/raid-battle.js)이 E(엔진 도구)를 넘겨 부르면, 이 보스만의 규칙을 돌려줘요.
window.RAID_BOSSES=window.RAID_BOSSES||{};
RAID_BOSSES.fsm=E=>{
 const {K,inMap,cheb,pick,log,sleep,W,H}=E;
 const ring1=()=>{const o=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)if(x||y)o.push([x,y]);return o};
 // 공격 10종 (보스 기준 5 / 대상 기준 5). tier = STR 배율(1~3) → 공격 값 1D6 + (tier−1) + 보스 공격
 const BA=[
  {n:'한손 전력 배기',tier:3,c:'boss',f:d=>[1,2,3,4,5].map(i=>[d[0]*i,d[1]*i])},
  {n:'한손 하단 배기',tier:2,c:'boss',f:d=>[1,2,3,4,5].flatMap(i=>[[d[0]*i,d[1]*i],[-d[0]*i,-d[1]*i]])},
  {n:'섬멸자',tier:2,c:'boss',f:()=>{const o=[[0,0]];for(const sx of[-1,1])for(const sy of[-1,1])for(const a of[1,2])for(const b of[1,2])o.push([sx*a,sy*b]);return o}},
  {n:'절대적 악의',tier:2,c:'boss',f:ring1},
  {n:'천지개벽',tier:1,c:'boss',f:()=>{const o=[];for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++)if(x||y)o.push([x,y]);return o}},
  {n:'기억 재현: 투창',tier:1,c:'tgt',rot:1,f:()=>[[0,0],[0,1],[0,2],[0,3],[-1,4],[0,4],[1,4],[-1,5],[0,5],[1,5]]},
  {n:'기억 재현: 진각',tier:2,c:'tgt',rot:1,f:()=>[[0,0],[-1,1],[0,1],[1,1],[-1,2],[0,2],[1,2]]},
  {n:'기억 재현: 포격',tier:3,c:'tgt',f:()=>[[0,0],[0,-1],[0,1],[-1,0],[1,0]]},
  {n:'융해',tier:1,c:'tgt',f:()=>[[0,0],[-1,-2],[0,-2],[1,-2],[-2,-1],[0,-1],[2,-1],[-2,0],[-1,0],[1,0],[2,0],[-2,1],[0,1],[2,1],[-1,2],[0,2],[1,2]]},
  {n:'유성우',tier:3,c:'tgt',f:()=>{const o=[];for(const sx of[-1,1])for(const sy of[-1,1]){o.push([sx,sy],[2*sx,2*sy]);for(const a of[3,4])for(const b of[3,4])o.push([sx*a,sy*b])}return o}},
 ];
 BA.forEach(a=>a.dg=a.tier*2-(a.c==='tgt'?0:1));
 const svg=`<svg viewBox="0 0 40 40"><polygon points="20,2 24,14 37,14 27,22 31,36 20,28 9,36 13,22 3,14 16,14" fill="#2a1830" stroke="#f0c75e" stroke-width="1.6"/><circle cx="16.5" cy="19" r="1.8" fill="#ff4d6a"/><circle cx="23.5" cy="19" r="1.8" fill="#ff4d6a"/></svg>`;
 const swordSvg=`<svg viewBox="0 0 20 20"><path d="M10 1 L12 12 L10 14 L8 12Z" fill="#cfd6e0" stroke="#59606b" stroke-width=".8"/><rect x="5" y="13" width="10" height="2" rx="1" fill="#8a6a3a"/><rect x="9" y="15" width="2" height="4" fill="#5a4426"/></svg>`;
 const swords=()=>E.G.S.filter(s=>!s.dead);
 function breakSword(s,why){const B=E.B;if(s.dead)return;s.dead=true;B.mx-=5;B.hp-=2;if(swords().length&&B.hp<1)B.hp=1;B.atk+=1;log(`검 파괴(${why}) — 나눠진 영혼: 보스 최대 체력 ${B.mx}, 현재 ${B.hp}, 공격 ${B.atk}`,'dm');overflow();if(B.hp<=0&&!swords().length)E.G.over='win'}
 function overflow(){const B=E.B;while(B.hp>B.mx){const d=B.hp-B.mx;B.hp=B.mx;log(`넘치는 재능! 맵의 모든 대상에게 ${d} 피해`,'dm');E.alive().forEach(p=>E.dmgPlayer(p,d,'넘치는 재능'));swords().forEach(s=>{s.hp-=d;if(s.hp<=0)breakSword(s,'넘치는 재능')})}}
 function seungi(){const G=E.G;
  if(G.seungi)return;const cs=E.alive().filter(p=>E.has(p,'체공'));if(!cs.length)return;
  G.seungi=true;const per=Math.floor(14/cs.length);log(`승기 포착! [체공] ${cs.length}명에게 14 피해 분배 (각 ${per})`,'dm');cs.forEach(p=>E.dmgPlayer(p,per,'승기 포착'));
 }
 function reveal(){const G=E.G,B=E.B;
  const idx=[...BA.keys()].sort(()=>Math.random()-.5).slice(0,2);
  const invN=G.inverted?Math.floor(Math.random()*2):-1;
  G.atks=idx.map((i,n)=>{
   const a=BA[i],t=pick(E.alive());let offs,cx,cy;
   if(a.c==='boss'){const dx=t.x-B.x,dy=t.y-B.y;const d=Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx)||1,0]:[0,Math.sign(dy)||1];offs=a.f(d);cx=B.x;cy=B.y}
   else{offs=a.f();cx=t.x;cy=t.y;
    if(a.rot){const dx=B.x-t.x,dy=B.y-t.y;const d=Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx)||1,0]:[0,Math.sign(dy)||1];
     const R=d[1]===1?([x,y])=>[x,y]:d[1]===-1?([x,y])=>[-x,-y]:d[0]===1?([x,y])=>[y,-x]:([x,y])=>[-y,x];offs=offs.map(R)}}
   let tiles=new Set(offs.map(([x,y])=>[cx+x,cy+y]).filter(([x,y])=>inMap(x,y)&&!(x===B.x&&y===B.y)).map(([x,y])=>K(x,y)));
   const isInv=n===invN;
   if(isInv){const inv=new Set();for(let x=0;x<W;x++)for(let y=0;y<H;y++){const k=K(x,y);if(!tiles.has(k)&&!(x===B.x&&y===B.y))inv.add(k)}tiles=inv}
   return{a,t,tiles,cancel:false,slot:n?'B':'A',inv:isInv};
  });
  G.atks.forEach(x=>log(`보스 예고 ${x.slot}: <b>${x.a.n}</b> (1D6+${x.a.tier-1}, 위험도 ${x.a.dg}) → ${x.t.name}${x.inv?' · 역수검: 범위 반전, 맞으면 [체공]':''}`));
 }
 return{
  id:'fsm',svg,
  init(){const G=E.G;G.S=[];G.inverted=false;G.even=false;G.cheAction=false;G.seungi=false;
   for(const [x,y] of [[0,-2],[0,2],[-2,0],[2,0],[-2,-2],[2,-2],[-2,2],[2,2]])G.S.push({sw:1,x:5+x,y:5+y,hp:10,mx:10,dead:false});
   return{name:'추락한 별의 악의',x:5,y:5,hp:80,mx:80,hp0:80,atk:1,def:2,stock:10,broken:0,st:[]}},
  intro:'전투 시작 — 검 8자루가 남아 있는 한 보스는 쓰러지지 않습니다.',
  deployHint:'보스 1칸 안이나 검 옆도 고를 수 있지만, 라운드 시작에 지각파쇄·낙성검 피해를 받아요.',
  atkBonus:()=>E.G.even?1:0,
  objects:swords,
  // 보스 피해: 검이 남아 있으면 [불사]
  damage(d,src){const B=E.B;if(d<=0){log(`${src} → 보스 피해 0`);return 0}B.hp-=d;if(swords().length&&B.hp<1)B.hp=1;log(`${src} → <span class="dm">보스 ${d} 피해</span>${swords().length&&B.hp===1?' (불사)':''}`);E.flash('#bossTok');if(B.hp<=0&&!swords().length)E.G.over='win';return d},
  hitObject(u,t,v,label){const d=Math.max(0,v);t.hp-=d;log(`${u.name} ${label} → <span class="dm">검 ${d} 피해</span>`);if(t.hp<=0)breakSword(t,u.name);return d},
  async roundStart(){const G=E.G,B=E.B;
   G.inverted=G.round%2===0;G.even=!G.inverted;G.seungi=false;
   log(`라운드 ${G.round} — ${G.inverted?'역수검(공격 1개 범위 반전, 그 공격에 맞으면 [체공])':'양손잡기(공격 +1, 밀어내기)'}`,'rd');
   reveal();
   G.phase='START';E.render();await sleep(500);
   const near=E.alive().filter(p=>cheb(p,B)<=1);
   if(near.length){log('지각파쇄 — 보스 1칸 안 피해 1');near.forEach(p=>E.dmgPlayer(p,1,'지각파쇄'));if(near.length===1&&near[0].hp>0){near[0].st.push({k:'체공',r:1});log(`${near[0].name} [체공]`,'dm')}}
   for(const s of swords()){const ps=E.alive().filter(p=>cheb(p,s)<=1);if(ps.length){ps.forEach(p=>E.dmgPlayer(p,1,'낙성검 고정',true))}}
   seungi();E.render();await sleep(400);
  },
  hitNote:a=>`${a.inv?'<br>역수검: 이 공격에 맞으면 [체공]':''}${E.G.even?'<br>양손잡기: 피해/2칸 밀려남':''}`,
  afterHit(p,dmg,a){if(p.hp>0&&a.inv&&!E.has(p,'체공')){p.st.push({k:'체공',r:1});log(`${p.name} [체공]`,'dm')}
   if(p.hp>0&&E.G.even&&dmg>=2)knock(p,Math.floor(dmg/2))},
  afterAttacks:seungi,
  async roundEnd(){const G=E.G,B=E.B;let pendBind=null;
   if(!E.alive().some(p=>cheb(p,B)<=1)){
    const ps=E.alive();const m=Math.min(...ps.map(p=>cheb(p,B)));const t=pick(ps.filter(p=>cheb(p,B)===m));
    const spots=[];for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const x=t.x+dx,y=t.y+dy;if((dx||dy)&&inMap(x,y)&&!E.occ(x,y))spots.push({x,y})}
    if(spots.length){spots.sort((a,b)=>cheb(a,B)-cheb(b,B));B.x=spots[0].x;B.y=spots[0].y}
    pendBind=t;log(`대상 선언! 보스가 ${t.name} 옆으로 이동하고 [속박]`,'dm');
   }
   if(G.round===5&&swords().length){log('별의 무덤 — 모든 검 회수, [체공]이 이제 액션 턴을 막음','dm');for(const s of swords()){breakSword(s,'회수');if(G.over)break}G.cheAction=true}
   return()=>{if(pendBind)pendBind.st.push({k:'속박',r:1})};
  },
  chips:()=>{const G=E.G;return`${G.inverted?'<span class="chip warn">역수검</span>':''}${G.even?'<span class="chip warn">양손잡기</span>':''}${G.cheAction?'<span class="chip warn">별의 무덤 이후</span>':''}`},
  hpNote:()=>swords().length?' · 불사':'',
  panelRows:()=>`<div class="row"><span>검 ${swords().length}/8</span><span>스톡 ${E.B.stock} (파괴 ${E.B.broken}, 5개마다 기술 취소)</span></div>`,
  objToken:(x,y)=>{const s=E.G.S.find(s=>!s.dead&&s.x===x&&s.y===y);return s?`<div class="tok sw">${swordSvg}<span>${s.hp}</span></div>`:''},
 };
 function knock(p,n){const B=E.B;const dx=Math.sign(p.x-B.x),dy=Math.sign(p.y-B.y);let m=0;for(let i=0;i<n;i++){const nx=p.x+dx,ny=p.y+dy;if(!inMap(nx,ny)||E.occ(nx,ny))break;p.x=nx;p.y=ny;m++}if(m)log(`${p.name} ${m}칸 밀려남`)}
};
