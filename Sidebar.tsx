import { LayoutDashboard, Users, Package, Boxes, ShoppingCart, Wallet, Receipt, FileCheck2, ChartNoAxesCombined, Settings, Printer, ChevronLeft, Menu } from 'lucide-react'
import type { Lang } from '../lib/i18n'

const items = [
  ['dashboard',LayoutDashboard],['customers',Users],['products',Package],['inventory',Boxes],
  ['sales',ShoppingCart],['receivables',Wallet],['incomeExpenses',Receipt],
  ['certificates',FileCheck2],['reports',ChartNoAxesCombined],['settings',Settings]
] as const

type Props = { lang: Lang; active: string; onNavigate:(key:string)=>void; collapsed:boolean; onToggle:()=>void }
export default function Sidebar({lang,active,onNavigate,collapsed,onToggle}:Props) {
  const labels = {
    th:['ภาพรวม','ลูกค้า','สินค้าและบริการ','คลังสินค้า','การขาย','ลูกหนี้','รายรับ-รายจ่าย','ใบรับรองแทนใบเสร็จ','รายงาน','ตั้งค่า'],
    en:['Dashboard','Customers','Products & Services','Inventory','Sales','Receivables','Income & Expenses','Expense Certificates','Reports','Settings']
  }[lang]
  return <aside className={`sidebar ${collapsed?'collapsed':''}`}>
    <div className="brand">
      <div className="brand-mark"><Printer size={23}/></div>
      {!collapsed && <div><strong>WASAN</strong><span>BUSINESS MANAGEMENT</span></div>}
      <button className="icon-button collapse-btn" onClick={onToggle} aria-label="Toggle sidebar">{collapsed?<Menu size={18}/>:<ChevronLeft size={18}/>}</button>
    </div>
    <div className="nav-caption">{!collapsed && (lang==='th'?'เมนูหลัก':'MAIN MENU')}</div>
    <nav>{items.map(([key,Icon],i)=><button key={key} className={`nav-item ${active===key?'active':''}`} onClick={()=>onNavigate(key)} title={labels[i]}>
      <Icon size={19}/>{!collapsed&&<span>{labels[i]}</span>}
    </button>)}</nav>
    {!collapsed&&<div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Printer size={18}/></div><b>{lang==='th'?'วสันต์ปริ้นเตอร์':'Wasan Printer'}</b><p>{lang==='th'?'ระบบจัดการร้านค้าในที่เดียว':'Your business in one place'}</p></div><small>VERSION 0.1.0</small></div>}
  </aside>
}
