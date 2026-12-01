# 탐정 사무소 (Detective Office)

친구들과, 혹은 혼자 AI와 하는 추리 게임 모음 웹앱. 하나의 **사건 데이터 구조** 위에 여러 **모드**가 올라가는 구조다.

## 현재 상태
- 바닐라 HTML/JS, 빌드 없음. `index.html`을 더블클릭해서 열어도 바로 실행된다 (fetch 안 씀).
- 구현됨 (8개): **명탐정의 길**(혼자 하는 RPG식 모험), **용의자 접기**, **이마 게임**, **이마 접기**(둘의 결합), **알리바이 깨기**(타임라인 논리 추리), **AI 심문**, **일일 사건(자동 생성기)**, **방탈출**
- 용의자 얼굴은 이미지 파일 없이 SVG 로 즉석 생성(`js/portrait.js`), 효과음·배경음도 파일 없이 WebAudio 합성(`js/sfx.js`, `js/music.js`).
- 손으로 쓴 사건 25개 (학교 3, 학원 1, 캠핑 1, 가족 모임 1, 동아리 MT 1, 편의점 1, 아파트 1, 병원 1, 도서관 1, 온라인 게임 길드 1, 호텔 1, 수영장 1, 공항 1, 결혼식장 1, 스터디 카페 1, 놀이공원 1, 지하철역 1, PC방 1, 농구 대회 1, 박물관 1, 영화관 1, 수족관 1, 야시장 1) + 자동 생성 사건.
- 로컬 서버로 띄우고 싶으면 폴더에서 `python -m http.server 8765` (`.claude/launch.json`에 등록됨).
- git 저장소 (브랜치 `main`). 커밋은 이 폴더 안에서.
- 계정: 헤더 👤 로 가입·로그인(Appwrite, 프로젝트 `detective-office`). 기록이 계정에 저장돼 다른 기기에서 이어 할 수 있다. 설정 기록은 `docs/appwrite-설정.md`.
- 배포: GitHub Pages — https://seoyulwoo1206.github.io/detective-office/ (저장소 `seoyulwoo1206/detective-office`, 공개). `main` 에 푸시하면 1~2분 뒤 자동으로 다시 배포된다. 빌드 단계 없음(폴더 그대로 올라감). 배포 직후 몇 초간 일부 파일이 503 을 낼 수 있으니 확인은 새로고침 후에.

## 설계 원칙
1. 모든 모드는 같은 사건 구조(`data/cases/*.js`)를 읽어서 돌아간다. 사건은 모드와 독립적이다.
2. 모드는 `js/modes/<name>.js`에 하나씩. `DO.registerMode({id, name, desc, ready, pickCase?, start(root, ctx)})` 형태로 등록.
   - `ctx.case`에 사건이 들어온다. `pickCase: false`면 사건 선택 화면을 건너뛴다(일일 사건처럼 스스로 사건을 만드는 모드).
3. 한 번에 여러 모드 건드리지 말 것. 모드 하나를 다듬고 나서 다음으로.
4. 사건 등록 순서 = `index.html`의 `<script>` 순서. 사건을 추가하면 `index.html`에 한 줄 추가.

