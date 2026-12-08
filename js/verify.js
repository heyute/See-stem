// 시 스템 :: 딥 다이브 — 바깥에서 받아 온 리소스 검증
// 쓰기 전에 파일을 받아 SHA-384 해시를 계산하고, js/integrity.js 에 기록된 값과 다르면 쓰지 않아요.
//  · 모듈(Firebase SDK): 대조에 실패하면 서버 연결 자체를 막아요. (index.html 의 import map 도 브라우저가 같은 해시로 한 번 더 대조해요)
//  · 글꼴: 대조를 통과한 바이트로만 글꼴을 등록해요. 실패하면 기본 글꼴로 보여요.
const VERIFY={
 // crypto.subtle 은 https 주소나 localhost 에서만 쓸 수 있어요
 usable:()=>!!(window.isSecureContext&&window.crypto&&crypto.subtle&&location.protocol!=='file:'),
 b64(buf){let s='';const a=new Uint8Array(buf);for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s)},
 fail(path,why){const e=new Error(`보안 확인 실패: ${path} (${why})`);e.integrity=1;e.path=path;e.why=why;return e},
 async bytes(path){const want=INTEGRITY[path];if(!want)throw VERIFY.fail(path,'해시 기록이 없어요');
  if(!VERIFY.usable())throw VERIFY.fail(path,'https 주소가 아니라서 해시를 확인할 수 없어요');
  let r;try{r=await fetch(path,{cache:'no-cache',integrity:want,credentials:'same-origin'})}catch(e){throw VERIFY.fail(path,'파일을 받지 못했거나 해시가 달라요')}
  if(!r.ok)throw VERIFY.fail(path,'HTTP '+r.status);
  const buf=await r.arrayBuffer(),got='sha384-'+VERIFY.b64(await crypto.subtle.digest('SHA-384',buf));
  if(got!==want){console.error('[보안] 해시 불일치',path,'기록',want,'실제',got);throw VERIFY.fail(path,'해시가 기록과 달라요')}
  return buf},
 _mods:null,
 // 모듈 전부를 대조한 뒤에만 true. 한 번 통과하면 다시 받지 않아요.
 modules(){if(!VERIFY._mods)VERIFY._mods=Promise.all(INTEGRITY_MODULES.map(p=>VERIFY.bytes(p))).then(()=>true).catch(e=>{VERIFY._mods=null;throw e});return VERIFY._mods},
 async fonts(){if(!VERIFY.usable()||!window.FontFace)return;
  await Promise.all(INTEGRITY_FONTS.map(async f=>{try{const buf=await VERIFY.bytes(f.path);const ff=new FontFace(f.family,buf,{weight:f.weight,display:'swap'});await ff.load();document.fonts.add(ff)}
   catch(e){console.warn('[보안] 글꼴을 쓰지 않아요 — 기본 글꼴로 보여요:',e.message)}}))}
};
VERIFY.fonts();
