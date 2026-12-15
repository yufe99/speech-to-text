"use strict";

// Shared analytics configuration for Cloudflare Pages Functions and page scripts.
// Keep this file in CommonJS form so it can be required by Pages Functions
// and read by browser code through the accompanying JSON endpoint.
const analyticsTags = Object.freeze({
  ga4: "G-HM24P9N4VT",
  clarity: "zlidf9pizx",
  cloudflare: "905f1f3619e44fcf8fad2eaad6e4bb57",
  plausible: Object.freeze({
    src: "https://plausible.shipsolo.io/js/script.js",
    domain: "speechtotext.biz",
  }),
});

module.exports = { analyticsTags };
