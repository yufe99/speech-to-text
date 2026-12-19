/*!
 * Speech to Text — shared analytics loader.
 *
 * One copy of this file is loaded on every page. It installs exactly one
 * script for each measurement provider and exposes window.sttTrack(name, props)
 * for the site's own event endpoint.
 *
 * Providers:
 *   GA4         G-HM24P9N4VT
 *   Cloudflare  beacon token from the site's analytics settings
 *   Plausible   speechtotext.biz
 *   Clarity     zlidf9pizx
 *
 * Loading this file twice is safe: every installer checks a shared flag and
 * the DOM. It has no imports beyond the provider scripts and the site API.
 */
(function () {
  'use strict';

  var CONFIG = {
    GA4_ID: 'G-HM24P9N4VT',
    CLOUDFLARE_BEACON_TOKEN: '905f1f3619e44fcf8fad2eaad6e4bb57',
    PLAUSIBLE_DOMAIN: 'speechtotext.biz',
    PLAUSIBLE_SRC: 'https://plausible.shipsolo.io/js/script.js',
    CLARITY_PROJECT_ID: 'zlidf9pizx',
    EVENTS_ENDPOINT: '/api/_site/events'
  };

  var state = window.__sttAnalytics || (window.__sttAnalytics = {});
  state.installed = state.installed || {};
  state.ga4Configured = state.ga4Configured || false;

  function findScript(fragment) {
    var scripts = document.getElementsByTagName('script');
    for (var i = 0; i < scripts.length; i++) {
      if ((scripts[i].src || '').indexOf(fragment) !== -1) return scripts[i];
    }
    return null;
  }

  function appendScript(src, attrs) {
    var script = document.createElement('script');
    script.src = src;
    if (attrs) {
      for (var key in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, key)) {
          script.setAttribute(key, attrs[key]);
        }
      }
    }
    (document.head || document.documentElement).appendChild(script);
    return script;
  }

  function installGA4() {
    if (state.installed.ga4) return;
    state.installed.ga4 = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

    if (findScript('gtag/js')) return;

    appendScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.GA4_ID), { async: '' });
    if (!state.ga4Configured) {
      state.ga4Configured = true;
      window.gtag('js', new Date());
      window.gtag('config', CONFIG.GA4_ID);
    }
  }

  function installCloudflare() {
    if (state.installed.cloudflare) return;
    state.installed.cloudflare = true;
    if (findScript('cloudflareinsights.com/beacon')) return;
    appendScript('https://static.cloudflareinsights.com/beacon.min.js', {
      defer: '',
      'data-cf-beacon': JSON.stringify({ token: CONFIG.CLOUDFLARE_BEACON_TOKEN })
    });
  }

  function installPlausible() {
    if (state.installed.plausible) return;
    state.installed.plausible = true;

    window.plausible = window.plausible || function () {
      (window.plausible.q = window.plausible.q || []).push(arguments);
    };

    if (findScript('plausible.shipsolo.io/js/script.js')) return;
    appendScript(CONFIG.PLAUSIBLE_SRC, {
      defer: '',
      'data-domain': CONFIG.PLAUSIBLE_DOMAIN
    });
  }

  function installClarity() {
    if (state.installed.clarity) return;
    state.installed.clarity = true;

    window.clarity = window.clarity || function () {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };

    if (findScript('clarity.ms/tag/')) return;
    appendScript('https://www.clarity.ms/tag/' + encodeURIComponent(CONFIG.CLARITY_PROJECT_ID), { async: '' });
  }

  function installAll() {
    installGA4();
    installCloudflare();
    installPlausible();
    installClarity();
  }

  function sttTrack(name, props) {
    try {
      var payload = JSON.stringify({
        name: String(name || ''),
        path: (window.location && window.location.pathname) || '/',
        props: props && typeof props === 'object' ? props : {}
      });
      if (typeof window.fetch !== 'function') return Promise.resolve(false);
      return window.fetch.call(window, CONFIG.EVENTS_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: payload,
        credentials: 'same-origin',
        keepalive: true
      }).then(function (response) {
        return response.ok;
      }, function () {
        return false;
      });
    } catch (error) {
      return Promise.resolve(false);
    }
  }

  window.sttTrack = sttTrack;
  window.sttAnalytics = {
    config: CONFIG,
    install: installAll,
    installGA4: installGA4,
    installCloudflare: installCloudflare,
    installPlausible: installPlausible,
    installClarity: installClarity
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installAll);
  } else {
    installAll();
  }
})();
