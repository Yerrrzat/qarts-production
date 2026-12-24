/* ÖRLE: показывает экраны, переключает их и подгоняет под размер окна */
(function () {
  const R = React, h = R.createElement, G = Game, SC = window.ORLE_SCREENS, LG = window.ORLE_LOGIC;
  const ROUTES = { welcome: ['Welcome', 'MobileWelcome'], register: ['Register', 'MobileRegister'], hero: ['CreateHero', 'MobileHero'], heroes: ['Heroes', 'MobileHeroes'], flight: ['Flight', 'MobileFlight'], meeting: ['DialogueAnim', 'MobileDialogue'], map: ['WorldMap', 'MobileMap'], journey: ['Journey', 'MobileJourney'], mission: ['TowerIdeas', 'MobileMission'], forest: ['ForestEmotions', 'MobileForest'], finance: ['FinanceIsland', 'MobileFinance'], workshop: ['Workshop', 'MobileWorkshop'], reward: ['RewardAnim', 'MobileRewardAnim'], family: ['Family', 'MobileFamily'], ratings: ['Ratings', 'MobileRatings'], profile: ['Profile', 'MobileProfile'], parent: ['Parent', 'MobileParent'], subscription: ['Subscription', 'MobileSubscription'], admin: ['Admin', 'Admin'], arlan: ['ArlanMoves', 'MobileArlan'], emotions: ['HeroEmotions', 'MobileEmotions'], ages: ['HeroAges', 'MobileHeroAges'], play: ['Play', 'MobilePlay'], growth: ['Growth', 'MobileGrowth'] };
  const HREF = { TowerIdeas: 'mission', MobileMission: 'mission', Reward: 'reward', MobileReward: 'reward', Meeting: 'meeting', MobileMeeting: 'meeting' }; Object.keys(ROUTES).forEach((r) => ROUTES[r].forEach((n) => { HREF[n] = r; }));
  SC.Play = SC.MobilePlay = { t: '<orle-play></orle-play>' }; SC.Growth = SC.MobileGrowth = { t: '<orle-growth></orle-growth>' };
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
    const C = t.startsWith('orle-') ? CUSTOM[t.slice(5)] : null, isNav = t === 'nav' && n.getAttribute('aria-label') === 'Главное меню';
    return (s) => { const p = {}; for (const [k, f] of at) p[k] = f(s); p.style = st || (sf ? css(sf(s)) : undefined); if (!p.style) delete p.style; let c = kids.length ? run(s) : null; const V = s.G;
      if (av === 'name') c = [V.name]; else if (av) p.src = V[av]; if (t === 'img') { if (p.src === 'a/kid_head.webp') p.src = V.head; else if (p.src === 'a/kid_full.webp') p.src = V.full; else if (!['ages', 'hero', 'register'].includes(G.route())) p.src = G.art(p.src); if (!p.alt) p.alt = ''; p.draggable = false; }
      if (C) return h(C, Object.assign(p, { G: V, scope: s }), ...(c || [])); if (isNav && L.phone) { p.style = Object.assign({}, p.style, { position: 'absolute' }); return navBox ? ReactDOM.createPortal(h('nav', p, ...(c || [])), navBox) : h('nav', p, ...(c || [])); } return h(NAMES[t] || t, p, ...(c || [])); };
  }
  const cache = {}; const VOID = /<(input|img|br)([^>]*?)\/?>/g;
  function tpl(name) { if (!cache[name]) { const e = document.createElement('template'); e.innerHTML = SC[name].t; const k = [...e.content.childNodes].map(comp).filter(Boolean); cache[name] = (s) => k.map((f) => f(s)); } return cache[name]; }
  class DCLogic extends R.Component { renderVals() { return {}; } componentDidCatch() {} render() { const s = this.renderVals(); s.G = G.view(); return h(R.Fragment, null, ...tpl(this.props.name)(s)); } }
  window.DCLogic = DCLogic; const cls = {};
  function klass(name) { if (!cls[name]) { const C = LG[name] ? LG[name](DCLogic, OrleStore) : class extends DCLogic {}; C.prototype.load = () => G.hero(); C.prototype.save = C.prototype.save || (() => {}); const mt = C.prototype.componentDidMount, un = C.prototype.componentWillUnmount; C.prototype.componentDidMount = function () { this._u = G.sub(() => { this.s = G.hero(); this.forceUpdate(); }); if (mt) mt.call(this); }; C.prototype.componentWillUnmount = function () { this._u(); if (un) un.call(this); }; cls[name] = C; } return cls[name]; }
  /* ---------- размер ---------- */
  const L = window.OrleLayout = { phone: false, s: 1, w: 1440, h: 810, d: 0, vw: 0, vh: 0 }; let navBox = null;
  function measure(route) {
    const W = innerWidth, H = innerHeight, wide = Math.min(W / 1440, H / 810); L.phone = wide < .56 && W < 1100 && H > 380 && !(W > H * 1.5); L.vw = W; L.vh = H;
    if (L.phone && route !== 'admin') { L.w = 390; L.s = Math.max(Math.min(W / 390, H / 734), Math.min(W / 390, 1) * .88); const av = H / L.s; L.h = SC[ROUTES[route][1]].full ? 844 : Math.max(734, Math.min(av, 932)); L.d = Math.max(0, 844 - L.h); L.av = av; }
    else { L.w = 1440; L.h = 810; L.d = 0; L.s = route === 'admin' ? Math.max(wide, .62) : Math.max(wide, .4); L.av = H / L.s; }
  }
  /* ---------- фон во весь экран ----------
     Сцена 16:9. Если окно другой формы, поля по краям продолжают фон сцены его зеркальным отражением: шва не видно, а острова на карте не сдвигаются. */
  let sideOb = null;
  function sides(box, layer, W, H) {
    if (sideOb) sideOb.disconnect(); if (!layer) return; layer.textContent = ''; if (box) box.parentNode.style.overflow = ''; const st = box && box.firstElementChild, gx = Math.ceil((L.vw - W) / 2), gy = Math.ceil((L.vh - H) / 2); if (!st || (gx < 1 && gy < 1)) return;
    const full = (e) => e.tagName === 'HEADER' || (!e.children.length && e.tagName === 'DIV' && /inset: 0|left: 0(px)?;.*right: 0/.test(e.getAttribute('style') || '')), kids = [...st.children], bg = kids.find((e) => e.tagName === 'IMG' && e.style.position === 'absolute' && (e.style.width.includes('%') || parseInt(e.style.width) >= L.w));
    const cv = kids.find((e) => e.tagName === 'CANVAS' && parseInt(e.style.width) >= L.w);   // сундук рисует фон сам: просто расширяем холст
    if (cv && !L.phone) { st.style.overflow = box.parentNode.style.overflow = 'visible'; cv.style.left = -gx / L.s + 'px'; cv.style.width = L.w + 2 * gx / L.s + 'px'; cv.style.top = -gy / L.s + 'px'; cv.style.height = L.h + 2 * gy / L.s + 'px'; return; }
    const make = (x, y) => { const cut = document.createElement('div'), in_ = document.createElement('div'), r = st.cloneNode(false); cut.style.cssText = `position:absolute;overflow:hidden;left:${x < 0 ? 0 : x > 0 ? gx + W - 1 : gx}px;top:${y < 0 ? 0 : y > 0 ? gy + H - 1 : gy}px;width:${x ? gx + 1 : W}px;height:${y ? gy + 1 : H}px`;
      in_.style.cssText = `position:absolute;transform-origin:0 0;width:${L.w}px;height:${L.h}px;` + (x < 0 ? `left:${gx + 1}px;` : x > 0 ? `left:${W}px;` : 'left:0;') + (y < 0 ? `top:${gy + 1}px;` : y > 0 ? `top:${H}px;` : 'top:0;') + `transform:scale(${x ? -L.s : L.s},${y ? -L.s : L.s})`;
      kids.forEach((e) => { if (e === bg || full(e)) r.appendChild(e.cloneNode(false)); }); in_.appendChild(r); cut.appendChild(in_); layer.appendChild(cut); };
    if (gx > 0) { make(-1, 0); make(1, 0); } if (gy > 0) { make(0, -1); make(0, 1); }
    if (bg) { sideOb = new MutationObserver(() => sides(box, layer, W, H)); sideOb.observe(bg, { attributes: true, attributeFilter: ['src', 'style'] }); }
  }
  /* ---------- приложение ---------- */
  const NONAV = ['welcome', 'register', 'hero', 'flight', 'meeting', 'reward', 'heroes', 'arlan', 'emotions', 'ages', 'subscription', 'parent', 'admin', 'play', 'growth'];
  const BACK = { growth: 1, heroes: 1, arlan: 1, emotions: 1, ages: 1, subscription: 1 };
  const read = () => { const r = (location.hash || '').slice(1); return ROUTES[r] ? r : ''; };
  const libs = {}; function lib(u) { return libs[u] || (libs[u] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); })); }
  class Safe extends R.Component { constructor(p) { super(p); this.state = { e: 0 }; } static getDerivedStateFromError() { return { e: 1 }; } componentDidCatch(e) { console.error(e); } render() { return this.state.e ? h('div', { style: { position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: '#173F50' } }, h('button', { className: 'cta', onClick: () => { this.setState({ e: 0 }); G.nav('map'); } }, G.tr('Вернуться на карту'))) : this.props.children; } }
  function App() {
    const [route, setRoute] = R.useState(() => { const r0 = read(), r = (r0 === 'play' || r0 === 'mission') && G.locked(G.sel()) ? 'map' : r0; const on = G.S().on; if (G.report) return 'growth'; if (G.cloud && !on) return r === 'hero' ? r : 'welcome'; return !on && !['admin'].includes(r) ? (r === 'hero' || r === 'register' ? r : 'welcome') : r && (on || FREE.includes(r)) ? r : on ? 'map' : 'welcome'; }), [, tick] = R.useReducer((x) => x + 1, 0), [ready, setReady] = R.useState(!!window.OrleAvatar), [nb, setNb] = R.useState(null), box = R.useRef(null), wrap = R.useRef(null), [key, setKey] = R.useState(0), sideRef = R.useRef(null);
    R.useEffect(() => { if (route !== 'admin') sides(box.current, sideRef.current, L.w * L.s, L.h * L.s); else if (sideRef.current) sideRef.current.textContent = ''; });
    navBox = nb; G.setRoute(route); measure(route);
    R.useEffect(() => G.sub(tick), []);
    R.useEffect(() => { let t; const f = () => { clearTimeout(t); t = setTimeout(tick, 60); }; addEventListener('resize', f); const g = () => { const r = read(); if (r && r !== G.route()) go(r, true); }; addEventListener('hashchange', g); return () => { removeEventListener('resize', f); removeEventListener('hashchange', g); }; }, []);
    const go = (r, quiet) => { if (!ROUTES[r]) return; if (G.report && r !== 'growth') { location.href = G.CLUB + '/family'; return; } if (r === 'register' && G.cloud) r = 'hero'; if ((r === 'play' || r === 'mission') && G.locked(G.sel())) { G.open('pay'); if (G.route() === 'map') { history.replaceState(null, '', '#map'); return; } r = 'map'; } if (r === 'welcome' && G.S().on) r = 'map'; if (!G.S().on && !FREE.includes(r)) r = 'welcome'; if (r === 'reward' && !G.last()) r = 'map'; const same = r === G.route(); if (!same || r === 'mission' || r === 'play') { G.setRoute(r); setKey((k) => k + 1); setRoute(r); if (!same) { G.snd(r === 'flight' ? 'flap' : 'whoosh', { d: .3 }); try { history[quiet ? 'replaceState' : 'pushState'](null, '', '#' + r); } catch (e) { location.hash = r; } } } if (G.dlg() && !['level', 'diploma', 'pay'].includes(G.dlg().k)) G.close(); G.emit(); };
    G.setNav((r) => { if (r !== 'mission') { if (r !== 'reward' && r !== 'finance' && r !== 'play') G.setSelQuiet && G.setSelQuiet(0); } go(r); });
    R.useEffect(() => { if (route === 'hero' && !window.OrleAvatar) lib('js/avgeo.js').then(() => lib('js/avkit.js')).then(() => setReady(true), () => setReady(true)); }, [route]);
    R.useEffect(() => { if (wrap.current) wrap.current.scrollTop = 0; if (route === 'journey' && L.phone) { const c = box.current && box.current.querySelector('[aria-pressed=true]'), l = c && c.closest('section'); if (l) l.parentNode.scrollTop = l.offsetTop - 60; } const s = box.current; if (s && s.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) s.animate([{ opacity: 0, transform: `scale(${L.s * 1.025})` }, { opacity: 1, transform: `scale(${L.s})` }], { duration: 260, easing: 'ease-out' }); }, [key, route]);
    const click = (e) => {
      const b = e.target.closest('[data-do],a[href],button'); if (!b) return; if (window.OrleAnim) OrleAnim.ctx();
      if (b.dataset.do) { e.preventDefault(); const f = G.DO[b.dataset.do]; G.snd('tap'); if (f) f(b.dataset.arg); return; }
      if (b.tagName === 'A') { const u = b.getAttribute('href') || '', m = u.match(/^(\w+)\.dc\.html$/); if (m) { e.preventDefault(); G.snd('tap'); const r = HREF[m[1]]; if (r === 'mission') G.start(G.cur()); else G.nav(r); } else if (u.startsWith('#')) { e.preventDefault(); G.snd('tap'); G.nav(u.slice(1)); } return; }
      if (!b.dataset.quiet && !['reward', 'meeting', 'hero', 'arlan', 'emotions'].includes(route)) G.snd('tap');
    };
    const name = ROUTES[route][L.phone && route !== 'admin' ? 1 : 0], C = klass(name), W = L.w * L.s, H = L.h * L.s, V = G.view(), scroll = H > L.vh + 1 || W > L.vw + 1, wait = route === 'hero' && !ready;
    const phone = L.phone && route !== 'admin';
    return h('div', { className: 'app' + (phone ? ' phone' : ''), onClick: click, style: { '--h': L.h + 'px', '--d': L.d + 'px' } },
      h('div', { className: 'back', 'aria-hidden': true }), h('div', { ref: sideRef, className: 'sides', 'aria-hidden': true }),
      h('main', { ref: wrap, className: 'wrap', style: { overflow: scroll ? 'auto' : 'hidden' } }, h('div', { className: 'hold', style: { width: W, height: H, marginTop: Math.max(0, (L.vh - H) / 2), marginLeft: Math.max(0, (L.vw - W) / 2) } }, h('div', { ref: box, className: 'stage', style: { width: L.w, height: L.h, transform: `scale(${L.s})` } }, wait ? h('div', { className: 'load' }, h('img', { src: 'a/c_p_idle.webp', alt: '' }), h('p', null, G.tr('Арлан готовит мастерскую героев…')), h('i', null)) : h(Safe, { key: name + key }, h(C, { name, key: name + key + (route === 'hero' ? G.S().cur : '') })), BACK[route] && !(phone && route === 'heroes') && h('button', { className: 'home', 'data-do': G.S().on ? 'home' : '', onClick: G.S().on ? undefined : () => G.nav('welcome'), 'aria-label': G.tr('На карту') }, h('svg', { viewBox: '0 0 24 24', width: 28, height: 28, 'aria-hidden': true }, h('path', { d: 'M15 5l-7 7 7 7', fill: 'none', stroke: '#fff', strokeWidth: 3.6, strokeLinecap: 'round', strokeLinejoin: 'round' })))))),
      h('div', { className: 'navlayer', ref: setNb, style: { display: phone && !NONAV.includes(route) ? 'block' : 'none', width: 390, transform: `translateX(-50%) scale(${L.s})` } }),
      h(CUSTOM.dialogs, { V, phone, s: phone ? L.s : Math.max(.62, Math.min(1.1, L.s)), dlg: G.dlg() }),
      G.toast() && h('div', { className: 'toast', role: 'status', style: { fontSize: phone ? 17 * L.s : Math.max(15, 20 * L.s) } }, h('img', { src: 'a/kid_arlan.webp', alt: '' }), h('span', null, G.tr(G.toast()))));
  }
  window.OrleStart = async () => {
    const w = document.getElementById('boot');
    try { await G.connect(); } catch (e) { w.innerHTML = '<p>' + G.tr('Нет связи с сервером. Проверь интернет.') + '</p><button class="cta" onclick="location.reload()">' + G.tr('Попробовать ещё раз') + '</button>'; return; }
    if (window.OrleAnim && G.S().mute) OrleAnim.mute(true); ReactDOM.createRoot(document.getElementById('app')).render(h(App)); if (w) w.remove();
  };
})();
