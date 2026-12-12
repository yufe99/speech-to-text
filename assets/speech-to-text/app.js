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
 * Paid plans (Pro / Studio) are coming soon and checkout is not open yet,
 * so there is deliberately no checkout wiring in this script.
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

  function enhance() {
    // Top navigation (class "nl") — present on every page.
    markLinks("a.nl");
    // Footer navigation (class "fl") — present on every page.
    markLinks("a.fl");
    // "Related pages" block (class "related") — present on tool/scenario pages.
    markLinks(".related a");
  }

  ready(enhance);
})();
