# VCD Delivery — сайт

Лендинг вантажних перевезень VCD Delivery (Чорноморськ). Хостинг — Cloudflare Pages.

## Структура

- `public/` — сам сайт: `index.html`, стилі, скрипти, `data.json` з цінами й послугами, фото фургона.
- `public/data.json` — населені пункти з цінами, послуги, вантажі для 3D-вітрини. Ціни міняються тут.
- `public/kuzov.js` — 3D-сцена «Кузов 4,2 × 1,9 м».
- `public/cargo.js` — 3D-вітрина «Що ми перевозимо».
- `public/map.js` — карта (MapLibre + OpenFreeMap, без ключа).
- `functions/api/lead.js` — приймає заявки з форм і надсилає в Telegram.

## Налаштування Cloudflare Pages

1. Workers & Pages → Create → Pages → Connect to Git → репозиторій `vcd-delivery`.
2. Framework preset: **None**. Build command: порожньо. Build output directory: **public**.
3. Settings → Variables and Secrets → додати `TG_BOT_TOKEN` (тип Secret) і `TG_CHAT_ID`.
4. Deployments → Retry deployment, щоб змінні підхопилися.

Кожен push у гілку `main` автоматично оновлює сайт.
