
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
  const isThai = lang === "th";

  return (
    <>
      <style>{`
        .wasan-sidebar {
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
          width: 260px;
          min-height: 100vh;
          background: #fff;
          border-right: 1px solid #e7edf5;
          padding: 20px 13px;
          transition: width .25s ease;
          font-family: inherit;
          z-index: 10;
        }

        .wasan-sidebar.collapsed {
          width: 82px;
        }

        .wasan-sidebar-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 62px;
          padding: 0 8px 20px;
          margin-bottom: 20px;
          border-bottom: 1px solid #edf1f7;
        }

        .wasan-sidebar-logo {
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 13px;
          color: white;
          background: linear-gradient(135deg, #1677e8, #58a9f8);
          box-shadow: 0 5px 14px #1677e833;
        }

        .wasan-sidebar-brand-name {
          color: #183452;
          font-size: 15px;
          font-weight: 800;
        }

        .wasan-sidebar-brand-sub {
          color: #94a3b8;
          font-size: 9px;
          letter-spacing: 1px;
          white-space: nowrap;
        }

        .wasan-sidebar-heading {
          padding: 0 12px 12px;
          color: #9aa9bb;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .wasan-sidebar-nav {
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 5px;
        }

        .wasan-sidebar-item {
          display: flex;
          width: 100%;
          min-height: 45px;
          box-sizing: border-box;
          align-items: center;
          gap: 12px;
          padding: 0 12px;
          border: 0;
          border-radius: 11px;
          background: transparent;
          color: #64748b;
          font-family: inherit;
          font-size: 13px;
          font-weight: 600;
          text-align: left;
          cursor: pointer;
          transition: background .2s, color .2s, transform .2s;
        }

        .wasan-sidebar-item:hover {
          background: #eff6ff;
          color: #1677e8;
          transform: translateX(2px);
        }

        .wasan-sidebar-item.selected {
          background: #eaf3ff;
          color: #1677e8;
          box-shadow: inset 3px 0 0 #2687ed;
        }

        .wasan-sidebar-icon {
          display: flex;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
        }

        .wasan-sidebar-label {
          flex: 1;
          white-space: nowrap;
        }

        .wasan-sidebar-footer {
          padding-top: 15px;
          margin-top: 15px;
          border-top: 1px solid #edf1f7;
        }

        .wasan-sidebar-toggle {
          display: flex;
          width: 100%;
          min-height: 42px;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border: 0;
          border-radius: 10px;
          background: #f5f8fc;
          color: #64748b;
          font-family: inherit;
          font-size: 12px;
          cursor: pointer;
          transition: .2s;
        }

        .wasan-sidebar-toggle:hover {
          background: #eaf3ff;
          color: #1677e8;
        }

        .wasan-sidebar.collapsed .wasan-sidebar-brand {
          justify-content: center;
          padding-left: 0;
          padding-right: 0;
        }

        .wasan-sidebar.collapsed .wasan-sidebar-item {
          justify-content: center;
          padding: 0;
        }

        @media (max-width: 768px) {
          .wasan-sidebar {
            width: 76px;
            padding: 16px 9px;
          }

          .wasan-sidebar.collapsed {
            width: 76px;
          }

          .wasan-sidebar-brand {
            justify-content: center;
            padding-left: 0;
            padding-right: 0;
          }

          .wasan-sidebar-brand-text,
          .wasan-sidebar-heading,
          .wasan-sidebar-label,
          .wasan-sidebar-arrow,
          .wasan-sidebar-toggle-text {
            display: none;
          }

          .wasan-sidebar-item {
            justify-content: center;
            padding: 0;
          }
        }
      `}</style>

      <aside className={`wasan-sidebar ${collapsed ? "collapsed" : ""}`}>
        <div className="wasan-sidebar-brand">
          <div className="wasan-sidebar-logo">
            <Printer size={22} />
          </div>

          {!collapsed && (
            <div className="wasan-sidebar-brand-text">
              <div className="wasan-sidebar-brand-name">WASAN</div>
              <div className="wasan-sidebar-brand-sub">
                BUSINESS MANAGEMENT
              </div>
            </div>
          )}
        </div>

        <div className="wasan-sidebar-heading">
          {isThai ? "เมนูหลัก" : "MAIN MENU"}
        </div>

        <nav className="wasan-sidebar-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const selected = active === item.id;

            return (
              <button
                key={item.id}
                type="button"
                title={collapsed ? (isThai ? item.th : item.en) : undefined}
                aria-current={selected ? "page" : undefined}
                onClick={() => onNavigate(item.id)}
                className={`wasan-sidebar-item ${selected ? "selected" : ""}`}
              >
                <span className="wasan-sidebar-icon">
                  <Icon size={19} />
                </span>

                {!collapsed && (
                  <>
                    <span className="wasan-sidebar-label">
                      {isThai ? item.th : item.en}
                    </span>

                    {selected && (
                      <ChevronRight
                        size={15}
                        className="wasan-sidebar-arrow"
                      />
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        <div className="wasan-sidebar-footer">
          <button
            type="button"
            onClick={onToggle}
            className="wasan-sidebar-toggle"
          >
            {collapsed ? (
              <ChevronRight size={18} />
            ) : (
              <>
                <ChevronLeft size={18} />
                <span className="wasan-sidebar-toggle-text">
                  {isThai ? "ย่อเมนู" : "Collapse menu"}
                </span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
