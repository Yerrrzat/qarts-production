// «Мир ÖRLE»: вход, кабинет семьи, подписка, афиша и админка. Сама игра — в /orle/. Клиент без сборки и фреймворков.
(() => {
  const app = document.getElementById('app');
  const BASE = window.CLUB_BASE || '/club', PUT = window.CLUB_SITE + 'put';
  const GAME = window.CLUB_SITE + 'orle/', CFG = window.PKS_CONFIG || {};
  const appPath = () => (location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length) : location.pathname).replace(/^\/index\.html$/, '/') || '/';
  const withBase = p => (p.startsWith('/') && !p.startsWith(BASE + '/') && p !== BASE ? BASE + p : p);
  const TOK = { get: k => localStorage.getItem('pks:t:' + k), set: (k, v) => (v ? localStorage.setItem('pks:t:' + k, v) : localStorage.removeItem('pks:t:' + k)) };
  /* Язык общий для всего сайта (i18n/lang.js), переводы — в i18n.js. h() сам переводит русские строки, T() — строки с подстановкой {x} */
  const inAdmin = () => /^\/admin/.test(appPath()), L = () => (inAdmin() ? 'ru' : LANG.get());
  const T = (s, o) => (inAdmin() ? s : LANG.t(s, o));
  const AGE = { '7-10': '7–10 лет', '11-14': '11–14 лет', '15-18': '15–18 лет' };
  const money = n => (Number(n) || 0).toLocaleString(L() === 'en' ? 'en-US' : 'ru-RU').replace(/\u00a0/g, ' ') + ' ₸';
  /* в Chrome нет казахских названий месяцев («2027 M01 25»), поэтому пишем их сами */
  const KK_M = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
  const date = s => { if (!s) return '—'; const d = new Date(s); return L() === 'kk' ? `${d.getFullYear()} жылғы ${d.getDate()} ${KK_M[d.getMonth()]}` : d.toLocaleDateString(L() === 'en' ? 'en-GB' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const ERR = { network: 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.', auth: 'Нужно войти заново.', wrong: 'Неверный email или пароль.', pin: 'Нужен PIN.', wrong_pin: 'PIN не подошёл.', pin_format: 'PIN — 4 цифры.', too_many: 'Слишком много попыток. Подождите 15 минут.', locked: 'Этот день откроется после предыдущего.', subscription: 'Этот день входит в подписку клуба.', contacts: 'Для безопасности нельзя писать телефоны, ссылки, ники в соцсетях и адреса.', nick: 'Придумай имя героя.', consent: 'Для офлайн-мероприятия нужно согласие законного представителя.', full: 'Мест больше нет.', already: 'Ребёнок уже записан.', too_long: 'Слишком длинный текст.', server_error: 'Ошибка на сервере. Мы её видим и исправим.', not_found: 'Не найдено.', ref: 'Укажите номер операции.', reason: 'Укажите причину.' };
  const terr = m => T(ERR[m] || m);

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'href' && typeof v === 'string') el.setAttribute(k, v.startsWith(PUT) || v.startsWith(GAME) ? v : withBase(v));   // «Путь к себе» и игра — отдельные страницы
      else el.setAttribute(k, v === true ? '' : k === 'alt' || k === 'placeholder' || k === 'aria-label' ? T(v) : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(T(String(kid))));
    return el;
  }
  const mount = (...n) => { app.replaceChildren(...n); window.scrollTo(0, 0); };
  const toast = msg => { const el = h('div', { class: 'toast', role: 'status' }, msg); document.body.append(el); setTimeout(() => el.remove(), 2800); };
  const busy = async (btn, fn) => { if (btn) btn.disabled = true; try { return await fn(); } catch (e) { toast(terr(e.message)); throw e; } finally { if (btn) btn.disabled = false; } };
  if (window.PKS_DEMO) document.addEventListener('DOMContentLoaded', () => document.body.prepend(h('div', { class: 'demo-bar' }, 'Демо-просмотр: данные хранятся только в этом браузере. Пароль админки — demo.')));

  async function api(method, path, body) {
    const req = { method, path, lang: LANG.get(), body: body || {}, auth: { pks: TOK.get('pks'), pkc: TOK.get('pkc'), pka: TOK.get('pka') } };
    let res;
    if (window.PKS_DEMO) res = JSON.parse(JSON.stringify(window.pksHandle_(JSON.parse(JSON.stringify(req)))));
    else try { res = await (await fetch(CFG.apiUrl, { method: 'POST', body: JSON.stringify({ pks: req }) })).json(); } catch (x) { const e = new Error('network'); e.status = 0; throw e; }
    for (const [k, v] of Object.entries(res.set || {})) TOK.set(k, v);
    if (res.status >= 400) { const e = new Error((res.data && res.data.error) || 'http_' + res.status); e.status = res.status; throw e; }
    return res.data;
  }
  const CC = {}; let C = null;
  const content = async () => { const l = L(); C = CC[l] || (CC[l] = await (await fetch(`${BASE}/content/${l}.json`)).json()); };

  // ---------- маршрутизация ----------
  const routes = [
    [/^\/$/, landing], [/^\/login$/, login], [/^\/family(?:\/(\w+))?$/, family],
    [/^\/c\/([\w-]+)(?:\/.*)?$/, play],
    [/^\/admin(?:\/(\w+))?$/, admin],
  ];
  function go(p, replace) { history[replace ? 'replaceState' : 'pushState']({}, '', withBase(p)); render(); }
  async function render() {
    head();
    await content();
    const p = appPath();
    for (const [re, fn] of routes) { const m = p.match(re); if (m) { try { await fn(...m.slice(1)); } catch (e) { if (e.status === 401 && !p.startsWith('/c/') && !p.startsWith('/admin')) return go('/login', true); mount(h('div', { class: 'wrap' }, h('p', { class: 'error' }, terr(e.message)), h('a', { href: '/', 'data-link': true }, '← В начало'))); } return; } }
    go('/', true);
  }
  document.addEventListener('click', e => { const a = e.target.closest('a[data-link]'); if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(a.getAttribute('href').replace(BASE, '') || '/'); } });
  window.addEventListener('popstate', render);

  /* ================= вход и главная ================= */
  function landing() {
    const logged = !!TOK.get('pks'), ages = [['7–10 лет', 'c', 'Тайна семи граней: пробудить остров, подружиться с чувствами и придумать своё.'], ['11–14 лет', 't', 'Код созидателей: команда, границы, ресурсы и первый собственный проект.'], ['15–18 лет', 'y', 'Интересы, профессии, переговоры и личный план на 90 дней.']];
    mount(h('div', { class: 'wrap' },
      h('section', { class: 'hero-land' },
        h('p', { class: 'eyebrow' }, 'Семейная игра · 7–18 лет'),
        h('h1', {}, 'Мир ÖRLE'),
        h('p', { class: 'lead' }, 'Орёл Арлан и его друзья ведут ребёнка через 30 дней приключений: загадки, проекты и семейные миссии.'),
        h('div', { class: 'row' }, logged ? h('a', { class: 'btn', href: '/family', 'data-link': true }, 'Открыть кабинет семьи') : h('a', { class: 'btn', href: '/login', 'data-link': true }, 'Войти и играть'),
          !logged && h('a', { class: 'btn ghost', href: PUT + '/start' }, 'Сначала диагностика «Путь к себе»'))),
      h('img', { class: 'world', src: GAME + 'a/b_map.webp', alt: 'Карта мира ÖRLE: летающие острова', width: 1440, height: 810 }),
      h('section', { class: 'grid3' }, ages.map(([t, k, d]) => h('div', { class: 'tile hero-age' }, h('img', { src: `${GAME}a/${k}_arlan.webp`, alt: '', loading: 'lazy' }), h('h3', {}, t), h('p', {}, d)))),
      h('section', { class: 'grid3' },
        h('div', { class: 'tile' }, h('h3', {}, 'Свой герой'), h('p', {}, 'Ребёнок собирает 3D-персонажа, получает значки и награды. Без рейтингов и сравнения детей.')),
        h('div', { class: 'tile' }, h('h3', {}, 'Вместе с семьёй'), h('p', {}, 'Семейные миссии и общий проект, а родителю — отчёт о том, что ребёнку интересно.')),
        h('div', { class: 'tile' }, h('h3', {}, 'Свой темп'), h('p', {}, 'От 5 до 30 минут в день по возрасту. Пропустили день — ничего не сгорает.'))),
      h('section', { class: 'prices' }, h('h2', {}, 'Семейная подписка'), h('p', {}, 'Первые 3 дня игры бесплатны. Одна подписка на родителя и всех детей.'),
        h('div', { class: 'grid2' },
          h('div', { class: 'tile' }, h('p', { class: 'big' }, money(5900), h('span', { class: 'muted' }, ' / месяц'))),
          h('div', { class: 'tile accent' }, h('p', { class: 'big' }, money(59000), h('span', { class: 'muted' }, ' / год')), h('p', { class: 'small' }, T('Выгода {m} по сравнению с помесячной оплатой.', { m: money(5900 * 12 - 59000) })))),
        h('p', { class: 'small muted' }, 'Встречи с экспертами, мастер-классы и экскурсии продаются отдельно в афише — для прохождения игры они не обязательны.'))));
  }
  function login() {
    const email = h('input', { type: 'email', autocomplete: 'email', required: true }), pass = h('input', { type: 'password', autocomplete: 'current-password', required: true });
    const err = h('p', { class: 'error', role: 'alert' });
    const btn = h('button', { class: 'btn', type: 'submit' }, 'Войти');
    mount(h('div', { class: 'wrap narrow' }, h('h2', {}, 'Вход для родителя'), h('p', { class: 'muted' }, 'Тот же email и пароль, что в «Пути к себе».'),
      h('form', { class: 'form', onsubmit: async e => { e.preventDefault(); err.textContent = ''; btn.disabled = true; try { await api('POST', '/api/login', { email: email.value, password: pass.value }); go('/family'); } catch (x) { err.textContent = terr(x.message); btn.disabled = false; } } },
        h('label', {}, 'Email', email), h('label', {}, 'Пароль', pass), err, btn),
      h('p', { class: 'small' }, 'Нет аккаунта? ', h('a', { href: PUT + '/start' }, 'Начните с бесплатной диагностики'), ' — после неё ребёнок появится в игре.')));
  }

  /* ================= кабинет родителя ================= */
  async function family(tab = 'kids') {
    const F = await api('GET', '/api/club/family');
    const O = await api('GET', '/api/club/orle'); F.children.forEach(k => Object.assign(k, { orle: O.children.find(x => x.id === k.id) || { done: 0 } }));
    const tabs = [['kids', 'Дети'], ['sub', 'Подписка'], ['events', 'Афиша'], ['remind', 'Напоминания'], ['help', 'Материалы'], ['privacy', 'Приватность']];
    const body = h('div', { class: 'tabbody' });
    mount(h('div', { class: 'wrap wide' },
      h('div', { class: 'cab-head' }, h('div', {}, h('p', { class: 'eyebrow' }, 'Кабинет семьи'), h('h2', {}, F.family.parent_name ? T('Здравствуйте, {n}', { n: F.family.parent_name }) : 'Кабинет семьи')),
        h('div', { class: 'subpill ' + (F.sub.active ? 'on' : 'off') }, F.sub.active ? T('Подписка до {d}', { d: date(F.sub.endsAt) }) : F.sub.requested ? 'Заявка на подписку' : T('Бесплатно: первые {n} дней', { n: F.settings.freeDays }))),
      h('nav', { class: 'tabs', role: 'tablist' }, tabs.map(([k, l]) => h('a', { href: '/family/' + k, 'data-link': true, role: 'tab', 'aria-selected': String(k === tab), class: k === tab ? 'on' : '' }, l))),
      body,
      h('p', { class: 'small muted foot-links' }, h('a', { href: PUT + '/family' }, 'Диагностика «Путь к себе»'), ' · ', h('a', { href: '#', onclick: async e => { e.preventDefault(); await api('POST', '/api/logout'); go('/'); } }, 'Выйти'))));
    const TAB = { kids: famKids, sub: famSub, events: famEvents, remind: famRemind, help: famHelp, privacy: famPrivacy }[tab] || famKids;
    body.append(...[].concat(await TAB(F)));
  }
  function famKids(F) {
    if (!F.children.length) return h('div', { class: 'tile' }, h('p', {}, 'В семье пока нет детских профилей. Профиль появляется после регистрации ребёнка в «Пути к себе» — там же определяется возрастная группа.'), h('a', { class: 'btn', href: PUT + '/family' }, 'Добавить ребёнка'));
    return F.children.map(k => {
      const n = k.orle.done, link = `${location.origin}${BASE}/c/${k.token}`, i = ['7-10', '11-14', '15-18'].indexOf(k.ageGroup);
      return h('article', { class: 'kid' },
        h('div', { class: 'kid-top' }, h('img', { class: 'kid-pic', src: `${GAME}a/kid_head${['_0', '', '_2'][i]}.webp`, alt: '' }),
          h('div', {}, h('h3', {}, k.name), h('p', { class: 'small muted' }, T('{a} · пройдено {n} из 30 дней', { a: T(AGE[k.ageGroup]), n }), k.orle.at ? ' ' + T('· последняя игра {d}', { d: date(k.orle.at) }) : ''),
            h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(n / 30 * 100)}%` })))),
        h('div', { class: 'row' },
          h('a', { class: 'btn small', href: '/c/' + k.token, 'data-link': true }, 'Играть на этом устройстве'),
          h('button', { class: 'btn small ghost', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(link); toast('Ссылка для ребёнка скопирована'); } }, 'Ссылка для устройства ребёнка'),
          n > 0 && h('a', { class: 'btn small ghost', href: `${GAME}?p=${k.id}` }, 'Отчёт по игре')),
        i > 0 && h('p', { class: 'small muted' }, 'Тексты и решения подростка личные: в отчёте видно только, какие стороны проявились.'));
    });
  }
  async function famSub(F) {
    const s = F.sub, pays = await api('GET', '/api/club/payments');
    const wa = plan => `https://wa.me/${F.settings.supportWhatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(T('Здравствуйте! Хочу оплатить подписку «Мир ÖRLE»: {p}. Email в кабинете: {e}', { p: T(plan === 'year' ? 'год — 59 000 ₸' : 'месяц — 5 900 ₸'), e: F.family.email }))}`;
    const plan = (id, price, label, note) => h('div', { class: 'tile plan-card' + (id === 'year' ? ' accent' : '') }, h('h3', {}, label), h('p', { class: 'big' }, money(price)), h('p', { class: 'small muted' }, note),
      h('button', { class: 'btn', onclick: async e => { await busy(e.target, () => api('POST', '/api/club/sub/request', { plan: id })); go('/family/sub', true); } }, s.active ? 'Продлить' : 'Оформить'));
    return [
      h('div', { class: 'tile' }, h('h3', {}, 'Статус'),
        s.active ? h('p', {}, T(s.plan === 'year' ? 'Подписка активна: годовая, оплачено до {d}.' : 'Подписка активна: месячная, оплачено до {d}.', { d: date(s.endsAt) }), s.cancelled ? ' Продление отменено — доступ сохранится до конца оплаченного периода.' : '') : h('p', {}, T('Подписки нет. Бесплатно доступны первые {n} дней игры.', { n: F.settings.freeDays })),
        s.requested && h('div', { class: 'note' }, h('p', {}, h('b', {}, T(s.requested.plan === 'year' ? 'Заявка: год — {m}.' : 'Заявка: месяц — {m}.', { m: money(s.requested.amount) })), ' Оплата сейчас проходит через Kaspi: напишите нам в WhatsApp, мы пришлём реквизиты. Доступ откроется сразу после подтверждения оплаты администратором.'),
          F.settings.kaspiNote && h('p', { class: 'small' }, F.settings.kaspiNote), h('a', { class: 'btn small', href: wa(s.requested.plan), target: '_blank', rel: 'noopener' }, 'Написать в WhatsApp')),
        h('p', { class: 'small muted' }, 'Автоматических списаний нет: вы продлеваете подписку сами, а мы напомним на email за 3 дня до конца периода. Смена тарифа не сокращает уже оплаченный период — новый начнётся после него.'),
        (s.active && !s.cancelled || s.requested) && h('button', { class: 'linkbtn', onclick: async e => { if (!confirm(T(s.requested && !s.active ? 'Отменить заявку?' : 'Отменить продление? Доступ сохранится до конца оплаченного периода.'))) return; await busy(e.target, () => api('POST', '/api/club/sub/cancel')); go('/family/sub', true); } }, s.requested && !s.active ? 'Отменить заявку' : 'Отменить продление')),
      h('div', { class: 'grid2' }, plan('month', 5900, 'Месяц', 'Родитель и все дети: игра, семейные миссии, отчёты.'), plan('year', 59000, 'Год', T('12 месяцев доступа. Выгода {m} по сравнению с помесячной оплатой.', { m: money(5900 * 12 - 59000) }))),
      h('div', { class: 'tile' }, h('h3', {}, 'История платежей'), pays.length ? h('table', { class: 'tbl' }, h('tr', {}, h('th', {}, 'Дата'), h('th', {}, 'Что'), h('th', {}, 'Сумма'), h('th', {}, 'Период')),
        pays.map(p => h('tr', {}, h('td', {}, date(p.at)), h('td', {}, { sub_month: 'Подписка: месяц', sub_year: 'Подписка: год', event: 'Мероприятие', refund: 'Возврат' }[p.kind] || p.kind, p.status === 'failed' ? ' (не прошёл)' : ''), h('td', {}, (p.kind === 'refund' ? '−' : '') + money(p.amount)), h('td', { class: 'small' }, p.from && p.kind !== 'event' ? `${date(p.from)} — ${date(p.to)}` : '')))) : h('p', { class: 'muted' }, 'Платежей пока нет.'))];
  }
  async function famEvents(F) {
    const E = await api('GET', '/api/club/events');
    if (!E.events.length) return h('div', { class: 'tile' }, h('p', {}, 'Пока нет запланированных мероприятий. Встречи с экспертами, мастер-классы и экскурсии появятся здесь.'), h('p', { class: 'small muted' }, 'Мероприятия оплачиваются отдельно и не обязательны для прохождения игры.'));
    return [h('p', { class: 'small muted' }, 'Мероприятия оплачиваются отдельно и не обязательны для прохождения игры. ', E.member ? 'Для семей с подпиской действуют специальные цены.' : ''),
      ...E.events.map(ev => {
        const kid = h('select', {}, F.children.map(k => h('option', { value: k.id }, k.name)));
        const consent = h('input', { type: 'checkbox' });
        const price = E.member && ev.member_price != null ? ev.member_price : ev.price;
        return h('article', { class: 'tile event' + (ev.status === 'cancelled' ? ' cancelled' : '') },
          ev.image && h('img', { src: ev.image, alt: '', class: 'poster', loading: 'lazy' }),
          h('p', { class: 'eyebrow' }, ev.format === 'offline' ? 'Офлайн' : 'Онлайн', ' · ', ev.age), h('h3', {}, ev.title),
          h('p', { class: 'small' }, `${ev.date ? date(ev.date) : ''} ${ev.time || ''}`, ev.place ? ` · ${ev.place}` : ''), ev.descr && h('p', {}, ev.descr),
          h('p', {}, h('b', {}, price ? money(price) : 'Бесплатно'), E.member && ev.member_price != null && ev.member_price !== ev.price ? h('span', { class: 'muted small' }, ' ' + T('(обычная цена {m})', { m: money(ev.price) })) : '', ev.left != null ? h('span', { class: 'muted small' }, ' ' + T('· мест: {n}', { n: ev.left })) : ''),
          ev.cancel_rules && h('p', { class: 'small muted' }, 'Отмена: ', ev.cancel_rules),
          ev.mine.map(r => h('p', { class: 'note' }, T('Записан: {n} — ' + ({ pending: 'ждёт оплаты', confirmed: 'участие подтверждено', attended: 'посетил' }[r.status] || r.status), { n: (F.children.find(k => k.id === r.child_id) || {}).name }), r.status !== 'attended' ? h('button', { class: 'linkbtn', onclick: async e => { if (!confirm(T('Отменить регистрацию?'))) return; const x = await busy(e.target, () => api('POST', `/api/club/regs/${r.id}/cancel`)); if (x.refundByAdmin) toast('Возврат оплаты — по правилам события, мы свяжемся с вами.'); go('/family/events', true); } }, ' Отменить') : '')),
          ev.status === 'published' && (ev.left == null || ev.left > 0) && F.children.length ? h('div', { class: 'reg' }, h('label', {}, 'Кто пойдёт', kid),
            ev.format === 'offline' && h('label', { class: 'check' }, consent, h('span', { class: 'small' }, 'Я законный представитель и даю согласие на участие ребёнка. Ребёнок до 14 лет приходит в сопровождении взрослого; передача ребёнка после мероприятия — только сопровождающему.')),
            h('button', { class: 'btn small', onclick: async e => { const r = await busy(e.target, () => api('POST', `/api/club/events/${ev.id}/register`, { childId: Number(kid.value), consent: consent.checked })); toast(r.reg.status === 'pending' ? 'Регистрация создана. Оплату подтвердит администратор.' : 'Вы записаны!'); go('/family/events', true); } }, 'Записаться')) : ev.status === 'published' ? h('p', { class: 'muted small' }, 'Мест нет') : null);
      })];
  }
  function famRemind(F) {
    const r = F.reminders, days = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
    const fq = h('select', {}, [['off', 'Выключены'], ['weekly', 'Раз в неделю'], ['twice', 'Два раза в неделю']].map(([v, l]) => h('option', { value: v, selected: r.freq === v }, l)));
    const wd = h('select', {}, days.map((d, i) => h('option', { value: i, selected: r.weekday === i }, d)));
    const hr = h('select', {}, Array.from({ length: 13 }, (_, i) => i + 8).map(x => h('option', { value: x, selected: r.hour === x }, `${x}:00`)));
    const btn = h('button', { class: 'btn', type: 'submit' }, 'Сохранить');
    return h('form', { class: 'form tile', onsubmit: async e => { e.preventDefault(); await busy(btn, () => api('PUT', '/api/club/reminders', { freq: fq.value, weekday: Number(wd.value), hour: Number(hr.value) })); toast('Сохранено'); } },
      h('h3', {}, 'Напоминания на email'), h('p', {}, T('Письмо придёт на {e}: какой день следующий у каждого ребёнка. Без давления: пропуски — это нормально, прогресс не сгорает.', { e: F.family.email })),
      h('label', {}, 'Как часто', fq), h('label', {}, 'День', wd), h('label', {}, 'Время (Астана)', hr),
      h('p', { class: 'small muted' }, 'При «два раза в неделю» второе письмо придёт через 3 дня после выбранного. Мы не присылаем ежедневных уведомлений.'), btn);
  }
  function famHelp() {
    return [...C.parentNotes.map(n => h('div', { class: 'tile' }, h('h3', {}, n.title), h('p', {}, n.text))),
      h('h3', {}, 'Библиотека возможностей'), h('div', { class: 'grid2' }, C.library.map(l => h('div', { class: 'tile' }, h('p', { class: 'eyebrow' }, l.kind), h('h3', {}, l.title), h('p', {}, l.text))))];
  }
  function famPrivacy() {
    return h('div', { class: 'tile' }, h('h3', {}, 'Согласия и приватность'),
      h('ul', {}, h('li', {}, 'Мы собираем минимум: email родителя, имя или ник ребёнка, возраст, ответы в игре.'), h('li', {}, 'Ответы детей 11–18 лет по умолчанию видны только им.'), h('li', {}, 'Дети не переписываются между собой. Командная доска анонимна и проходит модерацию.'), h('li', {}, 'Проекты попадают в галерею только с вашего отдельного согласия.'), h('li', {}, 'Данные хранятся в защищённой базе на сервере в Казахстане.')),
      h('p', {}, 'Отозвать согласие и удалить все данные семьи (диагностика и игра) можно в кабинете «Пути к себе».'), h('a', { class: 'btn ghost small', href: PUT + '/family' }, 'Открыть управление данными'));
  }

  /* ================= игра ребёнка ================= */
  async function pinGate(token, S) {
    const pin = h('input', { inputmode: 'numeric', maxlength: 4, pattern: '\\d{4}', autocomplete: 'off', class: 'pin' }), err = h('p', { class: 'error', role: 'alert' });
    mount(h('div', { class: 'wrap narrow center' }, h('h2', {}, T('Привет, {n}!', { n: S.name })), h('p', {}, S.pinSet ? 'Введи свой PIN из «Пути к себе».' : 'Придумай PIN из 4 цифр — он защитит твою игру.'),
      h('form', { onsubmit: async e => { e.preventDefault(); try { await api('POST', `/api/child/${token}/pin`, { pin: pin.value }); render(); } catch (x) { err.textContent = terr(x.message); } } }, pin, err, h('button', { class: 'btn' }, 'Войти'))));
  }
  // ссылка ребёнка: спросить PIN, если он нужен, и открыть игру
  async function play(token) {
    const S = await api('GET', `/api/club/c/${token}`);
    if (!S.authed) return pinGate(token, S);
    location.replace(`${GAME}?c=${encodeURIComponent(token)}`);
  }

  /* ================= администратор ================= */
  async function admin(tab = 'finance') {
    if (!TOK.get('pka')) {
      const pw = h('input', { type: 'password', autocomplete: 'current-password' }), err = h('p', { class: 'error' });
      return mount(h('div', { class: 'wrap narrow' }, h('h2', {}, 'Администратор «Мир ÖRLE»'), h('form', { class: 'form', onsubmit: async e => { e.preventDefault(); try { await api('POST', '/api/admin/login', { password: pw.value }); render(); } catch (x) { err.textContent = terr(x.message); } } }, h('label', {}, 'Пароль', pw), err, h('button', { class: 'btn' }, 'Войти'))));
    }
    const tabs = [['finance', 'Финансы'], ['calc', 'Калькулятор'], ['families', 'Семьи и подписки'], ['payments', 'Платежи'], ['events', 'Мероприятия'], ['expenses', 'Расходы'], ['activity', 'Активность'], ['settings', 'Настройки']];
    const save = (key, name) => h('button', { class: 'btn small', onclick: async e => {
      const r = await busy(e.target, () => api('GET', '/api/club/admin/report')), u = URL.createObjectURL(new Blob(['\ufeff' + r[key]], { type: 'text/csv;charset=utf-8' })), a = h('a', { href: u, download: `orle-${name}-${new Date().toLocaleDateString('sv')}.csv` });
      a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    } }, key === 'game' ? 'Игра' : 'Оплаты');
    const files = h('div', { class: 'tile', hidden: true }, h('p', { class: 'small muted' }, 'Файлы откроются в Excel и Google Таблицах. Имён, почты и личных ответов в них нет.'), h('div', { class: 'row' }, save('game', 'igra'), save('pay', 'oplaty')));
    const body = h('div', { class: 'tabbody' });
    mount(h('div', { class: 'wrap wide admin' }, h('div', { class: 'cab-head' }, h('h2', {}, '«Мир ÖRLE» · администрирование'), h('button', { class: 'btn small ghost', 'aria-expanded': 'false', onclick: e => { files.hidden = !files.hidden; e.target.setAttribute('aria-expanded', String(!files.hidden)); } }, 'Скачать отчёт'), h('button', { class: 'linkbtn', onclick: async () => { await api('POST', '/api/admin/logout'); TOK.set('pka', null); render(); } }, 'Выйти')), files,
      h('nav', { class: 'tabs' }, tabs.map(([k, l]) => h('a', { href: '/admin/' + k, 'data-link': true, class: k === tab ? 'on' : '' }, l))), body));
    try { body.append(...[].concat(await ({ finance: aFinance, calc: aCalc, families: aFamilies, payments: aPayments, events: aEvents, expenses: aExpenses, activity: aActivity, settings: aSettings }[tab] || aFinance)())); }
    catch (e) { if (e.status === 401) { TOK.set('pka', null); return render(); } throw e; }
  }
  const kpi = (label, val, note) => h('div', { class: 'kpi' }, h('span', { class: 'small muted' }, label), h('b', {}, val), note && h('span', { class: 'small muted' }, note));
  async function aFinance() {
    const f = await api('GET', '/api/club/admin/finance');
    const months = Object.keys(f.byMonth).sort().reverse();
    return [h('div', { class: 'kpis' }, kpi('Семей', f.families), kpi('Активных подписок', f.activeSubs, `месяц ${f.activeMonth} · год ${f.activeYear}`), kpi('Заявок на оплату', f.requested), kpi('Новых оплат', f.newPayments), kpi('Продлений', f.renewals), kpi('Отмен продления', f.cancellations), kpi('Неуспешных платежей', f.failed)),
      h('h3', {}, 'Деньги (за всё время)'),
      h('div', { class: 'kpis' }, kpi('Продажи: месяц', money(f.salesMonth)), kpi('Продажи: год', money(f.salesYear)), kpi('Продажи: мероприятия', money(f.salesEvents)), kpi('Возвраты', money(f.refunds)), kpi('Комиссии', money(f.fees)), kpi('Фактические поступления', money(f.cashIn), 'продажи − возвраты − комиссии'), kpi('Операционные расходы', money(f.expenses)), kpi('Обязательства по будущему доступу', money(f.deferred), 'оплачено, но ещё не оказано'), kpi('Повторяющаяся выручка в месяц', money(f.recurringMonthly), 'год = 59 000 / 12')),
      h('h3', {}, 'По месяцам'), h('p', { class: 'small muted' }, 'Подписки распределены по дням периода обслуживания: годовая оплата не считается выручкой одного месяца. Налоги не рассчитываются — ставки нужно подтвердить с бухгалтером.'),
      months.length ? h('table', { class: 'tbl' }, h('tr', {}, ['Месяц', 'Поступления', 'Возвраты', 'Комиссии', 'Выручка подписок (по периоду)', 'Мероприятия', 'Расходы', 'Расчётный результат'].map(x => h('th', {}, x))),
        months.map(m => { const v = f.byMonth[m]; return h('tr', {}, h('td', {}, m), h('td', {}, money(v.cash)), h('td', {}, money(v.refunds)), h('td', {}, money(v.fees)), h('td', {}, money(v.recognized)), h('td', {}, money(v.events)), h('td', {}, money(v.expenses)), h('td', {}, h('b', {}, money(v.result)))); })) : h('p', { class: 'muted' }, 'Платежей пока нет.')];
  }
  function aCalc() {
    const P = { m: 5900, y: 59000 };
    const fields = [['share_y', 'Доля годовых подписчиков, %', 30], ['churn', 'Отток месячных в месяц, %', 10], ['fee', 'Комиссия платёжной системы, %', ''], ['platform', 'Платформа, ₸/мес', ''], ['support', 'Техподдержка, ₸/мес', ''], ['content', 'Контент, ₸/мес', ''], ['moderation', 'Модерация, ₸/мес', ''], ['events', 'Мероприятия, ₸/мес', ''], ['ads', 'Реклама, ₸/мес', ''], ['other', 'Другие расходы, ₸/мес', '']];
    const inp = {}; const out = h('div', {});
    const num = k => Number(inp[k].value) || 0;
    const calc = () => {
      const fixed = ['platform', 'support', 'content', 'moderation', 'events', 'ads', 'other'].reduce((a, k) => a + num(k), 0), fee = num('fee') / 100, sy = num('share_y') / 100, churn = num('churn') / 100;
      const perFamily = (1 - sy) * P.m + sy * P.y / 12, net = perFamily * (1 - fee);
      const be = net > 0 ? Math.ceil(fixed / net) : null;
      const rows = [50, 100, 150, 300, 500, 1000].map(N => { const rev = N * perFamily, fees = rev * fee, res = rev - fees - fixed; return h('tr', {}, h('td', {}, N), h('td', {}, money(Math.round(rev))), h('td', {}, money(Math.round(fees))), h('td', {}, money(fixed)), h('td', { class: res < 0 ? 'neg' : '' }, h('b', {}, money(Math.round(res))))); });
      const sens = [0, 0.05, 0.1, 0.2].map(c => { const N = 300, m6 = N * (1 - sy) * Math.pow(1 - c, 6) + N * sy; const rev = (N * (1 - sy) * Math.pow(1 - c, 6)) * P.m + N * sy * P.y / 12; return h('tr', {}, h('td', {}, `${c * 100}%`), h('td', {}, Math.round(m6)), h('td', {}, money(Math.round(rev * (1 - fee) - fixed)))); });
      out.replaceChildren(h('div', { class: 'kpis' }, kpi('Средний доход с семьи в месяц', money(Math.round(perFamily))), kpi('Постоянные расходы в месяц', money(fixed)), kpi('Точка безубыточности', be == null ? '—' : `${be} семей`)),
        h('h3', {}, 'Сценарии (месяц)'), h('table', { class: 'tbl' }, h('tr', {}, ['Семей', 'Выручка', 'Комиссии', 'Постоянные расходы', 'Операционный результат'].map(x => h('th', {}, x))), rows),
        h('h3', {}, 'Чувствительность к оттоку (300 семей, через 6 месяцев)'), h('table', { class: 'tbl' }, h('tr', {}, ['Отток в месяц', 'Осталось семей', 'Результат в месяц'].map(x => h('th', {}, x))), sens),
        h('p', { class: 'small muted' }, 'Все расходы вводятся вами — по умолчанию нули, а не придуманные цифры. Налоги не учитываются до проверки с бухгалтером. Отток применяется только к месячным подписчикам.'));
    };
    const form = h('div', { class: 'form grid2 tile' }, fields.map(([k, l, v]) => h('label', {}, l, inp[k] = h('input', { type: 'number', min: 0, value: v, oninput: calc }))));
    calc();
    return [h('p', {}, 'Калькулятор финансовых сценариев. Цены фиксированы: 5 900 ₸ в месяц и 59 000 ₸ в год.'), form, out];
  }
  async function aFamilies() {
    const F = await api('GET', '/api/club/admin/families'), O = Object.fromEntries((await api('GET', '/api/club/admin/orle')).map(x => [x.id, x]));
    if (!F.length) return h('p', { class: 'muted' }, 'Семей пока нет.');
    return h('div', {}, F.map(f => {
      const plan = h('select', {}, h('option', { value: 'sub_month' }, 'Месяц — 5 900 ₸'), h('option', { value: 'sub_year', selected: f.sub.requested && f.sub.requested.plan === 'year' }, 'Год — 59 000 ₸'));
      const ref = h('input', { placeholder: 'Номер операции Kaspi / чека' }), fee = h('input', { type: 'number', min: 0, placeholder: 'Комиссия, ₸' }), method = h('select', {}, ['kaspi', 'перевод', 'наличные', 'другое'].map(x => h('option', {}, x)));
      const form = h('div', { class: 'payform', hidden: true }, plan, method, ref, fee,
        h('button', { class: 'btn small', onclick: async e => { const r = await busy(e.target, () => api('POST', '/api/club/admin/pay', { family_id: f.id, kind: plan.value, amount: plan.value === 'sub_year' ? 59000 : 5900, ref: ref.value, fee: Number(fee.value) || 0, method: method.value })); toast(r.duplicate ? 'Этот платёж уже был записан' : r.renewal ? 'Продление записано' : 'Подписка активирована'); go('/admin/families', true); } }, 'Подтвердить оплату'),
        h('button', { class: 'linkbtn', onclick: async e => { if (!ref.value && !confirm('Записать неуспешный платёж без номера?')) return; await busy(e.target, () => api('POST', '/api/club/admin/pay-failed', { family_id: f.id, kind: plan.value, amount: plan.value === 'sub_year' ? 59000 : 5900, ref: ref.value, method: method.value })); toast('Записано'); } }, 'Платёж не прошёл'));
      return h('article', { class: 'tile fam' + (f.sub.requested ? ' req' : '') },
        h('div', { class: 'row between' }, h('div', {}, h('b', {}, f.parent_name || '—'), ' ', h('span', { class: 'muted small' }, f.email), h('p', { class: 'small' }, f.children.map(c => `${c.name} (${c.ageGroup}, дней ${(O[c.id] || {}).done || 0}${O[c.id] && O[c.id].prizes.length ? ', награды: ' + O[c.id].prizes.join(', ') : ''})`).join(' · ') || 'без детей')),
          h('div', { class: 'small right' }, f.sub.active ? h('span', { class: 'pill on' }, `${f.sub.plan === 'year' ? 'год' : 'месяц'} до ${date(f.sub.endsAt)}${f.sub.cancelled ? ' · продление отменено' : ''}`) : h('span', { class: 'pill' }, 'без подписки'),
            f.sub.requested && h('p', { class: 'pill req' }, `Заявка: ${f.sub.requested.plan === 'year' ? 'год' : 'месяц'} · ${date(f.sub.requested.at)}`))),
        h('button', { class: 'linkbtn', onclick: () => (form.hidden = !form.hidden) }, 'Записать оплату'), form);
    }));
  }
  async function aPayments() {
    const P = await api('GET', '/api/club/admin/payments');
    if (!P.length) return h('p', { class: 'muted' }, 'Платежей пока нет.');
    const refunded = new Set(P.filter(p => p.refund_of).map(p => p.refund_of));
    return h('table', { class: 'tbl' }, h('tr', {}, ['№', 'Дата', 'Семья', 'Вид', 'Сумма', 'Комиссия', 'Статус', 'Операция', 'Период', ''].map(x => h('th', {}, x))),
      P.map(p => h('tr', {}, h('td', {}, p.id), h('td', {}, date(p.created_at)), h('td', {}, p.family_id), h('td', {}, { sub_month: 'месяц', sub_year: 'год', event: 'мероприятие', refund: 'возврат' }[p.kind] || p.kind), h('td', {}, money(p.amount)), h('td', {}, money(p.fee)), h('td', {}, p.status), h('td', { class: 'small' }, p.ref), h('td', { class: 'small' }, p.service_from && p.kind.startsWith('sub') ? `${date(p.service_from)} — ${date(p.service_to)}` : ''),
        h('td', {}, p.status === 'paid' && !refunded.has(p.id) ? h('button', { class: 'linkbtn', onclick: async e => { const amt = prompt('Сумма возврата, ₸', p.amount); if (!amt) return; const end = p.kind.startsWith('sub') && confirm('Закрыть доступ по этой оплате сейчас?'); await busy(e.target, () => api('POST', `/api/club/admin/refund/${p.id}`, { amount: Number(amt), endAccess: end })); go('/admin/payments', true); } }, 'Возврат') : ''))));
  }
  async function aEvents() {
    const E = await api('GET', '/api/club/admin/events');
    const editor = ev => {
      ev = ev || { format: 'online', status: 'draft' };
      const f = {}; const fld = (k, l, attrs) => h('label', {}, l, f[k] = attrs && attrs.tag === 'select' ? h('select', {}, attrs.opts.map(([v, t]) => h('option', { value: v, selected: String(ev[k]) === v }, t))) : attrs && attrs.tag === 'textarea' ? h('textarea', { rows: 3 }, ev[k] || '') : h('input', Object.assign({ value: ev[k] == null ? '' : ev[k] }, attrs || {})));
      return h('form', { class: 'form tile grid2', onsubmit: async e => { e.preventDefault(); const event = {}; for (const k in f) event[k] = f[k].value; await busy(e.submitter, () => ev.id ? api('PUT', `/api/club/admin/events/${ev.id}`, { event }) : api('POST', '/api/club/admin/events', { event })); toast('Сохранено'); go('/admin/events', true); } },
        fld('title', 'Название'), fld('format', 'Формат', { tag: 'select', opts: [['online', 'Онлайн'], ['offline', 'Офлайн']] }), fld('descr', 'Описание', { tag: 'textarea' }), fld('age', 'Возраст', { placeholder: '7–10, 11–14, 15–18 или «все»' }),
        fld('date', 'Дата', { type: 'date' }), fld('time', 'Время', { type: 'time' }), fld('place', 'Место (для офлайн)'), fld('image', 'Ссылка на афишу (картинка)'),
        fld('price', 'Цена, ₸ (0 — бесплатно)', { type: 'number', min: 0 }), fld('member_price', 'Цена для семей с подпиской, ₸', { type: 'number', min: 0 }), fld('seats', 'Мест (пусто — без ограничения)', { type: 'number', min: 0 }),
        fld('cancel_rules', 'Правила отмены'), fld('status', 'Статус', { tag: 'select', opts: [['draft', 'Черновик'], ['published', 'Опубликовано'], ['cancelled', 'Отменено'], ['done', 'Прошло']] }),
        h('button', { class: 'btn' }, ev.id ? 'Сохранить' : 'Создать мероприятие'));
    };
    const box = h('div', {});
    return [h('button', { class: 'btn small', onclick: () => box.replaceChildren(editor()) }, '+ Новое мероприятие'), box,
      ...E.map(ev => { const regs = h('div', {}); return h('article', { class: 'tile' }, h('div', { class: 'row between' }, h('div', {}, h('b', {}, ev.title), h('p', { class: 'small muted' }, `${ev.format} · ${ev.date || ''} ${ev.time || ''} · ${ev.price ? money(ev.price) : 'бесплатно'} · ${ev.status} · записей ${ev.regs}${ev.seats ? '/' + ev.seats : ''} · оплачено ${money(ev.paid)}`)),
        h('div', {}, h('button', { class: 'linkbtn', onclick: () => box.replaceChildren(editor(ev)) }, 'Изменить'), ' ', h('button', { class: 'linkbtn', onclick: async () => { const R = await api('GET', `/api/club/admin/events/${ev.id}/regs`); regs.replaceChildren(R.length ? h('table', { class: 'tbl' }, h('tr', {}, ['Ребёнок', 'Родитель', 'Сумма', 'Статус', 'Согласие', ''].map(x => h('th', {}, x))), R.map(r => h('tr', {}, h('td', {}, `${r.child} (${r.ageGroup})`), h('td', { class: 'small' }, `${r.parent || ''} ${r.email}`), h('td', {}, money(r.amount)), h('td', {}, r.status), h('td', { class: 'small' }, r.consent_at ? date(r.consent_at) : '—'),
          h('td', {}, r.status === 'pending' && h('button', { class: 'linkbtn', onclick: async e => { const ref = prompt('Номер операции оплаты'); if (!ref) return; await busy(e.target, () => api('POST', `/api/club/admin/regs/${r.id}`, { status: 'paid', ref, amount: r.amount })); toast('Оплата подтверждена'); } }, 'Оплачено'), ' ',
            r.status === 'confirmed' && h('button', { class: 'linkbtn', onclick: async e => { await busy(e.target, () => api('POST', `/api/club/admin/regs/${r.id}`, { status: 'attended' })); toast('Отмечено'); } }, 'Пришёл'), ' ',
            r.status !== 'cancelled' && h('button', { class: 'linkbtn', onclick: async e => { if (!confirm('Отменить регистрацию?')) return; await busy(e.target, () => api('POST', `/api/club/admin/regs/${r.id}`, { status: 'cancelled' })); toast('Отменено'); } }, 'Отменить'))))) : h('p', { class: 'muted' }, 'Регистраций нет.')); } }, 'Участники'))), regs); })];
  }
  async function aExpenses() {
    const X = await api('GET', '/api/club/admin/expenses');
    const m = h('input', { type: 'month', value: new Date().toISOString().slice(0, 7) }), cat = h('select', {}, ['Платформа', 'Техподдержка', 'Контент', 'Модерация', 'Мероприятия', 'Реклама', 'Прочее'].map(x => h('option', {}, x))), amt = h('input', { type: 'number', min: 1 }), note = h('input', { placeholder: 'Комментарий' });
    return [h('form', { class: 'form tile grid2', onsubmit: async e => { e.preventDefault(); await busy(e.submitter, () => api('POST', '/api/club/admin/expenses', { month: m.value, category: cat.value, amount: Number(amt.value), note: note.value })); go('/admin/expenses', true); } }, h('label', {}, 'Месяц', m), h('label', {}, 'Статья', cat), h('label', {}, 'Сумма, ₸', amt), h('label', {}, 'Комментарий', note), h('button', { class: 'btn' }, 'Добавить расход')),
      X.length ? h('table', { class: 'tbl' }, h('tr', {}, ['Месяц', 'Статья', 'Сумма', 'Комментарий', ''].map(x => h('th', {}, x))), X.map(x => h('tr', {}, h('td', {}, x.month), h('td', {}, x.category), h('td', {}, money(x.amount)), h('td', {}, x.note || ''), h('td', {}, h('button', { class: 'linkbtn', onclick: async e => { if (!confirm('Удалить запись о расходе?')) return; await busy(e.target, () => api('DELETE', `/api/club/admin/expenses/${x.id}`)); go('/admin/expenses', true); } }, 'Удалить'))))) : h('p', { class: 'muted' }, 'Расходы не внесены.')];
  }
  async function aActivity() {
    const A = await api('GET', '/api/club/admin/activity');
    return [h('p', { class: 'small muted' }, 'Аналитика качества продукта по возрастным группам. Личные ответы детей здесь не используются, рейтингов детей нет.'),
      h('table', { class: 'tbl' }, h('tr', {}, ['Группа', 'Завершено дней', 'Где завершают чаще всего'].map(x => h('th', {}, x))),
        Object.entries(A.byAge).map(([g, v]) => h('tr', {}, h('td', {}, AGE[g] || g), h('td', {}, v.done), h('td', { class: 'small' }, Object.entries(v.days).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([d, c]) => `день ${d}: ${c}`).join(', ')))))];
  }
  async function aSettings() {
    const S = await api('GET', '/api/club/admin/settings');
    const free = h('input', { type: 'number', min: 0, max: 30, value: S.freeDays }), extra = h('input', { type: 'number', min: 0, value: S.extraChildPrice == null ? '' : S.extraChildPrice, placeholder: 'не установлена' }), note = h('textarea', { rows: 3, placeholder: 'Например: «Оплата через Kaspi Gold по номеру, который пришлёт менеджер»' }, S.kaspiNote);
    return h('form', { class: 'form tile', onsubmit: async e => { e.preventDefault(); await busy(e.submitter, () => api('PUT', '/api/club/admin/settings', { freeDays: Number(free.value), extraChildPrice: extra.value, kaspiNote: note.value })); toast('Сохранено'); } },
      h('label', {}, 'Бесплатных дней в начале игры', free), h('label', {}, 'Цена дополнительного детского профиля, ₸ (пока не продаётся)', extra), h('label', {}, 'Подсказка об оплате для родителей', note),
      h('p', { class: 'small muted' }, 'Цены подписки фиксированы: 5 900 ₸ / месяц и 59 000 ₸ / год.'), h('button', { class: 'btn' }, 'Сохранить'));
  }

  /* шапка и заголовок вкладки; при смене языка страница рисуется заново */
  const ruHead = [document.title, document.querySelector('meta[name=description]').content, document.querySelector('.brand span').textContent];
  function head() { document.documentElement.lang = L(); document.title = T(ruHead[0]); document.querySelector('meta[name=description]').content = T(ruHead[1]); document.querySelector('.brand span').textContent = T(ruHead[2]); document.querySelector('.langs').hidden = inAdmin(); }
  LANG.on(render);
  render();
})();