## 파일 구조
```
index.html            스크립트 로드 순서: core → portrait → sfx → music → fx → speech → investigate → alibi-engine → cases → modes → guide → account-config → account → room → modes/*-online → app
style.css
js/core.js            DO 네임스페이스: 모드/사건 레지스트리, h()/render() DOM 헬퍼, rng(seed), shuffle, store(localStorage),
                      nameEntry(이름 입력 공용 UI), handOff(폰 넘기기 가림막),
                      josa(단어, '이/가' | '은/는' | '을/를' | '과/와' | '으로/로') — 이름 뒤 조사는 "이(가)" 대신 반드시 이걸로(끝 괄호 건너뜀, 숫자도 읽는 소리로).
                      시각("3:00" = 세 시)은 읽는 소리가 달라서 alibi.js 의 tJosa 를 쓴다.
js/portrait.js        절차적 초상화. DO.portrait(seed, name, size), DO.face(C, suspect, size) → <span class="portrait">(SVG).
                      웹툰풍 반실사: 피부·옷·머리 그라데이션, 눈(홍채 그라데이션·반사광·속눈썹·쌍꺼풀), 앞머리 가닥(fringePath)·머릿결·윤기, 얼굴 옆으로 내려오는 머리.
                      씨앗이 같으면 같은 얼굴. 이름 속 단어로 나이대(child/teen/adult/elder)·성별 느낌·머리 모양·모자·안경·옷(교복 재킷+넥타이/리본, 정장, 작업복, 간호복, 카디건, 티·후드·니트)을 맞춘다.
                      DO.face 는 사건 안의 순서(cast = {base, slot})로 성별(이름으로 안 정해질 때)·머리색·머리 모양·배경색을 돌려 써서 한 사건의 용의자끼리 닮지 않게 한다.
                      그래서 용의자 얼굴은 DO.portrait 대신 꼭 DO.face(C, s, 크기) 로(모드마다 같은 얼굴이 나오게).
                      표정: DO.face(C, s, 크기, mood) — 'shock'(놀람: 작은 눈동자·벌린 입·땀·이마 그늘) 'nervous'(당황: 땀방울·물결 입) 'angry'(화남: 핏대·붉은 볼)
                      'sad'(눈물·처진 입) 'smug'(가늘게 뜬 눈·비웃음). 표정은 얼굴 고르기 씨앗을 건드리지 않아 같은 사람 그대로다.
                      소품(따로 굴린 씨앗 acc:): 헤드셋(방송부·게이머·길드·보컬 등), 머리띠, 머리핀, 주근깨, 점, 앞치마(알바·사장·점장), 호루라기(안전요원·코치·심판).
                      한글 이름엔 \b 가 안 먹으니 끝맺음은 $ 로 쓸 것. 얼굴 하나 0.3ms 정도. 작은 크기(40px)에서도 알아보이는지 확인할 것. DO.svg() 도 여기.
js/sfx.js             소리 바탕. 공용 AudioContext·버스(효과음 / 배경음 → 먹먹 필터 → duck → 압축기), 잔향, 합성 악기 DO.synth
                      (keys vibe flute marimba bass pluck ride brush shaker snap rim tick pad heart drone trem brass horn hum rain drip hiss beep pan
                      — 모두 (out, t, …) 꼴이라 오프라인 렌더에도 쓴다). 효과음 DO.sfx(name, { delay, pitch, step }):
                      버튼 클릭은 종류별로 자동(press=primary, heavy=danger, select=용의자 고르기, card=목록 카드, soft=칩·small, tap=나머지; data-quiet 면 끔).
                      상황음: paper sheet reveal stamp good bad whoosh rummage unlock yes/no fold/unfold busted hint match/clash scribble type battery empty
                      flash coin pop fanfare lose. 자주 나는 소리는 음높이를 살짝 흔들고(VARY) 너무 잦으면 건너뛴다(RATE). 큰 소리는 배경음을 잠깐 줄인다(BIG).
                      첫 실제 입력에서 깨어나고(사파리 때문에 입력 처리 안에서 바로) 이후엔 화면을 떠나면 멈추고 돌아오면 다시 켜진다:
                      떠남 = 탭 숨김·앱 전환·잠금(visibilitychange), 다른 창 클릭·confirm 창(blur), pagehide, freeze → 0.1초 페이드 후 suspend.
                      돌아옴 = 다시 보임·focus·pageshow(persisted)·resume → resume 후 페이드 인. 잠든 동안 시계가 멈춰 곡이 그 자리부터 이어진다.
                      떠나 있는 동안 타이머가 DO.sfx 를 불러도 깨우지 않는다(DO.audio.away). 자동으로 못 깨우면 다음 터치에서 깨어난다.
js/music.js           배경음 17곡(행진 march·오르골 왈츠 waltz(3박, beats: 3)·물속 aqua·장터 market·미스터리 mystery 추가). 분위기 → 곡: lobby(시간대별: 아침 march / 낮 bossa / 저녁 swing / 밤 rainy), party(파티 모드), think(알리바이), interrogation(AI 심문),
                      explore(방탈출), suspense(지목, 점점 빨라짐), victory/defeat(결과), hush(폰 넘기기: 곡은 그대로 먹먹하게). 모드 → 분위기는 MODE_MUSIC.
                      DO.music.startGame(모드 id) = 게임 시작(app.js·daily.js), base(분위기) = 바탕, hold(분위기) = render 직후 부르면 그 화면에만 붙고 화면이 바뀌면 풀림,
                      intensity(0~2) = 긴장도(곡마다 킥·셰이커·초침·심장 박동 층이 더해짐). 곡은 마디마다 필인·장식음·선율을 조금씩 무작위로 바꾼다.
                      헤더 🔊 = 소리 설정 팝업(배경음 켜기·크기, 효과음 켜기, 지금 곡 이름 — do:music, do:musicVol, do:sound). DO.music.render(곡, 초, {lvl}) = 오프라인 렌더(검사용).
js/fx.js              가벼운 화면 효과. DO.fx.ending(win)(결과 화면: 배경음 result + 승리면 꽃가루·팡파르, 아니면 미제 소리·흔들기), win(), good(el, 소리), fail(el, 소리), count(el, n)(숫자 세기),
                      DO.toast(msg)(alert 대신 화면 아래 쪽지). 움직임 줄이기 설정이면 효과를 생략한다.
js/speech.js          용의자 말투. DO.speech.core(조건 문장, 그렇다?) → "도서관에 갔어요." / "도서관에 안 갔어요." (관형형 끝맺음 표 WORD + 규칙, 모르는 꼴이면 null).
                      DO.speech.timeOf(C) = 조건들에 가장 많이 붙은 시각("11시쯤") → 대사·수첩에서 "그때"로 줄임(plain = 수첩·추리용 꾸밈 없는 문장).
                      DO.speech.of(C, s, salt) = 말투 도우미(say / react(단서 반응) / opener / unknown / again / angry / miss / brush). 원칙: 한 줄·22자쯤·그렇다/아니다가 바로 보이게.
                      parse() 가 문장을 [그때]+대상+서술어로 나누고 endings() 가 끝을 -어요/-죠/-는데요/-거든요/반말/-습니다/-음/-네/-유 로 바꿔, 짜임 5가지
                      (A 그대로, B 시각 뺌, T 되묻기 "도서관이요? 안 갔어요.", C 대조 "도서관엔 안 갔어요.", V 뒤집기)로 다시 짠다. 못 나누면 A/B 만.
                      PERSONAS 15가지(kid teen elder polite gruff nervous bright cool formal drama sleepy chung gamer smart casual) — 이름 낱말(RULES)로 후보를 정하고
                      한 사건 안에서는 안 겹치게 나눈다. 성격·꼴은 이름·id·salt 로만 고른다(traits/lies 를 보면 말투로 범인이 샌다). salt = 도전 횟수(opt.variant), 한 판 안에서는 같은 말이 늘 같다.
                      조건 문장 꼴을 새로 쓰면 node 로 전 사건 core() 가 null 이 아닌지 볼 것.
js/investigate.js     현장 수사 엔진(명탐정의 길의 사건 진행). DO.investigate(root, C, opt) — 도입 영상 → 배경 그림 속 장소·사람 조사(수첩 자동 기록)
                      → 추리(범인 → 거짓말 → 증거, "이의 있음!") → 자백 영상 → 결과. 배경 그림은 ART[테마](밤/낮) 23가지:
                      school town event shop travel(공항) online + hospital hotel camping pool library apartment wedding cafe living amusement subway pcroom gym
                      + museum cinema aquarium market.
                      테마는 THEME_RULES 의 장소 낱말을 scene.name → 제목 → 소개 순으로 찾고, 없으면 category. 미리보기: DO.investigate.art(테마, 밤?), DO.investigate.themeOf(C).
                      onDone({ win, stars, hints(힌트 쓴 횟수), hearts(남은 신뢰), rank('S'|'A'|'B'|'C') }).
                      랭크(rankNow) = 100 - 25×헛짚기 - 15×힌트 + 조사 아낀 비율 ±10 + 반론 러시 한 번에 성공 +10 → S≥95 A≥75 B≥50. 결과 화면에 📤 공유(navigator.share, 없으면 복사).
                      보스 반격 뒤 '반론 러시'(rush): 범인의 남은 말 + 허세 2개가 3.6초씩 흘러가고, 증거를 들고 "이의 있음!"(judge 에 retry 로 러시로 돌아옴). 3바퀴면 멈춤.
js/alibi-engine.js    알리바이 깨기 엔진(DOM 없음): 퍼즐 생성기 + 유일해 검증기. DO.alibi.generate(C, level, variant) / solve / feasible / describe
js/account-config.js  Appwrite 프로젝트 주소(공개돼도 되는 값). projectId 를 null 로 두면 로그인 기능이 꺼진다.
js/account.js         계정(Appwrite 이메일·비밀번호) + 기록 동기화. 헤더 👤 → 계정 시트(DO.openSheet). 로그인하면 localStorage 의 do:* 전체(do:apiKey 제외)를
                      계정 행 하나(detective/saves, 행 ID = 사용자 ID, 열 saveJson)와 합치고(merge·mergeCareer), DO.store.set/del 때마다 1.5초 뒤 저장.
                      file:// 이면 꺼짐. 콘솔 설정·권한은 docs/appwrite-설정.md. 저장 키를 새로 만들면 merge 규칙이 필요한지 볼 것.
js/room.js            여러 폰으로 한 판(같은 방). 방장이 방을 만들면 5글자 방 번호, 친구는 홈 "📡 친구 방에 들어가기" 또는 링크(?room=번호)로 참가.
                      Appwrite rooms 표(행 ID = 방 번호, state = 공개 상태 JSON, 방장만 고침) + seats 표(행 ID = 방번호_사용자ID, room, data = {name, step, act}).
                      방장 기기가 심판: 모두의 seat.act(지금 step 의 것만) → def.reduce → 새 state. 로그인 안 했으면 익명 세션(DO.account.roomUser).
                      Realtime 구독 + 5초마다 직접 다시 읽기. 모드는 DO.room.register(id, { min, max(C), init, reduce, view }) 로 붙인다.
                      비밀도 state 안에 있다(양심 규칙). account-config 의 rooms: false 면 꺼짐(콘솔에 표를 만들기 전).
js/modes/fold-online.js  용의자 접기의 여러 폰 규칙: 각자 폰에서 비밀 프로필, 접기는 몰래 동시에 고르고 한꺼번에 공개, 지목·"다음"은 아무나.
js/guide.js           온보딩: 설명 시트(오버레이), 앱 소개/용어 사전, 모드별 설명 GUIDES(meta: 인원/시간/난이도/분류 포함).
                      DO.openGuide(id), DO.openAppGuide(), DO.modeMeta(id). 모드를 추가하면 여기에 항목도 추가.
js/app.js             홈(분류별 모드 카드 + 처음이세요? 카드) → 사건 선택(배경별 묶음 + 필터 칩, 선택은 do:caseFilter 에 기억) → mode.start().
                      DO.goHome(), DO.enterMode(mode) 제공. 배경 목록은 CATEGORIES 상수.
                      헤더 ❓ 버튼 = 현재 모드 설명. 처음 실행이면 앱 소개를 한 번 자동으로 띄움(do:seenIntro).
img/guide/<id>-N.jpg  설명 시트에 들어가는 예시 화면 (모바일 뷰포트 375px 스크린샷, 폭 480으로 축소). 없으면 조용히 생략.
js/modes/fold.js      모드 1 용의자 접기
js/modes/forehead.js  모드 2 이마 게임
js/modes/blind-fold.js  모드 6 이마 접기 (접기 + 이마 게임 결합)
js/modes/career.js    모드 8 명탐정의 길 (탐정증·레벨·능력·장 지도·보스·오늘의 의뢰). 사건은 js/investigate.js 의 현장 수사로 진행
js/modes/alibi.js     모드 7 알리바이 깨기 (진술표 · 증거 카드 · 지도 · 재연)
js/modes/ai-interrogation.js  모드 3 AI 심문 (Anthropic API 직접 호출, 스트리밍)
js/modes/daily.js     모드 4 일일 사건. DO.generateCase(seed), DO.todaySeed() 도 여기서 등록
js/modes/escape.js    모드 5 방탈출 (협동). 사건에서 방/진술서/자물쇠를 자동으로 만든다
data/cases/case-00N.js  손으로 쓴 사건. DO.registerCase({...}) 호출 하나.
tools/check-cases.js  사건 데이터 불변 조건 검사 (node tools/check-cases.js)
tools/check-alibi.js  알리바이 엔진 대량 검증 (node tools/check-alibi.js [판 수])
tools/sim.js          브라우저 자동 플레이 시뮬레이터 (앱에서는 로드 안 함). 사용법은 아래 테스트 항목.
```

