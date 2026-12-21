// «Путь к себе» — клиентское приложение (без сборки и фреймворков).
(() => {
  const app = document.getElementById('app');
  // Подсайт: приложение живёт по адресу /put/ на сайте Q-arts, сервер — папка server/ (адрес в config.js).
  const BASE = window.PKS_BASE || '/put';
  const appPath = () => (location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length) : location.pathname).replace(/^\/index\.html$/, '/') || '/';
  const withBase = p => (p.startsWith('/') && !p.startsWith(BASE + '/') && p !== BASE ? BASE + p : p);
  const TOK = { get: k => localStorage.getItem('pks:t:' + k), set: (k, v) => (v ? localStorage.setItem('pks:t:' + k, v) : localStorage.removeItem('pks:t:' + k)) };
  const CFG = window.PKS_CONFIG || {};
  let lang = localStorage.getItem('pks:lang') || 'ru';
  const t = k => (I18N[lang] && I18N[lang][k]) || I18N.ru[k] || k;
  const terr = code => (I18N[lang].errors || I18N.ru.errors)[code] || I18N.ru.errors[code] || code;
  const visitor = localStorage.getItem('pks:v') || (localStorage.setItem('pks:v', Math.random().toString(36).slice(2)), localStorage.getItem('pks:v'));

  // ---------- DOM ----------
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
  if (window.PKS_DEMO) document.addEventListener('DOMContentLoaded', () => document.body.prepend(h('div', { class: 'demo-bar' }, 'Демо-просмотр: ответы сохраняются только в этом браузере. Пароль админки — demo.')));
  const mount = (...nodes) => { app.replaceChildren(...nodes); app.focus({ preventScroll: true }); window.scrollTo(0, 0); };
  const toast = msg => { const el = h('div', { class: 'toast', role: 'status' }, msg); document.body.append(el); setTimeout(() => el.remove(), 2400); };

  // ---------- API ----------
  async function api(method, url, body) {
    const path = url.split('?')[0];
    // структура анкет — статичные файлы подсайта (быстрее, чем через сервер)
    const mq = method === 'GET' && path.match(/^\/api\/q\/([\w-]+)$/);
    if (mq) {
      const r = await fetch(`${BASE}/content/${lang}/${mq[1]}.json`).catch(() => null) || {};
      if (!r.ok) { const e = new Error(r.status === 404 ? 'not_found' : 'network'); e.status = r.status; throw e; }
      return r.json();
    }
    const req = { method, path, lang, body: body || {}, auth: { pks: TOK.get('pks'), pkc: TOK.get('pkc'), pka: TOK.get('pka') } };
    let res;
    if (window.PKS_DEMO) { res = JSON.parse(JSON.stringify(window.pksHandle_(JSON.parse(JSON.stringify(req))))); }
    else try { res = await (await fetch(CFG.apiUrl, { method: 'POST', body: JSON.stringify({ pks: req }) })).json(); }
    catch (x) { const e = new Error('network'); e.status = 0; throw e; }
    for (const [k, v] of Object.entries(res.set || {})) TOK.set(k, v);
    if (res.status >= 400) { const e = new Error((res.data && res.data.error) || 'http_' + res.status); e.status = res.status; throw e; }
    return res.data;
  }
  const track = (type, extra = {}) => api('POST', '/api/events', { type, visitor, ...extra }).catch(() => {});

  // ---------- маршруты ----------
  const routes = [
    [/^\/$/, home], [/^\/start$/, register], [/^\/login$/, login], [/^\/family$/, family],
    [/^\/family\/(\d+)\/parent$/, parentRun], [/^\/family\/(\d+)\/report$/, familyReport],
    [/^\/c\/([\w-]+)$/, childEntry], [/^\/c\/([\w-]+)\/report$/, childReport],
    [/^\/privacy$/, privacy], [/^\/admin$/, admin],
  ];
  function go(path, replace) { history[replace ? 'replaceState' : 'pushState']({}, '', withBase(path)); render(); }
  async function render() {
    const p = appPath();
    document.documentElement.lang = lang;
    document.getElementById('brandText').textContent = t('brand');
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    document.getElementById('foot').textContent = `${t('project')} · ${t('footer')}`;
    for (const [re, fn] of routes) { const m = p.match(re); if (m) { try { await fn(...m.slice(1)); } catch (e) { if (e.status === 401 && !p.startsWith('/c/') && p !== '/admin') return go('/login', true); mount(h('div', { class: 'wrap' }, h('p', { class: 'error' }, terr(e.message === 'Failed to fetch' ? 'network' : e.message)))); } return; } }
    mount(h('div', { class: 'wrap' }, h('h1', {}, t('notFound')), h('a', { href: '/', 'data-link': true, class: 'btn' }, t('toHome'))));
  }
  document.addEventListener('click', e => { const a = e.target.closest('a[data-link]'); if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(a.getAttribute('href')); } });
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; localStorage.setItem('pks:lang', lang); render(); }));
  window.addEventListener('popstate', render);

  // ---------- тропа (главный визуальный мотив) ----------
  function trail(stops, active = -1, w = 420, hgt = 300) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${hgt}`); svg.setAttribute('class', 'trail'); svg.setAttribute('aria-hidden', 'true');
    const d = `M 30 ${hgt - 44} C 140 ${hgt - 34}, 60 ${hgt * 0.55}, 190 ${hgt * 0.55} S 300 ${hgt * 0.25}, ${w - 40} 34`;
    for (const cls of ['road-bg', 'road']) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); svg.append(p); }
    requestAnimationFrame(() => {
      const path = svg.querySelector('.road'); if (!path.getTotalLength) return;
      const L = path.getTotalLength();
      stops.forEach((label, i) => {
        const pt = path.getPointAtLength(L * (i / Math.max(1, stops.length - 1)));
        const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); c.setAttribute('r', 11); c.setAttribute('class', 'stop' + (i <= active ? ' on' : '')); svg.append(c);
        if (label) { const tx = document.createElementNS(NS, 'text'); tx.setAttribute('x', Math.min(pt.x + 18, w - 8)); tx.setAttribute('y', pt.y + 5); if (pt.x > w - 120) { tx.setAttribute('x', pt.x - 18); tx.setAttribute('text-anchor', 'end'); } tx.textContent = label; svg.append(tx); }
      });
    });
    return svg;
  }

  // ---------- главная ----------
  function home() {
    track('page_view');
    const stopLabels = { ru: ['Анкеты', 'Отчёт', '30 дней'], kk: ['Сауалнамалар', 'Есеп', '30 күн'], en: ['Questionnaires', 'Report', '30 days'] }[lang];
    mount(h('div', { class: 'wrap wide' },
      h('section', { class: 'hero' },
        h('div', {},
          h('h1', {}, t('heroTitle')),
          h('p', { class: 'lead' }, t('heroLead')),
          h('div', { class: 'row' },
            h('a', { class: 'btn', href: '/start', 'data-link': true, onclick: () => track('start_click') }, t('start')),
            h('a', { class: 'btn ghost', href: '/login', 'data-link': true }, t('haveAccount')))),
        trail(stopLabels, 0)),
      CFG.welcomeVideo ? h('video', { class: 'video', src: CFG.welcomeVideo, controls: true, preload: 'metadata', playsinline: true }) : null,
      h('ul', { class: 'facts' },
        ...[['whyT', 'whyD'], ['timeT', 'timeD'], ['sepT', 'sepD'], ['notExamT', 'notExamD'], ['privT', 'privD'], ['resultT', 'resultD']].map(([a, b]) => h('li', {}, h('b', {}, t(a)), t(b)))),
      h('a', { class: 'btn', href: '/start', 'data-link': true, onclick: () => track('start_click') }, t('start'))));
  }

  // ---------- регистрация / вход ----------
  function register() {
    const err = h('p', { class: 'error', role: 'alert' });
    const f = h('form', { class: 'panel', novalidate: true, onsubmit: async e => {
      e.preventDefault(); err.textContent = '';
      const fd = new FormData(f);
      if (!fd.get('c1') || !fd.get('c2')) { err.textContent = terr('consent_required'); return; }
      try { await api('POST', '/api/register', { parentName: fd.get('name'), email: fd.get('email'), password: fd.get('password'), lang, consent: true }); go('/family'); }
      catch (x) { err.textContent = terr(x.message); }
    } },
      h('label', { class: 'field' }, h('span', {}, t('parentName')), h('input', { type: 'text', name: 'name', autocomplete: 'given-name', maxlength: 80 })),
      h('label', { class: 'field' }, h('span', {}, t('email')), h('input', { type: 'email', name: 'email', required: true, autocomplete: 'email' })),
      h('label', { class: 'field' }, h('span', {}, t('password')), h('input', { type: 'password', name: 'password', required: true, minlength: 8, autocomplete: 'new-password' })),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'c1' }), h('span', {}, t('consent1'))),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'c2' }), h('span', {}, t('consent2'), ' ', h('a', { href: '/privacy', target: '_blank' }, t('privacyLink')))),
      err, h('button', { class: 'btn', type: 'submit' }, t('register')));
    mount(h('div', { class: 'wrap' }, h('h1', {}, t('regTitle')), h('p', { class: 'muted' }, t('regLead')), f, h('a', { href: '/login', 'data-link': true }, t('haveAccount'))));
  }
  function login() {
    const err = h('p', { class: 'error', role: 'alert' });
    const f = h('form', { class: 'panel', onsubmit: async e => {
      e.preventDefault(); err.textContent = ''; const fd = new FormData(f);
      try { await api('POST', '/api/login', { email: fd.get('email'), password: fd.get('password') }); go('/family'); } catch (x) { err.textContent = terr(x.message); }
    } },
      h('label', { class: 'field' }, h('span', {}, t('email')), h('input', { type: 'email', name: 'email', required: true, autocomplete: 'email' })),
      h('label', { class: 'field' }, h('span', {}, t('password').replace(/\s*\(.*\)/, '')), h('input', { type: 'password', name: 'password', required: true, autocomplete: 'current-password' })),
      err, h('button', { class: 'btn', type: 'submit' }, t('login')));
    mount(h('div', { class: 'wrap' }, h('h1', {}, t('loginTitle')), f, h('a', { href: '/start', 'data-link': true }, t('noAccount'))));
  }

  // ---------- кабинет семьи ----------
  async function family() {
    const me = await api('GET', '/api/me');
    const err = h('p', { class: 'error', role: 'alert' });
    const add = h('form', { class: 'panel', onsubmit: async e => {
      e.preventDefault(); err.textContent = ''; const fd = new FormData(add);
      try { await api('POST', '/api/children', { name: fd.get('name'), age: Number(fd.get('age')) }); render(); } catch (x) { err.textContent = terr(x.message); }
    } },
      h('h2', {}, t('addChild')),
      h('label', { class: 'field' }, h('span', {}, t('childName')), h('input', { type: 'text', name: 'name', required: true, maxlength: 40 })),
      h('label', { class: 'field' }, h('span', {}, t('childAge')), h('input', { type: 'number', name: 'age', min: 7, max: 18, required: true, inputmode: 'numeric' })),
      err, h('button', { class: 'btn', type: 'submit' }, t('create')));
    const kids = me.children.map(k => {
      const link = `${location.origin}${BASE}/c/${k.token}`;
      const pState = k.parent_done_at ? 'done' : k.parent_started_at ? 'half' : '';
      const cState = k.child_done_at ? 'done' : k.child_started_at ? 'half' : '';
      const st = s => (s === 'done' ? t('done') : s === 'half' ? t('inProgress') : t('notStarted'));
      const inp = h('input', { type: 'text', value: link, readonly: true, 'aria-label': t('childPart') });
      return h('article', { class: 'kid' },
        h('h3', {}, k.display_name), h('p', { class: 'muted small' }, `${t('ageGroup')} ${k.age_group}`),
        h('ol', { class: 'steps' },
          h('li', {}, h('span', { class: 'dot ' + pState }), h('div', {}, h('b', {}, t('yourPart')), h('div', { class: 'muted small' }, `${st(pState)} · ${k.parent_answered} ${t('of')} ${k.parentTotal} ${t('answered')}`),
            !k.parent_done_at ? h('a', { class: 'btn small', href: `/family/${k.diag_id}/parent`, 'data-link': true, style: 'margin-top:8px' }, k.parent_started_at ? t('continue') : t('begin')) : null)),
          h('li', {}, h('span', { class: 'dot ' + cState }), h('div', {}, h('b', {}, t('childPart')), h('div', { class: 'muted small' }, st(cState)),
            !k.child_done_at ? h('div', {}, h('p', { class: 'small', style: 'margin:8px 0 0' }, t('childLinkLead'), k.age_group !== '7-10' ? ' ' + t('childLinkTeen') : ''),
              h('div', { class: 'linkbox' }, inp, h('button', { class: 'btn small ghost', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(link); } catch { inp.select(); document.execCommand('copy'); } toast(t('copied')); } }, t('copy'))),
              h('a', { class: 'btn small ghost', style: 'margin-top:8px', href: `https://wa.me/?text=${encodeURIComponent(t('brand') + ': ' + link)}`, target: '_blank', rel: 'noopener' }, t('shareWa'))) : null)),
          h('li', {}, h('span', { class: 'dot ' + (k.report_generated_at ? 'done' : '') }), h('div', {}, h('b', {}, t('reportPart')),
            k.parent_done_at && k.child_done_at ? h('a', { class: 'btn small', href: `/family/${k.diag_id}/report`, 'data-link': true, style: 'margin-top:8px' }, t('open')) : h('div', { class: 'muted small' }, t('waitBoth'))))));
    });
    mount(h('div', { class: 'wrap' },
      h('div', { class: 'row', style: 'justify-content:space-between' }, h('h1', { style: 'margin:0' }, t('family')),
        h('button', { class: 'btn small ghost', onclick: async () => { await api('POST', '/api/logout'); go('/'); } }, t('logout'))),
      h('p', { class: 'muted' }, me.family.parent_name || me.family.email),
      ...kids, add,
      h('button', { class: 'btn danger small', onclick: async () => { if (confirm(t('deleteConfirm'))) { await api('DELETE', '/api/family'); toast(t('deleted')); go('/'); } } }, t('deleteData'))));
  }

  // ---------- прохождение анкеты (общий модуль для родителя и ребёнка) ----------
  function runner({ q, answers, save, complete, theme, scope, onDone }) {
    const qs = q.sections.flatMap(s => s.questions.map(x => ({ ...x, section: s })));
    const pendKey = 'pks:pending:' + scope;
    const pending = () => JSON.parse(localStorage.getItem(pendKey) || '{}');
    const setPending = p => localStorage.setItem(pendKey, JSON.stringify(p));
    Object.assign(answers, pending()); // восстановление того, что не успело уйти на сервер
    let i = qs.findIndex(x => answers[x.id] == null); if (i < 0) i = qs.length - 1;
    const savedEl = h('div', { class: 'saved', 'aria-live': 'polite' });
    async function flush() {
      const p = pending();
      for (const [qid, v] of Object.entries(p)) {
        try { await save(qid, v); const np = pending(); delete np[qid]; setPending(np); savedEl.textContent = t('saved'); }
        catch (e) { if (e.status === 400) { const np = pending(); delete np[qid]; setPending(np); } else { savedEl.textContent = t('offline'); return; } }
      }
    }
    let timer, nextBtn = null;
    function put(qid, v) { answers[qid] = v; if (nextBtn && nextBtn.dataset.kind === 'next') nextBtn.textContent = v == null ? t('skip') : t('next'); const p = pending(); p[qid] = v; setPending(p); savedEl.textContent = t('saving'); clearTimeout(timer); timer = setTimeout(flush, 500); }
    window.addEventListener('online', flush);
    flush();

    function scaleLabels(x) {
      if (x.scaleLabels) return x.scaleLabels;
      if (x.type === 'scale+open') return { 1: { ru: 'нет', kk: 'жоқ', en: 'no' }[lang], 5: { ru: 'да', kk: 'иә', en: 'yes' }[lang] };
      return q.scaleLabels || { 1: { ru: 'совсем нет', kk: 'мүлде жоқ', en: 'not at all' }[lang], 5: { ru: 'полностью да', kk: 'толығымен иә', en: 'completely' }[lang] };
    }

    function input(x) {
      const a = answers[x.id] || {};
      const wrap = h('div', {});
      if (x.type === 'open' || x.type === 'short') {
        const ta = h('textarea', { placeholder: x.type === 'short' ? t('shortPh') : t('openPh'), 'aria-label': x.text, maxlength: x.type === 'short' ? 1500 : 4000, style: x.type === 'short' ? 'min-height:80px' : null }); ta.value = a.v || '';
        ta.addEventListener('input', () => put(x.id, ta.value.trim() ? { v: ta.value } : null)); wrap.append(ta);
      }
      if (x.type === 'scale' || x.type === 'scale+open') {
        const labels = scaleLabels(x);
        const cur = h('div', { class: 'scale-current' }, a.v ? `${a.v} — ${labels[a.v] || ''}` : '');
        const btns = [1, 2, 3, 4, 5].map(n => h('button', { type: 'button', 'aria-pressed': String(a.v === n), 'aria-label': `${n}${labels[n] ? ' — ' + labels[n] : ''}`, onclick: () => {
          const nv = { ...(answers[x.id] || {}), v: n }; put(x.id, nv); btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k + 1 === n))); cur.textContent = `${n}${labels[n] ? ' — ' + labels[n] : ''}`;
        } }, String(n)));
        wrap.append(h('div', { class: 'scale', role: 'group' }, btns), h('div', { class: 'scale-labels' }, h('span', {}, '1 — ' + (labels[1] || '')), h('span', {}, '5 — ' + (labels[5] || ''))), cur);
        if (x.type === 'scale+open') { const ta = h('textarea', { placeholder: t('commentPh'), style: 'min-height:80px' }); ta.value = a.text || ''; ta.addEventListener('input', () => { const cur2 = answers[x.id] || {}; put(x.id, { ...cur2, text: ta.value || undefined, v: cur2.v ?? null }); }); wrap.append(ta); }
      }
      if (['single', 'multi', 'single+open'].includes(x.type)) {
        const multi = x.type === 'multi';
        const sel = new Set(multi ? a.v || [] : a.v ? [a.v] : []);
        const other = h('input', { type: 'text', placeholder: t('otherPh'), class: 'hidden', maxlength: 500, style: 'margin-bottom:14px' }); other.value = a.other || '';
        const counter = h('div', { class: 'small muted', style: 'margin-bottom:8px' });
        const sync = () => {
          const v = multi ? [...sel] : [...sel][0];
          const cur = answers[x.id] || {};
          const hasOther = [...sel].some(id => x.options.find(o => o.id === id)?.other);
          other.classList.toggle('hidden', !hasOther);
          if (multi && x.max) counter.textContent = `${t('upTo')} ${x.max} · ${t('chosen')}: ${sel.size}`;
          put(x.id, sel.size ? { v, ...(hasOther && other.value ? { other: other.value } : {}), ...(cur.text ? { text: cur.text } : {}) } : null);
        };
        const btns = x.options.map(o => h('button', { type: 'button', class: 'opt' + (multi ? ' multi' : ''), 'aria-pressed': String(sel.has(o.id)), onclick: e => {
          if (multi) {
            if (sel.has(o.id)) sel.delete(o.id);
            else if (o.neutral) { sel.clear(); sel.add(o.id); } // «Пока не знаю», «По-разному» — исключают остальные варианты
            else { for (const id of [...sel]) if (x.options.find(z => z.id === id)?.neutral) sel.delete(id); if (x.max && sel.size >= x.max) { toast(`${t('upTo')} ${x.max}`); return; } sel.add(o.id); }
          }
          else { sel.clear(); sel.add(o.id); }
          btns.forEach((b, k) => b.setAttribute('aria-pressed', String(sel.has(x.options[k].id)))); sync();
        } }, h('span', { class: 'mark' }), h('span', {}, o.text)));
        other.addEventListener('input', sync);
        if (multi && x.max) counter.textContent = `${t('upTo')} ${x.max} · ${t('chosen')}: ${sel.size}`;
        other.classList.toggle('hidden', ![...sel].some(id => x.options.find(o => o.id === id)?.other));
        wrap.append(counter, h('div', { class: 'opts', role: 'group' }, btns), other);
        if (x.followup) { const ta = h('textarea', { placeholder: x.followup, 'aria-label': x.followup, style: 'min-height:80px' }); ta.value = a.text || ''; ta.addEventListener('input', () => { const cur = answers[x.id] || {}; if (cur.v) put(x.id, { ...cur, text: ta.value || undefined }); }); wrap.append(h('p', { class: 'small', style: 'margin:0 0 6px' }, x.followup), ta); }
      }
      if (x.type === 'sentences') {
        const vals = a.sentences || x.options.map(() => '');
        x.options.forEach((o, k) => { const inp = h('input', { type: 'text', 'aria-label': o.text, maxlength: 1000 }); inp.value = vals[k] || ''; inp.addEventListener('input', () => { vals[k] = inp.value; put(x.id, vals.some(Boolean) ? { sentences: [...vals] } : null); }); wrap.append(h('label', { class: 'field' }, h('span', {}, o.text), inp)); });
      }
      return wrap;
    }

    function show() {
      const x = qs[i];
      const secIdx = q.sections.indexOf(x.section);
      const body = h('div', { class: `wrap age-${theme}` },
        h('div', { class: 'q-head' }, h('div', { class: 'q-progress' }, h('span', {}, `${t('question')} ${i + 1} ${t('of')} ${qs.length}`), h('div', { class: 'q-bar' }, h('i', { style: `width:${Math.round(100 * (i + 1) / qs.length)}%` })))),
        h('div', { class: 'q-section' }, x.section.title),
        h('p', { class: 'q-text' + (x.text.length > 100 ? ' long' : ''), id: 'qt' }, x.text),
        x.hint ? h('p', { class: 'q-hint' }, x.hint) : x.type === 'multi' ? h('p', { class: 'q-hint' }, t('multiHint')) : null,
        x.untranslated && lang !== 'ru' ? h('p', { class: 'flag-note' }, { kk: 'Бұл сұрақтың аудармасы әлі дайын емес.', en: 'This question has not been translated yet.' }[lang]) : null,
        input(x),
        h('div', { class: 'q-nav' },
          h('button', { class: 'btn ghost small', type: 'button', disabled: i === 0, onclick: () => { i--; show(); } }, t('back')),
          savedEl,
          nextBtn = i < qs.length - 1
            ? h('button', { class: 'btn', type: 'button', 'data-kind': 'next', onclick: () => { i++; show(); } }, answers[x.id] ? t('next') : t('skip'))
            : h('button', { class: 'btn', type: 'button', onclick: finish }, t('finish'))));
      mount(body);
    }
    async function finish() {
      await flush();
      if (Object.keys(pending()).length) { toast(terr('network')); return; }
      const missing = qs.filter(x => answers[x.id] == null).length;
      if (missing && !confirm(`${t('unanswered')} ${missing}. ${t('finishAnyway')}?`)) return;
      await onDone();
    }
    show();
  }

  async function parentRun(id) {
    const d = await api('GET', `/api/diag/${id}/parent`);
    if (d.done) return go('/family', true);
    const q = await api('GET', `/api/q/parent-${d.ageGroup}`);
    const startScreen = () => mount(h('div', { class: 'wrap' }, h('h1', {}, q.meta.title), q.meta.time ? h('p', { class: 'muted' }, q.meta.time) : null, ...q.intro.map(p => h('p', {}, p)),
      h('button', { class: 'btn', onclick: run }, Object.keys(d.answers).length ? t('continue') : t('begin'))));
    const run = () => runner({ q, answers: d.answers, theme: 'parent', scope: 'p' + id, save: (qid, value) => api('PUT', `/api/diag/${id}/parent/answer`, { qid, value }),
      onDone: async () => { await api('POST', `/api/diag/${id}/parent/complete`); mount(h('div', { class: 'wrap' }, h('h1', {}, t('finishTitle')), h('p', {}, t('finishParent')), h('a', { class: 'btn', href: '/family', 'data-link': true }, t('toFamily')))); } });
    startScreen();
  }

  // ---------- отчёт семьи ----------
  async function familyReport(id) {
    const r = await api('GET', `/api/diag/${id}/report`);
    if (!r.ready) return mount(h('div', { class: 'wrap' }, h('h1', {}, t('notReady')), h('p', {}, !r.childDone ? t('childPending') : t('parentPending')), h('a', { class: 'btn', href: '/family', 'data-link': true }, t('toFamily'))));
    const rep = r.report;
    const ev = it => (it.evidence ? h('div', { class: 'ev' }, it.evidence) : null);
    const secs = rep.sections.map((s, n) => {
      const body = [];
      for (const it of s.items || []) {
        if (it.statementTexts) body.push(h('div', { class: 'ritem' }, h('h3', {}, it.title), h('p', {}, it.text), h('ul', {}, it.statementTexts.map(x => h('li', {}, x)))));
        else if (it.quote) body.push(h('div', { class: 'ritem' }, h('p', {}, it.text), h('blockquote', {}, it.quote), ev(it)));
        else body.push(h('div', { class: 'ritem' + (it.kind ? ' ' + it.kind : '') + (s.id === 's8' ? ' message' : '') }, h('p', {}, it.text), ev(it)));
      }
      if (s.plan) body.push(planView(s.plan));
      if (s.id === 's7' && rep.stepToday) body.push(h('div', { class: 'ritem' }, h('p', {}, rep.stepToday.label), h('blockquote', {}, rep.stepToday.text)));
      if (s.id === 's7' && rep.changeFirst) body.push(h('div', { class: 'ritem' }, h('p', {}, rep.changeFirst.label), h('blockquote', {}, rep.changeFirst.text)));
      return h('section', { class: 'rsec' }, h('h2', {}, h('span', { class: 'n' }, String(n + 1)), s.title), ...body);
    });
    const shareUrl = location.origin + BASE + '/';
    mount(h('div', { class: 'wrap report' },
      h('p', { class: 'muted small no-print' }, h('a', { href: '/family', 'data-link': true }, t('toFamily'))),
      h('h1', {}, t('reportTitle')),
      h('p', {}, `${t('reportFor')}: ${r.childName} · ${r.ageGroup}`),
      h('p', { class: 'muted small' }, r.review === 'reviewed' ? t('reviewed') : t('autoGen')),
      h('div', { class: 'row no-print', style: 'margin-bottom:20px' }, h('button', { class: 'btn', onclick: () => { track('report_download', { diagnosticId: id }); toast(t('printHint')); setTimeout(() => print(), 300); } }, t('print'))),
      ...secs,
      h('p', { class: 'small muted' }, rep.disclaimer),
      h('aside', { class: 'club' }, h('h2', {}, t('clubTitle')), h('p', {}, t('clubText')),
        CFG.clubUrl ? h('a', { class: 'btn', href: CFG.clubUrl, onclick: () => track('club_click', { diagnosticId: id }) }, t('clubBtn')) : h('p', { class: 'muted' }, t('clubSoon'))),
      h('div', { class: 'row no-print' }, h('a', { class: 'btn ghost small', href: `https://wa.me/?text=${encodeURIComponent(t('heroTitle') + ' ' + shareUrl)}`, target: '_blank', rel: 'noopener', onclick: () => track('share_click') }, t('shareDiag')))));
  }
  function planView(p) {
    const box = h('div', {});
    if (p.type === 'weeks') for (const w of p.weeks) box.append(h('div', { class: 'week' }, h('b', {}, w.title), h('div', { class: 'muted small' }, w.sub), h('ul', {}, w.items.map(x => h('li', {}, x)))));
    else for (const s of p.steps) box.append(h('div', { class: 'week' }, h('b', {}, s.title), h('p', { style: 'margin:4px 0' }, s.text), s.items.length ? h('ul', {}, s.items.map(x => h('li', {}, x))) : null));
    if (p.talk?.length) box.append(h('h3', {}, t('talkTitle')), h('ul', {}, p.talk.map(x => h('li', {}, x))));
    if (p.note) box.append(h('p', { class: 'muted small' }, p.note));
    return box;
  }

  // ---------- ребёнок ----------
  async function childEntry(token) {
    const c = await api('GET', `/api/child/${token}`);
    const band = c.ageGroup === '7-10' ? 'young' : 'teen';
    if (c.done && c.authed) return go(`/c/${token}/report`, true);
    if (c.needsPin && !c.authed) {
      const err = h('p', { class: 'error', role: 'alert' });
      const f = h('form', { class: 'panel', onsubmit: async e => { e.preventDefault(); err.textContent = ''; try { await api('POST', `/api/child/${token}/pin`, { pin: new FormData(f).get('pin') }); render(); } catch (x) { err.textContent = terr(x.message); } } },
        h('label', { class: 'field' }, h('span', {}, c.pinSet ? t('pinEnter') : t('pinCreate')), h('input', { name: 'pin', inputmode: 'numeric', pattern: '\\d{4}', maxlength: 4, autocomplete: c.pinSet ? 'current-password' : 'new-password', type: 'password', required: true })),
        h('p', { class: 'small muted' }, t('pinWhy')), err, h('button', { class: 'btn', type: 'submit' }, t('pinBtn')));
      return mount(h('div', { class: `wrap age-${c.ageGroup}` }, h('h1', {}, `${t('childHello')}, ${c.name}!`), f));
    }
    const q = await api('GET', `/api/q/child-${c.ageGroup}`);
    const data = await api('GET', `/api/child/${token}/answers`);
    const intro = () => mount(h('div', { class: `wrap age-${c.ageGroup}` },
      trail(['', '', '', ''], 0, 420, 180),
      ...q.intro.map((p, k) => k === 0 ? h('h1', {}, p.replace('!', `, ${c.name}!`)) : h('p', {}, p)),
      h('div', { class: 'note' }, h('h3', {}, t('whoSeesT')), h('p', {}, t('whoSees_' + band)), h('p', { class: 'small muted' }, t('whoSees_safety'))),
      h('button', { class: 'btn', onclick: async () => { await api('POST', `/api/child/${token}/informed`).catch(() => {}); run(); } }, Object.keys(data.answers).length ? t('continue') : t('childIntroBtn'))));
    const run = () => runner({ q, answers: data.answers, theme: c.ageGroup, scope: 'c' + token,
      save: async (qid, value) => { const r = await api('PUT', `/api/child/${token}/answer`, { qid, value }); if (r.support) showSupport(); return r; },
      onDone: () => finishChild(token, c) });
    intro();
  }
  let supportShown = false;
  function showSupport() {
    if (supportShown) return; supportShown = true;
    const msg = { ru: 'Если тебе сейчас тяжело или небезопасно, ты можешь бесплатно позвонить по номеру 150 — телефон доверия для детей и молодёжи, или 111 — по вопросам семьи и защиты прав детей. В опасной ситуации звони 112. Ты не один(одна).', kk: 'Егер саған қазір қиын не қауіпті болса, 150 нөміріне тегін қоңырау шала аласың — балалар мен жастарға арналған сенім телефоны, немесе 111 — отбасы және бала құқықтарын қорғау мәселелері бойынша. Қауіпті жағдайда 112-ге қоңырау шал. Сен жалғыз емессің.', en: 'If things feel hard or unsafe right now, you can call 150 for free — the helpline for children and young people — or 111 for family and child-protection issues. In danger, call 112. You are not alone.' }[lang];
    const box = h('div', { class: 'help', role: 'alert' }, h('p', { style: 'margin:0' }, msg));
    app.querySelector('.wrap')?.prepend(box);
  }
  function finishChild(token, c) {
    const done = async share => { await api('POST', `/api/child/${token}/complete`, { shareMessage: share }); mount(h('div', { class: `wrap age-${c.ageGroup}` }, trail(['', '', '', ''], 3, 420, 180), h('h1', {}, t('childDone')), h('a', { class: 'btn', href: `/c/${token}/report`, 'data-link': true }, t('myReport')))); };
    if (c.ageGroup === '15-18') return done(false);
    mount(h('div', { class: `wrap age-${c.ageGroup}` }, h('h2', {}, t('shareQ')), h('div', { class: 'opts' },
      h('button', { class: 'opt', onclick: () => done(true) }, h('span', { class: 'mark' }), t('shareYes')),
      h('button', { class: 'opt', onclick: () => done(false) }, h('span', { class: 'mark' }), t('shareNo')))));
  }
  async function childReport(token) {
    const r = await api('GET', `/api/child/${token}/report`);
    if (!r.ready) return go(`/c/${token}`, true);
    const rep = r.report;
    mount(h('div', { class: 'wrap report' },
      rep.helpline ? h('div', { class: 'help', role: 'note' }, rep.helpline) : null,
      h('h1', {}, rep.title),
      ...rep.blocks.map(b => h('section', { class: 'rsec' }, h('h2', {}, b.title),
        b.quotes?.length ? b.quotes.map(x => h('blockquote', {}, x)) : null,
        b.text ? h('p', {}, b.text) : null,
        b.items ? h('ul', {}, b.items.map(x => h('li', {}, x))) : null,
        b.plan ? planView(b.plan) : null)),
      h('p', { class: 'small muted' }, rep.disclaimer),
      h('button', { class: 'btn ghost no-print', onclick: () => print() }, t('print'))));
  }

  // ---------- политика данных ----------
  function privacy() {
    const T = {
      ru: [['Что мы собираем', 'Почту и пароль родителя (для входа), имя или псевдоним ребёнка, его возраст и ответы на анкеты. Мы не просим фамилию, адрес, школу, ИИН и фотографии.'],
        ['Где хранятся данные', 'В защищённой базе данных на сервере на территории Республики Казахстан, как требует Закон РК «О персональных данных и их защите». Пароли хранятся только в зашифрованном виде.'],
        ['Кто видит ответы', 'Родитель видит свои ответы и семейный отчёт. Личные ответы подростка 11–18 лет защищены его PIN-кодом и не показываются родителю. Администраторы видят только обезличенную статистику; доступ к отчётам для проверки качества журналируется.'],
        ['Безопасность ребёнка', 'Если в ответах ребёнка есть признаки угрозы его жизни или безопасности, ответ отмечается для ответственного специалиста. Ребёнку сразу показываются бесплатные телефоны помощи: 150, 111 и 112. Ответственный сотрудник действует по протоколу безопасности.'],
        ['Чего мы не делаем', 'Не используем ответы детей для рекламы, не передаём их третьим лицам, не публикуем отчёты, не составляем рейтинги и не сравниваем детей.'],
        ['Отзыв согласия и удаление', 'В кабинете семьи есть кнопка «Удалить все данные семьи». Она удаляет аккаунт, анкеты и отчёты и отзывает согласие на обработку данных.'],
        ['Что это за диагностика', 'Это образовательная диагностика, а не медицинское или психологическое заключение. Методика авторская и пока не прошла научную валидацию.']],
    };
    const items = T[lang] || T.ru;
    mount(h('div', { class: 'wrap' }, h('h1', {}, t('privacyTitle')), lang !== 'ru' ? h('p', { class: 'flag-note' }, { kk: 'Бұл беттің аудармасы әлі дайын емес.', en: 'This page has not been translated yet.' }[lang]) : null,
      ...items.map(([a, b]) => h('section', { class: 'panel' }, h('h3', {}, a), h('p', { style: 'margin:0' }, b))),
      h('p', { class: 'small muted' }, 'Черновик для проверки юристом. Полный текст политики и согласия — в пакете документов. Версия: 2026-12-v1.')));
  }

  // ---------- админ-панель ----------
  async function admin() {
    let stats;
    try { stats = await api('GET', '/api/admin/stats'); } catch (e) {
      if (e.status !== 401 && e.status !== 503) throw e;
      const err = h('p', { class: 'error' }, e.status === 503 ? 'ADMIN_PASSWORD не задан на сервере.' : '');
      const f = h('form', { class: 'panel', onsubmit: async ev => { ev.preventDefault(); try { await api('POST', '/api/admin/login', { password: new FormData(f).get('p') }); render(); } catch (x) { err.textContent = terr(x.message); } } },
        h('label', { class: 'field' }, h('span', {}, t('adminPass')), h('input', { type: 'password', name: 'p', required: true, autocomplete: 'current-password' })), err, h('button', { class: 'btn' }, t('login')));
      return mount(h('div', { class: 'wrap' }, h('h1', {}, t('adminTitle')), f));
    }
    const view = h('div', {});
    const tabs = [['Обзор', overview], ['Диагностики', diags], ['Флаги безопасности', flags], ['Анкеты и переводы', contentTab], ['Ошибки', errorsTab], ['Журнал доступа', logTab]];
    const tabBtns = tabs.map(([name, fn], k) => h('button', { 'aria-pressed': String(k === 0), onclick: () => { tabBtns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k))); fn(); } }, name));
    function overview() {
      const max = Math.max(1, ...stats.funnel.map(f => f.count));
      const names = { page_view: 'Посещения страницы', start_click: 'Нажали «Пройти»', register: 'Регистрация семьи', age_selected: 'Выбрана возрастная группа', parent_start: 'Начата анкета родителя', parent_done: 'Завершена анкета родителя', child_start: 'Начата анкета ребёнка', child_done: 'Завершена анкета ребёнка', report_generated: 'Сформирован отчёт', report_download: 'Скачивание отчёта', club_click: 'Переход к клубу', payment_click: 'Переход к оплате' };
      view.replaceChildren(
        h('div', { class: 'kpis' }, ...[['Семей', stats.families], ['Диагностик начато', stats.started], ['Завершено полностью', stats.completed], ['Процент завершения', stats.diagnostics ? Math.round(100 * stats.completed / stats.diagnostics) + '%' : '—'], ['Открытых флагов', stats.flaggedOpen], ['Ошибок за сутки', stats.errors24h]].map(([a, b]) => h('div', {}, h('b', {}, String(b)), a))),
        h('h3', {}, 'По возрастам'),
        h('table', {}, h('tr', {}, ['Возраст', 'Создано', 'Родитель завершил', 'Ребёнок завершил', 'Оба'].map(x => h('th', {}, x))), stats.byAge.map(r => h('tr', {}, [r.age_group, r.started, r.parent_done, r.child_done, r.both_done].map(x => h('td', {}, String(x)))))),
        h('h3', { style: 'margin-top:24px' }, 'Воронка'),
        h('table', {}, h('tr', {}, ['Этап', 'Количество', 'Конверсия с прошлого шага', ''].map(x => h('th', {}, x))), stats.funnel.map(f => h('tr', {}, h('td', {}, names[f.step] || f.step), h('td', {}, String(f.count)), h('td', {}, f.fromPrev == null ? '—' : f.fromPrev + '%'), h('td', { style: 'width:30%' }, h('div', { class: 'funnel-bar', style: `width:${100 * f.count / max}%` }))))),
        h('p', { class: 'small muted' }, 'Конверсия считается по событиям и не использует личные ответы детей.'),
        h('button', { class: 'btn ghost small', onclick: async () => { const r = await api('GET', '/api/admin/export.csv'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + r.csv], { type: 'text/csv' })); a.download = 'put-k-sebe-anon.csv'; a.click(); } }, 'Выгрузить обезличенную статистику (CSV)'));
    }
    async function diags() {
      const rows = await api('GET', '/api/admin/diagnostics');
      view.replaceChildren(h('table', {}, h('tr', {}, ['№', 'Возраст', 'Создана', 'Родитель', 'Ребёнок', 'Отчёт', 'Проверка', ''].map(x => h('th', {}, x))),
        rows.map(r => h('tr', {}, h('td', {}, String(r.id)), h('td', {}, r.age_group), h('td', {}, r.created_at.slice(0, 10)), h('td', {}, r.parent_done ? '✓' : '—'), h('td', {}, r.child_done ? '✓' : '—'),
          h('td', {}, r.report_error ? 'ошибка' : r.report_generated_at ? '✓' : '—'), h('td', {}, { auto: 'авто', reviewed: 'проверен', flagged: 'требует внимания' }[r.review_status]),
          h('td', {}, r.report_generated_at ? h('button', { class: 'btn small ghost', onclick: () => reviewReport(r.id) }, 'Проверить') : null)))));
    }
    async function reviewReport(id) {
      const r = await api('GET', `/api/admin/diagnostics/${id}/report`);
      const note = h('textarea', { placeholder: 'Заметка (видна только администраторам)' }); note.value = r.note || '';
      view.replaceChildren(h('p', { class: 'small muted' }, 'Просмотр отчёта записан в журнал доступа. Сырые ответы ребёнка здесь не показываются.'),
        ...r.report.sections.map(s => h('section', { class: 'rsec' }, h('h2', {}, s.title), ...(s.items || []).map(it => h('div', { class: 'ritem' }, h('p', {}, it.text), it.evidence ? h('div', { class: 'ev' }, it.evidence) : null)), s.plan ? planView(s.plan) : null)),
        note, h('div', { class: 'row', style: 'margin-top:12px' },
          h('button', { class: 'btn small', onclick: async () => { await api('POST', `/api/admin/diagnostics/${id}/review`, { status: 'reviewed', note: note.value }); toast('Отмечено как проверенный'); diags(); } }, 'Отметить проверенным'),
          h('button', { class: 'btn small ghost', onclick: async () => { await api('POST', `/api/admin/diagnostics/${id}/review`, { status: 'flagged', note: note.value }); diags(); } }, 'Требует внимания'),
          h('button', { class: 'btn small ghost', onclick: async () => { await api('POST', `/api/admin/diagnostics/${id}/regenerate`); reviewReport(id); } }, 'Пересчитать')));
    }
    async function flags() {
      const rows = await api('GET', '/api/admin/flags');
      const cat = { safety: 'угроза жизни/здоровью', harm: 'возможное насилие', peer: 'трудности со сверстниками' };
      view.replaceChildren(h('p', { class: 'small muted' }, 'Ответы ребёнка автоматически отмечаются по ключевым словам. Текст открывается только по кнопке, каждое открытие записывается в журнал. Порядок реагирования нужно утвердить с юристом и психологом.'),
        rows.length ? h('table', {}, h('tr', {}, ['№', 'Диагностика', 'Вопрос', 'Категория', 'Статус', ''].map(x => h('th', {}, x))),
          rows.map(f => { const cell = h('td', {}); return h('tr', {}, h('td', {}, String(f.id)), h('td', {}, String(f.diagnostic_id)), h('td', {}, f.qid), h('td', {}, cat[f.category] || f.category), h('td', {}, f.status),
            h('td', {}, h('button', { class: 'btn small ghost', onclick: async () => { const d = await api('GET', `/api/admin/flags/${f.id}`); cell.textContent = d.text; } }, 'Показать текст'),
              h('button', { class: 'btn small ghost', onclick: async () => { await api('POST', `/api/admin/flags/${f.id}`, { status: 'closed' }); flags(); } }, 'Закрыть'), cell)); })) : h('p', {}, 'Флагов нет.'));
    }
    async function contentTab() {
      const c = await api('GET', '/api/admin/content');
      view.replaceChildren(h('p', {}, `Версия анкет: ${c.version} (собрана ${c.builtAt.slice(0, 16).replace('T', ' ')})`),
        h('p', { class: 'small muted' }, 'Анкеты редактируются в текстовых файлах content/<язык>/*.txt, затем: npm run build:content и кнопка «Перезагрузить». Каждая сборка получает новую версию; у каждой диагностики сохраняется версия, по которой её проходили.'),
        h('table', {}, h('tr', {}, ['Анкета', 'Вопросов', 'Казахский', 'Английский', 'Требуют подтверждения'].map(x => h('th', {}, x))),
          Object.entries(c.summary).map(([id, s]) => h('tr', {}, h('td', {}, id), h('td', {}, String(s.ru.questions)), h('td', {}, s.kk.translated ? `без перевода: ${s.kk.untranslated}` : 'нет перевода'), h('td', {}, s.en.translated ? `без перевода: ${s.en.untranslated}` : 'нет перевода'), h('td', {}, s.ru.flags.map(f => `№${f.id}: ${f.flags.join(' ')}`).join('; ') || '—')))),
        h('button', { class: 'btn small ghost', style: 'margin-top:12px', onclick: async () => { const r = await api('POST', '/api/admin/content/reload'); toast('Версия ' + r.version); contentTab(); } }, 'Перезагрузить анкеты'));
    }
    async function errorsTab() { const rows = await api('GET', '/api/admin/errors'); view.replaceChildren(rows.length ? h('table', {}, h('tr', {}, h('th', {}, 'Время'), h('th', {}, 'Где'), h('th', {}, 'Сообщение')), rows.map(r => h('tr', {}, h('td', {}, r.ts), h('td', {}, r.place), h('td', {}, h('pre', { style: 'white-space:pre-wrap;margin:0;font-size:12px' }, r.message))))) : h('p', {}, 'Ошибок нет.')); }
    async function logTab() { const rows = await api('GET', '/api/admin/access-log'); view.replaceChildren(h('table', {}, h('tr', {}, h('th', {}, 'Время'), h('th', {}, 'Кто'), h('th', {}, 'Действие'), h('th', {}, 'Объект')), rows.map(r => h('tr', {}, h('td', {}, r.ts), h('td', {}, r.actor), h('td', {}, r.action), h('td', {}, r.target || ''))))); }
    mount(h('div', { class: 'wrap wide' }, h('div', { class: 'row', style: 'justify-content:space-between' }, h('h1', { style: 'margin:0' }, t('adminTitle')), h('button', { class: 'btn small ghost', onclick: async () => { await api('POST', '/api/admin/logout'); render(); } }, t('logout'))),
      h('div', { class: 'tabs', style: 'margin-top:16px' }, tabBtns), view));
    overview();
  }

  render();
})();
