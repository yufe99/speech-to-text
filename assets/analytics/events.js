/*!
 * Speech to Text — one client event helper for site_events.
 *
 * Every measurement of this site goes through one helper, emitEvent:
 *   - window.clarity?.("event", name) then window.clarity?.("set", "funnel_step", name)
 *   - gtag / plausible when the page has loaded them (production only)
 *   - one keepalive POST to /api/_site/events (production host only)
 *
 * The POST happens once, never in a batch, never retried. A 404 or 503 answer
 * from the route (the Worker may not have the event table yet) is ignored: the
 * helper never throws and never blocks the page.
 *
 * Six call sites only: page_view on load, task_start when transcription starts,
 * task_complete when a transcript result appears, export when a download is
 * pressed, cta_click on the upgrade / buy buttons, purchase when the visitor
 * comes back from a completed checkout. Nothing is emitted on a preview host
 * or localhost, and nothing in the "none" measurement mode.
 */
(function () {
  "use strict";

  var ENDPOINT = "/api/_site/events";
  var PRODUCTION_HOSTS = { "speechtotext.biz": true, "www.speechtotext.biz": true };
  var SID_KEY = "shipsite_sid";
  var SID_AT_KEY = "shipsite_sid_at";
  var SID_TTL_MS = 30 * 60 * 1000;
  var MAX_PROPS = 8;
  var MAX_STRING = 80;

  var consented = false;
  var memorySid = "";

  /* ---------- environment ---------- */

  function isProduction() {
    try {
      return PRODUCTION_HOSTS[String(location.hostname || "").toLowerCase()] === true;
    } catch (e) {
      return false;
    }
  }

  /* aggregate (default) sends no visit id and keeps nothing in the browser;
     session needs the visitor's consent before anything is sent. */
  function measurementMode() {
    var mode = "";
    try {
      var root = document.documentElement;
      mode = (root && (root.getAttribute("data-shipsite-measurement") ||
        root.getAttribute("data-shipsite-analytics"))) || "";
    } catch (e) {
      mode = "";
    }
    mode = String(mode).toLowerCase();
    if (mode === "none" || mode === "session" || mode === "aggregate") return mode;
    return "aggregate";
  }

  function randomHex16() {
    try {
      var c = window.crypto || window.msCrypto;
      if (!c || typeof c.getRandomValues !== "function") return "";
      var bytes = new Uint8Array(8);
      c.getRandomValues(bytes);
      var out = "";
      for (var i = 0; i < bytes.length; i++) out += ("0" + bytes[i].toString(16)).slice(-2);
      return out;
    } catch (e) {
      return "";
    }
  }

  function visitId() {
    if (measurementMode() !== "session" || !consented) return "";
    var now = Date.now();
    try {
      var sid = sessionStorage.getItem(SID_KEY);
      var at = Number(sessionStorage.getItem(SID_AT_KEY) || 0);
      if (!sid || !/^[a-f0-9]{16}$/.test(sid) || !at || now - at > SID_TTL_MS) {
        sid = randomHex16();
        if (!sid) return "";
        sessionStorage.setItem(SID_KEY, sid);
      }
      sessionStorage.setItem(SID_AT_KEY, String(now));
      return sid;
    } catch (e) {
      if (!memorySid) memorySid = randomHex16();
      return memorySid;
    }
  }

  /* ---------- payload ---------- */

  /* Short scalars only: a format, a plan id, a mode. No text the visitor typed. */
  function sanitizeProps(input) {
    var out = {};
    if (!input || typeof input !== "object" || Object.prototype.toString.call(input) === "[object Array]") {
      return out;
    }
    var count = 0;
    for (var key in input) {
      if (!Object.prototype.hasOwnProperty.call(input, key)) continue;
      if (count >= MAX_PROPS) break;
      var cleanKey = String(key).toLowerCase().replace(/[^a-z0-9_]/g, "");
      if (!cleanKey) continue;
      var value = input[key];
      var type = typeof value;
      if (type === "string") {
        value = value.slice(0, MAX_STRING);
      } else if (type === "number") {
        if (!isFinite(value)) continue;
      } else if (type !== "boolean") {
        continue;
      }
      out[cleanKey] = value;
      count++;
    }
    return out;
  }

  function postEvent(body) {
    var payload;
    try {
      payload = JSON.stringify(body);
    } catch (e) {
      return;
    }
    try {
      var pending = window.fetch(ENDPOINT, {
        method: "POST",
        keepalive: true,
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: payload
      });
      /* 404 / 503 resolve as a normal response; a network failure must not
         surface as an unhandled rejection. Either way: no retry. */
      if (pending && typeof pending.catch === "function") {
        pending.catch(function () { /* the page keeps working */ });
      }
    } catch (e) {
      /* fetch unavailable: nothing to report */
    }
  }

  /* ---------- the one helper ---------- */

  var emitEvent = function (name, props) {
    name = String(name || "");
    if (!name) return;
    if (!isProduction()) return;                    // never from previews or localhost
    if (measurementMode() === "none") return;       // privacy setting: no analytics

    var clean = sanitizeProps(props);

    try { window.clarity?.("event", name); } catch (e) { /* Clarity not loaded */ }
    try { window.clarity?.("set", "funnel_step", name); } catch (e) { /* Clarity not loaded */ }

    try {
      if (typeof window.gtag === "function") window.gtag("event", name, clean);
    } catch (e) { /* GA4 not loaded */ }
    try {
      if (typeof window.plausible === "function") window.plausible(name, { props: clean });
    } catch (e) { /* Plausible not loaded */ }
    try {
      window.__shipsiteEvents = window.__shipsiteEvents || [];
      window.__shipsiteEvents.push({ name: name, path: location.pathname, at: new Date().toISOString() });
    } catch (e) { /* page-owned list only */ }

    postEvent({
      name: name,
      path: location.pathname,
      props: clean,
      occurred_at: new Date().toISOString(),
      sid: visitId()
    });
  };

  /* ---------- props per call site ---------- */

  function pageViewProps() {
    var props = {};
    var host = "";
    try {
      host = document.referrer ? new URL(document.referrer).hostname : "";
    } catch (e) {
      host = "";
    }
    var sameHost = host && host.toLowerCase() === String(location.hostname || "").toLowerCase();
    var reloaded = false;
    try {
      var nav = performance.getEntriesByType("navigation")[0];
      reloaded = !!(nav && nav.type === "reload");
    } catch (e) {
      reloaded = false;
    }
    if (!sameHost && !reloaded) {
      props.entrance = true;
      if (host) props.referrer = host.toLowerCase();
      try {
        var utm = new URLSearchParams(location.search).get("utm_source");
        if (utm && /^[a-z0-9.\-_]{1,40}$/i.test(utm)) props.utm_source = utm.toLowerCase();
      } catch (e) { /* no query string */ }
    }
    return props;
  }

  function taskStartProps(el) {
    var props = {};
    var mode = (el.getAttribute && el.getAttribute("data-shipsite-mode")) || "";
    if (!mode) mode = el.id === "cloudBtn" ? "cloud" : "browser";
    mode = String(mode).toLowerCase();
    if (/^[a-z]{1,10}$/.test(mode)) props.mode = mode;
    return props;
  }

  function exportProps(el) {
    var props = {};
    var format = "";
    try {
      var name = el.getAttribute("download") || "";
      var ext = /\.([a-z0-9]{1,6})$/i.exec(name);
      if (ext) format = ext[1].toLowerCase();
    } catch (e) { /* no download name yet */ }
    if (!format && el.id) {
      if (el.id.indexOf("Txt") > -1) format = "txt";
      else if (el.id.indexOf("Srt") > -1) format = "srt";
      else if (el.id.indexOf("Vtt") > -1) format = "vtt";
    }
    if (/^(txt|srt|vtt|docx|pdf)$/.test(format)) props.format = format;
    return props;
  }

  function ctaProps(el) {
    var props = {};
    var plan = String(el.getAttribute("data-checkout-plan") || el.getAttribute("data-panel-checkout") || "").toLowerCase();
    if (/^(monthly|yearly|pro|free)$/.test(plan)) props.plan = plan;
    var moment = String(el.getAttribute("data-shipsite-moment") || "").toLowerCase();
    if (/^[a-z]{1,20}$/.test(moment)) props.moment = moment;
    var offer = String(el.getAttribute("data-shipsite-offer") || "").toLowerCase();
    if (/^[a-z0-9][a-z0-9_.-]{0,39}$/.test(offer)) props.offer = offer;
    return props;
  }

  function resultMode(el) {
    if (el.id === "cloudResult") return "cloud";
    var marked = (el.getAttribute && el.getAttribute("data-shipsite-mode")) || "";
    return marked === "cloud" ? "cloud" : "browser";
  }

  /* Sample text loaded by the demo button is not a customer result. */
  function isSampleResult(el) {
    var meta = null;
    try {
      meta = el.querySelector("[data-result-meta],#resultMeta,#cloudResultMeta");
    } catch (e) {
      meta = null;
    }
    var text = meta ? String(meta.textContent || "") : "";
    return /^\s*demo transcript/i.test(text);
  }

  function isResultBox(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.id === "result" || el.id === "cloudResult") return true;
    return !!(el.hasAttribute && el.hasAttribute("data-shipsite-result"));
  }

  /* ---------- wiring ---------- */

  function onDocumentClick(e) {
    var node = e && e.target;
    if (!node || typeof node.closest !== "function") return;

    var starter = node.closest("[data-shipsite-task-start],#transcribeBtn,#cloudBtn");
    if (starter) emitEvent("task_start", taskStartProps(starter));

    var exporter = node.closest("a[download],[data-shipsite-export],#dlTxt,#dlSrt,#dlVtt,#cloudDlTxt,#cloudDlSrt");
    if (exporter) emitEvent("export", exportProps(exporter));

    var cta = node.closest("[data-shipsite-cta],[data-checkout-plan],[data-panel-checkout],#proCheckoutBtn");
    if (cta) emitEvent("cta_click", ctaProps(cta));
  }

  function observeResults() {
    if (!window.MutationObserver) return;
    var observer = new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var el = records[i].target;
        if (!isResultBox(el)) continue;
        if (!el.classList || !el.classList.contains("show")) {
          el.removeAttribute("data-shipsite-counted");
          continue;
        }
        if (el.getAttribute("data-shipsite-counted") === "1") continue;
        if (isSampleResult(el)) continue;
        el.setAttribute("data-shipsite-counted", "1");
        emitEvent("task_complete", { mode: resultMode(el) });
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
      subtree: true
    });
  }

  function checkCheckoutReturn() {
    var params;
    try {
      params = new URLSearchParams(location.search);
    } catch (e) {
      return;
    }
    if (params.get("waffo_success") !== "1") return;
    var plan = String(params.get("plan") || "").toLowerCase();
    var props = {};
    if (/^(monthly|yearly)$/.test(plan)) props.plan = plan;
    emitEvent("purchase", props);
  }

  function init() {
    if (window.__sttSiteEventsReady) return;
    window.__sttSiteEventsReady = true;

    try {
      window.addEventListener("shipsite:analytics-consent", function (e) {
        consented = !!(e && e.detail);
      });
    } catch (e) { /* no consent control on this page */ }

    if (!isProduction()) return;

    emitEvent("page_view", pageViewProps());
    try { document.addEventListener("click", onDocumentClick, true); } catch (e) { /* no clicks */ }
    try { observeResults(); } catch (e) { /* no results panel */ }
    checkCheckoutReturn();
  }

  window.emitEvent = emitEvent;
  window.STTEvents = { emit: emitEvent };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
