/* Production-only public tag loaders.
 *
 * Public ids are hardcoded here so tag loading never depends on /api/*,
 * site settings or D1. Scripts are injected only on the production host
 * (speechtotext.biz) and only when the privacy gate allows measurement.
 * Each vendor is injected at most once, guarded by data-shipsite-vendor.
 */
(function () {
  "use strict";

  if (window.__shipsiteTagsLoaded) return;
  window.__shipsiteTagsLoaded = true;

  var analyticsTags = {
    gtm: "GTM-NFPCFVRC",
    clarity: "zlidf9pizx",
    cloudflare: "905f1f3619e44fcf8fad2eaad6e4bb57",
    plausible: {
      src: "https://plausible.shipsolo.io/js/script.js",
      domain: "speechtotext.biz"
    }
  };
  window.__shipsiteAnalyticsTags = analyticsTags;

  var PRODUCTION_HOSTS = ["speechtotext.biz", "www.speechtotext.biz"];

  function onProductionHost() {
    try {
      return PRODUCTION_HOSTS.indexOf(String(location.hostname || "").toLowerCase()) !== -1;
    } catch (e) {
      return false;
    }
  }

  function privacyGateAllows() {
    try {
      var stored = window.localStorage && window.localStorage.getItem("shipsite:analytics-consent");
      if (stored === "denied" || stored === "false" || stored === "0") return false;
    } catch (e) {}
    if (window.__shipsiteAnalyticsConsent === false) return false;
    return true;
  }

  function alreadyLoaded(vendor, selector) {
    if (document.querySelector('script[data-shipsite-vendor="' + vendor + '"]')) return true;
    if (selector && document.querySelector(selector)) return true;
    return false;
  }

  function inject(vendor, src, attrs, existingSelector, useDefer) {
    if (alreadyLoaded(vendor, existingSelector)) return;
    var script = document.createElement("script");
    script.setAttribute("data-shipsite-vendor", vendor);
    if (src) script.src = src;
    if (useDefer) script.defer = true;
    else script.async = true;
    if (attrs) {
      for (var key in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, key)) {
          script.setAttribute(key, attrs[key]);
        }
      }
    }
    (document.head || document.documentElement).appendChild(script);
  }

  if (!onProductionHost()) return;
  if (!privacyGateAllows()) return;

  /* Google Tag Manager */
  if (analyticsTags.gtm) {
    inject(
      "gtm",
      "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(analyticsTags.gtm),
      null,
      'script[src*="googletagmanager.com/gtm.js"]',
      false
    );
  }

  /* Microsoft Clarity - only with an id that already exists */
  if (analyticsTags.clarity) {
    inject(
      "clarity",
      "https://www.clarity.ms/tag/" + encodeURIComponent(analyticsTags.clarity),
      null,
      'script[src*="clarity.ms/tag/"]',
      false
    );
  }

  /* Cloudflare Web Analytics beacon */
  if (analyticsTags.cloudflare) {
    inject(
      "cloudflare",
      "https://static.cloudflareinsights.com/beacon.min.js",
      { "data-cf-beacon": JSON.stringify({ token: analyticsTags.cloudflare }) },
      'script[src*="static.cloudflareinsights.com/beacon.min.js"]',
      true
    );
  }

  /* Plausible - only when a domain value exists */
  if (analyticsTags.plausible && analyticsTags.plausible.domain) {
    inject(
      "plausible",
      analyticsTags.plausible.src || "https://plausible.shipsolo.io/js/script.js",
      { "data-domain": analyticsTags.plausible.domain },
      'script[src*="plausible.shipsolo.io"]',
      true
    );
  }
})();
