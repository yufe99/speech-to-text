/*!
 * Speech to Text — shared first-version interaction script.
 *
 * Loaded (defer) by the tool/scenario pages that include it. It wires up
 * small, safe enhancements that are common to every page and never alter
 * page copy or SEO text:
 *
 *   - marks the current page's navigation link with aria-current="page"
 *     (header nav links use class "nl"; footer links use class "fl")
 *   - marks the matching "Related pages" link on the tool/scenario pages
 *     (the block uses class "related")
 *
 * DOM contract (must match the page markup):
 *   header.site > nav a.nl   — top navigation links (class "nl")
 *   footer.site a.fl          — footer links (class "fl")
 *   div.related a            — "Related pages" list links
 *
 * Account entitlement details are shared through the stt:account event so
 * tool pages can render the same server-provided plan and monthly allowance.
 *
 * The script is defensive: it only touches elements that exist, is
 * idempotent, and never throws when a page lacks a section.
 */
(function () {
  "use strict";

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

  function renderEntitlement(account) {
    var usage = document.getElementById("usageText");
    var bar = document.getElementById("usageBar");
    if (!usage && !bar) return;
    var plan = account && String(account.plan || "").toLowerCase();
    var tier = account && String(account.tier || plan || "free").toLowerCase();
    var planName = plan === "studio" ? "Studio" : plan === "pro" ? "Pro" : "Free";
    var limit = account && account.usage && account.usage.limit != null
      ? Number(account.usage.limit) : 90;
    if (!isFinite(limit) || limit < 0) limit = 90;
    var used = account && account.usage && account.usage.used != null ? Number(account.usage.used) : 0;
    if (!isFinite(used) || used < 0) used = 0;
    if (usage) usage.textContent = Math.floor(used) + " of " + Math.floor(limit) + " min used";
    if (bar) bar.style.width = Math.min(100, limit ? used / limit * 100 : 0) + "%";
    var stat = document.getElementById("statMinutes");
    var label = document.querySelector("[data-usage-plan-label]");
    if (stat && !stat.textContent.trim()) stat.textContent = String(Math.floor(used));
    if (label) label.textContent = planName + " plan";
    document.documentElement.setAttribute("data-stt-plan", planName.toLowerCase());
    document.documentElement.setAttribute("data-stt-usage-limit", String(limit));
    document.documentElement.setAttribute("data-stt-usage-used", String(used));
  }

  function enhance() {
    // Top navigation (class "nl") — present on every page.
    markLinks("a.nl");
    // Footer navigation (class "fl") — present on every page.
    markLinks("a.fl");
    // "Related pages" block (class "related") — present on tool/scenario pages.
    markLinks(".related a");
    document.addEventListener("stt:account", function (e) { renderEntitlement(e.detail); });
    if (window.STTAccount && window.STTAccount.getState) renderEntitlement(window.STTAccount.getState());
  }

  ready(enhance);
})();
