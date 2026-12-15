// Browser-side event helper used by the site's shared measurement code.
const SITE_EVENT_NAMES = ["task_start", "task_complete", "export", "cta_click", "purchase", "page_view"];

function isSiteEventName(name) {
  return SITE_EVENT_NAMES.indexOf(name) !== -1;
}

function reportClarity(name) {
  try {
    if (typeof window !== "undefined" && typeof window.clarity === "function") {
      window.clarity("event", name);
      window.clarity("set", "funnel_step", name);
    }
  } catch (error) {
    // Analytics failures must not interrupt the visitor's action.
  }
}

function eventUrl() {
  return "/api/_site/events";
}

function postEvent(event) {
  const body = JSON.stringify({
    name: event.name,
    path: event.path || (typeof location !== "undefined" ? location.pathname : "/"),
    props: event.props || {},
    sid: event.sid || "",
  });
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon(eventUrl(), new Blob([body], { type: "application/json" }));
      return;
    }
    if (typeof fetch === "function") {
      fetch(eventUrl(), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        keepalive: true,
        credentials: "same-origin",
      }).catch(function () {});
    }
  } catch (error) {
    // The event endpoint is best effort and must never block the site.
  }
}

function track(name, props, sid) {
  if (!isSiteEventName(name)) return;
  const event = {
    name: name,
    path: typeof location !== "undefined" ? location.pathname : "/",
    props: props || {},
    sid: sid || "",
    at: new Date().toISOString(),
  };
  try {
    window.__shipsiteEvents = window.__shipsiteEvents || [];
    window.__shipsiteEvents.push({ name: event.name, path: event.path, at: event.at });
  } catch (error) {}
  reportClarity(event.name);
  try {
    if (typeof window.gtag === "function") window.gtag("event", event.name, event.props);
  } catch (error) {}
  try {
    if (typeof window.plausible === "function") window.plausible(event.name, { props: event.props });
  } catch (error) {}
  postEvent(event);
}

export { SITE_EVENT_NAMES, isSiteEventName, track };
