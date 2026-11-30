// 용의자 말투: 조건 문장("사건 당일 도서관에 간 사람 접어")을 짧은 1인칭 대답("도서관에 갔어요" / "도서관에 안 갔어요")으로 바꾸고,
// 이름 속 낱말(초등학생·할머니·선생님·아저씨…)로 고른 성격(PERSONAS)에 맞춰 앞뒤에 한마디를 붙인다.
//
//  DO.speech.core(clause, yes)  → "도서관에 갔어요." (해요체, 꾸밈 없음)
//  DO.speech.plain(C, clause, yes) → core + 사건의 주 시각을 "그때"로 줄임 (수첩·추리 화면), DO.speech.timeOf(C) → 그 주 시각
//  DO.speech.of(C, s)           → 말투 도우미 { persona, say(tag문장, yes, key), opener(), unknown(), again(), angry(), level }
//  clause = 조건 문장에서 "사람 접어"를 뗀 것. 모르는 꼴이면 "「…」 사람이요? 네, 저예요." 로 물러선다.
//  사람 이름 끝맺음은 \b 대신 $ (한글).
(() => {
  const hash = s => DO.hashString(String(s));
  const jong = ch => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : 0; };

  // ---------- 1. 조건 → 1인칭 문장 ----------
  // 마지막 낱말(관형형) → [그렇다, 아니다]. 꼴이 불규칙한 것만 적고 나머지는 아래 규칙으로.
  const WORD = {
    간: ['갔어요', '안 갔어요'], 들어간: ['들어갔어요', '안 들어갔어요'], 지나간: ['지나갔어요', '안 지나갔어요'], 갔던: ['갔어요', '안 갔어요'],
    다녀온: ['다녀왔어요', '안 다녀왔어요'], 온: ['왔어요', '오지 않았어요'], 낸: ['냈어요', '안 냈어요'],
    들은: ['들었어요', '못 들었어요'], 본: ['봤어요', '못 봤어요'], 알아챈: ['알아챘어요', '알아채지 못했어요'], 다닌: ['다녔어요', '다니지 않았어요'],
    지나다닌: ['지나다녔어요', '안 지나다녔어요'], 묻은: ['묻었어요', '안 묻었어요'], 젖은: ['젖었어요', '안 젖었어요'], 튄: ['튀었어요', '안 튀었어요'],
    연: ['열었어요', '안 열었어요'], 찍은: ['찍었어요', '안 찍었어요'], 먹은: ['먹었어요', '안 먹었어요'], 마신: ['마셨어요', '안 마셨어요'],
    만진: ['만졌어요', '안 만졌어요'], 탄: ['탔어요', '안 탔어요'], 쓴: ['썼어요', '안 썼어요'], 입은: ['입었어요', '안 입었어요'],
    올린: ['올렸어요', '안 올렸어요'], 그린: ['그렸어요', '안 그렸어요'], 만든: ['만들었어요', '안 만들었어요'], 부른: ['불렀어요', '안 불렀어요'],
    도운: ['도왔어요', '안 도왔어요'], 기다린: ['기다렸어요', '안 기다렸어요'], 비운: ['비웠어요', '안 비웠어요'], 받은: ['받았어요', '안 받았어요'],
    가진: ['갖고 있어요', '갖고 있지 않아요'], 아는: ['알아요', '몰라요'], 느끼는: ['느껴요', '안 느껴요'], 나는: ['나요', '안 나요'],
    모으는: ['모아요', '안 모아요'], 뛰는: ['뛰어요', '안 뛰어요'], 필요한: ['필요해요', '필요 없어요'],
    아쉬웠던: ['아쉬웠어요', '안 아쉬웠어요'], 싫은: ['싫어요', '안 싫어요'], 좋아하는: ['좋아해요', '안 좋아해요'],
  };
  const tidy = s => s.replace(/\s+/g, ' ').trim();
  function core(clause, yes) {
    const c = tidy(String(clause || '').replace(/\s*접어\s*$/, '').replace(/\s*사람$/, ''));
    const k = yes ? 0 : 1;
    let m;
    const done = s => tidy(s) + '.';
    // 여러 낱말로 된 끝맺음부터
    if ((m = c.match(/^(.*)적 있는$/))) return done(m[1] + (yes ? '적 있어요' : '적 없어요'));
    if ((m = c.match(/^(.*다고) 말한$/))) return done(m[1] + (yes ? ' 말했어요' : ' 말한 적 없어요'));
    if ((m = c.match(/^(.*고 싶어) 한$/))) return done(m[1] + (yes ? ' 했어요' : ' 한 적 없어요'));
    if ((m = c.match(/^(.*고 싶)었던$/))) return done(m[1] + (yes ? '었어요' : '지 않았어요'));
    if ((m = c.match(/^(.*줄) 아는$/))) return done(m[1] + (yes ? ' 알아요' : ' 몰라요'));
    if ((m = c.match(/^(.*)지 않은$/))) {   // "10시에 접속하지 않은" → 그렇다 = 안 했다
      const stem = m[1];
      return done(yes ? `${stem}지 않았어요` : /하$/.test(stem) ? stem.replace(/하$/, '했어요') : `${stem}었어요`);
    }
    if ((m = c.match(/^(.*?)(아직 )?안 (\S+)$/)) && WORD[m[3]]) {   // "아직 안 낸", "밥을 안 먹은"
      const [past] = WORD[m[3]];
      return done(yes ? `${m[1]}${m[2] || ''}안 ${past}` : `${m[1]}${m[2] ? '벌써 ' : ''}${past}`);
    }
    // 있던 / 있는: "~에 있던" = 있었다/없었다, "서 있던·하고 있던" = 있었다/있지 않았다
    if ((m = c.match(/^(.*?)(\S+) 있(던|는)$/))) {
      const [, pre, prev, t] = m;
      const where = /(에|에서|이|가)$/.test(prev) || prev === '수';   // 장소에 있다 / ~이 있다 / ~할 수 있다 → 없다
      const past = t === '던';
      const yesW = past ? '있었어요' : '있어요';
      const noW = where ? (past ? '없었어요' : '없어요') : (past ? '있지 않았어요' : '있지 않아요');
      return done(`${pre}${prev} ${yes ? yesW : noW}`);
    }
    if ((m = c.match(/^(.*?)있(던|는)$/))) return done(m[1] + (yes ? (m[2] === '던' ? '있었어요' : '있어요') : (m[2] === '던' ? '없었어요' : '없어요')));
    const sp = c.lastIndexOf(' ');
    const pre = sp < 0 ? '' : c.slice(0, sp + 1), w = sp < 0 ? c : c.slice(sp + 1);
    if (WORD[w]) return done(pre + WORD[w][k]);
    // 규칙: ~하던 → ~하고 있었어요, ~한 → ~했어요, ~하는 → ~해요, ~인 → ~이에요
    if ((m = w.match(/^(.+)던$/))) return done(pre + (yes ? `${m[1]}고 있었어요` : `${m[1]}고 있지 않았어요`));
    if ((m = w.match(/^(.*)한$/))) return done(pre + (m[1] ? (yes ? `${m[1]}했어요` : `${m[1]} 안 했어요`) : (yes ? '했어요' : '안 했어요')));
    if ((m = w.match(/^(.*)하는$/))) return done(pre + (m[1] ? (yes ? `${m[1]}해요` : `${m[1]} 안 해요`) : (yes ? '해요' : '안 해요')));
    if ((m = w.match(/^(.+)인$/))) { const n = m[1]; return done(pre + (yes ? `${n}${jong(n[n.length - 1]) ? '이에요' : '예요'}` : `${n} 아니에요`)); }
    return null;   // 모르는 꼴
  }

  // 사건의 주 시각: 조건 문장들 앞에 가장 많이 붙은 시각 말("11시쯤", "월요일 아침 7시 반에"). 두 번 이상 나와야 인정.
  // 대사에서는 이 말을 "그때"로 줄인다 (사건 소개에 시각이 나오므로). 다른 시각("1시 50분에")은 그대로 둔다.
  const TIME_RE = /^((?:[월화수목금토일]요일 )?(?:(?:아침|오전|오후|저녁|밤|새벽|방과 후) )?(?:\d+시(?: 반| \d+분)?(?:쯤|에)|점심시간에|하프타임에)) /;
  function timeOf(C) {
    const n = {};
    for (const c of (C && C.conditions) || []) { const m = c.text.match(TIME_RE); if (m) n[m[1]] = (n[m[1]] || 0) + 1; }
    const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    return best && best[1] >= 2 ? best[0] : null;
  }
  const shorten = (text, time) => (time && text.startsWith(time + ' ') ? '그때 ' + text.slice(time.length + 1) : text);
  // 수첩·추리 화면에 쓰는 꾸밈 없는 문장
  function plain(C, clause, yes, time = timeOf(C)) {
    const body = core(clause, yes);
    return body ? shorten(body, time) : `"${clause} 사람"${yes ? ' — 저예요.' : ' — 저는 아니에요.'}`;
  }

  // ---------- 2. 말투 ----------
  // lvl: 'yo'(해요체) | 'ban'(반말). yes/no = 앞에 붙는 한마디, tail = 가끔 뒤에.
  const PERSONAS = {
    kid: { lvl: 'ban', yes: ['응! ', '맞아, ', ''], no: ['아니야! ', '아닌데? ', ''], tail: ['', '', ' 진짜야!'],
      open: ['왜? 나 바빠!', '나 아무것도 안 했어!'], unknown: '이게 뭐야? 몰라!', again: '또 왜~?', angry: '나 아니라니까! 억울해!' },
    teen: { lvl: 'yo', yes: ['네, ', '아 네, ', ''], no: ['아뇨, ', '에이, ', ''], tail: ['', '', ' 왜요?'],
      open: ['무슨 일이에요?', '저요? 왜요?'], unknown: '처음 보는데요?', again: '또요?', angry: '헐, 저 아니거든요?' },
    elder: { lvl: 'ban', yes: ['그려, ', '암, ', ''], no: ['아이고, ', '에잉, ', ''], tail: ['', ' 허허.', ''],
      open: ['허허, 뭘 물어보려고?', '그래, 무슨 일이여?'], unknown: '이게 뭐여? 모르겄네.', again: '또 왔구먼.', angry: '아이고, 생사람 잡네!' },
    polite: { lvl: 'yo', yes: ['네, ', '예, ', ''], no: ['아니요, ', '아닙니다. ', ''], tail: ['', '', ''],
      open: ['네, 무엇이든 물어보세요.', '도움이 된다면요.'], unknown: '처음 보는 물건이에요.', again: '네, 또 무슨 일이세요?', angry: '말도 안 돼요. 오해예요.' },
    gruff: { lvl: 'yo', yes: ['어, ', '그래요. ', ''], no: ['허, ', '참나, ', ''], tail: ['', ' 됐죠?', ''],
      open: ['빨리 물어봐요.', '나 바쁜 사람이에요.'], unknown: '그게 나랑 뭔 상관이에요?', again: '또 뭐요?', angry: '이 양반이 생사람 잡네!' },
    nervous: { lvl: 'yo', yes: ['어… 네, ', '그, 그건… ', ''], no: ['아, 아뇨! ', '저, 저는… ', ''], tail: ['', '…', ''],
      open: ['저, 저요…?', '어… 무슨 일이죠?'], unknown: '모, 모르는 거예요!', again: '또, 또요…?', angry: '저, 정말 아니에요…!' },
    bright: { lvl: 'yo', yes: ['네! ', '맞아요~ ', ''], no: ['에이~ ', '아니요~ ', ''], tail: ['', ' 히히.', ''],
      open: ['안녕하세요! 저요?', '네네, 물어보세요!'], unknown: '음~ 처음 봐요!', again: '또 오셨네요!', angry: '에이, 저 아니에요! 섭섭해요.' },
    cool: { lvl: 'yo', yes: ['', '네. ', '그런데요? '], no: ['', '글쎄요. ', '아뇨. '], tail: ['', ' 그게 왜요?', ''],
      open: ['…뭔데요.', '짧게 해 주세요.'], unknown: '모르는데요.', again: '…또요?', angry: '번지수 잘못 찾으셨네요.' },
  };
  const RULES = [
    [/초등|어린이|꼬마|유치원|막내|동생$|사촌 동생|손자|손녀|아기$/, ['kid']],
    [/할머니|할아버지|어르신|노인|할매|할배/, ['elder']],
    [/아저씨|사장|경비|기사|코치|감독|상인|가판대|포장마차|주인|삼촌|아빠|라이더|택배/, ['gruff', 'gruff', 'cool']],
    [/선생님|큐레이터|간호사|의사|인턴|직원|사서|매니저|실장|팀장|승무원|역무원|해설|안내|원장|관장|교수|약사|플래너|가이드|조교|강사|봉사자|공무원|회사원/, ['polite', 'polite', 'nervous', 'bright']],
    [/중학생|고등학생|대학생|학생|부장|부원|반장|동아리|덕후|알바|수험생|재수생|고3|선배|후배|부$|팬$|회장|총무/, ['teen', 'bright', 'cool', 'nervous']],
  ];
  function personaOf(C, s) {
    const h = hash(`speech:${C && C.id}:${s.id}`);
    for (const [re, list] of RULES) if (re.test(s.name)) return list[h % list.length];
    return ['teen', 'bright', 'cool', 'nervous', 'polite'][h % 5];
  }
  // 해요체 → 반말
  const ban = t => t.replace(/아니에요\./g, '아니야.').replace(/이에요\./g, '이야.').replace(/예요\./g, '야.').replace(/요\./g, '.');

  function of(C, s) {
    const id = personaOf(C, s), P = PERSONAS[id], time = timeOf(C);
    const lv = t => (P.lvl === 'ban' ? ban(t) : t);
    const pick = (arr, key) => arr[hash(`${s.id}:${key}`) % arr.length];
    return {
      persona: id,
      // clause → 말투가 붙은 짧은 대답. key 는 같은 말이 늘 같게 나오도록.
      say(clause, yes, key = clause) {
        const raw = core(clause, yes);
        if (!raw) return lv(`"${clause} 사람"이요? ${yes ? '네, 저예요.' : '저는 아니에요.'}`);
        const body = shorten(raw, time);
        const pre = pick(yes ? P.yes : P.no, key + yes);
        const tail = pick(P.tail, key + 'tail');
        const said = lv(pre + body);
        return tail.startsWith('…') ? said.replace(/\.$/, '') + tail : said + tail;
      },
      opener: () => pick(P.open, 'open'),
      unknown: () => P.unknown,
      again: () => P.again,
      angry: () => P.angry,
    };
  }

  DO.speech = { core, plain, timeOf, of, personaOf, PERSONAS };
})();
