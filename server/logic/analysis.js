'use strict';
// Аналитический модуль: превращает ответы в «находки» (findings) — без языка, только теги и ссылки на вопросы.
// Отчёт на конкретном языке собирается из находок в report.js.
// Принципы: вывод по теме — только если она подтверждена >= MIN_SOURCES разными вопросами;
// никаких типов личности, процентов совпадения и диагнозов.

const MIN_SOURCES = 2;

// Словарь для открытых ответов (русские, казахские и английские основы слов).
// Совпадение в открытом ответе считается ОДНИМ источником, как и выбор варианта.
const LEX = {
  creativity: ['рис', 'лепи', 'лепк', 'мастери', 'поделк', 'творч', 'дизайн', 'художе', 'краск', 'сурет', 'draw', 'paint', 'craft', 'design', 'art'],
  music_stage: ['петь', 'пою', 'пел', 'пени', 'песн', 'музык', 'танц', 'сцен', 'выступ', 'актёр', 'актер', 'концерт', 'театр', 'вокал', 'гитар', 'пианин', 'әнш', 'sing', 'song', 'music', 'danc', 'stage', 'acting', 'actor', 'concert'],
  media: ['видео', 'снима', 'сниму', 'снял', 'съём', 'съем', 'фото', 'блог', 'монтаж', 'кино', 'фильм', 'мультфильм', 'мультик', 'тикток', 'ютуб', 'подкаст', 'youtube', 'video', 'film', 'photo', 'blog', 'podcast'],
  storytelling: ['истори', 'сочин', 'сказк', 'чита', 'книг', 'стих', 'рассказ', 'кітап', 'ертегі', 'story', 'stories', 'read', 'book', 'writ'],
  tech: ['компьют', 'программ', 'кодить', 'код ', 'робот', 'сайт', 'приложен', 'бот', 'майнкрафт', 'minecraft', 'roblox', 'бағдарлама', 'comput', 'coding', 'program', 'robot', 'app'],
  engineering: ['конструкт', 'лего', 'lego', 'механ', 'техник', 'чинить', 'чинит', 'разбира', 'құрастыр', 'build', 'engineer'],
  research: ['исслед', 'опыты', 'эксперимент', 'почему', 'наук', 'вопрос', 'загадк', 'головолом', 'зертте', 'ғылым', 'research', 'experiment', 'science', 'why', 'puzzle'],
  nature: ['живот', 'зверей', 'звер', 'природ', 'растен', 'собак', 'кошк', 'котик', 'котят', 'птиц', 'динозавр', 'зоопарк', 'жануар', 'табиғат', 'animal', 'nature', 'dog', 'cat', 'plant'],
  health_bio: ['медиц', 'врач', 'доктор', 'биолог', 'анатом', 'ветеринар', 'дәрігер', 'medic', 'doctor', 'biolog', 'vet'],
  sport: ['спорт', 'футбол', 'бегать', 'бегает', 'плава', 'борьб', 'бокс', 'гимнаст', 'баскет', 'волейб', 'хоккей', 'шахмат', 'sport', 'football', 'soccer', 'swim', 'running', 'chess'],
  social: ['помога', 'помощ', 'забот', 'волонт', 'жалеет', 'көмек', 'help', 'care', 'volunteer'],
  communication: ['общаться', 'общени', 'общител', 'договарива', 'подкаст', 'talk', 'speak'],
  organizing: ['организ', 'командова', 'лидер', 'руковод', 'собирала детей', 'собирал детей', 'собирала всех', 'собирал всех', 'ұйымдастыр', 'organi', 'lead'],
  entrepreneurship: ['бизнес', 'прода', 'заработ', 'торгов', 'магазин', 'ярмарк', 'маркетинг', 'business', 'sell', 'market'],
  education: ['учить других', 'объясня', 'преподав', 'мұғалім', 'teach', 'explain'],
  languages: ['язык', 'культур', 'тіл', 'language', 'culture'],
  law_society: ['закон', 'полит', 'общест', 'заң', 'law', 'politic', 'society'],
};
// Совпадение только с начала слова: «кот» не должно находиться в «который».
const LEX_RE = Object.fromEntries(Object.entries(LEX).map(([k, arr]) => [k, new RegExp('(?:^|[^a-zа-яёәғқңөұүһі])(' + arr.join('|') + ')', 'i')]));

