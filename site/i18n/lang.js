/* Язык сайта: ru, kk, en. Выбор лежит в localStorage «pks:lang» — его же читают «Путь к себе», «Мир ÖRLE» и игра.
   Русский текст остаётся в страницах, переводы — в словарях вида { "русский текст": ["қазақша", "English"] }.
   LANG.t(s, {x}) переводит строку, LANG.page() следит за всей страницей и переводит её сама. # в ключе — любое число. */
(function () {
  var KEY = 'pks:lang', ALL = ['ru', 'kk', 'en'], D = {}, subs = [], html = document.documentElement;
  function read() { try { var l = localStorage.getItem(KEY); return ALL.indexOf(l) < 0 ? 'ru' : l; } catch (e) { return 'ru'; } }
  var lang = read(), miss = window.__langMiss = new Set();
  html.lang = lang;
  function one(s) {
    var i = ALL.indexOf(lang) - 1, r = D[s]; if (r) return r[i];
    var nums = [], k = s.replace(/\d+/g, function (m) { nums.push(m); return '#'; }); r = nums.length && D[k];
    return r ? r[i].replace(/#/g, function () { return nums.shift(); }) : null;
  }
  function t(v, o) {
    var s = String(v);
    if (lang !== 'ru' && /[А-Яа-яЁё]/.test(s)) {
      var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), c = m[2].replace(/\s+/g, ' '), r = one(c), p = c.indexOf(': ');
      if (r == null && p > 0 && (r = one(c.slice(0, p)))) r += c.slice(p);
      if (r == null) miss.add(c); else s = m[1] + r + m[3];
    }
    return o ? s.replace(/\{(\w+)\}/g, function (_, k) { return o[k] == null ? '' : o[k]; }) : s;
  }
  function marks() { document.querySelectorAll('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang)); }); }
  function changed() { html.lang = lang; marks(); subs.forEach(function (f) { f(lang); }); }
  function set(l) { if (ALL.indexOf(l) < 0 || l === lang) return; lang = l; try { localStorage.setItem(KEY, l); } catch (e) {} changed(); }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-lang]'); if (b) set(b.getAttribute('data-lang')); });
  document.addEventListener('DOMContentLoaded', marks);
  /* язык сменили на соседней странице и вернулись кнопкой «назад» */
  addEventListener('pageshow', function (e) { var l = read(); if (e.persisted && l !== lang) { lang = l; changed(); } });

  /* Перевод готовой страницы. src — файл словаря, грузится только для казахского и английского; skip — что не трогать */
  function page(src, skip) {
    var ATTR = ['alt', 'aria-label', 'title', 'placeholder', 'content'], was = new WeakMap(), loading = null;
    function put(n, key, val, write) {
      var o = was.get(n) || {}, r = o[key]; if (!r || r.out !== val) r = { src: val };
      r.out = t(r.src); o[key] = r; was.set(n, o); if (r.out !== val) write(r.out);
    }
    function walk(n) {
      if (n.nodeType === 3) { if (n.nodeValue.trim()) put(n, 'text', n.nodeValue, function (v) { n.nodeValue = v; }); return; }
      if (n.nodeType !== 1 || /^(SCRIPT|STYLE|SVG)$/i.test(n.nodeName) || (skip && n.matches(skip))) return;
      ATTR.forEach(function (a) { var v = n.getAttribute(a); if (v) put(n, a, v, function (x) { n.setAttribute(a, x); }); });
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
    }
    function all() { walk(document.querySelector('title')); walk(document.querySelector('meta[name=description]')); walk(document.body); html.classList.remove('lang-wait'); }
    function run() {
      if (lang === 'ru' || loading === 1) return all();
      if (loading) return;
      var s = document.createElement('script'); s.src = src; loading = 2;
      s.onload = function () { loading = 1; all(); };
      s.onerror = function () { s.remove(); loading = null; html.classList.remove('lang-wait'); };
      document.head.appendChild(s);
    }
    new MutationObserver(function (list) {
      if (lang === 'ru' || loading !== 1) return;
      list.forEach(function (m) { if (skip && (m.target.nodeType === 1 ? m.target : m.target.parentNode || document.body).closest(skip)) return; if (m.type === 'characterData') walk(m.target); else m.addedNodes.forEach(walk); });
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
    subs.push(run); run();
  }
  window.LANG = { get: function () { return lang; }, set: set, t: t, on: function (f) { subs.push(f); }, add: function (d) { for (var k in d) D[k] = d[k]; }, page: page };
})();
