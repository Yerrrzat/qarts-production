'use strict';
// Сборка отчётов из находок анализа на выбранном языке (ru / kk / en).
// Отчёты: family (для родителя — без личных ответов ребёнка) и child (личный отчёт ребёнка).
const { T, DIRS, STR, NEED, LEARN, VAL, UI } = require('./report-texts');

const L = (obj, lang) => (obj ? obj[lang] || obj.ru : '');
const band = qId => (qId === 'child-7-10' ? 'young' : qId === 'child-11-14' ? 'teen' : 'older');
const nm = (dict, tag, lang) => L(dict[tag.split(':')[1]], lang);
const list = (arr, lang) => { const and = { ru: ' и ', kk: ' және ', en: ' and ' }[lang]; return arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(', ') + and + arr[arr.length - 1]; };

const P = {
  proudAction: T('Скажите ребёнку то, что вы написали в ответе на вопрос 24 — за что вы им гордитесь, без оценок и дипломов:', 'Балаңызға 24-сұраққа жазғаныңызды айтыңыз — оны бағаларсыз және дипломсыз немен мақтан тұтатыныңызды:', 'Tell your child what you wrote in answer to question 24 — what you are proud of them for, beyond grades and diplomas:'),
  changeFirst: T('С чего вы сами решили начать:', 'Өзіңіз неден бастауды шештіңіз:', 'Where you decided to start yourself:'),
  noData: T('Здесь пока недостаточно ответов, чтобы сделать вывод. Это нормально — можно вернуться к этой теме позже.', 'Мұнда қорытынды жасауға жауаптар әзірге жеткіліксіз. Бұл қалыпты — бұл тақырыпқа кейін оралуға болады.', 'There are not enough answers here to draw a conclusion yet. That is fine — you can come back to it later.'),
  dirsIntro: T('Эти направления повторяются в нескольких ответах ребёнка. Это не выбор профессии, а темы, которые стоит исследовать на практике.', 'Бұл бағыттар баланың бірнеше жауабында қайталанады. Бұл мамандық таңдау емес, тәжірибеде зерттеуге тұрарлық тақырыптар.', 'These directions come up in several of the child\'s answers. This is not a career choice — these are themes worth exploring in practice.'),
  tentative: T('Можно присмотреться (пока видно только в одном ответе):', 'Назар аударуға болады (әзірге тек бір жауапта көрінеді):', 'Worth a closer look (so far seen in only one answer):'),
  interestOnly: T('интерес выражен; практический опыт пока предстоит получить', 'қызығушылық айқын; практикалық тәжірибе әлі алда', 'interest is clear; hands-on experience is still to come'),
  interestAbility: T('интерес выражен, и ребёнок отмечает это среди того, что у него получается', 'қызығушылық айқын, және бала мұны өзіне келетін нәрселер қатарында атайды', 'interest is clear, and the child also lists it among things they do well'),
  interestExp: T('интерес подкреплён конкретным примером из опыта', 'қызығушылық тәжірибеден нақты мысалмен бекітілген', 'interest is backed by a concrete example from experience'),
  strConfirmed: T('Проявляются в нескольких ответах:', 'Бірнеше жауапта көрінеді:', 'Show up in several answers:'),
  strSelf: T('Ребёнок сам отмечает у себя:', 'Бала өзінде атап өтеді:', 'The child notes in themselves:'),
  strNote: T('Это не окончательная характеристика: способности раскрываются через опыт, и картина может меняться.', 'Бұл түпкілікті сипаттама емес: қабілеттер тәжірибе арқылы ашылады, сурет өзгеруі мүмкін.', 'This is not a final verdict: abilities unfold through experience, and the picture can change.'),
  needsIntro: T('Условия, которые, судя по ответам, помогут ребёнку развиваться:', 'Жауаптарға қарағанда, балаға дамуға көмектесетін жағдайлар:', 'Conditions that, judging by the answers, will help the child grow:'),
  learnLine: T('Как ребёнку интереснее узнавать новое:', 'Балаға жаңаны қалай білу қызықтырақ:', 'How your child likes to learn new things:'),
  valuesLine: T('Что для ребёнка особенно важно:', 'Бала үшін ерекше маңызды нәрсе:', 'What matters most to your child:'),
  overlapBoth: T('Интересы, которые замечаете и вы, и ребёнок:', 'Сіз де, бала да байқайтын қызығушылықтар:', 'Interests that both you and your child notice:'),
  overlapChild: T('Ребёнок называет, а в ваших ответах это пока не прозвучало — возможно, стоит расспросить:', 'Бала атайды, бірақ сіздің жауаптарыңызда бұл әлі айтылмады — сұрап көрген жөн шығар:', 'Your child mentions these, but they did not come up in your answers — worth asking about:'),
  overlapParent: T('Вы замечаете это в ребёнке, а сам он в анкете этого не выделил — интересно узнать, как он сам к этому относится:', 'Сіз мұны балада байқайсыз, ал бала сауалнамада бұны бөліп көрсетпеді — оның өзі қалай қарайтынын білу қызық:', 'You notice these in your child, but they did not highlight them — it may be interesting to hear how they see it:'),
  overlapNote: T('Совпадения определяются по темам в ответах на конкретные вопросы. Они не измеряют качество ваших отношений.', 'Сәйкестіктер нақты сұрақтарға берілген жауаптардағы тақырыптар бойынша анықталады. Олар қарым-қатынас сапасын өлшемейді.', 'Matches are based on themes in answers to specific questions. They do not measure the quality of your relationship.'),
  diffNote: T('В ваших ответах есть различия. Это не означает, что кто-то ошибается. Возможно, вы смотрите на одну ситуацию с разных сторон.', 'Жауаптарыңызда айырмашылықтар бар. Бұл біреудің қателескенін білдірмейді. Мүмкін, сіздер бір жағдайға әр тараптан қарайтын шығарсыздар.', 'There are differences in your answers. This does not mean anyone is wrong. Perhaps you are looking at the same situation from different sides.'),
  pillarsTitle: T('Ваши опоры', 'Сіздің тірегіңіз', 'Your strengths as a parent'),
  reflectTitle: T('Над чем можно подумать', 'Не туралы ойлануға болады', 'Things to reflect on'),
  pillarIntro: T('В этих ответах видны ваши опоры — на них можно опираться:', 'Бұл жауаптарда сіздің тіректеріңіз көрінеді — оларға сүйенуге болады:', 'These answers show your strengths — something to build on:'),
  reflectIntro: T('По вашим честным ответам, здесь бывает непросто. Это не оценка, а возможность остановиться и подумать:', 'Шынайы жауаптарыңызға қарағанда, мұнда оңай емес. Бұл баға емес, тоқтап ойлану мүмкіндігі:', 'Your honest answers suggest this can be hard. This is not a judgement, but a chance to pause and think:'),
  stepToday: T('Шаг, который вы сами назвали:', 'Өзіңіз атаған қадам:', 'The step you named yourself:'),
  childMessage: T('Ребёнок разрешил показать вам его слова — «что бы я хотел, чтобы взрослые поняли обо мне»:', 'Бала өз сөздерін сізге көрсетуге рұқсат берді — «ересектердің мен туралы нені түсінгенін қалаймын»:', 'Your child agreed to share these words with you — "what I want adults to understand about me":'),
  week: T('Неделя', 'Апта', 'Week'),
  days: T('дни', 'күндер', 'days'),
  explore: T('Исследовать направление', 'Бағытты зерттеу', 'Explore the direction'),
  talk: T('Вопросы для семейного разговора', 'Отбасылық әңгімеге сұрақтар', 'Questions for a family conversation'),
  together: T('Совместная идея', 'Бірлескен идея', 'A joint idea'),
  project: T('Небольшой проект и подведение итогов', 'Шағын жоба және қорытынды', 'A small project and wrap-up'),
  projectText: T('Выберите вместе одну идею из этого месяца и доведите её до маленького результата, который можно показать. В конце поговорите: что понравилось, что было трудно, что хочется попробовать дальше.', 'Осы айдағы бір идеяны бірге таңдап, көрсетуге болатын шағын нәтижеге жеткізіңіздер. Соңында сөйлесіңіздер: не ұнады, не қиын болды, ары қарай не байқағыңыз келеді.', 'Pick one idea from this month together and take it to a small result you can show. At the end, talk: what you enjoyed, what was hard, what you want to try next.'),
  freeExplore: T('Предложите ребёнку самому выбрать, что попробовать на этой неделе, — и просто будьте рядом.', 'Балаға осы аптада не байқап көретінін өзі таңдауды ұсыныңыз — жай ғана қасында болыңыз.', 'Let the child choose what to try this week — and simply be there.'),
  d30: T('Первые 30 дней', 'Алғашқы 30 күн', 'First 30 days'), d60: T('60 дней', '60 күн', '60 days'), d90: T('90 дней', '90 күн', '90 days'),
  d30t: T('Исследовать два интересных направления и пройти практические пробы:', 'Екі қызықты бағытты зерттеп, практикалық сынақтардан өту:', 'Explore two directions and do hands-on try-outs:'),
  d60t: T('Выбрать одно направление и создать небольшой проект.', 'Бір бағытты таңдап, шағын жоба жасау.', 'Choose one direction and create a small project.'),
  d90t: T('Представить результат, оценить полученный опыт и определить следующий шаг.', 'Нәтижені таныстырып, алған тәжірибені бағалап, келесі қадамды анықтау.', 'Present the result, reflect on the experience and decide the next step.'),
  youChoose: T('Какие шаги подходят, выбирает сам подросток.', 'Қай қадамдар лайық екенін жасөспірімнің өзі таңдайды.', 'The teenager decides which steps suit them.'),
  peersCare: T('Темы общения со сверстниками могут быть сейчас важны для ребёнка. Это не вывод о каких-либо проблемах — лишь повод бережно и спокойно спросить, как ему в компании ровесников, не настаивая на ответе.', 'Құрдастарымен араласу тақырыбы балаға қазір маңызды болуы мүмкін. Бұл қандай да бір мәселе туралы қорытынды емес — құрдастары арасында өзін қалай сезінетінін ұқыпты әрі асықпай, жауапты талап етпей сұрауға себеп қана.', 'Relationships with peers may matter a lot to your child right now. This is not a conclusion about any problem — just a reason to gently ask how things are with friends, without pressing for an answer.'),
  helpline: T('Если тебе сейчас тяжело или небезопасно, ты можешь бесплатно позвонить по номеру 150 — телефон доверия для детей и молодёжи в Казахстане, или 111 — по вопросам семьи и защиты прав детей. В опасной ситуации звони 112. Ты не один(одна).', 'Егер саған қазір қиын не қауіпті болса, 150 нөміріне тегін қоңырау шала аласың — Қазақстандағы балалар мен жастарға арналған сенім телефоны, немесе 111 — отбасы және бала құқықтарын қорғау мәселелері бойынша. Қауіпті жағдайда 112-ге қоңырау шал. Сен жалғыз емессің.', 'If things feel hard or unsafe right now, you can call 150 for free — Kazakhstan\'s helpline for children and young people — or 111 for family and child-protection issues. In danger, call 112. You are not alone.'),
};