## 사건 데이터 구조 (data/cases/*.js)
```
DO.registerCase({
  "id": "case-001",
  "title": "...",
  "category": "학교·학원",   // 사건 선택 화면의 묶음. app.js 의 CATEGORIES 중 하나(학교·학원 / 가족·동네 / 모임·행사 / 가게·시설 / 여행 / 온라인). 없으면 "기타"
  "intro": "사건 개요(플레이어에게 보여줌)",
  "culprit": "suspect id",
  "scene": { "name": "음악실", "spots": [["🎹", "피아노 뚜껑 안"], ...] },   // 선택. 방탈출이 쓰는 현장 이름과 장소 4~5개
  "suspects": [
    { "id": "s1", "name": "...", "profile": "본인에게만 보이는 비밀 프로필 문장",
      "traits": ["library", "night", ...],       // 조건 판정용 태그 (조건이 없는 태그는 순수 배경 설정)
      "lies": ["library"] }                        // 범인만: 거짓말하는 태그. 비범인은 []
  ],
  "conditions": [
    { "tag": "library", "text": "사건 당일 도서관에 간 사람 접어" }   // 문장은 "~한 사람 접어" 꼴로 끝낼 것
  ],                                                                 // (이마 게임이 "나는 ~한 사람인가?"로 바꿔 씀)
  "clues": [
    { "id": "c1", "text": "...", "exposes": "library" }   // 공개되면 해당 태그 거짓말을 들통나게 함. 중립 단서는 null
  ]
});
```
사건을 쓸 때 지킬 것:
- 범인의 `lies`에는 보통 2개: 현장 태그(사실은 해당하는데 "안 접음") + 알리바이 태그(사실은 아닌데 "접음").
- 알리바이 장소에 실제로 있던 사람은 딱 1명(증인). 그 증인의 "혼자 있었다" 증언이 알리바이 폭로 단서가 된다.
- 단서는 3장: 알리바이 폭로 1, 현장 증거 1, 중립 1. 중립 단서가 먼저 나오게 배치하면 바로 들통나지 않는다.

