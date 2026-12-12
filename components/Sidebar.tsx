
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
  X,
} from "lucide-react";

import type { Lang } from "../lib/i18n";

type SidebarProps = {
  lang: Lang;
  activePage: string;
  onNavigate: (page: string) => void;
  onClose?: () => void;
};

const menuItems = [
  {
    id: "dashboard",
    icon: LayoutDashboard,
    th: "ภาพรวม",
    en: "Dashboard",
  },
  {
    id: "customers",
    icon: Users,
    th: "ลูกค้า",
    en: "Customers",
  },
  {
    id: "products",
    icon: Package,
    th: "สินค้าและบริการ",
    en: "Products & Services",
  },
  {
    id: "inventory",
    icon: Warehouse,
    th: "คลังสินค้า",
    en: "Inventory",
  },
  {
    id: "sales",
    icon: ShoppingCart,
    th: "ขายสินค้า",
    en: "Sales",
  },
  {
    id: "receivables",
    icon: Wallet,
    th: "ลูกหนี้การค้า",
    en: "Accounts Receivable",
  },
  {
    id: "expenses",
    icon: Receipt,
    th: "รายรับและรายจ่าย",
    en: "Income & Expenses",
  },
  {
    id: "expense-certificates",
    icon: FileText,
    th: "ใบรับรองแทนใบเสร็จ",
    en: "Expense Certificates",
  },
  {
    id: "reports",
    icon: BarChart3,
    th: "รายงาน",
    en: "Reports",
  },
  {
    id: "settings",
    icon: Settings,
    th: "ตั้งค่าระบบ",
    en: "Settings",
  },
];

export default function Sidebar({
  lang,
  activePage,
  onNavigate,
  onClose,
}: SidebarProps) {
  return (
    <aside className="flex h-full w-64 flex-col border-r border-blue-100 bg-white">
      <div className="flex items-center justify-between border-b border-blue-100 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Printer size={22} />
          </div>
          <div>
            <div className="font-bold text-blue-900">
              WASAN
            </div>
            <div className="text-xs text-slate-500">
              BUSINESS MANAGEMENT
            </div>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onClose?.();
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                active
                  ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                  : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
              }`}
            >
              <Icon size={19} />
              <span>
                {lang === "th" ? item.th : item.en}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-blue-100 p-4 text-center text-xs text-slate-400">
        WASAN BUSINESS MANAGEMENT
      </div>
    </aside>
  );
}