const CMP = {
  autonomy: { diff: T('Вы отмечаете, что даёте ребёнку право на своё мнение, а ребёнку хочется ещё больше возможности решать самому. Попробуйте узнать, в каких именно ситуациях ему хотелось бы выбирать.', 'Сіз балаға өз пікірін айтуға құқық беретініңізді атайсыз, ал бала өзі шешуге көбірек мүмкіндік қалайды. Ол нақты қандай жағдайларда таңдағысы келетінін біліп көріңіз.', 'You note that you let your child have their own opinion, while your child would like even more chances to decide. Try to find out in which situations they would like to choose.'), topic: T('Ребёнку хочется больше самостоятельности и выбора. Это хорошая тема для спокойного разговора: какие небольшие решения можно доверить ему уже сейчас?', 'Бала көбірек дербестік пен таңдауды қалайды. Бұл асықпай сөйлесуге жақсы тақырып: қандай шағын шешімдерді оған қазірдің өзінде сеніп тапсыруға болады?', 'Your child would like more independence and choice. A good topic for a calm conversation: which small decisions could be theirs already?') },
  mistakes: { diff: T('Вы отмечаете, что умеете признавать свою неправоту, а ребёнку важно знать, что ошибаться не страшно. Попробуйте рассказать ему о своей ошибке и о том, чему она вас научила.', 'Сіз қателігіңізді мойындай алатыныңызды атайсыз, ал балаға қателесу қорқынышты емес екенін білу маңызды. Оған өз қателігіңіз және одан не үйренгеніңіз туралы айтып көріңіз.', 'You note that you can admit when you are wrong, and your child needs to know that mistakes are safe. Try telling them about a mistake of yours and what it taught you.'), topic: T('Для ребёнка важно право на ошибку без страха. Подумайте вместе, как в семье можно говорить об ошибках так, чтобы после них хотелось пробовать снова.', 'Балаға қорықпай қателесу құқығы маңызды. Отбасында қателіктер туралы қайта байқағың келетіндей етіп қалай сөйлесуге болатынын бірге ойлаңыздар.', 'The right to make mistakes without fear matters to your child. Think together about how your family can talk about mistakes so that trying again feels possible.') },
  comparison: { diff: T('Вы отмечаете, что редко сравниваете ребёнка с другими, а для него это всё равно чувствительная тема — возможно, сравнение приходит из школы или от сверстников. Спросите, где он это ощущает.', 'Сіз баланы басқалармен сирек салыстыратыныңызды атайсыз, бірақ ол үшін бұл бәрібір нәзік тақырып — мүмкін, салыстыру мектептен не құрдастардан келетін шығар. Мұны қайда сезінетінін сұраңыз.', 'You note that you rarely compare your child with others, yet it is still a sensitive topic for them — perhaps it comes from school or peers. Ask where they feel it.'), topic: T('Ребёнку помогает, когда его не сравнивают с другими. Попробуйте замечать его прогресс относительно него самого.', 'Балаға оны басқалармен салыстырмағанда көмектеседі. Оның өзімен салыстырғандағы ілгерілеуін байқап көріңіз.', 'It helps your child not to be compared with others. Try noticing their progress against themselves.') },
  heard: { diff: T('Вы стараетесь сначала понять чувства ребёнка, а ему хочется, чтобы его слушали ещё больше. Попробуйте один разговор в неделю, где вы только слушаете и задаёте вопросы.', 'Сіз алдымен баланың сезімін түсінуге тырысасыз, ал ол оны тағы көбірек тыңдағанын қалайды. Аптасына бір рет тек тыңдап, сұрақ қоятын әңгіме жасап көріңіз.', 'You try to understand your child\'s feelings first, and they would like to be listened to even more. Try one conversation a week where you only listen and ask questions.'), topic: T('Ребёнку важно, чтобы его слушали и поддерживали. Попробуйте узнать, что именно ребёнок имеет в виду.', 'Балаға оны тыңдап, қолдағаны маңызды. Бала нені меңзейтінін біліп көріңіз.', 'It matters to your child to be listened to and supported. Try to find out what exactly they mean.') },
  family_time: { topic: T('Ребёнок отмечает, что ему важно больше времени с семьёй. Договоритесь об одном регулярном времени, которое принадлежит только вам двоим.', 'Бала отбасымен көбірек уақыт өткізу маңызды екенін атайды. Тек екеуіңізге тиесілі бір тұрақты уақыт туралы келісіңіздер.', 'Your child says more family time matters to them. Agree on one regular time that belongs just to the two of you.') },
  expectations: { match: T('И вы, и ребёнок замечаете, что ожидания взрослых иногда давят. Это хороший повод обсудить, какие ожидания действительно важны, а от каких можно отказаться.', 'Ересектердің күтуі кейде қысым жасайтынын сіз де, бала да байқайсыздар. Қандай күтулер шынымен маңызды, ал қайсысынан бас тартуға болатынын талқылауға жақсы себеп.', 'Both you and your child notice that adults\' expectations sometimes weigh on them. A good reason to talk about which expectations really matter and which can be let go.'), diff: T('Ребёнок называет высокие ожидания взрослых тем, что заставляет его сомневаться в себе. Возможно, эти ожидания исходят не только из семьи — спросите, чьи ожидания он чувствует сильнее всего.', 'Бала ересектердің жоғары күтуін өзіне күмәндандыратын нәрсе деп атайды. Мүмкін, бұл күтулер тек отбасынан ғана емес — кімнің күтуін қатты сезінетінін сұраңыз.', 'Your child names adults\' high expectations as something that makes them doubt themselves. They may not come only from the family — ask whose expectations they feel most.') },
  on_your_side: { diff: T('Вы считаете, что подросток чувствует вашу поддержку, а он отмечает, что ему не хватает поддержки и понимания. Попробуйте спросить: «Как я могу поддержать тебя так, чтобы ты это почувствовал?»', 'Сіз жасөспірім сіздің қолдауыңызды сезінеді деп санайсыз, ал ол қолдау мен түсіністік жетіспейтінін атайды. «Мен сені қалай қолдасам, сен оны сезінесің?» деп сұрап көріңіз.', 'You believe your teen feels your support, while they say they lack support and understanding. Try asking: "How can I support you in a way you can feel?"') },
  privacy: { match: T('Подростку важно личное пространство, и вы отмечаете, что уважаете его границы. Это сильная сторона ваших отношений.', 'Жасөспірімге жеке кеңістік маңызды, ал сіз оның шекарасын құрметтейтініңізді атайсыз. Бұл қарым-қатынасыңыздың күшті жағы.', 'Personal space matters to your teen, and you say you respect their boundaries. This is a strength of your relationship.'), topic: T('Подростку важно личное пространство. Обсудите вместе, где проходят границы приватности и безопасности, — так, чтобы правила были понятны обоим.', 'Жасөспірімге жеке кеңістік маңызды. Құпиялылық пен қауіпсіздік шекарасы қайда екенін екеуіңізге түсінікті болатындай бірге талқылаңыздар.', 'Personal space matters to your teen. Talk together about where privacy and safety boundaries lie, so the rules are clear to both of you.') },
  feedback: { topic: T('Ребёнок тяжело переживает критику. Попробуйте говорить о поступке, а не о личности, и начинать с того, что уже получилось.', 'Бала сынды қатты уайымдайды. Тұлға туралы емес, әрекет туралы айтып, бұрыннан жақсы шыққан нәрседен бастап көріңіз.', 'Your child takes criticism hard. Try speaking about the action rather than the person, and start with what already went well.'), diff: T('Вы отмечаете, что редко критикуете ребёнка, но замечания всё равно даются ему тяжело. Возможно, дело в форме или в ситуации — спросите, какая обратная связь ему помогает.', 'Сіз баланы сирек сынайтыныңызды атайсыз, бірақ ескертулер оған бәрібір ауыр тиеді. Мүмкін, мәселе түрінде не жағдайда шығар — оған қандай кері байланыс көмектесетінін сұраңыз.', 'You note that you rarely criticise your child, but remarks are still hard for them. It may be the form or the situation — ask what kind of feedback helps them.') },
  peers_care: { topic: P.peersCare },
  future_choice: { diff: T('Вы отмечаете готовность принять самостоятельный выбор подростка, а он называет мнение родителей или страх ошибиться среди того, что сильно влияет на его выбор. Скажите ему об этой готовности прямо — возможно, он этого пока не слышал.', 'Сіз жасөспірімнің өз таңдауын қабылдауға дайын екеніңізді атайсыз, ал ол ата-ана пікірін не қателесу қорқынышын таңдауына қатты әсер ететін нәрсе деп атайды. Бұл дайындығыңызды оған тура айтыңыз — мүмкін, ол мұны әлі естімеген.', 'You say you are ready to accept your teen\'s own choice, while they name parents\' opinion or fear of a wrong choice as strong influences. Tell them about your readiness directly — they may not have heard it yet.'), topic: T('Мнение родителей и страх ошибиться заметно влияют на то, как подросток думает о будущем. Обсудите будущее как совместный поиск возможностей, где последнее слово — за ним.', 'Ата-ана пікірі мен қателесу қорқынышы жасөспірімнің болашақ туралы ойына едәуір әсер етеді. Болашақты соңғы сөз оныкі болатын бірлескен мүмкіндік іздеу ретінде талқылаңыздар.', 'Parents\' opinion and fear of mistakes clearly shape how your teen thinks about the future. Discuss the future as a joint search for options, with the final word being theirs.') },
  trust: { match: T('Подросток считает себя самостоятельным в решениях, и вы доверяете его способности справляться. Это хорошая основа для партнёрства.', 'Жасөспірім өзін шешімдерде дербес санайды, ал сіз оның өз бетімен күресе алатынына сенесіз. Бұл серіктестікке жақсы негіз.', 'Your teen sees themselves as independent in decisions, and you trust their ability to cope. A good basis for partnership.'), diff: T('Подросток считает себя самостоятельным, а вам пока сложнее довериться. Возможно, стоит договориться о нескольких сферах, где решения полностью за ним.', 'Жасөспірім өзін дербес санайды, ал сізге әлі сену қиынырақ. Шешімдері толығымен оныкі болатын бірнеше сала туралы келіскен жөн шығар.', 'Your teen sees themselves as independent, while it is still harder for you to trust. Consider agreeing on a few areas where decisions are fully theirs.') },
  autonomy_teen: { diff: T('Вы доверяете самостоятельности подростка, а ему хочется ещё больше свободы решений. Спросите, в каких вопросах он хотел бы решать сам.', 'Сіз жасөспірімнің дербестігіне сенесіз, ал ол шешім қабылдауда тағы көбірек еркіндік қалайды. Қандай мәселелерді өзі шешкісі келетінін сұраңыз.', 'You trust your teen\'s independence, and they would like even more freedom to decide. Ask which questions they would like to decide themselves.') },
  family_resource: { match: T('Подросток называет родителей или близких среди тех, к кому может обратиться за поддержкой. Это важная опора.', 'Жасөспірім ата-анасын не жақындарын қолдау сұрай алатын адамдар қатарында атайды. Бұл маңызды тірек.', 'Your teen names parents or close relatives among those they can turn to. This is an important support.') },
  money_talk: { topic: T('Финансовые вопросы влияют на то, как подросток думает о своём будущем. Спокойный, честный разговор о возможностях семьи и вариантах образования может снять часть тревоги.', 'Қаржы мәселелері жасөспірімнің болашағы туралы ойына әсер етеді. Отбасының мүмкіндіктері мен білім нұсқалары туралы сабырлы, адал әңгіме алаңдаудың бір бөлігін басуы мүмкін.', 'Money matters affect how your teen thinks about the future. A calm, honest talk about the family\'s options and education paths can ease some of the worry.') },
  listen_advice: {
    topic: T('Ребёнку важно, чтобы его больше слушали, а вы отмечаете, что в важном разговоре часто сразу переходите к советам. Попробуйте в следующий раз дослушать до конца и спросить: «Тебе сейчас нужен совет или просто чтобы я послушал(а)?»', 'Балаға оны көбірек тыңдағаны маңызды, ал сіз маңызды әңгімеде жиі бірден кеңеске көшетініңізді атайсыз. Келесі жолы соңына дейін тыңдап, «Саған қазір кеңес керек пе, әлде жай тыңдағаным керек пе?» деп сұрап көріңіз.', 'Your child wants to be listened to more, and you note that in important conversations you often move straight to advice. Next time, try listening to the end and asking: "Do you need advice right now, or just for me to listen?"'),
    diff: T('Вы стараетесь дослушивать ребёнка, а ему всё равно хочется, чтобы его слушали больше. Возможно, дело в том, как часто случаются такие разговоры. Спросите, когда ему удобнее всего говорить с вами.', 'Сіз баланы соңына дейін тыңдауға тырысасыз, бірақ ол бәрібір көбірек тыңдағанын қалайды. Мүмкін, мәселе мұндай әңгімелердің жиілігінде шығар. Онымен сөйлесу оған қашан ыңғайлы екенін сұраңыз.', 'You try to hear your child out, yet they still want to be listened to more. Perhaps it is about how often such talks happen. Ask when it is easiest for them to talk with you.'),
  },
  choice: { topic: T('Ребёнку хочется больше выбирать самому, а выбор занятий у вас — частая тема разногласий или решение чаще принимаете вы. Попробуйте один месяц: ребёнок сам выбирает одно занятие из нескольких вариантов, а вы помогаете его попробовать.', 'Бала көбірек өзі таңдағысы келеді, ал сізде сабақ таңдау жиі келіспеушілік тақырыбы немесе шешімді көбіне сіз қабылдайсыз. Бір ай байқап көріңіз: бала бірнеше нұсқадан бір істі өзі таңдайды, ал сіз оны байқауға көмектесесіз.', 'Your child wants to choose more, while choosing activities is often a point of disagreement or a decision you usually make. Try this for a month: your child picks one activity from a few options, and you help them try it.') },
  feelings_talk: { topic: T('Ребёнку бывает трудно объяснить, что он чувствует, а когда он закрывается, вы стараетесь сразу поговорить. Иногда помогает не разговор, а совместное дело рядом — прогулка, рисование, готовка: слова приходят позже.', 'Балаға не сезінетінін түсіндіру кейде қиын, ал ол тұйықталғанда сіз бірден сөйлесуге тырысасыз. Кейде әңгіме емес, қатар жасалатын ортақ іс көмектеседі — серуен, сурет салу, тамақ дайындау: сөз кейінірек келеді.', 'Your child sometimes finds it hard to explain their feelings, and when they withdraw you try to talk straight away. Sometimes a shared activity side by side helps more than a talk — a walk, drawing, cooking: the words come later.') },
  failure_view: {
    match: T('Вы и ребёнок похоже описываете, как он ведёт себя, когда что-то не получается. Это хороший знак: вы замечаете его настоящие реакции.', 'Бір нәрсе шықпағанда оның қалай әрекет ететінін сіз де, бала да ұқсас сипаттайсыздар. Бұл жақсы белгі: сіз оның шынайы реакцияларын байқайсыз.', 'You and your child describe in a similar way how they react when something does not work out. A good sign: you notice their real reactions.'),
    diff: T('Вы и ребёнок по-разному описываете, что он делает, когда что-то не получается. Это не значит, что кто-то ошибается — возможно, дома и вне дома он ведёт себя по-разному. Спросите его, как это происходит у него внутри.', 'Бір нәрсе шықпағанда не істейтінін сіз бен бала әртүрлі сипаттайсыздар. Бұл біреудің қателескенін білдірмейді — мүмкін, ол үйде және үйден тыс жерде әртүрлі әрекет ететін шығар. Оның ішінде мұның қалай өтетінін сұраңыз.', 'You and your child describe differently what they do when something does not work out. That does not mean anyone is wrong — perhaps they act differently at home and elsewhere. Ask them how it feels on the inside.'),
  },
  disagree: { topic: T('Подростку важна свобода решений, а в спорах вы иногда настаиваете на своём. Договоритесь о нескольких вопросах, где последнее слово — за ним, и о тех, где оно пока за вами, и объясните почему.', 'Жасөспірімге шешім еркіндігі маңызды, ал дауда сіз кейде өз дегеніңізде тұрасыз. Соңғы сөз оныкі болатын бірнеше мәселе және әзірге сіздікі болатын мәселелер туралы келісіп, себебін түсіндіріңіз.', 'Freedom to decide matters to your teen, while in disagreements you sometimes insist on your view. Agree on a few questions where the final word is theirs, and those where it is still yours — and explain why.') },
  parent_role: { topic: T('Среди ролей, которые вы хотите играть, есть «человек, который принимает решения за него», а подростку важна самостоятельность. Обсудите, в каких решениях ему нужен советник, а в каких — опора, которая доверяет.', 'Сіз атқарғыңыз келетін рөлдер арасында «оның орнына шешім қабылдайтын адам» бар, ал жасөспірімге дербестік маңызды. Қандай шешімдерде оған кеңесші, ал қайсысында сенетін тірек керек екенін талқылаңыздар.', 'Among the roles you want to play is "someone who decides for them", while independence matters to your teen. Talk about which decisions call for an adviser and which for a support who trusts them.') },
  who_to_ask: { topic: T('Подростку не хватает человека, к которому можно обратиться за советом. Помогите найти наставника или взрослого из интересной ему сферы.', 'Жасөспірімге кеңес сұрайтын адам жетіспейді. Оған қызықты саладан тәлімгер не ересек адам табуға көмектесіңіз.', 'Your teen lacks someone to turn to for advice. Help them find a mentor or an adult from a field they are curious about.') },
};

