// «Поколение созидателей» — семейный игровой клуб. Клиент без сборки и фреймворков.
(() => {
  const app = document.getElementById('app');
  const BASE = window.CLUB_BASE || '/club', PUT = window.CLUB_SITE + 'put';
  const ART = window.CLUB_ART, CFG = window.PKS_CONFIG || {};
  const appPath = () => (location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length) : location.pathname).replace(/^\/index\.html$/, '/') || '/';
  const withBase = p => (p.startsWith('/') && !p.startsWith(BASE + '/') && p !== BASE ? BASE + p : p);
  const TOK = { get: k => localStorage.getItem('pks:t:' + k), set: (k, v) => (v ? localStorage.setItem('pks:t:' + k, v) : localStorage.removeItem('pks:t:' + k)) };
  const lang = 'ru';
  const AGE = { '7-10': '7–10 лет', '11-14': '11–14 лет', '15-18': '15–18 лет' };
  const TYPE = { personal: ['Личная миссия', '★'], team: ['Командная миссия', '◆'], family: ['Семейная миссия', '♥'], rest: ['День отдыха', '☾'] };
  const money = n => (Number(n) || 0).toLocaleString('ru-RU').replace(/,/g, ' ') + ' ₸';
  const date = s => (s ? new Date(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
  const ERR = { network: 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.', auth: 'Нужно войти заново.', wrong: 'Неверный email или пароль.', pin: 'Нужен PIN.', wrong_pin: 'PIN не подошёл.', pin_format: 'PIN — 4 цифры.', too_many: 'Слишком много попыток. Подождите 15 минут.', locked: 'Этот день откроется после предыдущего.', subscription: 'Этот день входит в подписку клуба.', contacts: 'Для безопасности нельзя писать телефоны, ссылки, ники в соцсетях и адреса.', nick: 'Придумай имя героя.', consent: 'Для офлайн-мероприятия нужно согласие законного представителя.', full: 'Мест больше нет.', already: 'Ребёнок уже записан.', too_long: 'Слишком длинный текст.', server_error: 'Ошибка на сервере. Мы её видим и исправим.', not_found: 'Не найдено.', ref: 'Укажите номер операции.', reason: 'Укажите причину.' };
  const terr = m => ERR[m] || m;

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'href' && typeof v === 'string') el.setAttribute(k, withBase(v));
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  }
  const svg = s => h('span', { class: 'svg', html: s });
  const mount = (...n) => { app.replaceChildren(...n); window.scrollTo(0, 0); };
  const toast = msg => { const el = h('div', { class: 'toast', role: 'status' }, msg); document.body.append(el); setTimeout(() => el.remove(), 2800); };
  const busy = async (btn, fn) => { if (btn) btn.disabled = true; try { return await fn(); } catch (e) { toast(terr(e.message)); throw e; } finally { if (btn) btn.disabled = false; } };
  if (window.PKS_DEMO) document.addEventListener('DOMContentLoaded', () => document.body.prepend(h('div', { class: 'demo-bar' }, 'Демо-просмотр: данные хранятся только в этом браузере. Пароль админки — demo.')));

  async function api(method, path, body) {
    const req = { method, path, lang, body: body || {}, auth: { pks: TOK.get('pks'), pkc: TOK.get('pkc'), pka: TOK.get('pka') } };
    let res;
    if (window.PKS_DEMO) res = JSON.parse(JSON.stringify(window.pksHandle_(JSON.parse(JSON.stringify(req)))));
    else try { res = await (await fetch(CFG.apiUrl, { method: 'POST', body: JSON.stringify({ pks: req }) })).json(); } catch (x) { const e = new Error('network'); e.status = 0; throw e; }
    for (const [k, v] of Object.entries(res.set || {})) TOK.set(k, v);
    if (res.status >= 400) { const e = new Error((res.data && res.data.error) || 'http_' + res.status); e.status = res.status; throw e; }
    return res.data;
  }
  let C = null;
  const content = async () => C || (C = await (await fetch(`${BASE}/content/${lang}.json`)).json());
  const dayOf = n => C.chapter.list.find(d => d.day === n);
  const weekOf = n => C.chapter.weeks.find(w => n >= w.days[0] && n <= w.days[1]);
  const terrOf = id => C.territories.find(t => t.id === id) || { id: 'familylab', name: 'Семейная лаборатория', color: '#B5475B', desc: 'Дом семьи на карте: здесь проходит семейная миссия №001 «Мы — одна команда».', story: 'В центре мира стоит домик с красной крышей. Сюда приходят всей семьёй, чтобы придумать и сделать общий проект.' };

  // ---------- маршрутизация ----------
  const routes = [
    [/^\/$/, landing], [/^\/login$/, login], [/^\/family(?:\/(\w+))?$/, family],
    [/^\/c\/([\w-]+)$/, childHome], [/^\/c\/([\w-]+)\/(map|path|artifacts|portfolio|team)$/, childHome], [/^\/c\/([\w-]+)\/hero$/, heroEdit],
    [/^\/c\/([\w-]+)\/day\/(\d+)$/, dayRun], [/^\/c\/([\w-]+)\/t\/(\w+)$/, territory],
    [/^\/admin(?:\/(\w+))?$/, admin],
  ];
  function go(p, replace) { history[replace ? 'replaceState' : 'pushState']({}, '', withBase(p)); render(); }
  async function render() {
    await content();
    const p = appPath();
    for (const [re, fn] of routes) { const m = p.match(re); if (m) { try { await fn(...m.slice(1)); } catch (e) { if (e.status === 401 && !p.startsWith('/c/') && !p.startsWith('/admin')) return go('/login', true); mount(h('div', { class: 'wrap' }, h('p', { class: 'error' }, terr(e.message)), h('a', { href: '/', 'data-link': true }, '← В начало'))); } return; } }
    go('/', true);
  }
  document.addEventListener('click', e => { const a = e.target.closest('a[data-link]'); if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(a.getAttribute('href').replace(BASE, '') || '/'); } });
  window.addEventListener('popstate', render);

  /* ================= вход и главная ================= */
  function landing() {
    const logged = !!TOK.get('pks');
    mount(h('div', { class: 'wrap' },
      h('section', { class: 'hero-land' },
        h('p', { class: 'eyebrow' }, 'Семейный игровой клуб'),
        h('h1', {}, 'Поколение созидателей'),
        h('p', { class: 'lead' }, C.world.motto),
        h('p', {}, 'Мир, в котором ребёнок 7–18 лет создаёт своего героя, открывает территории, проходит личные, командные и семейные миссии — а родитель идёт рядом как партнёр.'),
        h('div', { class: 'row' }, logged ? h('a', { class: 'btn', href: '/family', 'data-link': true }, 'Открыть кабинет семьи') : h('a', { class: 'btn', href: '/login', 'data-link': true }, 'Войти'),
          !logged && h('a', { class: 'btn ghost', href: PUT + '/start' }, 'Сначала диагностика «Путь к себе»'))),
      ART.map(C.territories.map((t, i) => ({ ...t, state: i < 1 ? 'open' : 'locked' }))),
      h('section', { class: 'grid3' },
        h('div', { class: 'tile' }, h('h3', {}, 'Игровой мир'), h('p', {}, 'Карта из 8 территорий, герой, уровни и артефакты. Без рейтингов и сравнения детей.')),
        h('div', { class: 'tile' }, h('h3', {}, 'Семейная миссия'), h('p', {}, 'Каждый месяц — общий проект: фильм, игра, подкаст или доброе дело.')),
        h('div', { class: 'tile' }, h('h3', {}, 'Свой темп'), h('p', {}, 'Задания по 10–25 минут. Пропустили день — ничего не сгорает.'))),
      h('section', { class: 'prices' }, h('h2', {}, 'Семейная подписка'),
        h('div', { class: 'grid2' },
          h('div', { class: 'tile' }, h('p', { class: 'big' }, money(5900), h('span', { class: 'muted' }, ' / месяц')), h('p', { class: 'small muted' }, 'Первая неделя игры — бесплатно.')),
          h('div', { class: 'tile accent' }, h('p', { class: 'big' }, money(59000), h('span', { class: 'muted' }, ' / год')), h('p', { class: 'small' }, `Выгода ${money(5900 * 12 - 59000)} по сравнению с помесячной оплатой.`))),
        h('p', { class: 'small muted' }, 'Встречи с экспертами, мастер-классы и экскурсии продаются отдельно в афише — для прохождения игры они не обязательны.'))));
  }
  function login() {
    const email = h('input', { type: 'email', autocomplete: 'email', required: true }), pass = h('input', { type: 'password', autocomplete: 'current-password', required: true });
    const err = h('p', { class: 'error', role: 'alert' });
    const btn = h('button', { class: 'btn', type: 'submit' }, 'Войти');
    mount(h('div', { class: 'wrap narrow' }, h('h2', {}, 'Вход для родителя'), h('p', { class: 'muted' }, 'Тот же email и пароль, что в «Пути к себе».'),
      h('form', { class: 'form', onsubmit: async e => { e.preventDefault(); err.textContent = ''; btn.disabled = true; try { await api('POST', '/api/login', { email: email.value, password: pass.value }); go('/family'); } catch (x) { err.textContent = terr(x.message); btn.disabled = false; } } },
        h('label', {}, 'Email', email), h('label', {}, 'Пароль', pass), err, btn),
      h('p', { class: 'small' }, 'Нет аккаунта? ', h('a', { href: PUT + '/start' }, 'Начните с бесплатной диагностики'), ' — после неё ребёнок появится в клубе.')));
  }

  /* ================= кабинет родителя ================= */
  async function family(tab = 'kids') {
    const F = await api('GET', '/api/club/family');
    const tabs = [['kids', 'Дети'], ['mission', 'Семейная миссия'], ['sub', 'Подписка'], ['events', 'Афиша'], ['remind', 'Напоминания'], ['help', 'Материалы'], ['privacy', 'Приватность']];
    const body = h('div', { class: 'tabbody' });
    mount(h('div', { class: 'wrap wide' },
      h('div', { class: 'cab-head' }, h('div', {}, h('p', { class: 'eyebrow' }, 'Кабинет семьи'), h('h2', {}, F.family.parent_name ? `Здравствуйте, ${F.family.parent_name}` : 'Кабинет семьи')),
        h('div', { class: 'subpill ' + (F.sub.active ? 'on' : 'off') }, F.sub.active ? `Подписка до ${date(F.sub.endsAt)}` : F.sub.requested ? 'Заявка на подписку' : `Бесплатно: первые ${F.settings.freeDays} дней`)),
      h('nav', { class: 'tabs', role: 'tablist' }, tabs.map(([k, l]) => h('a', { href: '/family/' + k, 'data-link': true, role: 'tab', 'aria-selected': String(k === tab), class: k === tab ? 'on' : '' }, l))),
      body,
      h('p', { class: 'small muted foot-links' }, h('a', { href: PUT + '/family' }, 'Диагностика «Путь к себе»'), ' · ', h('a', { href: '#', onclick: async e => { e.preventDefault(); await api('POST', '/api/logout'); go('/'); } }, 'Выйти'))));
    const T = { kids: famKids, mission: famMission, sub: famSub, events: famEvents, remind: famRemind, help: famHelp, privacy: famPrivacy }[tab] || famKids;
    body.append(...[].concat(await T(F)));
  }
  function famKids(F) {
    if (!F.children.length) return h('div', { class: 'tile' }, h('p', {}, 'В семье пока нет детских профилей. Профиль появляется после регистрации ребёнка в «Пути к себе» — там же определяется возрастная группа.'), h('a', { class: 'btn', href: PUT + '/family' }, 'Добавить ребёнка'));
    return F.children.map(k => {
      const pr = k.progress, link = `${location.origin}${BASE}/c/${k.token}`;
      const detail = h('div', { class: 'kid-detail', hidden: true });
      return h('article', { class: 'kid' },
        h('div', { class: 'kid-top' }, svg(ART.avatar(k.hero || {}, 72)),
          h('div', {}, h('h3', {}, k.name, k.hero ? h('span', { class: 'muted' }, ' · герой ', k.hero.nick) : ''), h('p', { class: 'small muted' }, AGE[k.ageGroup], ` · уровень ${pr.level} · пройдено ${pr.done} из 30 дней`),
            h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(pr.done / 30 * 100)}%` })))),
        h('div', { class: 'arts-row' }, C.artifacts.map(a => h('span', { title: a.name, class: 'art-mini' }, svg(ART.artifact(a.id, a.color, 40, !pr.artifacts[a.id]))))),
        h('div', { class: 'row' },
          h('a', { class: 'btn small', href: '/c/' + k.token, 'data-link': true }, 'Играть на этом устройстве'),
          h('button', { class: 'btn small ghost', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(link); toast('Ссылка для ребёнка скопирована'); } }, 'Ссылка для устройства ребёнка'),
          h('button', { class: 'btn small ghost', onclick: async () => { if (!detail.hidden) return (detail.hidden = true); const d = await api('GET', '/api/club/child/' + k.id); detail.replaceChildren(kidDetail(d)); detail.hidden = false; } }, 'Подробнее')),
        detail);
    });
  }
  function kidDetail(d) {
    const priv = Object.values(d.days).filter(x => x.done && !x.shared).length;
    return h('div', {},
      d.ageGroup !== '7-10' && h('p', { class: 'note' }, `Ответы подростка по умолчанию личные. Вы видите прогресс и то, чем ребёнок решил поделиться. Личных записей: ${priv}.`),
      h('ol', { class: 'daylist' }, C.chapter.list.map(dd => { const r = d.days[dd.day]; return h('li', { class: r && r.done ? 'done' : '' }, h('b', {}, `День ${dd.day}. ${dd.title}`), ' ', h('span', { class: 'muted small' }, r && r.done ? '✓ пройден' : r ? 'начат' : ''),
        r && r.answers ? h('div', { class: 'ans small' }, answerText(dd, d.ageGroup, r.answers)) : null); })));
  }
  const answerText = (dd, ag, a) => (dd.ages[ag].cards || []).map((c, i) => a[i] == null || a[i] === '' ? null : h('p', {}, h('span', { class: 'muted' }, c.q + ': '), Array.isArray(a[i]) ? a[i].filter(Boolean).join(', ') : a[i] === true ? 'сделано' : String(a[i]))).filter(Boolean);

  function famMission(F) {
    const fm = C.familyMission, p = F.project || {};
    return [h('div', { class: 'tile mission-head' }, h('p', { class: 'eyebrow' }, `Семейная миссия №${fm.id}`), h('h3', {}, `«${fm.title}»`), h('p', {}, fm.goal),
      h('ol', { class: 'stages' }, fm.stages.map(s => h('li', {}, h('b', {}, s.title), ` — ${s.desc} `, h('span', { class: 'muted small' }, `(дни ${s.days[0]}–${s.days[s.days.length - 1]})`))))),
      projectForm(p, async proj => (await api('PUT', '/api/club/project', { project: proj })).project, true)];
  }
  function projectForm(p, save, parentMode) {
    const fm = C.familyMission;
    const title = h('input', { value: p.title || '', maxlength: 120, placeholder: 'Например: «Приключения кота»' });
    const kind = h('select', {}, h('option', { value: '' }, '— выберите —'), fm.outcomes.map(o => h('option', { value: o, selected: p.kind === o }, o)));
    const descr = h('textarea', { rows: 3, placeholder: 'О чём проект' }, p.descr || '');
    const members = h('input', { value: (p.members || []).join(', '), placeholder: 'Мама, Алия, папа' });
    const steps = (p.plan && p.plan.length ? p.plan : [{}, {}, {}]).map(x => ({ ...x }));
    const planBox = h('div', { class: 'plan' });
    const drawPlan = () => planBox.replaceChildren(...steps.map((s, i) => h('div', { class: 'plan-row' },
      h('input', { type: 'checkbox', checked: !!s.done, 'aria-label': 'Сделано', onchange: e => (s.done = e.target.checked) }),
      h('input', { value: s.step || '', placeholder: `Шаг ${i + 1}`, oninput: e => (s.step = e.target.value) }),
      h('input', { value: s.who || '', placeholder: 'Кто', class: 'who', oninput: e => (s.who = e.target.value) }))),
      h('button', { type: 'button', class: 'linkbtn', onclick: () => { steps.push({}); drawPlan(); } }, '+ шаг'));
    drawPlan();
    const result = h('textarea', { rows: 3, placeholder: 'Что получилось' }, p.result || '');
    const pres = h('textarea', { rows: 4, placeholder: 'Текстовая презентация проекта' }, p.presentation || '');
    const portfolio = h('input', { type: 'checkbox', checked: p.portfolio !== false });
    const gallery = h('input', { type: 'checkbox', checked: !!p.galleryConsent });
    const btn = h('button', { class: 'btn', type: 'submit' }, 'Сохранить проект');
    return h('form', { class: 'form tile', onsubmit: async e => { e.preventDefault(); await busy(btn, async () => {
      const proj = { title: title.value, kind: kind.value, descr: descr.value, members: members.value.split(',').map(s => s.trim()).filter(Boolean), plan: steps.filter(s => s.step), result: result.value, presentation: pres.value };
      if (parentMode) { proj.portfolio = portfolio.checked; proj.galleryConsent = gallery.checked; }
      await save(proj); toast('Проект сохранён'); }); } },
      h('h3', {}, 'Наш проект'), h('label', {}, 'Название', title), h('label', {}, 'Формат', kind), h('label', {}, 'Описание', descr), h('label', {}, 'Участники', members),
      h('div', {}, h('b', {}, 'План'), planBox), h('label', {}, 'Результат', result), h('label', {}, 'Презентация', pres),
      parentMode && h('label', { class: 'check' }, portfolio, 'Сохранить в семейное портфолио'),
      parentMode && h('label', { class: 'check' }, gallery, h('span', {}, 'Разрешаю показать проект в «Галерее созидателей». ', h('span', { class: 'muted small' }, 'Публикуем только с вашего отдельного согласия и с учётом мнения ребёнка; фото и видео детей без отдельного согласия не публикуются. Согласие можно снять в любой момент.'))),
      btn);
  }
  async function famSub(F) {
    const s = F.sub, pays = await api('GET', '/api/club/payments');
    const wa = plan => `https://wa.me/${F.settings.supportWhatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Здравствуйте! Хочу оплатить подписку «Поколение созидателей»: ${plan === 'year' ? 'год — 59 000 ₸' : 'месяц — 5 900 ₸'}. Email в клубе: ${F.family.email}`)}`;
    const plan = (id, price, label, note) => h('div', { class: 'tile plan-card' + (id === 'year' ? ' accent' : '') }, h('h3', {}, label), h('p', { class: 'big' }, money(price)), h('p', { class: 'small muted' }, note),
      h('button', { class: 'btn', onclick: async e => { await busy(e.target, () => api('POST', '/api/club/sub/request', { plan: id })); go('/family/sub', true); } }, s.active ? 'Продлить' : 'Оформить'));
    return [
      h('div', { class: 'tile' }, h('h3', {}, 'Статус'),
        s.active ? h('p', {}, `Подписка активна: ${s.plan === 'year' ? 'годовая' : 'месячная'}, оплачено до ${date(s.endsAt)}.`, s.cancelled ? ' Продление отменено — доступ сохранится до конца оплаченного периода.' : '') : h('p', {}, `Подписки нет. Бесплатно доступны первые ${F.settings.freeDays} дней игры.`),
        s.requested && h('div', { class: 'note' }, h('p', {}, h('b', {}, `Заявка: ${s.requested.plan === 'year' ? 'год' : 'месяц'} — ${money(s.requested.amount)}.`), ' Оплата сейчас проходит через Kaspi: напишите нам в WhatsApp, мы пришлём реквизиты. Доступ откроется сразу после подтверждения оплаты администратором.'),
          F.settings.kaspiNote && h('p', { class: 'small' }, F.settings.kaspiNote), h('a', { class: 'btn small', href: wa(s.requested.plan), target: '_blank', rel: 'noopener' }, 'Написать в WhatsApp')),
        h('p', { class: 'small muted' }, 'Автоматических списаний нет: вы продлеваете подписку сами, а мы напомним на email за 3 дня до конца периода. Смена тарифа не сокращает уже оплаченный период — новый начнётся после него.'),
        (s.active && !s.cancelled || s.requested) && h('button', { class: 'linkbtn', onclick: async e => { if (!confirm(s.requested && !s.active ? 'Отменить заявку?' : 'Отменить продление? Доступ сохранится до конца оплаченного периода.')) return; await busy(e.target, () => api('POST', '/api/club/sub/cancel')); go('/family/sub', true); } }, s.requested && !s.active ? 'Отменить заявку' : 'Отменить продление')),
      h('div', { class: 'grid2' }, plan('month', 5900, 'Месяц', 'Один ребёнок + родитель, весь игровой мир, семейные миссии, библиотека.'), plan('year', 59000, 'Год', `12 месяцев доступа. Выгода ${money(5900 * 12 - 59000)} по сравнению с помесячной оплатой.`)),
      h('div', { class: 'tile' }, h('h3', {}, 'История платежей'), pays.length ? h('table', { class: 'tbl' }, h('tr', {}, h('th', {}, 'Дата'), h('th', {}, 'Что'), h('th', {}, 'Сумма'), h('th', {}, 'Период')),
        pays.map(p => h('tr', {}, h('td', {}, date(p.at)), h('td', {}, { sub_month: 'Подписка: месяц', sub_year: 'Подписка: год', event: 'Мероприятие', refund: 'Возврат' }[p.kind] || p.kind, p.status === 'failed' ? ' (не прошёл)' : ''), h('td', {}, (p.kind === 'refund' ? '−' : '') + money(p.amount)), h('td', { class: 'small' }, p.from && p.kind !== 'event' ? `${date(p.from)} — ${date(p.to)}` : '')))) : h('p', { class: 'muted' }, 'Платежей пока нет.'))];
  }
  async function famEvents(F) {
    const E = await api('GET', '/api/club/events');
    if (!E.events.length) return h('div', { class: 'tile' }, h('p', {}, 'Пока нет запланированных мероприятий. Встречи с экспертами, мастер-классы и экскурсии появятся здесь.'), h('p', { class: 'small muted' }, 'Мероприятия оплачиваются отдельно и не обязательны для прохождения игры.'));
    return [h('p', { class: 'small muted' }, 'Мероприятия оплачиваются отдельно и не обязательны для прохождения игры. ', E.member ? 'Для участников клуба действуют специальные цены.' : ''),
      ...E.events.map(ev => {
        const kid = h('select', {}, F.children.map(k => h('option', { value: k.id }, k.name)));
        const consent = h('input', { type: 'checkbox' });
        const price = E.member && ev.member_price != null ? ev.member_price : ev.price;
        return h('article', { class: 'tile event' + (ev.status === 'cancelled' ? ' cancelled' : '') },
          ev.image && h('img', { src: ev.image, alt: '', class: 'poster', loading: 'lazy' }),
          h('p', { class: 'eyebrow' }, ev.format === 'offline' ? 'Офлайн' : 'Онлайн', ' · ', ev.age), h('h3', {}, ev.title),
          h('p', { class: 'small' }, `${ev.date ? date(ev.date) : ''} ${ev.time || ''}`, ev.place ? ` · ${ev.place}` : ''), ev.descr && h('p', {}, ev.descr),
          h('p', {}, h('b', {}, price ? money(price) : 'Бесплатно'), E.member && ev.member_price != null && ev.member_price !== ev.price ? h('span', { class: 'muted small' }, ` (обычная цена ${money(ev.price)})`) : '', ev.left != null ? h('span', { class: 'muted small' }, ` · мест: ${ev.left}`) : ''),
          ev.cancel_rules && h('p', { class: 'small muted' }, 'Отмена: ', ev.cancel_rules),
          ev.mine.map(r => h('p', { class: 'note' }, `Записан: ${(F.children.find(k => k.id === r.child_id) || {}).name || ''} — ${{ pending: 'ждёт оплаты', confirmed: 'участие подтверждено', attended: 'посетил' }[r.status] || r.status}`, r.status !== 'attended' ? h('button', { class: 'linkbtn', onclick: async e => { if (!confirm('Отменить регистрацию?')) return; const x = await busy(e.target, () => api('POST', `/api/club/regs/${r.id}/cancel`)); if (x.refundByAdmin) toast('Возврат оплаты — по правилам события, мы свяжемся с вами.'); go('/family/events', true); } }, ' Отменить') : '')),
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
      h('h3', {}, 'Напоминания на email'), h('p', {}, `Письмо придёт на ${F.family.email}: какой день следующий у каждого ребёнка. Без давления: пропуски — это нормально, прогресс не сгорает.`),
      h('label', {}, 'Как часто', fq), h('label', {}, 'День', wd), h('label', {}, 'Время (Астана)', hr),
      h('p', { class: 'small muted' }, 'При «два раза в неделю» второе письмо придёт через 3 дня после выбранного. Мы не присылаем ежедневных уведомлений.'), btn);
  }
  function famHelp() {
    return [...C.parentNotes.map(n => h('div', { class: 'tile' }, h('h3', {}, n.title), h('p', {}, n.text))),
      h('h3', {}, 'Библиотека возможностей'), h('div', { class: 'grid2' }, C.library.map(l => h('div', { class: 'tile' }, h('p', { class: 'eyebrow' }, l.kind), h('h3', {}, l.title), h('p', {}, l.text))))];
  }
  function famPrivacy() {
    return h('div', { class: 'tile' }, h('h3', {}, 'Согласия и приватность'),
      h('ul', {}, h('li', {}, 'Мы собираем минимум: email родителя, имя или ник ребёнка, возраст, ответы в игре.'), h('li', {}, 'Ответы детей 11–18 лет по умолчанию видны только им.'), h('li', {}, 'Дети не переписываются между собой. Командная доска анонимна и проходит модерацию.'), h('li', {}, 'Проекты попадают в галерею только с вашего отдельного согласия.'), h('li', {}, 'Пилот: данные хранятся в Google Таблице организатора; перед запуском для всех семей они будут перенесены на сервер в Казахстане.')),
      h('p', {}, 'Отозвать согласие и удалить все данные семьи (диагностика и клуб) можно в кабинете «Пути к себе».'), h('a', { class: 'btn ghost small', href: PUT + '/family' }, 'Открыть управление данными'));
  }

  /* ================= игра ребёнка ================= */
  async function childState(token) { return api('GET', `/api/club/c/${token}`); }
  async function pinGate(token, S) {
    const pin = h('input', { inputmode: 'numeric', maxlength: 4, pattern: '\\d{4}', autocomplete: 'off', class: 'pin' }), err = h('p', { class: 'error', role: 'alert' });
    mount(h('div', { class: 'wrap narrow center' }, h('h2', {}, `Привет, ${S.name}!`), h('p', {}, S.pinSet ? 'Введи свой PIN из «Пути к себе».' : 'Придумай PIN из 4 цифр — он защитит твою игру.'),
      h('form', { onsubmit: async e => { e.preventDefault(); try { await api('POST', `/api/child/${token}/pin`, { pin: pin.value }); render(); } catch (x) { err.textContent = terr(x.message); } } }, pin, err, h('button', { class: 'btn' }, 'Войти'))));
  }
  async function childHome(token, view) {
    const S = await childState(token);
    if (!S.authed) return pinGate(token, S);
    if (!S.hero) return heroEdit(token, S);
    view = view || 'path';
    const pr = S.progress, next = S.days.find(d => !d.done && d.unlocked) || S.days[29];
    const nd = dayOf(next.n), nv = nd.ages[S.ageGroup];
    const levelPct = pr.next ? Math.round((pr.xp - (C.levels[pr.level - 1] || 0)) / (pr.next - (C.levels[pr.level - 1] || 0)) * 100) : 100;
    const nav = [['path', 'Путь'], ['map', 'Карта'], ['artifacts', 'Артефакты'], ['portfolio', 'Портфолио'], ['team', 'Команда']];
    const body = h('div', {});
    mount(h('div', { class: 'game age-' + S.ageGroup },
      h('header', { class: 'gbar' }, h('a', { href: `/c/${token}/hero`, 'data-link': true, class: 'gava', title: 'Мой герой' }, svg(ART.avatar(S.hero, 52))),
        h('div', { class: 'gme' }, h('b', {}, S.hero.nick), h('div', { class: 'lvl' }, h('span', {}, `Ур. ${pr.level}`), h('div', { class: 'bar xp' }, h('i', { style: `width:${levelPct}%` })), h('span', { class: 'small' }, `${pr.xp} оп.`))),
        h('div', { class: 'garts' }, C.artifacts.map(a => pr.artifacts[a.id] ? svg(ART.artifact(a.id, a.color, 28)) : null))),
      pr.done < 30 && h('a', { class: 'current-mission', href: `/c/${token}/day/${next.n}`, 'data-link': true, style: `--c:${terrOf(weekOf(next.n).territory).color}` },
        h('span', { class: 'cm-label' }, next.open ? 'Текущая миссия' : 'Следующая миссия — в подписке'), h('b', {}, `День ${next.n}. ${nd.title}`), h('span', { class: 'small' }, `${TYPE[nd.type][0]} · ~${nv.min} мин`)),
      pr.done >= 30 && h('div', { class: 'current-mission done' }, h('b', {}, 'Глава 1 пройдена! 🎉'), h('span', { class: 'small' }, 'Следующая глава откроется совсем скоро.')),
      body,
      h('nav', { class: 'gnav' }, nav.map(([k, l]) => h('a', { href: `/c/${token}/${k}`, 'data-link': true, class: k === view ? 'on' : '' }, l)))));
    if (view === 'path') body.append(pathView(token, S));
    if (view === 'map') body.append(mapView(token, S));
    if (view === 'artifacts') body.append(artifactsView(S));
    if (view === 'portfolio') body.append(await portfolioView(token, S));
    if (view === 'team') body.append(await teamView(token, S));
  }
  function pathView(token, S) {
    return h('div', { class: 'path' }, C.chapter.weeks.map(w => {
      const t = terrOf(w.territory);
      return h('section', { class: 'week', style: `--c:${t.color}` },
        h('div', { class: 'week-head' }, svg(ART.terrIcon(t.id, t.color, 54)), h('div', {}, h('p', { class: 'eyebrow' }, `Неделя ${w.n} · ${t.name}`), h('h3', {}, w.title))),
        h('ol', { class: 'nodes' }, S.days.slice(w.days[0] - 1, w.days[1]).map((d, i) => {
          const dd = dayOf(d.n), st = d.done ? 'done' : !d.unlocked ? 'locked' : !d.open ? 'paid' : 'next';
          const off = [0, 1, 2, 1, 0, -1, -2, -1, 0][i % 9];
          return h('li', { style: `--x:${off}` }, h('a', { class: 'node ' + st + (dd.artifact ? ' big' : '') + (dd.type === 'rest' ? ' rest' : ''), href: `/c/${token}/day/${d.n}`, 'data-link': true, 'aria-label': `День ${d.n}: ${dd.title}${d.done ? ', пройден' : st === 'locked' ? ', закрыт' : st === 'paid' ? ', в подписке' : ''}` },
            h('span', { class: 'sym' }, d.done ? '✓' : st === 'locked' || st === 'paid' ? '🔒' : TYPE[dd.type][1]), h('span', { class: 'num' }, d.n)),
            h('span', { class: 'nlabel' }, dd.title, dd.optional ? h('i', {}, ' · по желанию') : ''));
        })));
    }));
  }
  function mapView(token, S) {
    const open = S.progress.territories;
    const list = C.territories.map(t => ({ ...t, state: open.includes(t.id) ? 'open' : 'locked', current: t.id === (C.chapter.weeks.find(w => S.days[w.days[0] - 1].unlocked && !S.days[w.days[1] - 1].done) || {}).territory }));
    return h('div', {}, h('p', { class: 'muted center small' }, 'Нажми на территорию, чтобы узнать её историю.'), ART.map(list, id => go(`/c/${token}/t/${id}`)));
  }
  async function territory(token, id) {
    const S = await childState(token); if (!S.authed) return pinGate(token, S);
    const t = terrOf(id), open = S.progress.territories.includes(id);
    const mod = C.modules.filter(m => m.territory === id);
    const wk = C.chapter.weeks.find(w => w.territory === id);
    mount(h('div', { class: 'wrap narrow' }, h('a', { href: `/c/${token}/map`, 'data-link': true }, '← Карта'),
      h('div', { class: 'terr-card', style: `--c:${t.color}` }, svg(ART.terrIcon(id, t.color, 140)), h('h2', {}, t.name), h('p', {}, t.desc), h('p', { class: 'story' }, t.story)),
      open ? (wk ? h('a', { class: 'btn', href: `/c/${token}/path`, 'data-link': true }, `Идти по неделе «${wk.title}»`) : null) : h('p', { class: 'note' }, 'Эта территория пока закрыта. ', mod.length ? `Она откроется в главе «${mod[0].title}».` : ''),
      mod.length ? h('div', { class: 'tile' }, h('h3', {}, 'Что здесь будет'), mod.map(m => h('p', {}, h('b', {}, `${m.n}. ${m.title}. `), m.goal))) : null));
  }
  function artifactsView(S) {
    return h('div', { class: 'arts' }, C.artifacts.map(a => { const got = S.progress.artifacts[a.id]; return h('article', { class: 'art-card' + (got ? ' got' : ''), style: `--c:${a.color}` }, svg(ART.artifact(a.id, a.color, 96, !got)), h('h3', {}, a.name), got ? h('p', {}, a.meaning) : h('p', { class: 'muted small' }, 'Как получить: ', a.how), got && h('p', { class: 'small muted' }, `Получен ${date(got)}`)); }));
  }
  async function portfolioView(token, S) {
    const done = S.days.filter(d => d.done);
    if (!done.length) return h('p', { class: 'muted center' }, 'Здесь будут твои работы. Пройди первый день!');
    const recs = await Promise.all(done.map(d => api('GET', `/api/club/c/${token}/day/${d.n}`).catch(() => null)));
    const proj = await api('GET', `/api/club/c/${token}/project`).catch(() => null);
    return h('div', { class: 'portfolio' }, proj && proj.title && h('article', { class: 'tile accent' }, h('p', { class: 'eyebrow' }, 'Семейный проект'), h('h3', {}, proj.title), proj.kind && h('p', { class: 'small' }, proj.kind), proj.presentation && h('p', {}, proj.presentation)),
      done.map((d, i) => { const dd = dayOf(d.n), r = recs[i] && recs[i].rec; return h('article', { class: 'tile' }, h('p', { class: 'eyebrow' }, `День ${d.n} · ${TYPE[dd.type][0]}`), h('h3', {}, dd.title), r && r.a ? answerText(dd, S.ageGroup, r.a) : null,
        S.ageGroup !== '7-10' && h('label', { class: 'check small' }, h('input', { type: 'checkbox', checked: !!d.share, onchange: async e => { await api('POST', `/api/club/c/${token}/day/${d.n}/share`, { share: e.target.checked }); toast(e.target.checked ? 'Теперь семья видит этот ответ' : 'Ответ снова личный'); } }), 'Показать семье')); }));
  }
  async function teamView(token, S) {
    const rows = await api('GET', `/api/club/c/${token}/team/0`);
    return h('div', {}, h('div', { class: 'note' }, `Командная доска твоей группы (${AGE[S.ageGroup]}). Здесь видны только ники героев. Записи появляются после проверки модератором. Если что-то кажется обидным — нажми «Пожаловаться».`),
      rows.length ? h('div', { class: 'board' }, rows.slice().reverse().map(r => h('div', { class: 'post' + (r.mine ? ' mine' : '') }, h('p', { class: 'small muted' }, `${r.hero} · день ${r.day}`, r.mine && r.status !== 'approved' ? ' · на проверке' : ''), h('p', {}, r.text),
        !r.mine && h('button', { class: 'linkbtn small', onclick: async e => { await busy(e.target, () => api('POST', `/api/club/c/${token}/team/report/${r.id}`)); toast('Спасибо! Модератор посмотрит.'); e.target.remove(); } }, 'Пожаловаться')))) : h('p', { class: 'muted center' }, 'Пока здесь пусто. Командные задания начнутся на третьей неделе.'));
  }

  /* --- герой --- */
  async function heroEdit(token, S) {
    S = S || await childState(token); if (!S.authed) return pinGate(token, S);
    const hero = Object.assign({ nick: '', skin: 0, hair: 0, hairColor: 0, outfit: 0, color: 0, acc: 0, bg: 0 }, S.hero || {});
    const pic = h('div', { class: 'hero-pic' });
    const draw = () => (pic.innerHTML = ART.avatar(hero, 180));
    const nick = h('input', { value: hero.nick, maxlength: 24, placeholder: 'Имя или ник героя', oninput: e => { hero.nick = e.target.value; } });
    const err = h('p', { class: 'error', role: 'alert' });
    const row = (label, key, swatches) => h('div', { class: 'opt-row' }, h('span', {}, label), h('div', { class: 'opts' }, Array.from({ length: ART.OPTIONS[key] }, (_, i) => h('button', { type: 'button', class: 'opt' + (hero[key] === i ? ' on' : ''), style: swatches ? `background:${swatches[i]}` : '', 'aria-label': `${label} ${i + 1}`, onclick: e => { hero[key] = i; e.target.parentNode.querySelectorAll('.opt').forEach(b => b.classList.remove('on')); e.target.classList.add('on'); draw(); } }, swatches ? '' : String(i + 1)))));
    draw();
    const first = !S.hero;
    mount(h('div', { class: 'wrap narrow' }, !first && h('a', { href: `/c/${token}`, 'data-link': true }, '← Назад'),
      h('h2', {}, first ? 'Создай своего героя' : 'Мой герой'), first && h('p', { class: 'muted' }, 'Этот герой отправится с тобой по миру созидателей. Выбирай то, что нравится тебе.'),
      h('div', { class: 'hero-edit' }, pic, h('div', { class: 'opts-col' }, h('label', {}, 'Имя героя', nick),
        row('Кожа', 'skin', ART.SKIN), row('Причёска', 'hair'), row('Цвет волос', 'hairColor', ART.HAIRC), row('Одежда', 'outfit'), row('Цвет одежды', 'color', ART.OUTFIT), row('Аксессуар', 'acc'), row('Фон', 'bg', ART.BG))),
      err, h('button', { class: 'btn', onclick: async e => { err.textContent = ''; try { await busy(e.target, () => api('PUT', `/api/club/c/${token}/hero`, { hero: { ...hero, nick: nick.value } })); go(`/c/${token}`); } catch (x) { err.textContent = terr(x.message); } } }, first ? 'Отправиться в путь' : 'Сохранить')));
  }

  /* --- прохождение дня --- */
  async function dayRun(token, nStr) {
    const n = Number(nStr), S = await childState(token);
    if (!S.authed) return pinGate(token, S);
    const st = S.days[n - 1], dd = dayOf(n), v = dd.ages[S.ageGroup], t = terrOf(weekOf(n).territory);
    const back = h('a', { href: `/c/${token}`, 'data-link': true, class: 'close', 'aria-label': 'Закрыть' }, '✕');
    if (!st.unlocked) return mount(h('div', { class: 'wrap narrow center' }, back, h('h2', {}, 'Этот день пока закрыт'), h('p', {}, 'Он откроется, когда ты пройдёшь предыдущий.'), h('a', { class: 'btn', href: `/c/${token}`, 'data-link': true }, 'К тропе')));
    if (!st.open) return mount(h('div', { class: 'wrap narrow center' }, back, h('h2', {}, `День ${n}. ${dd.title}`), h('p', {}, 'Дальше путь продолжается в подписке клуба. Попроси родителя открыть её в кабинете семьи.'), h('p', { class: 'muted small' }, 'Всё, что ты уже сделал, сохранено.'), h('a', { class: 'btn', href: `/c/${token}`, 'data-link': true }, 'К тропе')));
    const saved = await api('GET', `/api/club/c/${token}/day/${n}`);
    const answers = Object.assign({}, (saved.rec && saved.rec.a) || {}), team = {};
    let share = saved.rec && saved.rec.share != null ? saved.rec.share : S.ageGroup === '7-10';
    const cards = v.cards;
    let i = -1;
    const stage = h('div', { class: 'stage' }), prog = h('div', { class: 'bar run' }, h('i', {}));
    mount(h('div', { class: 'run-wrap', style: `--c:${t.color}` }, h('div', { class: 'run-top' }, back, prog), stage));
    const setProg = () => (prog.firstChild.style.width = `${Math.max(0, (i + 1) / (cards.length + 1) * 100)}%`);
    const intro = () => {
      i = -1; setProg();
      stage.replaceChildren(h('div', { class: 'card intro' }, svg(ART.terrIcon(t.id, t.color, 96)), h('p', { class: 'eyebrow' }, `День ${n} · ${TYPE[dd.type][0]} · ~${v.min} мин`), h('h2', {}, dd.title), h('p', { class: 'lead' }, v.desc),
        h('div', { class: 'tile' }, h('b', {}, 'Что делаем'), h('ol', {}, v.steps.map(s => h('li', {}, s)))),
        h('div', { class: 'tile ex' }, h('b', {}, 'Пример: '), v.ex), h('p', { class: 'small muted' }, h('b', {}, 'Результат: '), v.res),
        h('button', { class: 'btn big', onclick: async () => { api('POST', `/api/club/c/${token}/day/${n}/start`).catch(() => {}); next(); } }, st.done ? 'Пройти ещё раз' : 'Начать')));
    };
    const next = () => { i++; setProg(); if (i >= cards.length) return finish(); stage.replaceChildren(cardView(cards[i], i)); };
    const cardView = (c, k) => {
      const nextBtn = h('button', { class: 'btn big' }, k === cards.length - 1 ? 'Завершить' : 'Дальше');
      nextBtn.onclick = () => next();
      const box = h('div', { class: 'card' }, h('p', { class: 'eyebrow' }, `${k + 1} из ${cards.length}`), h('h3', { class: 'q' }, c.q));
      const set = val => { answers[k] = val; };
      if (c.t === 'pick' || (c.t === 'team' && c.o)) {
        const multi = c.multi || 1, cur = new Set([].concat(answers[k] || []));
        if (multi > 1) box.append(h('p', { class: 'small muted' }, `Можно выбрать до ${multi}`));
        const chips = h('div', { class: 'chips' }, c.o.map(o => h('button', { type: 'button', class: 'chip' + (cur.has(o) ? ' on' : ''), onclick: e => {
          if (multi === 1) { cur.clear(); chips.querySelectorAll('.chip').forEach(x => x.classList.remove('on')); }
          if (cur.has(o)) { cur.delete(o); e.currentTarget.classList.remove('on'); } else if (cur.size < multi) { cur.add(o); e.currentTarget.classList.add('on'); }
          const val = multi === 1 ? [...cur][0] || null : [...cur]; set(val); if (c.t === 'team') team[k] = val || '';
        } }, o)));
        box.append(chips);
      } else if (c.t === 'text' || c.t === 'team' || c.t === 'present') {
        const ta = h('textarea', { rows: c.t === 'present' ? 6 : 4, maxlength: c.t === 'team' ? 400 : 1500, placeholder: c.ph || '' }, answers[k] || '');
        ta.oninput = () => { set(ta.value); if (c.t === 'team') team[k] = ta.value; };
        box.append(ta);
        if (c.t === 'present') box.append(h('p', { class: 'small muted' }, 'Презентация сохранится в семейный проект.'));
      } else if (c.t === 'list' || c.t === 'plan' || c.t === 'roles') {
        const nrows = c.n || (c.t === 'plan' ? 5 : 4), arr = [].concat(answers[k] || []);
        box.append(h('div', { class: 'list' }, Array.from({ length: nrows }, (_, j) => h('input', { value: arr[j] || '', placeholder: c.t === 'plan' ? `Шаг ${j + 1}` : c.t === 'roles' ? 'Кто — что делает' : (c.ph || `${j + 1}`), oninput: e => { arr[j] = e.target.value; set(arr.slice()); } }))));
      } else if (c.t === 'do' || c.t === 'talk') {
        const doneBtn = h('button', { type: 'button', class: 'donebtn' + (answers[k] ? ' on' : ''), onclick: e => { answers[k] = !answers[k]; e.currentTarget.classList.toggle('on', !!answers[k]); } }, h('span', { class: 'tick' }, '✓'), c.t === 'talk' ? 'Мы поговорили' : 'Готово');
        box.append(h('div', { class: 'offline' }, h('span', { class: 'big-ic' }, c.t === 'talk' ? '💬' : '✋'), h('p', { class: 'small muted' }, c.t === 'talk' ? 'Это задание — разговор вживую. Отложи экран.' : 'Это задание делается вне экрана.')), doneBtn);
      } else if (c.t === 'hero') {
        box.append(h('div', { class: 'center' }, svg(ART.avatar(S.hero || {}, 120)), h('p', {}, S.hero ? `Твой герой — ${S.hero.nick}` : ''), h('a', { href: `/c/${token}/hero`, 'data-link': true, class: 'btn ghost small' }, 'Изменить героя')));
        set(true);
      } else if (c.t === 'board') {
        const list = h('div', { class: 'board' }, h('p', { class: 'muted small' }, 'Загружаем…'));
        api('GET', `/api/club/c/${token}/team/0`).then(rows => list.replaceChildren(...(rows.length ? rows.slice(-12).reverse().map(r => h('div', { class: 'post' + (r.mine ? ' mine' : '') }, h('p', { class: 'small muted' }, `${r.hero} · день ${r.day}`), h('p', {}, r.text))) : [h('p', { class: 'muted' }, 'Записи команды ещё на проверке.')])));
        box.append(list); set(true);
      } else if (c.t === 'project') {
        const ptitle = h('input', { placeholder: 'Название проекта', value: (answers[k] && answers[k].title) || '' });
        let kind = (answers[k] && answers[k].kind) || '';
        const chips = h('div', { class: 'chips' }, C.familyMission.outcomes.map(o => h('button', { type: 'button', class: 'chip' + (kind === o ? ' on' : ''), onclick: e => { kind = o; chips.querySelectorAll('.chip').forEach(x => x.classList.remove('on')); e.currentTarget.classList.add('on'); set({ title: ptitle.value, kind }); } }, o)));
        ptitle.oninput = () => set({ title: ptitle.value, kind });
        box.append(chips, h('label', {}, 'Название', ptitle), h('p', { class: 'small muted' }, 'Проект появится в кабинете семьи — его можно дополнять вместе.'));
      }
      if (c.t === 'team') box.append(h('p', { class: 'note small' }, 'Это увидит твоя команда — только ник героя, без имени. Не пиши телефоны, адреса, школу и ники в соцсетях. Запись появится после проверки.'));
      box.append(h('div', { class: 'card-actions' }, k > 0 ? h('button', { class: 'linkbtn', onclick: () => { i -= 2; next(); } }, '← Назад') : h('button', { class: 'linkbtn', onclick: intro }, '← К описанию'), nextBtn));
      return box;
    };
    const finish = async () => {
      const shareBox = S.ageGroup !== '7-10' ? h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: share, onchange: e => (share = e.target.checked) }), 'Показать мои ответы семье') : null;
      const err = h('p', { class: 'error', role: 'alert' });
      const send = h('button', { class: 'btn big' }, 'Сохранить и завершить');
      stage.replaceChildren(h('div', { class: 'card center' }, h('h2', {}, 'Почти готово!'), h('p', {}, 'Твои ответы сохранятся в портфолио.'),
        shareBox, S.ageGroup !== '7-10' && h('p', { class: 'small muted' }, 'По умолчанию ответы личные — их видишь только ты.'), err, send, h('button', { class: 'linkbtn', onclick: () => { i = cards.length - 2; next(); } }, '← Назад')));
      send.onclick = async () => {
        err.textContent = ''; send.disabled = true;
        try {
          // семейный проект: из карточек дней 24–29 — в общий проект семьи
          const proj = {}; cards.forEach((c, k) => { const a = answers[k]; if (a == null) return; if (c.t === 'project') Object.assign(proj, a); if (c.t === 'plan') proj.plan = [].concat(a).filter(Boolean).map(s => ({ step: s })); if (c.t === 'roles') proj.members = [].concat(a).filter(Boolean); if (c.t === 'present') proj.presentation = a; });
          if (Object.keys(proj).length) await api('PUT', `/api/club/c/${token}/project`, { project: proj });
          const teamOut = {}; for (const k in team) teamOut[k] = Array.isArray(team[k]) ? team[k].join(', ') : team[k];
          const r = await api('POST', `/api/club/c/${token}/day/${n}/complete`, { answers, team: teamOut, share });
          celebrate(r);
        } catch (x) { err.textContent = terr(x.message); send.disabled = false; }
      };
    };
    const celebrate = r => {
      const a = r.artifact && C.artifacts.find(x => x.id === r.artifact);
      prog.firstChild.style.width = '100%';
      stage.replaceChildren(h('div', { class: 'card center win' }, h('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: 18 }, (_, j) => h('i', { style: `--i:${j}` }))),
        a ? [h('p', { class: 'eyebrow' }, 'Новый артефакт!'), h('div', { class: 'art-reveal' }, svg(ART.artifact(a.id, a.color, 150))), h('h2', {}, a.name), h('p', {}, a.meaning)]
          : [h('div', { class: 'star' }, '★'), h('h2', {}, dd.type === 'rest' ? 'Хорошего отдыха!' : 'День пройден!')],
        r.first ? h('p', { class: 'xpgain' }, `+${r.xp} опыта`) : h('p', { class: 'muted' }, 'Ответы обновлены.'),
        h('p', { class: 'small muted' }, `Уровень ${r.progress.level} · пройдено дней: ${r.progress.done} из 30`),
        n === 30 && r.first ? h('p', { class: 'note' }, 'Вы прошли первую главу «Найди себя. Создай свою команду»! Следующая глава откроется в начале нового месяца клуба.') : null,
        h('a', { class: 'btn big', href: `/c/${token}`, 'data-link': true }, 'К тропе')));
    };
    intro();
  }

  /* ================= администратор ================= */
  async function admin(tab = 'finance') {
    if (!TOK.get('pka')) {
      const pw = h('input', { type: 'password', autocomplete: 'current-password' }), err = h('p', { class: 'error' });
      return mount(h('div', { class: 'wrap narrow' }, h('h2', {}, 'Администратор клуба'), h('form', { class: 'form', onsubmit: async e => { e.preventDefault(); try { await api('POST', '/api/admin/login', { password: pw.value }); render(); } catch (x) { err.textContent = terr(x.message); } } }, h('label', {}, 'Пароль', pw), err, h('button', { class: 'btn' }, 'Войти'))));
    }
    const tabs = [['finance', 'Финансы'], ['calc', 'Калькулятор'], ['families', 'Семьи и подписки'], ['payments', 'Платежи'], ['events', 'Мероприятия'], ['moderation', 'Модерация'], ['expenses', 'Расходы'], ['activity', 'Активность'], ['settings', 'Настройки']];
    const body = h('div', { class: 'tabbody' });
    mount(h('div', { class: 'wrap wide admin' }, h('div', { class: 'cab-head' }, h('h2', {}, 'Клуб · администрирование'), h('button', { class: 'linkbtn', onclick: async () => { await api('POST', '/api/admin/logout'); TOK.set('pka', null); render(); } }, 'Выйти')),
      h('nav', { class: 'tabs' }, tabs.map(([k, l]) => h('a', { href: '/admin/' + k, 'data-link': true, class: k === tab ? 'on' : '' }, l))), body));
    try { body.append(...[].concat(await ({ finance: aFinance, calc: aCalc, families: aFamilies, payments: aPayments, events: aEvents, moderation: aModeration, expenses: aExpenses, activity: aActivity, settings: aSettings }[tab] || aFinance)())); }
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
    const F = await api('GET', '/api/club/admin/families');
    if (!F.length) return h('p', { class: 'muted' }, 'Семей пока нет.');
    return h('div', {}, F.map(f => {
      const plan = h('select', {}, h('option', { value: 'sub_month' }, 'Месяц — 5 900 ₸'), h('option', { value: 'sub_year', selected: f.sub.requested && f.sub.requested.plan === 'year' }, 'Год — 59 000 ₸'));
      const ref = h('input', { placeholder: 'Номер операции Kaspi / чека' }), fee = h('input', { type: 'number', min: 0, placeholder: 'Комиссия, ₸' }), method = h('select', {}, ['kaspi', 'перевод', 'наличные', 'другое'].map(x => h('option', {}, x)));
      const form = h('div', { class: 'payform', hidden: true }, plan, method, ref, fee,
        h('button', { class: 'btn small', onclick: async e => { const r = await busy(e.target, () => api('POST', '/api/club/admin/pay', { family_id: f.id, kind: plan.value, amount: plan.value === 'sub_year' ? 59000 : 5900, ref: ref.value, fee: Number(fee.value) || 0, method: method.value })); toast(r.duplicate ? 'Этот платёж уже был записан' : r.renewal ? 'Продление записано' : 'Подписка активирована'); go('/admin/families', true); } }, 'Подтвердить оплату'),
        h('button', { class: 'linkbtn', onclick: async e => { if (!ref.value && !confirm('Записать неуспешный платёж без номера?')) return; await busy(e.target, () => api('POST', '/api/club/admin/pay-failed', { family_id: f.id, kind: plan.value, amount: plan.value === 'sub_year' ? 59000 : 5900, ref: ref.value, method: method.value })); toast('Записано'); } }, 'Платёж не прошёл'));
      return h('article', { class: 'tile fam' + (f.sub.requested ? ' req' : '') },
        h('div', { class: 'row between' }, h('div', {}, h('b', {}, f.parent_name || '—'), ' ', h('span', { class: 'muted small' }, f.email), h('p', { class: 'small' }, f.children.map(c => `${c.name} (${c.ageGroup}, дней ${c.done}, ур. ${c.level})`).join(' · ') || 'без детей')),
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
        fld('price', 'Цена, ₸ (0 — бесплатно)', { type: 'number', min: 0 }), fld('member_price', 'Цена для участников клуба, ₸', { type: 'number', min: 0 }), fld('seats', 'Мест (пусто — без ограничения)', { type: 'number', min: 0 }),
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
  async function aModeration() {
    const T = await api('GET', '/api/club/admin/team');
    const q = T.filter(t => t.status !== 'approved');
    return [h('p', { class: 'small muted' }, 'Командная доска: записи детей появляются только после одобрения. Телефоны, ссылки и ники в соцсетях отсекаются автоматически ещё до модерации.'),
      q.length ? h('div', {}, q.map(t => h('div', { class: 'tile post' + (t.status === 'reported' ? ' req' : '') }, h('p', { class: 'small muted' }, `${t.hero} · ${t.age_group} · день ${t.day} · ${t.status === 'reported' ? 'ЖАЛОБА' : 'на проверке'}`), h('p', {}, t.text),
        h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: async e => { await busy(e.target, () => api('POST', `/api/club/admin/team/${t.id}`, { status: 'approved' })); e.target.closest('.post').remove(); } }, 'Одобрить'), h('button', { class: 'btn small ghost', onclick: async e => { await busy(e.target, () => api('POST', `/api/club/admin/team/${t.id}`, { status: 'rejected' })); e.target.closest('.post').remove(); } }, 'Скрыть'))))) : h('p', { class: 'muted' }, 'Всё проверено.')];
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
      h('table', { class: 'tbl' }, h('tr', {}, ['Группа', 'Начато дней', 'Завершено дней', 'Где завершают чаще всего'].map(x => h('th', {}, x))),
        Object.entries(A.byAge).map(([g, v]) => h('tr', {}, h('td', {}, AGE[g] || g), h('td', {}, v.starts), h('td', {}, v.done), h('td', { class: 'small' }, Object.entries(v.days).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([d, c]) => `день ${d}: ${c}`).join(', '))))),
      h('p', {}, `Семейных проектов с названием: ${A.projects}`)];
  }
  async function aSettings() {
    const S = await api('GET', '/api/club/admin/settings');
    const free = h('input', { type: 'number', min: 0, max: 30, value: S.freeDays }), extra = h('input', { type: 'number', min: 0, value: S.extraChildPrice == null ? '' : S.extraChildPrice, placeholder: 'не установлена' }), note = h('textarea', { rows: 3, placeholder: 'Например: «Оплата через Kaspi Gold по номеру, который пришлёт менеджер»' }, S.kaspiNote);
    return h('form', { class: 'form tile', onsubmit: async e => { e.preventDefault(); await busy(e.submitter, () => api('PUT', '/api/club/admin/settings', { freeDays: Number(free.value), extraChildPrice: extra.value, kaspiNote: note.value })); toast('Сохранено'); } },
      h('label', {}, 'Бесплатных дней в начале игры', free), h('label', {}, 'Цена дополнительного детского профиля, ₸ (пока не продаётся)', extra), h('label', {}, 'Подсказка об оплате для родителей', note),
      h('p', { class: 'small muted' }, 'Цены подписки фиксированы: 5 900 ₸ / месяц и 59 000 ₸ / год.'), h('button', { class: 'btn' }, 'Сохранить'));
  }

  render();
})();
