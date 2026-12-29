# Storefront deployment

This standalone storefront is deployed through the Cloudflare Pages project `wasan-printer-online-store`.

- Production branch: `main`
- Root directory: `storefront`
- Build command: `npm run build`
- Output directory: `dist`
- API: existing Worker `wasan-business-management`
- Database: existing D1 database `wasan-business-db`

Configure the PromptPay recipient ID and store contact details in `/admin` before accepting live payments.