const TRY = {
  project: T('собственный проект', 'өз жобасы', 'an own project'), internship: T('стажировку', 'тағылымдама', 'an internship'), team: T('работу в команде профессионалов', 'кәсіпқойлар командасында жұмыс', 'working in a team of professionals'),
  research: T('участие в исследовании', 'зерттеуге қатысу', 'taking part in research'), creative: T('творческий продукт', 'шығармашылық өнім', 'a creative product'), event: T('организацию мероприятия', 'іс-шара ұйымдастыру', 'organising an event'),
  business: T('предпринимательство', 'кәсіпкерлік', 'entrepreneurship'), civic: T('общественную инициативу', 'қоғамдық бастама', 'a community initiative'), teach: T('преподавание или наставничество', 'сабақ беру не тәлімгерлік', 'teaching or mentoring'),
};

const TALK = {
  young: [T('Что сегодня было самым интересным?', 'Бүгін ең қызықты не болды?', 'What was the most interesting thing today?'), T('Если бы ты мог(ла) научиться любому волшебству, что бы выбрал(а)?', 'Кез келген сиқырды үйрене алсаң, қайсысын таңдар едің?', 'If you could learn any magic, what would you choose?'), T('Что тебе хотелось бы, чтобы мы делали вместе чаще?', 'Бірге жиірек не істегенімізді қалайсың?', 'What would you like us to do together more often?')],
  teen: [T('Чем ты гордишься в последнее время, даже если это кажется мелочью?', 'Соңғы кезде немен мақтанасың, тіпті ұсақ-түйек болып көрінсе де?', 'What have you been proud of lately, even if it seems small?'), T('Что тебе хотелось бы попробовать, если бы не было страха ошибиться?', 'Қателесуден қорқу болмаса, нені байқап көргің келер еді?', 'What would you try if there was no fear of getting it wrong?'), T('Как я могу помогать тебе так, чтобы это действительно помогало?', 'Саған шынымен көмектесетіндей қалай көмектесе аламын?', 'How can I help you in a way that actually helps?')],
  older: [T('Какой ты видишь свою жизнь через пять лет — без оглядки на мнение других?', 'Басқалардың пікіріне қарамай, бес жылдан кейінгі өміріңді қалай көресің?', 'How do you see your life in five years, regardless of what others think?'), T('Какое решение тебе хотелось бы принять самому(самой)?', 'Қандай шешімді өзің қабылдағың келеді?', 'Which decision would you like to make yourself?'), T('Чем я могу быть полезен(полезна) тебе как советник, а не как контролёр?', 'Бақылаушы емес, кеңесші ретінде саған қалай пайдалы бола аламын?', 'How can I be useful to you as an adviser rather than a controller?')],
};