## 디자인 규칙 (style.css)
- "스티커북 사건 파일" 테마. 종이 질감 바탕 위에 굵은 잉크 테두리(2px `--ink`)와 아래쪽 입체 그림자(lip)를 가진 둥근 부품들. 누르면 3px 내려간다.
- 색은 전부 `:root` 토큰으로: `--ink`(남색에 가까운 검정, 테두리·글자), `--paper`(카드), `--accent`(토마토 빨강, primary 버튼), `--yellow`(강조·배지), `--ok`/`--info`/`--purple` 과 각각의 `-soft`(옅은 바탕). 그림자는 `--lip`(버튼), `--lip-sm`(작은 버튼·칩), `--shadow`(카드).
- 바탕은 `body::before` 고정 레이어: SVG 노이즈(종이 결) + 점 격자 + 모서리 색 번짐. 본문에 직접 배경을 깔지 말 것(스크롤 성능).
- 글꼴: 본문 Pretendard(jsDelivr, 없으면 Noto Sans KR), 제목(h1~h3, `.role`, `button.mode b`, `.stamp`) Hahmlet 800, 손글씨 강조(`.section-title`, 폴라로이드 이름, 메모지, 진술표 머리) Gaegu. 링크는 index.html 에 있고 오프라인이면 시스템 글꼴로 대체된다.
- 버튼: `.primary` 빨강, `.danger` 잉크색(빨간 lip), `.small`, 목록형 `.mode`(왼쪽 색 띠, 선택되면 `.primary`). 칩 `.chips .chip`(선택 = 잉크 바탕).
- 카드 `.card`(둥근 16px). `.secret` 은 줄 쳐진 노란 메모지 + 위쪽 마스킹 테이프(`::before`) + CONFIDENTIAL 도장(`::after`). `.card.alert`/`.card.good` 은 옅은 빨강/초록 바탕.
- 홈: 맨 위 `.hero` 는 코르크 수사 보드(`app.js` 의 `heroBoard()` — 날짜로 고른 용의자 셋의 폴라로이드 `.polaroid`, 붉은 실 SVG, 메모지 `.sticky`). 모드 카드 `.mode-card` 는 `.mode-icon` 타일(아이콘은 `app.js` 의 `ICONS`) + `type-party/coop/solo/daily` 로 색이 바뀐다. 구역 제목 `.section-title` 은 손글씨 + 점선.
- 용의자가 화면에 나오면 `DO.face(C, s, 크기)` 로 얼굴을 붙인다(비밀 프로필, 역할 카드, 진술서, 전원 프로필, 지목 화면). 결과 화면의 도장은 `.stamp`(검거 = 붉은색, 미제 = 잉크색).
- `#root` 직계 자식은 `rise` 애니메이션으로 올라온다. 스크린샷을 찍을 때는 `#root > * { animation: none }` 을 주입하고, 브라우저 패널을 앞으로 가져온 뒤(`tabs_select`) 찍을 것(패널이 숨겨져 있으면 화면이 갱신되지 않은 채 찍힌다). `prefers-reduced-motion` 이면 꺼진다.
- 효과(`js/fx.js` + style.css "효과" 구역)는 "있으면 좋은 정도"로만: 큰 성공(결과 화면 승리, 순위 발표)에만 꽃가루 `DO.fx.win()`, 한 사람의 작은 성공은 `DO.fx.good()`, 틀림·들통은 `DO.fx.fail()`. 결과 화면을 `render` 한 **뒤에** 부른다(대상 요소를 찾아야 하므로). 비밀 카드 펼침(`.card.secret`), 홈 보드의 폴라로이드·실·메모지 등장, 도장의 잉크 고리는 CSS 만으로 동작한다. 애니메이션은 `transform` 대신 `translate`/`scale` 개별 속성을 써서 인라인 `transform: rotate()` 와 부딪히지 않게 했다.
- 소리 규칙: 새 모드를 만들면 `music.js` 의 `MODE_MUSIC` 에 곡을 정하고, 지목(정답 말하기) 화면은 render 뒤에 `DO.music.hold('suspense')`, 결과 화면은 render 뒤에 `DO.fx.ending(이겼나)`.
  긴장도는 상황이 바뀌는 곳(라운드 시작, 남은 기회·배터리·질문이 줄 때)에서 `DO.music.intensity(0~2)`. 폰 넘기기(`DO.handOff`)는 알아서 먹먹해진다.
  배경음 크기는 곡의 `gain` 으로 오프라인 렌더에 맞춘다(기본 볼륨에서 RMS -30 ~ -32 dBFS, 효과음 최고점은 클릭 -29 ~ -23, 상황음 -25 ~ -15, 큰 순간 -10 ~ -3).
  곡이나 악기를 고치면 `DO.music.render` / `DO.audio.renderSfx` 로 최고점·RMS 를 다시 재서 깨짐(0 dB 근처)이 없는지 볼 것. 렌더 시간도 볼 것(12초 곡이 3초 넘게 걸리면 폰에서 버거울 수 있다 — 음마다 필터를 만드는 악기를 줄일 것).
