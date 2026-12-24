/* ÖRLE: показывает экраны, переключает их и подгоняет под размер окна */
(function () {
  const R = React, h = R.createElement, G = Game, SC = window.ORLE_SCREENS, LG = window.ORLE_LOGIC;
  const ROUTES = { welcome: ['Welcome', 'MobileWelcome'], register: ['Register', 'MobileRegister'], hero: ['CreateHero', 'MobileHero'], heroes: ['Heroes', 'MobileHeroes'], flight: ['Flight', 'MobileFlight'], meeting: ['DialogueAnim', 'MobileDialogue'], map: ['WorldMap', 'MobileMap'], journey: ['Journey', 'MobileJourney'], mission: ['TowerIdeas', 'MobileMission'], forest: ['ForestEmotions', 'MobileForest'], finance: ['FinanceIsland', 'MobileFinance'], workshop: ['Workshop', 'MobileWorkshop'], reward: ['RewardAnim', 'MobileRewardAnim'], family: ['Family', 'MobileFamily'], ratings: ['Ratings', 'MobileRatings'], profile: ['Profile', 'MobileProfile'], parent: ['Parent', 'MobileParent'], subscription: ['Subscription', 'MobileSubscription'], admin: ['Admin', 'Admin'], arlan: ['ArlanMoves', 'MobileArlan'], emotions: ['HeroEmotions', 'MobileEmotions'], ages: ['HeroAges', 'MobileHeroAges'], play: ['Play', 'MobilePlay'], growth: ['Growth', 'MobileGrowth'], cover: ['TeenStart', 'TeenStart'], code: ['TeenCode', 'TeenCode'], kin: ['TeenKin', 'TeenKin'] };
  const HREF = { TowerIdeas: 'mission', MobileMission: 'mission', Reward: 'reward', MobileReward: 'reward', Meeting: 'meeting', MobileMeeting: 'meeting' }; Object.keys(ROUTES).forEach((r) => ROUTES[r].forEach((n) => { HREF[n] = r; }));
  SC.Play = SC.MobilePlay = { t: '<orle-play></orle-play>' }; SC.Growth = SC.MobileGrowth = { t: '<orle-growth></orle-growth>' };
  /* 11–14 и 15–18 лет: свои экраны на тех же адресах, вид — в teen.js. cover, code и kin есть только у них */
  const TEEN = { welcome: 'TeenStart', cover: 'TeenStart', map: 'TeenMap', journey: 'TeenChapter', mission: 'TeenDay', code: 'TeenCode', kin: 'TeenKin' }, OWN = ['cover', 'code', 'kin'], teen = () => G.k().age > 0;
  Object.keys(TEEN).forEach((r) => { const n = TEEN[r]; SC[n] = { t: `<orle-teen-${n.slice(4).toLowerCase()}></orle-teen-${n.slice(4).toLowerCase()}>` }; });
  const FREE = ['welcome', 'register', 'hero', 'admin'];
  /* ---------- шаблоны ---------- */
  const NAMES = { class: 'className', for: 'htmlFor', onclick: 'onClick', onchange: 'onChange', oninput: 'onInput', viewbox: 'viewBox', maxlength: 'maxLength', autocomplete: 'autoComplete', colspan: 'colSpan', tabindex: 'tabIndex', readonly: 'readOnly', 'accept-charset': 'acceptCharset', lineargradient: 'linearGradient', radialgradient: 'radialGradient' };
  const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const get = (p, s) => { if (p === 'true') return true; if (p === 'false') return false; const a = p.split('.'); let v = s[a[0]]; for (let i = 1; i < a.length && v != null; i++) v = v[a[i]]; return v; };
  function val(t) { const m = t.match(/^\s*\{\{([^}]*)\}\}\s*$/); if (m) { const p = m[1].trim(); return (s) => get(p, s); } if (t.indexOf('{{') < 0) return () => t; const P = t.split(/\{\{([^}]*)\}\}/); return (s) => P.map((x, i) => { if (i % 2 === 0) return x; const v = get(x.trim(), s); return v == null ? '' : v; }).join(''); }
  function css(t) { const o = {}; t.split(/;(?![^(]*\))/).forEach((d) => { const i = d.indexOf(':'); if (i > 0) { const k = d.slice(0, i).trim(); o[k.startsWith('--') ? k : k.startsWith('-webkit-') ? 'Webkit' + camel(k.slice(7)).replace(/^./, (c) => c.toUpperCase()) : camel(k)] = d.slice(i + 1).trim(); } }); return o; }
  const CUSTOM = {}; window.OrleUI = CUSTOM;
  function comp(n) {
    if (n.nodeType === 3) { if (!n.data.trim() && n.data.indexOf('\n') >= 0) return null; const f = val(n.data); return (s) => { const v = f(s); return typeof v === 'string' ? G.tr(v) : typeof v === 'boolean' || v == null ? null : v; }; }
    if (n.nodeType !== 1) return null; const t = n.localName, kids = [...n.childNodes].map(comp).filter(Boolean), run = (s) => kids.map((k) => k(s));
    if (t === 'sc-if') { const f = val(n.getAttribute('value')); return (s) => f(s) ? h(R.Fragment, null, ...run(s)) : null; }
    if (t === 'sc-for') { const f = val(n.getAttribute('list')), as = n.getAttribute('as'); return (s) => h(R.Fragment, null, ...(f(s) || []).map((it, i) => { const c = Object.create(s); c[as] = it; return h(R.Fragment, { key: i }, ...run(c)); })); }
    const at = []; let av = null, st = null, sf = null;
    for (const a of n.attributes) { const k = a.name; if (k.startsWith('hint-')) continue; if (k === 'data-av') { av = a.value; continue; } if (k === 'style') { if (a.value.indexOf('{{') < 0) st = css(a.value); else sf = val(a.value); continue; } const f = val(a.value), nm = NAMES[k] || (k.startsWith('aria-') || k.startsWith('data-') ? k : camel(k)); at.push([nm, k === 'aria-label' || k === 'alt' || k === 'placeholder' || k === 'title' ? (s) => { const v = f(s); return typeof v === 'string' ? G.tr(v) : v; } : f]); }
    const C = t.startsWith('orle-') ? CUSTOM[t.slice(5)] : null, grow = n.getAttribute('aria-label') === 'Герой игрока', isNav = t === 'nav' && n.getAttribute('aria-label') === 'Главное меню';
    return (s) => { const p = {}; for (const [k, f] of at) p[k] = f(s); p.style = st || (sf ? css(sf(s)) : undefined); if (!p.style) delete p.style; let c = kids.length ? run(s) : null; const V = s.G;
      if (av === 'name') c = [V.name]; else if (av) p.src = V[av]; if (t === 'img') { if (p.src === 'a/kid_head.webp') p.src = V.head; else if (p.src === 'a/kid_full.webp') p.src = V.full; else if (!['ages', 'hero', 'register'].includes(G.route())) p.src = G.art(p.src); if (!p.alt) p.alt = ''; p.draggable = false; }
      if (grow && G.route() !== 'profile') p.style = Object.assign({}, p.style, { transform: `scale(${G.grow()})`, transformOrigin: '50% 100%' });
      if (C) return h(C, Object.assign(p, { G: V, scope: s }), ...(c || [])); if (isNav && L.phone) { p.style = Object.assign({}, p.style, { position: 'absolute' }); return navBox ? ReactDOM.createPortal(h('nav', p, ...(c || [])), navBox) : h('nav', p, ...(c || [])); } return h(NAMES[t] || t, p, ...(c || [])); };
  }
  const cache = {}; const VOID = /<(input|img|br)([^>]*?)\/?>/g;
  function tpl(name) { if (!cache[name]) { const e = document.createElement('template'); e.innerHTML = SC[name].t; const k = [...e.content.childNodes].map(comp).filter(Boolean); cache[name] = (s) => k.map((f) => f(s)); } return cache[name]; }
  /* ---------- сцена во весь экран ----------
     Экраны нарисованы на листе 1440×810, а окно бывает другой формы. Сцена занимает всё окно:
     фон растягивается, шапка и меню остаются у краёв, содержимое — по центру. На карте острова, подписи и герои
     лежат в одном слое с фоном и увеличиваются вместе с ним. */
  const SCENE = { WorldMap: 1, Flight: 1 }, LOW = { Heroes: 1, DialogueAnim: 1, HeroAges: 1 }, num = (v) => v === undefined ? null : parseFloat(v), px = (v) => v + 'px';
  const each = (list, f) => R.Children.toArray(list).map((e) => e && e.type === R.Fragment ? R.cloneElement(e, null, ...each(e.props.children, f)) : f(e));
  const move = (e, st) => R.cloneElement(e, { style: Object.assign({}, e.props.style, st) });
  function place(name, out) {
    const bw = 1440, bh = 810, dx = (L.w - bw) / 2, dy = (L.h - bh) / 2; if (G.route() === 'admin' || (dx < .5 && dy < .5 && !SCENE[name])) return out;
    const k = Math.max(L.w / bw, L.h / bh), ox = (L.w - bw * k) / 2, oy = (L.h - bh * k) / 2, low = LOW[name] ? 2 * dy : name === 'Parent' ? 0 : dy;
    const one = (e) => { const s = e && e.props && e.props.style; if (!s || s.position !== 'absolute') return e; const l = num(s.left), r = num(s.right), t = num(s.top), b = num(s.bottom), w = num(s.width), o = {};
      if (s.inset || /%/.test(s.width || '')) return e;
      if (w >= bw) { if (e.type === 'canvas') return move(e, { width: px(L.w), height: px(L.h) }); if (e.type !== 'img') return move(e, { width: px(L.w) }); return move(e, { left: px(l * k + ox), top: px(t * k + oy), width: px(w * k), height: px(num(s.height) * k) }); }
      const both = l !== null && r !== null, bar = both && l <= 110 && r <= 110, pin = !both && t !== null && t <= 30 && (w === null || w <= 60);
      if (!bar && !pin) { if (l !== null) o.left = px(l + dx); if (r !== null) o.right = px(r + dx); }
      if (t !== null && (t > 30 || e.type === 'canvas')) o.top = px(t + low); if (b !== null && !both && !LOW[name] || b !== null && both && t !== null && t > 30) o.bottom = px(b + (t === null ? dy : 2 * dy - low)); return move(e, o); };
    /* Арлан с ребёнком встают на ближайшее место, где не закрывают подписи, карточку миссии, шапку и меню */
    const free = (list, k, ox, oy, name) => { const i = list.findIndex((e) => e.type === 'a'); if (i < 0) return list; const s = list[i].props.style, X = num(s.left), Y = num(s.top), W = 250, H = 234, sc = (a, b, c, d) => [(a - ox) / k, (b - oy) / k, (c - ox) / k, (d - oy) / k];
      const busy = list.filter((e) => e.type === 'button').map((e) => { const l = num(e.props.style.left), t = num(e.props.style.top); return [l + 10, t, l + 190, t + 74]; }).concat([sc(0, 0, 340, 104), sc(L.w - 400, 0, L.w, 90), sc(0, 104, 262, 350), sc(L.w / 2 - 335, L.h - 100, L.w / 2 + 335, L.h)]), see = sc(8, 8, L.w - 8, L.h - 8); let best = null;
      for (let x = 0; x <= 1440 - W; x += 15) for (let y = 0; y <= 810 - H; y += 15) { if (x < see[0] || y < see[1] || x + W > see[2] || y + H > see[3]) continue; let hit = 0; for (const b of busy) hit += Math.max(0, Math.min(x + W - 12, b[2]) - Math.max(x + 12, b[0])) * Math.max(0, Math.min(y + H - 6, b[3]) - Math.max(y + 8, b[1])); const v = hit * 2 + Math.hypot(x - X, y - Y); if (!best || v < best[0]) best = [v, x, y]; }
      return best ? list.map((e, j) => j === i ? move(e, { left: px(best[1]), top: px(best[2]) }) : e) : list; };
    const scene = (list) => { const back = [], hud = []; each(list, (e) => { const s = e && e.props && e.props.style || {}, l = num(s.left), t = num(s.top); (e.type === 'nav' || s.right !== undefined || (l !== null && l <= 32 && (t >= 24 && t <= 118 && e.type !== 'img' || s.bottom !== undefined)) ? hud : back).push(e); return e; });
      /* подписи не прячутся под шапку, карточку миссии и край экрана */
      const top = (104 - oy) / k, end = (L.h - oy) / k - 94, lf = (12 - ox) / k, card = name === 'WorldMap' ? [(262 - ox) / k, (350 - oy) / k] : [lf, 0];
      const lab = (e) => { const s = e.props && e.props.style; if (e.type !== 'button' || !s) return e; const sx = (num(s.left) + 100) * k + ox - L.w / 2, y = Math.max(top, Math.min(Math.abs(sx) < 330 + 100 * k ? (L.h - 102 - oy) / k - 76 : end, num(s.top))), pad = name === 'WorldMap' ? 12 : 0, x = Math.max((y < card[1] ? card[0] : lf) - pad, Math.min((L.w - 14 - ox) / k - 226, num(s.left))); return move(e, { left: px(x), top: px(y) }); };
      return [h('div', { key: 'scene', style: { position: 'absolute', left: ox, top: oy, width: bw, height: bh, transformOrigin: '0 0', transform: `scale(${k})` } }, ...free(back.map(lab), k, ox, oy, name)), ...hud]; };
    return out.map((e) => { const s = e && e.props && e.props.style; return !s || num(s.width) !== bw ? e : R.cloneElement(e, { style: Object.assign({}, s, { width: px(L.w), height: px(L.h) }) }, ...(SCENE[name] ? scene(e.props.children) : each(e.props.children, one))); });
  }
  class DCLogic extends R.Component { renderVals() { return {}; } componentDidCatch() {} render() { const s = this.renderVals(); s.G = G.view(); return h(R.Fragment, null, ...place(this.props.name, tpl(this.props.name)(s))); } }
  window.DCLogic = DCLogic; const cls = {};
  function klass(name) { if (!cls[name]) { const C = LG[name] ? LG[name](DCLogic, OrleStore) : class extends DCLogic {}; C.prototype.load = () => G.hero(); C.prototype.save = C.prototype.save || (() => {}); const mt = C.prototype.componentDidMount, un = C.prototype.componentWillUnmount; C.prototype.componentDidMount = function () { this._u = G.sub(() => { this.s = G.hero(); this.forceUpdate(); }); if (mt) mt.call(this); }; C.prototype.componentWillUnmount = function () { this._u(); if (un) un.call(this); }; cls[name] = C; } return cls[name]; }
  /* ---------- размер ---------- */
  const L = window.OrleLayout = { phone: false, s: 1, w: 1440, h: 810, d: 0, vw: 0, vh: 0 }; let navBox = null;
  /* Игра горизонтальная. Телефон или планшет держат вертикально — просим повернуть, а сцену под просьбой раскладываем уже для поворота,
     чтобы начатое задание не сбросилось. Отчёт для родителя (?p=) читается и вертикально. */
  function measure(route) {
    let W = innerWidth, H = innerHeight; const up = H > W && W < 1100, admin = route === 'admin'; L.phone = up && !!G.report; L.turn = up && !L.phone && !admin; if (L.turn) [W, H] = [H, W]; L.vw = W; L.vh = H; L.d = 0;
    if (L.phone) { L.w = 390; L.s = W / 390; L.h = L.av = H / L.s; return; }
    const wide = Math.min(W / 1440, H / 810), text = route === 'play' || route === 'growth' || (teen() && !!TEEN[route]); L.s = admin ? Math.max(wide, .62) : Math.max(wide, .4); if (text && L.s < .7) L.s = Math.min(Math.max(L.s, H / 560), W / 1000);   // задания на телефоне крупнее: они умеют прокручиваться
    L.av = H / L.s; L.w = admin ? 1440 : text ? W / L.s : Math.max(1440, W / L.s); L.h = admin ? 810 : text ? L.av : Math.max(810, L.av);
  }
  /* ---------- приложение ---------- */
  const NONAV = ['welcome', 'register', 'hero', 'flight', 'meeting', 'reward', 'heroes', 'arlan', 'emotions', 'ages', 'subscription', 'parent', 'admin', 'play', 'growth'].concat(OWN);
  const BACK = { growth: 1, heroes: 1, arlan: 1, emotions: 1, ages: 1, subscription: 1 };
  /* экраны островов: закрытый остров не откроется и по прямому адресу */
  const PLACE = { forest: 'forest', finance: 'finance', workshop: 'workshop' }, shut = (r) => { const l = r === 'meeting' ? G.landOfIsle(Math.max(1, G.k().isle || 1)) : PLACE[r]; return l && !G.canVisit(l) ? l : ''; };
  /* история браузера помнит день открытой миссии; награда показывается один раз и в истории не остаётся */
  const DAY = (r) => r === 'mission' || r === 'play', recall = (r) => { const d = history.state && history.state.d; G.setSelQuiet(DAY(r) && d >= 1 && d <= G.cur() ? d : 0); };
  const read = () => { const r = (location.hash || '').slice(1); return ROUTES[r] ? r : ''; };
  const libs = {}; function lib(u) { return libs[u] || (libs[u] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); })); }
  /* герой ребёнка в другом возрасте: лицо, цвета и вещи остаются, а чего в этом возрасте нет, заменяется похожим */
  window.OrleFitAge = (from, a, A) => { const c = A.CAT[a], d = A.DEF[a], s = Object.assign({}, from, { age: a }), gl = ['bob', 'long', 'braids', 'pony', 'bun'], ok = (x) => (gl.indexOf(x) >= 0) === !!s.g;
    ['hair', 'top', 'low', 'shoe'].forEach((k) => { if (c[k].indexOf(s[k]) < 0) s[k] = d[k]; }); ['pin', 'medals', 'watch', 'patch'].forEach((k) => { if (s[k] && c.rare.indexOf(k) < 0) s[k] = 0; }); ['head', 'gl', 'bag'].forEach((k) => { if (s[k] && c[k].indexOf(s[k]) < 0) s[k] = d[k]; });
    if (!ok(s.hair) && ok(from.hair)) s.hair = c.hair.filter(ok)[0] || s.hair; if (a === 2 && s.top === 'hoodie') s.top = 'tech'; if (a < 2 && s.top === 'tech') s.top = 'hoodie'; return s; };
  /* программа ребёнка сменилась — один раз перерисовываем сохранённого героя под новый возраст */
  let aging = false;
  const grown = () => { const k = G.k(); if (aging || G.report || !k.ls['orle-avatar'] || G.avatarAge() === k.age) return; aging = true;
    lib('js/avgeo.js').then(() => lib('js/avkit.js')).then(() => { const A = window.OrleAvatar, E = A.make(); if (!E || G.k() !== k || G.avatarAge() === k.age) return; const s = window.OrleFitAge(JSON.parse(k.ls['orle-avatar']), k.age, A), sh = A.shots(E, s); if (!sh.full || !sh.head) return; k.ls['orle-shot'] = JSON.stringify(sh); k.ls['orle-avatar'] = JSON.stringify(s); G.commit(); }).catch(() => {}); };
  class Safe extends R.Component { constructor(p) { super(p); this.state = { e: 0 }; } static getDerivedStateFromError() { return { e: 1 }; } componentDidCatch(e) { console.error(e); } render() { return this.state.e ? h('div', { style: { position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: '#173F50' } }, h('button', { className: 'cta', onClick: () => { this.setState({ e: 0 }); G.nav('map'); } }, G.tr('Вернуться на карту'))) : this.props.children; } }
  /* ---------- «Поверни телефон» ---------- */
  function Turn() {
    const can = document.documentElement.requestFullscreen && screen.orientation && screen.orientation.lock && matchMedia('(pointer: coarse)').matches;
    const go = async () => { try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch (e) { if (document.fullscreenElement) document.exitFullscreen(); G.say(G.tr('Поверни телефон рукой')); } };
    return h('div', { className: 'turn', role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'turn-h' }, h('svg', { viewBox: '0 0 120 120', 'aria-hidden': true }, h('rect', { x: 36, y: 14, width: 48, height: 92, rx: 10 }), h('path', { d: 'M54 96h12' })), h('h1', { id: 'turn-h' }, G.tr('Поверни телефон')), h('p', null, G.tr('Мир ÖRLE открывается на горизонтальном экране.')), can ? h('button', { type: 'button', className: 'cta', onClick: go }, G.tr('Повернуть и играть')) : h('small', null, G.tr('Не поворачивается? Выключи блокировку поворота в настройках телефона.')));
  }
  /* обложка кампании (11–18) встречает один раз, дальше игра открывается сразу на карте */
  const coverKey = () => 'orle-cover' + G.k().age, firstTime = () => teen() && !G.count() && !G.k().ls[coverKey()];
  function App() {
    const [route, setRoute] = R.useState(() => { let r0 = read(); recall(r0); if (r0 === 'reward' && !G.last()) { r0 = 'map'; history.replaceState(history.state, '', '#map'); } if (r0 === 'play' && G.k().done[G.sel()]) r0 = 'mission'; const r = (r0 === 'play' || r0 === 'mission') && G.locked(G.sel()) || (G.S().on && shut(r0)) ? 'map' : r0; const on = G.S().on; if (G.report) return 'growth'; if (G.cloud && !on) return r === 'hero' ? r : 'welcome'; return !on && !['admin'].includes(r) ? (r === 'hero' || r === 'register' ? r : 'welcome') : r && (on || FREE.includes(r)) && (teen() || !OWN.includes(r)) ? r : on ? firstTime() ? 'cover' : 'map' : 'welcome'; }), [, tick] = R.useReducer((x) => x + 1, 0), [ready, setReady] = R.useState(!!window.OrleAvatar), [nb, setNb] = R.useState(null), box = R.useRef(null), wrap = R.useRef(null), [key, setKey] = R.useState(0);
    navBox = nb; G.setRoute(route); measure(route);
    R.useEffect(() => G.sub(tick), []);
    R.useEffect(() => { if (route === 'cover' && G.S().on && !G.report && !G.k().ls[coverKey()]) { G.k().ls[coverKey()] = '1'; G.commit(); } }, [route]);
    R.useEffect(() => { if (route !== 'hero' && route !== 'play') grown(); });
    R.useEffect(() => { let t; const f = () => { clearTimeout(t); t = setTimeout(tick, 60); }; addEventListener('resize', f); const g = () => { const r = read(); if (r && (r !== G.route() || DAY(r))) { recall(r); go(r, true); } }; addEventListener('hashchange', g); return () => { removeEventListener('resize', f); removeEventListener('hashchange', g); }; }, []);
    const go = (r, quiet) => { if (!ROUTES[r]) return; if (G.report && r !== 'growth') { location.href = G.CLUB + '/family'; return; } if (r === 'register' && G.cloud) r = 'hero'; if ((r === 'play' || r === 'mission') && G.locked(G.sel())) { G.open('pay'); if (G.route() === 'map') { history.replaceState(null, '', '#map'); return; } r = 'map'; } if (r === 'play' && G.k().done[G.sel()]) r = 'mission'; if ((r === 'welcome' && G.S().on) || (OWN.includes(r) && !teen())) r = 'map'; if (!G.S().on && !FREE.includes(r)) r = 'welcome'; if (r === 'reward' && !G.last()) r = 'map'; if (G.S().on && shut(r)) { G.sayLocked(shut(r)); r = 'map'; if (G.route() === 'map') { history.replaceState(history.state, '', '#map'); return; } } const from = G.route(), same = r === from, st = (n) => DAY(r) ? { n, d: G.sel() } : { n }; if (from === 'reward' && !same) { G.setLast(null); quiet = true; } if (r === 'reward' && from === 'play') quiet = true; if (!same || r === 'mission' || r === 'play') { G.setRoute(r); setKey((k) => k + 1); setRoute(r); if (!same) { G.staleToast(); G.snd(r === 'flight' ? 'flap' : 'whoosh', { d: .3 }); try { const n = (history.state && history.state.n) || 0; history[quiet ? 'replaceState' : 'pushState'](st(quiet ? n : n + 1), '', '#' + r); } catch (e) { location.hash = r; } } else history.replaceState(st((history.state && history.state.n) || 0), '', '#' + r); } if (G.dlg() && !['level', 'diploma', 'pay'].includes(G.dlg().k)) G.close(); G.emit(); };
    G.setNav((r) => { if (r !== 'mission') { if (r !== 'reward' && r !== 'finance' && r !== 'play') G.setSelQuiet && G.setSelQuiet(0); } go(r); });
    R.useEffect(() => { if (route === 'hero' && !window.OrleAvatar) lib('js/avgeo.js').then(() => lib('js/avkit.js')).then(() => setReady(true), () => setReady(true)); }, [route]);
    R.useEffect(() => { if (wrap.current) wrap.current.scrollTop = 0; if (route === 'journey' && L.phone) { const c = box.current && box.current.querySelector('[aria-pressed=true]'), l = c && c.closest('section'); if (l) l.parentNode.scrollTop = l.offsetTop - 60; } const s = box.current; if (s && s.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) s.animate([{ opacity: 0, transform: `scale(${L.s * 1.025})` }, { opacity: 1, transform: `scale(${L.s})` }], { duration: 260, easing: 'ease-out' }); }, [key, route]);
    const click = (e) => {
      const b = e.target.closest('[data-do],a[href],button'); if (!b) return; if (window.OrleAnim) OrleAnim.ctx();
      if (b.dataset.do) { e.preventDefault(); const f = G.DO[b.dataset.do]; G.snd('tap'); if (f) f(b.dataset.arg); return; }
      if (b.tagName === 'A') { const u = b.getAttribute('href') || '', m = u.match(/^(\w+)\.dc\.html$/); if (m) { e.preventDefault(); G.snd('tap'); const r = HREF[m[1]]; if (r === 'mission') G.start(G.cur()); else G.nav(r); } else if (u.startsWith('#')) { e.preventDefault(); G.snd('tap'); G.nav(u.slice(1)); } return; }
      if (!b.dataset.quiet && !['reward', 'meeting', 'hero', 'arlan', 'emotions'].includes(route)) G.snd('tap');
    };
    const name = teen() && TEEN[route] || ROUTES[route][L.phone && route !== 'admin' ? 1 : 0], C = klass(name), W = L.w * L.s, H = L.h * L.s, V = G.view(), scroll = H > L.vh + 1 || W > L.vw + 1, wait = route === 'hero' && !ready;
    const phone = L.phone && route !== 'admin';
    return h('div', { className: 'app' + (phone ? ' phone' : '') + (teen() ? ' teen' : '') + (G.k().age === 2 ? ' pro' : ''), onClick: click, style: { '--h': L.h + 'px', '--d': L.d + 'px' } },
      h('div', { className: 'back', 'aria-hidden': true }),
      h('main', { ref: wrap, className: 'wrap', style: { overflow: scroll ? 'auto' : 'hidden' } }, h('div', { className: 'hold', style: { width: W, height: H, marginTop: Math.max(0, (L.vh - H) / 2), marginLeft: Math.max(0, (L.vw - W) / 2) } }, h('div', { ref: box, className: 'stage', style: { width: L.w, height: L.h, transform: `scale(${L.s})` } }, wait ? h('div', { className: 'load' }, h('img', { src: 'a/c_p_idle.webp', alt: '' }), h('p', null, G.tr('Арлан готовит мастерскую героев…')), h('i', null)) : h(Safe, { key: name + key }, h(C, { name, key: name + key + (route === 'hero' ? G.S().cur : '') })), BACK[route] && !(phone && route === 'heroes') && h('button', { className: 'home', 'data-do': G.S().on ? 'home' : '', onClick: G.S().on ? undefined : () => G.nav('welcome'), 'aria-label': G.tr('Назад') }, h('svg', { viewBox: '0 0 24 24', width: 28, height: 28, 'aria-hidden': true }, h('path', { d: 'M15 5l-7 7 7 7', fill: 'none', stroke: '#fff', strokeWidth: 3.6, strokeLinecap: 'round', strokeLinejoin: 'round' })))))),
      L.turn && h(Turn), h('div', { className: 'navlayer', ref: setNb, style: { display: phone && !NONAV.includes(route) ? 'block' : 'none', width: 390, transform: `translateX(-50%) scale(${L.s})` } }),
      h(CUSTOM.dialogs, { V, phone, s: phone ? L.s : Math.max(.62, Math.min(1.1, L.s)), dlg: G.dlg() }),
      G.toast() && h('div', { className: 'toast', role: 'status', style: { fontSize: phone ? 17 * L.s : Math.max(15, 20 * L.s) } }, h('img', { src: 'a/kid_arlan.webp', alt: '' }), h('span', null, G.tr(G.toast()))));
  }
  window.OrleStart = async () => {
    const w = document.getElementById('boot');
    try { await G.connect(); await G.ready(); } catch (e) { w.innerHTML = '<p>' + G.tr('Нет связи с сервером. Проверь интернет.') + '</p><button class="cta" onclick="location.reload()">' + G.tr('Попробовать ещё раз') + '</button>'; return; }
    if (window.OrleAnim && G.S().mute) OrleAnim.mute(true); ReactDOM.createRoot(document.getElementById('app')).render(h(App)); if (w) w.remove();
  };
})();