const NEED_ACTION = {
  autonomy: T('Дайте ребёнку одно новое решение в неделю — что приготовить, куда пойти, как провести вечер.', 'Балаға аптасына бір жаңа шешім беріңіз — не дайындау, қайда бару, кешті қалай өткізу.', 'Give your child one new decision a week — what to cook, where to go, how to spend the evening.'),
  safe_mistakes: T('Расскажите друг другу о своих ошибках за неделю и о том, чему они научили.', 'Аптадағы қателіктеріңіз және олардың не үйреткені туралы бір-біріңізге айтыңыздар.', 'Share your mistakes of the week with each other and what they taught you.'),
  try_new: T('Каждую неделю пробуйте вместе что-то, что никто из вас раньше не делал.', 'Әр апта бұрын ешқайсыңыз істемеген нәрсені бірге байқап көріңіздер.', 'Each week, try together something neither of you has done before.'),
  be_heard: T('Один вечер в неделю — «время ребёнка»: он выбирает тему, вы слушаете без советов.', 'Аптасына бір кеш — «баланың уақыты»: тақырыпты ол таңдайды, сіз кеңессіз тыңдайсыз.', 'One evening a week is "your child\'s time": they choose the topic, you listen without advice.'),
  family_time: T('Договоритесь о регулярном времени вдвоём — без телефонов и дел.', 'Екеуіңіз ғана болатын тұрақты уақыт туралы келісіңіздер — телефонсыз, іссіз.', 'Agree on regular time for just the two of you — no phones, no chores.'),
  confidence: T('Отмечайте вслух усилия ребёнка, а не только результат.', 'Нәтижені ғана емес, баланың еңбегін дауыстап атап өтіңіз.', 'Notice your child\'s effort out loud, not just the result.'),
  support: T('Спросите ребёнка, какая поддержка ему сейчас нужнее всего, и попробуйте именно её.', 'Балаға қазір қандай қолдау көбірек керек екенін сұрап, дәл соны байқап көріңіз.', 'Ask your child what support they need most right now, and try exactly that.'),
  mentor: T('Найдите вместе взрослого из интересной ребёнку сферы и договоритесь о встрече или разговоре.', 'Балаға қызықты саладан ересек адамды бірге тауып, кездесу не әңгіме туралы келісіңіздер.', 'Find together an adult from a field your child is curious about and arrange a meeting or a call.'),
  own_time: T('Защитите в расписании ребёнка время, которое он тратит только на свои интересы.', 'Баланың кестесінде тек өз қызығушылығына жұмсайтын уақытты сақтаңыз.', 'Protect time in your child\'s schedule that is only for their own interests.'),
};

