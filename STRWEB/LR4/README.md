# ЗооМаркет · Лабораторная № 4

Новый учебный проект React + Express + MongoDB. LR3 не изменяется. Полное объяснение кода и сценарий защиты: [LAB4_REPORT.md](LAB4_REPORT.md).

## Запуск

Нужны Node.js 22.12+ (проверено на 26.13.1), npm и Docker с Compose.

Все команды выполнять из `LR4`:

```sh
npm ci
cp .env.example .env
```

При первом запуске задайте в `.env` собственную случайную строку `SESSION_SECRET` длиной от 32 символов. Если `.env` уже существует, сохраните его настройки. Во время разработки локальный `.env` уже создан со случайным секретом и пустыми ключами интеграций.

```sh
docker compose -p zoomarket-lr4 up -d --wait
npm run seed
npm run server
```

В другом терминале:

```sh
npm run client
```

Открыть **http://localhost:5173**. API: **http://localhost:3001/api/products**.

Вход: `roman` / `Kioma220&`.

MongoDB работает на порту 27018 как одноузловой replica set `rs0`, необходимый для транзакций. Данные хранятся в отдельном Docker volume. Остановка без удаления данных:

```sh
docker compose -p zoomarket-lr4 stop
```

Seed можно запускать повторно: он добавляет только отсутствующие примеры и не очищает коллекции.

## Проверки

```sh
npm test
npm run build
```

Для интеграционных проверок используйте отдельную базу. Сначала заполните её:

```sh
MONGODB_URI='mongodb://127.0.0.1:27018/zoomarket_lr4_test?replicaSet=rs0&directConnection=true' npm run seed
```

В отдельном терминале запустите тестовый API:

```sh
MONGODB_URI='mongodb://127.0.0.1:27018/zoomarket_lr4_test?replicaSet=rs0&directConnection=true' PORT=3002 npm run server
```

Затем `npm run test:api`. Тестовые документы сохраняются в тестовой базе. Этот сценарий не очищает базы и не предназначен для запуска против рабочей базы.

## Внешние интеграции

- Google: задайте `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`; redirect URI — `http://localhost:5173/api/auth/google/callback`.
- Hugging Face: задайте `HF_TOKEN` с правом Inference Providers; выберите доступную вашему аккаунту chat-модель в `HF_MODEL`. Пример модели и URL приведены в `.env.example`.
- Перезапустите Express после изменения `.env`. Реальные ключи храните только в `.env`. Без ключей интерфейс показывает сообщение о настройке, успешные ответы не имитируются.

Изображения товаров отсутствовали у исходных 10 записей LR3: используется его `placeholder.jpeg`. Собственные картинки добавляйте в `client/public/images`, путь задавайте в форме товара `/images/имя.jpeg`.

Проверка Origin допускает localhost, 127.0.0.1 и ::1 на порту CLIENT_URL с тем же протоколом. Vite использует строго порт 5173; если он занят, освободите его. Для Google OAuth используйте localhost, соответствующий callback URL.
