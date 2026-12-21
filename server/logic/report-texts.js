'use strict';
// Тексты для отчётов. RU — основной язык; KK и EN — ЧЕРНОВИК перевода, требует проверки носителем.
// Каждое направление: name, what (как оно может проявляться), try (небольшие шаги на 30 дней по возрасту),
// family (совместная идея для семьи).

const T = (ru, kk, en) => ({ ru, kk, en });

const DIRS = {
  creativity: {
    name: T('Творчество и дизайн', 'Шығармашылық және дизайн', 'Creativity and design'),
    try: {
      young: T('Заведите «альбом идей»: раз в неделю ребёнок рисует или мастерит то, что придумал сам.', '«Идеялар альбомын» бастаңыз: аптасына бір рет бала өзі ойлап тапқан нәрсені салады немесе жасайды.', 'Start an "idea album": once a week the child draws or makes something they invented.'),
      teen: T('Сделать одну работу по своему замыслу (коллаж, постер, иллюстрацию) и показать её тому, кому доверяешь.', 'Өз ойыңмен бір жұмыс жаса (коллаж, постер, иллюстрация) және сенетін адамға көрсет.', 'Make one piece of your own design (collage, poster, illustration) and show it to someone you trust.'),
      older: T('Собрать мини-портфолио из 3 работ и попросить обратную связь у практикующего дизайнера или художника.', '3 жұмыстан шағын портфолио жинап, тәжірибелі дизайнерден не суретшіден пікір сұра.', 'Put together a mini portfolio of 3 pieces and ask a working designer or artist for feedback.'),
    },
    family: T('Семейная выставка: каждый приносит одну свою работу и рассказывает о ней.', 'Отбасылық көрме: әркім өз жұмысын әкеліп, ол туралы айтып береді.', 'Family exhibition: everyone brings one thing they made and tells its story.'),
  },
  music_stage: {
    name: T('Музыка, сцена и выступления', 'Музыка, сахна және өнер көрсету', 'Music, stage and performing'),
    try: {
      young: T('Домашний концерт или спектакль раз в две недели — ребёнок сам выбирает номер.', 'Екі аптада бір рет үй концерті не қойылым — нөмірді баланың өзі таңдайды.', 'A home concert or play every two weeks — the child chooses the act.'),
      teen: T('Попробовать одно пробное занятие (вокал, актёрское мастерство, танец) и записать впечатления.', 'Бір сынақ сабаққа бар (вокал, актерлік шеберлік, би) және әсеріңді жаз.', 'Try one trial class (singing, acting, dance) and write down how it felt.'),
      older: T('Записать короткое выступление или трек и показать его человеку из этой сферы.', 'Қысқа өнер көрсетуді не тректі жазып, осы саладағы адамға көрсет.', 'Record a short performance or track and show it to someone working in the field.'),
    },
    family: T('Семейный вечер талантов: у каждого свой номер, без оценок.', 'Отбасылық таланттар кеші: әркімнің өз нөмірі, бағасыз.', 'Family talent night: everyone has an act, no scores.'),
  },
  media: {
    name: T('Медиа, кино и видео', 'Медиа, кино және видео', 'Media, film and video'),
    try: {
      young: T('Снять вместе минутный фильм на телефон: ребёнок придумывает сюжет и выбирает кадры.', 'Телефонға бір минуттық фильм түсіріңіз: сюжетті бала ойлап, кадрларды өзі таңдайды.', 'Shoot a one-minute film on a phone together: the child invents the plot and picks the shots.'),
      teen: T('Снять и смонтировать короткий ролик на интересную тему (1–2 минуты).', 'Қызықты тақырыпта қысқа ролик түсіріп, монтажда (1–2 минут).', 'Shoot and edit a short video on a topic you care about (1–2 minutes).'),
      older: T('Сделать серию из 3 публикаций или роликов по одной теме и разобрать, что получилось.', 'Бір тақырыпта 3 жарияланым не роликтен серия жасап, нәтижесін талда.', 'Make a series of 3 posts or videos on one theme and review what worked.'),
    },
    family: T('Семейный фильм: интервью друг с другом «Каким я был в твоём возрасте».', 'Отбасылық фильм: бір-бірінен «Сенің жасыңда мен қандай едім» сұхбаты.', 'Family film: interview each other — "What I was like at your age".'),
  },
  storytelling: {
    name: T('Истории, чтение и сочинительство', 'Әңгімелер, оқу және шығарма жазу', 'Stories, reading and writing'),
    try: {
      young: T('Каждый вечер ребёнок продолжает общую историю на одно предложение — через месяц получится книга.', 'Бала әр кеш ортақ әңгімені бір сөйлеммен жалғастырады — бір айдан соң кітап болады.', 'Each evening the child adds one sentence to a shared story — in a month it becomes a book.'),
      teen: T('Написать рассказ или комикс и оформить его как маленькую книгу.', 'Әңгіме не комикс жазып, оны шағын кітап етіп безендір.', 'Write a story or comic and make it into a small book.'),
      older: T('Вести месяц короткий блог или дневник наблюдений по интересной теме.', 'Бір ай бойы қызықты тақырыпта қысқа блог не бақылау күнделігін жүргіз.', 'Keep a short blog or observation journal on a topic for a month.'),
    },
    family: T('Семейная книга историй: каждый записывает одну историю из своего детства.', 'Отбасылық әңгімелер кітабы: әркім балалық шағынан бір оқиғаны жазады.', 'Family story book: everyone writes down one story from their childhood.'),
  },
  tech: {
    name: T('Технологии и программирование', 'Технология және бағдарламалау', 'Technology and coding'),
    try: {
      young: T('Попробовать детскую среду программирования (например, Scratch) и сделать свою первую анимацию.', 'Балаларға арналған бағдарламалау ортасын (мысалы, Scratch) байқап, алғашқы анимация жаса.', 'Try a kids\' coding tool (such as Scratch) and make a first animation.'),
      teen: T('Сделать маленькую игру или бота по бесплатному уроку и показать друзьям.', 'Тегін сабақ бойынша шағын ойын не бот жасап, достарыңа көрсет.', 'Build a small game or bot from a free tutorial and show your friends.'),
      older: T('Довести до конца мини-проект (сайт, бот, приложение) и разобрать, какие навыки понадобились.', 'Шағын жобаны (сайт, бот, қосымша) соңына дейін жеткізіп, қандай дағды керек болғанын талда.', 'Finish a mini project (site, bot, app) and note which skills it took.'),
    },
    family: T('Придумать вместе игру: ребёнок — главный разработчик, родитель — тестировщик.', 'Бірге ойын ойлап табыңыз: бала — бас әзірлеуші, ата-ана — тестілеуші.', 'Invent a game together: the child is lead developer, the parent is the tester.'),
  },
  engineering: {
    name: T('Конструирование и инженерия', 'Құрастыру және инженерия', 'Building and engineering'),
    try: {
      young: T('Построить из подручных материалов модель «дома будущего» или машины.', 'Қолдағы заттардан «болашақ үйінің» не көліктің моделін құрастыр.', 'Build a model of a "future house" or a vehicle from household materials.'),
      teen: T('Собрать работающее устройство или модель по инструкции, потом улучшить её по-своему.', 'Нұсқаулық бойынша жұмыс істейтін құрылғы не модель құрастырып, кейін өзіңше жетілдір.', 'Build a working device or model from instructions, then improve it your own way.'),
      older: T('Найти одну реальную бытовую проблему и сделать прототип решения.', 'Бір нақты тұрмыстық мәселені тауып, шешімнің прототипін жаса.', 'Pick one real everyday problem and build a prototype solution.'),
    },
    family: T('Семейный «город будущего» из коробок и конструктора.', 'Қораптар мен конструктордан отбасылық «болашақ қаласы».', 'A family "city of the future" from boxes and building sets.'),
  },
  research: {
    name: T('Исследования и наука', 'Зерттеу және ғылым', 'Research and science'),
    try: {
      young: T('Раз в неделю — домашний опыт: ребёнок выдвигает догадку, вы вместе проверяете.', 'Аптасына бір рет — үй тәжірибесі: бала болжам айтады, бірге тексересіздер.', 'Once a week, a home experiment: the child makes a guess, you test it together.'),
      teen: T('Выбрать вопрос «почему…?» и за месяц найти ответ из трёх разных источников.', '«Неге…?» деген сұрақ таңдап, бір айда үш түрлі дереккөзден жауап тап.', 'Pick a "why…?" question and find an answer from three different sources within a month.'),
      older: T('Провести маленькое исследование: опрос, наблюдение или эксперимент, — и оформить выводы.', 'Шағын зерттеу жүргіз: сауалнама, бақылау не тәжірибе — қорытындыны рәсімде.', 'Run a small study — a survey, observation or experiment — and write up the findings.'),
    },
    family: T('Семейная научная лаборатория: один опыт в неделю с записью результатов.', 'Отбасылық ғылыми зертхана: аптасына бір тәжірибе, нәтижесі жазылады.', 'Family science lab: one experiment a week with the results written down.'),
  },
  nature: {
    name: T('Природа, животные, экология', 'Табиғат, жануарлар, экология', 'Nature, animals and ecology'),
    try: {
      young: T('Вести дневник наблюдений за растением или животным.', 'Өсімдікті не жануарды бақылау күнделігін жүргізу.', 'Keep an observation diary about a plant or an animal.'),
      teen: T('Сделать маленький экопроект: кормушку, сортировку дома, наблюдение за двором.', 'Шағын экожоба жаса: жемсауыт, үйде қоқысты сұрыптау, аулаға бақылау.', 'Do a small eco project: a bird feeder, sorting waste at home, observing your yard.'),
      older: T('Сходить волонтёром в приют, заповедник или экоинициативу и описать опыт.', 'Баспанаға, қорыққа не экобастамаға ерікті болып барып, тәжірибеңді сипатта.', 'Volunteer at a shelter, reserve or eco initiative and describe the experience.'),
    },
    family: T('Семейная вылазка на природу с заданием-исследованием.', 'Зерттеу тапсырмасы бар отбасылық табиғатқа шығу.', 'A family outing in nature with a small research task.'),
  },
  health_bio: {
    name: T('Медицина и биология', 'Медицина және биология', 'Medicine and biology'),
    try: {
      young: T('Читать вместе детскую энциклопедию о теле человека.', 'Адам денесі туралы балалар энциклопедиясын бірге оқу.', 'Read a children\'s encyclopedia about the human body together.'),
      teen: T('Посмотреть, как устроена работа врача или биолога: видео, книга, разговор.', 'Дәрігердің не биологтың жұмысы қалай екенін біл: видео, кітап, әңгіме.', 'Find out what a doctor\'s or biologist\'s work is like: a video, a book, a conversation.'),
      older: T('Поговорить с практикующим медиком или биологом о реальной работе и путях обучения.', 'Тәжірибелі дәрігермен не биологпен нақты жұмыс пен оқу жолдары туралы сөйлес.', 'Talk with a practising doctor or biologist about the real work and training paths.'),
    },
    family: T('Семейный проект «как работает наш организм»: опыты, книги, модель.', '«Ағзамыз қалай жұмыс істейді» отбасылық жобасы: тәжірибе, кітап, модель.', 'Family project "how our body works": experiments, books, a model.'),
  },
  sport: {
    name: T('Спорт и движение', 'Спорт және қозғалыс', 'Sport and movement'),
    try: {
      young: T('Предложить 2–3 вида активности на пробу — ребёнок выбирает, что продолжить.', 'Байқап көруге 2–3 белсенділік түрін ұсыныңыз — қайсысын жалғастыруды бала таңдайды.', 'Offer 2–3 activities to try — the child chooses which one to continue.'),
      teen: T('Поставить себе одну спортивную цель на месяц и отмечать прогресс.', 'Бір айға бір спорттық мақсат қойып, прогресті белгіле.', 'Set one sports goal for the month and track your progress.'),
      older: T('Попробовать новый вид спорта или роль (тренер-помощник, судья, организатор).', 'Жаңа спорт түрін не рөлді байқа (көмекші жаттықтырушы, төреші, ұйымдастырушы).', 'Try a new sport or role (assistant coach, referee, organiser).'),
    },
    family: T('Семейная спортивная игра раз в неделю, где правила придумывает ребёнок.', 'Аптасына бір рет ережесін бала ойлап табатын отбасылық спорт ойыны.', 'A weekly family sports game with rules invented by the child.'),
  },
  social: {
    name: T('Помощь людям и социальные проекты', 'Адамдарға көмек және әлеуметтік жобалар', 'Helping people and social projects'),
    try: {
      young: T('Выбрать вместе одно доброе дело и сделать его: помочь соседу, собрать вещи для приюта.', 'Бірге бір игі іс таңдап, оны орындаңыз: көршіге көмек, баспанаға зат жинау.', 'Choose one good deed together and do it: help a neighbour, collect things for a shelter.'),
      teen: T('Придумать и провести маленькую акцию помощи в классе или во дворе.', 'Сыныпта не аулада шағын көмек акциясын ойлап тауып, өткіз.', 'Plan and run a small helping action in your class or neighbourhood.'),
      older: T('Присоединиться к волонтёрской инициативе и взять на себя конкретную задачу.', 'Еріктілер бастамасына қосылып, нақты міндетті өз мойныңа ал.', 'Join a volunteer initiative and take on a specific task.'),
    },
    family: T('Семейное доброе дело месяца — выбираете вместе.', 'Айдың отбасылық игі ісі — бірге таңдайсыздар.', 'Family good deed of the month — chosen together.'),
  },
  communication: {
    name: T('Общение и выступления', 'Қарым-қатынас және сөз сөйлеу', 'Communication and public speaking'),
    try: {
      young: T('Ребёнок раз в неделю рассказывает семье о чём-то интересном — как маленький ведущий.', 'Бала аптасына бір рет отбасына қызықты нәрсе туралы айтады — кішкентай жүргізуші сияқты.', 'Once a week the child tells the family about something interesting, like a small presenter.'),
      teen: T('Подготовить короткое выступление на 2–3 минуты на любимую тему.', 'Сүйікті тақырыпқа 2–3 минуттық қысқа сөз дайында.', 'Prepare a short 2–3 minute talk on a favourite topic.'),
      older: T('Взять интервью у человека интересной профессии и оформить его.', 'Қызықты мамандық иесінен сұхбат алып, оны рәсімде.', 'Interview someone with an interesting job and write it up.'),
    },
    family: T('Семейный подкаст: один выпуск в неделю на тему, которую выбирает ребёнок.', 'Отбасылық подкаст: аптасына бір шығарылым, тақырыбын бала таңдайды.', 'Family podcast: one episode a week on a topic the child picks.'),
  },
  organizing: {
    name: T('Организация и лидерство', 'Ұйымдастыру және көшбасшылық', 'Organising and leadership'),
    try: {
      young: T('Доверить ребёнку организовать семейный выходной: план, игры, роли.', 'Отбасылық демалысты ұйымдастыруды балаға сеніп тапсырыңыз: жоспар, ойындар, рөлдер.', 'Let the child organise a family day off: the plan, games and roles.'),
      teen: T('Организовать небольшое событие для друзей или класса от идеи до итога.', 'Достарға не сыныпқа шағын іс-шараны идеядан нәтижеге дейін ұйымдастыр.', 'Organise a small event for friends or class, from idea to wrap-up.'),
      older: T('Взять роль координатора в командном проекте и потом разобрать, что сработало.', 'Командалық жобада үйлестіруші рөлін алып, кейін не жұмыс істегенін талда.', 'Take the coordinator role in a team project and review afterwards what worked.'),
    },
    family: T('Семейный совет раз в неделю, который ведёт ребёнок.', 'Аптасына бір рет бала жүргізетін отбасылық кеңес.', 'A weekly family council chaired by the child.'),
  },
  entrepreneurship: {
    name: T('Предпринимательство и свои проекты', 'Кәсіпкерлік және өз жобаларың', 'Entrepreneurship and own projects'),
    try: {
      young: T('Придумать «маленький бизнес» на день: ярмарка поделок, лимонад, услуга для семьи.', 'Бір күнге «шағын бизнес» ойлап табу: қолөнер жәрмеңкесі, лимонад, отбасына қызмет.', 'Invent a one-day "small business": a craft fair, lemonade, a service for the family.'),
      teen: T('Сделать мини-проект с понятным результатом и посчитать, что он потребовал.', 'Нақты нәтижесі бар шағын жоба жасап, оған не кеткенін есепте.', 'Do a mini project with a clear result and work out what it took.'),
      older: T('Проверить идею на 5 людях: кому она нужна и что они готовы за неё дать.', 'Идеяны 5 адамда тексер: кімге керек және олар оған не беруге дайын.', 'Test an idea on 5 people: who needs it and what would they give for it.'),
    },
    family: T('Семейный проект с бюджетом: ребёнок планирует, родитель — партнёр.', 'Бюджеті бар отбасылық жоба: бала жоспарлайды, ата-ана — серіктес.', 'A family project with a budget: the child plans, the parent is a partner.'),
  },
  education: {
    name: T('Обучение и наставничество', 'Оқыту және тәлімгерлік', 'Teaching and mentoring'),
    try: {
      young: T('Ребёнок учит взрослого тому, что умеет сам.', 'Бала ересекке өзі білетін нәрсені үйретеді.', 'The child teaches an adult something they can do.'),
      teen: T('Объяснить младшему или однокласснику тему, которая тебе хорошо даётся.', 'Өзіңе жақсы келетін тақырыпты кішіге не сыныптасқа түсіндір.', 'Explain a topic you are good at to a younger child or classmate.'),
      older: T('Провести мини-урок или мастер-класс для небольшой группы.', 'Шағын топқа мини-сабақ не шеберлік сабағын өткіз.', 'Run a mini lesson or workshop for a small group.'),
    },
    family: T('«Урок от ребёнка»: раз в неделю ребёнок учит семью чему-то новому.', '«Баладан сабақ»: аптасына бір рет бала отбасына жаңа нәрсе үйретеді.', '"Lesson by the child": once a week the child teaches the family something new.'),
  },
  languages: {
    name: T('Языки, история и культура', 'Тілдер, тарих және мәдениет', 'Languages, history and culture'),
    try: {
      young: T('Выучить вместе песню или игру на другом языке.', 'Басқа тілдегі әнді не ойынды бірге үйрену.', 'Learn a song or game in another language together.'),
      teen: T('Сделать мини-исследование о культуре или истории, которая интересна.', 'Қызықты мәдениет не тарих туралы шағын зерттеу жаса.', 'Do a mini study about a culture or period of history that interests you.'),
      older: T('Пообщаться с носителем языка или сделать перевод интересного текста.', 'Тіл иесімен сөйлес не қызықты мәтінді аудар.', 'Talk with a native speaker or translate a text you find interesting.'),
    },
    family: T('Семейная история: собрать рассказы старших родственников.', 'Отбасы тарихы: үлкен туыстардың әңгімелерін жинау.', 'Family history: collect stories from older relatives.'),
  },
  law_society: {
    name: T('Общество, право и управление', 'Қоғам, құқық және басқару', 'Society, law and public affairs'),
    try: {
      young: T('Обсудить вместе правила семьи и придумать одно новое правило вместе.', 'Отбасы ережелерін бірге талқылап, бір жаңа ереже ойлап табу.', 'Talk through family rules and create one new rule together.'),
      teen: T('Разобрать одну общественную проблему: в чём она, кто решает, что можно сделать.', 'Бір қоғамдық мәселені талда: ол неде, кім шешеді, не істеуге болады.', 'Unpack one social issue: what it is, who decides, what can be done.'),
      older: T('Сходить на открытое мероприятие (дебаты, модель ООН, школьное самоуправление).', 'Ашық іс-шараға бар (дебат, БҰҰ моделі, мектеп өзін-өзі басқаруы).', 'Attend an open event (debate, Model UN, student government).'),
    },
    family: T('Семейные дебаты на интересную тему — каждый защищает чужую позицию.', 'Қызықты тақырыпта отбасылық дебат — әркім өзгенің ұстанымын қорғайды.', 'Family debate on an interesting topic — everyone argues the other side.'),
  },
};

