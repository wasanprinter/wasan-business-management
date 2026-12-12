
import {
  LayoutDashboard,
  Users,
  Package,
  Warehouse,
  ShoppingCart,
  Wallet,
  Receipt,
  FileText,
  BarChart3,
  Settings,
  Printer,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import type { Lang } from "../lib/i18n";

type SidebarProps = {
  lang: Lang;
  active: string;
  onNavigate: (page: string) => void;
  collapsed: boolean;
  onToggle: () => void;
};

const menuItems = [
  { id: "dashboard", icon: LayoutDashboard, th: "ภาพรวม", en: "Dashboard" },
  { id: "customers", icon: Users, th: "ลูกค้า", en: "Customers" },
  { id: "products", icon: Package, th: "สินค้าและบริการ", en: "Products & Services" },
  { id: "inventory", icon: Warehouse, th: "คลังสินค้า", en: "Inventory" },
  { id: "sales", icon: ShoppingCart, th: "ขายสินค้า", en: "Sales" },
  { id: "receivables", icon: Wallet, th: "ลูกหนี้การค้า", en: "Receivables" },
  { id: "incomeExpenses", icon: Receipt, th: "รายรับและรายจ่าย", en: "Income & Expenses" },
  { id: "certificates", icon: FileText, th: "ใบรับรองแทนใบเสร็จ", en: "Expense Certificates" },
  { id: "reports", icon: BarChart3, th: "รายงาน", en: "Reports" },
  { id: "settings", icon: Settings, th: "ตั้งค่าระบบ", en: "Settings" },
];

export default function Sidebar({
  lang,
  active,
  onNavigate,
  collapsed,
  onToggle,
}: SidebarProps) {
  return (
    <aside className={`flex h-full flex-col border-r border-blue-100 bg-white transition-all duration-300 ${collapsed ? "w-20" : "w-64"}`}>
      <div className="flex items-center justify-between border-b border-blue-100 px-4 py-5">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Printer size={22} />
            </div>
            <div>
              <div className="font-bold text-blue-900">WASAN</div>
              <div className="text-xs text-slate-500">BUSINESS MANAGEMENT</div>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Printer size={22} />
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const selected = active === item.id;

          return (
            <button
              key={item.id}
              type="button"
              title={collapsed ? (lang === "th" ? item.th : item.en) : undefined}
              onClick={() => onNavigate(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                selected
                  ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                  : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
              } ${collapsed ? "justify-center" : ""}`}
            >
              <Icon size={19} />
              {!collapsed && <span>{lang === "th" ? item.th : item.en}</span>}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-blue-100 p-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex w-full items-center justify-center gap-2 rounded-lg p-2 text-sm text-slate-500 hover:bg-blue-50"
        >
          {collapsed ? <ChevronRight size={18} /> : <><ChevronLeft size={18} />{lang === "th" ? "ย่อเมนู" : "Collapse menu"}</>}
        </button>
      </div>
    </aside>
  );
}
