/*!
 * Speech to Text — shared first-version interaction script.
 *
 * Loaded (defer) by the homepage and the tool/scenario pages. It wires up
 * small, safe enhancements that are common to every page and never alter
 * page copy or SEO text:
 *
 *   - marks the current page's navigation link with aria-current="page"
 *     (header nav links use class "nl"; footer links use class "fl")
 *   - marks the matching "Related pages" link on the tool/scenario pages
 *     (the block uses class "related")
 *   - wires the Waffo test-mode checkout buttons (data-shipsite-checkout):
 *     emits checkout_started, records the plan purchase via the platform
 *     payments API, then navigates to /api/pay/checkout
 *
 * DOM contract (must match the page markup):
 *   header.site > nav a.nl   — top navigation links (class "nl")
 *   footer.site a.fl          — footer links (class "fl")
 *   div.related a            — "Related pages" list links
 *   a[data-shipsite-checkout] — Pro / Studio checkout buttons whose href
 *                              points at /api/pay/checkout?plan=<plan>
 *
 * The script is defensive: it only touches elements that exist, is
 * idempotent, and never throws when a page lacks a section.
 */
(function () {
  "use strict";

  // Platform payments API used to record a plan purchase before checkout.
  var PAYMENTS_API = "/api/projects/prj_d4c9cedc92dcb4b6270e73a1/payments";

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  function basename(path) {
    if (!path) return "";
    var clean = String(path).split("?")[0].split("#")[0];
    var parts = clean.split("/");
    return parts[parts.length - 1] || "";
  }

  function currentKey() {
    var path = location.pathname || location.href;
    return basename(path);
  }

  function markLinks(selector) {
    var key = currentKey();
    if (!key) return;
    var links = document.querySelectorAll(selector);
    for (var i = 0; i < links.length; i++) {
      if (basename(links[i].getAttribute("href")) === key) {
        links[i].setAttribute("aria-current", "page");
      }
    }
  }

  // Read the plan slug from a checkout href such as
  // /api/pay/checkout?plan=pro&provider=waffo.
  function planFromHref(href) {
    if (!href) return "";
    var query = String(href).split("?")[1] || "";
    var pairs = query.split("&");
    for (var i = 0; i < pairs.length; i++) {
      var eq = pairs[i].indexOf("=");
      if (eq > 0 && pairs[i].slice(0, eq) === "plan") {
        return decodeURIComponent(pairs[i].slice(eq + 1));
      }
    }
    return "";
  }

  // Record the plan purchase through the platform payments API. Resolves
  // even when the request fails so checkout is never blocked.
  function recordPurchase(plan) {
    return fetch(PAYMENTS_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: plan, provider: "waffo", check: true })
    }).then(function (res) {
      if (!res.ok) throw new Error("payment record failed: " + res.status);
    }).catch(function () {
      /* a failed record must never block checkout */
    });
  }

  // Emit checkout_started before leaving the page.
  function emitCheckoutStarted(plan) {
    try {
      var target = document.body || document;
      target.dispatchEvent(new CustomEvent("checkout_started", {
        detail: { plan: plan, provider: "waffo", mode: "test" }
      }));
    } catch (err) {
      /* event dispatch must never block checkout */
    }
  }

  // Navigate to the Waffo test checkout once the purchase record is in.
  function startCheckout(plan, href) {
    emitCheckoutStarted(plan);
    var navigated = false;
    function go() {
      if (navigated) return;
      navigated = true;
      window.location.href = href;
    }
    recordPurchase(plan).then(go, go);
    // A stalled request must never trap the visitor.
    setTimeout(go, 2000);
  }

  // Wire the paid-plan checkout buttons. Only Pro and Studio are routed to
  // Waffo test checkout; every other plan (Free, 120-Minute Pass, …) keeps
  // its default link behavior.
  function wireCheckout() {
    var buttons = document.querySelectorAll("[data-shipsite-checkout]");
    for (var i = 0; i < buttons.length; i++) {
      (function (button) {
        button.addEventListener("click", function (ev) {
          if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
          var href = button.getAttribute("href") || "";
          var plan = planFromHref(href);
          if (plan !== "pro" && plan !== "studio") return;
          ev.preventDefault();
          startCheckout(plan, href);
        });
      })(buttons[i]);
    }
  }

  function enhance() {
    // Top navigation (class "nl") — present on every page.
    markLinks("a.nl");
    // Footer navigation (class "fl") — present on every page.
    markLinks("a.fl");
    // "Related pages" block (class "related") — present on tool/scenario pages.
    markLinks(".related a");
    // Waffo test-mode checkout buttons (Pro / Studio only).
    wireCheckout();
  }

  ready(enhance);
})();
