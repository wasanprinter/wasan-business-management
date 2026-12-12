
export type Lang = "th" | "en";

export const translations = {
  th: {
    dashboard: "ภาพรวม",
    customers: "ลูกค้า",
    products: "สินค้าและบริการ",
    inventory: "คลังสินค้า",
    sales: "ขายสินค้า",
    receivables: "ลูกหนี้การค้า",
    expenses: "รายรับและรายจ่าย",
    expenseCertificates: "ใบรับรองแทนใบเสร็จ",
    reports: "รายงาน",
    settings: "ตั้งค่าระบบ",
    search: "ค้นหา",
    save: "บันทึก",
    cancel: "ยกเลิก",
    edit: "แก้ไข",
    delete: "ลบ",
    add: "เพิ่มรายการ",
    loading: "กำลังโหลด...",
    noData: "ไม่มีข้อมูล",
    confirm: "ยืนยัน",
    logout: "ออกจากระบบ",
    language: "ภาษา",
    thai: "ไทย",
    english: "อังกฤษ",
  },
  en: {
    dashboard: "Dashboard",
    customers: "Customers",
    products: "Products & Services",
    inventory: "Inventory",
    sales: "Sales",
    receivables: "Accounts Receivable",
    expenses: "Income & Expenses",
    expenseCertificates: "Expense Certificates",
    reports: "Reports",
    settings: "Settings",
    search: "Search",
    save: "Save",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    add: "Add",
    loading: "Loading...",
    noData: "No data",
    confirm: "Confirm",
    logout: "Log out",
    language: "Language",
    thai: "Thai",
    english: "English",
  },
} as const;

export type TranslationKey = keyof typeof translations.th;

export function t(lang: Lang, key: TranslationKey): string {
  return translations[lang][key];
}
