# WASAN PRINTER ONLINE STORE

Standalone storefront for Cloudflare Pages. Build command: `npm run build`; output directory: `dist`; root directory: `storefront`.

API requests under `/api/*` are proxied to the existing Worker. The storefront expects the public catalog/order endpoints documented in the root project. PromptPay QR is generated in-browser; configure the store's PromptPay identifier in the owner settings before accepting payments.

Do not publish until the Worker API migration is applied and the PromptPay ID, shipping rules, and order flow are tested. This project does not use a paid payment gateway.


Cloudflare Pages project: `wasan-printer-online-store` (root: `storefront`, output: `dist`).