const STR = {
  curiosity: T('любознательность', 'білуге құмарлық', 'curiosity'),
  ideas: T('умение придумывать идеи', 'идея ойлап табу', 'coming up with ideas'),
  rapport: T('лёгкость в общении', 'қарым-қатынастағы жеңілдік', 'ease with people'),
  independence: T('самостоятельность', 'дербестік', 'independence'),
  care: T('забота о других', 'басқаларға қамқорлық', 'caring for others'),
  problem_solving: T('поиск решений', 'шешім іздеу', 'problem solving'),
  focus: T('умение сосредоточиться', 'зейін қоя білу', 'focus'),
  explaining: T('умение объяснять', 'түсіндіре білу', 'explaining things'),
  handcraft: T('работа руками', 'қолмен жұмыс', 'working with hands'),
  memory: T('интерес к знаниям', 'білімге қызығушылық', 'interest in knowledge'),
  organizing: T('организаторские способности', 'ұйымдастырушылық', 'organising'),
  storytelling: T('сочинительство', 'шығарма құрастыру', 'storytelling'),
  detail: T('внимание к деталям', 'ұсақ-түйекке мән беру', 'attention to detail'),
  persistence: T('настойчивость', 'табандылық', 'persistence'),
  initiative: T('инициативность', 'бастамашылдық', 'initiative'),
  responsibility: T('ответственность', 'жауапкершілік', 'responsibility'),
  asks_help: T('умение просить о помощи', 'көмек сұрай білу', 'asking for help'),
  openness: T('открытость новому', 'жаңаға ашықтық', 'openness to new things'),
  shares_feelings: T('умение делиться переживаниями', 'сезімімен бөлісе білу', 'sharing feelings'),
  negotiation: T('умение договариваться', 'келісе білу', 'negotiating'),
  voice: T('готовность высказать своё мнение', 'өз пікірін айтуға дайындық', 'speaking up'),
  listening: T('умение слушать', 'тыңдай білу', 'listening'),
  analysis: T('аналитическое мышление', 'аналитикалық ойлау', 'analytical thinking'),
  reflection: T('умение анализировать свой опыт', 'тәжірибесін талдай білу', 'reflecting on experience'),
  self_learning: T('самостоятельное обучение', 'өздігінен оқу', 'self-directed learning'),
  planning: T('планирование', 'жоспарлау', 'planning'),
  writing: T('письменная речь', 'жазбаша сөйлеу', 'writing'),
  visual: T('визуальное мышление', 'көрнекі ойлау', 'visual thinking'),
  flexibility: T('гибкость в решениях', 'шешімдегі икемділік', 'flexibility'),
};

