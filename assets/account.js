/* Speech to Text — account area + Pro checkout button (shared by index.html and pages/pricing.html).
   Backend contract (Pages Functions):
     GET  /api/auth/config   -> { sign_in_ready: boolean }
     GET  /api/auth/me       -> { signedIn, user: { email, name, picture }, plan: "free"|"pro",
                                  tier: "free"|"monthly"|"yearly", pro_until?,
                                  usage: { cloud_used, cloud_limit } }   (cloud minutes:
                                  free trial 10/mo, monthly 300, yearly 600)
     POST /api/auth/logout   -> ends the session
     GET  /api/pay/status    -> { ready: boolean, test_mode: boolean }
     POST /api/waffo/checkout { plan: "monthly"|"yearly" } -> { checkout_url }
     GET  /api/pay/reconcile -> called once when returning with ?waffo_success=1
   Everything degrades quietly when the backend is not configured yet:
   "Sign-in coming soon" / Pro button stays "Coming soon" and disabled. */
(function () {
  "use strict";

  var state = {
    status: "loading",        // loading | signed-out | signed-in
    signInReady: false,
    user: null,
    plan: "free",
    tier: "free",             // free | monthly | yearly (billing period)
    proUntil: null,
    usage: null,              // { used, limit } cloud minutes this month
    payReady: false,
    payTest: false,
    billing: "monthly"
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtNum(n) {
    n = Number(n) || 0;
    return (Math.round(n * 10) / 10).toLocaleString("en-US");
  }
  function cloudLimit() {
    if (state.usage && state.usage.limit != null) return state.usage.limit;
    return state.tier === "yearly" ? 600 : state.tier === "monthly" ? 300 : 10;
  }
  function planLabel() {
    if (state.plan !== "pro") return "Free";
    return state.tier === "yearly" ? "Pro Yearly" : "Pro Monthly";
  }
  function publish() {
    try {
      document.dispatchEvent(new CustomEvent("stt:account", { detail: state }));
    } catch (e) { /* older browsers: the cloud panel also polls getState() */ }
  }

  /* ---------- styles (injected once; uses each page's CSS variables) ---------- */
  function injectStyles() {
    if ($("stt-account-style")) return;
    var css =
      "#account-area{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}" +
      ".stt-signin{display:inline-flex;align-items:center;min-height:2.75rem;padding:0 16px;border:1px solid var(--accent,#b3122b);border-radius:5px;background:var(--accent,#b3122b);color:#fff;font-weight:700;font-size:.92rem;text-decoration:none;cursor:pointer;font-family:inherit;white-space:nowrap}" +
      ".stt-signin:disabled{opacity:.55;cursor:not-allowed}" +
      ".stt-user{display:inline-flex;align-items:center;gap:8px;min-height:2.75rem}" +
      ".stt-avatar{flex:none;width:32px;height:32px;border-radius:50%;overflow:hidden;display:inline-grid;place-items:center;background:var(--accent,#b3122b);color:#fff;font-weight:700;font-size:.85rem}" +
      ".stt-avatar img{width:100%;height:100%;object-fit:cover;display:block}" +
      ".stt-name{font-weight:700;font-size:.92rem;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".stt-badge{font-size:.72rem;font-weight:800;letter-spacing:.04em;text-transform:uppercase;border:1.5px solid var(--accent,#b3122b);color:var(--accent,#b3122b);border-radius:99px;padding:2px 9px;white-space:nowrap}" +
      ".stt-usage{font-size:.85rem;color:var(--ink2,#666);font-variant-numeric:tabular-nums;white-space:nowrap}" +
      ".stt-signout{background:none;border:1px solid var(--line,#d8dad3);border-radius:5px;color:var(--ink,#111);font-family:inherit;font-weight:600;font-size:.88rem;padding:0 12px;min-height:2.75rem;cursor:pointer}" +
      ".pay-notice{display:none;margin-top:12px;font-size:.92rem;line-height:1.55;color:var(--accent,#b3122b)}" +
      ".pay-notice.show{display:block}";
    var el = document.createElement("style");
    el.id = "stt-account-style";
    el.textContent = css;
    document.head.appendChild(el);
  }

  /* ---------- account area ---------- */
  function renderAccount() {
    var area = $("account-area");
    if (!area) return;
    if (state.status === "signed-in" && state.user) {
      var name = state.user.name || (state.user.email || "").split("@")[0] || "Account";
      var initial = name.charAt(0).toUpperCase();
      var avatar = state.user.picture && /^https:\/\//.test(state.user.picture)
        ? '<span class="stt-avatar"><img src="' + esc(state.user.picture) + '" alt="" referrerpolicy="no-referrer" /></span>'
        : '<span class="stt-avatar" aria-hidden="true">' + esc(initial) + "</span>";
      var used = state.usage ? state.usage.used : 0;
      area.innerHTML =
        '<span class="stt-user" data-shipsite-account="signed-in">' + avatar +
        '<span class="stt-name">' + esc(name) + "</span>" +
        '<span class="stt-badge">' + planLabel() + "</span>" +
        '<span class="stt-usage" title="Cloud transcription minutes used this month">Cloud ' +
          fmtNum(used) + "/" + fmtNum(cloudLimit()) + " min</span>" +
        '<button type="button" class="stt-signout" id="sttSignOut" data-shipsite-sign-out="true">Sign out</button></span>';
      var btn = $("sttSignOut");
      if (btn) btn.addEventListener("click", signOut);
    } else if (state.signInReady) {
      var here = window.location.pathname + window.location.search;
      area.innerHTML =
        '<a class="stt-signin" data-shipsite-google-login="true" href="/api/auth/google/start?returnTo=' +
        encodeURIComponent(here) + '">Sign in</a>';
    } else {
      area.innerHTML =
        '<button type="button" class="stt-signin" data-shipsite-google-login="true" disabled>' +
        (state.status === "loading" ? "Sign in" : "Sign-in coming soon") + "</button>";
    }
  }

  function signOut() {
    fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
      headers: { "x-requested-with": "fetch" }
    }).catch(function () { /* session cookie is cleared server-side either way */ })
      .then(function () {
        state.status = "signed-out";
        state.user = null;
        state.plan = "free";
        state.tier = "free";
        state.proUntil = null;
        state.usage = null;
        renderAccount();
        renderProButton();
        publish();
      });
  }

  /* ---------- Pro checkout button ---------- */
  function priceLabel(plan) {
    return plan === "yearly" ? "$39/year" : "$4.99/month";
  }
  function checkoutButtons() {
    var btns = Array.prototype.slice.call(document.querySelectorAll("[data-checkout-plan]"));
    var legacy = $("proCheckoutBtn");
    if (legacy && btns.indexOf(legacy) === -1) btns.push(legacy);
    return btns;
  }
  function renderProButton() {
    checkoutButtons().forEach(function (btn) {
      var plan = btn.getAttribute("data-checkout-plan") || state.billing;
      if (state.status === "signed-in" && state.plan === "pro") {
        btn.disabled = true;
        btn.textContent = "Current plan: " + planLabel();
        return;
      }
      if (!state.payReady) {
        btn.disabled = true;
        btn.textContent = (plan === "yearly" ? "Yearly" : "Monthly") + " — Coming soon";
        return;
      }
      btn.disabled = false;
      btn.textContent = state.payTest
        ? "Test checkout — " + priceLabel(plan) + (plan === "yearly" ? " (best value)" : "")
        : "Upgrade to Pro — " + priceLabel(plan) + (plan === "yearly" ? " (best value)" : "");
    });
  }
  function payNotice(msg) {
    var el = $("payNotice");
    if (!el) return;
    el.textContent = msg || "";
    el.classList.toggle("show", !!msg);
  }
  function checkout(plan) {
    plan = plan === "yearly" ? "yearly" : "monthly";
    state.billing = plan;
    if (state.status === "signed-out") {
      if (state.signInReady) {
        window.location.href = "/api/auth/google/start?returnTo=/pages/pricing.html";
      } else {
        payNotice("Payments are being activated — please try again soon.");
      }
      return;
    }
    checkoutButtons().forEach(function (b) { b.disabled = true; });
    payNotice("");
    fetch("/api/waffo/checkout", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ plan: plan })
    }).then(function (r) {
      if (r.status === 401) {
        window.location.href = "/api/auth/google/start?returnTo=/pages/pricing.html";
        return null;
      }
      return r.json().catch(function () { return {}; });
    }).then(function (d) {
      if (!d) return;
      if (d.checkout_url) { window.location.href = d.checkout_url; return; }
      payNotice("Payments are being activated — please try again soon.");
      renderProButton();
    }).catch(function () {
      payNotice("Payments are being activated — please try again soon.");
      renderProButton();
    });
  }

  /* ---------- billing toggle (index.html also wires this; setting text twice is harmless) ---------- */
  function setBilling(mode) {
    state.billing = mode === "yearly" ? "yearly" : "monthly";
    var monthly = state.billing === "monthly";
    var bm = $("billMonthly"), by = $("billYearly");
    if (bm) { bm.classList.toggle("on", monthly); bm.setAttribute("aria-pressed", monthly ? "true" : "false"); }
    if (by) { by.classList.toggle("on", !monthly); by.setAttribute("aria-pressed", monthly ? "false" : "true"); }
    var els = document.querySelectorAll("[data-m]");
    for (var i = 0; i < els.length; i++) {
      els[i].textContent = monthly ? els[i].getAttribute("data-m") : els[i].getAttribute("data-y");
    }
    renderProButton();
  }

  /* ---------- data ---------- */
  function readUsage(data) {
    var u = data.usage && typeof data.usage === "object" ? data.usage : null;
    var used = u ? (u.cloud_used != null ? u.cloud_used : (u.used != null ? u.used : (u.used_minutes != null ? u.used_minutes : u.minutes_used))) : null;
    var limit = u ? (u.cloud_limit != null ? u.cloud_limit : (u.limit != null ? u.limit : u.limit_minutes)) : null;
    if (used == null && data.cloud_minutes_used != null) used = data.cloud_minutes_used;
    if (limit == null && data.cloud_minutes_limit != null) limit = data.cloud_minutes_limit;
    if (used == null && limit == null) return null;
    return { used: Number(used) || 0, limit: limit == null ? null : Number(limit) };
  }
  function applyMe(data) {
    var outer = data && typeof data === "object" ? data : null;
    var d = outer && outer.data && typeof outer.data === "object" ? outer.data : outer;
    if (!d || d.signedIn === false || d.authenticated === false) return false;
    var raw = d.user && typeof d.user === "object" ? d.user : null;
    var email = String((raw && raw.email) || d.email || "").trim();
    if (!email && !(raw && raw.name)) return false;
    state.status = "signed-in";
    state.user = {
      email: email,
      name: raw && raw.name ? String(raw.name) : null,
      picture: raw && typeof raw.picture === "string" ? raw.picture : null
    };
    state.plan = String(d.plan || (raw && raw.plan) || "free").toLowerCase() === "pro" ? "pro" : "free";
    var tier = String(d.tier || d.billing_period || d.waffo_plan || "").toLowerCase();
    state.tier = state.plan === "pro" ? (tier === "yearly" ? "yearly" : "monthly") : "free";
    state.proUntil = typeof d.pro_until === "number" ? d.pro_until : null;
    state.usage = readUsage(d);
    return true;
  }
  function fetchJson(url, opts) {
    return fetch(url, opts || { credentials: "same-origin", headers: { accept: "application/json" }, cache: "no-store" })
      .then(function (r) { return r.ok ? r.json().catch(function () { return null; }) : null; })
      .catch(function () { return null; });
  }

  function refresh() {
    var params = new URLSearchParams(window.location.search);
    var returned = params.get("waffo_success") === "1";
    var reconcile = returned
      ? fetch("/api/pay/reconcile", { credentials: "same-origin", cache: "no-store" }).catch(function () { return null; })
      : Promise.resolve(null);
    if (returned) payNotice("Payment received — activating your Pro plan…");

    var config = fetchJson("/api/auth/config").then(function (d) {
      state.signInReady = !!(d && (d.sign_in_ready || d.ready || d.configured));
    });
    var pay = fetchJson("/api/pay/status").then(function (d) {
      state.payReady = !!(d && d.ready);
      state.payTest = !!(d && d.test_mode);
    });
    var me = reconcile.then(function () { return fetchJson("/api/auth/me"); }).then(function (d) {
      if (!applyMe(d)) {
        state.status = "signed-out";
        state.user = null;
        state.plan = "free";
        state.tier = "free";
        state.usage = null;
      }
      if (returned) {
        payNotice(state.plan === "pro"
          ? "Pro is active — thank you."
          : "Payment received. If Pro does not appear in a minute, refresh this page.");
      }
    });
    return Promise.all([config, pay, me]).then(function () {
      renderAccount();
      renderProButton();
      publish();
    });
  }

  function init() {
    injectStyles();
    var bm = $("billMonthly"), by = $("billYearly");
    if (bm) bm.addEventListener("click", function () { setBilling("monthly"); });
    if (by) by.addEventListener("click", function () { setBilling("yearly"); });
    checkoutButtons().forEach(function (btn) {
      btn.addEventListener("click", function () {
        checkout(btn.getAttribute("data-checkout-plan") || state.billing);
      });
    });
    renderAccount();
    renderProButton();
    refresh();
    window.addEventListener("pageshow", function (e) { if (e.persisted) refresh(); });
  }

  window.STTAccount = {
    getState: function () { return state; },
    refresh: refresh
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
