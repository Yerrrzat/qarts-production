# Q-arts Production

Сайт, «Путь к себе» и семейная игра «Мир ÖRLE». Всё работает на одном VPS, без Netlify и Google.

| Папка | Что внутри |
|---|---|
| `site/` | Сайт: главная, `put/` («Путь к себе», анкеты проходят в 3D-игре `put/quest/`), `orle/` (игра «Мир ÖRLE», 30 дней для трёх возрастов), `club/` (вход, кабинет семьи, подписка, афиша, админка игры), `test.html` (тест), `img/` |
| `server/` | Сервер: семьи, анкеты, отчёты, клуб, заявки теста. База — один файл SQLite |
| `deploy/` | Установка и обновление на VPS, настройки веб-сервера Caddy |
| `gas/` | Старый сервер Google Apps Script и выгрузка данных из него (`export.gs`) |

## На своём компьютере

Один раз установите зависимости (нужен Node.js 22 или новее):

```bash
npm --prefix server ci --ignore-scripts
```

Запуск: F5 в VS Code или `node dev.mjs`, затем http://localhost:8080. Всё работает по-настоящему, с отдельной
базой в `data/local/`: её можно удалить в любой момент. Пароль админок на компьютере записан в `dev.mjs`.

Проверка сервера: `npm --prefix server test`. Тест сравнивает ответы нового сервера и старого (Google) на сотнях запросов.

## Какой VPS нужен

- **В Казахстане**: страница «Как мы защищаем данные» обещает это родителям.
- Ubuntu 24.04, 2 ядра, 2 ГБ памяти, 20 ГБ диска, канал чем шире, тем лучше (хорошо 1 Гбит/с).
- На 2 ядрах 10 000 человек одновременно проходят анкеты без ошибок, для 20 000 нужны 4 ядра и 8 ГБ.
- При канале 50 Мбит/с первым заканчивается канал, а не сервер: главная весит 1,7 МБ на телефоне и 2,5 МБ на компьютере,
  и 1000 человек разом будут открывать её около 5 минут. «Путь к себе» весит 0,14 МБ, в рекламе давайте ссылку на него.
  Клипы и трейлеры лучше держать на YouTube: около 70 одновременных просмотров занимают весь такой канал.
- После увеличения VPS запустите `deploy/setup.sh` с тем же доменом ещё раз: он настроит память под новый размер.
- Открыты порты 80 и 443.

## Установка на VPS

1. Если домен уже есть, создайте у регистратора две A-записи на IP сервера: `@` и `www`.

2. На сервере создайте ключ для чтения репозитория:

   ```bash
   sudo ssh-keygen -t ed25519 -f /root/.ssh/qarts -N ""
   sudo cat /root/.ssh/qarts.pub
   ```

   Добавьте показанную строку в GitHub: репозиторий → Settings → Deploy keys → Add deploy key (без права записи).

3. Скачайте проект:

   ```bash
   sudo apt-get update && sudo apt-get install -y git
   sudo git clone -c core.sshCommand="ssh -i /root/.ssh/qarts -o StrictHostKeyChecking=accept-new" git@github.com:Yerrrzat/qarts-production.git /var/www/qarts
   cd /var/www/qarts
   ```

4. Запустите установку. Она поставит Docker, создаст пароль администратора и запустит сайт:

   ```bash
   sudo bash deploy/setup.sh mydomain.kz
   ```

   Домена ещё нет? Запустите без него: `sudo bash deploy/setup.sh`, сайт откроется по IP. Это только для просмотра:
   без домена нет HTTPS, поэтому настоящих семей пока не приглашайте. Когда домен появится, повторите с доменом,
   данные и пароль сохранятся.

5. Пароль администратора: `sudo grep ADMIN_PASSWORD .env`. Он один для трёх админок:
   `/#admin` (заявки теста), `/put/admin` («Путь к себе»), `/club/admin` (игра и подписки).

## Перенос данных из Google

Делайте до того, как на новом сайте появятся первые семьи: перенос работает только в пустую базу.

1. Выгрузите данные по инструкции в начале `gas/export.gs`. Получится `qarts-export.json`.
2. Скопируйте файл на сервер в `/var/www/qarts` и выполните:

   ```bash
   cd /var/www/qarts
   sudo docker compose cp qarts-export.json app:/data/import.json
   sudo docker compose exec -u root app chown node /data/import.json
   sudo docker compose stop app
   sudo docker compose run --rm app node import.js /data/import.json
   sudo docker compose start app
   sudo docker compose exec app rm /data/import.json
   rm qarts-export.json
   ```

Пароли родителей, PIN детей, ответы, отчёты, подписки, оплаты и ссылки детей сохраняются. Домен в ссылках изменится:
старая ссылка вида `…netlify.app/put/c/код` на новом сайте будет `https://mydomain.kz/put/c/код`.

Файл удалите также с Google Диска и компьютера. На время переноса закройте старый сайт: ответы, которые
туда придут после выгрузки, сами не перенесутся.

## Обновление

Изменения отправьте в GitHub, затем на сервере:

```bash
cd /var/www/qarts && sudo bash deploy/update.sh
```

## Письма клуба

Напоминания родителям отправляются, если в `.env` заполнены `SMTP_URL` и `MAIL_FROM` (пример в `.env.example`).
После правки: `sudo docker compose up -d`. Без почты всё остальное работает.

## Резервные копии

База копируется раз в сутки, на сервере хранятся последние 14 копий. Они лежат на том же диске, поэтому раз в неделю
забирайте свежую на свой компьютер. В копии личные данные семей, храните её в закрытом месте.

На сервере:

```bash
cd /var/www/qarts && sudo docker compose cp app:/data/backups/. ./backups
```

На своём компьютере (подставьте логин, IP и дату):

```bash
scp root@IP:/var/www/qarts/backups/qarts-2027-01-31.db .
```

Восстановление (замените дату):

```bash
sudo docker compose stop app
sudo docker compose run --rm app sh -c 'rm -f /data/qarts.db-wal /data/qarts.db-shm && cp /data/backups/qarts-2027-01-31.db /data/qarts.db'
sudo docker compose start app
```

## Если что-то не работает

```bash
cd /var/www/qarts
sudo docker compose ps              # оба сервиса должны быть Up
sudo docker compose logs --tail 50  # последние сообщения
```

Данные лежат в томе Docker `qarts_data`. Команда `docker compose down -v` удаляет его вместе с базой, не используйте её.
