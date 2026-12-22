// 301 redirect: /pages/transcribe.html -> the home transcription tool.
//
// The transcribe page's content was merged into the home page
// (strat-2026-12-22-3dd2c00e), so this route now answers with a real 301
// instead of serving a duplicate. Deliberately standalone: nothing is
// imported from ../_lib/api.js, so API changes can never affect it, and no
// wrangler binding or env var is read.
//
// The functions/ file path is what maps this handler to the
// /pages/transcribe.html route. A 301 (never a 200 HTML meta-refresh or JS
// redirect page) is what actually moves the search signal to the home page.

const HOME_TOOL_URL = "/#tool";

export function onRequest({ request }) {
  // Absolute Location built from the incoming request, so the same handler
  // works on production (speechtotext.biz) and on preview deployments.
  const location = new URL(HOME_TOOL_URL, request.url).toString();
  // GET and HEAD both answer 301 with the Location header and an empty body;
  // the request method is passed through untouched rather than rewritten to
  // GET, and HEAD stays body-less by definition.
  return new Response(null, {
    status: 301,
    headers: {
      location,
      "cache-control": "public, max-age=3600",
    },
  });
}
