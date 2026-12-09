export type Lang = 'th' | 'en'
export const translations = {
  th: {
    dashboard:'ภาพรวม', customers:'ลูกค้า', products:'สินค้าและบริการ', inventory:'คลังสินค้า',
    sales:'การขาย', receivables:'ลูกหนี้', incomeExpenses:'รายรับ-รายจ่าย',
    certificates:'ใบรับรองแทนใบเสร็จ', reports:'รายงาน', settings:'ตั้งค่า',
    welcome:'ยินดีต้อนรับ', overview:'ภาพรวมกิจการ', todaySales:'ยอดขายวันนี้',
    grossProfit:'กำไรขั้นต้น', receivablesDue:'ลูกหนี้คงเหลือ', lowStock:'สินค้าใกล้หมด',
    quickActions:'เมนูลัด', newSale:'สร้างรายการขาย', addProduct:'เพิ่มสินค้า',
    addCustomer:'เพิ่มลูกค้า', recordExpense:'บันทึกรายจ่าย', recentSales:'รายการขายล่าสุด',
    receipt:'เลขที่ใบเสร็จ', customer:'ลูกค้า', date:'วันที่', amount:'ยอดรวม', status:'สถานะ',
    completed:'สำเร็จ', pending:'รอดำเนินการ', appSubtitle:'ระบบบริหารจัดการร้านวสันต์ปริ้นเตอร์',
    search:'ค้นหาเมนูหรือข้อมูล...', language:'ภาษา', thai:'ไทย', english:'English',
    online:'ระบบพร้อมใช้งาน', demoNote:'หน้าตาตัวอย่าง — ยังไม่เชื่อมข้อมูลจริง',
    totalCustomers:'ลูกค้าทั้งหมด', productsCount:'สินค้าในระบบ', monthlySales:'ยอดขายเดือนนี้',
    viewAll:'ดูทั้งหมด', noData:'ยังไม่มีข้อมูล', menu:'เมนู', owner:'เจ้าของร้าน'
  },
  en: {
    dashboard:'Dashboard', customers:'Customers', products:'Products & Services', inventory:'Inventory',
    sales:'Sales', receivables:'Accounts Receivable', incomeExpenses:'Income & Expenses',
    certificates:'Expense Certificates', reports:'Reports', settings:'Settings',
    welcome:'Welcome', overview:'Business overview', todaySales:"Today's sales",
    grossProfit:'Gross profit', receivablesDue:'Outstanding receivables', lowStock:'Low stock',
    quickActions:'Quick actions', newSale:'Create sale', addProduct:'Add product',
    addCustomer:'Add customer', recordExpense:'Record expense', recentSales:'Recent sales',
    receipt:'Receipt no.', customer:'Customer', date:'Date', amount:'Amount', status:'Status',
    completed:'Completed', pending:'Pending', appSubtitle:'Wasan Printer business management system',
    search:'Search menus or data...', language:'Language', thai:'ไทย', english:'English',
    online:'System ready', demoNote:'Preview interface — not connected to live data',
    totalCustomers:'Total customers', productsCount:'Products', monthlySales:'Monthly sales',
    viewAll:'View all', noData:'No data yet', menu:'Menu', owner:'Store owner'
  }
} as const