function evid(lang, childQ = [], parentQ = []) {
  const parts = [];
  childQ = [...new Set(childQ)]; parentQ = [...new Set(parentQ)];
  if (childQ.length) parts.push(`${L(UI.child_q, lang)}: ${childQ.join(', ')}`);
  if (parentQ.length) parts.push(`${L(UI.parent_q, lang)}: ${parentQ.join(', ')}`);
  return parts.length ? `${L(UI.evidence, lang)} — ${parts.join('; ')}` : '';
}

// Собирает семейный отчёт (видит родитель). Не содержит личных ответов ребёнка.
function familyReport(f, ctx) {
  const lang = ctx.lang || 'ru', b = band(f.qId);
  const sec = [];
  const item = (text, childQ, parentQ) => ({ text, evidence: evid(lang, childQ, parentQ) });

  // 1. Знакомство
  const s1 = [];
  const topDirs = f.directions.confirmed.filter(d => DIRS[d.tag.slice(4)]).slice(0, 3);
  if (topDirs.length) s1.push(item(`${{ ru: 'Чаще всего в ответах ребёнка звучат темы', kk: 'Бала жауаптарында жиі кездесетін тақырыптар', en: 'The themes that come up most in your child\'s answers' }[lang]}: ${list(topDirs.map(d => L(DIRS[d.tag.slice(4)].name, lang).toLowerCase()), lang)}.`, [...new Set(topDirs.flatMap(d => d.sources))]));
  if (f.learn.length) s1.push(item(`${L(P.learnLine, lang)} ${list(f.learn.slice(0, 2).map(t => nm(LEARN, t.tag, lang)), lang)}.`, [...new Set(f.learn.slice(0, 2).flatMap(t => t.sources))]));
  if (f.values.length) s1.push(item(`${L(P.valuesLine, lang)} ${list(f.values.slice(0, 4).map(t => nm(VAL, t.tag, lang)), lang)}.`, [...new Set(f.values.slice(0, 4).flatMap(t => t.sources))]));
  const tried = f.tryout.slice(0, 3);
  if (tried.length) s1.push(item(`${{ ru: 'Что подросток хотел бы попробовать на практике:', kk: 'Жасөспірім тәжірибеде нені байқап көргісі келеді:', en: 'What your teen would like to try in practice:' }[lang]} ${list(tried.map(t => L(TRY[t.tag.slice(4)], lang)).filter(Boolean), lang)}.`, tried.flatMap(t => t.sources)));
  sec.push({ id: 's1', title: L(UI.s1, lang), items: s1.length ? s1 : [item(L(P.noData, lang))] });

  // 2. Сильные стороны
  const conf = f.strengths.filter(s => s.sources.length >= 2).slice(0, 5);
  const self = f.strengths.filter(s => s.sources.length < 2).slice(0, 5);
  const s2 = [];
  if (conf.length) s2.push(item(`${L(P.strConfirmed, lang)} ${list(conf.map(s => nm(STR, s.tag, lang)), lang)}.`, [...new Set(conf.flatMap(s => s.sources))]));
  if (self.length) s2.push(item(`${L(P.strSelf, lang)} ${list(self.map(s => nm(STR, s.tag, lang)), lang)}.`, [...new Set(self.flatMap(s => s.sources))]));
  s2.push(item(L(P.strNote, lang)));
  sec.push({ id: 's2', title: L(UI.s2, lang), items: s2 });

  // 3. Возможности развития
  const s3 = [];
  if (f.directions.confirmed.length) {
    s3.push(item(L(P.dirsIntro, lang)));
    for (const d of f.directions.confirmed.slice(0, 5)) {
      const key = d.tag.slice(4); if (!DIRS[key]) continue;
      let note = '';
      const ab = f.ability[key];
      if (ab) note = ab.experience.length ? L(P.interestExp, lang) : ab.ability.length ? L(P.interestAbility, lang) : L(P.interestOnly, lang);
      s3.push({ ...item(`${L(DIRS[key].name, lang)}${note ? ' — ' + note : ''}.`, d.sources), dir: key });
    }
  }
  if (f.directions.tentative.length) s3.push(item(`${L(P.tentative, lang)} ${list(f.directions.tentative.filter(d => DIRS[d.tag.slice(4)]).map(d => L(DIRS[d.tag.slice(4)].name, lang).toLowerCase()), lang)}.`, [...new Set(f.directions.tentative.flatMap(d => d.sources))]));
  sec.push({ id: 's3', title: L(UI.s3, lang), items: s3.length ? s3 : [item(L(P.noData, lang))] });

  // 4. Потребности
  const needs = f.needs.filter(n => NEED[n.tag.slice(5)]).slice(0, 5);
  const s4 = needs.length ? [item(L(P.needsIntro, lang)), ...needs.map(n => item(cap(nm(NEED, n.tag, lang)) + (n.sources.length >= 2 ? '' : ` (${{ ru: 'ребёнок отметил', kk: 'бала белгіледі', en: 'the child marked this' }[lang]})`) + '.', n.sources))] : [item(L(P.noData, lang))];
  sec.push({ id: 's4', title: L(UI.s4, lang), items: s4 });

  // 5. Взгляд родителя
  const s5 = [];
  const dn = t => (L(DIRS[t.slice(4)]?.name, lang) || '').toLowerCase();
  const pdSrc = t => f.parentDirs.find(x => x.tag === t)?.sources || [];
  const cdSrc = t => [...f.directions.confirmed, ...f.directions.tentative].find(x => x.tag === t)?.sources || [];
  if (f.overlap.both.length) s5.push(item(`${L(P.overlapBoth, lang)} ${list(f.overlap.both.map(dn), lang)}.`, [...new Set(f.overlap.both.flatMap(cdSrc))], [...new Set(f.overlap.both.flatMap(pdSrc))]));
  if (f.overlap.childOnly.length) s5.push(item(`${L(P.overlapChild, lang)} ${list(f.overlap.childOnly.map(dn), lang)}.`, [...new Set(f.overlap.childOnly.flatMap(cdSrc))]));
  if (f.overlap.parentOnly.length) s5.push(item(`${L(P.overlapParent, lang)} ${list(f.overlap.parentOnly.map(dn), lang)}.`, [], [...new Set(f.overlap.parentOnly.flatMap(pdSrc))]));
  if (s5.length) s5.push(item(L(P.overlapNote, lang)));
  // Более точное сопоставление вытесняет общее; показываем не больше 6, сначала различия и темы для разговора.
  const keys = new Set(f.comparisons.map(c => c.key));
  const SUPERSEDE = { heard: ['listen_advice', 'on_your_side'], autonomy: ['choice', 'disagree', 'autonomy_teen', 'parent_role'], mistakes: [] };
  const ORDER = { peers_care: 0, diff: 1, topic: 2, match: 3 };
  const diffs = f.comparisons
    .filter(c => CMP[c.key] && CMP[c.key][c.type])
    .filter(c => !(SUPERSEDE[c.key] || []).some(k => keys.has(k)))
    .sort((a, b) => (a.key === 'peers_care' ? -1 : ORDER[a.type]) - (b.key === 'peers_care' ? -1 : ORDER[b.type]))
    .slice(0, 6);
  if (diffs.some(c => c.type === 'diff')) s5.push(item(L(P.diffNote, lang)));
  for (const c of diffs) s5.push({ ...item(L(CMP[c.key][c.type], lang), c.child, c.parent), kind: c.type });
  // профиль родителя по его утверждениям
  // Приоритет тем по решению основателя: ожидания и мечты, ребёнок как отдельная личность, умение слышать, забота и контроль.
  const AREA_ORDER = ['expectations', 'vision', 'closeness', 'understanding', 'autonomy', 'change', 'abilities'];
  const pick = kind => [...new Set(AREA_ORDER.flatMap(a => (f.parentProfile[a] || {})[kind] || []))].slice(0, 5);
  const pillars = pick('pillars');
  const reflect = pick('reflect');
  if (pillars.length) s5.push({ ...item(`${L(P.pillarIntro, lang)}`, [], pillars), statements: pillars, kind: 'pillars', title: L(P.pillarsTitle, lang) });
  if (reflect.length) s5.push({ ...item(`${L(P.reflectIntro, lang)}`, [], reflect), statements: reflect, kind: 'reflect', title: L(P.reflectTitle, lang) });
  if (ctx.childMessage) s5.push({ ...item(L(P.childMessage, lang)), quote: ctx.childMessage });
  sec.push({ id: 's5', title: L(UI.s5, lang), items: s5.length ? s5 : [item(L(P.noData, lang))] });

  // 6. Что можно открыть вместе (3–5 действий)
  const acts = [];
  for (const d of f.directions.confirmed.slice(0, 3)) { const k = d.tag.slice(4); if (DIRS[k]) acts.push(item(L(DIRS[k].family, lang), d.sources)); }
  for (const n of f.needs) { const k = n.tag.slice(5); if (NEED_ACTION[k] && acts.length < 5) acts.push(item(L(NEED_ACTION[k], lang), n.sources)); }
  if (ctx.parentProud) acts.unshift({ ...item(L(P.proudAction, lang), [], ['24']), quote: ctx.parentProud });
  if (acts.length < 3) acts.push(item(L(P.freeExplore, lang)));
  sec.push({ id: 's6', title: L(UI.s6, lang), items: acts.slice(0, 5) });

  // 7. Траектория
  sec.push({ id: 's7', title: L(UI.s7, lang), plan: plan(f, lang, b, ctx) });

  // 8. Послание
  sec.push({ id: 's8', title: L(UI.s8, lang), items: [item(L(UI.message, lang))] });

  return { kind: 'family', lang, qId: f.qId, sections: sec, disclaimer: L(UI.disclaimer, lang), stepToday: ctx.parentStep ? { label: L(P.stepToday, lang), text: ctx.parentStep } : null, changeFirst: ctx.parentChange ? { label: L(P.changeFirst, lang), text: ctx.parentChange } : null };
}