- `alert()` 는 쓰지 말고 `DO.toast()`. `confirm()` 은 되돌릴 수 없는 일(기록 삭제, 홈으로)에만.
- `body` 는 `overflow-x: clip` — 애니메이션이 잠깐 화면 밖으로 나가도 폰에서 옆으로 밀리지 않는다. 진짜로 넘치는 레이아웃은 잘려서 안 보이므로 `tools/sim.js` 의 가로 넘침 검사로 잡는다.
- 지나온 테마: 다크 노와르 → 빈티지 사건 파일(갈색 잉크·오프셋 그림자) → 지금. 네온 사이버 / 파스텔 팝 / 미니멀 모노는 검토 후 폐기했다.

## 온보딩 규칙
- 모드마다 `guide.js`의 GUIDES 에 tagline / goal / steps(제목+설명+예시 이미지) / example(구체 상황) / tips 를 쓴다. 홈 카드와 사건 선택 화면의 배지는 meta 에서 나온다.
- 설명은 반드시 시트로 띄운다(`#root` 를 갈아끼우지 말 것). 게임 중 ❓ 를 눌러도 상태가 유지되어야 한다.
- 예시 화면을 다시 찍을 때: 브라우저를 375px 모바일로 맞추고 `img/guide/` 에 저장한 뒤 PIL 로 아래 여백을 잘라 폭 480 으로 줄인다.

## 모드별 메모
- **용의자 접기**: 손가락 5개. 2라운드마다 단서 1장. 거짓말 판정은 "선언 ≠ 사실"(해당되는데 안 접음, 해당 안 되는데 접음 둘 다). 들통나면 -2, 지목 실패 -1. 범인은 항상 플레이어 중에 포함.
- **이마 게임**: 역할 = 범인 1, 목격자 1, (4명 이상) 공범 1, 나머지 용의자. 역할+용의자 둘 다 맞혀야 성공. 틀리면 질문 수 +3. 8라운드 제한. 조건 질문은 앱이 traits 보고 자동 답변.
- **이마 접기**: 자기 용의자는 본인만 모름(남들은 공개 단계에서 이름+프로필을 봄). 라운드마다 조건 1개, 각자 "나는 해당할까"를 찍음 → 해당하면 -1, 찍기 틀리면 추가 -1. 2라운드마다 단서. 6라운드(조건 수가 더 적으면 그만큼) 뒤 비밀 답변(내 정체 +3, 범인 +2) + 남은 손가락 = 점수. 인원은 3~(용의자 수-1)명 — 소거법으로 바로 알 수 없게.
- **알리바이 깨기**: 사건에서는 용의자 이름·범인·현장 이름·category 만 빌리고, 타임라인은 엔진이 새로 만든다(씨앗 = `alibi:<caseId>:<난이도>:<판 번호>:<시도>`).
  세계: 장소 5곳(0번 = 현장, 나머지는 category 별 풀 `POOLS`)이 고리 지도(+지름길 0~1개)로 이어져 있고 시간 칸은 5개(10분 간격, 범행 시각은 사건 소개의 "N시"). 한 칸에 제자리 또는 이어진 곳 한 칸.
  범인만 진술이 거짓(현장에 있던 칸을 숨기되 말이 되는 동선으로, 현장에 갔다는 말은 아예 안 함). 제약은 증언(saw/notsaw/alone — 말한 사람이 범인이면 무시)과 증거(count=CCTV, flow=문 센서, at=출입 기록 — 항상 사실).
  검증기: "i 가 거짓말쟁이"라 가정하고 i 의 동선만 자유(범행 시각엔 현장)로 두어 모든 제약을 만족하는 동선이 있으면 후보. 후보가 범인 하나뿐이어야 채택.
  난이도는 "한 명을 지우는 데 필요한 최소 제약 수(core)"로 잰다 — 입문: 4명·전부 1장, 보통: 5명·2장 조합이 필요, 어려움: 6명·대놓고 틀린 카드 없음·증언은 절반만·증거 3장 이상 필수, 전설: 어려움 + 범행 시각 숨김.
  전설(level 3): `p.hidden`, 시각 후보 `p.window`(연속 3칸, 가운데 칸이 사건 소개의 "N시"). 후보는 (용의자, 시각) 쌍이고 `solvePairs` 로 정답 쌍 하나만 남는지 확인한다. "범행 시각의 현장에는 범인 혼자" 규칙 때문에 결백한 사람이 현장에 있던 칸은 범행 시각이 될 수 없다. 틀린 시각마다 `p.timeCores`(그 시각을 지우는 제약 묶음 + 그 시각 현장에 있던 사람)를 만들어 힌트·해설에 쓴다. 화면에서는 시간 머리에 "후보", 지목할 때 시각 칩도 고른다. 사람은 맞고 시각이 틀리면 오판 1회 + 그 시각 제외. 힌트는 시각부터. 증거는 탐욕 선택(입문 = 가장 많이 지우는 카드, 어려움 = 가장 조금 지우는 카드) 후 불필요한 카드를 빼고 무해한 카드 1~2장을 섞는다.
  화면: 진술표(칸 = 장소 색 + 그림) → 장소 범례 → 대조 창(카드를 누르면 진술표로 센 숫자와 비교해 ✅/⚠️ 만 알려 줌, 누가 거짓인지는 안 알려 줌) → 증거 카드 가로 줄 → 지도(시간 칩으로 진술상 위치 확인). 보드는 한 번 만들고 `update()` 로 클래스만 바꾼다(카드 줄 스크롤 유지).
  100점 시작, 힌트 -15(엔진의 core 로 한 명의 결백을 증명), 오판 -30, 기회 2번. 결과: 도장 + 재연(진짜 동선을 지도에서 1.2초 간격 재생) + 전원 해설. 최고 기록 `do:alibi:best:<caseId>:<level>`, 판 번호 `do:alibi:v:<caseId>`, 난이도 `do:alibi:level`.
