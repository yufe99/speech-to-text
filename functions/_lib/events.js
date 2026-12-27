// Shipsite measurement events — shared helper for the Pages Functions.
//
// The live site's Worker may bind a D1 database that owns the
// shipsite_events table. The binding name is looked up at request time;
// this module assumes no name and no database id. When no readable event
// database is bound, the route answers 503 and stores nothing.

const EVENT_NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;
const VISIT_ID_RE = /^[0-9a-f]{16}$/;
const MAX_PATH = 1024;
const MAX_PROP_KEYS = 20;
const MAX_PROP_TEXT = 200;

// Browser events the kit may post. Server-only payment and checkout events
// are deliberately absent: the Worker writes those itself with an evs_ id.
const CLIENT_EVENT_NAMES = new Set([
  "page_view",
  "task_start",
  "task_complete",
  "task_error",
  "export",
  "cta_click",
  "paywall_shown",
  "tool_job",
  "review_submitted",
  "first_paid_use",
]);

const SERVER_ONLY_EVENT_NAMES = new Set([
  "purchase",
  "refund",
  "paid_task",
  "checkout_started",
  "checkout_completed",
  "checkout_expired",
  "payment_failed",
  "checkout_error",
]);

function json(body, status, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...extraHeaders },
  });
}

function cleanPath(value) {
  if (typeof value !== "string") return "/";
  const path = value.split("?")[0].split("#")[0].slice(0, MAX_PATH);
  return path.startsWith("/") ? path : "/";
}

function cleanSid(value) {
  return typeof value === "string" && VISIT_ID_RE.test(value) ? value : "";
}

function cleanProps(value) {
  const out = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  let count = 0;
  for (const [key, raw] of Object.entries(value)) {
    if (count >= MAX_PROP_KEYS) break;
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(key)) continue;
    if (typeof raw === "string") {
      if (raw.length > MAX_PROP_TEXT) continue;
      out[key] = raw;
    } else if (typeof raw === "number" && Number.isFinite(raw)) {
      out[key] = raw;
    } else if (typeof raw === "boolean") {
      out[key] = raw;
    }
    count += 1;
  }
  return out;
}

function normalizeClientEvent(input) {
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  if (!EVENT_NAME_RE.test(name)) return null;
  if (SERVER_ONLY_EVENT_NAMES.has(name) || !CLIENT_EVENT_NAMES.has(name)) return null;
  return {
    name,
    path: cleanPath(input.path),
    props: cleanProps(input.props),
    sid: cleanSid(input.sid),
  };
}

async function readEventInput(request) {
  let raw;
  try {
    raw = await request.text();
  } catch {
    return null;
  }
  const text = raw.trim();
  if (!text) return null;
  const type = (request.headers.get("content-type") || "").toLowerCase();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    if (!type.includes("json") && EVENT_NAME_RE.test(text)) {
      body = { name: text };
    } else {
      return null;
    }
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  return body;
}

function randomHex16() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function d1Candidates(env) {
  const candidates = [];
  if (!env || typeof env !== "object") return candidates;
  for (const key of Object.keys(env)) {
    if (key.toLowerCase().includes("billing")) continue;
    const value = env[key];
    if (value && typeof value.prepare === "function") candidates.push(value);
  }
  return candidates;
}

async function insertEvent(env, event) {
  const candidates = d1Candidates(env);
  if (!candidates.length) return false;
  const sql = "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)";
  const params = [event.id, event.name, event.path, event.props, event.occurred_at, event.sid];
  for (const db of candidates) {
    try {
      const statement = db.prepare(sql);
      const bound = typeof statement.bind === "function" ? statement.bind(...params) : statement;
      const result = await bound.run(...(typeof statement.bind === "function" ? [] : params));
      if (!result || result.success !== false) return true;
    } catch {
      // A candidate without a readable shipsite_events table is not the
      // event store. Try the next bound database, never write elsewhere.
    }
  }
  return false;
}

async function storeEvent(env, event, idPrefix = "evt") {
  const record = {
    id: `${idPrefix}_${randomHex16()}`,
    name: event.name,
    path: event.path,
    props: JSON.stringify(event.props ?? {}),
    occurred_at: new Date().toISOString(),
    sid: event.sid || "",
  };
  const stored = await insertEvent(env, record);
  return stored ? record : null;
}

export function isClientEventName(name) {
  return typeof name === "string" && CLIENT_EVENT_NAMES.has(name) && !SERVER_ONLY_EVENT_NAMES.has(name);
}

export function isServerOnlyEventName(name) {
  return typeof name === "string" && SERVER_ONLY_EVENT_NAMES.has(name);
}

export async function recordSiteEvent(env, event) {
  const normalized = normalizeClientEvent(event);
  if (!normalized) return null;
  return storeEvent(env, normalized);
}

export async function recordServerEvent(env, event) {
  const name = typeof event?.name === "string" ? event.name.trim() : "";
  if (!SERVER_ONLY_EVENT_NAMES.has(name)) return null;
  return storeEvent(env, {
    name,
    path: cleanPath(event.path),
    props: cleanProps(event.props),
    sid: cleanSid(event.sid),
  }, "evs");
}

export async function handleSiteEvents(request, env) {
  if (request.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405, { allow: "POST" });
  }
  const input = await readEventInput(request);
  const event = input ? normalizeClientEvent(input) : null;
  if (!event) return json({ error: "invalid_event" }, 400);
  const stored = await storeEvent(env, event);
  if (!stored) return json({ error: "events_unavailable" }, 503);
  return new Response(null, { status: 204 });
}
