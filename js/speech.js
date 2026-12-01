// 용의자 말투: 조건 문장("사건 당일 도서관에 간 사람 접어")을 짧은 1인칭 대답("도서관에 갔어요" / "도서관에 안 갔어요")으로 바꾸고,
// 이름으로 고른 성격(PERSONAS 15가지)에 맞춰 문장 짜임·끝맺음·첫마디를 바꿔 말한다. 원칙: 한 줄, 짧게(22자쯤), 그렇다/아니다가 바로 보이게.
//
//  DO.speech.core(clause, yes)  → "도서관에 갔어요." (해요체, 꾸밈 없음)
//  DO.speech.plain(C, clause, yes) → core + 사건의 주 시각을 "그때"로 줄임 (수첩·추리 화면), DO.speech.timeOf(C) → 그 주 시각
//  DO.speech.of(C, s, salt)     → 말투 도우미 { persona, say(clause, yes, key), sayParts(…) → {lead, body, topic}, react(clause, yes, key)(단서를 본 반응: "이거요?" + say),
//                                  opener(), unknown(), again(), angry(), miss()(헛짚였을 때 한 줄), brush()(성격과 무관한 시큰둥한 한 줄) }
//    salt(도전 횟수)가 바뀌면 고르는 꼴이 바뀐다. 한 판 안에서는 (salt, 용의자, key)가 같으면 늘 같은 말.
//  짜임: parse() 가 문장을 [그때] + 대상(obj) + 서술어(verb)로 나누고, endings() 가 서술어 끝을 -어요/-죠/-는데요/-거든요/반말/-습니다/-음/-네 로 바꾼다.
//    A 그대로 "그때 도서관에 안 갔어요."  B 시각 뺌 "도서관에 안 갔어요."  T 되묻기 "도서관이요? 안 갔어요."
//    C 대조(아니다만) "도서관엔 안 갔어요."  V 뒤집기 "안 갔어요, 도서관에."  — 나눌 수 없는 꼴이면 A/B 만 쓴다(깨진 말을 만들지 않는다).
//  성격은 이름·사건·용의자 id 로만 정한다(traits/lies/범인 여부는 보지 않는다 — 말투로 범인이 드러나면 안 된다). 한 사건 안에서는 되도록 겹치지 않게 나눈다.
//  clause = 조건 문장에서 "사람 접어"를 뗀 것. 모르는 꼴이면 "「…」 사람이요? 네, 저예요." 로 물러선다.
//  사람 이름 끝맺음은 \b 대신 $ (한글). 고치면 전 사건 × 성격 × salt 로 null·깨진 말·길이를 node 로 검사할 것.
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
    if ((m = c.match(/^(.*?)안 (\S+고) 있던$/))) return done(yes ? `${m[1]}안 ${m[2]} 있었어요` : `${m[1]}${m[2]} 있었어요`);   // "안 자고 있던" (이중 부정 피하기)
    // 있던 / 있는: "~에 있던" = 있었다/없었다, "서 있던·하고 있던" = 있었다/있지 않았다
    if ((m = c.match(/^(.*?)(\S+) 있(던|는)$/))) {
      const [, pre, prev, t] = m;
      const where = /(에|에서|이|가)$/.test(prev) || prev === '수';   // 장소에 있다 / ~이 있다 / ~할 수 있다 → 없다
      const past = t === '던';
      const yesW = past ? '있었어요' : '있어요';
      const noW = where ? (past ? '없었어요' : '없어요') : (past ? '있지 않았어요' : '있지 않아요');
      // "보고 있던"의 아니다 = "안 보고 있었어요" ("보고 있지 않았어요"보다 짧고 쉽다). "혼자 있던"처럼 앞말이 용언이 아니면 그대로.
      if (!yes && !where && /(고|아|어|여|서)$/.test(prev) && !/에서$/.test(prev)) return done(`${pre}안 ${prev} ${yesW}`);
      if (!yes && prev === '혼자' && past) return done(`${pre}혼자가 아니었어요`);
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

  // ---------- 2. 문장 나누기와 끝맺음 ----------
  // "그때 도서관에 안 갔어요" → { time: '그때', obj: '도서관에', verb: '안 갔어요', noun: '도서관', part: '에', neg: true }
  // verb = 마지막 낱말 + 앞의 안/못 + 보조 용언 묶음("갖고 있지 않아요", "말한 적 없어요", "앉아 있었어요").
  const isParticle = (noun, p) => {
    const j = jong(noun[noun.length - 1]);
    return p === '에' || p === '에서' || ((p === '을' || p === '이') ? j > 0 : j === 0);
  };
  function parse(body) {
    const words = body.split(' ');
    let time = '';
    if (words[0] === '그때' && words.length > 1) time = words.shift();
    let i = words.length - 1;
    while (i > 0) {
      const p = words[i - 1], h = words[i];
      if (p === '안' || p === '못') i--;
      else if (/^(수|적|줄)$/.test(h)) i--;
      else if (/^(알아요|몰라요)$/.test(h) && p === '줄') i--;
      else if (/^(있|없|않|못했)/.test(h) && (/(고|지|수|적)$/.test(p) || (/[아어여서]$/.test(p) && !/에서$/.test(p) && /^있/.test(h)))) i--;
      else if (/^(했어요|한)$/.test(h) && p === '싶어') i--;
      else if (h === '싶어' && /고$/.test(p)) i--;
      else if (/^(왔어요|오지|다녔어요|다니지)$/.test(h) && /고$/.test(p)) i--;
      else break;
    }
    const verb = words.slice(i).join(' '), obj = words.slice(0, i).join(' ');
    const neg = /(^|\s)(안|못)\s|없|않|몰라|아니에요|아니었|못했/.test(verb);
    let noun = null, part = null;
    const m = obj.match(/^(.*[가-힣A-Za-z0-9])(에서|에|을|를|이|가)$/);
    if (m && isParticle(m[1], m[2])) { noun = m[1]; part = m[2]; }
    return { time, obj, verb, noun, part, neg };
  }

  // 서술어(해요체) → 여러 끝맺음. 모르는 끝이면 yo(와 반말)만 돌려준다.
  // [죠, 는데요, 거든요, 반말, 습니다, 음]
  const END = [
    ['아니에요', ['아니죠', '아닌데요', '아니거든요', '아니야', '아닙니다', '아님']],
    ['이에요', ['이죠', '인데요', '이거든요', '이야', '입니다', '임']],
    ['예요', ['죠', null, '거든요', '야', '입니다', '임']],
    ['필요해요', ['필요하죠', '필요한데요', '필요하거든요', '필요해', '필요합니다', '필요함']],
    ['해요', ['하죠', '하는데요', '하거든요', '해', '합니다', '함']],
    ['알아요', ['알죠', '아는데요', '알거든요', '알아', '압니다', null]],
    ['몰라요', ['모르죠', '모르는데요', '모르거든요', '몰라', '모릅니다', '모름']],
    ['느껴요', ['느끼죠', '느끼는데요', '느끼거든요', '느껴', '느낍니다', '느낌']],
    ['모아요', ['모으죠', '모으는데요', '모으거든요', '모아', '모읍니다', '모음']],
    ['뛰어요', ['뛰죠', '뛰는데요', '뛰거든요', '뛰어', '뜁니다', '뜀']],
    ['싫어요', ['싫죠', '싫은데요', '싫거든요', '싫어', '싫습니다', '싫음']],
    ['않아요', ['않죠', '않은데요', '않거든요', '않아', '않습니다', '않음']],
    [' 나요', [' 나죠', ' 나는데요', ' 나거든요', ' 나', ' 납니다', ' 남']],
  ];
  function endings(verb) {
    const E = { yo: verb, ban: null, jyo: null, nde: null, gd: null, hap: null, eum: null };
    const j = (stem, x) => (x ? (stem + x).trim() : null);
    const set = (stem, f) => { E.jyo = j(stem, f[0]); E.nde = j(stem, f[1]); E.gd = j(stem, f[2]); E.ban = j(stem, f[3]); E.hap = j(stem, f[4]); E.eum = j(stem, f[5]); };
    const m = verb.match(/^(.*)어요$/);
    const last = m && m[1][m[1].length - 1];
    if (m && last && (jong(last) === 20 || last === '없')) set(m[1], ['죠', '는데요', '거든요', '어', '습니다', '음']);   // 갔어요·있어요·없었어요…
    else {
      const sp = ' ' + verb;
      const hit = END.find(([k]) => sp.endsWith(k));
      if (hit) set(sp.slice(0, sp.length - hit[0].length), hit[1]);
      else if (/요$/.test(verb)) E.ban = verb.slice(0, -1);
    }
    return E;
  }
  // 끝맺음 꼴 → 실제 서술어. 없으면 null.
  const yu = t => t && t.replace(/는데요$/, '는디유').replace(/데요$/, '디유').replace(/죠$/, '쥬').replace(/요$/, '유');
  const STYLE = {
    yo: E => E.yo, jyo: E => E.jyo, nde: E => E.nde, gd: E => E.gd,
    ban: E => E.ban, ji: E => E.jyo && E.jyo.replace(/죠$/, '지'), bnde: E => E.nde && E.nde.replace(/요$/, ''), bgd: E => E.gd && E.gd.replace(/요$/, ''),
    ne: E => (E.nde && /는데요$/.test(E.nde) ? E.nde.replace(/는데요$/, '네') : null),
    hap: E => E.hap, eum: E => E.eum,
    yu: E => yu(E.yo), yujyo: E => yu(E.jyo), yunde: E => yu(E.nde),
  };

  // ---------- 3. 말투 ----------
  // lvl: yo(해요체) ban(반말) hap(하십시오체) yu(충청 말씨). ends = 끝맺음 꼴(자주 쓸수록 여러 번), structs = 짜임(A B T C V),
  // yes/no = 첫마디(절반쯤은 안 붙음, lead = 붙을 확률 %), punct = 마침표, ndeQ = "-는데요?" 로 올려 묻기도 함.
  // open(처음) unknown(모르는 단서) again(또 왔을 때) angry(헛짚였을 때) see(단서를 봤을 때) 는 12자 안팎으로 짧게.
  const PERSONAS = {
    kid: { lvl: 'ban', ends: ['ban', 'ban', 'bgd', 'bnde', 'ji'], structs: ['A', 'B', 'B', 'T', 'C'], lead: 45, punct: ['.', '!', '!'],
      yes: ['응! ', '응, ', '맞아, '], no: ['아니, ', '아닌데? ', '아니거든! '],
      open: ['왜? 나 바빠!', '나 아무것도 안 했어!', '뭐 물어볼 건데?', '나? 나 왜?', '빨리 물어봐!', '탐정이야? 우와.'],
      unknown: ['이게 뭐야? 몰라!', '처음 봐!', '내 거 아니야.', '몰라, 진짜 몰라.', '그게 뭔데?'],
      again: ['또 왜~?', '또 왔어?', '아까 다 말했잖아!', '나 놀아야 돼!', '또 물어봐?'],
      angry: ['나 아니라니까!', '억울해!', '나 아니야! 진짜야!', '엄마한테 이를 거야!', '틀렸어, 땡!'],
      see: ['어? 이거? ', '이거 뭐야? ', '우와, 단서다. '] },
    teen: { lvl: 'yo', ends: ['yo', 'yo', 'gd', 'nde', 'jyo'], structs: ['A', 'B', 'B', 'T', 'C', 'C'], lead: 40, punct: ['.'], ndeQ: true,
      yes: ['네, ', '아 네, ', '그쵸, '], no: ['아뇨, ', '에이, ', '아닌데요? '],
      open: ['무슨 일이에요?', '저요? 왜요?', '아, 그 사건이요?', '저 의심해요?', '뭐 물어보시게요?', '네? 저요?'],
      unknown: ['처음 보는데요?', '이게 뭐예요?', '제 건 아니에요.', '몰라요, 진짜로.', '저랑 상관없어요.'],
      again: ['또요?', '아직 안 끝났어요?', '아까 다 말했는데요.', '또 저예요?', '뭐가 더 있어요?'],
      angry: ['헐, 저 아니거든요?', '와, 억울해요.', '에이, 말도 안 돼요.', '저 진짜 아니에요!', '증거 다시 보세요.'],
      see: ['이거요? ', '아, 이거. ', '어, 이거요? '] },
    elder: { lvl: 'ban', ends: ['ban', 'ban', 'ji', 'ne', 'ne'], structs: ['A', 'B', 'B', 'T', 'C'], lead: 45, punct: ['.'],
      yes: ['그려, ', '암, ', '그럼, '], no: ['아녀, ', '에잉, ', '아이고, '],
      open: ['허허, 뭘 물어보려고?', '그래, 무슨 일이여?', '탐정 양반이구먼.', '어디, 물어봐.', '나한테 볼일이 있나?', '오냐, 말해 봐.'],
      unknown: ['이게 뭐여? 모르겄네.', '처음 보는 물건이여.', '내 건 아니여.', '글쎄, 모르겄어.', '눈이 침침해서 원.'],
      again: ['또 왔구먼.', '더 물을 게 있나?', '허허, 또 보네.', '아까 다 말했는디.', '그래, 또 뭐여?'],
      angry: ['아이고, 생사람 잡네!', '에잉, 틀렸어.', '늙은이를 의심하나!', '허허, 헛다리여.', '그건 아니지!'],
      see: ['어디 보자. ', '이거 말이여? ', '오호, 이거. '] },
    polite: { lvl: 'yo', ends: ['yo', 'yo', 'yo', 'jyo'], structs: ['A', 'A', 'B', 'T', 'C'], lead: 50, punct: ['.'],
      yes: ['네, ', '예, ', '맞아요, '], no: ['아니요, ', '아뇨, ', '아니에요, '],
      open: ['네, 물어보세요.', '도움이 된다면요.', '무엇이 궁금하세요?', '아는 대로 말할게요.', '네, 말씀하세요.', '수사 중이시군요.'],
      unknown: ['처음 보는 물건이에요.', '저는 잘 모르겠어요.', '제 것은 아니에요.', '본 적 없어요.', '죄송해요, 몰라요.'],
      again: ['네, 또 무슨 일이세요?', '더 궁금한 게 있으세요?', '또 오셨네요.', '네, 말씀하세요.', '빠뜨린 게 있나요?'],
      angry: ['말도 안 돼요.', '오해예요.', '그건 사실이 아니에요.', '다시 확인해 주세요.', '저는 아니에요.'],
      see: ['이것 말인가요? ', '아, 이거요. ', '잠시만요. '] },
    gruff: { lvl: 'yo', ends: ['yo', 'yo', 'nde', 'jyo', 'gd'], structs: ['B', 'B', 'A', 'C', 'T'], lead: 40, punct: ['.'],
      yes: ['어, ', '그래요, ', '맞아요, '], no: ['허, ', '참나, ', '아니, '],
      open: ['빨리 물어봐요.', '나 바쁜 사람이에요.', '뭔데요, 또.', '할 말 있으면 해요.', '오래는 못 있어요.', '뭘 알고 싶은데요?'],
      unknown: ['나랑 뭔 상관이에요?', '몰라요, 그런 거.', '처음 보는 건데.', '내 거 아니에요.', '난 모르는 일이에요.'],
      again: ['또 뭐요?', '아직도 볼일 있어요?', '바쁘다니까요.', '또 왔어요?', '이번엔 뭔데요?'],
      angry: ['생사람 잡네!', '어디서 헛소리예요?', '참나, 기가 막혀서.', '잘 좀 알아보고 와요.', '나 아니라니까요!'],
      see: ['이거요? ', '이게 뭐요? ', '흠, 이거. '] },
    nervous: { lvl: 'yo', ends: ['yo', 'yo', 'yo', 'nde'], structs: ['A', 'B', 'B', 'T', 'C'], lead: 55, punct: ['.', '.', '…'],
      yes: ['어… 네, ', '네, 네! ', '그, 그게… '], no: ['아, 아뇨! ', '아뇨, 아뇨. ', '저, 저는… '],
      open: ['저, 저요…?', '어… 무슨 일이죠?', '제, 제가 뭘요?', '아, 안녕하세요…', '저 잘못한 거 없어요…', '무, 물어보세요.'],
      unknown: ['모, 모르는 거예요!', '처, 처음 봐요.', '제 거 아니에요…', '저, 정말 몰라요.', '그게… 뭐죠?'],
      again: ['또, 또요…?', '저, 또 뭐 잘못했나요?', '아직 안 끝났어요…?', '어… 또 오셨네요.', '더, 더 있어요?'],
      angry: ['저, 정말 아니에요…!', '아, 아니에요!', '오, 오해예요.', '제가 왜요…?', '너, 너무해요.'],
      see: ['어, 이거요…? ', '이, 이건… ', '앗, 이거. '] },
    bright: { lvl: 'yo', ends: ['yo', 'yo', 'jyo', 'gd'], structs: ['A', 'B', 'B', 'T', 'T', 'C'], lead: 50, punct: ['.', '.', '!'],
      yes: ['네! ', '맞아요~ ', '그럼요! '], no: ['에이~ ', '아니요~ ', '아뇨! '],
      open: ['안녕하세요! 저요?', '네네, 물어보세요!', '오, 탐정님이다!', '뭐든 물어보세요~', '수사 중이세요? 멋져요!', '저 도울게요!'],
      unknown: ['음~ 처음 봐요!', '이게 뭐예요? 신기해요.', '제 건 아니에요~', '모르겠어요, 미안해요!', '처음 보는 거예요.'],
      again: ['또 오셨네요!', '어, 또 만났네요~', '더 궁금한 거 있어요?', '네네, 또 물어보세요!', '수사는 잘돼 가요?'],
      angry: ['에이, 저 아니에요!', '섭섭해요, 탐정님.', '앗, 그건 틀렸어요!', '저 아닌 거 알잖아요~', '땡! 다시 보세요.'],
      see: ['오, 이거요? ', '어머, 이거! ', '아~ 이거. '] },
    cool: { lvl: 'yo', ends: ['yo', 'nde', 'nde', 'jyo'], structs: ['B', 'B', 'A', 'T', 'C', 'C', 'V'], lead: 25, punct: ['.'], ndeQ: true,
      yes: ['네. ', '뭐, '], no: ['아뇨. ', '아닌데요. '],
      open: ['…뭔데요.', '짧게 해 주세요.', '물어보세요.', '할 말은 별로 없는데요.', '네. 뭐요.', '시간 없어요.'],
      unknown: ['모르는데요.', '관심 없어요.', '처음 봐요.', '제 거 아닌데요.', '글쎄요.'],
      again: ['…또요?', '아직 남았어요?', '또 뭔데요.', '끝난 줄 알았는데요.', '네, 말해요.'],
      angry: ['번지수 틀렸네요.', '저 아닌데요.', '다시 생각해 봐요.', '허술하네요.', '그게 다예요?'],
      see: ['이거요. ', '아, 이거. ', '흠. '] },
    formal: { lvl: 'hap', ends: ['hap'], structs: ['A', 'A', 'B', 'T', 'C', 'C'], lead: 50, punct: ['.'],
      yes: ['예, ', '그렇습니다. ', '맞습니다. '], no: ['아닙니다. ', '아니요, ', '아닙니다, '],
      open: ['예, 말씀하십시오.', '협조하겠습니다.', '무엇을 도와드릴까요?', '근무 중입니다만, 예.', '아는 대로 답하겠습니다.', '예, 질문하십시오.'],
      unknown: ['처음 보는 물건입니다.', '모르는 물건입니다.', '제 것이 아닙니다.', '본 적 없습니다.', '저와 무관합니다.'],
      again: ['예, 또 무슨 일입니까?', '더 확인할 게 있습니까?', '다시 오셨습니까.', '예, 말씀하십시오.', '추가 질문입니까?'],
      angry: ['사실이 아닙니다.', '오해하셨습니다.', '저는 아닙니다.', '다시 확인해 주십시오.', '근거가 틀렸습니다.'],
      see: ['이것 말입니까? ', '확인하겠습니다. ', '아, 이것. '] },
    drama: { lvl: 'yo', ends: ['yo', 'yo', 'jyo', 'gd'], structs: ['A', 'B', 'B', 'T', 'C'], lead: 55, punct: ['!', '!', '.'],
      yes: ['그럼요! ', '암요! ', '물론이죠! '], no: ['맙소사, ', '절대로요! ', '아니에요! '],
      open: ['세상에, 저를요?', '아아, 제 차례군요!', '이럴 수가, 저요?', '뭐든 물어보세요, 뭐든!', '저를 의심하다니요!', '오, 탐정님!'],
      unknown: ['맙소사, 이게 뭐죠?', '난생처음 봐요!', '제 것일 리가요!', '이런 건 몰라요!', '오, 수상한 물건이네요!'],
      again: ['또 저인가요!', '아아, 또 오셨군요!', '제가 그렇게 수상한가요!', '얼마든지 물어보세요!', '이런, 또요?'],
      angry: ['세상에, 누명이에요!', '어떻게 저를!', '억울해서 눈물이 나요!', '하늘이 알아요!', '이건 모함이에요!'],
      see: ['아니, 이건! ', '세상에, 이거요? ', '오, 이것은! '] },
    sleepy: { lvl: 'yo', ends: ['yo', 'yo', 'nde', 'nde'], structs: ['B', 'B', 'A', 'T', 'C'], lead: 40, punct: ['.', '…', '…'],
      yes: ['음… 네, ', '아, 네. ', '하암… '], no: ['음… 아뇨, ', '아뇨… ', '하암… '],
      open: ['하암… 저요?', '음… 뭐예요?', '졸린데… 물어보세요.', '아… 네, 안녕하세요.', '금방 끝나요…?', '어… 무슨 일이에요?'],
      unknown: ['음… 모르겠는데요.', '처음 봐요… 하암.', '제 거 아니에요…', '글쎄요… 몰라요.', '그게 뭐예요…?'],
      again: ['하암… 또요?', '아직이에요…?', '또 오셨네요…', '자려고 했는데요…', '음… 또 뭐예요?'],
      angry: ['에이… 저 아니에요.', '귀찮게 왜 그래요…', '음… 틀렸어요.', '저는 아니라니까요…', '하암… 다시 보세요.'],
      see: ['음… 이거요? ', '아… 이거. ', '어… '] },
    chung: { lvl: 'yu', ends: ['yu', 'yu', 'yunde', 'yujyo'], structs: ['A', 'B', 'B', 'T', 'C'], lead: 45, punct: ['.'],
      yes: ['예, ', '그류, ', '맞어유, '], no: ['아녀유, ', '아이고, ', '원 참, '],
      open: ['뭘 물어볼라구유?', '어서 와유.', '무슨 일이래유?', '천천히 물어봐유.', '탐정이래유? 아이고.', '나한테 볼일 있슈?'],
      unknown: ['이게 뭐래유?', '처음 보는디유.', '내 건 아녀유.', '난 모르겄슈.', '글쎄유, 몰러유.'],
      again: ['또 왔슈?', '더 물을 게 있슈?', '아까 다 말했는디유.', '또 뭐래유?', '바쁜디, 얼른 해유.'],
      angry: ['생사람 잡네유!', '아이고, 아녀유!', '그건 틀렸슈.', '억울해유, 참말로.', '잘 좀 봐유!'],
      see: ['이거유? ', '어디 봐유. ', '아, 이거. '] },
    gamer: { lvl: 'yo', ends: ['yo', 'yo', 'gd'], structs: ['B', 'B', 'A', 'T', 'C'], lead: 45, punct: ['.'],
      yes: ['넵, ', '넹, ', '인정, '], no: ['아뇨, ', '노노, ', '에이, '],
      open: ['안녕하세요, 왜요?', '퀘스트 주는 거예요?', '저 지금 바쁜데요.', '뭐 물어보려고요?', '아, 그 사건이요?', '빨리요, 파티 기다려요.'],
      unknown: ['이건 뭔 템이에요?', '처음 보는 건데요.', '제 템 아니에요.', '모르겠어요.', '그거 뭐예요?'],
      again: ['또 왔어요?', '재접속했네요.', '퀘스트 아직이에요?', '또요? 렉 걸린 줄.', '뭐 더 있어요?'],
      angry: ['억울해요!', '저 아니에요.', '타깃 잘못 잡았어요.', '와, 잘못 짚었어요.', '헛스윙이에요, 탐정님.'],
      see: ['오, 이거요? ', '이 템이요? ', '아, 이거. '] },
    smart: { lvl: 'yo', ends: ['yo', 'jyo', 'jyo', 'yo'], structs: ['A', 'A', 'B', 'T', 'C', 'C'], lead: 45, punct: ['.'],
      yes: ['네, ', '물론이죠. ', '당연하죠. '], no: ['아뇨, ', '전혀요. ', '아니죠. '],
      open: ['질문은 정확하게요.', '흥미로운 사건이네요.', '저를 조사하는 건가요?', '사실만 말할게요.', '네, 물어보세요.', '추리 중이에요?'],
      unknown: ['처음 보는 물건이네요.', '제 건 아니에요.', '자료가 부족하네요.', '모르는 물건이에요.', '저와는 관계없어요.'],
      again: ['또 질문이에요?', '새 단서가 나왔나요?', '아직 못 풀었어요?', '네, 뭐가 궁금해요?', '다시 정리해 볼까요?'],
      angry: ['논리가 틀렸어요.', '증거를 다시 보세요.', '그건 성립이 안 돼요.', '추리에 구멍이 있네요.', '저는 아니에요. 분명히.'],
      see: ['이거 말이에요? ', '흥미롭네요. ', '아, 이거요. '] },
    casual: { lvl: 'ban', ends: ['ban', 'ban', 'ji', 'bnde', 'bgd'], structs: ['B', 'B', 'A', 'A', 'T', 'C', 'C', 'V'], lead: 40, punct: ['.'], ndeQ: true,
      yes: ['어, ', '응, ', '그래, '], no: ['아니, ', '에이, ', '아냐, '],
      open: ['어, 왜?', '뭐 물어볼 거 있어?', '나한테 볼일?', '탐정 놀이야? 좋아.', '그래, 물어봐.', '무슨 일인데?'],
      unknown: ['이게 뭐야? 몰라.', '처음 보는데.', '내 거 아니야.', '글쎄, 모르겠네.', '그거 나랑 상관없어.'],
      again: ['또 왔어?', '뭐 더 있어?', '아직이야?', '또 뭔데?', '아까 다 말했는데.'],
      angry: ['야, 나 아니야.', '에이, 틀렸어.', '와, 날 의심해?', '그건 좀 아니지.', '다시 잘 봐.'],
      see: ['이거? ', '아, 이거. ', '어디 봐. '] },
  };

  // 이름 → 성격 후보(앞에서부터 처음 맞는 규칙). 이름 끝의 "님"·괄호는 떼고 본다.
  const RULES = [
    [/(초등학생|어린이|꼬마|유치원생|막내|아기)$/, ['kid']],
    [/(동생|손녀|손자)$/, ['teen', 'bright', 'nervous']],
    [/(할머니|할아버지|어르신)$/, ['elder', 'chung']],
    [/길드|탱커|힐러|도적|게이머|게임 동아리|^상인$/, ['gamer', 'gamer', 'cool', 'drama', 'sleepy']],
    [/(아주머니|포장마차 사장|가판대 아저씨|수선집 아저씨)$/, ['chung', 'gruff', 'bright']],
    [/(경비원|안전요원|역무원|승무원|호텔 직원|공항 직원|식장 직원|인턴)$/, ['formal', 'polite', 'nervous']],
    [/사촌 (형|누나)$/, ['casual', 'bright', 'cool']],
    [/(선생님|간호사|의사|직원|사서|매니저|실장|팀장|플래너|가이드|조교|강사|봉사자|회사원|바텐더|배우|댄서|사육사|원장|점장|누나)$/, ['polite', 'bright', 'formal', 'nervous', 'smart', 'sleepy']],
    [/(아저씨|사장|기사|코치|감독|주인|삼촌|라이더)$/, ['gruff', 'casual', 'cool', 'chung', 'sleepy']],
    [/(아빠|엄마|이모|고모|남편|아내)$/, ['casual', 'bright', 'drama', 'polite', 'gruff']],
    [/전교 1등|수학|과학부|덕후|해설|수집가|편집부/, ['smart', 'smart', 'cool', 'nervous']],
    [/학생|부장|부원|반장|동아리|알바|아르바이트|수험생|재수생|고3|선배|후배|부$|회장|총무|주장|에이스|준비생|차장|보컬|담당|단장/, ['teen', 'bright', 'cool', 'nervous', 'sleepy', 'drama', 'smart', 'casual']],
  ];
  const DEFAULT = ['teen', 'bright', 'cool', 'nervous', 'polite', 'drama', 'sleepy'];
  const listFor = name => {
    const n = String(name).replace(/[()]/g, '').replace(/\s+/g, ' ').trim().replace(/(기사|사장|팀장|원장|점장|매니저)님$/, '$1');
    for (const [re, list] of RULES) if (re.test(n)) return list;
    return DEFAULT;
  };
  // 한 사건의 용의자를 순서대로 돌며, 후보 중 아직 안 쓴 성격을 먼저 준다(다섯 명이 다 학생이어도 말투가 갈리게).
  function assign(C) {
    const used = new Set(), out = {};
    for (const s of (C && C.suspects) || []) {
      const list = listFor(s.name), h = hash(`speech:${C.id}:${s.id}`);
      let id = list[h % list.length];
      for (let k = 0; k < list.length && used.has(id); k++) id = list[(h + k + 1) % list.length];
      if (used.has(id)) id = list[h % list.length];
      used.add(id); out[s.id] = id;
    }
    return out;
  }
  function personaOf(C, s) {
    const a = assign(C);
    return a[s.id] || listFor(s.name)[hash(`speech:${C && C.id}:${s.id}`) % listFor(s.name).length];
  }
  // 해요체 → 반말 (나눌 수 없는 꼴의 물러서기용)
  const ban = t => t.replace(/아니에요\./g, '아니야.').replace(/이에요\./g, '이야.').replace(/예요\./g, '야.').replace(/요\./g, '.');

  const MAX = 22;                                  // 한 줄 길이 목표
  const NO_TOPIC = /이후|까지|오늘|요즘|밤에|저녁에|오후에|\d시|중에/;   // 되묻기로 줄이면 어색한 대상
  const TOPIC = { yo: n => DO.josa(n, '이요/요') + '?', ban: n => n + '?', hap: n => n + ' 말입니까?', yu: n => n + ' 말이유?' };
  const CONTRAST = { 에: () => '엔', 에서: () => '에선', 을: () => '은', 를: () => '는', 이: () => '은', 가: () => '는' };

  function of(C, s, salt = 0) {
    const id = personaOf(C, s), P = PERSONAS[id], time = timeOf(C);
    const H = key => hash(`sp:${salt}:${C && C.id}:${s.id}:${key}`);
    const pick = (arr, key) => arr[H(key) % arr.length];

    // 짜임 하나로 문장 몸통 만들기. 못 만들면 null.
    function build(p, E, st, style) {
      const v = STYLE[style](E);
      if (!v) return null;
      const t = p.time ? p.time + ' ' : '';
      const o = p.obj ? p.obj + ' ' : '';
      if (st === 'A') return { text: t + o + v };
      if (st === 'B') return { text: o + v };
      if (!p.noun) return null;
      if (st === 'C') return p.neg && !/[가-힣](이|가|을|를) /.test(p.obj) ? { text: t + p.noun + CONTRAST[p.part]() + ' ' + v } : null;
      if (NO_TOPIC.test(p.obj)) return null;
      if (st === 'T') {
        if (p.obj.length > 14) return null;
        const there = p.part === '에' && /^(있|없)/.test(p.verb) ? '거기 ' : '';
        return { text: `${TOPIC[P.lvl](p.noun)} ${there}${v}`, noLead: true };
      }
      if (st === 'V') return p.obj.length <= 8 ? { text: `${v}, ${p.obj}`, plainEnd: true, noLead: true } : null;
      return null;
    }
    function sayParts(clause, yes, key = clause) {
      const raw = core(clause, yes);
      if (!raw) {   // 모르는 꼴: 예전처럼 물러선다
        const t = `"${clause} 사람"이요? ${yes ? '네, 저예요.' : '저는 아니에요.'}`;
        return { lead: '', body: P.lvl === 'ban' ? ban(t) : t };
      }
      // 말로 할 때는 요일과 "밤·아침" 같은 때 말을 뗀다("목요일 밤 8시 이후에도" → "8시 이후에도"). 수첩(plain)에는 그대로 남는다.
      const spoken = shorten(raw, time).replace(/\.$/, '').replace(/^[월화수목금토일]요일 (?:(?:아침|오전|오후|저녁|밤|새벽|방과 후) )?(?=\d+시|점심시간)/, '');
      const p = parse(spoken);
      const E = endings(p.verb);
      const k = `${key}:${yes ? 1 : 0}`;
      // 짜임·끝맺음을 씨앗 순서대로 돌려 보며 처음 만들어지는 것을 쓴다(늘 A + 기본 끝맺음은 된다).
      const sts = P.structs, ens = P.ends, base = P.lvl === 'ban' ? 'ban' : P.lvl === 'hap' ? 'hap' : P.lvl === 'yu' ? 'yu' : 'yo';
      let got = null, style = base;
      const hs = H(k + ':st'), he = H(k + ':end');
      for (let a = 0; a < sts.length && !got; a++) {
        const st = sts[(hs + a) % sts.length];
        for (let b = 0; b < ens.length && !got; b++) {
          const en = st === 'V' ? base : ens[(he + b) % ens.length];
          const r = build(p, E, st, en);
          if (r && (r.text.length <= MAX - 1 || a === sts.length - 1)) { got = r; style = en; }
        }
      }
      if (!got) got = build(p, E, 'B', base) || build(p, E, 'B', 'yo') || { text: (p.obj ? p.obj + ' ' : '') + (P.lvl === 'ban' && E.ban ? E.ban : p.verb) };
      if (got.text.length > MAX - 1) {   // 길면 가장 짧은 꼴로
        for (const en of [style, base]) { const short = build(p, E, 'B', en); if (short && short.text.length < got.text.length) got = short; }
      }
      // 마침표
      let end = pick(P.punct, k + ':p');
      if (got.plainEnd) end = '.';
      else if (P.ndeQ && !got.noLead && /(는데요?|[은인닌한]데요?)$/.test(got.text) && H(k + ':q') % 2) end = '?';
      else if (end === '!' && /(는데요?|데요?)$/.test(got.text)) end = '.';
      const body = got.text + end;
      // 첫마디: 길어지면 뺀다
      let lead = '';
      if (!got.noLead && H(k + ':lead') % 100 < P.lead) {
        const l = pick(yes ? P.yes : P.no, k + ':lw');
        if ((l + body).length <= MAX) lead = l;
      }
      return { lead, body, topic: !!got.noLead };
    }
    const say = (clause, yes, key) => { const r = sayParts(clause, yes, key); return r.lead + r.body; };
    return {
      persona: id, level: P.lvl,
      say, sayParts,
      // 단서를 보고 하는 말: 가끔 "이거요?" 를 앞에 붙인다(붙이면 첫마디는 뺀다).
      react(clause, yes, key = clause) {
        const r = sayParts(clause, yes, key);
        if (!r.topic && H(key + ':see') % 100 < 60) { const l = pick(P.see, key + ':seew'); if ((l + r.body).length <= MAX + 4) return l + r.body; }
        return r.lead + r.body;
      },
      opener: () => pick(P.open, 'open'),
      unknown: (key = '') => pick(P.unknown, 'unknown:' + key),
      again: (key = '') => pick(P.again, 'again:' + key),
      angry: (key = '') => pick(P.angry, 'angry:' + key),
      // 헛짚였을 때 한 줄(억울한 한마디 + 증거와 안 어긋난다는 말). 범인·결백 구분 없이 성격만 탄다.
      miss: (key = '') => pick(P.angry, 'angry:' + key) + ' ' + pick(MISS[P.lvl], 'miss:' + key),
      // 성격과 무관한 시큰둥한 대꾸(범인이 헛짚였을 때처럼, 말투를 드러내고 싶지 않은 곳)
      brush: (key = '') => pick(BRUSH, 'brush:' + key),
    };
  }
  const MISS = {
    yo: ['그 증거랑 제 말은 안 어긋나요.', '그 증거, 제 말이랑 맞잖아요.', '제 말이랑 안 부딪혀요.'],
    ban: ['그 증거랑 내 말은 안 어긋나.', '그 증거, 내 말이랑 맞잖아.', '내 말이랑 안 부딪혀.'],
    hap: ['그 증거와 제 말은 어긋나지 않습니다.', '그 증거는 제 말과 맞습니다.', '제 말과 부딪히지 않습니다.'],
    yu: ['그 증거랑 내 말은 안 어긋나유.', '그 증거, 내 말이랑 맞잖어유.', '내 말이랑 안 부딪혀유.'],
  };
  const BRUSH = ['그게 뭐요? 그 증거랑 그 말은 상관없어요.', '그걸로 뭘 하려고요? 안 맞잖아요.', '그 증거, 그 말이랑은 상관없는데요.', '헛짚었어요. 그 둘은 안 이어져요.', '그래서요? 그건 아무것도 못 밝혀요.'];

  DO.speech = { core, plain, timeOf, of, personaOf, PERSONAS, parse, endings };
})();