- **명탐정의 길**(career.js + investigate.js): 혼자 하는 모험. `CHAPTERS` = 7장 25사건(사건마다 한 번씩, 장마다 마지막이 보스 👑). 사건 = { c: 사건 id, lv 0~3, boss }.
  6장 '두 번째 그림자' = 놀이공원·지하철역·PC방·농구 대회(case-018~021). 7장 '그림자의 수집품' = 박물관·영화관·수족관·야시장(case-022~025). 사건 파일이 없는 단계는 불러올 때 빠진다(빈 장도 빠짐).
  앞 사건을 깨야 다음 사건, 앞 장 보스를 깨야 다음 장. 장 이야기(story)와 보스를 잡으면 나오는 '그림자의 검은 카드'(clear).
  사건 진행 = 현장 수사(`DO.investigate`). 사건 데이터에서 바로 만든다:
    진술 = 조건 주제에 대한 주장 `claims(s, tag) = traits.includes(tag) !== lies.includes(tag)` 를 "○○한 사람, 그건 저예요 / 그건 제가 아니에요" 로 말한다.
    처음 대화(알리바이)는 모두 딱 2마디로 겉보기가 같다: 범인 = 폭로 가능한 거짓말 주제(lieTags, 하나뿐이면 + 사실 1), 나머지 = 단서 주제 1 + 자기 일 1. 첫 인사는 opener, 말풍선 아래 .vn-memo 에 방금 한 말의 plain 문장(✔/✘). 단서를 보여 주면 그 주제에 대한 주장을 하나 더 말한다.
    장소 = scene.spots(4~5곳, SLOTS 위치)에 단서 3장과 잡동사니를 씨앗(`inv:<caseId>:<variant>`, variant = 도전 횟수)으로 숨긴다.
    정답 = 범인 + 거짓말 주제 T 의 진술 + exposes === T 인 단서. 틀리면 신뢰 ❤️ -1(0 이면 실패). 보스는 lieTags 두 개를 다 찔러야 한다(첫 번째 뒤 '반격').
    난이도(LEVELS): 조사 횟수 ∞/16/13/11(보스 +2), 단서의 "관련 이야기" 표시는 0~1 만. 조수 콩이 힌트 = 다음에 볼 곳/들을 사람/수첩 주제(별 -1, 무료 횟수는 능력).
    별 = min(3, 남은 신뢰) - 유료 힌트(최소 1). 연출: 레터박스·카메라 이동·타자 내레이션·용의자 등장, 조사 시 카메라 확대 + 돋보기, 단서 클로즈업, 대화는 비주얼 노벨(흐린 배경 + 얼굴 + 말풍선),
    "이의 있음!" 터짐 + 흰 번쩍임 + 거짓말에 줄 + 증거 쾅 + 범인 흔들림, 자백은 범인의 비밀 프로필을 1인칭·말투로 바꿔서(받침 ㅆ + 다. → 어요.).
    표정: 쉬운 난이도(lv.related)에서 범인의 거짓말 주제 단서를 보여 주면 'nervous', 헛짚으면 결백한 사람 'angry'·범인 'smug', 이의 있음 'shock', 보스 반격 'smug', 자백·검거 'sad'.
    말: 대화는 그 사람 말투(speech.js)로 한 줄씩, 수첩·추리 화면은 꾸밈 없는 짧은 문장(✔ 초록 / ✘ 빨강 줄). 헛짚으면 억울한 한마디도 말투대로.
    소리: 배경마다 곡(THEME_MUSIC — 낮 학교·동네·체육관 march, 박물관·결혼식·도서관 waltz, 수족관·수영장 aqua, 시장·명절 market, 영화관·밤 가게·밤 지하철 mystery, 온라인 cyber 등),
    추리 화면 suspense, "이의 있음!"·보스 반격 pursuit(새 곡), 자백 confess(빗속 피아노), 결과 victory/defeat. 긴장도 = 보스 1단계부터, 신뢰를 잃거나 조사 3번 이하면 올라감.
    전용 효과음: caseOpen/bossOpen(제목), zoom(조사 카메라), clue(단서 획득), miss(헛짚음), objection(오케스트라 히트), slam(증거 쾅), counter(보스 반격), confess(자백). 용의자 등장은 coin 을 한 명씩.
  경험치 = (40 + 30×난이도 + 보스 60) × 별 계수(★1 0.6 / ★2 0.8 / ★3 1.0) × 명성. 다시 깨면 별이 오른 만큼(최소 15%), 실패 10. 레벨 L→L+1 에 100+60(L-1), 최고 15. 칭호 RANKS.
  능력(PERKS, 레벨마다 포인트 1, 언제든 되돌리기): 부지런한 발(조사 +3/랭크), 돋보기(단서 장소 반짝임), 직감(결백한 사람 1명 ✅), 침착함(신뢰 +1/랭크), 콩이 훈련(무료 힌트), 명성(경험치 +15%/랭크).
  오늘의 의뢰: 날짜로 만든 생성 사건 3건(제목이 겹치지 않게 소금을 바꿈), 난이도 = 레벨에 맞춰. 하나에 하루 한 번 보상. 저장 `do:career`(load() 에서 모양 검사).
  사건 랭크 ranks{stageId: 최고 랭크}(지도·도감에 표시). 오늘의 의뢰 연속 streak{last, n, best}: 어제·오늘 해결했으면 이어짐, 의뢰 경험치 +10%/일(최대 +50%), 7칸 도장판.
  업적 ACHIEVEMENTS 20개(S 랭크·에이스 탐정·사흘 연속·일주일 탐정 추가)(check(D, {cleared,total,stars3,level,chaptersDone,chapters})) — 보상 화면과 탐정증을 열 때 unlockAch() 로 확인, `ach{id:날짜}`. 통계 `stats`(wins perfect noHint clutch boss quests fails comeback).
  탐정증에 업적 배지(최근 8개). 🎨 탐정증 꾸미기(deco{card, stamp, title, face, motto}): 카드 색 CARD_THEMES 8가지·도장 STAMPS 는 레벨·업적으로 열림, 칭호 = 계급 + 딴 업적 이름, 얼굴 6가지(씨앗 career:이름:n), 한마디 24자. 🗂 범인 도감: 해결한 사건의 범인 얼굴('sad')·별, 누르면 사건 기록과 다시 하기. 보스를 처음 잡으면 장 클리어 영상(.chapter-clear, 누르면 닫힘).
  검사: 손으로 쓴 17사건 + 생성 사건 40개 모두 장면이 만들어지고 폭로 가능한 거짓말이 2개씩 있음(보스 가능)을 브라우저에서 확인. 이전 방식(알리바이 표·방탈출)은 사용자 피드백("글씨를 나열한 표 같다, 어렵다")으로 바꿨다.
  alibi.js / escape.js 의 ctx.preset 통로는 그대로 남아 있다(지금은 안 씀).