function plan(f, lang, b, ctx) {
  const dirs = f.directions.confirmed.slice(0, 2).map(d => d.tag.slice(4)).filter(k => DIRS[k]);
  if (dirs.length < 2) for (const d of f.directions.tentative) { const k = d.tag.slice(4); if (DIRS[k] && !dirs.includes(k) && dirs.length < 2) dirs.push(k); }
  const talk = [...TALK[b].map(q => L(q, lang))];
  for (const c of f.comparisons) { if (c.type !== 'match' && talk.length < 5) { if (c.key === 'autonomy' || c.key === 'autonomy_teen') talk.push({ ru: 'В каких делах тебе хотелось бы решать самому(самой)?', kk: 'Қай істерде өзің шешкің келеді?', en: 'Which things would you like to decide yourself?' }[lang]); if (c.key === 'mistakes') talk.push({ ru: 'Что тебе помогает не бояться ошибиться?', kk: 'Қателесуден қорықпауға саған не көмектеседі?', en: 'What helps you not be afraid of mistakes?' }[lang]); } }
  if (b === 'older') {
    return {
      type: '30-60-90',
      steps: [
        { title: L(P.d30, lang), text: L(P.d30t, lang), items: dirs.map(k => `${L(DIRS[k].name, lang)}: ${L(DIRS[k].try.older, lang)}`) },
        { title: L(P.d60, lang), text: L(P.d60t, lang), items: [] },
        { title: L(P.d90, lang), text: L(P.d90t, lang), items: [] },
      ],
      talk: talk.slice(0, 5), note: L(P.youChoose, lang),
    };
  }
  const weeks = [];
  const wk = (n, from, to, title, items) => weeks.push({ title: `${L(P.week, lang)} ${n} · ${L(P.days, lang)} ${from}–${to}`, sub: title, items });
  wk(1, 1, 7, `${L(P.explore, lang)}${dirs[0] ? ': ' + L(DIRS[dirs[0]].name, lang) : ''}`, [dirs[0] ? L(DIRS[dirs[0]].try[b], lang) : L(P.freeExplore, lang)]);
  wk(2, 8, 14, `${L(P.explore, lang)}${dirs[1] ? ': ' + L(DIRS[dirs[1]].name, lang) : ''}`, [dirs[1] ? L(DIRS[dirs[1]].try[b], lang) : L(P.freeExplore, lang)]);
  const need = f.needs.map(n => n.tag.slice(5)).find(k => NEED_ACTION[k]);
  wk(3, 15, 21, L(P.together, lang), [dirs[0] ? L(DIRS[dirs[0]].family, lang) : '', need ? L(NEED_ACTION[need], lang) : ''].filter(Boolean));
  wk(4, 22, 30, L(P.project, lang), [L(P.projectText, lang)]);
  return { type: 'weeks', weeks, talk: talk.slice(0, 5) };
}

