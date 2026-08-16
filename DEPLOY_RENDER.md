# BlockWorld Online — Render Deploy

## Вариант через GitHub + Render

1. Создай новый GitHub repository.
2. Загрузи в него все файлы этой папки:
   - index.html
   - server.js
   - package.json
   - render.yaml
   - README.md
3. Открой Render и выбери **New → Blueprint**.
4. Выбери свой GitHub repository.
5. Render обнаружит `render.yaml`.
6. Нажми **Apply / Deploy**.
7. После сборки Render выдаст публичный адрес `https://...onrender.com`.

`render.yaml` уже содержит:
- Node.js runtime
- `npm install`
- `npm start`
- health check
- автоматический deploy после изменений

## Важно

Текущая demo-версия хранит данные в `data.json` на диске сервера. Для постоянного публичного сервиса нужна настоящая база данных. На бесплатных/эфемерных окружениях файловая система может сбрасываться после перезапуска/деплоя.

Также перед реальным запуском нужно заменить demo-аутентификацию на безопасное хеширование паролей и нормальные сессии.
