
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

    return json({ error: "not_found" }, 404);
  },
};
