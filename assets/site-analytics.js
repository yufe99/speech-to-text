(function () {
  "use strict";

  function productionBuild() {
    return typeof process !== "undefined"
      && process.env
      && process.env.NEXT_PUBLIC_BUILD_ENV === "production";
  }

  function loadConfig() {
    if (typeof window !== "undefined" && window.siteConfig && window.siteConfig.analyticsTags) {
      return Promise.resolve(window.siteConfig);
    }

    return fetch("/assets/site-config.json", { credentials: "same-origin" })
      .then(function (response) {
        if (!response.ok) throw new Error("Unable to load site configuration");
        return response.json();
      });
  }

  function appendScript(src, attributes, bootstrap) {
    var script = document.createElement("script");
    script.src = src;
    script.async = true;

    Object.keys(attributes || {}).forEach(function (name) {
      script.setAttribute(name, attributes[name]);
    });

    if (bootstrap) bootstrap();
    document.head.appendChild(script);
  }

  function loadAnalytics(siteConfig) {
    var tags = siteConfig.analyticsTags || {};

    if (tags.ga4) {
      var ga4 = tags.ga4;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", ga4);
      appendScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ga4));
    }

    if (tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        "gtm.start": Date.now(),
        event: "gtm.js",
      });
      appendScript("https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(tags.gtm));
    }

    if (tags.clarity) {
      var clarity = tags.clarity;
      window.clarity = window.clarity || function () {
        (window.clarity.q = window.clarity.q || []).push(arguments);
      };
      appendScript("https://www.clarity.ms/tag/" + encodeURIComponent(clarity));
    }

    if (tags.cloudflare) {
      appendScript(
        "https://static.cloudflareinsights.com/beacon.min.js",
        {
          "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
        }
      );
    }

    if (tags.plausible && tags.plausible.src) {
      var plausibleAttributes = {};
      if (tags.plausible.domain) {
        plausibleAttributes["data-domain"] = tags.plausible.domain;
      }
      appendScript(tags.plausible.src, plausibleAttributes);
    }
  }

  if (!productionBuild()) return;

  loadConfig()
    .then(loadAnalytics)
    .catch(function () {
      // Analytics must never prevent the page from working.
    });
})();