const NEED = {
  peers: T('общение со сверстниками', 'құрдастарымен араласу', 'time with peers'),
  visible_result: T('видеть результат своих усилий', 'еңбегінің нәтижесін көру', 'seeing the result of effort'),
  recognition: T('признание усилий', 'еңбегін мойындау', 'recognition of effort'),
  family_time: T('больше совместного времени с семьёй', 'отбасымен көбірек бірге болу', 'more time together as a family'),
  own_time: T('время на собственные интересы', 'өз қызығушылығына уақыт', 'time for own interests'),
  safe_mistakes: T('право на ошибку без страха', 'қорықпай қателесу құқығы', 'the right to make mistakes safely'),
  confidence: T('поддержка уверенности в себе', 'өзіне сенімін қолдау', 'support for self-confidence'),
  time_to_adapt: T('время, чтобы освоиться в новом', 'жаңаға үйренуге уақыт', 'time to settle into new things'),
  express_feelings: T('помощь в выражении чувств', 'сезімін білдіруге көмек', 'help expressing feelings'),
  support: T('поддержка близких', 'жақындарының қолдауы', 'support from close people'),
  preparation: T('возможность подготовиться заранее', 'алдын ала дайындалу мүмкіндігі', 'a chance to prepare'),
  autonomy: T('больше самостоятельности и выбора', 'көбірек дербестік пен таңдау', 'more independence and choice'),
  no_comparison: T('отсутствие сравнения с другими', 'басқалармен салыстырмау', 'not being compared with others'),
  small_group: T('спокойная среда общения, небольшая группа', 'тыныш орта, шағын топ', 'a calm, small-group setting'),
  conflict_skills: T('поддержка в спорных ситуациях', 'дау жағдайларында қолдау', 'support in disagreements'),
  try_new: T('возможность пробовать новое', 'жаңаны байқап көру мүмкіндігі', 'chances to try new things'),
  rest: T('спокойствие и отдых', 'тыныштық пен демалыс', 'calm and rest'),
  support_ideas: T('поддержка его идей', 'идеяларын қолдау', 'support for their ideas'),
  be_heard: T('чтобы его больше слушали', 'оны көбірек тыңдау', 'being listened to more'),
  learn_interests: T('учиться тому, что интересно', 'қызықты нәрсені үйрену', 'learning what interests them'),
  first_step: T('помощь с первым шагом', 'алғашқы қадамға көмек', 'help with the first step'),
  goal_setting: T('помощь в постановке целей', 'мақсат қоюға көмек', 'help with setting goals'),
  gentle_feedback: T('бережная обратная связь', 'ұқыпты кері байланыс', 'gentle feedback'),
  privacy: T('личное пространство', 'жеке кеңістік', 'personal space'),
  be_yourself: T('возможность быть собой', 'өзі бола алу мүмкіндігі', 'being able to be yourself'),
  practical_skills: T('практические знания и навыки', 'практикалық білім мен дағды', 'practical knowledge and skills'),
  like_minded: T('единомышленники', 'пікірлестер', 'like-minded people'),
  mentor: T('наставник', 'тәлімгер', 'a mentor'),
  clarity: T('время понять, чего хочется', 'не қалайтынын түсінуге уақыт', 'time to work out what they want'),
  focus: T('помощь в выборе приоритета среди многих интересов', 'көп қызығушылық ішінен басымдық таңдауға көмек', 'help choosing a priority among many interests'),
  routine: T('помощь в регулярности и распорядке', 'тұрақтылық пен күн тәртібіне көмек', 'help with routine and regularity'),
  project_support: T('поддержка при реализации проекта', 'жобаны жүзеге асыруда қолдау', 'support carrying out a project'),
  education_choice: T('помощь в выборе образования', 'білім таңдауға көмек', 'help choosing education'),
};

