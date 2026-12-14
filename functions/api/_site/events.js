// Browser-owned site events. Payment events are written by trusted Worker
// handlers and must never be accepted from the public event route.
const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;
const RESERVED_EVENT_NAMES = new Set([
  "checkout_started",
  "checkout_completed",
  "purchase",
  "refund",
]);
const MAX_PATH_LENGTH = 2048;
const MAX_PROPS_BYTES = 4096;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function eventId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `evt_${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

function databaseBinding(env) {
  const candidates = [env.DB, env.D1, env.SHIPSITE_DB, env.SITESITE_DB];
  return candidates.find((binding) => binding && typeof binding.prepare === "function");
}

function validPath(value) {
  return typeof value === "string"
    && value.length > 0
    && value.length <= MAX_PATH_LENGTH
    && !value.includes("\0")
    && !value.includes("\r")
    && !value.includes("\n");
}

function validProps(value) {
  if (value === undefined || value === null) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  let serialized;
  try {
    serialized = JSON.stringify(value);
  } catch {
    return null;
  }
  if (!serialized || new TextEncoder().encode(serialized).byteLength > MAX_PROPS_BYTES) return null;
  return serialized;
}

async function ensureTable(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS shipsite_events (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      props TEXT NOT NULL DEFAULT '{}',
      occurred_at TEXT NOT NULL
    )
  `).run();
  await db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at
    ON shipsite_events (occurred_at)
  `).run();
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "invalid_payload" }, 400);
  }

  const name = typeof body.name === "string" ? body.name : "";
  if (!EVENT_NAME.test(name)) {
    return json({ error: "invalid_event_name" }, 400);
  }
  if (RESERVED_EVENT_NAMES.has(name)) {
    return json({ error: "reserved_event_name" }, 400);
  }
  if (!validPath(body.path)) {
    return json({ error: "invalid_event_path" }, 400);
  }

  const props = validProps(body.props);
  if (props === null) {
    return json({ error: "invalid_event_props" }, 400);
  }

  const db = databaseBinding(env);
  if (!db) {
    return json({ error: "d1_not_bound", hint: "Bind the site's existing D1 database in the Worker environment." }, 503);
  }

  try {
    await ensureTable(db);
    const id = eventId();
    const occurredAt = new Date().toISOString();
    await db.prepare(`
      INSERT INTO shipsite_events (id, name, path, props, occurred_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind(id, name, body.path, props, occurredAt).run();
    return json({ ok: true, id, name, path: body.path, occurred_at: occurredAt }, 201);
  } catch (error) {
    console.error("site event storage failed", error instanceof Error ? error.message : "unknown error");
    return json({ error: "site_event_storage_failed" }, 500);
  }
}
