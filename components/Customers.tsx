
import { useEffect, useState } from "react";
import type { Lang } from "../lib/i18n";

type Customer = {
  id: string;
  customer_code: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  tax_id: string | null;
  default_credit_days: number;
  credit_limit_satang: number;
  notes: string | null;
};

type Props = { lang: Lang };

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  tax_id: "",
  default_credit_days: "0",
  credit_limit: "",
  notes: "",
};

const money = (satang: number) =>
  new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0,
  }).format(satang / 100);

export default function Customers({ lang }: Props) {
  const th = lang === "th";

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const request = async (url: string, options: RequestInit = {}) => {
    const response = await fetch(url, {
      ...options,
      credentials: "same-origin",
      headers: {
        "content-type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error === "unauthorized"
          ? "unauthorized"
          : data.error || "request_failed"
      );
    }

    return data;
  };

  const loadCustomers = async (query = "") => {
    setLoading(true);
    setError("");

    try {
      const data = await request(
        `/api/customers?q=${encodeURIComponent(query)}`
      );
      setCustomers(data.customers || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "error";
      if (message === "unauthorized") {
        setLoggedIn(false);
      } else {
        setError(th ? "ไม่สามารถโหลดข้อมูลลูกค้าได้" : "Unable to load customers");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    fetch("/api/auth/me", { credentials: "same-origin" })
      .then(async (response) => {
        if (!response.ok) return false;
        return true;
      })
      .then((ok) => {
        if (!active) return;
        setLoggedIn(ok);
        if (ok) loadCustomers();
        else setLoading(false);
      })
      .catch(() => {
        if (active) {
          setLoggedIn(false);
          setLoading(false);
          setError(th ? "เชื่อมต่อระบบไม่ได้" : "Connection failed");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setError("");

    try {
      await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });

      setPassword("");
      setLoggedIn(true);
      await loadCustomers();
    } catch {
      setError(
        th
          ? "เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบชื่อผู้ใช้และรหัสผ่าน"
          : "Login failed. Check your username and password."
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const openNew = () => {
    setForm(emptyForm);
    setEditing(null);
    setShowForm(true);
    setError("");
  };

  const openEdit = (customer: Customer) => {
    setForm({
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
      tax_id: customer.tax_id || "",
      default_credit_days: String(customer.default_credit_days || 0),
      credit_limit:
        customer.credit_limit_satang > 0
          ? String(customer.credit_limit_satang / 100)
          : "",
      notes: customer.notes || "",
    });
    setEditing(customer.id);
    setShowForm(true);
    setError("");
  };

  const saveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError(th ? "กรุณากรอกชื่อลูกค้า" : "Customer name is required");
      return;
    }

    const creditLimit = Number(form.credit_limit || 0);
    if (!Number.isFinite(creditLimit) || creditLimit < 0) {
      setError(th ? "วงเงินเครดิตไม่ถูกต้อง" : "Invalid credit limit");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const payload = {
        name: form.name,
        phone: form.phone,
        email: form.email,
        address: form.address,
        tax_id: form.tax_id,
        default_credit_days: Number(form.default_credit_days),
        credit_limit_satang: Math.round(creditLimit * 100),
        notes: form.notes,
      };

      await request(
        editing ? `/api/customers/${editing}` : "/api/customers",
        {
          method: editing ? "PUT" : "POST",
          body: JSON.stringify(payload),
        }
      );

      setShowForm(false);
      setForm(emptyForm);
      setEditing(null);
      await loadCustomers(search);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(
        message === "unauthorized"
          ? th ? "หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่" : "Session expired. Please log in again."
          : th ? "บันทึกข้อมูลไม่สำเร็จ" : "Unable to save customer"
      );
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (customer: Customer) => {
    const confirmed = window.confirm(
      th
        ? `ต้องการปิดใช้งานลูกค้า "${customer.name}" ใช่หรือไม่?`
        : `Deactivate customer "${customer.name}"?`
    );

    if (!confirmed) return;

    try {
      await request(`/api/customers/${customer.id}`, {
        method: "DELETE",
      });
      await loadCustomers(search);
    } catch {
      setError(th ? "ไม่สามารถปิดใช้งานลูกค้าได้" : "Unable to deactivate customer");
    }
  };

  const fieldStyle: React.CSSProperties = {
    width: "100%",
    padding: "11px 12px",
    border: "1px solid #dce4ef",
    borderRadius: 9,
    fontSize: 14,
    boxSizing: "border-box",
    background: "#fff",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    marginBottom: 6,
    fontSize: 13,
    fontWeight: 600,
    color: "#475569",
  };

  if (!loggedIn) {
    return (
      <section style={{ maxWidth: 440, margin: "55px auto", padding: 24 }}>
        <div style={{
          background: "#fff",
          border: "1px solid #e5eaf2",
          borderRadius: 16,
          padding: 28,
          boxShadow: "0 8px 30px rgba(30,64,175,.06)",
        }}>
          <h2 style={{ marginTop: 0, color: "#1e40af" }}>
            {th ? "เข้าสู่ระบบเจ้าของร้าน" : "Store Owner Login"}
          </h2>
          <p style={{ color: "#64748b", fontSize: 14 }}>
            {th
              ? "เข้าสู่ระบบเพื่อจัดการข้อมูลลูกค้า"
              : "Sign in to manage customer records."}
          </p>

          <form onSubmit={login}>
            <label style={labelStyle}>{th ? "ชื่อผู้ใช้" : "Username"}</label>
            <input
              style={{ ...fieldStyle, marginBottom: 15 }}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
            />

            <label style={labelStyle}>{th ? "รหัสผ่าน" : "Password"}</label>
            <input
              style={{ ...fieldStyle, marginBottom: 18 }}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />

            {error && <p style={{ color: "#dc2626", fontSize: 13 }}>{error}</p>}

            <button
              disabled={loginLoading}
              style={{
                width: "100%",
                padding: 12,
                border: 0,
                borderRadius: 9,
                background: "#2563eb",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {loginLoading
                ? (th ? "กำลังเข้าสู่ระบบ..." : "Signing in...")
                : (th ? "เข้าสู่ระบบ" : "Sign in")}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section style={{ padding: "8px 0 30px" }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        flexWrap: "wrap",
        marginBottom: 22,
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 25, color: "#172554" }}>
            {th ? "จัดการลูกค้า" : "Customers"}
          </h1>
          <p style={{ color: "#64748b", margin: "7px 0 0", fontSize: 14 }}>
            {th ? "เพิ่ม แก้ไข และค้นหาข้อมูลลูกค้า" : "Add, edit and search customers"}
          </p>
        </div>

        <button
          onClick={openNew}
          style={{
            padding: "11px 17px",
            border: 0,
            borderRadius: 9,
            background: "#2563eb",
            color: "#fff",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          + {th ? "เพิ่มลูกค้า" : "Add customer"}
        </button>
      </div>

      {error && (
        <div style={{
          padding: 12,
          marginBottom: 15,
          background: "#fff1f2",
          color: "#be123c",
          borderRadius: 9,
          fontSize: 14,
        }}>
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={saveCustomer}
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 14,
            padding: 20,
            marginBottom: 22,
          }}
        >
          <h3 style={{ marginTop: 0 }}>
            {editing
              ? (th ? "แก้ไขข้อมูลลูกค้า" : "Edit customer")
              : (th ? "เพิ่มลูกค้าใหม่" : "New customer")}
          </h3>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
            gap: 14,
          }}>
            <div>
              <label style={labelStyle}>{th ? "ชื่อลูกค้า *" : "Customer name *"}</label>
              <input style={fieldStyle} value={form.name} required
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>

            <div>
              <label style={labelStyle}>{th ? "เบอร์โทรศัพท์" : "Phone"}</label>
              <input style={fieldStyle} value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>

            <div>
              <label style={labelStyle}>Email</label>
              <input type="email" style={fieldStyle} value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>

            <div>
              <label style={labelStyle}>{th ? "เลขประจำตัวผู้เสียภาษี" : "Tax ID"}</label>
              <input style={fieldStyle} value={form.tax_id}
                onChange={(e) => setForm({ ...form, tax_id: e.target.value })} />
            </div>

            <div>
              <label style={labelStyle}>{th ? "จำนวนวันเครดิต" : "Credit days"}</label>
              <input type="number" min="0" max="3650" style={fieldStyle}
                value={form.default_credit_days}
                onChange={(e) => setForm({ ...form, default_credit_days: e.target.value })} />
            </div>

            <div>
              <label style={labelStyle}>{th ? "วงเงินเครดิต (บาท)" : "Credit limit (THB)"}</label>
              <input type="number" min="0" step="0.01" style={fieldStyle}
                value={form.credit_limit}
                onChange={(e) => setForm({ ...form, credit_limit: e.target.value })} />
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <label style={labelStyle}>{th ? "ที่อยู่" : "Address"}</label>
              <textarea style={{ ...fieldStyle, minHeight: 75 }}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <label style={labelStyle}>{th ? "หมายเหตุ" : "Notes"}</label>
              <textarea style={{ ...fieldStyle, minHeight: 65 }}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>

          <div style={{ display: "flex", gap: 9, marginTop: 18 }}>
            <button disabled={saving} style={{
              padding: "10px 18px", border: 0, borderRadius: 8,
              background: "#2563eb", color: "#fff", cursor: "pointer",
            }}>
              {saving ? (th ? "กำลังบันทึก..." : "Saving...") : (th ? "บันทึกข้อมูล" : "Save")}
            </button>
            <button type="button" onClick={() => setShowForm(false)} style={{
              padding: "10px 18px", border: "1px solid #dbe3ef",
              borderRadius: 8, background: "#fff", cursor: "pointer",
            }}>
              {th ? "ยกเลิก" : "Cancel"}
            </button>
          </div>
        </form>
      )}

      <div style={{
        display: "flex",
        gap: 10,
        marginBottom: 15,
        flexWrap: "wrap",
      }}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") loadCustomers(search);
          }}
          placeholder={th ? "ค้นหาชื่อ รหัสลูกค้า หรือเบอร์โทร..." : "Search name, code or phone..."}
          style={{ ...fieldStyle, maxWidth: 420 }}
        />
        <button onClick={() => loadCustomers(search)} style={{
          padding: "10px 17px", border: "1px solid #dbe3ef",
          borderRadius: 9, background: "#fff", cursor: "pointer",
        }}>
          {th ? "ค้นหา" : "Search"}
        </button>
      </div>

      <div style={{
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: 13,
        overflowX: "auto",
      }}>
        <table style={{
          width: "100%",
          borderCollapse: "collapse",
          minWidth: 650,
          fontSize: 14,
        }}>
          <thead>
            <tr style={{ background: "#f8fafc", textAlign: "left" }}>
              {[th ? "รหัสลูกค้า" : "Code", th ? "ชื่อลูกค้า" : "Customer",
                th ? "โทรศัพท์" : "Phone", th ? "เครดิต" : "Credit",
                th ? "วงเงิน" : "Credit limit", th ? "จัดการ" : "Actions"].map((x) => (
                <th key={x} style={{ padding: 13, color: "#475569", whiteSpace: "nowrap" }}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ padding: 25, textAlign: "center" }}>
                {th ? "กำลังโหลด..." : "Loading..."}
              </td></tr>
            ) : customers.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: 30, textAlign: "center", color: "#94a3b8" }}>
                {th ? "ยังไม่มีข้อมูลลูกค้า" : "No customers found"}
              </td></tr>
            ) : customers.map((customer) => (
              <tr key={customer.id} style={{ borderTop: "1px solid #edf1f6" }}>
                <td style={{ padding: 13, color: "#64748b" }}>{customer.customer_code}</td>
                <td style={{ padding: 13, fontWeight: 600, color: "#1e293b" }}>{customer.name}</td>
                <td style={{ padding: 13 }}>{customer.phone || "-"}</td>
                <td style={{ padding: 13 }}>{customer.default_credit_days} {th ? "วัน" : "days"}</td>
                <td style={{ padding: 13 }}>{money(customer.credit_limit_satang || 0)}</td>
                <td style={{ padding: 13, whiteSpace: "nowrap" }}>
                  <button onClick={() => openEdit(customer)} style={{
                    border: 0, background: "#eff6ff", color: "#1d4ed8",
                    padding: "7px 10px", borderRadius: 7, cursor: "pointer",
                    marginRight: 6,
                  }}>{th ? "แก้ไข" : "Edit"}</button>
                  <button onClick={() => deactivate(customer)} style={{
                    border: 0, background: "#fff1f2", color: "#be123c",
                    padding: "7px 10px", borderRadius: 7, cursor: "pointer",
                  }}>{th ? "ปิดใช้งาน" : "Disable"}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p style={{ color: "#94a3b8", fontSize: 12, marginTop: 12 }}>
        {th
          ? `แสดง ${customers.length} รายการ (ระบบโหลดสูงสุด 200 รายการต่อครั้ง)`
          : `Showing ${customers.length} records (up to 200 per request)`}
      </p>
    </section>
  );
}
