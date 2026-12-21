/* ============================================================
   АДМИН-ПАНЕЛЬ Q-ARTS × ÖRLE (раздел #admin на главной)
   Данные хранятся в Google Таблице, пароль проверяет Apps Script.
   ============================================================ */
(function () {
  var API = "https://script.google.com/macros/s/AKfycbwcV_AhFkFySZrZl86-KCwi_MM_0SGqGCCxHD0UsehX5bR1O6EA1QE7duroUrSitD2W/exec";
  var STATUSES = ["Новый", "Разбор готов", "Отправлен", "Записан на пробное", "Не отвечает", "Не интересно"];
  var root = document.getElementById("admin-root");
  var key = "", rows = [], open = null;
  try { key = sessionStorage.getItem("qarts-admin") || ""; } catch (e) {}

  var css = document.createElement("style");
  css.textContent = [
    ".adm{max-width:1100px;margin:0 auto;padding:30px 18px 80px}",
    ".adm h1{font-size:clamp(28px,5vw,40px);margin-bottom:6px}",
    ".adm .muted{color:var(--muted)}",
    ".adm-card{background:rgba(23,20,58,.82);border:1px solid rgba(255,255,255,.12);border-radius:20px;padding:22px}",
    ".adm-login{max-width:420px;margin:30px auto;display:grid;gap:12px}",
    ".adm input,.adm select,.adm textarea{font:inherit;color:#fff8ec;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:11px 13px;width:100%}",
    ".adm select option{color:#120d24}",
    ".adm textarea{min-height:70px;resize:vertical}",
    ".adm-btn{border:0;border-radius:99px;padding:11px 20px;font-weight:800;cursor:pointer;color:#1a1206;background:linear-gradient(90deg,#ffe58a,#f6c544)}",
    ".adm-ghost{border:2px solid rgba(255,255,255,.18);background:none;color:#fff8ec;border-radius:99px;padding:9px 16px;font-weight:700;cursor:pointer}",
    ".adm-err{color:#ff7a8a;font-weight:700}",
    ".adm-top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:18px 0}",
    ".adm-stats{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:16px}",
    ".adm-stat{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:14px}",
    ".adm-stat b{display:block;font-family:var(--font-display);font-size:30px;line-height:1}",
    ".adm-stat small{color:var(--muted);font-weight:600}",
    ".adm-stat.warn{border-color:rgba(255,122,138,.6);background:rgba(255,122,138,.1)}",
    ".adm-filters{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:10px;margin-bottom:10px}",
    ".adm-check{display:flex;gap:8px;align-items:center;font-weight:600;color:var(--muted);margin-bottom:14px}",
    ".adm-check input{width:auto}",
    ".adm-list{display:grid;gap:10px}",
    ".adm-row{background:rgba(23,20,58,.82);border:1px solid rgba(255,255,255,.12);border-radius:16px;overflow:hidden}",
    ".adm-row.warn{border-color:rgba(255,122,138,.7);box-shadow:inset 4px 0 0 #ff7a8a}",
    ".adm-head{display:grid;grid-template-columns:1.6fr .7fr 1.3fr 1.3fr auto;gap:10px;align-items:center;padding:14px 16px;cursor:pointer;width:100%;text-align:left;background:none;border:0;color:inherit;font:inherit}",
    ".adm-head b{display:block}",
    ".adm-head small{color:var(--muted);font-size:12px}",
    ".chip{display:inline-block;padding:4px 10px;border-radius:99px;font-size:12px;font-weight:800;white-space:nowrap}",
    ".chip.done{background:rgba(61,220,151,.16);color:#3ddc97}.chip.half{background:rgba(255,176,59,.16);color:#ffb03b}",
    ".chip.s0{background:rgba(255,255,255,.1)}.chip.s1{background:rgba(52,160,255,.2);color:#9fd0ff}.chip.s2{background:rgba(246,197,68,.2);color:#ffe58a}.chip.s3{background:rgba(61,220,151,.2);color:#3ddc97}.chip.s4{background:rgba(177,77,255,.2);color:#dcb3ff}.chip.s5{background:rgba(255,255,255,.06);color:#9a94b8}",
    ".adm-body{padding:4px 16px 18px;display:grid;grid-template-columns:1.4fr 1fr;gap:18px;border-top:1px solid rgba(255,255,255,.08)}",
    ".adm-body h4{font-family:var(--font-display);font-size:14px;letter-spacing:.06em;text-transform:uppercase;color:var(--gold);margin:14px 0 6px}",
    ".adm-pre{white-space:pre-wrap;font-size:14px;line-height:1.55}",
    ".adm-notes{background:rgba(255,122,138,.08);border:1px solid rgba(255,122,138,.35);border-radius:12px;padding:10px 12px}",
    ".adm-form{display:grid;gap:10px;align-content:start}",
    ".adm-wa{display:inline-flex;align-items:center;gap:8px;background:#25d366;color:#05210f;border-radius:99px;padding:10px 16px;font-weight:800;text-decoration:none}",
    ".adm-ok{color:#3ddc97;font-weight:700}",
    ".adm [hidden]{display:none !important}",
    "@media(max-width:820px){.adm-stats{grid-template-columns:repeat(2,1fr)}.adm-filters{grid-template-columns:1fr 1fr}.adm-filters input{grid-column:1/-1}.adm-head{grid-template-columns:1fr auto}.adm-head .hide-m{display:none}.adm-body{grid-template-columns:1fr}}"
  ].join("");
  document.head.appendChild(css);

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function api(data) {
    data.key = key;
    return fetch(API, { method: "POST", body: new URLSearchParams(data) }).then(function (r) { return r.json(); });
  }
  function fmt(iso) {
    if (!iso) return "";
    var d = new Date(iso); if (isNaN(d)) return iso;
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear() + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function attention(r) { return /ВНИМАНИЕ/.test(r.notes || ""); }

  /* ---------- Вход ---------- */
  function login(msg) {
    root.innerHTML = "";
    var box = el("div", "adm"), card = el("form", "adm-card adm-login");
    card.appendChild(el("h1", "", "Для администраторов"));
    card.appendChild(el("p", "muted", "База всех, кто прошёл тест. Вход по паролю."));
    var inp = el("input"); inp.type = "password"; inp.placeholder = "Пароль"; inp.autocomplete = "current-password";
    var btn = el("button", "adm-btn", "Войти"); btn.type = "submit";
    var err = el("p", "adm-err", msg || ""); err.hidden = !msg;
    card.append(inp, btn, err);
    card.addEventListener("submit", function (e) {
      e.preventDefault(); key = inp.value.trim(); if (!key) return;
      btn.disabled = true; btn.textContent = "Проверяем…";
      load().catch(function () { btn.disabled = false; btn.textContent = "Войти"; });
    });
    box.appendChild(card); root.appendChild(box); inp.focus();
  }

  /* ---------- Загрузка ---------- */
  function load() {
    return api({ action: "list" }).then(function (res) {
      if (!res.ok) { key = ""; try { sessionStorage.removeItem("qarts-admin"); } catch (e) {} login(res.error === "bad_key" ? "Неверный пароль." : "Ошибка: " + res.error); return; }
      try { sessionStorage.setItem("qarts-admin", key); } catch (e) {}
      rows = res.rows.reverse(); render();
    }).catch(function (e) { login("Нет связи с базой. Проверьте интернет и развёртывание скрипта."); throw e; });
  }

  /* ---------- Панель ---------- */
  var f = { q: "", group: "", status: "", test: "", warn: false };
  function render() {
    root.innerHTML = "";
    var box = el("div", "adm");
    var top = el("div", "adm-top");
    var t = el("div"); t.append(el("h1", "", "База теста"), el("p", "muted", "Все, кто начал или прошёл тест. Данные из Google Таблицы «ORLE X Q ARTS»."));
    var act = el("div"); act.style.display = "flex"; act.style.gap = "8px";
    var rb = el("button", "adm-ghost", "↻ Обновить"); rb.onclick = function () { rb.textContent = "Обновляем…"; load(); };
    var lo = el("button", "adm-ghost", "Выйти"); lo.onclick = function () { key = ""; try { sessionStorage.removeItem("qarts-admin"); } catch (e) {} login(); };
    act.append(rb, lo); top.append(t, act); box.appendChild(top);

    var done = rows.filter(function (r) { return r.testStatus === "Прошёл тест"; }).length;
    var stats = el("div", "adm-stats");
    [["Всего", rows.length], ["Прошли до конца", done], ["Бросили", rows.length - done],
     ["Новые заявки", rows.filter(function (r) { return !r.status || r.status === "Новый"; }).length],
     ["Нужна беседа", rows.filter(attention).length, true]].forEach(function (s) {
      var c = el("div", "adm-stat" + (s[2] && s[1] ? " warn" : "")); c.append(el("b", "", s[1]), el("small", "", s[0])); stats.appendChild(c);
    });
    box.appendChild(stats);

    var fl = el("div", "adm-filters");
    var q = el("input"); q.placeholder = "Поиск: имя, телефон, профиль"; q.value = f.q;
    function sel(opts, val, all) { var s = el("select"); [[ "", all ]].concat(opts.map(function (o) { return [o, o]; })).forEach(function (o) { var op = el("option", "", o[1]); op.value = o[0]; s.appendChild(op); }); s.value = val; return s; }
    var g = sel(["1–4 класс", "5–8 класс", "9–11 класс"], f.group, "Все классы");
    var st = sel(STATUSES, f.status, "Все статусы");
    var ts = sel(["Прошёл тест", "Начал тест"], f.test, "Прошёл и бросил");
    fl.append(q, g, st, ts); box.appendChild(fl);
    var wl = el("label", "adm-check"), wc = el("input"); wc.type = "checkbox"; wc.checked = f.warn; wl.append(wc, el("span", "", "Только те, кому нужна бережная беседа"));
    box.appendChild(wl);
    var list = el("div", "adm-list"); box.appendChild(list);
    function apply() {
      f.q = q.value.trim().toLowerCase(); f.group = g.value; f.status = st.value; f.test = ts.value; f.warn = wc.checked;
      drawList(list);
    }
    q.oninput = g.onchange = st.onchange = ts.onchange = wc.onchange = apply;
    root.appendChild(box); drawList(list);
  }

  function drawList(list) {
    list.innerHTML = "";
    var shown = rows.filter(function (r) {
      if (f.q && [r.student, r.parent, r.phone, r.profile, r.direction].join(" ").toLowerCase().indexOf(f.q) < 0) return false;
      if (f.group && (r.group || "").indexOf(f.group) !== 0 && !(f.group === "1–4 класс" && +r.grade <= 4 && !r.group) && !(f.group === "5–8 класс" && +r.grade >= 5 && +r.grade <= 8 && !r.group) && !(f.group === "9–11 класс" && +r.grade >= 9 && !r.group)) return false;
      if (f.status && (r.status || "Новый") !== f.status) return false;
      if (f.test && r.testStatus !== f.test) return false;
      if (f.warn && !attention(r)) return false;
      return true;
    });
    if (!shown.length) { list.appendChild(el("p", "muted", rows.length ? "Никого не найдено по этим фильтрам." : "Пока никто не проходил тест.")); return; }
    shown.forEach(function (r) { list.appendChild(card(r)); });
  }

  function card(r) {
    var w = el("div", "adm-row" + (attention(r) ? " warn" : ""));
    var h = el("button", "adm-head"); h.type = "button";
    var c1 = el("div"); c1.append(el("b", "", r.student || "—"), el("small", "", (r.grade ? r.grade + " класс · " : "") + (r.role || "") + (r.parent ? " · родитель: " + r.parent : "")));
    var c2 = el("div", "hide-m"); c2.append(el("small", "", fmt(r.started)));
    var c3 = el("div", "hide-m"); c3.append(el("b", "", r.profile || "—"), el("small", "", r.direction || ""));
    var c4 = el("div", "hide-m"); c4.append(el("span", "chip " + (r.testStatus === "Прошёл тест" ? "done" : "half"), r.testStatus || ""));
    var si = STATUSES.indexOf(r.status || "Новый");
    var c5 = el("span", "chip s" + (si < 0 ? 0 : si), r.status || "Новый");
    h.append(c1, c2, c3, c4, c5);
    w.appendChild(h);
    var body = el("div", "adm-body"); body.hidden = open !== r.id;
    h.onclick = function () { open = body.hidden ? r.id : null; body.hidden = !body.hidden; };

    var left = el("div");
    function sec(title, text, cls) { if (!text) return; left.appendChild(el("h4", "", title)); left.appendChild(el("div", "adm-pre" + (cls ? " " + cls : ""), text)); }
    sec("Заметки для специалиста", r.notes, attention(r) ? "adm-notes" : "");
    sec("Интересы и качества", r.scales);
    sec("Ответы", r.answers);
    if (!r.answers) left.appendChild(el("p", "muted", "Тест не закончен: человек остановился после шага знакомства. Можно написать и предложить пройти до конца."));

    var right = el("div", "adm-form");
    right.appendChild(el("h4", "", "Контакт"));
    right.appendChild(el("div", "", (r.phone || "").replace(/^'/, "") + (r.lang ? " · " + r.lang : "")));
    if (r.wa) { var a = el("a", "adm-wa", "Написать в WhatsApp"); a.href = r.wa; a.target = "_blank"; a.rel = "noopener"; right.appendChild(a); }
    right.appendChild(el("small", "muted", "Начал: " + fmt(r.started) + (r.finished ? " · закончил: " + fmt(r.finished) : "")));
    right.appendChild(el("h4", "", "Работа с заявкой"));
    var s = el("select"); STATUSES.forEach(function (x) { var o = el("option", "", x); o.value = x; s.appendChild(o); }); s.value = r.status || "Новый";
    var ow = el("input"); ow.placeholder = "Ответственный"; ow.value = r.owner || "";
    var cm = el("textarea"); cm.placeholder = "Комментарий"; cm.value = r.comment || "";
    var sv = el("button", "adm-btn", "Сохранить"); sv.type = "button";
    var ok = el("span", "adm-ok");
    sv.onclick = function () {
      sv.disabled = true; sv.textContent = "Сохраняем…"; ok.textContent = "";
      api({ action: "update", id: r.id, status: s.value, owner: ow.value.trim(), comment: cm.value.trim() }).then(function (res) {
        sv.disabled = false; sv.textContent = "Сохранить";
        if (res.ok) { r.status = s.value; r.owner = ow.value.trim(); r.comment = cm.value.trim(); ok.textContent = "Сохранено ✓"; var i = STATUSES.indexOf(r.status); c5.className = "chip s" + i; c5.textContent = r.status; }
        else ok.textContent = "Не сохранилось: " + res.error;
      }).catch(function () { sv.disabled = false; sv.textContent = "Сохранить"; ok.textContent = "Нет связи с базой"; });
    };
    right.append(s, ow, cm, sv, ok);
    body.append(left, right); w.appendChild(body);
    return w;
  }

  if (key) load(); else login();
})();
