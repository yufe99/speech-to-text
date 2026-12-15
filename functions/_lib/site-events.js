// Shared handling for browser-originated Shipsite measurement events.
const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;
const RESERVED_EVENTS = new Set(["checkout_started", "checkout_completed", "purchase", "refund"]);
const MAX_BODY_BYTES = 64 * 1024;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function jsonError(error, status, hint) {
  return json({ error, ...(hint ? { hint } : {}) }, status);
}

function findD1(env) {
  if (!env || typeof env !== "object") return null;
  if (env.DB && typeof env.DB.prepare === "function") return env.DB;
  for (const [name, binding] of Object.entries(env)) {
    if (name === "D1" || name.endsWith("_DB") || name.endsWith("_DATABASE")) {
      if (binding && typeof binding.prepare === "function") return binding;
    }
  }
  for (const binding of Object.values(env)) {
    if (binding && typeof binding.prepare === "function") return binding;
  }
  return null;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function cleanProps(value) {
  if (!isPlainObject(value)) return {};
  const props = {};
  for (const [key, item] of Object.entries(value)) {
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(key)) continue;
    if (typeof item === "string") props[key] = item.slice(0, 200);
    else if (typeof item === "boolean") props[key] = item;
    else if (typeof item === "number" && Number.isFinite(item)) props[key] = item;
  }
  return props;
}

function normalizePath(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value.split(/[?#]/, 1)[0].slice(0, 512);
}

function normalizeSid(value) {
  return typeof value === "string" && /^[0-9a-f]{16}$/.test(value) ? value : "";
}

function normalizeOccurredAt(value) {
  if (value !== undefined && value !== null && value !== "") {
    const parsed = Date.parse(String(value));
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString();
  }
  return new Date().toISOString();
}

async function readPayload(request) {
  const contentType = request.headers.get("content-type") || "";
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return { error: "payload_too_large" };
  if (contentType.includes("application/json")) {
    try { return { body: JSON.parse(raw) }; } catch { return { error: "invalid_json" }; }
  }
  const text = raw.trim();
  if (!text) return { error: "invalid_payload" };
  if (text.startsWith("{")) {
    try { return { body: JSON.parse(text) }; } catch { return { error: "invalid_json" }; }
  }
  return { body: { name: text, path: "/", props: {}, sid: "" } };
}

function validateBody(body) {
  if (!isPlainObject(body)) return { error: "invalid_payload" };
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!EVENT_NAME.test(name)) return { error: "invalid_event_name" };
  if (RESERVED_EVENTS.has(name)) return { error: "reserved_event" };
  const occurredAt = normalizeOccurredAt(body.occurred_at);
  return {
    body: {
      name,
      path: normalizePath(body.path),
      props: cleanProps(body.props),
      occurred_at: occurredAt,
      sid: normalizeSid(body.sid),
    },
  };
}

function eventId() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return "evt_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function handleSiteEvents(request, env) {
  if (request.method !== "POST") return jsonError("method_not_allowed", 405);
  const db = findD1(env);
  if (!db) return jsonError("event_database_unavailable", 503, "The site has no event database bound.");
  const payload = await readPayload(request);
  if (payload.error) return jsonError(payload.error, 400);
  const validated = validateBody(payload.body);
  if (validated.error) {
    return validated.error === "reserved_event"
      ? jsonError(validated.error, 400, "This event is recorded only by the Worker after a verified payment.")
      : jsonError(validated.error, 400);
  }
  const row = validated.body;
  const id = eventId();
  try {
    await db.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(id, row.name, row.path, JSON.stringify(row.props), row.occurred_at, row.sid)
      .run();
  } catch {
    return jsonError("event_database_unavailable", 503, "The event database could not be read or written.");
  }
  return json({ ok: true, id }, 202);
}
