# WASAN BUSINESS MANAGEMENT — Complete Starter

ระบบตั้งต้นสำหรับพัฒนาต่อ ไม่ใช่ซอฟต์แวร์บัญชีที่พร้อมใช้งานจริง และยังไม่ได้ Deploy หรือเชื่อมบัญชี Cloudflare

## วิธีเริ่มใช้งานบนเครื่อง
1. ติดตั้ง Node.js LTS
2. แตก ZIP นี้
3. เปิด Terminal ในโฟลเดอร์โปรเจกต์
4. รัน `npm install`
5. รัน `npm run dev` เพื่อดูหน้าเว็บตัวอย่างที่ `http://localhost:5173`

## โครงสร้าง
- `src/App.tsx` — Dashboard และเมนู UI ภาษาไทย/อังกฤษ
- `src/styles.css` — Modern Business + Minimal ฟ้า-ขาว รองรับมือถือ
- `src/worker.ts` — Cloudflare Worker API ตั้งต้น (login/session/settings/health)
- `migrations/` — โครงสร้าง D1 SQL
- `scripts/create-owner-sql.mjs` — เครื่องมือสร้าง SQL สำหรับบัญชีเจ้าของร้าน
- `wrangler.toml` — การตั้งค่า Cloudflare (ต้องใส่ database_id จริง)

## การ Deploy
ต้องสร้าง Cloudflare D1 database, ตั้ง `database_id`, ปรับ `APP_ORIGIN`, ใช้ Wrangler secrets และทดสอบก่อน Deploy
อย่า Deploy migration ไปฐานข้อมูลจริงก่อนตรวจสอบและสำรองข้อมูล

## ขอบเขตที่ยังไม่เสร็จ
- Dashboard ใช้ข้อมูลตัวอย่าง ไม่ได้อ่านข้อมูลธุรกรรมจริง
- โมดูลลูกค้า สินค้า สต็อก ขาย ลูกหนี้ บัญชี และรายงานยังเป็นหน้าโครง/placeholder
- ยังต้องพัฒนา API CRUD และธุรกรรมแบบ atomic สำหรับทุกโมดูล
- ยังต้องพัฒนาการคำนวณ Average Cost, stock ledger, payments, profit, receipt/PDF, backup/restore
- ยังต้องเพิ่ม CSRF protection, edge rate limiting, password reset/change, revoke sessions, automated tests และ security review
- ยังไม่มี one-time owner bootstrap endpoint; ใช้สคริปต์สร้าง SQL แบบ manual ใน local environment เท่านั้น
- อย่าใส่รหัสผ่านหรือข้อมูลลูกค้าจริงใน GitHub

## Business rules already represented in schema
- Non-VAT receipt; not a tax invoice
- Customer-specific prices
- Credit days per customer and per sale
- Multiple payments per sale
- Product and service records; services do not track stock
- Average-cost fields and per-sale cost snapshots
- Expense certificate links to original expense (one-to-one)
- Audit log table
- Thai default language, English selectable
