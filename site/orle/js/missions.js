/* ÖRLE: уровни, территории, герои и сцены. Задания по дням лежат в camp7.js, camp11.js и camp15.js */
window.ORLE_LEVELS = ['Искатель', 'Исследователь', 'Изобретатель', 'Созидатель', 'Командный игрок', 'Стратег', 'Лидер', 'Мастер', 'Наставник', 'Легенда ÖRLE'];
/* территории: координаты на карте 1440×810 (сайт); day — миссия, которая открывает */
window.ORLE_LANDS = {
 nest: { n: 'Гнездо возможностей', l: ['Гнездо', 'возможностей'], x: 714, y: 274, day: 0, sub: 'Территория Арлана', hero: 'arlan' },
 valley: { n: 'Долина общения', l: ['Долина', 'общения'], x: 314, y: 208, day: 6, sub: 'С тобой Айя', hero: 'aya' },
 forest: { n: 'Лес эмоций', l: ['Лес', 'эмоций'], x: 494, y: 546, day: 0, sub: 'Территория Айи', hero: 'aya' },
 tower: { n: 'Башня идей', l: ['Башня', 'идей'], x: 1168, y: 132, day: 9, sub: 'Территория Миры', hero: 'mira' },
 city: { n: 'Город решений', l: ['Город решений'], x: 1322, y: 288, day: 7, start: 1, sub: 'Территория Тая', hero: 'tay' },
 square: { n: 'Площадь команды', l: ['Площадь', 'команды'], x: 972, y: 478, day: 15, sub: 'Территория Али', hero: 'ali' },
 finance: { n: 'Финансовый остров', l: ['Финансовый', 'остров'], x: 1262, y: 688, day: 18, sub: 'Территория Дана', hero: 'dan' },
 workshop: { n: 'Мастерская проектов', l: ['Мастерская', 'проектов'], x: 112, y: 371, day: 24, sub: 'Территория Батыра', hero: 'batyr' },
 isle: { n: 'Семейный остров', l: ['Семейный', 'остров'], x: 300, y: 594, day: 27, sub: 'С тобой Айя', hero: 'aya' },
 academy: { n: 'Академия лидеров', l: ['Академия', 'лидеров'], x: 711, y: 606, day: 999, sub: 'Глава 2', hero: 'ali' }
};
window.ORLE_HEROES = { arlan: ['Арлан', 'Арланом', 'орёл'], tay: ['Тай', 'Таем', 'лисёнок'], aya: ['Айя', 'Айей', 'зайчиха'], batyr: ['Батыр', 'Батыром', 'медвежонок'], mira: ['Мира', 'Мирой', 'белочка'], dan: ['Дан', 'Даном', 'филин'], ali: ['Али', 'Али', 'волчонок'] };
/* сцены миссий: фон, где стоит ребёнок и герой */
(function () {
  const map = (x, y, k) => { const W = 1440 * k, H = 810 * k; return `position: absolute; left: ${Math.round(Math.max(1440 - W, Math.min(0, 520 - x * k)))}px; top: ${Math.round(Math.max(810 - H, Math.min(0, 380 - y * k)))}px; width: ${W}px; height: ${H}px; max-width: none; filter: blur(4px)`; };
  const mmap = (x, y) => { const W = 1700, H = 956; return `position: absolute; left: ${Math.round(Math.max(390 - W, Math.min(0, 195 - x * W / 1440)))}px; top: ${Math.round(Math.max(480 - H, Math.min(0, 230 - y * H / 810)))}px; width: ${W}px; height: ${H}px; max-width: none; filter: blur(3px)`; };
  const full = 'position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover', S = 'a/b_', w = '.webp';
  window.ORLE_ZOOM = map; window.ORLE_MZOOM = mmap;
  window.ORLE_SCENES = {
    nest: { bg: S + 'mapb' + w, st: map(714, 250, 1.9), ms: mmap(714, 260), kx: '96px', ky: '258px', spr: 1 }, isle: { bg: S + 'mapb' + w, st: map(300, 560, 2.1), ms: mmap(300, 570), kx: '96px', ky: '258px', spr: 1 },
    valley: { bg: S + 'forest' + w, st: full, ms: 'position: absolute; left: -92px; top: calc(var(--d) * -.9); width: 800px; height: 450px; max-width: none', kx: '30px', ky: '290px', bx: '430px', by: '214px' }, tower: { bg: S + 'tower' + w, st: full, ms: 'position: absolute; left: -190px; top: calc(var(--d) * -.8); width: 836px; height: 470px; max-width: none', kx: '96px', ky: '258px', bx: '596px', by: '540px' },
    workshop: { bg: S + 'workshop' + w, st: full + '; transform: scaleX(-1)', ms: 'position: absolute; left: -330px; top: calc(-30px - var(--d) * .4); width: 760px; height: 428px; max-width: none', kx: '590px', ky: '290px', bx: '420px', by: '150px' },
    city: { bg: S + 'city' + w, st: full, ms: 'position: absolute; left: -330px; top: -20px; width: 860px; height: 484px; max-width: none', kx: '96px', ky: '258px', spr: 1 }, square: { bg: S + 'square' + w, st: full, ms: 'position: absolute; left: -260px; top: -10px; width: 860px; height: 484px; max-width: none', kx: '96px', ky: '258px', spr: 1 },
    finance: { bg: S + 'finance' + w, st: full, ms: 'position: absolute; left: -10px; top: -20px; width: 590px; height: 338px; max-width: none', kx: '96px', ky: '258px' }
  };
  /* разговоры на островах: приветствие, ответы [ответ ребёнка, реплика героя, эмоция героя, эмоция Арлана] */
  window.ORLE_TALK = {
    aya: ['Привет, {n}! В моём лесу живут *все чувства*. Как ты себя чувствуешь сегодня?', ['Мне сегодня хорошо', '*Здорово!* Поделишься, что тебя обрадовало?', 'joy', 'joy'], ['Мне немного грустно', 'Грустить — это *нормально*. Я побуду рядом.', 'love', 'support'], ['Расскажи про эмоции!', 'Для каждого чувства здесь есть *своя полянка*.', 'wow', 'surprise']],
    mira: ['Привет, {n}! Давай вместе придумаем *что-то невероятное*!', ['У меня уже есть идея!', '*Ух ты!* Скорее рисуй, пока не улетела.', 'joy', 'joy'], ['А с чего начать?', 'С вопроса: что вокруг можно сделать *удобнее*?', 'think', 'point'], ['Вдруг не получится?', '*Не спеши.* Хорошая идея может появиться не сразу.', 'love', 'support']],
    ali: ['Привет, {n}! Вместе у нас *всё получится*! Какая роль тебе ближе?', ['Я в команде!', '*Отлично!* Соберёмся на площади и распределим роли.', 'brave', 'joy'], ['Какая роль мне подойдёт?', 'Попробуй разные и выбери ту, что *по душе*.', 'think', 'support'], ['Хочу вести за собой', '*Смело!* Вести за собой значит идти рядом.', 'joy', 'surprise']],
    tay: ['Привет, {n}! У каждой загадки здесь *много решений*. Какую откроем первой?', ['Самую трудную!', '*Вот это смелость!* Возьмём её вместе.', 'brave', 'joy'], ['Мне немного страшно', 'Это *нормально*. Начнём с маленькой, я рядом.', 'love', 'support'], ['Ого, сколько их тут!', 'И это ещё не всё! За углом их *целая улица*.', 'wow', 'surprise']],
    dan: ['Привет, {n}! Давай научимся *планировать бюджет*! С чего начнём?', ['Хочу накопить на мечту', '*Прекрасная цель!* Разложим монеты по полочкам.', 'joy', 'joy'], ['Что такое бюджет?', 'Это *план*: сколько монет есть и на что они пойдут.', 'think', 'point'], ['Потрачу всё сразу!', 'Можно и так. А *что останется* на завтра?', 'wow', 'surprise']],
    batyr: ['Привет, {n}! Смастерим *что-то крутое*? Выбирай, с чего начнём.', ['Давай мастерить!', '*Вот это настрой!* Выбирай, что соберём первым.', 'joy', 'joy'], ['Я ещё не умею', 'Ничего! *Ошибки* — часть исследования.', 'love', 'support'], ['Построим ракету!', '*Ого!* Начнём с картонной модели.', 'wow', 'surprise']]
  };
})();
