// Site measurement endpoint for browser events.
import { handleSiteEvents } from "../../_lib/site-events.js";

export async function onRequest(context) {
  return handleSiteEvents(context.request, context.env);
}
