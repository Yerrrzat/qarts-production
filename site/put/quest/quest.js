// Игра «Путь к себе»: 6 анкет (ребёнок и родитель × 3 возраста) проходятся как путешествие по островам.
// Вопросы берутся из content/<язык>/*.json, формат ответов прежний, отчёт считается без изменений.
// QUEST.run({ mount, lang, assets, qnrId, qnr, answers, onAnswer(qid, value|null), onDone(answers), onExit() }) → { destroy() }
window.QUEST = (() => {
  const R = window.QUEST_RU;
  const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(a || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); } kids.flat().forEach(c => c != null && c !== false && e.append(c.nodeType ? c : document.createTextNode(c))); return e; };
  // Сцены, написанные вручную для младших (остальные вопросы озвучивает орёл своими словами)
  const SAY = {
    'child-7-10': {
      1: 'Прежде чем сойти на берег, нашей команде нужны значки. Какой ты путешественник? Выбирай сколько хочешь.',
      2: 'Смотритель маяка протягивает бортовой журнал. Первая страница — про тебя! Что тебе больше всего нравится в себе?',
      3: 'Вечером у костра: когда тебе бывает особенно хорошо и радостно? Подкинь огоньки!',
      4: 'Старый мастер говорит: «Назови, чему хочешь научиться лучше, — и я дам тебе для этого инструмент».',
      5: 'Рынок чудес! В какие лавки ты заглянешь? То есть — чем ты любишь заниматься?',
      6: 'Торговец дарит волшебный билет: целый свободный день! Как ты его проведёшь?',
      7: 'На площади доска приключений. Какие объявления ты сорвёшь, чтобы попробовать?',
      8: 'Сказочник шепчет: «Расскажи, о чём можешь говорить очень-очень долго, — заплачу золотой монетой!»',
      9: 'В мастерской лежат волшебные инструменты. Какие сами ложатся тебе в руку — что у тебя хорошо получается?',
      10: 'Мастер достаёт медали. За что тебя чаще всего хвалят?',
      11: 'Повесим историю на Стену гордости! Когда ты очень гордился(ась) собой?',
      12: 'Ой, механизм не заработал с первого раза! Что ты обычно делаешь?',
    },
  };
  // Тексты интерфейса. По-русски у каждого возраста свои острова (quest-ru.js), на kk и en названия берём из разделов анкеты.
  const UI = {
    ru: { voice: 'ru-RU', map: '3D-карта', isl: (n, m) => `Остров ${n} из ${m}`, qs: (n, c) => `Остров ${n} · ${c} ${c % 10 === 1 && c % 100 !== 11 ? 'вопрос' : c % 10 >= 2 && c % 10 <= 4 && (c % 100 < 10 || c % 100 >= 20) ? 'вопроса' : 'вопросов'}`,
      tip: 'Карту можно крутить пальцем. Голос орла — кнопка 🔈.', start: ['Полетели! 🦅', 'Начать маршрут'], land: 'Высаживаемся', next: 'Дальше', skip: ['Своей дорогой', 'Пропустить'], ok: ['🪶 Находка на карте!', '✓ Сохранено'],
      fly: ['Полетели дальше 🦅', 'Дальше'], toMap: 'Посмотреть карту', passed: (n, m) => `Остров ${n} из ${m} пройден`, all: 'Все острова пройдены', mapDone: ['Карта готова! 🎉', 'Маршрут пройден'],
      count: (a, b) => `Ответов: ${a} из ${b}.`, missed: 'Ответить на пропущенные', finish: 'Завершить', upTo: n => `Можно выбрать до ${n}`, many: 'Можно выбрать несколько', pick: 'Выбери, что подходит, можно несколько', pickP: 'Выберите, что подходит, можно несколько',
      other: 'Свой вариант…', add: 'Свой вариант, можно дописать', own: ['Напиши своими словами', 'Напишите своими словами'], words: '+ добавить пару слов (по желанию)', yes: 'да', no: 'нет', exit: 'Выйти. Ответы сохранены', on: 'Включить голос', off: 'Выключить голос', back: 'Назад' },
    kk: { voice: null, map: '3D-карта', isl: (n, m) => `${n}-арал, барлығы ${m}`, qs: (n, c) => `${n}-арал · ${c} сұрақ`,
      tip: 'Картаны саусақпен айналдыруға болады.', start: ['Ұштық! 🦅', 'Бастау'], land: 'Аралға түсу', next: 'Келесі', skip: ['Өткізіп жіберу', 'Өткізіп жіберу'], ok: ['✓ Сақталды', '✓ Сақталды'],
      fly: ['Әрі қарай ұштық 🦅', 'Келесі'], toMap: 'Картаны көру', passed: (n, m) => `${m} аралдың ${n}-і өтілді`, all: 'Барлық арал өтілді', mapDone: ['Карта дайын! 🎉', 'Маршрут аяқталды'],
      count: (a, b) => `Жауаптар: ${a} / ${b}.`, missed: 'Өткізіп алған сұрақтарға жауап беру', finish: 'Аяқтау', upTo: n => `Ең көбі ${n} таңдауға болады`, many: 'Бірнешеуін таңдауға болады', pick: '', pickP: '',
      other: 'Өз нұсқаң…', add: '', own: ['Өз сөзіңмен жаз', 'Өз сөзіңізбен жазыңыз'], words: '+ бірнеше сөз қосу (қалауың бойынша)', yes: 'иә', no: 'жоқ', exit: 'Шығу. Жауаптар сақталды', on: '', off: '', back: 'Артқа',
      world: ['Аралдарға саяхат', 'Ата-ана аралы'], hello: ['Сәлем! Мен — ÖRLE қыранымын. Менімен бірге аралдарға ұшайық!', 'Сәлеметсіз бе! Мен — ÖRLE. Аралдар бойымен балаңыз туралы ойланып шығайық.'],
      rules: ['Мұнда дұрыс немесе бұрыс жауап жоқ. Өзің туралы шындықты жаз. Сұрақты өткізіп жіберуге болады.', 'Бұл тексеру емес. Шындыққа жақынын таңдаңыз. Сұрақты өткізіп жіберуге болады.'], done: n => `«${n}» аралы өтілді. Рақмет!`, finale: ['Барлық аралды өттің. Рақмет!', 'Маршрут аяқталды. Рақмет!'] },
    en: { voice: 'en-US', map: '3D map', isl: (n, m) => `Island ${n} of ${m}`, qs: (n, c) => `Island ${n} · ${c} question${c === 1 ? '' : 's'}`,
      tip: 'Drag the map to look around. Tap 🔈 to hear the eagle.', start: ["Let's fly! 🦅", 'Start'], land: 'Land here', next: 'Next', skip: ['Skip', 'Skip'], ok: ['✓ Saved', '✓ Saved'],
      fly: ['Fly on 🦅', 'Next'], toMap: 'See the map', passed: (n, m) => `Island ${n} of ${m} completed`, all: 'All islands completed', mapDone: ['Your map is ready! 🎉', 'Route completed'],
      count: (a, b) => `Answered: ${a} of ${b}.`, missed: 'Answer skipped questions', finish: 'Finish', upTo: n => `Choose up to ${n}`, many: 'You can choose several', pick: '', pickP: '',
      other: 'Your own answer…', add: '', own: ['Write in your own words', 'Write in your own words'], words: '+ add a few words (optional)', yes: 'yes', no: 'no', exit: 'Exit. Your answers are saved', on: 'Turn voice on', off: 'Turn voice off', back: 'Back',
      world: ['Island journey', "Parent's island"], hello: ["Hi! I'm ÖRLE the eagle. Let's fly across the islands together!", "Hello! I'm ÖRLE. Let's take a calm look at your child, island by island."],
      rules: ["There are no right or wrong answers. Choose what is true for you. You can skip any question.", 'This is not a test. Choose what is closest to the truth. You can skip any question.'], done: n => `“${n}” is completed. Thank you!`, finale: ['You have visited every island. Thank you!', 'The route is completed. Thank you!'] },
  };

  function run(o) {
    const { mount, qnrId, qnr } = o;
    const role = qnrId.startsWith('parent') ? 'parent' : 'child', ru = !UI[o.lang] || o.lang === 'ru', L = UI[o.lang] || UI.ru, P = role === 'parent' ? 1 : 0;
    const base = R.theme(qnrId), T = ru ? base : { palette: base.palette, guide: 'ÖRLE', world: L.world[P], hello: L.hello[P], rules: L.rules[P], finale: L.finale[P], islands: qnr.sections.map(s => [s.title.replace(/^(\d+-бөлім|Part \d+)\.\s*/, ''), '']) };
    const answers = Object.assign({}, o.answers || {});
    const sections = qnr.sections.map(s => ({ ...s, questions: s.questions.filter(q => q.type !== 'info') }));
    const flat = []; sections.forEach((s, si) => s.questions.forEach(q => flat.push({ s: si, q })));
    let idx = -1, voice = false, world = null, missedMode = false, dead = false, current = null;
    const set = (qid, val) => { if (val == null) delete answers[qid]; else answers[qid] = val; o.onAnswer && o.onAnswer(qid, val); };

    // каркас: 3D-мир сверху, карточка снизу
    const canvas = h('canvas', { class: 'w3d', 'aria-label': `${L.map}: ${T.world}` });
    const fallback = h('div', { class: 'w2d', hidden: true }, h('div', { class: 'w2d-eagle' }, '🦅'));
    const hud = h('div', { class: 'hud' });
    const card = h('section', { class: 'qcard', 'aria-live': 'polite' });
    const root = h('div', { class: 'quest ' + T.palette }, h('div', { class: 'stage3d' }, canvas, fallback, hud), h('div', { class: 'qside' }, card));
    mount.replaceChildren(root);
    try { world = window.World3D && World3D.create(canvas, { palette: T.palette, count: sections.length, names: sections.map((s, i) => (T.islands[i] || [s.title])[0]) }); } catch (e) { world = null; }
    const flat2d = () => { world = null; canvas.hidden = true; canvas.style.display = 'none'; fallback.hidden = false; };
    if (!world) flat2d();
    canvas.addEventListener('webglcontextlost', () => { if (!dead && world) { world.destroy(); flat2d(); } });   // телефон отобрал память: дальше без 3D

    const say = text => { if (!voice || dead || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = L.voice; u.rate = .95; const v = speechSynthesis.getVoices().find(v => v.lang.slice(0, 2).toLowerCase() === L.voice.slice(0, 2)); if (v) u.voice = v; speechSynthesis.speak(u); };
    const drawHud = () => {
      const si = idx < 0 ? -1 : idx >= flat.length ? sections.length : flat[idx].s;
      hud.replaceChildren(...[
        h('div', { class: 'hud-l' }, h('b', {}, si < 0 || si >= sections.length ? T.world : (T.islands[si] || [sections[si].title])[0]), h('span', {}, si >= 0 && si < sections.length ? L.isl(si + 1, sections.length) : '')),
        h('div', { class: 'dots' }, sections.map((_, k) => h('i', { class: k < si ? 'done' : k === si ? 'now' : '' }))),
        !L.voice || !window.speechSynthesis ? null : h('button', { class: 'voice', type: 'button', 'aria-label': voice ? L.off : L.on, onclick: () => { voice = !voice; if (!voice && window.speechSynthesis) speechSynthesis.cancel(); drawHud(); } }, voice ? '🔊' : '🔈'),
        h('button', { class: 'voice', type: 'button', 'aria-label': L.exit, title: L.exit, onclick: () => { if (current) current(); o.onExit && o.onExit(); } }, '✕')].filter(Boolean));
    };
    const bubble = (text, sub) => h('div', { class: 'say' }, h('span', { class: 'who' }, T.guide), h('p', {}, text), sub ? h('p', { class: 'sub' }, sub) : null);
    const toast = t => { const n = h('div', { class: 'qtoast', role: 'status' }, t); root.append(n); setTimeout(() => n.remove(), 1500); };

    const setCard = (...n) => { current = null; card.replaceChildren(...n.filter(Boolean)); card.scrollTop = 0; };

    /* ---------- экраны ---------- */
    function intro() {
      drawHud();
      setCard(bubble(T.hello), h('p', { class: 'rules' }, T.rules),
        h('p', { class: 'tip' }, L.tip),
        h('div', { class: 'acts' }, h('button', { class: 'go', onclick: () => { idx = 0; island(0, true); } }, L.start[P])));
      say(T.hello);
    }
    function island(si, first) {
      world && world.goTo(si);
      drawHud();
      const [name, line] = T.islands[si] || [sections[si].title, ''];
      setCard(h('p', { class: 'eyebrow' }, L.qs(si + 1, sections[si].questions.length)), h('h2', {}, name), line ? bubble(line) : null,
        h('div', { class: 'acts' }, h('button', { class: 'go', onclick: () => question() }, first ? L.land : L.next)));
      say(name + '. ' + line);
    }

    function question() {
      drawHud();
      const { s: si, q } = flat[idx];
      world && world.goTo(si);
      const cur = answers[q.id];
      const text = (ru && (SAY[qnrId] || {})[q.id]) || q.text;
      const body = h('div', { class: 'qbody' });
      const next = h('button', { class: 'go' }, L.next);
      let value = cur ? JSON.parse(JSON.stringify(cur)) : null;
      let follow = cur && cur.text || '';
      const valid = () => value != null && (value.v != null && value.v !== '' && !(Array.isArray(value.v) && !value.v.length) || (value.sentences && value.sentences.some(Boolean)));
      const sync = () => { next.disabled = !valid(); };

      if (['multi', 'single', 'single+open'].includes(q.type)) body.append(choiceUI(q, value, v => { value = v; sync(); }));
      else if (q.type === 'scale' || q.type === 'scale+open') body.append(scaleUI(q, value, v => { value = v; sync(); }));
      else if (q.type === 'open' || q.type === 'short') body.append(chipsUI(ru ? R.chipsFor(qnrId, q.id) : null, value && value.v, v => { value = v ? { v } : null; sync(); }));
      else if (q.type === 'sentences') body.append(sentencesUI(q, value, v => { value = v; sync(); }));
      else body.append(chipsUI(null, value && value.v, v => { value = v ? { v } : null; sync(); }));

      if (q.followup) {   // уточнение словами к вопросу с вариантами
        const ta = h('textarea', { class: 'own', maxlength: 1500, placeholder: q.followup, 'aria-label': q.followup, oninput: e => { follow = e.target.value.trim(); } }, follow);
        body.append(ta);
      }
      const result = () => { if (!valid()) return null; if (!q.followup) return value; const r = Object.assign({}, value); delete r.text; return follow ? Object.assign(r, { text: follow }) : r; };
      const was = JSON.stringify(cur || null);
      const keep = () => { const r = result(); if (r && JSON.stringify(r) !== was) set(q.id, r); };   // выход посреди вопроса не теряет ответ
      next.onclick = () => { current = null; set(q.id, result()); advance(true); };
      const skip = h('button', { class: 'skip', onclick: () => { current = null; if (cur) set(q.id, null); advance(false); } }, L.skip[P]);
      const back = idx > 0 && !missedMode ? h('button', { class: 'skip', 'aria-label': L.back, onclick: () => { current && current(); idx--; question(); } }, '←') : null;
      const posInIsland = sections[si].questions.indexOf(q) + 1;
      setCard(h('p', { class: 'eyebrow' }, `${(T.islands[si] || [sections[si].title])[0]} · ${posInIsland}/${sections[si].questions.length}`), bubble(text, q.hint || null), body, h('div', { class: 'acts' }, back, skip, next));
      sync();
      current = keep;
      say(text);
    }
    function advance(answered) {
      const prevS = flat[idx].s;
      if (answered) toast(L.ok[P]);
      if (missedMode) { const k = flat.findIndex((f, i) => i > idx && answers[f.q.id] == null); if (k < 0) { idx = flat.length; return finale(); } idx = k; return question(); }
      idx++;
      if (idx >= flat.length) { world && world.complete(prevS); return eagleScreen(prevS, null, finale); }
      if (flat[idx].s !== prevS) { world && world.complete(prevS); const ns = flat[idx].s; return eagleScreen(prevS, ns, () => island(ns)); }
      question();
    }
    // Что орёл повторит вслух: только готовые варианты про интересы и сильные стороны.
    // Свои слова ребёнка и ответы о чувствах не повторяем: похвала на тревожный ответ недопустима.
    function picksOf(si) {
      if (!ru || (si !== 1 && si !== 2)) return [];
      const out = [];
      for (const q of sections[si].questions) {
        const a = answers[q.id]; if (!a || !['multi', 'single'].includes(q.type)) continue;
        [].concat(a.v).forEach(id => { const op = (q.options || []).find(x => x.id === id); if (op && !op.neutral && !op.other) out.push(op.text.split(/\s[—–-]\s/)[0].replace(/\.$/, '')); });
      }
      return [...new Set(out)];
    }
    function eagleScreen(si, next, go) {
      const name = (T.islands[si] || [sections[si].title])[0], picks = picksOf(si).sort(() => Math.random() - .5).slice(0, 2).map(x => '«' + x.replace(/^я\s+/i, '').toLowerCase() + '»');
      const nx = next == null ? null : (T.islands[next] || [sections[next].title, '']);
      let msg;
      const own = sections[si].questions.some(q => answers[q.id] != null);   // хоть на один вопрос острова ответили
      if (!ru) msg = L.done(name);
      else if (role === 'parent') msg = `Спасибо за честные ответы. Остановка «${name}» пройдена.` + (nx ? ` Дальше — «${nx[0]}»: ${nx[1].charAt(0).toLowerCase() + nx[1].slice(1)}` : ' Это был последний остров маршрута.');
      else if (qnrId === 'child-15-18') msg = `Станция «${name}» пройдена.` + (picks.length ? ` Зафиксировал: ${picks.join(' и ')}. Это пригодится для карты направлений.` : own ? '' : ' Ты прошёл её своей дорогой — это тоже ответ.') + (nx ? ` Следующая — «${nx[0]}».` : '');
      else msg = `Ура, остров «${name}» пройден!` + (picks.length ? ` Я заметил: тебе близко ${picks.join(' и ')}. Это важная находка для твоей карты!` : own ? '' : ' Ты прошёл его своей дорогой — так тоже можно.') + (nx ? ` Летим дальше — на остров «${nx[0]}»!` : ' Это был последний остров!');
      const btn = h('button', { class: 'go' }, nx ? L.fly[P] : L.toMap);
      const ov = h('div', { class: 'eagle-full', role: 'dialog', 'aria-label': 'ÖRLE' },
        h('div', { class: 'feathers', 'aria-hidden': 'true' }, Array.from({ length: 10 }, (_, k) => h('i', { style: `--k:${k}` }))),
        h('img', { src: (o.assets || '') + 'eagle.jpg', alt: 'ÖRLE', class: 'eagle-img' }),
        h('div', { class: 'eagle-say' }, h('p', { class: 'eyebrow' }, nx ? L.passed(si + 1, sections.length) : L.all), h('p', { class: 'eagle-msg' }, msg), btn));
      btn.onclick = () => { ov.classList.add('out'); btn.disabled = true; setTimeout(() => { ov.remove(); if (!dead) go(); }, 280); };
      root.append(ov); setTimeout(() => btn.focus(), 50);
      say(msg);
    }
    function finale() {
      world && world.overview(true);
      drawHud();
      const got = flat.filter(f => answers[f.q.id] != null).length, missed = flat.findIndex(f => answers[f.q.id] == null);
      const fin = h('button', { class: 'go', onclick: async () => { fin.disabled = true; try { await o.onDone(answers); } finally { fin.disabled = false; } } }, L.finish);
      setCard(h('h2', {}, L.mapDone[P]), bubble(T.finale, L.count(got, flat.length)),
        missed < 0 ? null : h('p', {}, h('button', { class: 'skip', onclick: () => { missedMode = true; idx = missed; world && world.overview(false); question(); } }, L.missed)),
        h('div', { class: 'acts' }, fin));
      say(T.finale);
    }

    /* ---------- элементы ответа ---------- */
    function choiceUI(q, value, cb) {
      const multi = q.type === 'multi', max = q.max || null;
      let sel = new Set(value ? [].concat(value.v || []) : []), other = value && value.other || '';
      const opts = q.options.slice(), main = opts.filter(x => !x.other && !x.neutral), extra = opts.filter(x => x.other || x.neutral);
      // порядок перемешан: нет «первого правильного» варианта
      for (let k = main.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [main[k], main[j]] = [main[j], main[k]]; }
      const otherIn = h('input', { type: 'text', class: 'own', maxlength: 300, placeholder: L.other, value: other, hidden: true, oninput: e => { other = e.target.value; emit(); } });
      const grid = h('div', { class: 'opts' + (main.length > 6 ? ' many' : '') });
      const emit = () => { const v = multi ? [...sel] : [...sel][0] || null; const hasOther = [...sel].some(id => (q.options.find(x => x.id === id) || {}).other); otherIn.hidden = !hasOther; cb(v == null || (multi && !v.length) ? null : Object.assign({ v }, hasOther && other ? { other } : {})); };
      const btn = x => h('button', { type: 'button', class: 'opt' + (x.neutral ? ' neutral' : x.other ? ' other' : ''), 'aria-pressed': String(sel.has(x.id)), onclick: e => {
        if (!multi) sel = new Set(sel.has(x.id) ? [] : [x.id]);
        else if (x.neutral) sel = new Set(sel.has(x.id) ? [] : [x.id]);
        else { [...sel].forEach(id => (q.options.find(y => y.id === id) || {}).neutral && sel.delete(id)); if (sel.has(x.id)) sel.delete(x.id); else { if (max && sel.size >= max) return toast(L.upTo(max)); sel.add(x.id); } }
        grid.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-pressed', String(sel.has(b.dataset.id)))); emit();
      }, 'data-id': x.id }, h('span', { class: 'ic' }, x.neutral ? '🌫' : x.other ? '✏️' : R.iconFor(x.text)), h('span', {}, x.text.replace(/\.$/, '')));
      main.concat(extra).forEach(x => grid.append(btn(x)));
      setTimeout(emit, 0);
      return h('div', {}, multi && (max || !q.hint) ? h('p', { class: 'hint' }, max ? L.upTo(max) : L.many) : null, grid, otherIn);
    }
    function scaleUI(q, value, cb) {
      const labels = q.scaleLabels || (q.type === 'scale+open' ? { 1: L.no, 5: L.yes } : qnr.scaleLabels) || {};
      const full = Object.assign({}, qnr.scaleLabels || {}, labels);
      let v = value && value.v, txt = value && value.text || '';
      const row = h('div', { class: 'scale5' });
      const emit = () => cb(v ? Object.assign({ v }, txt ? { text: txt } : {}) : null);
      for (let n = 1; n <= 5; n++) row.append(h('button', { type: 'button', class: 'sc', 'aria-pressed': String(v === n), 'aria-label': `${n}: ${full[n] || ''}`, onclick: () => { v = n; row.querySelectorAll('.sc').forEach((b, k) => b.setAttribute('aria-pressed', String(k + 1 === n))); cap.textContent = full[n] || labels[n] || ''; emit(); } }, h('span', { class: 'ic' }, R.SCALE_EMOJI[n - 1]), h('small', {}, n)));
      const cap = h('p', { class: 'sccap' }, v ? full[v] || '' : '');
      const ends = h('div', { class: 'scends' }, h('span', {}, labels[1] || full[1] || ''), h('span', {}, labels[5] || full[5] || ''));
      const more = q.type === 'scale+open' ? h('details', { class: 'comment' }, h('summary', {}, L.words), h('textarea', { rows: 2, maxlength: 600, oninput: e => { txt = e.target.value; emit(); } }, txt)) : null;
      return h('div', {}, row, ends, cap, more);
    }
    function chipsUI(list, cur, cb) {
      const own = list ? h('input', { type: 'text', class: 'own', maxlength: 500, placeholder: L.add }) : h('textarea', { class: 'own', maxlength: 1000, placeholder: L.own[P] });
      const chosen = new Set(); let ownText = '';
      if (cur && !list) ownText = String(cur); else if (cur) { const parts = String(cur).split('; '); parts.forEach(p => { if (list && list.includes(p)) chosen.add(p); else ownText = ownText ? ownText + '; ' + p : p; }); }
      own.value = ownText;
      const emit = () => { const parts = [...chosen]; if (ownText.trim()) parts.push(ownText.trim()); cb(parts.length ? parts.join('; ') : null); };
      own.oninput = () => { ownText = own.value; emit(); };
      const wrap = h('div', {});
      if (list) {
        const grid = h('div', { class: 'chips' }, list.map(t => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(chosen.has(t)), onclick: e => { chosen.has(t) ? chosen.delete(t) : chosen.add(t); e.currentTarget.setAttribute('aria-pressed', String(chosen.has(t))); emit(); } }, h('span', { class: 'ic' }, R.iconFor(t)), t)));
        wrap.append(h('p', { class: 'hint' }, P ? L.pickP : L.pick), grid);
      }
      wrap.append(own);
      setTimeout(emit, 0);
      return wrap;
    }
    function sentencesUI(q, value, cb) {
      const sets = ru ? R.sentenceChips(qnrId, q.id) : [], vals = (value && value.sentences ? value.sentences.slice() : q.options.map(() => ''));
      const emit = () => cb(vals.some(Boolean) ? { sentences: vals.slice() } : null);
      return h('div', {}, q.options.map((o, k) => h('div', { class: 'sent' }, h('p', { class: 'sent-h' }, o.text), chipsUI(sets[k] || null, vals[k], v => { vals[k] = v || ''; emit(); }))));
    }

    // продолжаем после последнего отвеченного вопроса
    let from = -1; flat.forEach((f, i) => { if (answers[f.q.id] != null) from = i; });
    if (from < 0) intro();
    else {
      idx = Math.min(from + 1, flat.length); const si = idx < flat.length ? flat[idx].s : sections.length;
      for (let k = 0; k < si; k++) world && world.complete(k);
      if (idx >= flat.length) finale(); else { world && world.goTo(si); question(); }
    }
    return { destroy() { dead = true; if (window.speechSynthesis) speechSynthesis.cancel(); if (world) world.destroy(); world = null; } };
  }
  return { run };
})();
