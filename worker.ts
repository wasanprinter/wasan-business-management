
export interface Env {
  DB: D1Database;
  APP_ORIGIN: string;
}

const SESSION_DAYS = 7;
const enc = new TextEncoder();

function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });
}

function b64(bytes: Uint8Array) {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function unb64(s: string) {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

async function sha(s: string) {
  return b64(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", enc.encode(s))
    )
  );
}

async function verifyPassword(password: string, stored: string) {
  const p = stored.split("$");
  if (p.length !== 4 || p[0] !== "pbkdf2-sha256") return false;

  const iterations = Number(p[1]);
  if (
    !Number.isInteger(iterations) ||
    iterations < 100000 ||
    iterations > 1000000
  ) return false;

  const expected = unb64(p[3]);
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: unb64(p[2]),
      iterations,
    },
    key,
    expected.length * 8
  );

  const actual = new Uint8Array(bits);
  let diff = 0;

  for (let i = 0; i < actual.length; i++) {
    diff |= actual[i] ^ expected[i];
  }

  return diff === 0;
}

function getCookie(req: Request, name: string) {
  for (const part of (req.headers.get("cookie") || "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=") || null;
  }
  return null;
}

function cookie(token: string, maxAge: number) {
  return `wasan_session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

async function userFor(req: Request, env: Env) {
  const token = getCookie(req, "wasan_session");
  if (!token) return null;

  return env.DB.prepare(`
    SELECT u.id, u.username, u.display_name
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
      AND s.expires_at > ?
      AND u.is_active = 1
  `)
    .bind(await sha(token), new Date().toISOString())
    .first<{
      id: string;
      username: string;
      display_name: string;
    }>();
}

async function audit(
  env: Env,
  userId: string,
  action: string,
  entityId: string,
  before: unknown,
  after: unknown
) {
  await env.DB.prepare(`
    INSERT INTO audit_logs
      (id, user_id, action, entity_type, entity_id, before_json, after_json)
    VALUES (?, ?, ?, 'customer', ?, ?, ?)
  `)
    .bind(
      crypto.randomUUID(),
      userId,
      action,
      entityId,
      before ? JSON.stringify(before) : null,
      after ? JSON.stringify(after) : null
    )
    .run();
}

async function readBody(req: Request) {
  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return null;
    }
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

function customerValues(body: Record<string, unknown>) {
  const name = String(body.name ?? "").trim();

  if (!name || name.length > 200) return null;

  const phone = String(body.phone ?? "").trim();
  const email = String(body.email ?? "").trim();
  const address = String(body.address ?? "").trim();
  const taxId = String(body.tax_id ?? "").trim();
  const notes = String(body.notes ?? "").trim();

  const creditDays = Number(body.default_credit_days ?? 0);
  const creditLimit = Number(body.credit_limit_satang ?? 0);

  if (
    !Number.isInteger(creditDays) ||
    creditDays < 0 ||
    creditDays > 3650 ||
    !Number.isSafeInteger(creditLimit) ||
    creditLimit < 0
  ) return null;

  if (
    phone.length > 50 ||
    email.length > 200 ||
    address.length > 2000 ||
    taxId.length > 50 ||
    notes.length > 2000
  ) return null;

  return {
    name,
    phone,
    email,
    address,
    taxId,
    notes,
    creditDays,
    creditLimit,
  };
}

export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url);
    const origin = req.headers.get("origin");

    if (origin && origin !== env.APP_ORIGIN) {
      return json({ error: "origin_not_allowed" }, 403);
    }

    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": env.APP_ORIGIN,
          "access-control-allow-credentials": "true",
          "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
          "access-control-allow-headers": "content-type",
          vary: "Origin",
        },
      });
    }

    if (url.pathname === "/api/health" && req.method === "GET") {
      return json({ status: "ok", service: "wasan-api" });
    }

    if (url.pathname === "/api/auth/login" && req.method === "POST") {
      const body = await readBody(req);
      if (!body) return json({ error: "invalid_json" }, 400);

      const username = String(body.username || "").trim();
      const password = String(body.password || "");

      if (
        !username ||
        !password ||
        username.length > 100 ||
        password.length > 200
      ) return json({ error: "invalid_credentials" }, 400);

      const key = await sha(username.toLowerCase());

      const attempts = await env.DB.prepare(`
        SELECT COUNT(*) total
        FROM login_attempts
        WHERE identity_key = ?
          AND attempted_at > datetime('now', '-15 minutes')
          AND succeeded = 0
      `)
        .bind(key)
        .first<{ total: number }>();

      if ((attempts?.total || 0) >= 8) {
        return json({ error: "too_many_attempts" }, 429);
      }

      const u = await env.DB.prepare(`
        SELECT id, username, display_name, password_hash
        FROM users
        WHERE username = ? AND is_active = 1
      `)
        .bind(username)
        .first<{
          id: string;
          username: string;
          display_name: string;
          password_hash: string;
        }>();

      const valid = u
        ? await verifyPassword(password, u.password_hash)
        : false;

      await env.DB.prepare(`
        INSERT INTO login_attempts (id, identity_key, succeeded)
        VALUES (?, ?, ?)
      `)
        .bind(crypto.randomUUID(), key, valid ? 1 : 0)
        .run();

      if (!valid || !u) {
        return json({ error: "invalid_credentials" }, 401);
      }

      await env.DB.prepare(
        "DELETE FROM sessions WHERE expires_at <= ?"
      )
        .bind(new Date().toISOString())
        .run();

      const token = b64(crypto.getRandomValues(new Uint8Array(32)));
      const tokenHash = await sha(token);
      const expiry = new Date(
        Date.now() + SESSION_DAYS * 86400000
      ).toISOString();

      await env.DB.prepare(`
        INSERT INTO sessions (id, user_id, token_hash, expires_at)
        VALUES (?, ?, ?, ?)
      `)
        .bind(crypto.randomUUID(), u.id, tokenHash, expiry)
        .run();

      return json(
        {
          user: {
            id: u.id,
            username: u.username,
            displayName: u.display_name,
          },
        },
        200,
        { "set-cookie": cookie(token, SESSION_DAYS * 86400) }
      );
    }

    if (url.pathname === "/api/auth/logout" && req.method === "POST") {
      const token = getCookie(req, "wasan_session");

      if (token) {
        await env.DB.prepare(
          "DELETE FROM sessions WHERE token_hash = ?"
        )
          .bind(await sha(token))
          .run();
      }

      return json(
        { ok: true },
        200,
        {
          "set-cookie":
            "wasan_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0",
        }
      );
    }

    if (url.pathname === "/api/auth/me" && req.method === "GET") {
      const u = await userFor(req, env);

      return u
        ? json({
            user: {
              id: u.id,
              username: u.username,
              displayName: u.display_name,
            },
          })
        : json({ error: "unauthorized" }, 401);
    }

    if (url.pathname === "/api/settings" && req.method === "GET") {
      if (!await userFor(req, env)) {
        return json({ error: "unauthorized" }, 401);
      }

      const result = await env.DB.prepare(
        "SELECT key, value FROM app_settings"
      ).all<{ key: string; value: string }>();

      return json({
        settings: Object.fromEntries(
          (result.results || []).map((x) => [x.key, x.value])
        ),
      });
    }

    // CUSTOMER API
    if (url.pathname === "/api/customers") {
      const user = await userFor(req, env);
      if (!user) return json({ error: "unauthorized" }, 401);

      if (req.method === "GET") {
        const q = (url.searchParams.get("q") || "").trim();

        const result = await env.DB.prepare(`
          SELECT
            id, customer_code, name, phone, email, address, tax_id,
            default_credit_days, credit_limit_satang, notes,
            is_active, created_at, updated_at
          FROM customers
          WHERE is_active = 1
            AND (
              ? = ''
              OR name LIKE ?
              OR customer_code LIKE ?
              OR phone LIKE ?
            )
          ORDER BY created_at DESC
          LIMIT 200
        `)
          .bind(q, `%${q}%`, `%${q}%`, `%${q}%`)
          .all();

        return json({ customers: result.results || [] });
      }

      if (req.method === "POST") {
        const body = await readBody(req);
        if (!body) return json({ error: "invalid_json" }, 400);

        const values = customerValues(body);
        if (!values) return json({ error: "invalid_customer_data" }, 400);

        const id = crypto.randomUUID();
        const customerCode = `CUS-${Date.now()}`;

        try {
          await env.DB.prepare(`
            INSERT INTO customers (
              id, customer_code, name, phone, email, address, tax_id,
              default_credit_days, credit_limit_satang, notes, is_active
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
          `)
            .bind(
              id,
              customerCode,
              values.name,
              values.phone,
              values.email,
              values.address,
              values.taxId,
              values.creditDays,
              values.creditLimit,
              values.notes
            )
            .run();

          const created = await env.DB.prepare(
            "SELECT * FROM customers WHERE id = ?"
          )
            .bind(id)
            .first();

          await audit(env, user.id, "create", id, null, created);

          return json({ customer: created }, 201);
        } catch {
          return json({ error: "customer_create_failed" }, 400);
        }
      }

      return json({ error: "method_not_allowed" }, 405);
    }

    const customerMatch = url.pathname.match(
      /^\/api\/customers\/([a-f0-9-]+)$/i
    );

    if (customerMatch) {
      const user = await userFor(req, env);
      if (!user) return json({ error: "unauthorized" }, 401);

      const id = customerMatch[1];

      const existing = await env.DB.prepare(
        "SELECT * FROM customers WHERE id = ?"
      )
        .bind(id)
        .first<Record<string, unknown>>();

      if (!existing) return json({ error: "customer_not_found" }, 404);

      if (req.method === "PUT") {
        const body = await readBody(req);
        if (!body) return json({ error: "invalid_json" }, 400);

        const values = customerValues(body);
        if (!values) return json({ error: "invalid_customer_data" }, 400);

        await env.DB.prepare(`
          UPDATE customers
          SET
            name = ?,
            phone = ?,
            email = ?,
            address = ?,
            tax_id = ?,
            default_credit_days = ?,
            credit_limit_satang = ?,
            notes = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `)
          .bind(
            values.name,
            values.phone,
            values.email,
            values.address,
            values.taxId,
            values.creditDays,
            values.creditLimit,
            values.notes,
            id
          )
          .run();

        const updated = await env.DB.prepare(
          "SELECT * FROM customers WHERE id = ?"
        )
          .bind(id)
          .first();

        await audit(env, user.id, "update", id, existing, updated);

        return json({ customer: updated });
      }

      if (req.method === "DELETE") {
        await env.DB.prepare(`
          UPDATE customers
          SET is_active = 0, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `)
          .bind(id)
          .run();

        const updated = await env.DB.prepare(
          "SELECT * FROM customers WHERE id = ?"
        )
          .bind(id)
          .first();

        await audit(env, user.id, "deactivate", id, existing, updated);

        return json({ ok: true });
      }

      return json({ error: "method_not_allowed" }, 405);
    }


    // PUBLIC ONLINE STORE CATALOG
    if (url.pathname === "/api/storefront/products" && req.method === "GET") {
      const rows = await env.DB.prepare(`
        SELECT p.id,p.sku,p.name_th,p.name_en,p.selling_price_satang,p.stock_quantity,
               p.is_active,p.item_type,COALESCE(m.category,'อื่น ๆ') category,
               m.image_url,m.description,m.is_featured
        FROM products p LEFT JOIN store_product_meta m ON m.product_id=p.id
        WHERE p.is_active=1 AND p.item_type='product'
        ORDER BY m.is_featured DESC,p.name_th ASC LIMIT 500
      `).all();
      const settingRows = await env.DB.prepare("SELECT key,value FROM store_settings").all<{key:string;value:string}>();
      const settings = Object.fromEntries((settingRows.results||[]).map(x=>[x.key,x.value]));
      return json({products:rows.results||[],settings:{
        store_name:settings.store_name||"WASAN PRINTER",
        promptpay_id:settings.promptpay_id||"",
        promptpay_type:settings.promptpay_type||"mobile",
        shipping_fee_satang:Number(settings.shipping_fee_satang||0),
        free_shipping_min_satang:Number(settings.free_shipping_min_satang||0),
        phone:settings.phone||"",line_id:settings.line_id||""
      }});
    }

    if(url.pathname==="/api/storefront/order"&&req.method==="GET"){
      const orderNo=(url.searchParams.get("order_no")||"").trim();
      if(!orderNo||orderNo.length>80)return json({error:"invalid_order_number"},400);
      const order=await env.DB.prepare("SELECT order_no,customer_name,total_satang,payment_status,order_status,tracking_no,created_at FROM store_orders WHERE order_no=?").bind(orderNo).first();
      if(!order)return json({error:"order_not_found"},404);
      return json({order});
    }

    // PUBLIC CHECKOUT: create pending order; inventory is reserved only after staff confirms payment.
    if (url.pathname === "/api/storefront/orders" && req.method === "POST") {
      const body = await readBody(req);
      if (!body || !Array.isArray(body.items) || body.items.length<1 || body.items.length>30) return json({error:"invalid_order"},400);
      const customer = body.customer && typeof body.customer==="object" ? body.customer as Record<string,unknown> : {};
      const name=String(customer.name||"").trim(), phone=String(customer.phone||"").trim(), address=String(customer.address||"").trim(), note=String(customer.note||"").trim();
      if (!name || name.length>200 || !phone || phone.length>50 || !address || address.length>2000 || note.length>1000) return json({error:"invalid_customer_data"},400);
      const seenProducts=new Set<string>();
      const items:{id:string;sku:string;name:string;qty:number;price:number;line:number}[]=[];
      let subtotal=0;
      for (const raw of body.items) {
        if (!raw || typeof raw!=="object") return json({error:"invalid_item"},400);
        const x=raw as Record<string,unknown>, productId=String(x.product_id||""), qty=Number(x.quantity);
        if (!productId || !Number.isFinite(qty)||qty<=0||qty>10000) return json({error:"invalid_quantity"},400);
        if(seenProducts.has(productId))return json({error:"duplicate_product"},400);seenProducts.add(productId);
        const p=await env.DB.prepare("SELECT id,sku,name_th,selling_price_satang,stock_quantity,is_active,item_type FROM products WHERE id=?").bind(productId).first<{id:string;sku:string;name_th:string;selling_price_satang:number;stock_quantity:number;is_active:number;item_type:string}>();
        if (!p||p.is_active!==1||p.item_type!=="product") return json({error:"product_unavailable",product_id:productId},400);
        if (p.stock_quantity<qty) return json({error:"insufficient_stock",product_name:p.name_th,available:p.stock_quantity},409);
        const line=Math.round(p.selling_price_satang*qty);
        if (!Number.isSafeInteger(line)||line<0) return json({error:"invalid_amount"},400);
        subtotal+=line;items.push({id:p.id,sku:p.sku,name:p.name_th,qty,price:p.selling_price_satang,line});
      }
      const shipRows=await env.DB.prepare("SELECT key,value FROM store_settings WHERE key IN ('shipping_fee_satang','free_shipping_min_satang')").all<{key:string;value:string}>();
      const shipCfg=Object.fromEntries((shipRows.results||[]).map(x=>[x.key,Number(x.value)]));
      const freeMin=Number.isFinite(shipCfg.free_shipping_min_satang)?shipCfg.free_shipping_min_satang:0;
      const shipping=freeMin>0&&subtotal>=freeMin?0:(Number.isFinite(shipCfg.shipping_fee_satang)?shipCfg.shipping_fee_satang:0);
      if(!Number.isSafeInteger(shipping)||shipping<0||shipping>100000000)return json({error:"invalid_shipping_configuration"},500);
      const total=subtotal+shipping;
      if (!Number.isSafeInteger(total)||total>100000000000) return json({error:"invalid_total"},400);
      const id=crypto.randomUUID(), orderNo="WSO-"+new Date().toISOString().slice(0,10).replace(/-/g,"")+"-"+crypto.randomUUID().slice(0,6).toUpperCase();
      const statements=[env.DB.prepare(`INSERT INTO store_orders(id,order_no,customer_name,customer_phone,shipping_address,customer_note,subtotal_satang,shipping_fee_satang,total_satang) VALUES(?,?,?,?,?,?,?,?,?)`).bind(id,orderNo,name,phone,address,note,subtotal,shipping,total),
        ...items.map(x=>env.DB.prepare(`INSERT INTO store_order_items(id,order_id,product_id,sku_snapshot,name_snapshot,quantity,unit_price_satang,line_total_satang) VALUES(?,?,?,?,?,?,?,?)`).bind(crypto.randomUUID(),id,x.id,x.sku,x.name,x.qty,x.price,x.line))];
      await env.DB.batch(statements);
      return json({order:{id,order_no:orderNo,subtotal_satang:subtotal,shipping_fee_satang:shipping,total_satang:total,payment_status:"pending",order_status:"pending_payment"}},201);
    }

    const storeSlipMatch=url.pathname.match(/^\/api\/storefront\/orders\/([a-f0-9-]+)\/slip$/i);
    if (storeSlipMatch && req.method==="POST") {
      const body=await readBody(req);if(!body)return json({error:"invalid_json"},400);
      const orderId=storeSlipMatch[1],fileName=String(body.file_name||"payment-slip"),mime=String(body.mime_type||"");
      const data=String(body.file_data||"");
      if(!["image/jpeg","image/png","image/webp","application/pdf"].includes(mime)||data.length>1600000||!data) return json({error:"invalid_slip_file"},400);
      const exists=await env.DB.prepare("SELECT id FROM store_orders WHERE id=?").bind(orderId).first();
      if(!exists)return json({error:"order_not_found"},404);
      await env.DB.prepare("INSERT INTO store_payment_slips(id,order_id,file_name,mime_type,file_data) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),orderId,fileName.slice(0,180),mime,data).run();
      await env.DB.prepare("UPDATE store_orders SET payment_status='slip_uploaded',updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(orderId).run();
      return json({ok:true});
    }

    if (url.pathname === "/api/storefront/admin/settings" && req.method === "GET") {
      if(!await userFor(req,env))return json({error:"unauthorized"},401);
      const r=await env.DB.prepare("SELECT key,value FROM store_settings").all<{key:string;value:string}>();
      return json({settings:Object.fromEntries((r.results||[]).map(x=>[x.key,x.value]))});
    }
    if (url.pathname === "/api/storefront/admin/settings" && req.method === "PUT") {
      if(!await userFor(req,env))return json({error:"unauthorized"},401);
      const body=await readBody(req);if(!body)return json({error:"invalid_json"},400);
      const allowed=["store_name","promptpay_id","promptpay_type","shipping_fee_satang","free_shipping_min_satang","phone","line_id"];
      const statements=[];
      for(const key of allowed){if(body[key]!==undefined){const value=String(body[key]).trim();if(value.length>300)return json({error:"setting_too_long"},400);statements.push(env.DB.prepare("INSERT INTO store_settings(key,value,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP").bind(key,value));}}
      if(statements.length)await env.DB.batch(statements);
      return json({ok:true});
    }

    if (url.pathname === "/api/storefront/admin/products" && req.method === "GET") {
      if(!await userFor(req,env))return json({error:"unauthorized"},401);
      const r=await env.DB.prepare(`SELECT p.*,COALESCE(m.category,'อื่น ๆ') category,m.image_url,m.description,m.is_featured FROM products p LEFT JOIN store_product_meta m ON m.product_id=p.id ORDER BY p.created_at DESC LIMIT 500`).all();
      return json({products:r.results||[]});
    }
    if (url.pathname === "/api/storefront/admin/products" && req.method === "POST") {
      const user=await userFor(req,env);if(!user)return json({error:"unauthorized"},401);
      const b=await readBody(req);if(!b)return json({error:"invalid_json"},400);
      const sku=String(b.sku||"").trim(),name=String(b.name_th||"").trim(),price=Number(b.selling_price_satang||0),stock=Number(b.stock_quantity||0);
      if(!sku||sku.length>80||!name||name.length>200||!Number.isSafeInteger(price)||price<0||!Number.isFinite(stock)||stock<0)return json({error:"invalid_product"},400);
      const id=crypto.randomUUID();
      try{
        await env.DB.batch([
          env.DB.prepare(`INSERT INTO products(id,sku,name_th,name_en,item_type,unit_name_th,selling_price_satang,average_cost_satang,stock_quantity,track_stock,is_active,notes) VALUES(?,?,?,?,'product',?,?,0,?,1,1,?)`).bind(id,sku,name,String(b.name_en||"").slice(0,200),String(b.unit_name_th||"ชิ้น").slice(0,30),price,stock,String(b.notes||"").slice(0,1000)),
          env.DB.prepare("INSERT INTO store_product_meta(product_id,category,image_url,description,is_featured) VALUES(?,?,?,?,?)").bind(id,String(b.category||"อื่น ๆ").slice(0,100),String(b.image_url||"").slice(0,2000),String(b.description||"").slice(0,2000),b.is_featured?1:0)
        ]);
        await audit(env,user.id,"create",id,null,{sku,name});
        return json({id},201);
      }catch{return json({error:"product_create_failed"},400);}
    }

    const adminProductMatch=url.pathname.match(/^\/api\/storefront\/admin\/products\/([a-f0-9-]+)$/i);
    if(adminProductMatch){
      const user=await userFor(req,env);if(!user)return json({error:"unauthorized"},401);
      const id=adminProductMatch[1];
      const old=await env.DB.prepare("SELECT * FROM products WHERE id=?").bind(id).first<Record<string,unknown>>();
      if(!old)return json({error:"product_not_found"},404);
      if(req.method==="PUT"){
        const b=await readBody(req);if(!b)return json({error:"invalid_json"},400);
        const name=String(b.name_th||"").trim(),price=Number(b.selling_price_satang||0),stock=Number(b.stock_quantity||0);
        if(!name||name.length>200||!Number.isSafeInteger(price)||price<0||!Number.isFinite(stock)||stock<0)return json({error:"invalid_product"},400);
        await env.DB.batch([
          env.DB.prepare("UPDATE products SET name_th=?,name_en=?,selling_price_satang=?,stock_quantity=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(name,String(b.name_en||"").slice(0,200),price,stock,id),
          env.DB.prepare("INSERT INTO store_product_meta(product_id,category,image_url,description,is_featured) VALUES(?,?,?,?,?) ON CONFLICT(product_id) DO UPDATE SET category=excluded.category,image_url=excluded.image_url,description=excluded.description,is_featured=excluded.is_featured,updated_at=CURRENT_TIMESTAMP").bind(id,String(b.category||"อื่น ๆ").slice(0,100),String(b.image_url||"").slice(0,2000),String(b.description||"").slice(0,2000),b.is_featured?1:0)
        ]);
        return json({ok:true});
      }
      if(req.method==="DELETE"){await env.DB.prepare("UPDATE products SET is_active=0,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(id).run();return json({ok:true});}
      return json({error:"method_not_allowed"},405);
    }

    const slipViewMatch=url.pathname.match(/^\/api\/storefront\/admin\/orders\/([a-f0-9-]+)\/slip$/i);
    if(slipViewMatch&&req.method==="GET"){
      if(!await userFor(req,env))return json({error:"unauthorized"},401);
      const slip=await env.DB.prepare("SELECT id,file_name,mime_type,file_data,uploaded_at,review_status FROM store_payment_slips WHERE order_id=? ORDER BY uploaded_at DESC LIMIT 1").bind(slipViewMatch[1]).first();
      return slip?json({slip}):json({error:"slip_not_found"},404);
    }

    if(url.pathname==="/api/storefront/admin/orders"&&req.method==="GET"){
      if(!await userFor(req,env))return json({error:"unauthorized"},401);
      const r=await env.DB.prepare("SELECT * FROM store_orders ORDER BY created_at DESC LIMIT 300").all();
      return json({orders:r.results||[]});
    }
    const reviewMatch=url.pathname.match(/^\/api\/storefront\/admin\/orders\/([a-f0-9-]+)$/i);
    if(reviewMatch&&req.method==="PUT"){
      const user=await userFor(req,env);if(!user)return json({error:"unauthorized"},401);
      const id=reviewMatch[1],b=await readBody(req);if(!b)return json({error:"invalid_json"},400);
      const payment=String(b.payment_status||"pending"),status=String(b.order_status||"pending_payment"),tracking=String(b.tracking_no||"");
      if(!["pending","verified","rejected"].includes(payment)||!["pending_payment","paid","processing","shipped","completed","cancelled"].includes(status)||tracking.length>100)return json({error:"invalid_order_status"},400);
      const current=await env.DB.prepare("SELECT order_status,sale_id,order_no,customer_name,subtotal_satang,total_satang FROM store_orders WHERE id=?").bind(id).first<{order_status:string;sale_id:string|null;order_no:string;customer_name:string;subtotal_satang:number;total_satang:number}>();
      if(!current)return json({error:"order_not_found"},404);
      const paidStates=["paid","processing","shipped","completed"];
      if(paidStates.includes(status)&&payment!=="verified")return json({error:"payment_not_verified"},409);
      if(paidStates.includes(current.order_status)&&status==="cancelled")return json({error:"paid_order_requires_manual_refund"},409);
      if(paidStates.includes(status)&&!current.sale_id){
        const lines=await env.DB.prepare("SELECT oi.product_id,oi.sku_snapshot,oi.name_snapshot,oi.quantity,oi.unit_price_satang,oi.line_total_satang,p.stock_quantity,p.average_cost_satang FROM store_order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id=?").bind(id).all<{product_id:string;sku_snapshot:string;name_snapshot:string;quantity:number;unit_price_satang:number;line_total_satang:number;stock_quantity:number;average_cost_satang:number}>();
        for(const line of lines.results||[])if(line.stock_quantity<line.quantity)return json({error:"insufficient_stock",product_id:line.product_id},409);
        const saleId=crypto.randomUUID(),accountId="store-promptpay-account",saleDate=new Date().toISOString().slice(0,10);
        const costTotal=(lines.results||[]).reduce((sum,line)=>sum+Math.round(line.quantity*line.average_cost_satang),0);
        const grossProfit=current.subtotal_satang-costTotal;
        const statements=[
          env.DB.prepare("INSERT OR IGNORE INTO cash_accounts(id,name,account_type,opening_balance_satang,current_balance_satang,is_active) VALUES(?,?,'bank',0,0,1)").bind(accountId,"รับชำระ PromptPay ร้านค้าออนไลน์"),
          env.DB.prepare("INSERT INTO sales(id,receipt_no,customer_id,sale_date,due_date,credit_days,payment_terms,subtotal_satang,discount_satang,total_satang,cost_total_satang,gross_profit_satang,paid_total_satang,balance_due_satang,status,note,created_by) VALUES(?,?,NULL,?,NULL,0,'cash',?,0,?,?,?,?,0,'completed',?,?)").bind(saleId,"WEB-"+current.order_no,saleDate,current.subtotal_satang,current.total_satang,costTotal,grossProfit,current.total_satang,"คำสั่งซื้อออนไลน์ "+current.order_no,user.id),
          ...(lines.results||[]).map(line=>env.DB.prepare("INSERT INTO sale_items(id,sale_id,product_id,item_name_snapshot,item_type_snapshot,quantity,unit_price_satang,discount_satang,line_total_satang,unit_cost_snapshot_satang,line_cost_snapshot_satang,gross_profit_snapshot_satang) VALUES(?,?,?,?,'product',?,?,0,?,?,?,?)").bind(crypto.randomUUID(),saleId,line.product_id,line.name_snapshot,line.quantity,line.unit_price_satang,line.line_total_satang,line.average_cost_satang,Math.round(line.quantity*line.average_cost_satang),line.line_total_satang-Math.round(line.quantity*line.average_cost_satang))),
          env.DB.prepare("INSERT INTO payments(id,sale_id,cash_account_id,payment_date,amount_satang,payment_method,reference_no,note) VALUES(?,?,?,?,?,'bank_transfer',?,?)").bind(crypto.randomUUID(),saleId,accountId,saleDate,current.total_satang,current.order_no,"PromptPay online store"),
          env.DB.prepare("UPDATE cash_accounts SET current_balance_satang=current_balance_satang+? WHERE id=?").bind(current.total_satang,accountId),
          ...(lines.results||[]).flatMap(line=>[
            env.DB.prepare("UPDATE products SET stock_quantity=stock_quantity-?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND stock_quantity>=?").bind(line.quantity,line.product_id,line.quantity),
            env.DB.prepare("INSERT INTO stock_movements(id,product_id,movement_type,quantity_change,unit_cost_satang,total_cost_satang,reference_type,reference_id,note) VALUES(?,?,'sale',?,?,?,'store_order',?,?)").bind(crypto.randomUUID(),line.product_id,-line.quantity,line.average_cost_satang,Math.round(line.quantity*line.average_cost_satang),id,"ตัดสต็อกจากคำสั่งซื้อออนไลน์")
          ]),
          env.DB.prepare("UPDATE store_orders SET sale_id=? WHERE id=?").bind(saleId,id)
        ];
        await env.DB.batch(statements);
      }
      await env.DB.prepare("UPDATE store_orders SET payment_status=?,order_status=?,tracking_no=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(payment,status,tracking,id).run();
      return json({ok:true});
    }

    return json({ error: "not_found" }, 404);
  },
};
