# 시 스템 :: 딥 다이브

일반 스테이지는 방치형 탐사, 보스 스테이지는 4인 SRPG 레이드로 진행되는 웹게임.

- 서비스 주소: https://seestem.naru.pub (나루 정적 호스팅)
- 로그인·데이터: Firebase (Authentication 이메일 인증 + Realtime Database, 무료 Spark 플랜)

## 파일 구조
| 경로 | 내용 |
|---|---|
| `index.html` | 본 화면 뼈대. css 1개, 데이터 1개, js를 순서대로 불러옴 |
| `raid.html` | 레이드 전투 창(iframe) |
| `css/style.css`, `css/raid.css` | 스타일 |
| `data/skills.js` | 기술 데이터(시트에서 생성, 직접 고치지 않음) |
| `data/database.rules.json` | Firebase Realtime Database 보안 규칙(콘솔 → 규칙 탭에 붙여 넣고 게시) |
| `js/integrity.js` | 바깥 리소스의 해시 기록(자동 생성, 직접 고치지 않음) |
| `js/verify.js` | 바깥 리소스를 쓰기 전에 해시를 대조 |
| `js/vendor/firebase-11.0.2/` | Firebase SDK 사본(app·auth·database) + 라이선스 |
| `assets/fonts/` | 글꼴 사본(Black Han Sans, Noto Sans KR) + 라이선스 |
| `tools/` | 해시 기록 도구(`external.json` 출처 기록, `integrity.py`). 나루에 올리지 않음 |
| `js/explore.js` | 탐사 엔진(DOM 없음) |
| `js/core.js` | 공통 도구 · 직업·종족 데이터 |
| `js/creator.js` | 캐릭터 만들기 |
| `js/auth.js` | 계정 · Firebase 로그인/저장 |
| `js/lobby.js` | 로비 · 창고 · 제작대 |
| `js/shop.js` / `js/achv.js` / `js/skilldb.js` | 상점 / 업적·타이틀 / 기술 리스트 |
| `js/social.js` | 전체 채팅 · 친구 · 1대1 |
| `js/explore-ui.js` / `js/season.js` | 탐사 화면 / 시즌·심연 순위 |
| `js/raid-room.js` / `js/raid-chat.js` | 레이드 대기실(보스 고르기·보스 정보) / 파티 채팅 |
| `js/raid-battle.js` | 레이드 전투 엔진(보스 공통). `raid.html#boss=아이디` 로 보스를 골라요 |
| `js/boss-fsm.js` / `js/boss-sin.js` | 보스별 규칙: 【추락한 별의 악의】 / 【여덟 번째 죄악】 |
| `data/bosses.js` | 보스 정보·공격 모양(대기실과 전투가 같이 씀) |
| `js/mail.js` / `js/misc.js` | 우편·GM / 확인창·신고·이탈 제재 |
| `js/main.js` | 시작 처리 (맨 마지막에 불러와야 함) |

## 바깥 리소스 규칙 (해시 기록·검증)
바깥에서 받아 오는 코드·글꼴은 **반드시 해시를 기록하고, 쓸 때마다 대조**해요.

1. 바깥 주소에서 직접 불러오지 않아요. 검증한 사본을 이 저장소에 두고 써요(`js/vendor/`, `assets/fonts/`).
2. 사본을 받을 때 원본의 공식 해시(npm `dist.integrity` 등)와 대조하고, 출처·원본 해시·바꾼 점·라이선스를 `tools/external.json`에 적어요.
3. `python3 tools/integrity.py`를 실행하면 SHA-384 해시가 `js/integrity.js`와 `index.html`(import map·CSP)에 기록돼요. `--check`로 기록과 파일이 같은지 확인할 수 있어요.
4. 실행할 때:
   - Firebase SDK: `js/verify.js`가 받아서 해시를 대조한 뒤에만 불러와요. 브라우저도 import map의 `integrity`로 한 번 더 대조해요. 다르면 서버에 연결하지 않아요.
   - 글꼴: 대조를 통과한 바이트로만 등록해요. 다르면 기본 글꼴로 보여요.
   - CSP(콘텐츠 보안 정책): 기록된 것 말고는 바깥 스크립트를 실행하지 못해요. Firebase 데이터베이스는 웹소켓만 써요(바깥 스크립트를 넣는 예비 연결 방식 끔).
5. 해시 대조는 https 주소(나루)나 `localhost`에서만 돼요. 컴퓨터에서 파일을 바로 열면(file://) 서버에 연결하지 않아요. 로컬 시험은 VS Code의 Live Server 등 로컬 서버로 열어요.

Firebase 데이터 주소(`*.googleapis.com`, `*.firebasedatabase.app`)는 코드가 아니라 데이터를 주고받는 곳이라 해시 대상이 아니에요. 대신 CSP로 연결할 수 있는 곳을 이 주소들로 제한해요.

js 파일은 일반 `<script>`로 순서대로 불러오고 전역 범위를 함께 써요. `index.html`의 불러오는 순서를 바꾸지 마세요.

## 서버 이전 진행
1. ✅ 계정(이메일 인증) · 내 데이터(캐릭터·창고·탐사·제작·골드)
2. 채팅 · 1대1 · 친구 · 우편 · 신고
3. 탐사 오프라인 계산 확인 · 상점
4. 레이드 방 · 파티 채팅
5. 업적 · 타이틀 · 심연 순위 · 시즌 · GM 권한

아직 2~5단계 데이터는 각자 브라우저(localStorage)에 저장돼요.