function lexDirs(text) {
  if (!text || typeof text !== 'string') return [];
  return Object.keys(LEX_RE).filter(k => LEX_RE[k].test(' ' + text.toLowerCase() + ' '));
}

// Открытые вопросы, ответы на которые указывают на интересы (по анкетам)
const CHILD_INTEREST_OPEN = {
  'child-7-10': ['6', '8', '24', '27', '28'],
  'child-11-14': ['4', '5', '7', '8', '36', '37'],
  'child-15-18': ['9', '10', '12', '13', '50', '53'],
};
const CHILD_EXPERIENCE_OPEN = { 'child-15-18': ['15', '24', '34', '39'], 'child-11-14': ['12', '13'], 'child-7-10': ['11'] };
const PARENT_OBS_OPEN = ['27', '30', '32', 'A1', 'A16', 'V8'];

// Сообщение ребёнка родителям — показывается родителю ТОЛЬКО при согласии ребёнка
const CHILD_MESSAGE_Q = { 'child-7-10': '30', 'child-11-14': '40' };

// Утверждения родителя: где высокий балл — опора, а где — повод задуматься (обратные)
const PARENT_REVERSED = new Set(['4', '7', 'A8', 'B10', 'B11', 'V17']);
const PARENT_AREAS = {
  vision: ['1', 'B1'],
  expectations: ['2', '4', '5', 'V4', 'V10'],
  abilities: ['7'],
  closeness: ['13', '15', '38', '40', 'A13', 'B4', 'B18'],
  understanding: ['10', '11', '44', 'B9', 'B10', 'B11', 'V14'],
  autonomy: ['A8', 'A9', 'A11', 'B17', 'V1', 'V15'],
  change: ['V12', 'V17'],
};


// --- Экран безопасности открытых ответов ребёнка ---
const SAFETY_RE = /(убить себя|покончить с собой|не хочу жить|не хочу больше жить|суицид|самоубий|порез(ать|аю) себя|режу себя|причин(ить|яю) себе вред|өзімді өлтір|өмір сүргім келмейді|kill myself|suicide|hurt myself|self.harm)/i;
const HARM_RE = /(бьют меня|меня бьют|избива|насил|трогает меня|домогает|угрожа|ұрады|зорла|beat(s)? me|abuse|touch(es)? me)/i;
const PEER_RE = /(травят|травля|буллинг|булинг|издеваются|обижают|дразнят|унижают|қорлайды|мазақ|bully|bullied|tease)/i;

function safetyScan(text) {
  if (!text || typeof text !== 'string') return null;
  if (SAFETY_RE.test(text)) return 'safety';
  if (HARM_RE.test(text)) return 'harm';
  if (PEER_RE.test(text)) return 'peer';
  return null;
}

function allTexts(ans) {
  if (!ans) return [];
  const out = [];
  if (typeof ans.v === 'string' && !/^o\d+$/.test(ans.v)) out.push(ans.v);
  if (ans.other) out.push(ans.other);
  if (ans.text) out.push(ans.text);
  if (Array.isArray(ans.sentences)) out.push(...ans.sentences.filter(Boolean));
  return out;
}
const textOf = a => allTexts(a).join(' ').trim();
const selected = a => (!a ? [] : Array.isArray(a.v) ? a.v : (typeof a.v === 'string' && /^o\d+$/.test(a.v) ? [a.v] : []));
const scaleOf = a => (a && typeof a.v === 'number' ? a.v : null);

function addTag(map, tag, src, kind = 'choice') {
  const t = (map[tag] = map[tag] || { tag, sources: new Set(), hits: 0, kinds: new Set() });
  t.sources.add(src); t.hits++; t.kinds.add(kind);
}