- **AI 심문**: 질문 예산은 소개 화면에서 10/15/20 선택(`localStorage(do:budget)`에 기억). 단서 열기도 1 소모. 응답은 SSE 스트리밍(`stream: true`, `content_block_delta` 의 `text_delta` 를 이어 붙임, `message_delta.stop_reason === 'refusal'` 이면 묵비 문구). 진행 중인 판은 `do:ai:<caseId>` 에 자동 저장되어 소개 화면에서 이어서 할 수 있고, 끝난 판은 `do:ai:done:<caseId>` 에 남아 "지난 심문 기록 보기"로 본다. API 키는 `localStorage(do:apiKey)`에만 저장, 브라우저에서 `api.anthropic.com` 직접 호출(`anthropic-dangerous-direct-browser-access` 헤더). 기본 모델 `claude-opus-5-5`, `effort: low`. Opus/Sonnet엔 `fallbacks: "default"`. 프롬프트는 `buildSystem()` 한 곳에서만 만든다 — 설정 유출 금지, 범인은 체크리스트 기준으로 일관된 거짓말, 비범인은 솔직.
- **일일 사건**: `generateCase(seed)`는 순수 함수(mulberry32). 재료는 `SETTINGS/ROLES/PLACES/EXTRAS` 배열 — 여기에 항목만 추가하면 사건 다양성이 늘어난다. 오늘 씨앗 = `hash('daily:' + YYYY-MM-DD)`.
- **방탈출**: 비밀 정보 없는 협동 모드(폰 하나를 같이 봄). 방 배치 씨앗 = `hash('escape:' + case.id)`. 뒤질 곳 = 용의자 수(진술서) + 단서 2 + 자물쇠 힌트 1 + 잡동사니 2 + 잠긴 상자 1.
  장소 이름은 사건의 `scene.spots` 를 먼저 쓰고 모자라면 공용 풀(`SPOT_POOL`)로 채운다. 생성 사건은 `daily.js` 의 `SCENE_SPOTS[place]` 에서 온다.
  진술서는 조건마다 "그렇다/아니다" — `claims(s, tag) = traits.includes(tag) !== lies.includes(tag)` 로 계산하므로 범인만 거짓이 섞인다.
  잠긴 상자에는 폭로 단서 중 마지막 것. 번호 = 앞 조건 3개에 "그렇다"고 진술한 사람 수(자릿수 = 조건 수, 최대 3). 배터리(쉬움 20/보통 15/어려움 12): 뒤지기 1, 자물쇠 시도 1, 단서 대조 2(한 번만).
  역할 나누기(2~4명, 선택): `nameEntry` 로 이름을 받고 잠긴 상자를 뺀 장소를 순서대로 `owner = i % 인원` 으로 배정. 남의 담당 장소를 누르면 `handOff` 가림막이 먼저 뜬다. 방 화면 위 배지에 사람별 남은 곳, 결과 화면에 사람별 뒤진 곳 수. 색은 `.owner-0~3`(style.css).

