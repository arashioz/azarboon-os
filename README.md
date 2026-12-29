# azarboon OS

سامانهٔ پلتفرم مجموعهٔ **اذربون** — مرحلهٔ اول: احراز هویت و اسکلت فنی.

## پشتهٔ فنی

| لایه | تکنولوژی |
|------|----------|
| API | NestJS + MongoDB (Mongoose) |
| UI | Next.js (App Router) |
| دیتابیس | MongoDB 7 (فقط در Docker) |

## یک دستور برای توسعهٔ محلی

MongoDB با Docker بالا می‌آید؛ API و فرانت‌اند روی ماشین خودتان اجرا می‌شوند:

```bash
npm install          # یک‌بار در ریشه
npm install --prefix backend
npm run dev
```

- **فرانت‌اند:** http://localhost:3000  
- **API:** http://localhost:4000/api  
- **MongoDB:** `localhost:27017`

### ورود پیش‌فرض (توسعه)

مقدارها در `backend/.env` (کپی از `.env.example`):

- ایمیل: `admin@azarboon.local`
- رمز: `Azarboon123!`

## Docker Compose محلی

فایل: **`compose.local`** — فقط سرویس MongoDB.

```bash
docker compose -f compose.local up -d    # فقط دیتابیس
docker compose -f compose.local down
```

## ساختار

```
backend/     NestJS — auth، users، health
frontend/    Next.js — login، dashboard
scripts/     dev.mjs — orchestration
compose.local
```# azarboon-os
