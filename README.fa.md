<div dir="rtl" align="right">

<p align="center">
  <img src="docs/banner.svg" alt="SnapLink — کوتاه‌کننده لینک سرورلس روی کلودفلر" width="100%" />
</p>

# SnapLink — کوتاه‌کننده لینک، سازنده QR و آمارگیر زنده روی کلودفلر

**کوتاه‌کننده لینک اختصاصی با رمز عبور، تاریخ انقضا، ساخت آنی QR Code و داشبورد آمار زنده — ۱۰۰٪ رایگان روی Cloudflare Workers و D1.**

🇬🇧 [English](README.md) · 🇮🇷 فارسی

<p align="center">
  <img src="docs/dashboard-dark-fa.png" alt="داشبورد SnapLink" width="100%" />
</p>
<p align="center">
  <img src="docs/unlock-dark.png" alt="صفحه لینک رمزدار SnapLink" width="49%" />
  <img src="docs/settings-light.png" alt="تنظیمات و بکاپ SnapLink" width="49%" />
</p>

---

## ویژگی‌های کلیدی

* **ریدایرکت فوق‌سریع روی Edge:** انتقال آنی کاربر و ثبت آمار در پس‌زمینه (`ctx.waitUntil`) بدون کاهش سرعت.
* **اسلاگ دلخواه و کنترل کامل:** ساخت لینک با آدرس دلخواه (مثلاً `/speed`) یا تصادفی، به همراه **رمز عبور**، **تاریخ انقضا** و **سقف تعداد کلیک**.
* **ساخت آنی QR Code (آفلاین):** تولید و دانلود QR Code باکیفیت در فرمت‌های **SVG** و **PNG** بدون نیاز به سرویس خارجی.
* **داشبورد آمار زنده ۱۴ روزه:** نمودار کلیک‌های روزانه + تفکیک **کشور**، **دستگاه (موبایل/دسکتاپ)**، **مرورگر** و **منبع ورودی**.
* **امنیت کامل:** هش `PBKDF2-SHA256`، سشن `HttpOnly`، محدودیت نرخ ورود در D1 (۵ تلاش در ۱۵ دقیقه)، محافظت CSRF و اعتبارسنجی لینک‌ها.
* **بکاپ و بازیابی JSON** + **دوزبانه (انگلیسی + فارسی RTL)** با حالت تاریک و روشن.

---

## اجرای محلی (Local)

<div dir="ltr" align="left">

```bash
git clone https://github.com/0003-team/snaplink.git
cd snaplink
npm install
npm run db:migrate:local
npm run build
npm run dev:worker
```

</div>

سپس وارد `http://127.0.0.1:8787/admin` شوید و رمز عبور مدیریت را بسازید.

## دیپلوی رایگان روی کلودفلر

<div dir="ltr" align="left">

```bash
npx wrangler login
npx wrangler d1 create snaplink-db
# مقدار database_id را در wrangler.jsonc قرار دهید
npm run db:migrate:remote
npx wrangler secret put SESSION_SECRET
npm run deploy
```

</div>

بلافاصله بعد از انتشار وارد `/admin` شوید و رمز مدیریت را تنظیم کنید. برای اتصال دامنه اختصاصی (مثل `go.yourdomain.com`) در داشبورد کلودفلر به بخش `Workers & Pages → snaplink → Settings → Domains & Routes` بروید.

---

## حمایت و دونیت

اگر **SnapLink** برایتان کاربردی بود، می‌توانید از توسعه رایگان و اوپن‌سورس آن حمایت کنید:

<p align="center">
  <a href="https://daramet.com/Aliziaee1382" target="_blank" rel="noopener noreferrer">
    <img src="docs/donate-banner.jpg" alt="حمایت از تیم 0003" width="100%" />
  </a>
</p>

---

## لایسنس

MIT © [0003-team](https://github.com/0003-team)

</div>