const LEARN = {
  listening: T('когда рассказывают', 'айтып бергенде', 'by listening'),
  visual: T('через видео и картинки', 'видео мен суреттер арқылы', 'through videos and pictures'),
  hands_on: T('когда пробует сам', 'өзі байқап көргенде', 'by trying things out'),
  play: T('через игру', 'ойын арқылы', 'through play'),
  example: T('по примеру', 'үлгі бойынша', 'by example'),
  discussion: T('в обсуждении с другими', 'басқалармен талқылауда', 'by discussing with others'),
  reading: T('через книги', 'кітап арқылы', 'through books'),
};

const VAL = {
  family: T('семья', 'отбасы', 'family'), friendship: T('дружба', 'достық', 'friendship'), freedom: T('свобода выбора', 'таңдау еркіндігі', 'freedom'),
  self_realization: T('самореализация', 'өзін-өзі жүзеге асыру', 'self-realisation'), growth: T('развитие и знания', 'даму мен білім', 'growth and learning'),
  money: T('финансовая самостоятельность', 'қаржылық дербестік', 'financial independence'), recognition: T('признание', 'мойындалу', 'recognition'),
  help: T('помощь людям', 'адамдарға көмек', 'helping people'), creativity: T('творчество', 'шығармашылық', 'creativity'),
  travel: T('новые впечатления', 'жаңа әсерлер', 'new experiences'), stability: T('стабильность', 'тұрақтылық', 'stability'),
  impact: T('возможность влиять и создавать значимое', 'ықпал ету және маңызды нәрсе жасау', 'making an impact'),
  justice: T('честность и справедливость', 'адалдық пен әділдік', 'honesty and fairness'), reliability: T('надёжность', 'сенімділік', 'reliability'),
  harmony: T('внутреннее спокойствие', 'ішкі тыныштық', 'inner calm'),
};

