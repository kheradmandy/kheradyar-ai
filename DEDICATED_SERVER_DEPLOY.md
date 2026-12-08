# راهنمای استقرار اختصاصی خِرَدیار هوشمند (Dedicated Server Deployment)

این بسته آماده انتقال مستقیم پروژه بر روی سرور لینوکس اختصاصی (VPS / ابر آروان / هتزنر / سرور سازمانی) و دامنه اختصاصی شماست.

## ۱. تنظیم متغیرهای محیطی (`.env`)
فایل `.env.example` را به `.env` کپی کرده و مقادیر زیر را در سرور تکمیل کنید:
- `DEDICATED_SERVER_MODE=true`
- `PUBLIC_APP_URL=https://your-domain.ir`
- `ALLOWED_ORIGINS=https://your-domain.ir,https://www.your-domain.ir`
- `ADMIN_RENEWAL_KEY=<یک کلید رمز عبور بلند و تصادفی>`
- `TRIAL_SIGNING_SECRET=<حداقل ۳۲ کاراکتر تصادفی>`
- `GEMINI_API_KEY=<کلید اختصاصی جمینای سمت سرور>` (یا برای الزام سهمیه شخصی کاربران: `PUBLIC_BYOK_MODE=strict`)
- `ZARINPAL_MERCHANT_ID=<مرچنت کد ۳۶ کاراکتری زرین‌پال>` (`ZARINPAL_SANDBOX=false` در محیط واقعی)

## ۲. اجرا با Docker Compose (توصیه‌شده)
```bash
docker compose up -d --build
```
اطلاعات مشترکین، درخواست‌ها و تراکنش‌های درگاه پرداخت در پوشه محلی `./data` (`guest-trials.json`) به صورت دائمی ذخیره می‌شوند.

## ۳. اجرا بدون داکر (Node.js 22 + PM2)
```bash
npm ci
npm run build
NODE_ENV=production DEDICATED_SERVER_MODE=true pm2 start dist/server.cjs --name kheradyar
```

## ۴. تنظیم Nginx و SSL
نمونه پیکربندی `nginx.conf.example` را با نام دامنه خود در `/etc/nginx/sites-available/kheradyar` قرار دهید و با `certbot --nginx` گواهی HTTPS دریافت نمایید. پشتیبانی از WebSocket (`/api/live`)، جریان پاسخ طولانی و آپلود تا ۲۰۰ مگابایت در آن لحاظ شده است.
