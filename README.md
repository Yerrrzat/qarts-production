# Q-arts Production

Статический сайт: сборка не нужна, nginx отдаёт папку `site/` как есть.

| Папка | Что внутри |
|---|---|
| `site/` | Сайт: главная, `test.html` (тест), `put/` («Путь к себе»), `club/` (клуб), `img/` |
| `gas/` | Копия кода сервера Google Apps Script. На VPS не публикуется |
| `deploy/nginx.conf` | Конфиг nginx, заменяет `_redirects` и `_headers` от Netlify |

Данные (ответы теста, семьи, клуб, админка) хранятся в Google Таблице. Сайт обращается к ней через Apps Script,
поэтому база данных на VPS не нужна. В `gas/` лежат не все файлы скрипта: `pks_modules.gs`, `pks_content.gs`
и файл с `doPost` есть только в самом проекте Apps Script.

## Первая установка (Ubuntu/Debian)

1. DNS: A-запись домена должна указывать на IP сервера.

2. Пакеты:

   ```bash
   sudo apt update && sudo apt install -y nginx git certbot python3-certbot-nginx
   ```

3. Доступ сервера к приватному репозиторию. Создайте ключ и добавьте его в GitHub:
   репозиторий → Settings → Deploy keys → Add deploy key (без права записи).

   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/qarts_deploy -N ""
   cat ~/.ssh/qarts_deploy.pub
   ```

4. Код:

   ```bash
   sudo mkdir -p /var/www/qarts && sudo chown "$USER" /var/www/qarts
   GIT_SSH_COMMAND="ssh -i ~/.ssh/qarts_deploy" git clone git@github.com:Yerrrzat/qarts-production.git /var/www/qarts
   git -C /var/www/qarts config core.sshCommand "ssh -i ~/.ssh/qarts_deploy"
   ```

5. Nginx. Вместо `mydomain.kz` подставьте свой домен:

   ```bash
   sudo cp /var/www/qarts/deploy/nginx.conf /etc/nginx/sites-available/qarts
   sudo sed -i 's/example\.kz/mydomain.kz/g' /etc/nginx/sites-available/qarts
   sudo ln -s /etc/nginx/sites-available/qarts /etc/nginx/sites-enabled/qarts
   sudo nginx -t && sudo systemctl reload nginx
   ```

6. HTTPS:

   ```bash
   sudo certbot --nginx -d mydomain.kz -d www.mydomain.kz
   ```

## Обновление

```bash
git -C /var/www/qarts pull --ff-only
```

Перезапускать nginx не нужно. Картинки и видео кэшируются на неделю: чтобы замена появилась сразу,
сохраните файл под новым именем.

## После переезда на новый домен

- В проекте Google Apps Script поменяйте `CLUB_SITE` (файл `pks_server_club.gs`) на новый адрес и разверните
  новую версию **в том же развёртывании**, чтобы ссылка `/exec` не изменилась. Иначе письма клуба
  будут вести на старый сайт на Netlify.
- Пройдите тест на новом сайте один раз и проверьте, что запись появилась в таблице.
- Выгрузите старые заявки из Netlify (Forms → test-start, test-results), прежде чем удалять там сайт.

## Отличия от версии для Netlify

- Тест отправляет ответы только в Google Таблицу. Раньше была вторая копия в Netlify Forms, на VPS её нет.
- Исходники `put/gas/*.gs` больше не доступны по ссылке с сайта.