function childTags(qId, answers, rules) {
  const tags = {};
  const r = rules || {};
  for (const [qid, map] of Object.entries(r)) {
    for (const oid of selected(answers[qid])) for (const tg of (map[oid] || [])) addTag(tags, tg, qid);
  }
  for (const qid of CHILD_INTEREST_OPEN[qId] || []) {
    for (const d of lexDirs(textOf(answers[qid]))) addTag(tags, 'dir:' + d, qid, 'open');
  }
  // шкалы, которые сигнализируют о потребностях (11–14)
  if (qId === 'child-11-14') {
    const s3 = scaleOf(answers['3']); if (s3 && s3 <= 2) addTag(tags, 'need:be_yourself', '3', 'scale');
    const s21 = scaleOf(answers['21']); if (s21 && s21 <= 2) addTag(tags, 'need:confidence', '21', 'scale');
    const s29 = scaleOf(answers['29']); if (s29 && s29 <= 2) addTag(tags, 'need:support', '29', 'scale');
    const s18 = scaleOf(answers['18']); if (s18 && s18 >= 4) addTag(tags, 'str:persistence', '18', 'scale');
    const s23 = scaleOf(answers['23']); if (s23 && s23 >= 4) addTag(tags, 'str:voice', '23', 'scale');
  }
  if (qId === 'child-15-18') {
    const hi = (q, tg) => { const s = scaleOf(answers[q]); if (s && s >= 4) addTag(tags, tg, q, 'scale'); };
    const lo = (q, tg) => { const s = scaleOf(answers[q]); if (s && s <= 2) addTag(tags, tg, q, 'scale'); };
    hi('19', 'str:self_learning'); hi('23', 'str:problem_solving'); hi('31', 'str:planning'); hi('36', 'str:independence'); hi('37', 'str:planning'); hi('11', 'str:openness');
    lo('31', 'need:goal_setting'); lo('37', 'need:routine'); lo('36', 'need:autonomy'); lo('5', 'need:autonomy'); lo('42', 'need:safe_mistakes');
  }
  return tags;
}

function parentObservations(answers, prules = {}) {
  const tags = {};
  for (const qid of PARENT_OBS_OPEN) for (const d of lexDirs(textOf(answers[qid]))) addTag(tags, 'dir:' + d, qid, 'open');
  for (const [qid, map] of Object.entries(prules)) for (const oid of selected(answers[qid])) for (const tg of (map[oid] || [])) addTag(tags, tg, qid);
  return tags;
}

function parentProfile(answers) {
  const areas = {};
  for (const [area, ids] of Object.entries(PARENT_AREAS)) {
    const pillars = [], reflect = [];
    for (const id of ids) {
      const s = scaleOf(answers[id]); if (s == null) continue;
      const rev = PARENT_REVERSED.has(id);
      if ((!rev && s >= 4) || (rev && s <= 2)) pillars.push(id);
      if ((!rev && s <= 2) || (rev && s >= 4)) reflect.push(id);
    }
    areas[area] = { pillars, reflect };
  }
  return areas;
}

const has = (tags, t) => !!tags[t];
const src = (tags, t) => (tags[t] ? [...tags[t].sources] : []);
const pScale = (pa, id) => scaleOf(pa[id]);