const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Личный отчёт ребёнка: язык обращения на «ты», можно цитировать его же ответы ему самому.
function childReport(f, ctx) {
  const lang = ctx.lang || 'ru', b = band(f.qId);
  const H = {
    young: T('Твой мир возможностей', 'Сенің мүмкіндіктер әлемің', 'Your world of possibilities'),
    teen: T('Моя карта потенциала', 'Менің әлеует картам', 'My potential map'),
    older: T('Твой путь. Твои возможности. Твой выбор.', 'Сенің жолың. Сенің мүмкіндіктерің. Сенің таңдауың.', 'Your path. Your possibilities. Your choice.'),
  };
  const S = {
    portrait: T('Твой портрет — твоими словами', 'Сенің портретің — өз сөздеріңмен', 'Your portrait — in your own words'),
    inspires: T('Что тебя вдохновляет', 'Сені не шабыттандырады', 'What inspires you'),
    strengths: T('Твои проявляющиеся сильные стороны', 'Сенің көрініп тұрған күшті жақтарың', 'Your emerging strengths'),
    develop: T('Что можно попробовать развивать', 'Нені дамытып көруге болады', 'What you could try developing'),
    helps: T('Что может помочь', 'Не көмектесе алады', 'What can help'),
    motivation: T('Источники мотивации', 'Мотивация көздері', 'What drives you'),
    barriers: T('Возможные препятствия', 'Мүмкін кедергілер', 'Possible obstacles'),
    values: T('Твои ценности', 'Сенің құндылықтарың', 'Your values'),
    next: T('Твой следующий шаг', 'Сенің келесі қадамың', 'Your next step'),
  };
  const MOT = { process: T('интерес к самому процессу', 'үдерістің өзіне қызығушылық', 'interest in the process itself'), result: T('видимый результат', 'көрінетін нәтиже', 'a visible result'), growth: T('возможность расти', 'өсу мүмкіндігі', 'the chance to grow'), recognition: T('признание', 'мойындалу', 'recognition'), self_test: T('желание проверить себя', 'өзіңді сынау тілегі', 'wanting to test yourself'), support: T('поддержка', 'қолдау', 'support'), usefulness: T('быть полезным', 'пайдалы болу', 'being useful'), competition: T('соревнование', 'жарыс', 'competition'), autonomy: T('самостоятельность', 'дербестік', 'independence'), money: T('финансовое вознаграждение', 'қаржылық сыйақы', 'financial reward'), impact: T('возможность создать что-то значимое', 'маңызды нәрсе жасау мүмкіндігі', 'the chance to create something meaningful') };
  const BAR = { time: T('нехватка времени', 'уақыт тапшылығы', 'lack of time'), support: T('нехватка поддержки', 'қолдаудың жетіспеуі', 'lack of support'), fear_mistakes: T('страх ошибиться', 'қателесу қорқынышы', 'fear of mistakes'), confidence: T('неуверенность', 'сенімсіздік', 'self-doubt'), first_step: T('сложно начать', 'бастау қиын', 'hard to get started'), interest: T('быстро пропадает интерес', 'қызығушылық тез жоғалады', 'losing interest quickly'), opportunities: T('мало подходящих возможностей', 'лайық мүмкіндіктер аз', 'few suitable opportunities'), comparison: T('сравнение с другими', 'басқалармен салыстыру', 'comparison with others'), judgement: T('боязнь осуждения', 'сынаудан қорқу', 'fear of judgement'), experience: T('мало опыта', 'тәжірибе аз', 'little experience'), understanding: T('непонимание окружающих', 'айналадағылардың түсінбеуі', 'not being understood'), expectations: T('высокие ожидания взрослых', 'ересектердің жоғары күтуі', 'high expectations of adults'), past_failure: T('неудачный прошлый опыт', 'сәтсіз өткен тәжірибе', 'a past failure'), knowledge: T('не хватает знаний', 'білім жетіспейді', 'not enough knowledge'), money: T('финансовые возможности', 'қаржылық мүмкіндіктер', 'financial limits'), too_many_interests: T('слишком много интересов сразу', 'бір мезгілде тым көп қызығушылық', 'too many interests at once'), regularity: T('сложно сохранять регулярность', 'тұрақтылықты сақтау қиын', 'hard to keep a routine') };
  const out = [];
  const a = ctx.childAnswers || {};
  const quote = q => { const t = (a[q] && (typeof a[q].v === 'string' && !/^o\d+$/.test(a[q].v) ? a[q].v : '')) || ''; return t.trim(); };
  const portraitQ = { young: ['2'], teen: ['1', '5'], older: ['1', '4'] }[b];
  const quotes = portraitQ.map(quote).filter(Boolean);
  if (quotes.length) out.push({ title: L(S.portrait, lang), quotes });
  const dirs = f.directions.confirmed.slice(0, 3).filter(d => DIRS[d.tag.slice(4)]);
  out.push({ title: L(S.inspires, lang), text: dirs.length ? cap(list(dirs.map(d => L(DIRS[d.tag.slice(4)].name, lang).toLowerCase()), lang)) + '.' : L(P.noData, lang) });
  const str = f.strengths.slice(0, 4);
  if (str.length) out.push({ title: L(S.strengths, lang), text: cap(list(str.map(s => nm(STR, s.tag, lang)), lang)) + '.' });
  if (dirs.length) out.push({ title: L(S.develop, lang), items: dirs.map(d => L(b === 'young' ? DIRS[d.tag.slice(4)].family : DIRS[d.tag.slice(4)].try[b], lang)) });
  const needs = f.needs.filter(n => NEED[n.tag.slice(5)]).slice(0, 3);
  if (needs.length) out.push({ title: L(S.helps, lang), text: cap(list(needs.map(n => nm(NEED, n.tag, lang)), lang)) + '.' });
  if (b !== 'young' && f.motivation.length) out.push({ title: L(S.motivation, lang), text: cap(list(f.motivation.slice(0, 3).map(m => L(MOT[m.tag.slice(4)], lang)), lang)) + '.' });
  if (b !== 'young' && f.barriers.length) out.push({ title: L(S.barriers, lang), text: cap(list(f.barriers.slice(0, 3).map(m => L(BAR[m.tag.slice(4)], lang)), lang)) + '. ' + { ru: 'Это не «недостатки», а обстоятельства, с которыми можно работать.', kk: 'Бұл «кемшіліктер» емес, жұмыс істеуге болатын жағдайлар.', en: 'These are not "flaws", just circumstances you can work with.' }[lang] });
  if (b !== 'young' && f.values.length) out.push({ title: L(S.values, lang), text: cap(list(f.values.slice(0, 5).map(v => nm(VAL, v.tag, lang)), lang)) + '.' });
  if (b === 'older') {
    const sent = a['55'] && Array.isArray(a['55'].sentences) ? a['55'].sentences.filter(Boolean) : [];
    out.push({ title: L(S.next, lang), plan: plan(f, lang, b, ctx), quotes: sent });
  } else {
    out.push({ title: L(S.next, lang), text: b === 'young' ? { ru: 'Придумать и сделать один небольшой собственный проект в течение месяца.', kk: 'Бір ай ішінде бір шағын жеке жобаны ойлап тауып, жасау.', en: 'Come up with and make one small project of your own within a month.' }[lang] : { ru: 'Выбери три шага на 30 дней: попробовать одно новое направление, сделать одну небольшую работу и показать её тому, кому доверяешь.', kk: '30 күнге үш қадам таңда: бір жаңа бағытты байқау, бір шағын жұмыс жасау және оны сенетін адамға көрсету.', en: 'Pick three steps for 30 days: try one new direction, make one small piece of work, and show it to someone you trust.' }[lang] });
  }
  const safety = (f.safety || []).some(s => s.category === 'safety' || s.category === 'harm');
  return { kind: 'child', lang, title: L(H[b], lang), blocks: out, helpline: safety ? L(P.helpline, lang) : null, disclaimer: { ru: 'Это не оценка и не тест. Это то, что видно из твоих ответов сейчас, — и это может меняться.', kk: 'Бұл баға да, тест те емес. Бұл қазір жауаптарыңнан көрінетін нәрсе — және ол өзгеруі мүмкін.', en: 'This is not a grade or a test. It is what your answers show right now — and it can change.' }[lang] };
}

module.exports = { familyReport, childReport, P };
