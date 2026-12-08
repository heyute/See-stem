// 시 스템 :: 딥 다이브 — 레이드 보스 2 【여덟 번째 죄악】 (「【여덟 번째 죄악】의 기록」 시트, 2026-12-08)
// 전투 엔진(js/raid-battle.js)이 E(엔진 도구)를 넘겨 부르면, 이 보스만의 규칙을 돌려줘요. 공격 모양은 data/bosses.js.
window.RAID_BOSSES=window.RAID_BOSSES||{};
RAID_BOSSES.sin=E=>{
 const {K,inMap,pick,log,sleep,d6}=E;
 const INFO=BOSS_INFO.sin;
 const BA=INFO.sk.attacks;
 const SIN_MAX=7;
 const svg=`<svg viewBox="0 0 40 40"><g stroke="#b9a7ff" stroke-width="1.2">${Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,x=20+Math.cos(a)*17,y=20+Math.sin(a)*17;return`<line x1="20" y1="20" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`}).join('')}</g><circle cx="20" cy="20" r="11" fill="#14101c" stroke="#b9a7ff" stroke-width="1.6"/><ellipse cx="20" cy="20" rx="6" ry="3.2" fill="#e8e2ff"/><circle cx="20" cy="20" r="2.2" fill="#3a1f6b"/></svg>`;
 // 대상 쪽으로 모양 돌리기: 기준 모양의 아래(+y)가 대상 방향이 되게
 const rot=d=>d[1]===1?([x,y])=>[x,y]:d[1]===-1?([x,y])=>[-x,-y]:d[0]===1?([x,y])=>[y,-x]:([x,y])=>[-y,x];
 const dirTo=(f,t)=>{const dx=t.x-f.x,dy=t.y-f.y;return Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx)||1,0]:[0,Math.sign(dy)||1]};
 // [업 N]
 const karma=p=>(p.st.find(s=>s.k==='업')||{}).v||0;
 function addKarma(p,n){if(n<=0||p.hp<=0)return;let s=p.st.find(s=>s.k==='업');if(!s){s={k:'업',v:0,r:99};p.st.push(s)}s.v+=n}
 function cutKarma(p,n){const s=p.st.find(s=>s.k==='업');if(!s||n<=0)return;const b=s.v;s.v=Math.max(0,s.v-n);log(`${p.name} [업] ${b} → ${s.v} (보스 체력을 ${n} 깎음)`,'sp');if(!s.v)p.st=p.st.filter(x=>x!==s)}
 function reveal(){const G=E.G,B=E.B;
  const idx=[...BA.keys()].sort(()=>Math.random()-.5).slice(0,2);
  G.atks=idx.map((i,n)=>{const a=BA[i],t=pick(E.alive());let offs=a.f(),cx=t.x,cy=t.y;
   if(a.c==='boss'){cx=B.x;cy=B.y;if(a.dir)offs=offs.map(rot(dirTo(B,t)))}
   const tiles=new Set(offs.map(([x,y])=>[cx+x,cy+y]).filter(([x,y])=>inMap(x,y)&&!(x===B.x&&y===B.y)).map(([x,y])=>K(x,y)));
   return{a,t,tiles,cancel:false,slot:n?'B':'A'}});
  G.atks.forEach(x=>log(`보스 예고 ${x.slot}: <b>${x.a.n}</b> (1D6+${x.a.tier-1}, 위험도 ${x.a.dg}) → ${x.t.name}`));
 }
 // 운명 재단: 단일 대상 연타. 나아갈 의지(액션 기술 1개 → 위력만큼 보호막) 뒤에 방어·회피를 골라 매 타격에 적용해요.
 async function fate(p,per,times){const G=E.G;
  if(!p||p.hp<=0)return false;
  log(`운명 재단 → <b>${p.name}</b>: 피해 ${per} × ${times}회`,'dm');G.curT.add(p.id);E.render();await sleep(300);
  const head=`<h2>운명 재단 — ${p.name}</h2><p>피해 <b>${per}</b> × <b>${times}</b>회 (연타) · HP ${p.hp} · SP ${p.sp} · 스톡 ${p.stock}${E.shieldOf(p)?` · 보호막 ${E.shieldOf(p)}`:''}</p>`;
  const L=p.sk.filter(k=>{const s=E.SK[k];return s.type==='act'&&s.dmg}).map(k=>{const s=E.SK[k];return{k,s,ok:p.sp>=s.sp&&p.stock>=(s.dice||0)}});
  if(L.length){
   const k=await E.ask(head+`<h3>나아갈 의지</h3><p class="hint">액션 기술 1개를 쓰면 그 위력(다이스 + 공격 ${E.stat(p,'atk')})만큼 보호막을 얻어요. 비용(SP·스톡)을 내요.</p>`,
    [...L.map(x=>({t:`${x.s.n}${x.s.forb?' ★':''} · SP ${x.s.sp} · 스톡 ${x.s.dice||0}${x.ok?'':' (자원 부족)'}`,v:x.k,cls:'icb',dis:!x.ok})),{t:'쓰지 않기',v:null}]);
   if(k){const s=E.SK[k];p.sp-=s.sp;p.stock-=s.dice||0;const r=E.roll(s.dice||0,s.fix);const val=Math.max(0,s.dmg(r)+E.stat(p,'atk'));
    if(val>0)p.st.push({k:'shield',v:val,r:1});log(`${p.name} 나아갈 의지: ${s.n}[${r.join('·')}]+${E.stat(p,'atk')} → 보호막 ${val}`,'sp');E.render()}
  }
  const noStock=p.stock<1;
  const c=await E.ask(head+`<h3>대응</h3><p class="hint">고른 대응이 모든 타격에 적용돼요.</p>`,[
   {t:`방어 — 1D6+${E.stat(p,'def')}만큼 매 타격 피해 감소 (스톡 1)`,v:'def',cls:'icb',dis:noStock},
   {t:`회피 — 매 타격마다 1D6+${E.stat(p,'eva')} > ${per}이면 그 타격 무효 (스톡 1)`,v:'eva',cls:'icb',dis:noStock},
   {t:'그대로 받기',v:'none'}]);
  let R=0;
  if(c==='def'){p.stock--;const r=d6();R=r+E.stat(p,'def');log(`${p.name} 방어 [${r}]+${E.stat(p,'def')} → 매 타격 −${R}`,'sp')}
  if(c==='eva'){p.stock--;log(`${p.name} 회피 준비 (타격마다 판정)`,'sp')}
  for(let i=0;i<times&&p.hp>0;i++){
   if(c==='eva'){const r=d6(),v=r+E.stat(p,'eva');if(v>per){log(`${i+1}타 회피 [${r}]+${E.stat(p,'eva')}=${v}`,'sp');continue}}
   const d=Math.max(0,per-R);if(d>0)E.dmgPlayer(p,d,`운명 재단 ${i+1}타`);else log(`${i+1}타 막음`);
   if(G.over)break;
  }
  E.render();await sleep(300);
  return p.hp<=0;
 }
 const R={
  id:'sin',svg,
  init(n){const G=E.G;G.curT=new Set();G.lastT=new Set();G.rand=null;
   const hp=40+n*10;
   return{name:INFO.name,x:5,y:3,hp,mx:hp,hp0:hp,atk:n,def:0,stock:10,broken:0,st:[],sin:0,void:false,shield:0,shieldMax:0,untarget:false,pendingFate:false,stun:0}},
  intro:'전투 시작 — 【여덟 번째 죄악】은 라운드가 끝날 때마다 죄를 쌓아 강해져요. 빨리 쓰러뜨리세요!',
  deployHint:'보스는 4행 6열에 있어요. 어디든 빈 칸에 놓을 수 있어요.',
  atkBonus:()=>E.B.void?1:0,
  untargetable:()=>E.B.untarget,
  canAttack:()=>E.B.stun<=0,
  noAttackMsg:'보스가 행동 불가 상태라 공격하지 못해요.',
  // 보스 피해: [공허] −1 → 보호막 → 체력. 체력을 깎은 만큼 공격한 사람의 [업]이 줄어요.
  damage(d,src,u,fixed){const B=E.B,G=E.G;
   if(d>0&&!fixed&&B.void)d=Math.max(0,d-1);
   if(d<=0){log(`${src} → 보스 피해 0${B.void&&!fixed?' (공허 −1)':''}`);return 0}
   let ab=0,hpCut=0;
   if(!fixed&&B.shield>0){ab=Math.min(B.shield,d);B.shield-=ab;d-=ab;log(`${src} → 보스 보호막 ${ab} 흡수 (남은 보호막 ${B.shield})`,'sp');
    if(B.shield<=0&&B.shieldMax){const loss=B.shieldMax;B.shieldMax=0;B.hp-=loss;hpCut+=loss;log(`뒤틀린 참회 보호막이 깨짐! 보스 체력 ${loss} 감소`,'dm')}}
   if(d>0){B.hp-=d;hpCut+=d;log(`${src} → <span class="dm">보스 ${d} 피해</span>${fixed?' (고정)':''}`)}
   if(u&&u.st&&hpCut>0)cutKarma(u,hpCut);
   E.flash('#bossTok');if(B.hp<=0){B.hp=0;G.over='win'}
   return ab+d},
  hitObject:()=>0,
  async roundStart(){const G=E.G,B=E.B;
   G.lastT=G.curT;G.curT=new Set();G.rand=null;
   log(`라운드 ${G.round} — [죄 ${B.sin}]${B.void?' · [공허]':''}${B.untarget?' · 대상 지정 불가':''}${B.stun?` · 행동 불가 (${B.stun}라운드 남음)`:''}`,'rd');
   if(B.stun>0){log('보스 행동 불가 — 이번 라운드 기술·공격 없음','ic');G.phase='START';E.render();await sleep(500);return}
   reveal();G.phase='START';E.render();await sleep(500);
   if(B.void){log('전염되는 망각 — 모든 플레이어 [업 4] + 피해 1','dm');for(const p of E.alive()){addKarma(p,4);E.dmgPlayer(p,1,'전염되는 망각')}E.render();await sleep(300);if(G.over)return}
   const k=pick(['judge','confess','penance']);G.rand=k;
   if(k==='judge'){const ts=E.alive().filter(p=>G.lastT.has(p.id));log(`눈 먼 심판 — 지난 라운드 공격 대상 ${ts.length}명에게 피해 2`,'dm');ts.forEach(p=>E.dmgPlayer(p,2,'눈 먼 심판'))}
   else if(k==='confess'){if(B.sin>0){log(`고독한 고해 — 모든 플레이어 [업 ${B.sin}]`,'dm');E.alive().forEach(p=>addKarma(p,B.sin))}else log('고독한 고해 — 아직 죄가 없어 효과 없음')}
   else{if(B.sin>0){B.shield+=B.sin*5;B.shieldMax=B.shield;log(`뒤틀린 참회 — 보스 보호막 ${B.shield} (깨지면 보스 체력 ${B.shieldMax} 감소)`,'dm')}else log('뒤틀린 참회 — 아직 죄가 없어 효과 없음')}
   E.render();await sleep(400);
  },
  // 텅 빈 악의: 공허를 얻은 다음 라운드의 액션 턴에 운명 재단(4 × 8)
  async actionStart(){const G=E.G,B=E.B;if(!B.pendingFate)return;
   B.pendingFate=false;B.untarget=false;log('텅 빈 악의 — 보스가 다시 모습을 드러내며 운명 재단을 시전해요','dm');
   const t=pick(E.alive());const killed=await fate(t,4,8);if(G.over)return;
   if(!killed){B.stun=2;G.atks.forEach(a=>a.cancel=true);log(`${t.name}을(를) 쓰러뜨리지 못함 — 보스 2라운드 동안 행동 불가`,'ic')}
   E.render()},
  onTargets(hits){hits.forEach(p=>E.G.curT.add(p.id))},
  async roundEnd(){const G=E.G,B=E.B;
   for(const p of E.alive()){const n=karma(p);if(n>0){E.dmgPlayer(p,n,`업 ${n}`)}p.st=p.st.filter(s=>s.k!=='업')}
   if(G.over)return;
   if(B.shield>0){log(`보스 보호막 ${B.shield} 사라짐 (깨지지 않음)`);B.shield=0;B.shieldMax=0}
   if(B.stun>0)B.stun--;
   if(B.sin<SIN_MAX){B.sin++;log(`여덟 가지 죄 — 보스 [죄 ${B.sin}]`,'dm');E.render();await sleep(300);
    if(B.sin>=SIN_MAX){B.void=true;B.untarget=true;B.pendingFate=true;log('[죄 7] — 영구 [공허] (공격 +1, 받는 피해 −1)','dm');log('텅 빈 악의 — 다음 라운드 액션 턴까지 대상 지정 불가','dm')}
    else{const t=pick(E.alive());await fate(t,2,B.sin)}}
  },
  chips:()=>{const B=E.B;return`<span class="chip warn">죄 ${B.sin}/${SIN_MAX}</span>${B.void?'<span class="chip warn">공허</span>':''}${B.untarget?'<span class="chip warn">대상 지정 불가</span>':''}${B.stun?`<span class="chip warn">행동 불가 ${B.stun}</span>`:''}`},
  hpNote:()=>E.B.shield?` · 보호막 ${E.B.shield}`:'',
  panelRows:()=>{const B=E.B;return`<div class="row"><span>죄 ${B.sin}/${SIN_MAX}${B.void?' · 공허(공격 +1, 받는 피해 −1)':''}</span><span>스톡 ${B.stock} (파괴 ${B.broken}, 5개마다 기술 취소)</span></div>
   <div class="pips">${Array.from({length:SIN_MAX},(_,i)=>`<i class="${i<B.sin?'sin':'x'}"></i>`).join('')}</div>`},
  extraAtks:()=>{const B=E.B,G=E.G,o=[];
   if(G.rand)o.push(`<div class="atk" style="--c:#8f7ad6"><b>이번 라운드 랜덤 기술: ${({judge:'눈 먼 심판',confess:'고독한 고해',penance:'뒤틀린 참회'})[G.rand]}</b></div>`);
   if(B.pendingFate)o.push(`<div class="atk" style="--c:#8f7ad6"><b>텅 빈 악의</b><br>다음 액션 턴 시작에 무작위 대상에게 운명 재단 (피해 4 × 8)</div>`);
   if(B.stun)o.push(`<div class="atk" style="--c:var(--ic)"><b>행동 불가</b><br>${B.stun}라운드 동안 공격하지 못해요</div>`);
   return o.join('')},
  tokenTag:p=>{const n=karma(p);return n?`<span class="stt">업 ${n}</span>`:''},
 };
 return R;
};