// Правила сопоставления: каждое возвращает находку {key, type: match|diff|topic, child:[q], parent:[q]}
function comparisons(qId, ct, pa, ptags, ca = {}) {
  const out = [];
  const push = (key, type, child, parent) => out.push({ key, type, child, parent });
  // общие для всех возрастов
  const autonomyNeed = has(ct, 'need:autonomy');
  const p10 = pScale(pa, '10');
  if (autonomyNeed && p10 != null) push('autonomy', p10 >= 4 ? 'diff' : 'topic', src(ct, 'need:autonomy'), ['10']);
  const mistakesNeed = has(ct, 'need:safe_mistakes');
  if (mistakesNeed) {
    const crit = selected(pa['A12']).some(o => o === 'o3' || o === 'o4');
    const p11 = pScale(pa, '11');
    if (crit) push('mistakes', 'topic', src(ct, 'need:safe_mistakes'), ['A12']);
    else if (p11 != null) push('mistakes', p11 >= 4 ? 'diff' : 'topic', src(ct, 'need:safe_mistakes'), ['11']);
  }
  if (has(ct, 'need:no_comparison')) {
    const b10 = pScale(pa, 'B10');
    push('comparison', b10 != null && b10 <= 2 ? 'diff' : 'topic', src(ct, 'need:no_comparison'), b10 != null ? ['B10'] : []);
  }
  if (has(ct, 'need:be_heard') || has(ct, 'need:support')) {
    const p13 = pScale(pa, '13');
    const k = has(ct, 'need:be_heard') ? 'need:be_heard' : 'need:support';
    if (p13 != null) push('heard', p13 >= 4 ? 'diff' : 'topic', src(ct, k), ['13']);
  }
  if (has(ct, 'need:family_time')) push('family_time', 'topic', src(ct, 'need:family_time'), []);
  // Умение слышать: ребёнку важно, чтобы слушали, а родитель отмечает, что чаще сразу советует
  const advises = selected(pa['39']).some(o => o === 'o3' || o === 'o4');
  const listens = selected(pa['39']).some(o => o === 'o1' || o === 'o2');
  if (has(ct, 'need:be_heard') && advises) push('listen_advice', 'topic', src(ct, 'need:be_heard'), ['39']);
  else if (has(ct, 'need:be_heard') && listens) push('listen_advice', 'diff', src(ct, 'need:be_heard'), ['39']);
  // Выбор занятий: ребёнку нужна самостоятельность, а выбор кружков — частая тема конфликтов или выбирает родитель
  const a8 = pScale(pa, 'A8');
  if (has(ct, 'need:autonomy') && (selected(pa['42']).includes('o6') || (a8 != null && a8 >= 4))) push('choice', 'topic', src(ct, 'need:autonomy'), [...(selected(pa['42']).includes('o6') ? ['42'] : []), ...(a8 != null && a8 >= 4 ? ['A8'] : [])]);
  // Трудно говорить о чувствах + родитель настаивает на разговоре
  if (has(ct, 'need:express_feelings') && selected(pa['46']).includes('o3')) push('feelings_talk', 'topic', src(ct, 'need:express_feelings'), ['46']);
  // 7–10: реакция на неудачу глазами ребёнка и родителя (вопрос 12 и A6 сопоставимы по смыслу)
  if (qId === 'child-7-10' && pa['A6']) {
    const MAP = { o1: 'retry', o2: 'help', o3: 'other_way', o4: 'upset_retry', o5: 'switch' };
    const c = new Set(selected(ca['12']).map(o => MAP[o]).filter(Boolean));
    const p = new Set(selected(pa['A6']).map(o => MAP[o]).filter(Boolean));
    if (c.size && p.size) {
      const both = [...c].filter(x => p.has(x));
      push('failure_view', both.length ? 'match' : 'diff', ['12'], ['A6']);
      out[out.length - 1].shared = both;
    }
  }
  // 11–14: подростку нужна свобода решений, а в споре родитель чаще настаивает на своём
  if (qId === 'child-11-14' && has(ct, 'need:autonomy') && selected(pa['B6']).includes('o4')) push('disagree', 'topic', src(ct, 'need:autonomy'), ['B6']);
  // 15–18: роль родителя
  if (qId === 'child-15-18' && selected(pa['V20']).includes('o1') && (has(ct, 'need:autonomy') || has(ct, 'inf:parents'))) push('parent_role', 'topic', [...src(ct, 'need:autonomy'), ...src(ct, 'inf:parents')], ['V20']);
  // 11–14
  if (qId === 'child-11-14') {
    if (has(ct, 'bar:expectations')) {
      const p4 = pScale(pa, '4');
      push('expectations', p4 != null && p4 >= 3 ? 'match' : 'diff', src(ct, 'bar:expectations'), p4 != null ? ['4'] : []);
    }
    const b18 = pScale(pa, 'B18');
    if (b18 != null && b18 >= 4 && has(ct, 'need:support')) push('on_your_side', 'diff', src(ct, 'need:support'), ['B18']);
    if (has(ct, 'need:privacy')) { const b17 = pScale(pa, 'B17'); push('privacy', b17 != null && b17 >= 4 ? 'match' : 'topic', src(ct, 'need:privacy'), b17 != null ? ['B17'] : []); }
    if (has(ct, 'need:gentle_feedback')) { const b11 = pScale(pa, 'B11'); if (b11 != null) push('feedback', b11 >= 3 ? 'topic' : 'diff', src(ct, 'need:gentle_feedback'), ['B11']); }
    // Тема общения со сверстниками: только при нескольких независимых сигналах. Никаких выводов о буллинге.
    const peer = src(ct, 'sig:peer');
    if (peer.length >= 2 || (peer.length >= 1 && has(ct, 'need:be_yourself'))) push('peers_care', 'topic', [...new Set([...peer, ...src(ct, 'need:be_yourself')])], ['B3']);
  }
  // 15–18
  if (qId === 'child-15-18') {
    const v4 = pScale(pa, 'V4');
    const parentsInfluence = has(ct, 'inf:parents');
    if (parentsInfluence || has(ct, 'inf:fear')) push('future_choice', v4 != null && v4 >= 4 ? 'diff' : 'topic', [...src(ct, 'inf:parents'), ...src(ct, 'inf:fear')], v4 != null ? ['V4'] : []);
    const v15 = pScale(pa, 'V15');
    if (has(ct, 'str:independence') && v15 != null) push('trust', v15 >= 4 ? 'match' : 'diff', src(ct, 'str:independence'), ['V15']);
    if (has(ct, 'need:autonomy') && v15 != null && v15 >= 4) push('autonomy_teen', 'diff', src(ct, 'need:autonomy'), ['V15']);
    if (has(ct, 'res:family')) push('family_resource', 'match', src(ct, 'res:family'), []);
    if (has(ct, 'inf:money') || has(ct, 'bar:money')) { const v12 = pScale(pa, 'V12'); push('money_talk', 'topic', [...src(ct, 'inf:money'), ...src(ct, 'bar:money')], v12 != null ? ['V12'] : []); }
    if (has(ct, 'need:support') && has(ct, 'need:mentor')) push('who_to_ask', 'topic', src(ct, 'need:mentor'), []);
  }
  return out;
}

