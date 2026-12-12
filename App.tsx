
import { useMemo, useState } from 'react'
import {
  Bell, Search, ChevronDown, Plus, ShoppingBag, UserPlus,
  PackagePlus, ReceiptText, ArrowUpRight, ArrowDownRight,
  MoreHorizontal, CalendarDays, Languages,
  Menu as MenuIcon, Sparkles
} from 'lucide-react'
import Sidebar from './components/Sidebar'
import Customers from './components/Customers'
import { translations, type Lang } from './lib/i18n'

const money = (n: number, lang: Lang) =>
  new Intl.NumberFormat(lang === 'th' ? 'th-TH' : 'en-US', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 0
  }).format(n)

export default function App() {
  const [lang, setLang] = useState<Lang>('th')
  const [active, setActive] = useState('dashboard')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')

  const t = translations[lang]
  const activeLabel = (t as Record<string, string>)[active] || t.dashboard

  const stats = useMemo(() => [
    {
      label: t.todaySales,
      value: money(12850, lang),
      change: '+12.8%',
      up: true,
      icon: ShoppingBag,
      tone: 'blue'
    },
    {
      label: t.grossProfit,
      value: money(4820, lang),
      change: '+8.2%',
      up: true,
      icon: ArrowUpRight,
      tone: 'mint'
    },
    {
      label: t.receivablesDue,
      value: money(36400, lang),
      change: lang === 'th' ? '3 รายการเกินกำหนด' : '3 overdue',
      up: false,
      icon: WalletIcon,
      tone: 'violet'
    },
    {
      label: t.lowStock,
      value: '5 ' + (lang === 'th' ? 'รายการ' : 'items'),
      change: lang === 'th' ? 'ต้องตรวจสอบ' : 'Needs attention',
      up: false,
      icon: PackagePlus,
      tone: 'amber'
    }
  ], [lang, t])

  const sectionContent: Record<string, {
    title: string
    desc: string
    items: string[]
  }> = {
    products: {
      title: t.products,
      desc: lang === 'th'
        ? 'จัดการสินค้า อะไหล่ หมึกพิมพ์ และบริการของร้าน'
        : 'Manage products, printer supplies, parts and services',
      items: [
        lang === 'th' ? 'รายการสินค้า' : 'Product catalog',
        lang === 'th' ? 'บริการซ่อมและติดตั้ง' : 'Repair and installation services',
        lang === 'th' ? 'ราคาขายและต้นทุนเฉลี่ย' : 'Selling price and average cost'
      ]
    },
    inventory: {
      title: t.inventory,
      desc: lang === 'th'
        ? 'ตรวจสอบยอดคงเหลือและประวัติรับ-จ่ายสินค้า'
        : 'Review stock balances and stock movements',
      items: [
        lang === 'th' ? 'ยอดคงเหลือสินค้า' : 'Stock on hand',
        lang === 'th' ? 'รับสินค้าเข้า' : 'Stock receiving',
        lang === 'th' ? 'ปรับปรุงสต็อก' : 'Stock adjustments'
      ]
    },
    sales: {
      title: t.sales,
      desc: lang === 'th'
        ? 'สร้างรายการขายและออกใบเสร็จรับเงิน'
        : 'Create sales and issue receipts',
      items: [
        lang === 'th' ? 'สร้างรายการขาย' : 'Create a sale',
        lang === 'th' ? 'ประวัติการขาย' : 'Sales history',
        lang === 'th' ? 'ใบเสร็จรับเงิน' : 'Receipts'
      ]
    },
    receivables: {
      title: t.receivables,
      desc: lang === 'th'
        ? 'ติดตามยอดค้างชำระและประวัติรับเงิน'
        : 'Track outstanding balances and payments',
      items: [
        lang === 'th' ? 'ลูกหนี้คงเหลือ' : 'Outstanding balances',
        lang === 'th' ? 'บันทึกรับชำระ' : 'Record a payment',
        lang === 'th' ? 'รายการเกินกำหนด' : 'Overdue accounts'
      ]
    },
    incomeExpenses: {
      title: t.incomeExpenses,
      desc: lang === 'th'
        ? 'บันทึกเงินเข้า-ออกและค่าใช้จ่ายของกิจการ'
        : 'Record business income and expenses',
      items: [
        lang === 'th' ? 'รายรับอื่น ๆ' : 'Other income',
        lang === 'th' ? 'ค่าใช้จ่ายดำเนินงาน' : 'Operating expenses',
        lang === 'th' ? 'ช่องทางรับ-จ่ายเงิน' : 'Cash and bank accounts'
      ]
    },
    certificates: {
      title: t.certificates,
      desc: lang === 'th'
        ? 'จัดทำเอกสารรับรองค่าใช้จ่ายที่เชื่อมกับรายการเดิม'
        : 'Prepare expense certificates linked to existing expenses',
      items: [
        lang === 'th' ? 'สร้างใบรับรองแทนใบเสร็จ' : 'Create expense certificate',
        lang === 'th' ? 'ประวัติเอกสาร' : 'Document history'
      ]
    },
    reports: {
      title: t.reports,
      desc: lang === 'th'
        ? 'ดูผลประกอบการและข้อมูลสำคัญของร้าน'
        : 'Review business performance and key metrics',
      items: [
        lang === 'th' ? 'ยอดขายและกำไร' : 'Sales and profit',
        lang === 'th' ? 'กำไรแยกลูกค้า' : 'Profit by customer',
        lang === 'th' ? 'สินค้าขายดี' : 'Best-selling products'
      ]
    },
    settings: {
      title: t.settings,
      desc: lang === 'th'
        ? 'ตั้งค่าระบบ ภาษา และข้อมูลกิจการ'
        : 'Configure language, preferences and business details',
      items: [
        lang === 'th' ? 'ภาษาไทย / English' : 'Thai / English',
        lang === 'th' ? 'ข้อมูลกิจการ' : 'Business profile',
        lang === 'th' ? 'สำรองและส่งออกข้อมูล' : 'Backup and data export'
      ]
    }
  }

  return (
    <div className="app-shell">
      <div
        className={`mobile-overlay ${mobileOpen ? 'show' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <div className={`sidebar-wrap ${mobileOpen ? 'mobile-open' : ''}`}>
        <Sidebar
          lang={lang}
          active={active}
          onNavigate={k => {
            setActive(k)
            setMobileOpen(false)
          }}
          collapsed={collapsed}
          onToggle={() => setCollapsed(v => !v)}
        />
      </div>

      <main className="main-area">
        <header className="topbar">
          <div className="top-left">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobileOpen(true)}
            >
              <MenuIcon size={20} />
            </button>

            <div className="breadcrumb">
              <span>{lang === 'th' ? 'หน้าหลัก' : 'Home'}</span>
              <b>/</b>
              <strong>{activeLabel}</strong>
            </div>
          </div>

          <div className="top-actions">
            <div className="search-box">
              <Search size={17} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t.search}
              />
              <kbd>⌘ K</kbd>
            </div>

            <button
              className="language-button"
              onClick={() => setLang(lang === 'th' ? 'en' : 'th')}
              title="Change language"
            >
              <Languages size={17} />
              <span>{lang === 'th' ? 'TH' : 'EN'}</span>
              <ChevronDown size={14} />
            </button>

            <button className="icon-button notification">
              <Bell size={19} />
              <i />
            </button>

            <div className="profile">
              <div className="avatar">W</div>
              <div className="profile-text">
                <b>{lang === 'th' ? 'เจ้าของร้าน' : 'Store Owner'}</b>
                <span>{lang === 'th' ? 'ผู้ดูแลระบบ' : 'Administrator'}</span>
              </div>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        <div className="page-content">
          {active === 'dashboard' ? (
            <>
              <div className="welcome-row">
                <div>
                  <div className="eyebrow">
                    <Sparkles size={14} />
                    {lang === 'th' ? 'ภาพรวมร้านค้า' : 'BUSINESS OVERVIEW'}
                  </div>
                  <h1>{t.welcome} 👋</h1>
                  <p>
                    {t.overview} — {lang === 'th' ? 'วสันต์ปริ้นเตอร์' : 'Wasan Printer'}
                  </p>
                </div>

                <button className="date-filter">
                  <CalendarDays size={17} />
                  {lang === 'th' ? 'วันนี้' : 'Today'}
                  <ChevronDown size={15} />
                </button>
              </div>

              <div className="notice">
                <span className="notice-dot" />
                <span>{t.demoNote}</span>
                <span className="notice-right">
                  {lang === 'th' ? 'ข้อมูลตัวอย่าง' : 'Sample data'}
                </span>
              </div>

              <section className="stats-grid">
                {stats.map((s, i) => (
                  <article className="stat-card" key={i}>
                    <div className="stat-top">
                      <span>{s.label}</span>
                      <div className={`stat-icon ${s.tone}`}>
                        <s.icon size={19} />
                      </div>
                    </div>
                    <strong>{s.value}</strong>
                    <div className={`stat-change ${s.up ? 'positive' : 'neutral'}`}>
                      {s.up
                        ? <ArrowUpRight size={14} />
                        : <ArrowDownRight size={14} />}
                      <span>{s.change}</span>
                      <small>
                        {lang === 'th' ? 'เทียบกับช่วงก่อน' : 'vs previous period'}
                      </small>
                    </div>
                  </article>
                ))}
              </section>

              <section className="middle-grid">
                <article className="panel sales-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>{lang === 'th' ? 'ภาพรวมยอดขาย' : 'Sales overview'}</h3>
                      <p>
                        {lang === 'th'
                          ? 'แนวโน้มยอดขาย 7 วันล่าสุด'
                          : 'Sales trend over the last 7 days'}
                      </p>
                    </div>
                    <button className="more-button">
                      <MoreHorizontal size={20} />
                    </button>
                  </div>

                  <div className="chart-area">
                    <div className="chart-y">
                      <span>15k</span>
                      <span>10k</span>
                      <span>5k</span>
                      <span>0</span>
                    </div>

                    <div className="chart-main">
                      <div className="chart-grid">
                        <i /><i /><i /><i />
                      </div>

                      <svg
                        viewBox="0 0 620 190"
                        preserveAspectRatio="none"
                        className="sales-chart"
                      >
                        <defs>
                          <linearGradient
                            id="areaFill"
                            x1="0"
                            x2="0"
                            y1="0"
                            y2="1"
                          >
                            <stop offset="0%" stopColor="#3D8BFA" stopOpacity=".22" />
                            <stop offset="100%" stopColor="#3D8BFA" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M0 145 C35 130 45 115 88 123 S145 95 176 108 S225 75 264 91 S315 115 352 78 S405 90 440 57 S495 78 528 43 S580 60 620 22 L620 190 L0 190Z"
                          fill="url(#areaFill)"
                        />
                        <path
                          d="M0 145 C35 130 45 115 88 123 S145 95 176 108 S225 75 264 91 S315 115 352 78 S405 90 440 57 S495 78 528 43 S580 60 620 22"
                          fill="none"
                          stroke="#3987F5"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                      </svg>

                      <div className="chart-x">
                        <span>{lang === 'th' ? 'จ.' : 'Mon'}</span>
                        <span>{lang === 'th' ? 'อ.' : 'Tue'}</span>
                        <span>{lang === 'th' ? 'พ.' : 'Wed'}</span>
                        <span>{lang === 'th' ? 'พฤ.' : 'Thu'}</span>
                        <span>{lang === 'th' ? 'ศ.' : 'Fri'}</span>
                        <span>{lang === 'th' ? 'ส.' : 'Sat'}</span>
                        <span>{lang === 'th' ? 'อา.' : 'Sun'}</span>
                      </div>
                    </div>
                  </div>
                </article>

                <article className="panel quick-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>{t.quickActions}</h3>
                      <p>{lang === 'th' ? 'เริ่มทำงานที่ใช้บ่อย' : 'Common tasks'}</p>
                    </div>
                  </div>

                  <div className="quick-list">
                    <button onClick={() => setActive('sales')}>
                      <div className="quick-icon blue"><Plus size={19} /></div>
                      <span>
                        <b>{t.newSale}</b>
                        <small>{lang === 'th' ? 'บันทึกการขายใหม่' : 'Create a new transaction'}</small>
                      </span>
                      <ArrowUpRight size={16} />
                    </button>

                    <button onClick={() => setActive('products')}>
                      <div className="quick-icon purple"><PackagePlus size={19} /></div>
                      <span>
                        <b>{t.addProduct}</b>
                        <small>{lang === 'th' ? 'เพิ่มสินค้าเข้าระบบ' : 'Add to product catalog'}</small>
                      </span>
                      <ArrowUpRight size={16} />
                    </button>

                    <button onClick={() => setActive('customers')}>
                      <div className="quick-icon green"><UserPlus size={19} /></div>
                      <span>
                        <b>{t.addCustomer}</b>
                        <small>{lang === 'th' ? 'สร้างข้อมูลลูกค้า' : 'Create customer profile'}</small>
                      </span>
                      <ArrowUpRight size={16} />
                    </button>

                    <button onClick={() => setActive('incomeExpenses')}>
                      <div className="quick-icon orange"><ReceiptText size={19} /></div>
                      <span>
                        <b>{t.recordExpense}</b>
                        <small>{lang === 'th' ? 'บันทึกค่าใช้จ่าย' : 'Add business expense'}</small>
                      </span>
                      <ArrowUpRight size={16} />
                    </button>
                  </div>
                </article>
              </section>

              <section className="panel table-panel">
                <div className="panel-heading">
                  <div>
                    <h3>{t.recentSales}</h3>
                    <p>
                      {lang === 'th'
                        ? 'รายการเคลื่อนไหวล่าสุดของร้าน'
                        : 'Latest store transactions'}
                    </p>
                  </div>
                  <button className="text-link" onClick={() => setActive('sales')}>
                    {t.viewAll}
                    <ArrowUpRight size={15} />
                  </button>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{t.receipt}</th>
                        <th>{t.customer}</th>
                        <th>{t.date}</th>
                        <th>{t.amount}</th>
                        <th>{t.status}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(lang === 'th' ? [
                        ['WS-000128', 'บริษัท พิมพ์ดี จำกัด', '09 ธ.ค. 2569', '฿4,500'],
                        ['WS-000127', 'คุณสมชาย ใจดี', '09 ธ.ค. 2569', '฿2,350'],
                        ['WS-000126', 'ร้านถ่ายเอกสาร ABC', '08 ธ.ค. 2569', '฿6,000'],
                        ['WS-000125', 'คุณมาลี', '08 ธ.ค. 2569', '฿1,200']
                      ] : [
                        ['WS-000128', 'Print Dee Co., Ltd.', 'Dec 09, 2026', '฿4,500'],
                        ['WS-000127', 'Somchai Jaidee', 'Dec 09, 2026', '฿2,350'],
                        ['WS-000126', 'ABC Copy Shop', 'Dec 08, 2026', '฿6,000'],
                        ['WS-000125', 'Malee', 'Dec 08, 2026', '฿1,200']
                      ]).map((r) => (
                        <tr key={r[0]}>
                          <td><b className="receipt-id">{r[0]}</b></td>
                          <td>{r[1]}</td>
                          <td className="muted-cell">{r[2]}</td>
                          <td><b>{r[3]}</b></td>
                          <td><span className="status-pill">{t.completed}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : active === 'customers' ? (
            <Customers lang={lang} />
          ) : (
            <section className="section-placeholder">
              <div className="placeholder-icon"><Sparkles size={25} /></div>
              <div className="eyebrow">
                {lang === 'th' ? 'โมดูลระบบ' : 'SYSTEM MODULE'}
              </div>
              <h1>{sectionContent[active]?.title || activeLabel}</h1>
              <p>{sectionContent[active]?.desc || ''}</p>

              <div className="module-cards">
                {(sectionContent[active]?.items || []).map((item, i) => (
                  <div className="module-card" key={i}>
                    <div className="module-card-icon">{i + 1}</div>
                    <b>{item}</b>
                    <span>
                      {lang === 'th'
                        ? 'เตรียมเชื่อมต่อฐานข้อมูลในขั้นตอนถัดไป'
                        : 'Database integration is planned for the next development phase'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="coming-soon">
                <Sparkles size={16} />
                {lang === 'th'
                  ? 'โมดูลนี้อยู่ระหว่างการพัฒนา'
                  : 'This module is under development'}
              </div>
            </section>
          )}

          <footer className="footer">
            <span>© 2026 WASAN BUSINESS MANAGEMENT</span>
            <span>
              {lang === 'th'
                ? 'ออกแบบเพื่อวสันต์ปริ้นเตอร์'
                : 'Made for Wasan Printer'}
            </span>
          </footer>
        </div>
      </main>
    </div>
  )
}

function WalletIcon(props: { size?: number }) {
  return <ReceiptText size={props.size || 19} />
}
