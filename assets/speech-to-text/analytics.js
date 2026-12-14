(function () {
  "use strict";

  if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;

  function loadSiteConfig() {
    return fetch("/lib/site-config.json", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("Site configuration could not be loaded");
        return response.json();
      });
  }

  function addScript(src, attributes) {
    var script = document.createElement("script");
    script.src = src;
    script.async = true;
    Object.keys(attributes || {}).forEach(function (name) {
      script.setAttribute(name, attributes[name]);
    });
    document.head.appendChild(script);
  }

  loadSiteConfig().then(function (siteConfig) {
    var tags = siteConfig.analyticsTags || {};

    if (tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      addScript("https://www.googletagmanager.com/gtag/js?id=" + tags.ga4);
    }

    if (tags.clarity) {
      window.clarity = window.clarity || function () {
        (window.clarity.q = window.clarity.q || []).push(arguments);
      };
      addScript("https://www.clarity.ms/tag/" + tags.clarity);
    }

    if (tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript("https://www.googletagmanager.com/gtm.js?id=" + tags.gtm);
    }

    if (tags.cloudflare) {
      addScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare })
      });
    }

    if (tags.plausible && tags.plausible.src) {
      addScript(tags.plausible.src, {
        "data-domain": tags.plausible.domain
      });
    }
  }).catch(function () {
    console.error("Analytics tags could not be loaded");
  });
})();