function analyze({ qId, pId, childAnswers, parentAnswers, rules, parentRules }) {
  const ct = childTags(qId, childAnswers || {}, rules);
  const pt = parentObservations(parentAnswers || {}, parentRules || {});
  const ser = m => Object.values(m).map(t => ({ tag: t.tag, sources: [...t.sources].sort(qsort), hits: t.hits, kinds: [...t.kinds] }));
  const all = ser(ct);
  const group = p => all.filter(t => t.tag.startsWith(p)).sort((a, b) => b.sources.length - a.sources.length || b.hits - a.hits);
  const dirs = group('dir:');
  const confirmed = dirs.filter(d => d.sources.length >= MIN_SOURCES);
  const tentative = dirs.filter(d => d.sources.length < MIN_SOURCES);
  const parentDirs = ser(pt).filter(t => t.tag.startsWith('dir:'));
  const pset = new Set(parentDirs.map(d => d.tag));
  const cset = new Set(dirs.map(d => d.tag));

  // Интерес / способность / опыт для старших (различаем три вещи)
  const ability = {};
  if (qId !== 'child-7-10') {
    const abilityQ = qId === 'child-15-18' ? '14' : '11';
    for (const d of confirmed.slice(0, 5)) {
      const name = d.tag.slice(4);
      const ab = d.sources.includes(abilityQ);
      const expQ = (CHILD_EXPERIENCE_OPEN[qId] || []).filter(q => lexDirs(textOf(childAnswers[q])).includes(name));
      ability[name] = { interest: d.sources.filter(s => s !== abilityQ), ability: ab ? [abilityQ] : [], experience: expQ };
    }
  }

  const safety = [];
  for (const [qid, a] of Object.entries(childAnswers || {})) { const f = safetyScan(textOf(a)); if (f) safety.push({ qid, category: f }); }

  const answered = q => Object.keys(q || {}).length;
  return {
    version: 1,
    qId, pId,
    counts: { child: answered(childAnswers), parent: answered(parentAnswers) },
    directions: { confirmed, tentative: tentative.slice(0, 4) },
    strengths: group('str:'),
    needs: group('need:'),
    learn: group('learn:'),
    values: group('val:'),
    motivation: group('mot:'),
    barriers: group('bar:'),
    thinking: group('think:'),
    tryout: group('try:'),
    future: group('fut:'),
    resources: group('res:'),
    parentDirs,
    overlap: {
      both: [...cset].filter(t => pset.has(t)),
      childOnly: confirmed.map(d => d.tag).filter(t => !pset.has(t)),
      parentOnly: [...pset].filter(t => !cset.has(t)),
    },
    parentProfile: parentProfile(parentAnswers || {}),
    comparisons: comparisons(qId, ct, parentAnswers || {}, pt, childAnswers || {}),
    ability,
    safety,
  };
}

function qsort(a, b) { const n = x => (/^\d+$/.test(x) ? Number(x) : 1000 + x.charCodeAt(0) * 100 + Number(x.slice(1))); return n(a) - n(b); }

module.exports = { analyze, safetyScan, lexDirs, textOf, selected, scaleOf, CHILD_MESSAGE_Q, MIN_SOURCES };
