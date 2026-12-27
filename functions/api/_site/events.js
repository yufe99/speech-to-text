// POST /api/_site/events — more specific than the /api/* catch-all.
// The helper owns validation, the request-time D1 lookup and the 503 when
// no readable event database is bound.
import { handleSiteEvents } from "../../_lib/events.js";

export async function onRequest(context) {
  return handleSiteEvents(context.request, context.env);
}