## 테스트
- 문법: `node --check js/**/*.js`
- 손으로 쓴 사건: `node tools/check-cases.js` — 범인 존재, 거짓말 태그↔조건 일치, 알리바이 장소 단독 점유(증인 1명), 거짓말마다 폭로 단서 존재, 방탈출 자물쇠 번호 출력. 사건을 추가·수정하면 돌릴 것.
- 알리바이 엔진: `node tools/check-alibi.js 5` — 사건 17 × 난이도 4 × 판 5 = = 340개(전설 포함)에서 유일해(후보 = 범인 1명, 전설은 (누가, 언제) 쌍 1개), 증거 전부 사실, 결백한 사람의 진술·증언 전부 사실, 범인 동선의 지도 정합성, 결정성, 해설 근거의 유효성을 확인(오류 0). 난이도 조건 충족률과 깊이 분포도 출력한다. 엔진을 고치면 반드시 다시 돌릴 것.
- 생성기 불변 조건(범인 포함, 태그↔조건 일치, 알리바이 장소 단독 점유, 결정성)을 검사하는 스크립트를 node로 돌려 확인했음(500 씨앗 통과). 생성기 재료를 바꾸면 같은 검사를 다시 할 것.
- 자동 플레이 시뮬레이션: 앱을 열고 콘솔에서 `tools/sim.js` 를 주입한 뒤 `SIM.run({ games: 20, steps: 400, seed: 7 })` (모드 지정은 `modes: ['alibi']`, 저장값 망가뜨리기는 `junk: true`). 진행은 `SIM.progress`, 결과는 `SIM.report`.
  무작위로 버튼·입력을 눌러 판을 끝까지 진행하며 JS 오류, 화면 글자의 undefined/NaN/null/[object], 가로 넘침, 막다른 화면, 꽃가루·쪽지 누수를 모은다. AI 심문은 가짜 SSE(가끔 529/401/거절) 로 돈다.
  브라우저 패널이 숨겨져 있으면 타이머가 느려지므로 `tabs_select` 로 앞으로 가져온 뒤 돌린다. 한 번에 다 기다리지 말고 시작만 해 두고 `SIM.progress` 를 확인할 것(알리바이 깨기는 판당 수 초).
  저장값 검사: `store.get(k, 기본값)` 은 기본값과 종류가 다른 값을 버린다. 기본값을 null 로 읽는 곳은 직접 모양을 검사할 것(AI 심문의 `loadSaved`/`loadDone` 참고).
- 브라우저: 7개 모드 전부 localhost:8765 에서 한 판씩 눌러 확인함. 알리바이 깨기는 대조·힌트·오판·검거·실패·재연·새 타임라인·일일 사건, 전설의 시각 오판·시각 힌트·시각 해설까지 확인. 소리는 실제 입력으로 깨운 뒤 분위기 전환(홈→사건 선택→게임→지목→되돌아감→결과→홈)·설정 팝업·duck 을 확인했고, 오프라인 렌더로 크기·깨짐·NaN 을 쟀다. 실제로 귀로 듣는 확인은 아직 못 함. AI 심문은 `fetch` 를 가짜 SSE 스트림으로 바꿔 스트리밍 파서·저장·이어하기·기록까지 확인했고, 실제 Anthropic 서버 호출만 키가 없어 미확인.

## 다음 할 일
- [ ] 명탐정의 길: 실제로 해 본 사람의 체감 난이도 확인. 8장 이후(새 사건이 늘면 장 추가).
- [ ] 알리바이 깨기: 공범 변형(거짓말쟁이 2명) 검토. 검증기의 후보를 용의자 쌍으로 넓혀야 한다.
- [ ] 알리바이 깨기: 사건의 프로필 문장과 타임라인이 따로 논다. 사건 데이터에 장소·시간 정보를 넣어 연결하는 방안 검토.
- [ ] 사건 더 작성 (`data/cases/`) — 아직 없는 배경: 동물원, 미용실, 버스, 해변 등(배경 그림도 THEME_RULES·ART 에 추가). 자물쇠 번호가 겹치지 않게 조건 순서를 조정할 것(check-cases 출력 확인)
- [x] 여러 기기에서 기록 이어 하기 — Appwrite 계정 로그인으로 해결(docs/appwrite-설정.md). 로그인은 선택이고 file:// 단독 실행도 그대로 된다.
- [ ] 여러 폰 모드: 코드(js/room.js, fold-online.js)는 있음. **콘솔에 rooms·seats 표를 만들고 account-config 의 rooms: true 로 켠 뒤 두 기기로 시험**해야 한다(docs/appwrite-설정.md). Realtime 채널 이름(databases.… / tablesdb.…)은 실제로 이벤트가 오는지 보고 맞출 것. 그 다음 이마 게임·이마 접기도 온라인 규칙 추가.
