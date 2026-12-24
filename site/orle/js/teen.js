/* ÖRLE 11–14 «Код созидателей» и 15–18 «Проект будущего»: обложка, карта глав, главы, день, «Мой код» и отчёт семье.
   Правила, дни и сохранение общие с остальной игрой; здесь только вид. Все числа и выводы берутся из прогресса ребёнка */
(function () {
  const R = React, h = R.createElement, G = Game, U = window.OrleUI, tr = G.tr, T = G.T, L = window.OrleLayout, { btn, Title, DLG } = window.OrleUIKit, { useState } = R;
  const CH = () => G.camp().ch, DAYS = () => G.camp().d;
  const P = {
    map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14', book: 'M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-5a2 2 0 0 0-2 2M20 5v13h-5a2 2 0 0 0-2 2', code: 'm8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
    fam: 'M4.500 8a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0M14.500 9.500a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0M2 20c0-4 2.500-6 6-6s6 2 6 6M15.500 14.500c3.500 0 6 1.500 6 5', exit: 'M14 4H6v16h8M10 12h10M16.500 8l4 4-4 4',
    set: 'M8.800 12a3.200 3.200 0 1 0 6.400 0a3.200 3.200 0 1 0-6.400 0M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200',
    back: 'M15 5l-7 7 7 7', next: 'm9 5 7 7-7 7', play: 'M8 5v14l11-7z', lock: 'M7 11V8a5 5 0 0 1 10 0v3M7 11h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z', ok: 'm5 12.500 4.500 4.500L19 7.500', pin: 'M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21zM9.500 9.500a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0'
  };
  const Ic = ({ n, s }) => h('svg', { viewBox: '0 0 24 24', width: s || 26, height: s || 26, 'aria-hidden': true, className: 'tic' }, h('path', { d: P[n] }));
  /* что предстоит в главе и что в ней тренируется */
  const ABOUT = [
    ['Найти стёртый код созидателей и собрать профиль, который не уместится в одно слово', 'Любопытство, своё мнение, умение смотреть с разных сторон'],
    ['Разобраться в споре, где правы обе стороны', 'Давление, конфликт, разочарование, понимание чужой позиции'],
    ['Спроектировать систему, которая соединит три острова', 'Азарт, сомнение, настойчивость'],
    ['Собрать команду из людей с разными характерами', 'Доверие, признание, конфликт интересов, ответственность за команду'],
    ['Обеспечить город ресурсами и вложиться в проекты', 'Ответственность и принятие последствий'],
    ['Пройти пробы в профессиональных мирах', 'Любопытство, выбор, взгляд вперёд']
  ];
  const ABOUT2 = [
    ['Понять, в каких условиях ты работаешь лучше всего', 'Самостоятельность, интерес, привычка проверять себя делом'],
    ['Переговоры, клиенты, давление и этика', 'Умение слышать, спокойствие под давлением, честные решения'],
    ['Семь профессиональных симуляций, каждая как рабочий день', 'Архитектура, инженерия, медиа, бизнес, наука, общество, здоровье'],
    ['Продукт, команда, деньги и запуск', 'Ответственность, расчёт, работа с критикой'],
    ['Собрать выводы и выбрать три маршрута', 'Сравнение вариантов, проверка интереса в жизни'],
    ['Свой проект и карта на ближайшие годы', 'Планирование, умение показать свою работу']
  ];
  /* что у возраста своё: 11–14 «Код созидателей», 15–18 «Проект будущего» */
  const LAND = { nest: 'cover', isle: 'cover', valley: 'bridge', forest: 'bridge', tower: 'lab', workshop: 'lab', square: 'council', city: 'city_b', finance: 'city_b' }, CFG = {
    1: { dir: 'a/teen/', about: ABOUT, bg: ['cover', 'council', 'lab', 'council', 'city_b', 'ring'], day: (d) => d > 25 ? 'ring' : LAND[DAYS()[d - 1].l], pos: [[130, 560], [440, 612], [424, 300], [790, 420], [1130, 560], [1000, 176]], lw: 204, cover: 'cover', code: 'lab', arl: 'a/e_front.webp', age: 'Кампания для 11–14 лет', about0: 'Острова потеряли связь друг с другом. Чинить придётся не только мосты: понадобится думать, договариваться и отвечать за свои решения.', enter: 'Войти в кампанию', my: 'Мой код', facts: ['6 глав', '30 дней'], hi: 'Готовых ответов у меня нет. Есть карта, команда и твоя голова на плечах.', net: 'Сеть островов', say: 'Оценок здесь нет. Важно, как ты думаешь и что меняешь, когда план не сработал.',
      talk: ['Не проверка, а повод для разговора. Одного вопроса достаточно.', 'Кто из героев думает похоже на тебя, а кто совсем иначе?', 'Когда в команде спорят, что тебе помогает?', 'Поддерживайте самостоятельность подростка, не навязывая своих ожиданий.'] },
    2: { dir: 'a/pro/', about: ABOUT2, bg: ['hall', 'council', 'labs', 'map', 'terrace', 'paths'], day: (d) => CFG[2].bg[chOf(d)], pos: [[160, 571], [463, 628], [456, 334], [783, 475], [1132, 583], [978, 312]], lw: 222, cover: 'terrace', code: 'hall', arl: 'a/y_arlan.webp', age: 'Кампания для 15–18 лет', about0: 'Сеть городов, лабораторий и студий распалась. Тебя зовут в международную команду, которая её восстановит.', enter: 'Вступить в команду', my: 'Портфолио', facts: ['6 глав', '7 лабораторий', '30 дней'], hi: 'Дальше я не проводник, а наставник. Решения за тобой.', net: 'Карта экспедиции', say: 'Смотри не на название профессии, а на то, чем человек занят во вторник в три часа дня.',
      talk: ['Не «кем ты будешь?», а разговор о том, что было интересно.', 'Какой день хотелось бы повторить и почему?', 'Что в этой работе оказалось скучным?', 'Выбор профессии остаётся за подростком. Ваша роль — быть рядом.'] }
  }, X = () => CFG[G.k().age === 2 ? 2 : 1];
  const chOf = (d) => Math.max(0, CH().findIndex((c) => d >= c[1] && d <= c[2])), dayBg = (d) => X().dir + X().day(d) + '.webp';
  window.OrleTeen = { dayBg, cover: () => X().dir + X().cover + '.webp' };
  /* глава, которую открыли с карты: помним, пока день не сменился */
  let chap = { i: 0, c: 0 }; const chNow = () => chap.c === G.cur() ? chap.i : chOf(G.cur()), chSet = (i) => { chap = { i, c: G.cur() }; };
  const chState = (i) => { const c = CH()[i], k = G.k(); let n = 0; for (let d = c[1]; d <= c[2]; d++) if (k.done[d]) n++; return n > c[2] - c[1] ? 'ok' : G.count() < 30 && chOf(G.cur()) === i ? 'now' : 'later'; };

  /* ---------- общая рамка ---------- */
  const RAIL = [['map', 'map', 'Карта'], ['journey', 'book', 'Главы'], ['code', 'code', ''], ['kin', 'fam', 'Семья']];
  function Rail({ on }) {
    return h('nav', { className: 'trail', 'aria-label': tr('Разделы') }, h('img', { src: 'a/i_logo.webp', alt: 'ÖRLE' }), RAIL.map(([r, i, t]) => h('button', { key: r, type: 'button', 'data-do': 'nav', 'data-arg': r, className: on === r ? 'on' : '', 'aria-current': on === r ? 'page' : undefined }, h(Ic, { n: i }), h('span', null, tr(t || X().my)))),
      h('button', { type: 'button', className: 'tout', 'data-do': 'exit' }, h(Ic, { n: 'exit' }), h('span', null, tr('Выйти'))), h('button', { type: 'button', className: 'tset', 'data-do': 'settings', 'aria-label': tr('Настройки') }, h(Ic, { n: 'set' })));
  }
  function Frame({ on, bg, lite, small, title, back, mid, children }) {
    const V = G.view();
    return h('div', { className: 'tn' + (L.h < 700 ? ' sm' : '') + (L.w < 1150 ? ' nar' : '') + (lite ? ' lite' : '') }, bg && h('img', { className: 'tbg', src: bg, alt: '', draggable: false }), h(Rail, { on }), h('header', { className: 'thead' },
      h('button', Object.assign({ type: 'button', className: 'tsq', 'aria-label': tr('Назад') }, back ? { 'data-do': 'nav', 'data-arg': back } : { 'data-do': 'home' }), h(Ic, { n: 'back', s: 28 })), h('div', { className: 'ttl' }, h('small', null, small), h('h1', null, title)), mid,
      h('button', { type: 'button', className: 'tme', 'data-do': 'nav', 'data-arg': 'profile', 'aria-label': tr('Мой профиль') }, h('img', { src: V.head, alt: '' }), h('b', null, V.name), h('span', null, h('img', { src: 'a/i_feather.webp', alt: tr('Перья') }), V.fe), h('span', null, h('img', { src: 'a/i_crystal.webp', alt: tr('Кристаллы') }), V.cr))), children);
  }
  const Say = ({ t }) => h('div', { className: 'tsay' }, h('i', null, h('img', { src: X().arl, alt: tr('Арлан') })), h('p', null, tr(t)));

  /* ---------- обложка ---------- */
  U['teen-start'] = () => {
    const V = G.view(), on = V.on, n = V.n, shot = G.k().ls['orle-shot'] && G.avatarAge() === V.age;
    return h('div', { className: 'tn tcov' + (L.h < 700 ? ' sm' : '') }, h('img', { className: 'tbg', src: window.OrleTeen.cover(), alt: '' }), h('div', { className: 'tfade' }),
      h('div', { className: 'tcl' }, h('img', { className: 'tlogo', src: 'a/i_logo.webp', alt: 'ÖRLE' }), h('span', { className: 'tbadge' }, tr(X().age)), h('h1', null, V.camp), h('p', null, tr(X().about0)),
        h('div', { className: 'trow' }, h('button', { type: 'button', className: 'tb m', 'data-do': 'nav', 'data-arg': on ? 'map' : 'register' }, tr(!on ? 'Создать героя' : n ? 'Продолжить' : X().enter)), on && h('button', { type: 'button', className: 'tb', 'data-do': 'nav', 'data-arg': 'code' }, tr(X().my))),
        h('div', { className: 'tfacts' }, X().facts.map((f) => h('span', { key: f }, tr(f))), on && n > 0 && h('span', null, T('Пройдено: {n}', { n })))),
      h('div', { className: 'tpair' }, h('p', { className: 'tbub' }, tr(X().hi)), h('img', { src: shot || V.age === 2 ? V.full : 'a/teen/hero_back.webp', alt: '' }), h('img', { className: 'arl', src: X().arl, alt: tr('Арлан') })),
      h('button', { type: 'button', className: 'tb tx', 'data-do': 'exit' }, h(Ic, { n: 'exit', s: 24 }), tr('Выйти')));
  };

  /* ---------- карта глав ---------- */
  U['teen-map'] = () => {
    const [i, setI] = useState(() => chOf(G.cur())), V = G.view(), c = CH()[i], st = chState(i), sm = L.h < 700, rail = sm ? 88 : 104, W = L.w - rail, k = Math.max(W / 1440, L.h / 810), ox = rail + (W - 1440 * k) / 2, oy = (L.h - 810 * k) / 2, lw = X().lw - (L.w < 1150 ? 30 : 0), POS = X().pos, top = sm ? 84 : 98, low = L.h - (sm ? 176 : 206), pay = G.locked(V.c);
    return h(Frame, { on: 'map', small: V.camp, title: tr(X().net), back: 'cover', mid: h('button', { type: 'button', className: 'tpl', 'data-do': 'places' }, h(Ic, { n: 'pin' }), tr('Места')) },
      h('div', { className: 'tmap', style: { left: rail } }, h('img', { src: X().dir + 'map.webp', alt: '', draggable: false, style: { left: ox - rail, top: oy, width: 1440 * k, height: 810 * k } })),
      CH().map((q, j) => { const s = chState(j); return h('button', { key: j, type: 'button', 'data-quiet': 1, 'aria-pressed': i === j, className: 'tisl ' + s + (i === j ? ' on' : ''), style: { width: lw, left: Math.max(rail + 12, Math.min(L.w - lw - 14, ox + (POS[j][0] - 52) * k)), top: Math.max(top, Math.min(low, oy + POS[j][1] * k)) }, onClick: () => { G.snd('tap'); setI(j); } }, h('b', null, s === 'ok' ? h(Ic, { n: 'ok', s: 20 }) : j + 1), h('span', null, tr(q[0]))); }),
      h('section', { className: 'tcard', 'aria-live': 'polite' }, h('div', { className: 'tc1' }, h('div', null, h('small', null, T('Глава {n}', { n: i + 1 })), h('span', { className: 'tst ' + st }, tr(st === 'ok' ? 'Пройдена' : st === 'now' ? 'Ты здесь' : 'Откроется позже'))), h('h2', null, tr(c[0]))), h('div', { className: 'tc2' }, h('p', null, tr(X().about[i][0])), h('small', null, T('Дни {a}–{b}', { a: c[1], b: c[2] }))),
        st === 'now' ? h('div', { className: 'tgo' }, h('button', { type: 'button', className: 'tb', 'data-quiet': 1, onClick: () => { chSet(i); G.nav('journey'); } }, tr('Дни главы')), h('button', { type: 'button', className: 'tb m', 'data-do': 'start' }, pay && h(Ic, { n: 'lock', s: 22 }), T(V.n ? 'Продолжить: день {d}' : 'Начать: день {d}', { d: V.c })))
          : st === 'ok' ? h('div', { className: 'tgo' }, V.all && i === 5 && h('button', { type: 'button', className: 'tb', 'data-do': 'start' }, tr('Диплом')), h('button', { type: 'button', className: 'tb m', 'data-quiet': 1, onClick: () => { chSet(i); G.nav('journey'); } }, tr('Посмотреть главу')))
            : h('div', { className: 'tgo' }, h('span', { className: 'twait' }, h(Ic, { n: 'lock', s: 24 }), T('Сначала глава {n}', { n: i })))));
  };

  /* ---------- главы и дни ---------- */
  U['teen-chapter'] = () => {
    const [i, setI] = useState(chNow), c = CH()[i], k = G.k(), cur = G.cur(), days = []; for (let d = c[1]; d <= c[2]; d++) days.push(d);
    return h(Frame, { on: 'journey', bg: X().dir + X().bg[i] + '.webp', small: T('Дни {a}–{b}', { a: c[1], b: c[2] }), title: tr(c[0]) },
      h('div', { className: 'tchl' }, h('div', { className: 'ttabs', role: 'group', 'aria-label': tr('Главы') }, CH().map((q, j) => h('button', { key: j, type: 'button', 'data-quiet': 1, 'aria-pressed': i === j, 'aria-label': T('Глава {n}', { n: j + 1 }) + ', ' + tr(q[0]), className: (i === j ? 'on ' : '') + chState(j), onClick: () => { G.snd('tap'); chSet(j); setI(j); } }, j + 1))),
        h('section', { className: 'tbox' }, h('small', { className: 'c1' }, tr('Что предстоит')), h('p', { className: 'big' }, tr(X().about[i][0])), h('small', { className: 'c3' }, tr('Что будет внутри')), h('p', null, tr(X().about[i][1]))), h(Say, { t: X().say })),
      h('ol', { className: 'tdays' + (days.length > 5 ? ' many' : '') }, days.map((d) => { const q = G.mission(d), ok = !!k.done[d], now = !ok && d === cur, pay = now && G.locked(d); return h('li', { key: d }, h('button', { type: 'button', className: ok ? 'ok' : now ? 'now' : 'later', 'aria-label': T('День {d}', { d }) + ', ' + tr(q.t) + ', ' + tr(ok ? 'Пройдено' : pay ? 'Нужна подписка' : now ? 'Открыть задание' : 'Откроется позже'), onClick: () => ok || now ? G.start(d) : G.say(T('Сначала пройди день {d}', { d: d - 1 })) }, h('b', null, d), h('span', null, h('strong', null, tr(q.t)), h('em', null, tr(DAYS()[d - 1].lab || q.x))), h('i', null, h(Ic, { n: ok ? 'ok' : now && !pay ? 'play' : 'lock', s: 24 })))); })));
  };

  /* ---------- день: до начала и после прохождения ---------- */
  U['teen-day'] = () => {
    const V = G.view(), M = V.M, d = M.d, k = G.k(), can = (x) => x >= 1 && x <= 30 && (k.done[x] || x === G.cur()), arr = (x, n, t) => h('button', { type: 'button', disabled: !can(x), 'aria-label': tr(t), onClick: () => G.start(x) }, h(Ic, { n, s: 22 }));
    return h(Frame, { on: 'journey', bg: dayBg(d), small: tr(CH()[chOf(d)][0]) + ' · ' + tr(G.LANDS[M.land0].n), title: M.title, mid: h('nav', { className: 'tstep', 'aria-label': tr('Дни') }, arr(d - 1, 'back', 'Предыдущий день'), h('span', null, T('День {d}', { d })), arr(d + 1, 'next', 'Следующий день')) },
      h('div', { className: 'tduo' }, h('p', { className: 'tbub' }, M.say), h('img', { src: V.full, alt: '' }), h('img', { className: M.who === 'arlan' ? 'arl' : '', src: M.who === 'arlan' ? X().arl : G.art('a/c_' + M.who + '.webp'), alt: M.hero })),
      h('section', { className: 'tpan' }, M.fin ? h(U.task, {}) : h(R.Fragment, null, h('div', { className: 'tscr' }, h('p', { className: 'big' }, M.text), h('ol', null, M.s.map((s) => h('li', { key: s.i }, h('b', null, s.i), h('span', null, s.t)))), h('p', { className: 'dim' }, M.age)),
        h('div', { className: 'trew' }, h('span', null, tr('Награда')), h('b', null, h('img', { src: 'a/i_feather.webp', alt: tr('Перья') }), M.f), h('b', null, h('img', { src: M.exi, alt: '' }), M.ex)), h('div', { className: 'tact' }, h('button', { type: 'button', className: 'tb m', 'data-do': 'take' }, M.go), h('button', { type: 'button', className: 'tb', 'data-do': 'ask' }, tr('Спросить семью'))))));
  };

  /* ---------- наблюдения: те же правила, что в карте возможностей ---------- */
  const tops = (D) => D.days.length < 3 ? [] : D.fac.filter((f) => f.on && f.r >= .5).sort((a, b) => b.r - a.r), FEW = 'Пока сыграно мало дней, поэтому выводов нет. Карта начнёт проявляться после третьего дня.', NOT = 'Пока ни одна сторона не повторилась достаточно раз. Это нормально: наблюдений ещё мало.';
  function Radar({ D }) {
    const N = D.fac.length, mx = Math.max(8, ...D.fac.map((f) => f.d)), p = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / N; return [190 + Math.cos(a) * r, 165 + Math.sin(a) * r]; }, ring = (r) => D.fac.map((_, i) => p(i, r).map((v) => v.toFixed(1)).join()).join(' '), v = D.fac.map((f, i) => p(i, 10 + 110 * f.d / mx));
    return h('svg', { viewBox: '-46 8 472 314', className: 'trad', role: 'img', 'aria-label': D.fac.map((f) => tr(f.n) + ': ' + f.d).join(', ') }, [40, 80, 120].map((r) => h('polygon', { key: r, points: ring(r), fill: 'none', stroke: '#C3DDE5', strokeWidth: 2 })), h('polygon', { points: v.map((q) => q.map((x) => x.toFixed(1)).join()).join(' '), fill: '#1FCDB9', fillOpacity: .28, stroke: '#1FCDB9', strokeWidth: 4, strokeLinejoin: 'round' }), v.map((q, i) => h('circle', { key: i, cx: q[0], cy: q[1], r: 5, fill: '#00A894' })), D.fac.map((f, i) => { const m = p(i, 137); return h('text', { key: f.id, x: m[0], y: m[1] + 5, textAnchor: m[0] > 205 ? 'start' : m[0] < 175 ? 'end' : 'middle' }, tr(f.n)); }));
  }
  U['teen-code'] = () => {
    if (G.k().age === 2) return h(Folio);
    const V = G.view(), D = window.OrleRead(G.k()), t = tops(D)[0], ev = D.ev[D.ev.length - 1], made = D.art.concat(D.text).sort((a, b) => a.d - b.d).pop(), few = tr('Пока мало наблюдений'), day = (d) => T('День {d}', { d });
    const C = [['c1', 'Чаще других проявляется', t ? tr(t.n) : few, t ? tr(t.w) + '. ' + T('Замечено: {n} из {m} дней', { n: t.d, m: t.of }) : tr(D.days.length < 3 ? FEW : NOT)], ['c2', 'Как ты решаешь', ev ? tr(ev.a) : few, ev ? day(ev.d) + '. ' + tr(ev.q) : tr('Здесь появится твоё последнее решение.')], ['c3', 'Когда не вышло сразу', D.again ? tr('Пробуешь ещё раз') : few, D.again ? T('Задач, решённых не с первой попытки: {n}', { n: D.again }) : tr('Здесь будет видно, как ты возвращаешься к трудным задачам.')], ['c4', 'Что уже создано', made ? '«' + (made.n || tr(made.h)) + '»' : few, made ? day(made.d) + (made.n && made.h ? ' · ' + tr(made.h) : '') : tr('Здесь появится всё, что ты создашь в игре.')]];
    return h(Frame, { on: 'code', bg: X().dir + X().code + '.webp', small: tr('Собран из твоих решений, а не из анкет'), title: tr('Мой код') }, h('img', { className: 'tkid', src: V.full, alt: tr('Герой игрока') }),
      h('section', { className: 'tbox tcode' }, h('h2', null, T('Узор по сыгранным дням: {n}', { n: D.days.length })), h(Radar, { D }), h('p', null, tr('Это не диагноз и не ярлык. Чем дальше от центра, тем в большем числе дней сторона проявилась. Узор меняется вместе с тобой.'))),
      h('div', { className: 'tcs' }, C.map(([c, a, b, x]) => h('article', { key: c }, h('small', { className: c }, tr(a)), h('h3', null, b), h('p', null, x))), h('button', { type: 'button', className: 'tb', 'data-do': 'nav', 'data-arg': 'growth' }, tr('Вся карта возможностей'))));
  };

  /* ---------- портфолио 15–18: то, что подросток сделал сам, и стороны, которые уже проявились ---------- */
  function Folio() {
    const V = G.view(), D = window.OrleRead(G.k()), M = D.art.concat(D.text, D.pick).sort((a, b) => b.d - a.d), S = D.fac.filter((f) => f.d).sort((a, b) => b.d - a.d).slice(0, 5), mx = Math.max(8, ...D.fac.map((f) => f.d));
    const line = (m) => m.k === 'text' ? m.f.map((q) => q[1]).filter(Boolean).join(' · ') : m.k === 'pick' ? m.b.filter((q) => q[1].length).map((q) => tr(q[0]) + ': ' + q[1].map(tr).join(', ')).join(' · ') : m.it.map((q) => q[0]).join(' ');
    return h(Frame, { on: 'code', bg: X().dir + X().code + '.webp', small: tr('Собрано из сделанного, а не из анкет'), title: tr('Портфолио') }, h('img', { className: 'tkid', src: V.full, alt: tr('Герой игрока') }),
      h('div', { className: 'tcs tfol' }, M.length ? M.map((m, i) => h('article', { key: i }, h('b', null, T('День {d}', { d: m.d })), h('div', null, h('h3', null, m.k === 'art' && m.n ? '«' + m.n + '»' : tr(m.h)), h('p', null, line(m))))) : h('article', null, h('div', null, h('h3', null, tr('Здесь соберутся твои работы')), h('p', null, tr('Проекты, записи и решения попадут сюда сами, как только ты пройдёшь первые дни.'))))),
      h('section', { className: 'tbox tski' }, h('h2', null, tr('Что уже проявилось')), S.length ? S.map((f) => h('div', { key: f.id, className: 'tsk' }, h('span', null, tr(f.n)), h('i', null, h('u', { style: { width: Math.round(f.d / mx * 100) + '%' } })), h('small', null, T('дней: {n}', { n: f.d })))) : h('p', null, tr(FEW)), h('p', { className: 'end' }, tr('Это снимок на сегодня, а не оценка. Через полгода он будет другим.')), h('button', { type: 'button', className: 'tb', 'data-do': 'nav', 'data-arg': 'growth' }, tr('Вся карта возможностей')), h('button', { type: 'button', className: 'tb m', 'data-do': 'nav', 'data-arg': 'kin' }, tr('Что видит семья'))));
  }

  /* ---------- отчёт семье: только общие наблюдения, без ответов и записей ребёнка ---------- */
  function Report({ D }) {
    const t = tops(D), sup = (t.length ? t : D.fac.filter((f) => f.d).sort((a, b) => b.d - a.d)).slice(0, 2), few = D.days.length < 3, last = D.days[D.days.length - 1];
    const F = [['c1', 'Что проявляется чаще', few ? tr(FEW) : t.length ? t.slice(0, 3).map((f) => tr(f.n) + ': ' + T('Замечено: {n} из {m} дней', { n: f.d, m: f.of }).toLowerCase()).join('; ') + '.' : tr(NOT)], ['c2', 'Как встречает ошибку', D.again ? T('Возвращается к задаче после неудачной попытки: замечено раз — {n}.', { n: D.again }) + (D.help > 2 ? ' ' + tr('Пользуется подсказками, когда нужно. Это тоже умение.') : '') : tr('Пока мало наблюдений') + '.'], ['c3', 'Как поддержать', !few && sup.length ? sup.map((f) => tr(f.tip)).join('. ') + '.' : tr('Спросите, какой день запомнился больше всего и почему.')]];
    return h('div', { className: 'trep' }, h('div', { className: 'trl' }, F.map(([c, a, b]) => h('article', { key: c }, h('h3', { className: c }, tr(a)), h('p', null, b))), h('p', { className: 'tpriv' }, h(Ic, { n: 'lock', s: 24 }), h('span', null, tr('Личные ответы, записи и отметки о чувствах сюда не попадают. Это наблюдения из игры, а не диагностика.')))),
      h('section', { className: 'tbox' }, h('h2', null, tr('О чём поговорить')), h('p', null, tr(X().talk[0])), h('ul', null, [last ? T('Расскажи про день «{t}». Что пришлось менять?', { t: tr(DAYS()[last - 1].t) }) : tr('Каким получился твой герой и почему?'), tr(X().talk[1]), tr(X().talk[2])].map((q, i) => h('li', { key: i }, q))), h('div', { className: 'trf' }, h('p', null, tr(X().talk[3])), h('img', { src: X().arl, alt: '' })), !G.report && h('button', { type: 'button', className: 'tb', 'data-do': 'nav', 'data-arg': 'family' }, tr('Семейные дела'))));
  }
  window.OrleTeen.Report = Report;
  U['teen-kin'] = () => { const V = G.view(), D = window.OrleRead(G.k()); return h(Frame, { on: 'kin', lite: 1, small: V.name + ' · ' + T('пройдено дней: {n}', { n: D.days.length }), title: tr('Что видит семья') }, h(Report, { D })); };

  /* ---------- окна ---------- */
  const face = () => h('div', { key: 'f', className: 'mid' }, h('img', { src: X().arl, alt: '', style: { height: 130 } }));
  Object.assign(DLG, {
    exit: () => [face(), Title('Выйти из игры?', 'Всё сохранено. В следующий раз начнём с этого же места.'), btn(tr('Остаться в игре'), G.close), btn(tr('Выйти'), () => G.leave(), 'w')],
    later: () => [face(), Title('Отложить задание?', 'Всё сохранено. Продолжишь, когда захочешь.'), btn(tr('Продолжить задание'), G.close), btn(tr('К дням главы'), () => { G.close(); G.nav('journey'); }, 'w'), btn(tr('На карту'), () => { G.close(); G.nav('map'); }, 'w')],
    places: () => [Title('Места', 'Сюда можно заглянуть в любой момент, когда место уже открыто.'), h('div', { key: 1, className: 'two' }, Object.keys(G.LANDS).filter((l) => l !== 'academy').map((l) => { const ok = G.canVisit(l); return h('button', { key: l, type: 'button', className: 'row' + (ok ? '' : ' shut'), 'data-do': 'land', 'data-arg': l, onClick: ok ? G.close : undefined }, h('span', null, tr(G.LANDS[l].n), !ok && h('small', null, T('Откроется после миссии дня {d}', { d: G.landDay(l) }))), h(Ic, { n: ok ? 'next' : 'lock', s: 22 })); }))]
  });
  G.DO.exit = () => G.open('exit'); G.DO.places = () => G.open('places');
})();
