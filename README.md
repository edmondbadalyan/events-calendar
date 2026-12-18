# Календарь массовых мероприятий

Сайт: https://edmondbadalyan.github.io/events-calendar/

Календарь мероприятий по блокам (HR, Бухгалтерия и т.д.) с напоминаниями.

* **Без настройки** (`firebase-config.js` содержит `null`) напоминания хранятся только в браузере.
* **С Firebase** напоминания общие: их видят все посетители. Чтобы добавлять, нужно войти через Google.
  Изменять и удалять напоминание может только его автор.

## Подключение синхронизации (Firebase), ~10 минут

1. Откройте https://console.firebase.google.com → **Create a project** (Google Analytics можно выключить).
2. **Build → Authentication → Get started → Sign-in method → Google → Enable → Save.**
3. Там же: **Authentication → Settings → Authorized domains → Add domain** → `edmondbadalyan.github.io`.
4. **Build → Firestore Database → Create database** → выберите регион (например `europe-west3`) → *Start in production mode*.
5. **Firestore → Rules**: замените текст содержимым файла [`firestore.rules`](firestore.rules) → **Publish**.
6. **Project settings (⚙) → General → Your apps → Web (`</>`)** → зарегистрируйте приложение
   (Firebase Hosting не нужен) и скопируйте объект `firebaseConfig`.
7. Вставьте его в [`firebase-config.js`](firebase-config.js) вместо `null` и сохраните изменения в репозитории.

Значения `firebaseConfig` не являются секретом: данные защищают правила `firestore.rules`.

## Модерация

Добавлять напоминания может любой, у кого есть аккаунт Google. Удалить чужое напоминание можно
в Firebase Console → Firestore → коллекция `reminders`. Рядом с каждым напоминанием показывается имя автора из Google-аккаунта.

## Файлы

| Файл | Назначение |
|---|---|
| `index.html` | Календарь: интерфейс, мероприятия, напоминания |
| `cloud.js` | Подключение к Firebase (загружается, только если задан конфиг) |
| `firebase-config.js` | Конфигурация Firebase |
| `firestore.rules` | Правила доступа к базе |
