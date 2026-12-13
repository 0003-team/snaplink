<div align="center">

<img src="docs/banner.svg" alt="SnapLink — Serverless Edge URL Shortener" width="100%" />

<br />

[![CI](https://github.com/0003-team/snaplink/actions/workflows/ci.yml/badge.svg)](https://github.com/0003-team/snaplink/actions/workflows/ci.yml)
[![Platform](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)](LICENSE)
[![Support](https://img.shields.io/badge/Support-Donate-F43F5E?style=flat-square&logo=heart&logoColor=white)](https://daramet.com/Aliziaee1382)

🇬🇧 English · 🇮🇷 [فارسی](README.fa.md)

<br />

<img src="docs/dashboard-light.png" alt="SnapLink Dashboard (Light)" width="100%" />

</div>

<details>
<summary><b>More Screenshots: Dark Mode (Persian RTL), Password Unlock & Settings</b></summary>
<br />
<p align="center">
  <img src="docs/dashboard-dark-fa.png" alt="SnapLink Dark Mode RTL" width="49%" />
  <img src="docs/unlock-dark.png" alt="SnapLink Password Protected Link" width="49%" />
</p>
<p align="center">
  <img src="docs/settings-light.png" alt="SnapLink Settings & Backup" width="75%" />
</p>
</details>

---

## Features

- **Edge-Speed Redirects (`/:slug`):** Links resolve globally on Cloudflare's Edge network with non-blocking background click tracking (`ctx.waitUntil`).
- **Custom Slugs & Smart Controls:** Pick custom slugs (e.g. `/speed`) or auto-generate random ones, with optional **PBKDF2 password protection**, **expiration dates**, and **max click limits**.
- **Built-in Offline QR Code Generator:** Generate and download crisp **SVG** and **PNG** QR codes client-side with zero third-party APIs.
- **Real-Time 14-Day Analytics:** Interactive daily click chart + breakdowns by **Country**, **Device** (Mobile/Desktop/Tablet), **Browser**, and **Referrer**.
- **Hardened Security:** `PBKDF2-SHA256` password hashing, `HMAC-SHA256` `HttpOnly` sessions, D1-backed login rate limiting (5 attempts / 15 min), CSRF `Origin` checks, safe URL validation, and defensive HTTP headers.
- **Backup & Restore:** One-click Export/Import JSON of all links and branding settings.
- **Bilingual (English LTR + Persian RTL)** with Dark & Light themes.

---

## Architecture

```
Visitor clicks https://go.yourdomain.com/speed
          │
          ▼
  ┌─────────────────────┐   302 Redirect (~8ms)   ┌──────────────────────┐
  │  Cloudflare Worker  │ ──────────────────────► │   Destination URL    │
  │ (Hono + TypeScript) │                         └──────────────────────┘
  └──────────┬──────────┘
             │ ctx.waitUntil() — async non-blocking
             ▼
       ┌───────────┐
       │  D1 (SQL) │  clicks_count + click_events (Country, Device, Browser, Referer)
       └───────────┘
             ▲
             │ REST API + React 19 Admin Console (/admin)
```

---

## Prerequisites

- **Node.js 20+** and `npm`
- A free **[Cloudflare](https://dash.cloudflare.com)** account (Workers + D1 free tier)

---

## Local Development

```bash
git clone https://github.com/0003-team/snaplink.git
cd snaplink
npm install
npm run db:migrate:local
npm run build
npm run dev:worker
```

Open **`http://127.0.0.1:8787/admin`**, set your administrator password, and create your first short link.

> **Windows PowerShell note:** If script execution is restricted, use `npm.cmd` and `npx.cmd` instead of `npm` and `npx`.

---

## Deploy to Cloudflare (Free Tier)

```bash
# 1. Authenticate Wrangler
npx wrangler login

# 2. Create the D1 database
npx wrangler d1 create snaplink-db

# 3. Paste the returned database_id into wrangler.jsonc

# 4. Apply migrations remotely
npm run db:migrate:remote

# 5. Set a strong session signing secret
npx wrangler secret put SESSION_SECRET

# 6. Build and deploy
npm run deploy
```

Immediately visit `https://<your-worker>.workers.dev/admin` to set your admin password. To use your own domain (e.g. `go.yourdomain.com`), go to **Cloudflare Dashboard → Workers & Pages → snaplink → Settings → Domains & Routes → Add Custom Domain**.

---

## Testing

```bash
npm run typecheck
npm test
npm run build
```

---

## Support & Donate

If **SnapLink** saves you hosting costs or helps power your links, consider supporting open-source development:

<p align="center">
  <a href="https://daramet.com/Aliziaee1382" target="_blank" rel="noopener noreferrer">
    <img src="docs/donate-banner.jpg" alt="Donate and Support SnapLink" width="100%" />
  </a>
</p>

---

## License

MIT © [0003-team](https://github.com/0003-team)