const UI = {
  yn: { 1: T('нет', 'жоқ', 'no'), 2: T('скорее нет', 'көбіне жоқ', 'mostly no'), 3: T('иногда / отчасти', 'кейде / ішінара', 'sometimes / partly'), 4: T('скорее да', 'көбіне иә', 'mostly yes'), 5: T('да', 'иә', 'yes') },
  yourAnswer: T('ваш ответ', 'сіздің жауабыңыз', 'your answer'),
  // Названия разделов отчёта
  s1: T('Знакомство с ребёнком', 'Баламен танысу', 'Getting to know your child'),
  s2: T('Сильные стороны', 'Күшті жақтары', 'Strengths'),
  s3: T('Возможности развития', 'Даму мүмкіндіктері', 'Directions to explore'),
  s4: T('Потребности ребёнка', 'Баланың қажеттіліктері', 'What helps your child grow'),
  s5: T('Взгляд родителя', 'Ата-ананың көзқарасы', 'The parent\'s view'),
  s6: T('Что можно открыть вместе', 'Бірге не ашуға болады', 'What to discover together'),
  s7: T('Персональная траектория развития', 'Жеке даму бағыты', 'Personal development path'),
  s8: T('Главное послание семье', 'Отбасыға басты хат', 'A message to the family'),
  evidence: T('Основано на ответах на вопросы', 'Сұрақтарға берілген жауаптар негізінде', 'Based on answers to questions'),
  child_q: T('анкета ребёнка', 'бала сауалнамасы', 'child\'s questionnaire'),
  parent_q: T('анкета родителя', 'ата-ана сауалнамасы', 'parent\'s questionnaire'),
  disclaimer: T('Это образовательная диагностика, а не медицинское или психологическое заключение. Выводы — гипотезы для исследования, а не окончательная оценка личности. Методика авторская и пока не прошла научную валидацию.', 'Бұл білім беру диагностикасы, медициналық не психологиялық қорытынды емес. Тұжырымдар — тұлғаның түпкілікті бағасы емес, зерттеуге арналған болжамдар. Әдістеме авторлық және әзірге ғылыми тексеруден өтпеген.', 'This is an educational self-discovery tool, not a medical or psychological assessment. Findings are hypotheses to explore, not a final judgement of personality. The method is original and has not yet been scientifically validated.'),
  message: T('Ребёнку не нужно соответствовать чужим ожиданиям, чтобы иметь ценность. Важно дать ему возможность узнавать себя, пробовать новое и чувствовать поддержку близких.', 'Балаға құнды болу үшін біреудің үмітіне сай болудың қажеті жоқ. Оған өзін тануға, жаңаны байқауға және жақындарының қолдауын сезінуге мүмкіндік беру маңызды.', 'A child does not need to live up to anyone else\'s expectations to be valuable. What matters is giving them the chance to discover themselves, try new things and feel the support of the people close to them.'),
};

module.exports = { T, DIRS, STR, NEED, LEARN, VAL, UI };
