/* ÖRLE: состояние игры, правила, действия кнопок */
(function () {
  const CAMPS = window.ORLE_CAMPS, LANDS = window.ORLE_LANDS, HEROES = window.ORLE_HEROES, ME = window.ORLE_WHO || {}, KEY = 'orle-site-v1' + (ME.c ? ':' + ME.c : ME.p ? ':p' + ME.p : '');
  /* ME.c — ребёнок по своей ссылке, прогресс на сервере; ME.p — родитель смотрит отчёт. Без них — запуск разработчиком на своём компьютере */
  const CLUB = '../club', cloud = !!(ME.c || ME.p); let acc = { free: 3, active: !cloud, gift: false }, kidAge = null;
  const ISLES = ['nest', 'forest', 'tower', 'square', 'city', 'finance', 'workshop'];
  const newKid = (age) => ({ id: 'k' + Date.now().toString(36), name: '', age: age == null ? 1 : age, ls: {}, done: {}, dr: {}, fe: 0, cr: 0, st: 0, earn: 0, own: {}, badges: {}, isle: 1, diary: [], bud: [0, 0, 0, 0], goals: [0, 0, 0, 0], thanks: [], sw: { a: true, b: true, c: true }, asks: {}, fam: 0, famAt: '', notes: [], shown: 0, log: {}, arch: {}, feel: [] });
  const fresh = () => ({ v: 1, upd: 0, lang: 'ru', mute: false, on: false, parent: { name: '', email: '' }, sub: null, remind: false, adm: { m: {}, gate: 'now', price: [5900, 59000], meet: '', off: {}, lands: {}, say: {}, chapters: [], rw: [7, 15, 20, 30] }, kids: [newKid(1)], cur: 0 });
  let S = fresh();
  try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && r.v === 1 && r.kids && r.kids.length) S = Object.assign(fresh(), r, { adm: Object.assign(fresh().adm, r.adm), kids: r.kids.map((k) => Object.assign(newKid(1), k)) }); } catch (e) {}
  const subs = new Set(); let view = null, dlg = null, toastT = 0, toast = '', emo = { e: '', n: 0 }, last = null, sel = 0, route = '', saveT = 0, remote = null;
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const K = () => S.kids[Math.min(S.cur, S.kids.length - 1)];
  /* ---------- возраст: свои герои, фоны и кампания ---------- */
  let pv = null; const heroAge = () => pv == null ? K().age : pv, preview = (a) => { pv = a; }, camp = () => CAMPS[K().age], PRE = ['c', 't', 'y'];
  const art = (u) => { const a = heroAge(); if (!a || typeof u !== 'string') return u; if (/^a\/(e_front|c_a_\w+|c_p_(idle|point))\.webp$/.test(u)) return 'a/' + PRE[a] + '_arlan.webp'; if (u === 'a/c_p_cele.webp') return 'a/' + PRE[a] + '_batyr.webp'; return u.replace(/^a\/c_(arlan|tay|aya|batyr|mira|dan|ali)\.webp$/, 'a/' + PRE[a] + '_$1.webp').replace(/^a\/b_(mapb|forest|tower|workshop|finance)\.webp$/, 'a/b_$1_o.webp').replace(/^a\/f_(\w+)\.webp$/, 'a/f' + PRE[a] + '_$1.webp').replace(/^a\/d_(\w+)\.png$/, 'a/d' + PRE[a] + '_$1.png'); };
  const KIND = { 'лисёнок': 'лис', 'волчонок': 'волк', 'медвежонок': 'медведь', 'белочка': 'белка' }, kind = (t) => heroAge() ? KIND[t] || t : t;
  const heroCard = (x) => Object.assign({}, x, { img: art(x.img), d: art(x.d), kind: kind(x.kind) }), talk = (c) => (heroAge() ? window.ORLE_TALK_OLD[heroAge() - 1] : window.ORLE_TALK)[c];
  /* у каждого возраста своё прохождение: при смене возраста прогресс прежней кампании сохраняется */
  function setAge(k, a) { if (k.age === a) return; k.arch = k.arch || {}; k.arch[k.age] = { done: k.done, dr: k.dr, log: k.log }; const o = k.arch[a] || {}; k.done = o.done || {}; k.dr = o.dr || {}; k.log = o.log || {}; k.age = a; sel = 0; }
  const emit = () => { view = null; subs.forEach((f) => f()); };
  const store = () => { if (ME.p) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  function commit() { S.upd = Date.now(); store(); emit(); if (remote) { clearTimeout(saveT); saveT = setTimeout(push, 4000); } }
  /* личная копия на аккаунте: прогресс виден и на телефоне, и на компьютере. Рисунки и фото остаются только на устройстве. */
  function slim() { const c = JSON.parse(JSON.stringify(S)); ['adm', 'parent', 'rev', 'sync', 'sub'].forEach((x) => { delete c[x]; }); c.kids.forEach((k) => { Object.values(k.done).concat(Object.values(k.dr)).forEach((x) => { if (x && x.a) delete x.a.img; if (x) delete x.img; }); }); return c; }
  async function rpc(method, path, body) {
    const tok = (k) => localStorage.getItem('pks:t:' + k), r = await (await fetch('../api/rpc', { method: 'POST', body: JSON.stringify({ pks: { method, path, lang: lang(), body: body || {}, auth: { pks: tok('pks'), pkc: tok('pkc') } } }) })).json();
    if (r.status >= 400) throw Object.assign(new Error((r.data && r.data.error) || 'http'), { status: r.status }); return r.data;
  }
  const PATH = '/api/club/c/' + ME.c + '/orle';
  function setAcc(a) { if (!a) return; acc = a; S.sub = a.active ? { at: 1 } : null; }
  /* на двух устройствах играли независимо: ничего не теряем. Пройденные дни, записи и покупки складываем, имя и вид героя берём из более свежей копии */
  function blend(a, b) {
    const x = a.kids[0], y = b.kids[0], nw = b.upd > a.upd ? [x, y] : [y, x], more = Object.keys(y.done).length > Object.keys(x.done).length ? [x, y] : [y, x], O = Object.assign, SHOP = { pin: ['cr', 15], watch: ['fe', 80] };
    const list = (f, key, max) => { const seen = {}; return x[f].concat(y[f]).filter((q) => { const id = key(q); return seen[id] ? false : (seen[id] = true); }).sort((p, q) => (q.at || 0) - (p.at || 0)).slice(0, max); }, id = (q) => q.at + '|' + q.t;
    const total = (k, w) => k[w] + Object.keys(SHOP).reduce((s, i) => s + (k.own[i] && SHOP[i][0] === w ? SHOP[i][1] : 0), 0), own = O({}, x.own, y.own), purse = (w) => Math.max(0, total({ [w]: Math.max(total(x, w), total(y, w)), own: {} }, w) - total({ [w]: 0, own }, w));
    const k = O({}, x, { done: O({}, more[0].done, more[1].done), log: O({}, more[0].log, more[1].log), arch: O({}, nw[0].arch, nw[1].arch), badges: O({}, x.badges, y.badges), asks: O({}, nw[0].asks, nw[1].asks), ls: O({}, nw[0].ls, nw[1].ls), own, fe: purse('fe'), cr: purse('cr'), st: Math.max(x.st, y.st), earn: Math.max(x.earn, y.earn), fam: Math.max(x.fam, y.fam), famAt: x.famAt > y.famAt ? x.famAt : y.famAt, shown: x.shown || y.shown ? 1 : 0, goals: x.goals.map((q, i) => q || y.goals[i] ? 1 : 0), diary: list('diary', id, 60), notes: list('notes', id, 30), thanks: list('thanks', (q) => JSON.stringify([q.f, q.to, q.t]), 200), name: nw[1].name || nw[0].name, isle: nw[1].isle, sw: nw[1].sw, bud: (nw[1].bud.some(Boolean) ? nw[1] : nw[0]).bud, dr: {} });
    [x, y].forEach((q) => Object.keys(q.dr).forEach((d) => { if (!k.done[d] && (!k.dr[d] || (q.dr[d].st || 0) >= (k.dr[d].st || 0))) k.dr[d] = q.dr[d]; }));   // из двух черновиков дня — тот, где дошли дальше
    return O({}, a, { kids: [k], lang: (b.upd > a.upd ? b : a).lang, on: a.on || b.on, upd: Date.now() });
  }
  /* берём копию с сервера; если здесь осталось несохранённое, а на сервере копия новее — складываем обе */
  function take(d) {
    setAcc(d.access); kidAge = d.age; let r = null; try { r = d.s && JSON.parse(d.s); } catch (e) {}
    const here = S.upd > (S.sync || 0);
    if (r && r.kids && r.kids.length && (d.rev !== S.rev || !here)) {
      const old = S; S = Object.assign(fresh(), r, { sub: old.sub, mute: old.mute, kids: r.kids.map((k) => Object.assign(newKid(d.age), k)) });
      const k = S.kids[0], o = old.kids[0]; Object.keys(k.done).forEach((n) => { const p = o.done[n]; if (p && p.a && p.a.img && k.done[n].a) k.done[n].a.img = p.a.img; }); if (here) { setAge(k, d.age); setAge(o, d.age); S = blend(S, old); S.sync = 0; } else S.sync = S.upd;
    }
    S.rev = d.rev; S.cur = 0; S.kids.length = 1; if (!K().name) K().name = String(d.name || '').slice(0, 16); setAge(K(), d.age); sel = 0; store(); emit();
  }
  async function push() {
    clearTimeout(saveT); if (!remote || remote.busy || !(S.upd > (S.sync || 0))) return; remote.busy = true; const upd = S.upd; let again = false;
    try { const r = await rpc('PUT', PATH, { s: JSON.stringify(slim()), base: S.rev || 0 }); if (r.conflict) { take(r); again = S.upd > (S.sync || 0); } else { S.rev = r.rev; S.sync = upd; setAcc(r.access); store(); again = S.upd > upd; } }
    catch (e) { if (e.status === 401) location.replace(CLUB + '/c/' + ME.c); else if (e.status === 402) { setAcc(Object.assign({}, acc, { active: false })); emit(); } else if (!e.status) saveT = setTimeout(push, 15000); }
    remote.busy = false; if (again) saveT = setTimeout(push, 1500);
  }
  async function refresh() { try { const d = await rpc('GET', PATH); setAcc(d.access); emit(); return acc.active; } catch (e) { return null; } }
  /* ждём сервер до первого показа: на общем телефоне чужая игра не должна мелькнуть до проверки PIN */
  async function connect() {
    if (!cloud) return;
    try {
      if (ME.p) { const d = await rpc('GET', '/api/club/child/' + ME.p + '/orle'); setAcc(d.access); kidAge = d.age; const r = d.s && JSON.parse(d.s); S = Object.assign(fresh(), r || {}, { on: true, kids: [Object.assign(newKid(d.age), { name: d.name }, r ? r.kids[0] : {})] }); emit(); return; }
      take(await rpc('GET', PATH)); remote = {}; push();
    } catch (e) {
      if (e.status) { if (ME.c && e.status === 404) localStorage.removeItem('orle-c'); location.replace(ME.p ? CLUB + '/family' : e.status === 404 ? CLUB + '/' : CLUB + '/c/' + ME.c); return new Promise(() => {}); }
      if (ME.p || !S.on) throw e; kidAge = K().age; acc.active = !!S.sub; remote = {}; say('Нет связи. Играть можно, прогресс сохранится позже');
    }
  }
  if (ME.c) { addEventListener('online', () => push()); document.addEventListener('visibilitychange', () => { if (document.hidden) push(); }); }
  /* ---------- язык и род ---------- */
  const miss = window.__miss = new Set();
  /* Язык общий с сайтом: выбор лежит в localStorage «pks:lang» (i18n/lang.js). Пока его нет, берём язык из сохранённой игры.
     Переводы большие, поэтому грузим файл только выбранного языка; если связи не было, попробуем ещё раз */
  const LK = 'pks:lang', LF = { kk: 'js/kk-camp.js', en: 'js/en.js' }, readL = () => { try { const l = localStorage.getItem(LK); return l === 'ru' || LF[l] ? l : ''; } catch (e) { return ''; } };
  let picked = readL(); const lang = () => picked || S.lang || 'ru', dict = () => (lang() === 'en' ? window.ORLE_EN : window.ORLE_KK) || {};
  const setLang = (l) => { picked = S.lang = l; try { localStorage.setItem(LK, l); } catch (e) {} commit(); };
  addEventListener('pageshow', (e) => { if (e.persisted && readL() !== picked) { picked = readL(); emit(); } });
  const LP = {}, loadL = () => { const l = lang(); document.documentElement.lang = l; if (!LF[l]) return Promise.resolve(); return LP[l] || (LP[l] = new Promise((ok) => { const e = document.createElement('script'); e.src = LF[l]; e.onload = () => { miss.clear(); ok(); emit(); }; e.onerror = () => { e.remove(); ok(); setTimeout(() => { LP[l] = null; }, 15000); }; document.head.appendChild(e); })); };
  const gen = (s) => s.indexOf('|') < 0 ? s : s.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => girl() ? f : m);
  /* возраст, в котором сохранён герой ребёнка; если программа другая, engine.js переодевает его под неё */
  const avatarAge = () => { try { const a = JSON.parse(K().ls['orle-avatar'] || '0'); return a && a.age != null ? a.age : K().age; } catch (e) { return K().age; } };
  let gg = null; const girl = () => { try { const a = JSON.parse(K().ls['orle-avatar'] || '0'); return !!(a && a.g); } catch (e) { return false; } };
  function one(t, D) {
    if (D[t] !== undefined) return D[t]; const lo = t.charAt(0).toLowerCase() + t.slice(1); if (D[lo] !== undefined) return D[lo].charAt(0).toUpperCase() + D[lo].slice(1); const nums = []; const k = t.replace(/\d[\d\s\u00a0]*\d|\d/g, (m) => { nums.push(m); return '#'; });
    if (nums.length && D[k] !== undefined) { let i = 0; return D[k].replace(/#/g, () => nums[i++]); } return null;
  }
  function tr(v) {
    if (typeof v !== 'string') return v; loadL(); if (!LF[lang()]) return gen(v); const D = dict(), m = v.match(/^(\s*)([\s\S]*?)(\s*)$/), t = m[2].replace(/\u2011/g, '-'); if (!t || !/[А-Яа-яЁё]/.test(t)) return v;
    let r = one(t, D); if (r == null) for (const s of [' · ', ': ', ' — ', ', ']) if (r == null && t.includes(s)) { const p = t.split(s).map((x) => one(x, D)); if (p.every((x) => x != null)) r = p.join(s); }
    if (r == null) { miss.add(t); return gen(v); } return m[1] + r + m[3];
  }
  const T = (s, o) => { let r = tr(s); if (o) r = r.replace(/\{(\w+)\}/g, (_, k) => o[k] == null ? '' : o[k]); return r; };
  /* ---------- миссии ---------- */
  const PRIZE = { 3: 'первая грань суперсилы', 5: 'артефакт исследователя', 10: 'эмоциональный талисман', 15: 'доступ к мастерской', 20: 'символ созидателя', 25: 'редкий предмет', 28: 'звание месяца', 30: 'диплом и новая глава' }, BADGE = { 5: 'me', 10: 'words', 15: 'act', 20: 'lead', 30: 'gold' }, FAM = [3, 6, 15, 27, 30];
  const admKey = (d) => K().age + '-' + d;
  const mission = (d) => { const q = camp().d[d - 1], o = S.adm.m[admKey(d)] || {}, fam = FAM.includes(d); return Object.assign({ t: q.t, h: q.t, x: q.x, s: [q.g[0].h, 'Реши, как поступить', q.g[q.g.length - 1].h], who: q.w, land: q.l, f: d === 30 ? 100 : 20 + 5 * Math.floor((d - 1) / 5) + (d % 5 ? 0 : 15), ex: PRIZE[d] || '', badge: BADGE[d], star: PRIZE[d] ? 3 : 0, open: Object.keys(LANDS).find((l) => l !== 'academy' && landDay(l) === d) || '', fam: fam ? 1 : 0, w: { k: 'play' }, a: ['Можно остановиться в любой момент: всё сохранится.', 'Правильного стиля нет. Пробуй, меняй решение, возвращайся.', 'Твои решения меняют ход проекта. Сохраняется после каждого этапа.'], say: q.say, q, d }, o); };
  const first = {}; const firstDay = (l) => { const a = K().age; if (!first[a]) { first[a] = {}; CAMPS[a].d.forEach((q, i) => { if (!first[a][q.l]) first[a][q.l] = i + 1; }); } return first[a][l] || 30; };
  const count = (k) => Object.keys((k || K()).done).length;
  const cur = () => Math.min(30, count() + 1);
  const locked = (d) => !acc.active && d > acc.free && !K().done[d];
  const levelOf = (n) => Math.min(10, Math.floor(n / 3) + 1);
  const landDay = (l) => S.adm.lands[l] != null ? S.adm.lands[l] : LANDS[l].day === 0 ? 0 : firstDay(l);
  const isOpen = (l) => { const n = count(), d = landDay(l); return l !== 'academy' && (d === 0 || n >= d); };
  const waiting = () => { if (S.adm.gate !== 'next') return false; const n = count(); return n > 0 && n < 30 && new Date(K().done[n].at).toDateString() === new Date().toDateString(); };
  const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  const plural = (n, a, b, c) => { if (lang() === 'en') return n === 1 ? a : b; const x = n % 10, y = n % 100; return x === 1 && y !== 11 ? a : x > 1 && x < 5 && (y < 12 || y > 14) ? b : c; };
  function complete(d, a) {
    const k = K(), m = mission(d); if (k.done[d]) return nav('map'); if (locked(d)) return open('pay'); const before = levelOf(count());
    k.done[d] = { at: Date.now(), a: a || {}, ok: m.mod ? 0 : 1 }; delete k.dr[d]; k.fe += m.f; k.earn += m.f; const cr = 5 + (m.cr || 0), st = 2 + (m.star || 0); k.cr += cr; k.st += st; if (m.badge) k.badges[m.badge] = 1; if (m.fam) { k.fam++; if (((k.log || {})[d] || {}).fam) k.famAt = today(); }   /* «Поговорим вечером» оставляет перья за разговор на вечер */
    const n = count(), lv = levelOf(n);
    last = { f: m.f, cr, st, open: m.open || '', badge: m.badge || '', ex: m.ex, up: lv > before ? lv : 0, day: d, prize: S.adm.rw.indexOf(n) + 1 }; note(T('Миссия пройдена: {t}', { t: tr(m.t) }) + ' +' + m.f); commit(); push(); nav('reward');
  }
  function bonus(f, st, why) { const k = K(); k.fe += f; k.earn += f; k.st += st; last = { f, cr: 0, st, open: '', badge: '', ex: why, up: 0, day: 0 }; commit(); nav('reward'); }
  function note(t) { const k = K(); k.notes.unshift({ t, at: Date.now() }); k.notes = k.notes.slice(0, 30); }
  /* ---------- навигация ---------- */
  let admin = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), conf = null; /* панель управления: на сайте закрыта, на своём компьютере открыта */
  async function saveAdm() { commit(); if (conf && admin) { try { await conf.set({ s: JSON.stringify(S.adm) }); } catch (e) { say('Не удалось сохранить для всех. Попробуй ещё раз'); return; } } say('Сохранено'); }
  let navFn = () => {}; const nav = (r) => navFn(r);
  let toastAt = 0; const staleToast = () => { if (toast && Date.now() - toastAt > 500) { clearTimeout(toastT); toast = ''; } };   // подсказка со старого экрана на новый не переходит
  const say = (t) => { toast = t; toastAt = Date.now(); clearTimeout(toastT); toastT = setTimeout(() => { toast = ''; emit(); }, 3400); emit(); };
  const snd = (n, o) => { if (window.OrleAnim) OrleAnim.play(n, o); };
  const open = (kind, o) => { dlg = Object.assign({ k: kind, id: Date.now() }, o); snd('pop'); emit(); }, close = () => { dlg = null; emit(); };
  /* на остров можно, если он открыт или на нём идёт сегодняшняя миссия */
  const canVisit = (l) => isOpen(l) || (l !== 'academy' && count() < 30 && mission(cur()).land === l), sayLocked = (l) => say(T('Откроется после миссии дня {d}', { d: landDay(l) }));
  function goLand(l) {
    const m = mission(cur()), i = ISLES.indexOf(l);
    if (l === 'academy') return say('Академия лидеров откроется во второй главе');
    if (!canVisit(l)) return sayLocked(l);
    if (m.land === l && count() < 30) return start(cur()); if (l === 'forest' || l === 'finance' || l === 'workshop') return nav(l); if (l === 'isle') return nav('family'); if (l === 'nest') return nav('heroes'); if (i > 0) { fly = i; return nav('flight'); } nav('journey');
  }
  function start(d) { if (count() >= 30 && !K().done[d]) d = 30; if (!K().done[d] && d === cur() && waiting()) return open('rest'); if (locked(d)) return open('pay'); sel = d; const m = mission(d); if (K().done[d]) return nav('mission'); nav('mission'); }
  const DO = {
    settings: () => open('settings'), thanks: () => open('thanks'), together: () => { const n = famDay(); if (n && n === cur() && !K().done[n]) start(n); else open('family', { m: null }); }, start: () => count() >= 30 ? open('diploma') : start(cur()), day: (a) => start(+a), land: goLand, ask: () => open('ask', { d: sel || cur() }), diary: (a) => open('diary', { e: +a }),
    goal: (a) => { const g = K().goals; g[a] = g[a] ? 0 : 1; commit(); snd(g[a] ? 'ding' : 'tap'); if (g.every(Boolean)) say('Семейный проект готов. Вы — отличная команда!'); }, lang: setLang, remind: () => { location.href = CLUB + '/family/events'; }, addkid: () => { if (cloud) { location.href = '../put/family'; return; } adding = true; nav('register'); }, subscribe: (a) => open('sub', { y: a !== '0' }),
    kid: (a) => { S.cur = +a; commit(); snd('whoosh'); }, badge: (a) => open('badge', { b: a }), prize: (a) => open('prize', { b: +a }), work: () => { const d = cur(), p = camp().proj; if (count() >= 30 || d > p[2]) say('Все шаги пройдены. Осталось показать результат родителям!'); else if (d >= p[0]) start(d); else say(T('Проект начнётся в день {d}. Сейчас у тебя день {n}', { d: p[0], n: d })); }, wstep: (a) => { a = +a; if (a === 3) { if (count() < camp().proj[2]) return say('Сначала сделай прототип'); K().shown = K().shown ? 0 : 1; commit(); return snd('ding'); } DO.work(); }, project: () => { K().badges.maker = 1; commit(); open('badge', { b: 'maker', nw: 1 }); snd('fanfare'); }, notes: () => open('notes'), kids: () => open('kids'), home: () => { if (!ME.p && history.state && history.state.n > 0) history.back(); else nav('map'); }, nav: (a) => nav(a), parentset: () => { if (cloud) location.href = CLUB + '/family'; else open('parentset'); }, take: () => { const k = K(); if (!k.dr[sel || cur()]) k.dr[sel || cur()] = { on: 1 }; commit(); snd('ding'); nav('play'); }, budget: () => { snd('ding'); say('Отличный план! Можно менять его, когда захочешь'); }, claim: () => { const L = last; if (L && L.up) open('level', { lv: L.up }); else if (L && L.day === 30) open('diploma'); nav('map'); }
  };
  let fly = 0; const flyTo = () => { const f = fly, l = ISLES.indexOf(mission(cur()).land); fly = 0; return f || (l > 0 ? l : 1); };
  let adding = false; const emoGo = (e) => { emo = { e, n: emo.n + 1 }; emit(); };
  const famDay = () => { const n = cur(); for (const d of [3, 6, 15, 27, 30]) if (d >= n && !K().done[d]) return d; return 30; };
  /* ---------- то, что видят экраны ---------- */
  const LINE = { o: ['#FFF9EC', '#173F50', '4px solid #E7B64E', '8px 18px 10px', '0 5px 0 rgba(11,39,51,.4)'], a: ['#E7B64E', '#173F50', '4px solid #FFFFFF', '8px 18px 10px', '0 0 0 8px rgba(231,182,78,.45), 0 0 40px #FFE08A'], l: ['rgba(23,63,80,.94)', '#FFFFFF', '3px solid #5E8496', '7px 14px 8px 8px', '0 5px 0 rgba(11,39,51,.4)'] };
  const MB = { nest: [205, 294], tower: [292, 190], square: [92, 470], academy: [195, 560] };
  function look() {
    if (view) return view; const k = K(), n = count(), c = cur(), lv = levelOf(n), sh = (() => { try { return JSON.parse(k.ls['orle-shot'] || 'null'); } catch (e) { return null; } })(), stale = avatarAge() !== k.age, all = n >= 30, d = sel || c, m = mission(d), cm = mission(c), nm = k.name || tr('Герой'), L = LANDS[m.land], hero = HEROES[m.who], fin = !!k.done[d], fd = famDay(), fm = mission(fd);
    const step = (a, b) => { let x = 0; for (let i = a; i <= b; i++) if (k.done[i]) x++; return x; };
    const isles = Object.keys(LANDS).map((id) => { const q = LANDS[id], act = !all && cm.land === id, op = isOpen(id), s = LINE[act ? 'a' : op ? 'o' : 'l'], mb = MB[id]; return { id, a: tr(q.l[0]), b: q.l[1] ? tr(q.l[1]) : '', two: !!q.l[1], x: q.x - 100 + 'px', y: q.y + 'px', lock: !op && !act, bg: s[0], fg: s[1], line: s[2], pad: s[3], sh: s[4], fw: !op && !act ? '800' : '900', fs: !op && !act ? '16px' : '19px', al: !op && !act ? 'left' : 'center', when: id === 'academy' ? tr('Скоро') : T('День {d}', { d: landDay(id) }), mb: !!mb, mx: Math.round(q.x * 1.042) - 90 + 'px', my: Math.round(q.y * 1.042) + 'px' }; });
    const al = LANDS[cm.land], done30 = all;
    const week = [0, 1, 2, 3, 4, 5, 6].map((i) => { const t = new Date(), w = (t.getDay() + 6) % 7, x = new Date(t.getFullYear(), t.getMonth(), t.getDate() - w + i).toDateString(), on = Object.values(k.done).some((q) => new Date(q.at).toDateString() === x) || k.diary.some((q) => new Date(q.at).toDateString() === x); return { t: tr(['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'][i]), on, bg: on ? '#178B83' : '#FFFFFF', line: on ? '#178B83' : '#CDB98F' }; });
    const topics = camp().ch.map(([t, a, b]) => { const x = step(a, b), z = b - a + 1; return { t, v: T('{a} из {b}', { a: x, b: z }), w: Math.round(x / z * 100) + '%', c: x === z ? '#178B83' : '#E7B64E' }; });
    const B = { me: ['Исследователь', 'i_globe', '#173F50', 5], words: ['Талисман эмоций', 'i_diary', '#5B4689', 10], act: ['Изобретатель', 'i_b_tools', '#137a73', 15], lead: ['Созидатель', 'i_star', '#B45309', 20] };
    const badges = Object.keys(B).map((id) => { const on = !!k.badges[id]; return { id, t: B[id][0], img: 'a/' + B[id][1] + '.webp', on, off: !on, bg: on ? B[id][2] : '#DDD3BE', line: on ? '#E7B64E' : '#B9AD93' }; });
    const rw = S.adm.rw, prizes = [['Значок недели', 'i_star', T('{n} миссий', { n: rw[0] }), n >= rw[0]], ['Сертификат', 'i_r_cert', T('{n} миссий', { n: rw[1] }), n >= rw[1]], ['Скидка 10%', 'i_feather', T('{n} миссий', { n: rw[2] }), n >= rw[2]], ['Диплом', 'i_scroll', T('{n} миссий', { n: rw[3] }), n >= rw[3]], ['Мастер-класс', 'i_b_tools', tr('Проект'), !!k.badges.maker], ['Подарок', 'i_r_gift', tr('Три месяца'), acc.gift]].map((x, i) => ({ i, t: x[0], img: 'a/' + x[1] + '.webp', s: x[2], bg: x[3] ? '#DDF0EA' : '#FFFFFF', line: x[3] ? '#178B83' : '#EADBBD' }));
    const rec = Object.keys(k.done).map(Number).sort((a, b) => b - a).slice(0, 3).map((x) => ({ d: x, t: mission(x).t, f: mission(x).f, has: true })); 
    const tk = k.thanks.slice(0, 3).map((x, i) => ({ who: x.to ? x.f + ' → ' + x.to : x.f, t: x.t, bg: ['#DDF0EA', '#FBE8B8', '#E6DFF3'][i % 3] })); if (!tk.length) tk.push({ who: tr('Арлан'), t: tr('Здесь появятся ваши добрые слова. Начни первым!'), bg: '#DDF0EA' });
    const goals = ['Выбрать семейный проект', 'Нарисовать карту мечты', 'Собрать материалы', 'Показать результат'].map((t, i) => ({ i, t, on: !!k.goals[i], bg: k.goals[i] ? '#178B83' : '#FFFFFF', op: k.goals[i] ? '1' : '0' })), gn = k.goals.filter(Boolean).length;
    const M = { d, tag: T('День {d}', { d }) + ' · ' + tr(window.ORLE_LEVELS[Math.floor((d - 1) / 3)]), tagm: T('День {d}', { d }) + ' · ' + tr(L.n), title: tr(m.h), text: tr(m.x), age: tr(m.a[k.age]), s: m.s.map((t, i) => ({ i: i + 1, t: tr(t) })), f: m.f, ex: m.ex ? tr(m.ex.replace(/^./, (x) => x.toUpperCase())) : '+5', exi: m.ex ? 'a/i_star.webp' : 'a/i_crystal.webp', land: tr(L.n), sub: tr(m.land === 'nest' && m.who !== 'arlan' ? 'С тобой ' + hero[0] : L.sub), say: tr(m.say), who: m.who, hero: tr(hero[0]), fin, w: m.w, land0: m.land, fam: !!m.fam, mod: !!m.mod, raw: m }; { let z = window.ORLE_SCENES[m.land] || window.ORLE_SCENES.nest, on = fin, z0 = z; if (k.age) z = Object.assign({}, z0, { spr: 1, kx: '96px', ky: '258px', bx: '600px', by: '124px' }); Object.assign(M, z, { go: tr((k.dr[d] || {}).st ? 'Продолжить миссию' : 'Принять миссию'), on, not: !on, mt: on ? '92px' : '378px', bt2: on ? '0' : '1', spr: !!z.spr, bx: z.bx || '590px', by: z.by || '212px', bt: z.by && z.by !== '540px' ? '0' : '1', top: z.by === '540px', bot: z.by !== '540px', mi: m.who !== 'arlan', img: M.who === 'dan' ? 'a/c_dan.webp' : 'a/c_' + (m.who === 'arlan' ? 'arlan' : m.who) + '.webp' }); }
    const RW = (() => { const q = last || {}, o = q.open, IMG = { valley: 'forest', forest: 'forest', tower: 'tower', square: 'square', city: 'city', finance: 'finance', workshop: 'workshop', isle: 'family' }, up = levelOf(count()); return { f: q.f, big: !!o, small: !o, img: 'a/b_' + (IMG[o] || 'map') + '.webp', k: tr(o ? 'Открыто' : 'Награда'), t: o ? tr(LANDS[o].n) : q.ex ? tr(q.ex.replace(/^./, (x) => x.toUpperCase())) : T('Уровень {n}', { n: up }), plus: [[q.cr, 'crystal'], [q.st, 'star']].filter((x) => x[0]).map((x) => ({ v: '+' + x[0], img: 'a/i_' + x[1] + '.webp' })), bar: (all ? 100 : Math.round((n % 3) / 3 * 100)) + '%', next: all ? tr('Глава пройдена') : up >= 10 ? T('До конца главы осталось миссий: {m}', { m: 30 - n }) : T('До уровня {n} осталось миссий: {m}', { n: up + 1, m: 3 - n % 3 }) }; })();
    const P = S.parent;
    return view = { RW, on: S.on, name: nm, age: k.age, old: k.age > 0, yng: !k.age, camp: tr(camp().n), campS: tr(camp().s), pdays: T('Дни кампании: {a}', { a: camp().proj.join(', ') }), girl: girl(), lv, lvs: T('Ур. {n}', { n: lv }), price0: num(S.adm.price[0]) + ' ₸', price1: num(S.adm.price[1]) + ' ₸', max: Math.round(al.x * 1.042) + (al.x > 1000 ? -230 : 40) + 'px', may: Math.max(60, Math.round(al.y * 1.042) - 130) + 'px', px: Math.round(al.x * 1.042), py: Math.round(al.y * 1.042), lvn: tr(window.ORLE_LEVELS[lv - 1]), lvp: (all ? 100 : Math.round((n % 3) / 3 * 100)) + '%', lvt: T('Уровень {n}', { n: lv }) + ' — ' + tr(window.ORLE_LEVELS[lv - 1]), fe: num(k.fe), cr: num(k.cr), st: num(k.st), n, nT: plural(n, 'миссия пройдена', 'миссии пройдено', 'миссий пройдено'), lands: Object.keys(LANDS).filter(isOpen).length, landsT: plural(Object.keys(LANDS).filter(isOpen).length, 'территория открыта', 'территории открыты', 'территорий открыто'), all, c, cT: all ? tr('Глава пройдена') : T('Миссия дня {d}', { d: c }), ch: tr(all ? 'Посмотри свой диплом' : cm.h), cf: cm.f, cBtn: tr(all ? 'Диплом' : 'Начать'), toT: all ? tr('Диплом') : T('К миссии дня {d}', { d: c }), M, isles, misles: isles, ax: (cm.land === 'workshop' ? 296 : al.x < 350 ? al.x + 60 : Math.min(1120, al.x - 330 + (cm.land === 'nest' ? 260 : 0))) + 'px', ay: (cm.land === 'city' ? 236 : cm.land === 'workshop' ? 292 : Math.max(74, al.y - 200)) + 'px', al: tr(al.n), sat: 'saturate(' + Math.min(1, .55 + n * .06).toFixed(2) + ') brightness(' + Math.min(1, .9 + n * .013).toFixed(3) + ')',
      head: sh && !stale && sh.head || 'a/kid_head' + ['_0', '', '_2'][k.age] + '.webp', full: sh && !stale && sh.full || 'a/kid_full' + ['_0', '', '_2'][k.age] + '.webp', week, topics, badges, prizes, rec, norec: !rec.length, tk, goals, gT: T('Семейный проект за 30 дней: {a} шага из 4 готовы.', { a: gn }), fam: { t: T('Семейная миссия дня {d}', { d: fd }), h: tr(fm.t), x: tr(camp().d[fd - 1].fm || fm.x), f: fm.f }, prog: T('Программа {a} лет', { a: ['7–10', '11–14', '15–18'][k.age] }), passed: T('Пройдено {n} миссий из 30', { n }), pct: Math.round(n / 30 * 100) + '%', meet: S.adm.meet || tr('Дату сообщит команда ÖRLE'), remT: tr('Афиша встреч'), kids: S.kids.map((x, i) => ({ i, name: x.name || tr('Герой'), on: i === S.cur })), many: S.kids.length > 1, langs: [['ru', 'Русский'], ['kk', 'Қазақша'], ['en', 'English']].map(([k, t]) => ({ k, t, on: lang() === k, bg: lang() === k ? '#173F50' : '#FFFFFF', fg: lang() === k ? '#FFFFFF' : '#173F50' })), price: S.adm.price.map((x) => num(x) + ' ₸'), save: T('Экономия {n} ₸ — как два месяца в подарок', { n: num(Math.max(0, S.adm.price[0] * 12 - S.adm.price[1])) }), subT: tr(S.sub ? 'Подписка активна' : 'Оформить подписку'), help: (all ? ['Вместе посмотрите диплом', 'Спросите, чем ребёнок гордится', 'Придумайте следующий семейный проект'] : m.fam ? ['Найдите время без телефонов', 'Пусть первым говорит ребёнок', 'Поблагодарите друг друга'] : ['Спросите об идее, а не о результате', 'Дайте ребёнку выбрать, что придумать', 'Отметьте усилие, даже если не вышло']).map((t) => ({ t })), note: (k.notes[0] || {}).t || '', sayE: S.adm.say };
  }
  window.OrleStore = { getItem: (k) => k === 'orle-isle' ? String(K().isle) : K().ls[k] || null, setItem: (k, v) => { const c = K(); if (k === 'orle-isle') c.isle = +v; else c.ls[k] = v; if (k === 'orle-avatar') { try { const a = JSON.parse(v); setAge(c, kidAge == null ? a.age : kidAge); c.ls['orle-cover' + c.age] = '1'; c.name = (a.name || '').trim(); S.on = true; } catch (e) {} } commit(); } };
  window.Game = { S: () => S, lang, setLang, locale: () => lang() === 'en' ? 'en-GB' : 'ru-RU', ready: () => Promise.race([loadL(), new Promise((r) => setTimeout(r, 8000))]), avatarAge, grow: () => [1, { map: 1.1, meeting: 1.1 }[route] || 1, { map: 1.24, meeting: 1.18 }[route] || 1.06][heroAge()], commitQuiet: () => { S.upd = Date.now(); store(); if (remote) { clearTimeout(saveT); saveT = setTimeout(push, 4000); } }, flyTo, canAdmin: () => admin, rename: (v) => { const k = K(); k.name = v; ['orle-avatar', 'orle-hero', 'orle-shot'].forEach((q) => { try { const o = JSON.parse(k.ls[q]); o.name = v; k.ls[q] = JSON.stringify(o); } catch (e) {} }); commit(); }, saveAdm, k: K, view: look, sub: (f) => { subs.add(f); return () => subs.delete(f); }, commit, emit, tr, T, mission, count, cur, levelOf, complete, bonus, note, open, close, dlg: () => dlg, toast: () => toast, say, snd, emo: () => emo, emoGo, last: () => last, setLast: (x) => { last = x; }, sel: () => sel || cur(), setSel: (d) => { sel = d; emit(); }, setSelQuiet: (d) => { sel = d; }, start, goLand, canVisit, sayLocked, staleToast, DO, nav, setNav: (f) => { navFn = f; }, setRoute: (r) => { route = r; }, route: () => route, isOpen, landDay, landOfIsle: (i) => ISLES[i], isleOf: (l) => ISLES.indexOf(l), locked, refresh, leave: async () => { await push(); if (cloud) location.href = CLUB + '/'; else { close(); nav('cover'); } }, access: () => acc, cloud, report: !!ME.p, CLUB, today, num, plural, HEROES, LANDS, get BASE() { return camp().d; }, heroAge, preview, art, kind, heroCard, talk, setAge, camp, admKey, connect, newKid, fresh,
    adding: () => adding, setAdding: (v) => { adding = v; }, reset: () => { const adm = S.adm, lang = S.lang; const o = S; S = fresh(); S.adm = adm; S.lang = lang; S.rev = o.rev; S.sub = o.sub; if (kidAge != null) { S.kids = [Object.assign(newKid(kidAge), { name: o.kids[0].name })]; } sel = 0; last = null; commit(); }, jump: (d) => { const k = K(), old = Object.assign({}, k.done); Object.assign(k, { done: {}, fe: 0, cr: 0, st: 0, earn: 0, badges: {}, fam: 0 }); for (let i = 1; i < d; i++) { const m = mission(i); k.done[i] = old[i] || { at: Date.now() - (d - i) * 864e5, a: {}, ok: 1 }; k.fe += m.f; k.earn += m.f; k.cr += 5 + (m.cr || 0); k.st += 2 + (m.star || 0); if (m.badge) k.badges[m.badge] = 1; if (m.fam) k.fam++; } sel = 0; S.on = true; commit(); },
    unlocked: (x) => { const k = K(); return !!(k.own[x] || (x === 'crown' && levelOf(count()) >= 4) || (x === 'gphones' && levelOf(count()) >= 6) || (x === 'star' && k.fam >= 3) || (x === 'patch' && k.fam >= 1)); }, spend: (w, n, x) => { const k = K(); k[w] -= n; k.own[x] = 1; commit(); }, hero: () => ({ v: 1, g: 1, skin: 1, eye: 0, hair: 0, hc: 1, wear: 4, wc: 0, acc: 0, name: K().name || tr('Герой'), q: (K().q || ['Любопытство', 'Смелость', 'Доброта']).map(tr) }) };
})();
