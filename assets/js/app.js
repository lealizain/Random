/* Stethoscope Income — rendering, interaction and motion. No dependencies. */
(function () {
  "use strict";
  var A = window.ATLAS, G = window.ATLAS_GEO, META = window.JOURNAL_META || {};
  var NS = "http://www.w3.org/2000/svg";
  var SVG_TAGS = { svg: 1, g: 1, path: 1, circle: 1, rect: 1, text: 1, line: 1 };
  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) root.classList.add("motion");

  /* ---------- helpers ---------- */
  function h(tag, props) {
    var n = SVG_TAGS[tag] ? document.createElementNS(NS, tag) : document.createElement(tag);
    for (var k in props || {}) {
      var v = props[k];
      if (v == null || v === false) continue;
      if (k === "text") n.textContent = v;
      else if (k === "style") { for (var s in v) { if (s.indexOf("--") === 0) n.style.setProperty(s, v[s]); else n.style[s] = v[s]; } }
      else if (k === "tip") { n.dataset.tv = v.v; n.dataset.tt = v.t || ""; n.dataset.ts = v.s || ""; }
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x != null && x !== false) n.append(x); });
      else n.append(c);
    }
    return n;
  }
  function $(sel) { return document.querySelector(sel); }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }
  function usd(n) { return (n < 0 ? "−$" : "$") + Math.round(Math.abs(n)).toLocaleString("en-US"); }
  function usdK(n) { return "$" + Math.round(n / 1000) + "K"; }
  function approx(n) { return "≈ " + usd(Math.round(n / 1000) * 1000); }
  function pct(n) { return (n >= 0 ? "+" : "−") + Math.abs(n * 100).toFixed(1) + "%"; }
  function w(frac) { return (Math.max(0, Math.min(1, frac)) * 100).toFixed(2) + "%"; }
  function gvar(group) { return "var(--g-" + group + ")"; }
  function ticks(max, stepK) {
    var box = h("div", { class: "ticks" });
    for (var k = 0; k <= max / 1000; k += stepK) box.append(h("span", { style: { left: (k * 1000 / max * 100).toFixed(2) + "%" }, text: k ? "$" + k + "K" : "$0" }));
    return box;
  }
  function gdot(group) { return h("i", { class: "g-dot", style: { "--g": gvar(group) } }); }
  function estTag(s) { return s.basis === "survey" ? null : h("span", { class: "tag", text: "Est.", title: s.note }); }

  /* ---------- model ---------- */
  var specById = {}, metroById = {}, groupById = {};
  A.specialties.forEach(function (s) { specById[s.id] = s; });
  G.metros.forEach(function (m) { metroById[m.id] = m; });
  A.groups.forEach(function (g) { groupById[g.id] = g; });
  var privSettings = A.settings.filter(function (s) { return s.kind === "private"; });
  var PRIVATE_AVG = privSettings.reduce(function (a, s) { return a + s.pay; }, 0) / privSettings.length;
  var PUBLIC_AVG = A.settings.filter(function (s) { return s.kind === "public"; })[0].pay;
  var ACADEMIC_AVG = A.settings.filter(function (s) { return s.name === "Academic"; })[0].pay;
  var OWN = { private: PRIVATE_AVG / A.national, public: PUBLIC_AVG / A.national };
  var LOCS = [{ id: "city", name: "Major city", sub: "Urban core" }, { id: "suburb", name: "Suburbs", sub: "Outer metro" }, { id: "rural", name: "Rural", sub: "Nearby non-metro areas" }];
  var AX = 810000;
  function placeFactor(metroId, loc) {
    var m = metroId ? metroById[metroId].pay / A.national : 1;
    if (loc === "city") return m * A.model.city;
    if (loc === "suburb") return m * A.model.suburb;
    return (A.model.ruralBlend * m + (1 - A.model.ruralBlend)) * A.model.rural;
  }
  function price(spec, metroId, loc, own) { return spec.pay * placeFactor(metroId, loc) * OWN[own]; }
  var byPay = A.specialties.slice().sort(function (a, b) { return b.pay - a.pay; });
  var MAX_PAY = byPay[0].pay;
  function metroLabel(id) { return id ? metroById[id].name + ", " + metroById[id].st : "the United States"; }

  /* ---------- state ---------- */
  var state = { spec: "cards", metro: "", group: "all", sort: "pay" };
  var LOOKS = ["clean", "dark", "editorial", "pop"];
  function store(key, val) { try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; } }
  try {
    var saved = JSON.parse(store("stethoscope-income") || "{}");
    if (specById[saved.spec]) state.spec = saved.spec;
    if (saved.metro === "" || metroById[saved.metro]) state.metro = saved.metro || "";
  } catch (e) { /* defaults are fine */ }
  function save() { store("stethoscope-income", JSON.stringify({ spec: state.spec, metro: state.metro })); }
  function setState(patch) {
    for (var k in patch) state[k] = patch[k];
    save(); syncSelects(); renderExplorer(); renderCities(); observe();
  }
  function go(view) { if (location.hash !== "#" + view) location.hash = view; else route(); }
  function openSpec(id) { setState({ spec: id }); go("explorer"); }

  /* ---------- motion: reveal on scroll, count-up ---------- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("in"); io.unobserve(e.target);
      e.target.querySelectorAll("[data-count]").forEach(countUp);
      if (e.target.hasAttribute("data-count")) countUp(e.target);
    });
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0 }) : null;
  function observe() {
    document.querySelectorAll(".reveal:not(.in)").forEach(function (el) { if (io) io.observe(el); else el.classList.add("in"); });
  }
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = "1";
    var target = +el.dataset.count, pre = el.dataset.pre || "", suf = el.dataset.suf || "", dec = +(el.dataset.dec || 0);
    var fmt = function (v) { return pre + (dec ? v.toFixed(dec) : Math.round(v).toLocaleString("en-US")) + suf; };
    if (reduceMotion) { el.textContent = fmt(target); return; }
    var t0 = null, dur = 1100;
    var step = function (t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- tooltip ---------- */
  var tip = h("div", { class: "tip", hidden: true, role: "status" });
  document.body.append(tip);
  function showTip(t, x, y) {
    clear(tip);
    if (t.dataset.tt) tip.append(h("span", { text: t.dataset.tt }));
    tip.append(h("strong", { text: t.dataset.tv }));
    if (t.dataset.ts) tip.append(h("span", { text: t.dataset.ts }));
    tip.hidden = false;
    var r = tip.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
    tip.style.left = Math.min(Math.max(8, x + 14), W - r.width - 8) + "px";
    tip.style.top = Math.max(8, y + 18 + r.height > H ? y - r.height - 12 : y + 18) + "px";
  }
  function hideTip() { tip.hidden = true; }
  function tipTarget(e) { return e.target && e.target.closest ? e.target.closest("[data-tv]") : null; }
  document.addEventListener("pointermove", function (e) { var t = tipTarget(e); if (t) showTip(t, e.clientX, e.clientY); else hideTip(); });
  document.addEventListener("pointerdown", function (e) { var t = tipTarget(e); if (t && e.pointerType !== "mouse") showTip(t, e.clientX, e.clientY); });
  document.addEventListener("focusin", function (e) { var t = tipTarget(e); if (t) { var r = t.getBoundingClientRect(); showTip(t, r.left + Math.min(r.width, 240) / 2, r.bottom - 8); } });
  document.addEventListener("focusout", hideTip);
  window.addEventListener("scroll", hideTip, { passive: true });

  /* ---------- shared pieces ---------- */
  function stat(opts) {
    return h("div", { class: "stat reveal" },
      h("span", { class: "stat-label", text: opts.label }),
      h("span", { class: "stat-val", "data-count": opts.count, "data-pre": opts.pre || "", "data-suf": opts.suf || "", "data-dec": opts.dec || null, text: opts.final }),
      h("span", { class: "stat-sub", text: opts.sub }));
  }
  function barRow(o) {
    return h(o.onclick ? "button" : "div", {
      class: "bar-row" + (o.est ? " is-est" : ""), type: o.onclick ? "button" : null, tabindex: o.onclick ? null : "0",
      style: { "--g": o.color, "--i": o.i || 0 }, tip: o.tip, onclick: o.onclick
    },
      h("span", { class: "bar-label" }, h("i", { class: "g-dot" }), h("span", { text: o.name }), o.tag || null),
      h("span", { class: "bar-track" }, h("span", { class: "bar-fill fill", style: { "--w": w(o.frac) } })),
      h("span", { class: "bar-val num", text: o.val }));
  }
  function priceGrid(host, spec, metroId) {
    var all = [], hi = -Infinity, lo = Infinity;
    LOCS.forEach(function (l) { ["private", "public"].forEach(function (o) { var v = price(spec, metroId, l.id, o); all.push(v); hi = Math.max(hi, v); lo = Math.min(lo, v); }); });
    clear(host);
    LOCS.forEach(function (l, li) {
      var card = h("div", { class: "panel price-card" }, h("div", { class: "price-head" }, h("h3", { text: l.name }), h("span", { text: l.sub })));
      ["private", "public"].forEach(function (o, oi) {
        var v = price(spec, metroId, l.id, o);
        card.append(h("div", { class: "price-row " + o, tabindex: "0", tip: { t: l.name + " · " + (o === "private" ? "private practice" : "public (government)"), v: approx(v), s: spec.name + ", " + metroLabel(metroId) } },
          h("div", { class: "price-line" },
            h("span", { class: "price-who" }, h("i", { class: "sw " + (o === "private" ? "k-priv" : "k-pub") }), o === "private" ? "Private practice" : "Public (government)"),
            v === hi ? h("span", { class: "badge b-hi", text: "Highest" }) : v === lo ? h("span", { class: "badge b-lo", text: "Lowest" }) : null),
          h("div", { class: "price-val num", text: approx(v) }),
          h("div", { class: "price-track" }, h("span", { class: "fill", style: { "--w": w(v / AX), "--i": li * 2 + oi } }))));
      });
      host.append(card);
    });
  }

  /* ---------- overview ---------- */
  function renderOverview() {
    var surveyed = byPay.filter(function (s) { return s.basis === "survey"; });
    var hi = surveyed[0], lo = surveyed[surveyed.length - 1];
    clear($("#stats")).append(
      stat({ label: "Highest published average", count: hi.pay, pre: "$", final: usd(hi.pay), sub: hi.name }),
      stat({ label: "Lowest published average", count: lo.pay, pre: "$", final: usd(lo.pay), sub: lo.name }),
      stat({ label: "Gap between them", count: hi.pay / lo.pay, dec: 1, suf: "×", final: (hi.pay / lo.pay).toFixed(1) + "×", sub: usd(hi.pay - lo.pay) + " a year" }),
      stat({ label: "Private practice vs government", count: Math.round((PRIVATE_AVG / PUBLIC_AVG - 1) * 100), pre: "+", suf: "%", final: "+" + Math.round((PRIVATE_AVG / PUBLIC_AVG - 1) * 100) + "%", sub: usd(PRIVATE_AVG) + " vs " + usd(PUBLIC_AVG) }));

    var art = clear($("#art-card"));
    art.append(h("div", { class: "art-head" }, h("span", { text: "Top of the index" }), h("span", { text: "2025" })));
    byPay.slice(0, 5).forEach(function (s, i) {
      art.append(h("div", { class: "art-row", style: { "--g": gvar(s.group), "--i": i } },
        h("span", { class: "art-name", text: s.name }),
        h("span", { class: "art-val num", text: usdK(s.pay) }),
        h("span", { class: "art-track" }, h("span", { class: "art-fill", style: { "--w": w(s.pay / MAX_PAY) } }))));
    });
    art.append(h("div", { class: "art-foot", text: "24 paths · 60 metros · 6 prices each" }));

    var legend = clear($("#group-legend"));
    A.groups.forEach(function (g) { legend.append(h("span", null, gdot(g.id), g.name)); });
    legend.append(h("span", null, h("i", { class: "sw est" }), "Striped = estimate, no survey figure"));
    var host = clear($("#rank-bars"));
    byPay.forEach(function (s, i) {
      host.append(barRow({
        name: s.name, frac: s.pay / MAX_PAY, color: gvar(s.group), est: s.basis !== "survey", tag: estTag(s), val: usd(s.pay), i: i,
        onclick: function () { openSpec(s.id); },
        tip: { t: s.name + " · " + groupById[s.group].name, v: usd(s.pay), s: s.basis === "survey" ? "Published survey average" : "Estimate. " + s.note }
      }));
    });
    priceGrid($("#home-prices"), specById.cards, "");
    var top = clear($("#home-top")), low = clear($("#home-low")), n = G.metros.length;
    G.metros.slice(0, 5).forEach(function (m) { top.append(h("li", null, h("span", { text: m.name + ", " + m.st }), h("span", { class: "num", text: usd(m.pay) }))); });
    G.metros.slice(n - 5).reverse().forEach(function (m) { low.append(h("li", null, h("span", { text: m.name + ", " + m.st }), h("span", { class: "num", text: usd(m.pay) }))); });
  }

  /* ---------- paths ---------- */
  function renderSpecialties() {
    var chips = clear($("#group-chips"));
    [{ id: "all", name: "All 24" }].concat(A.groups).forEach(function (g) {
      chips.append(h("button", { class: "chip", type: "button", "aria-pressed": String(state.group === g.id), onclick: function () { state.group = g.id; renderSpecialties(); observe(); } },
        g.id === "all" ? null : gdot(g.id), g.name));
    });
    var list = A.specialties.filter(function (s) { return state.group === "all" || s.group === state.group; });
    list.sort(state.sort === "name" ? function (a, b) { return a.name.localeCompare(b.name); }
      : state.sort === "train" ? function (a, b) { return a.fellowship - b.fellowship || b.pay - a.pay; }
      : function (a, b) { return b.pay - a.pay; });
    var grid = clear($("#spec-grid"));
    var scaleMax = MAX_PAY * placeFactor("", "rural") * OWN.private;
    list.forEach(function (s, idx) {
      var lo = price(s, "", "city", "public"), hiV = price(s, "", "rural", "private"), squares = [];
      for (var i = 0; i < 3; i++) squares.push(h("i"));
      for (var j = 0; j < s.fellowship; j++) squares.push(h("i", { class: "f" }));
      grid.append(h("article", { class: "panel spec-card reveal", style: { "--g": gvar(s.group), "--d": (idx % 3) * 60 + "ms" } },
        h("div", { class: "spec-top" }, h("span", { class: "g-chip" }, h("i", { class: "g-dot" }), groupById[s.group].name), h("span", { class: "tag", style: { margin: "0" }, text: s.basis === "survey" ? "Survey" : "Est." })),
        h("h3", { text: s.name }),
        h("p", { class: "spec-blurb", text: s.blurb }),
        h("div", { class: "spec-mid" },
          h("div", { class: "spec-pay" }, h("b", { class: "num", text: usd(s.pay) }), h("span", { text: s.basis === "survey" ? "national average" : "estimated national average" })),
          h("div", { tip: { t: s.name + ": modeled U.S. range", v: usdK(lo) + " to " + usdK(hiV), s: "From a public employer in an urban core to private practice in a rural area" } },
            h("div", { class: "mini-track" },
              h("i", { class: "mini-fill", style: { left: w(lo / scaleMax), width: w((hiV - lo) / scaleMax) } }),
              h("b", { style: { left: w(s.pay / scaleMax) } })),
            h("div", { class: "mini-ends" }, h("span", { text: usdK(lo) + " public, city" }), h("span", { text: usdK(hiV) + " private, rural" }))),
          s.note ? h("p", { class: "spec-note", text: s.note }) : null),
        h("div", { class: "spec-foot" },
          h("span", { class: "train", title: "3 years of residency" + (s.fellowship ? " plus " + s.fellowship + " of fellowship" : "") },
            squares, h("span", { text: s.fellowship ? "3 + " + s.fellowship + " yrs training" : "3 yrs training" })),
          h("button", { class: "link-btn", type: "button", text: "Price it →", "aria-label": "Price " + s.name + " in the explorer", onclick: function () { openSpec(s.id); } }))));
    });
  }

  /* ---------- selects ---------- */
  function fillSelects() {
    document.querySelectorAll('select[data-bind="spec"]').forEach(function (sel) {
      clear(sel);
      A.groups.forEach(function (g) {
        var og = h("optgroup", { label: g.name });
        A.specialties.filter(function (s) { return s.group === g.id; }).forEach(function (s) { og.append(h("option", { value: s.id, text: s.name + (s.basis === "survey" ? "" : " (est.)") })); });
        sel.append(og);
      });
      sel.addEventListener("change", function () { setState({ spec: sel.value }); });
    });
    document.querySelectorAll('select[data-bind="metro"]').forEach(function (sel) {
      clear(sel).append(h("option", { value: "", text: "United States (average metro)" }));
      G.metros.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (m) { sel.append(h("option", { value: m.id, text: m.name + ", " + m.st })); });
      sel.addEventListener("change", function () { setState({ metro: sel.value }); });
    });
    $("#sort-spec").addEventListener("change", function (e) { state.sort = e.target.value; renderSpecialties(); observe(); });
  }
  function syncSelects() {
    document.querySelectorAll('select[data-bind="spec"]').forEach(function (s) { s.value = state.spec; });
    document.querySelectorAll('select[data-bind="metro"]').forEach(function (s) { s.value = state.metro; });
  }

  /* ---------- explorer ---------- */
  function renderExplorer() {
    var s = specById[state.spec], where = metroLabel(state.metro), m = state.metro ? metroById[state.metro] : null;
    var sum = clear($("#ex-summary"));
    sum.style.setProperty("--g", gvar(s.group));
    sum.append(
      h("div", { class: "summary-main" },
        h("span", { class: "g-chip" }, h("i", { class: "g-dot" }), groupById[s.group].name, estTag(s)),
        h("h2", { text: s.name }),
        h("p", { class: "summary-where", text: "in " + where }),
        h("p", { class: "summary-blurb", text: s.blurb })),
      h("div", { class: "summary-fig" },
        h("span", { class: "stat-label", text: s.basis === "survey" ? "National average" : "Estimated national average" }),
        h("span", { class: "summary-val num", text: usd(s.pay) }),
        m ? h("span", { class: "stat-sub", text: where + " pays all physicians " + pct(m.pay / A.national - 1) + " vs the U.S." }) : h("span", { class: "stat-sub", text: "All physicians average " + usd(A.national) })));
    var grid = $("#ex-prices"); grid.classList.add("reveal");
    priceGrid(grid, s, state.metro);
    $("#ex-note").textContent = (s.basis === "survey" ? "" : "The national figure is an estimate. " + s.note + " ")
      + "Figures marked ≈ are modeled: specialty average × place factor × employer factor, rounded to the nearest $1,000. Bars share one scale across every path and metro.";
    $("#ex-ranges-eyebrow").textContent = where;
    var host = clear($("#ex-ranges"));
    host.append(h("div", { class: "range-axis" }, h("span"), ticks(AX, 200), h("span", { text: "low to high" })));
    byPay.forEach(function (sp, i) {
      var a = price(sp, state.metro, "city", "public"), b = price(sp, state.metro, "rural", "private");
      host.append(h("button", {
        class: "range-row" + (sp.id === s.id ? " is-current" : "") + (sp.basis === "survey" ? "" : " is-est"), type: "button", "aria-pressed": String(sp.id === s.id),
        style: { "--g": gvar(sp.group), "--i": i },
        tip: { t: sp.name + ", " + where, v: usdK(a) + " to " + usdK(b), s: "Lowest to highest of the six modeled prices" },
        onclick: function () { setState({ spec: sp.id }); window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); }
      },
        h("span", { class: "range-name" }, h("i", { class: "g-dot" }), h("span", { text: sp.name }), estTag(sp)),
        h("span", { class: "range-track" }, h("i", { class: "range-fill", style: { left: w(a / AX), width: w((b - a) / AX) } })),
        h("span", { class: "range-span num", text: usdK(a) + " – " + usdK(b) })));
    });
  }

  /* ---------- cities ---------- */
  function cssColor(name, fallback) {
    var v = getComputedStyle(root).getPropertyValue(name).trim() || fallback, m = /^#([0-9a-f]{6})$/i.exec(v);
    if (!m) { v = fallback; m = /^#([0-9a-f]{6})$/i.exec(v); }
    return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
  }
  function renderCities() {
    var a = cssColor("--seq-lo", "#cfe3df"), b = cssColor("--seq-hi", "#0f766e");
    var seq = function (t) { t = Math.max(0, Math.min(1, t)); return "rgb(" + a.map(function (x, i) { return Math.round(x + (b[i] - x) * t); }).join(",") + ")"; };
    var pays = G.metros.map(function (m) { return m.pay; });
    var min = Math.min.apply(null, pays), max = Math.max.apply(null, pays);
    var svg = h("svg", { class: "map", viewBox: "0 0 975 610", role: "group", "aria-label": "Map of 60 U.S. metro areas colored by average physician pay" },
      h("path", { class: "land", d: G.nation }), h("path", { class: "borders", d: G.borders }));
    G.metros.slice().sort(function (x, y) { return (x.id === state.metro) - (y.id === state.metro) || x.pay - y.pay; }).forEach(function (m) {
      var sel = m.id === state.metro, pick = function () { setState({ metro: sel ? "" : m.id }); };
      svg.append(h("g", {
        class: "metro" + (sel ? " is-selected" : ""), tabindex: "0", role: "button", "aria-pressed": String(sel),
        "aria-label": m.name + ", " + m.st + ": " + usd(m.pay) + ", rank " + m.rank + " of 60",
        tip: { t: m.name + ", " + m.st, v: usd(m.pay), s: "Rank " + m.rank + " of 60 · all physicians" },
        onclick: pick, onkeydown: function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } }
      },
        h("circle", { class: "hit", cx: m.x, cy: m.y, r: 18 }),
        sel ? h("circle", { class: "ping", cx: m.x, cy: m.y, r: 13 }) : null,
        h("circle", { class: "dot", cx: m.x, cy: m.y, r: sel ? 12 : 8.5, fill: seq((m.pay - min) / (max - min)) })));
    });
    if (state.metro) {
      var sm = metroById[state.metro], right = sm.x > 720;
      svg.append(h("text", { class: "pin-label", x: sm.x + (right ? -20 : 20), y: sm.y + 7, "text-anchor": right ? "end" : "start", text: sm.name }));
    }
    clear($("#map-host")).append(svg);
    clear($("#map-scale")).append(h("span", { text: usdK(min) }), h("i", { style: { background: "linear-gradient(90deg," + seq(0) + "," + seq(1) + ")" } }), h("span", { text: usdK(max) }));

    var s = specById[state.spec], m = state.metro ? metroById[state.metro] : null, d = clear($("#metro-detail"));
    var kv = h("dl", { class: "kv" },
      h("dt", { text: "Average pay, all physicians" }), h("dd", { class: "num", text: usd(m ? m.pay : A.national) }),
      m ? h("dt", { text: "Against the national average" }) : null, m ? h("dd", { class: "num", text: pct(m.pay / A.national - 1) }) : null,
      h("dt", { class: "kv-head" }, s.name + " here, modeled", estTag(s)));
    LOCS.forEach(function (l) { ["private", "public"].forEach(function (o) {
      kv.append(h("dt", { text: l.name + ", " + o }), h("dd", { class: "num", text: approx(price(s, state.metro, l.id, o)) }));
    }); });
    d.append(h("p", { class: "eyebrow", text: m ? "Selected metro" : "No metro selected" }),
      h("h2", { class: "detail-name", text: m ? m.name + ", " + m.st : "United States" }),
      m ? h("div", { class: "badges" },
        h("span", { class: "badge", text: "Rank " + m.rank + " of 60" }),
        m.col ? h("span", { class: "badge " + (m.col === "top" ? "b-hi" : "b-lo"), text: (m.col === "top" ? "Top 10" : "Bottom 10") + " after cost of living" }) : null)
        : h("p", { class: "fine", text: "Select a dot on the map or a row in the ranking. National figures are shown until you do." }),
      kv, h("a", { class: "btn btn-ghost", href: "#explorer", text: "Open in the explorer" }));

    var list = clear($("#metro-list"));
    G.metros.forEach(function (mm, i) {
      var sel = mm.id === state.metro;
      list.append(h("button", { class: "metro-row" + (sel ? " is-selected" : ""), type: "button", "aria-pressed": String(sel), style: { "--i": i % 20 }, onclick: function () { setState({ metro: sel ? "" : mm.id }); } },
        h("span", { class: "metro-rank num", text: String(mm.rank) }),
        h("span", { class: "metro-name", text: mm.name + ", " + mm.st }),
        h("span", { class: "metro-track" }, h("i", { class: "fill", style: { "--w": w(mm.pay / max) } })),
        h("span", { class: "metro-pay num", text: usdK(mm.pay) })));
    });
  }

  /* ---------- employers ---------- */
  function renderPractice() {
    clear($("#practice-stats")).append(
      stat({ label: "Private practice", count: Math.round(PRIVATE_AVG), pre: "$", final: usd(PRIVATE_AVG), sub: "Mean of group and solo practice settings" }),
      stat({ label: "Public (government)", count: PUBLIC_AVG, pre: "$", final: usd(PUBLIC_AVG), sub: "VA, military, state and county employers" }),
      stat({ label: "Academic, for reference", count: ACADEMIC_AVG, pre: "$", final: usd(ACADEMIC_AVG), sub: "University-affiliated medical centers" }));
    var KIND = { private: ["var(--priv)", "Private practice"], public: ["var(--pub)", "Public (government)"], other: ["var(--neutral)", "Other employer"] };
    var max = A.settings[0].pay, host = clear($("#setting-bars"));
    A.settings.forEach(function (s, i) {
      host.append(barRow({ name: s.name, frac: s.pay / max, color: KIND[s.kind][0], val: usd(s.pay), i: i,
        tip: { t: s.name + " · " + KIND[s.kind][1], v: usd(s.pay), s: pct(s.pay / A.national - 1) + " against the all-physician average" } }));
    });
    host.classList.add("by-kind");
    var DBX = 800000, db = clear($("#dumbbells"));
    byPay.forEach(function (s, i) {
      var pub = s.pay * OWN.public, pri = s.pay * OWN.private;
      db.append(h("div", { class: "db-row", tabindex: "0", style: { "--i": i }, tip: { t: s.name, v: approx(pri) + " private", s: approx(pub) + " public · gap " + approx(pri - pub) } },
        h("span", { class: "db-name" }, h("span", { text: s.name }), estTag(s)),
        h("span", { class: "db-track" },
          h("span", { class: "db-link", style: { left: w(pub / DBX), width: w((pri - pub) / DBX) } }),
          h("span", { class: "db-dot public", style: { left: w(pub / DBX) } }),
          h("span", { class: "db-dot private", style: { left: w(pri / DBX) } })),
        h("span", { class: "db-vals num", text: usdK(pub) + " → " + usdK(pri) })));
    });
    db.append(h("div", { class: "db-axis" }, h("span"), ticks(DBX, 200), h("span")));
  }

  /* ---------- journal ---------- */
  var J = (window.JOURNAL || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  var METRICS = [
    { id: "netWorth", name: "Net worth" }, { id: "income", name: "Monthly income" }, { id: "saved", name: "Saved" },
    { id: "invested", name: "Invested" }, { id: "debt", name: "Debt remaining" }
  ];
  var journalMetric = null, targetEntry = null;
  function parseDate(d) { var p = d.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function fmtDate(d, o) { o.timeZone = "UTC"; return parseDate(d).toLocaleDateString("en-US", o); }
  function longDate(d) { return fmtDate(d, { year: "numeric", month: "long", day: "numeric" }); }
  function monthYear(d) { return fmtDate(d, { year: "numeric", month: "short" }); }
  function money(n) {
    var a = Math.abs(n), sign = n < 0 ? "−" : "";
    if (a >= 1e6) return sign + "$" + (a / 1e6).toFixed(a % 1e6 ? 2 : 0) + "M";
    if (a >= 1e4) return sign + "$" + (a / 1e3).toFixed(a % 1e3 ? 1 : 0) + "K";
    return sign + "$" + Math.round(a).toLocaleString("en-US");
  }
  function niceStep(raw) { var p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
  function seriesFor(id) {
    return J.filter(function (e) { return e.numbers && typeof e.numbers[id] === "number"; })
      .map(function (e) { return { date: e.date, t: parseDate(e.date).getTime(), v: e.numbers[id], title: e.title, example: !!e.example }; })
      .sort(function (a, b) { return a.t - b.t; });
  }
  function renderTrend() {
    var flow = clear($("#journal-flow")), trace = clear($("#journal-trace")), chips = clear($("#journal-metrics"));
    var avail = METRICS.filter(function (m) { return seriesFor(m.id).length > 0; });
    if (!avail.length) {
      $("#journal-chart-title").textContent = "Progress over time";
      trace.append(h("div", { class: "empty" }, h("strong", { text: "No figures logged yet" }), h("span", { text: "When an entry records income, savings, debt or net worth, it is charted here." })));
      return;
    }
    if (!journalMetric || !avail.some(function (m) { return m.id === journalMetric; })) journalMetric = avail[0].id;
    avail.forEach(function (m) {
      chips.append(h("button", { class: "chip", type: "button", "aria-pressed": String(m.id === journalMetric), text: m.name, onclick: function () { journalMetric = m.id; renderTrend(); } }));
    });
    var metric = avail.filter(function (m) { return m.id === journalMetric; })[0], pts = seriesFor(metric.id);
    $("#journal-chart-title").textContent = metric.name + " over time";
    var W = Math.max(280, trace.clientWidth || 720), Hh = 260, mL = 66, mR = 90, mT = 22, mB = 36;
    var vs = pts.map(function (p) { return p.v; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    if (lo === hi) { lo -= Math.abs(lo) * 0.1 || 1; hi += Math.abs(hi) * 0.1 || 1; }
    var step = niceStep((hi - lo) / 3), y0 = Math.floor(lo / step) * step, y1 = Math.ceil(hi / step) * step;
    var t0 = pts[0].t, t1 = pts[pts.length - 1].t;
    var X = function (t) { return t1 === t0 ? (mL + W - mR) / 2 : mL + 16 + (t - t0) / (t1 - t0) * (W - mL - mR - 16); };
    var Y = function (v) { return mT + (1 - (v - y0) / (y1 - y0)) * (Hh - mT - mB); };
    var svg = h("svg", { class: "line-chart", viewBox: "0 0 " + W + " " + Hh, role: "group", "aria-label": metric.name + " over time, " + pts.length + " points" });
    for (var v = y0; v <= y1 + step / 2; v += step) {
      svg.append(h("line", { class: "gridline", x1: mL, x2: W - mR + 8, y1: Y(v), y2: Y(v) }), h("text", { x: mL - 8, y: Y(v) + 4, "text-anchor": "end", text: money(v) }));
    }
    svg.append(h("line", { class: "axis", x1: mL, x2: W - mR + 8, y1: Hh - mB, y2: Hh - mB }));
    var every = Math.ceil(pts.length / Math.max(2, Math.floor((W - mL - mR) / 90)));
    pts.forEach(function (p, i) {
      if (i % every === 0 || i === pts.length - 1) {
        if (i !== pts.length - 1 && X(t1) - X(p.t) < 78) return;
        svg.append(h("text", { x: X(p.t), y: Hh - mB + 20, "text-anchor": "middle", text: monthYear(p.date) }));
      }
    });
    if (pts.length > 1) {
      var d = pts.map(function (p, i) { return (i ? "L" : "M") + X(p.t).toFixed(1) + " " + Y(p.v).toFixed(1); }).join(" ");
      svg.append(h("path", { class: "wash", d: d + " L" + X(t1).toFixed(1) + " " + (Hh - mB) + " L" + X(t0).toFixed(1) + " " + (Hh - mB) + " Z" }),
        h("path", { class: "series", d: d, pathLength: "1" }));
    }
    pts.forEach(function (p) {
      svg.append(h("circle", { class: "pt", cx: X(p.t), cy: Y(p.v), r: 5.5 }),
        h("circle", { class: "pt-hit", cx: X(p.t), cy: Y(p.v), r: 18, tabindex: "0", role: "img", "aria-label": longDate(p.date) + ": " + usd(p.v),
          tip: { t: longDate(p.date) + (p.example ? " · sample" : ""), v: usd(p.v), s: metric.name + " · " + p.title } }));
    });
    var last = pts[pts.length - 1];
    svg.append(h("text", { class: "end-label", x: X(last.t) + 12, y: Y(last.v) + 5, text: money(last.v) }));
    trace.append(svg);

    var withNums = J.filter(function (e) { return e.numbers; }).slice(0, 4).reverse(), tbody = h("tbody");
    avail.forEach(function (m) {
      var tr = h("tr", { class: m.id === journalMetric ? "is-traced" : null }, h("th", { scope: "row", text: m.name }));
      withNums.forEach(function (e) { tr.append(h("td", { class: "num", text: typeof e.numbers[m.id] === "number" ? usd(e.numbers[m.id]) : "—" })); });
      tbody.append(tr);
    });
    flow.append(h("table", { class: "grid-table flow" },
      h("thead", null, h("tr", null, h("th", { scope: "col", text: "Figure" }), withNums.map(function (e) { return h("th", { scope: "col", text: monthYear(e.date) }); }))), tbody));
  }
  function entryLink(id) { return location.href.split("#")[0] + "#entry-" + id; }
  function entrySec(title, content) { return h("div", { class: "entry-sec" }, h("h4", { text: title }), content); }
  function renderJournal() {
    var by = $("#journal-byline"), bits = [];
    if (META.name) bits.push("By " + META.name);
    if (META.goal) bits.push("Goal: " + META.goal);
    if (META.opened) bits.push("Started " + longDate(META.opened));
    by.hidden = !bits.length; by.textContent = bits.join(" · ");
    var hasExample = J.some(function (e) { return e.example; }), real = J.filter(function (e) { return !e.example; });
    $("#journal-example-note").hidden = !hasExample;
    $("#journal-band-meta").textContent = real.length ? "Latest entry: " + real[0].title : "Read the journal";
    var host = clear($("#journal-entries"));
    if (!J.length) host.append(h("div", { class: "panel empty" }, h("strong", { text: "The first entry is on its way" }), h("span", { text: "Entries appear here, newest first." })));
    J.forEach(function (e) {
      var nums = null;
      if (e.numbers) {
        nums = h("dl", { class: "num-grid" });
        METRICS.forEach(function (m) { if (typeof e.numbers[m.id] === "number") nums.append(h("div", null, h("dt", { text: m.name }), h("dd", { class: "num", text: usd(e.numbers[m.id]) }))); });
      }
      var felt = e.felt || e.s, meaning = e.meaning || e.a, next = e.next || e.p;
      var feltParas = felt ? [felt] : (e.body || []);
      var status = h("span", { role: "status", class: "fine" });
      host.append(h("article", { class: "panel entry reveal" + (targetEntry === e.id ? " is-target" : ""), id: "entry-card-" + e.id },
        h("div", { class: "entry-meta" },
          h("span", { class: "eyebrow", text: longDate(e.date) + (e.type ? " · " + e.type : "") }),
          e.example ? h("span", { class: "tag", style: { margin: "0" }, text: "Sample" }) : null),
        h("h3", { class: "entry-title", text: e.title }),
        feltParas.length ? entrySec("How it felt", feltParas.map(function (par) { return h("p", { text: par }); })) : null,
        nums ? entrySec("The numbers", nums) : null,
        meaning ? entrySec("What it means", h("p", { text: meaning })) : null,
        next ? entrySec("What's next", h("p", { text: next })) : null,
        h("div", { class: "entry-foot" },
          h("button", {
            class: "link-btn", type: "button", text: "Copy link to this entry",
            onclick: function () {
              var url = entryLink(e.id), done = function () { status.textContent = "Link copied"; }, fail = function () { status.textContent = url; };
              try { navigator.clipboard.writeText(url).then(done, fail); } catch (err) { fail(); }
            }
          }), status)));
    });
    renderTrend();
  }

  /* ---------- fellowship match ---------- */
  var F = window.FELLOWSHIP || null;
  var FM = { year: "2026", sort: "rate", dir: 1, spec: "cards" };
  var FTYPES = [
    { id: "md", name: "U.S. MD", long: "U.S. MD graduates" },
    { id: "do", name: "U.S. DO", long: "U.S. DO graduates" },
    { id: "usimg", name: "U.S. IMG", long: "U.S. citizen IMGs" },
    { id: "img", name: "Non-U.S. IMG", long: "Non-U.S. citizen IMGs" }
  ];
  function tvar(id) { return "var(--t-" + id + ")"; }
  function fmOther(yr) { return yr === "2026" ? "2025" : "2026"; }
  function fmStats(s, yr) {
    var a = s.y[yr];
    return { programs: a[0], positions: a[1], filled: a[2], pref: a[3], here: a[4], elsewhere: a[5], none: a[6],
      md: a[7], do: a[8], usimg: a[9], img: a[10], can: a[11],
      rate: a[3] ? a[4] / a[3] : 0, fill: a[1] ? a[2] / a[1] : 0, per: a[1] ? a[3] / a[1] : 0, doShare: a[2] ? a[8] / a[2] : 0 };
  }
  function fmDeg(s) {
    var d = s.deg;
    if (!d) return null;
    return { all: d[0], mdN: d[1], mdM: d[2], doN: d[3], doM: d[4], md: d[1] ? d[2] / d[1] : 0, do: d[3] ? d[4] / d[3] : 0 };
  }
  function fmSpec(id) { return F.specialties.filter(function (s) { return s.id === id; })[0]; }
  function p1(x) { return (x * 100).toFixed(1) + "%"; }
  function n0(x) { return Math.round(x).toLocaleString("en-US"); }
  function fmDelta(now, before, kind) {
    var d = now - before, txt;
    if (kind === "pts") { d = Math.round(d * 1000) / 1000; txt = Math.abs(d * 100).toFixed(1) + " pts"; }
    else if (kind === "x") { d = Math.round(d * 100) / 100; txt = Math.abs(d).toFixed(2); }
    else txt = n0(Math.abs(d));
    return h("span", { class: "fm-d " + (d > 0 ? "up" : d < 0 ? "down" : "flat"), text: d === 0 ? "no change" : (d > 0 ? "+" : "−") + txt });
  }
  function joinAnd(parts) { return parts.length < 2 ? parts.join("") : parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1]; }
  function fmRows(yr) { return F.specialties.map(function (s) { return { s: s, r: fmStats(s, yr) }; }); }

  function renderFmYears() {
    var host = clear($("#fm-years"));
    ["2026", "2025"].forEach(function (yr) {
      var Y = F.years[yr];
      host.append(h("button", { class: "chip", type: "button", "aria-pressed": String(FM.year === yr),
        onclick: function () { if (FM.year === yr) return; FM.year = yr; renderFmYearViews(); observe(); } },
        h("b", { text: Y.label }), h("span", { class: "fm-chip-sub", text: "starts " + Y.starts })));
    });
    $("#fm-when").textContent = "Match Day " + F.years[FM.year].matchDay + ". Fellowships start " + F.years[FM.year].starts + ".";
  }

  function renderFmStats() {
    var yr = FM.year, oy = fmOther(yr), im = F.allIM[yr], imo = F.allIM[oy], O = F.overall[yr];
    var doR = O.types.do[1] / O.types.do[0], mdR = O.types.md[1] / O.types.md[0], diff = im[1] - imo[1];
    clear($("#fm-stats")).append(
      stat({ label: "IM fellowship positions offered", count: im[1], final: n0(im[1]), sub: n0(im[0]) + " programs · " + (diff >= 0 ? "+" : "−") + n0(Math.abs(diff)) + " vs the " + oy + " match" }),
      stat({ label: "IM positions filled", count: +(im[2] / im[1] * 100).toFixed(1), dec: 1, suf: "%", final: p1(im[2] / im[1]), sub: n0(im[1] - im[2]) + " spots went unfilled" }),
      stat({ label: "DO applicants who matched", count: +(doR * 100).toFixed(1), dec: 1, suf: "%", final: p1(doR), sub: "MD graduates: " + p1(mdR) + " · whole match" }),
      stat({ label: "IM spots filled by DOs", count: im[4], final: n0(im[4]), sub: p1(im[4] / im[2]) + " of filled spots · " + n0(imo[4]) + " in the " + oy + " match" }));
  }

  function renderFmPoints() {
    var yr = FM.year, list = fmRows(yr), O = F.overall;
    var big = list.filter(function (x) { return x.r.pref >= 100 && !x.s.after; }).sort(function (a, b) { return a.r.rate - b.r.rate; });
    var hard = big.slice(0, 3);
    var miss = Math.round(hard.reduce(function (a, x) { return a + (1 - x.r.rate); }, 0) / hard.length * 10);
    var spare = list.filter(function (x) { return x.r.positions > x.r.pref && !x.s.after; })
      .sort(function (a, b) { return (b.r.positions - b.r.pref) - (a.r.positions - a.r.pref); }).slice(0, 4);
    function rt(t, k) { return O[k].types[t][1] / O[k].types[t][0]; }
    var moves = F.specialties.map(function (s) { var a = fmStats(s, "2025").do, b = fmStats(s, "2026").do; return { s: s, a: a, b: b, d: b - a }; })
      .sort(function (x, y) { return y.d - x.d; });
    var ups = moves.filter(function (m) { return m.d > 0; }).slice(0, 2), down = moves[moves.length - 1];
    var degs = F.specialties.filter(function (s) { var d = fmDeg(s); return d && d.doN >= 30 && !s.after; })
      .map(function (s) { var d = fmDeg(s); return { s: s, d: d, gap: d.md - d.do }; }).sort(function (a, b) { return b.gap - a.gap; });
    var close = degs.slice().sort(function (a, b) { return Math.abs(a.gap) - Math.abs(b.gap); }).slice(0, 3);
    var pts = [
      ["Hardest to match: ", joinAnd(hard.map(function (x) { return x.s.short + " (" + p1(x.r.rate) + ")"; })) + ". About " + miss + " in 10 applicants who ranked them first did not get them."],
      ["More spots than first-choice applicants: ", spare.length ? joinAnd(spare.map(function (x) { return x.s.short + " (" + n0(x.r.positions) + " spots, " + n0(x.r.pref) + " applicants)"; })) + ". Many of these still went unfilled." : "none this year."],
      ["DO match rate, whole match: ", p1(rt("do", yr)) + " for DO graduates against " + p1(rt("md", yr)) + " for MD graduates. In the " + fmOther(yr) + " match it was " + p1(rt("do", fmOther(yr))) + " against " + p1(rt("md", fmOther(yr))) + "."],
      ["DO-filled spots, 2025 to 2026 match: ", "the biggest rises were " + joinAnd(ups.map(function (m) { return m.s.short + " (" + m.a + " to " + m.b + ")"; })) + (down && down.d < 0 ? ", and the biggest drop was " + down.s.short + " (" + down.a + " to " + down.b + ")." : ".")],
      ["DO vs MD odds, 2025 match: ", "the gap was widest in " + joinAnd(degs.slice(0, 3).map(function (x) { return x.s.short + " (DO " + p1(x.d.do) + ", MD " + p1(x.d.md) + ")"; })) + ". It was smallest in " + joinAnd(close.map(function (x) { return x.s.short; })) + "."]
    ];
    var host = clear($("#fm-points"));
    host.append(h("h3", { text: "What stands out in the " + F.years[yr].label }),
      h("ol", null, pts.map(function (p, i) { return h("li", { style: { "--i": i } }, h("b", { text: p[0] }), p[1]); })));
  }

  function fmHead(cols) {
    return h("div", { class: "fm-bar fm-bar-head", "aria-hidden": "true" }, cols.map(function (c) { return h("span", { text: c }); }));
  }

  function renderFmRank() {
    var yr = FM.year, host = clear($("#fm-rank"));
    $("#fm-rank-eyebrow").textContent = F.years[yr].label + " · applicants who ranked it first";
    host.append(fmHead(["Fellowship", "Share who matched", "Rate", "Per spot"]));
    fmRows(yr).sort(function (a, b) { return a.r.rate - b.r.rate; }).forEach(function (x, i) {
      var s = x.s, r = x.r;
      host.append(h("button", { class: "fm-bar", type: "button", style: { "--g": gvar(s.group), "--i": i },
        tip: { t: s.name + " · " + F.years[yr].label, v: p1(r.rate) + " matched", s: n0(r.here) + " of " + n0(r.pref) + " first-choice applicants · " + n0(r.none) + " matched nowhere · " + n0(r.positions) + " positions" },
        onclick: function () { fmShow(s.id); } },
        h("span", { class: "bar-label" }, h("i", { class: "g-dot" }), h("span", { text: s.name }),
          s.after ? h("span", { class: "tag", text: "After cards" }) : r.pref < 40 ? h("span", { class: "tag", text: "Small" }) : null),
        h("span", { class: "bar-track" }, h("span", { class: "bar-fill fill", style: { "--w": w(r.rate) } })),
        h("span", { class: "bar-val num", text: p1(r.rate) }),
        h("span", { class: "fm-per num" }, r.per.toFixed(2), h("span", { class: "fm-unit", text: " per spot" }))));
    });
  }

  function renderFmDegree() {
    var yr = FM.year, oy = fmOther(yr), host = clear($("#fm-degree")), O = F.overall;
    host.append(fmHead(["Applicant type", "Matched anywhere", "Rate", "2025 → 2026"]));
    FTYPES.forEach(function (t, i) {
      var a = O[yr].types[t.id], b = O[oy].types[t.id], r = a[1] / a[0], ro = b[1] / b[0];
      var r25 = O["2025"].types[t.id][1] / O["2025"].types[t.id][0], r26 = O["2026"].types[t.id][1] / O["2026"].types[t.id][0];
      host.append(h("div", { class: "fm-bar", tabindex: "0", style: { "--g": tvar(t.id), "--i": i },
        tip: { t: t.long + " · " + F.years[yr].label, v: p1(r) + " matched", s: n0(a[1]) + " of " + n0(a[0]) + " applicants · " + F.years[oy].label + ": " + p1(ro) } },
        h("span", { class: "bar-label" }, h("i", { class: "g-dot" }), h("span", { text: t.long })),
        h("span", { class: "bar-track fm-track" }, h("span", { class: "bar-fill fill", style: { "--w": w(r) } }), h("span", { class: "fm-ghost", style: { left: w(ro) } })),
        h("span", { class: "bar-val num", text: p1(r) }),
        fmDelta(r26, r25, "pts")));
    });
    host.append(h("p", { class: "fine fm-under", text: "Whole Medicine and Pediatric Specialties Match, " + F.years[yr].label + ": " + n0(O[yr].matched) + " of " + n0(O[yr].certified) + " applicants matched (" + p1(O[yr].matched / O[yr].certified) + "), filling " + p1(O[yr].filled / O[yr].positions) + " of " + n0(O[yr].positions) + " positions." }));
  }

  function renderFmDb() {
    var host = clear($("#fm-db"));
    F.specialties.filter(function (s) { return s.deg; }).map(function (s) { return { s: s, d: fmDeg(s) }; })
      .sort(function (a, b) { return (b.d.md - b.d.do) - (a.d.md - a.d.do); })
      .forEach(function (x, i) {
        var d = x.d, s = x.s, lo = Math.min(d.md, d.do), hi = Math.max(d.md, d.do), gap = d.md - d.do;
        host.append(h("div", { class: "db-row", tabindex: "0", style: { "--i": i },
          tip: { t: s.name + " · 2025 match", v: "DO " + p1(d.do) + " · MD " + p1(d.md), s: n0(d.doM) + " of " + n0(d.doN) + " DOs and " + n0(d.mdM) + " of " + n0(d.mdN) + " MDs who ranked it matched there" + (s.degNote ? ". " + s.degNote : "") } },
          h("span", { class: "db-name" }, h("span", { text: s.name }), d.doN < 20 ? h("span", { class: "tag", text: "Few DOs" }) : null),
          h("span", { class: "db-track" },
            h("span", { class: "db-link", style: { left: w(lo), width: w(hi - lo) } }),
            h("span", { class: "db-dot fm-do", style: { left: w(d.do) } }),
            h("span", { class: "db-dot fm-md", style: { left: w(d.md) } })),
          h("span", { class: "db-vals num" }, h("span", { class: "fm-gap " + (gap > 0.0005 ? "neg" : "pos"), text: "DO " + (gap > 0.0005 ? "−" : "+") + Math.abs(gap * 100).toFixed(1) + " pts" }))));
      });
    var ax = h("div", { class: "ticks" });
    [0, 25, 50, 75, 100].forEach(function (k) { ax.append(h("span", { style: { left: k + "%" }, text: k + "%" })); });
    host.append(h("div", { class: "db-axis" }, h("span"), ax, h("span")));
  }

  function renderFmStack() {
    var yr = FM.year, host = clear($("#fm-stack"));
    $("#fm-stack-eyebrow").textContent = F.years[yr].label + " · filled positions by applicant type";
    var lg = clear($("#fm-stack-legend"));
    FTYPES.forEach(function (t) { lg.append(h("span", null, h("i", { class: "sw", style: { background: tvar(t.id) } }), t.long)); });
    lg.append(h("span", null, h("i", { class: "sw fm-sw-open" }), "Unfilled"));
    host.append(fmHead(["Fellowship", "Positions, by who filled them", "Filled", "DO share"]));
    fmRows(yr).sort(function (a, b) { return b.r.positions - a.r.positions; }).forEach(function (x, i) {
      var s = x.s, r = x.r;
      var segs = FTYPES.map(function (t) { return h("i", { class: "fm-seg", style: { flexGrow: String(r[t.id]), background: tvar(t.id) } }); });
      if (r.can) segs.push(h("i", { class: "fm-seg", style: { flexGrow: String(r.can), background: "var(--muted)" } }));
      host.append(h("div", { class: "fm-bar fm-stackrow", tabindex: "0", style: { "--i": i, "--g": "var(--neutral)" },
        tip: { t: s.name + " · " + n0(r.filled) + " of " + n0(r.positions) + " positions filled", v: "DO " + n0(r.do) + " (" + p1(r.doShare) + ")", s: "MD " + n0(r.md) + " · U.S. IMG " + n0(r.usimg) + " · non-U.S. IMG " + n0(r.img) + (r.can ? " · Canadian " + r.can : "") } },
        h("span", { class: "bar-label" }, h("span", { text: s.name })),
        h("span", { class: "bar-track fm-stacktrack" }, h("span", { class: "fill fm-stackfill", style: { "--w": w(r.fill) } }, segs)),
        h("span", { class: "bar-val num", text: p1(r.fill) }),
        h("span", { class: "fm-per num" }, p1(r.doShare), h("span", { class: "fm-unit", text: " DO" }))));
    });
  }

  function fmMini(label, frac, val, i) {
    return h("div", { class: "fm-mini" }, h("span", { class: "fm-mini-l", text: label }),
      h("span", { class: "bar-track" }, h("span", { class: "bar-fill fill", style: { "--w": w(frac), "--i": i } })),
      h("span", { class: "num", text: val }));
  }
  function fmShow(id) {
    FM.spec = id; var sel = $("#fm-spec"); sel.value = id; renderFmDetail(); observe();
    var host = $("#fm-detail");
    if (host.scrollIntoView) host.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }
  function fillFmSelect() {
    var sel = clear($("#fm-spec"));
    F.specialties.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (s) { sel.append(h("option", { value: s.id, text: s.name })); });
    sel.value = FM.spec;
    sel.addEventListener("change", function () { FM.spec = sel.value; renderFmDetail(); observe(); });
  }
  function renderFmDetail() {
    var s = fmSpec(FM.spec), a = fmStats(s, "2025"), b = fmStats(s, "2026"), d = fmDeg(s), pay = s.pay && specById[s.pay];
    var host = clear($("#fm-detail"));
    var maxPer = Math.max(2, a.per, b.per);
    var kpis = [
      h("div", { class: "fm-kpi" }, h("h4", { text: "Match rate, ranked it first" }), fmMini("2025 match", a.rate, p1(a.rate), 0), fmMini("2026 match", b.rate, p1(b.rate), 1)),
      h("div", { class: "fm-kpi" }, h("h4", { text: "First-choice applicants per spot" }), fmMini("2025 match", a.per / maxPer, a.per.toFixed(2), 2), fmMini("2026 match", b.per / maxPer, b.per.toFixed(2), 3)),
      h("div", { class: "fm-kpi" }, h("h4", { text: "Positions filled" }), fmMini("2025 match", a.fill, p1(a.fill), 4), fmMini("2026 match", b.fill, p1(b.fill), 5))
    ];
    if (d) kpis.push(h("div", { class: "fm-kpi fm-kpi-deg" }, h("h4", { text: "DO vs MD odds, 2025 match" }),
      h("div", { class: "fm-mini t-do" }, h("span", { class: "fm-mini-l", text: "DO grads" }), h("span", { class: "bar-track" }, h("span", { class: "bar-fill fill", style: { "--w": w(d.do), "--i": 6 } })), h("span", { class: "num", text: p1(d.do) })),
      h("div", { class: "fm-mini t-md" }, h("span", { class: "fm-mini-l", text: "MD grads" }), h("span", { class: "bar-track" }, h("span", { class: "bar-fill fill", style: { "--w": w(d.md), "--i": 7 } })), h("span", { class: "num", text: p1(d.md) })),
      h("p", { class: "fm-kpi-note", text: n0(d.doM) + " of " + n0(d.doN) + " DOs and " + n0(d.mdM) + " of " + n0(d.mdN) + " MDs who ranked it matched." + (s.degNote ? " " + s.degNote : "") })));
    var rows = [
      ["Programs", a.programs, b.programs, "n"], ["Positions offered", a.positions, b.positions, "n"], ["Positions filled", a.filled, b.filled, "n"],
      ["Fill rate", a.fill, b.fill, "pts"], ["Ranked it first", a.pref, b.pref, "n"], ["First-choice applicants per spot", a.per, b.per, "x"],
      ["Matched, of those who ranked it first", a.here, b.here, "n"], ["Match rate, ranked it first", a.rate, b.rate, "pts"],
      ["Matched to a different fellowship", a.elsewhere, b.elsewhere, "n"], ["Did not match anywhere", a.none, b.none, "n"],
      ["Spots filled by U.S. MDs", a.md, b.md, "n"], ["Spots filled by U.S. DOs", a.do, b.do, "n"], ["DO share of filled spots", a.doShare, b.doShare, "pts"],
      ["Spots filled by U.S. IMGs", a.usimg, b.usimg, "n"], ["Spots filled by non-U.S. IMGs", a.img, b.img, "n"]
    ];
    function fmt(v, k) { return k === "pts" ? p1(v) : k === "x" ? v.toFixed(2) : n0(v); }
    var tb = h("tbody");
    rows.forEach(function (r, i) { tb.append(h("tr", { style: { "--i": i } }, h("th", { scope: "row", text: r[0] }), h("td", { class: "num", text: fmt(r[1], r[3]) }), h("td", { class: "num", text: fmt(r[2], r[3]) }), h("td", { class: "num" }, fmDelta(r[2], r[1], r[3])))); });
    host.append(h("div", { class: "panel fm-card by-kind reveal", style: { "--g": gvar(s.group) } },
      h("div", { class: "fm-card-head" },
        h("div", null, h("h3", null, h("i", { class: "g-dot" }), s.name),
          h("p", { text: (s.note ? s.note + " " : "") + s.years + (s.years === 1 ? " year" : " years") + " of fellowship." })),
        pay ? h("div", { class: "fm-pay" }, h("span", { text: "Average pay on this site" }), h("b", { class: "num", text: usd(pay.pay) }),
          h("button", { class: "link-btn", type: "button", text: "Price it →", onclick: function () { openSpec(pay.id); } })) : null),
      h("div", { class: "fm-kpis" }, kpis),
      h("div", { class: "scroll-x" }, h("table", { class: "grid-table fm-dtable" },
        h("thead", null, h("tr", null, h("th", { scope: "col", text: "Measure" }), h("th", { scope: "col", text: "2025 match" }), h("th", { scope: "col", text: "2026 match" }), h("th", { scope: "col", text: "Change" }))), tb))));
  }

  function renderFmYoy() {
    var host = clear($("#fm-yoy"));
    var tb = h("tbody");
    F.specialties.slice().sort(function (x, y) { return fmStats(y, "2026").positions - fmStats(x, "2026").positions; }).forEach(function (s, i) {
      var a = fmStats(s, "2025"), b = fmStats(s, "2026");
      function cell(x, y, kind) { return h("td", { class: "num" }, h("span", { class: "fm-ft", text: (kind === "pts" ? p1(x) : n0(x)) + " → " + (kind === "pts" ? p1(y) : n0(y)) }), fmDelta(y, x, kind)); }
      tb.append(h("tr", { style: { "--i": i, "--g": gvar(s.group) } },
        h("th", { scope: "row" }, h("i", { class: "g-dot" }), " ", s.name),
        cell(a.positions, b.positions, "n"), cell(a.pref, b.pref, "n"), cell(a.rate, b.rate, "pts"), cell(a.do, b.do, "n")));
    });
    host.append(h("table", { class: "grid-table fm-yoytable" },
      h("thead", null, h("tr", null, ["Fellowship", "Positions", "Ranked it first", "Match rate", "DO-filled spots"].map(function (c) { return h("th", { scope: "col", text: c }); }))), tb));
  }

  function renderFmScatter() {
    var yr = FM.year, host = clear($("#fm-scatter"));
    $("#fm-scatter-eyebrow").textContent = "Pay index × match rate · " + F.years[yr].label;
    var cw = host.clientWidth || 0, narrow = cw > 0 && cw < 620;
    var W = narrow ? Math.max(320, cw - 24) : 760, H = narrow ? 460 : 440, L = narrow ? 52 : 70, R = narrow ? 14 : 24, T = 18, B = 50, X0 = 0.55, X1 = 1, Y0 = 250000, Y1 = 700000;
    var sx = function (v) { return L + (Math.max(X0, Math.min(X1, v)) - X0) / (X1 - X0) * (W - L - R); };
    var sy = function (v) { return T + (1 - (v - Y0) / (Y1 - Y0)) * (H - T - B); };
    var svg = h("svg", { class: "fm-sc", viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Average pay against match rate for each fellowship" });
    [0.6, 0.7, 0.8, 0.9, 1].forEach(function (v) {
      svg.append(h("line", { class: "gl", x1: sx(v), x2: sx(v), y1: T, y2: H - B }), h("text", { class: "ax", x: sx(v), y: H - B + 20, "text-anchor": "middle" }, Math.round(v * 100) + "%"));
    });
    [300000, 400000, 500000, 600000, 700000].forEach(function (v) {
      svg.append(h("line", { class: "gl", x1: L, x2: W - R, y1: sy(v), y2: sy(v) }), h("text", { class: "ax", x: L - 10, y: sy(v) + 4, "text-anchor": "end" }, "$" + v / 1000 + "K"));
    });
    svg.append(h("text", { class: "ax ax-t", x: (L + W - R) / 2, y: H - 8, "text-anchor": "middle" }, narrow ? "Match rate  →  easier" : "Match rate, ranked it first  →  easier"),
      narrow ? null : h("text", { class: "ax ax-t", x: 16, y: (T + H - B) / 2, "text-anchor": "middle", transform: "rotate(-90 16 " + (T + H - B) / 2 + ")" }, "Average annual pay"));
    var pts = F.specialties.filter(function (s) { return s.pay && specById[s.pay] && s.id !== "pulm"; }).map(function (s) {
      var r = fmStats(s, yr), p = specById[s.pay].pay; return { s: s, r: r, p: p, x: sx(r.rate), y: sy(p) };
    }).sort(function (a, b) { return a.y - b.y; });
    var boxes = [];
    function hit(b) { return boxes.some(function (o) { return b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y; }) || b.x < L || b.x + b.w > W - 2; }
    pts.forEach(function (pt) { boxes.push({ x: pt.x - 8, y: pt.y - 8, w: 16, h: 16 }); });
    pts.forEach(function (pt, i) {
      var label = pt.s.short, tw = label.length * 6.9 + 4, th = 14, pick = null;
      [[12, 4], [-12 - tw, 4], [12, -10], [12, 18], [-12 - tw, -10], [-12 - tw, 18], [-tw / 2, -14], [-tw / 2, 26]].some(function (o) {
        var b = { x: pt.x + o[0], y: pt.y + o[1] - th + 3, w: tw, h: th };
        if (!hit(b)) { pick = o; boxes.push(b); return true; }
        return false;
      });
      if (!pick) pick = [12, 4];
      svg.append(h("g", { class: "pt", tabindex: "0", style: { "--g": gvar(pt.s.group), "--i": i },
        tip: { t: pt.s.name, v: p1(pt.r.rate) + " matched · " + usd(pt.p), s: (specById[pt.s.pay].basis === "survey" ? "Published pay average" : "Pay is an estimate") + " · " + F.years[yr].label } },
        h("circle", { cx: pt.x, cy: pt.y, r: 7.5 }),
        h("text", { class: "lab", x: pt.x + pick[0], y: pt.y + pick[1] }, label)));
    });
    host.append(svg);
  }

  var FCOLS = [
    { k: "name", t: "Fellowship" }, { k: "programs", t: "Programs" }, { k: "positions", t: "Positions" }, { k: "filled", t: "Filled" },
    { k: "fill", t: "Fill rate", f: "p" }, { k: "pref", t: "Ranked it first" }, { k: "per", t: "Per spot", f: "x" }, { k: "here", t: "Matched" },
    { k: "rate", t: "Match rate", f: "p" }, { k: "none", t: "Matched nowhere" }, { k: "md", t: "U.S. MD" }, { k: "do", t: "U.S. DO" },
    { k: "doShare", t: "DO share", f: "p" }, { k: "usimg", t: "U.S. IMG" }, { k: "img", t: "Non-U.S. IMG" }
  ];
  function renderFmTable() {
    var yr = FM.year, host = clear($("#fm-table"));
    $("#fm-table-eyebrow").textContent = "Every number · " + F.years[yr].label;
    var col = FCOLS.filter(function (c) { return c.k === FM.sort; })[0] || FCOLS[8];
    var rows = fmRows(yr).sort(function (a, b) {
      var va = col.k === "name" ? a.s.name : a.r[col.k], vb = col.k === "name" ? b.s.name : b.r[col.k];
      return (va < vb ? -1 : va > vb ? 1 : 0) * FM.dir;
    });
    var head = h("tr");
    FCOLS.forEach(function (c) {
      var on = c.k === FM.sort;
      head.append(h("th", { scope: "col", "aria-sort": on ? (FM.dir > 0 ? "ascending" : "descending") : null },
        h("button", { class: "fm-sort" + (on ? " on" : ""), type: "button",
          onclick: function () { if (FM.sort === c.k) FM.dir = -FM.dir; else { FM.sort = c.k; FM.dir = c.k === "name" || c.k === "rate" ? 1 : -1; } renderFmTable(); } },
          c.t, h("span", { class: "fm-arrow", "aria-hidden": "true", text: on ? (FM.dir > 0 ? "▲" : "▼") : "↕" }))));
    });
    var tb = h("tbody");
    rows.forEach(function (x, i) {
      var tr = h("tr", { style: { "--i": i, "--g": gvar(x.s.group) } });
      FCOLS.forEach(function (c) {
        if (c.k === "name") tr.append(h("th", { scope: "row" }, h("i", { class: "g-dot" }), " ", x.s.name));
        else { var v = x.r[c.k]; tr.append(h("td", { class: "num", text: c.f === "p" ? p1(v) : c.f === "x" ? v.toFixed(2) : n0(v) })); }
      });
      tb.append(tr);
    });
    var im = F.allIM[yr];
    var foot = h("tr", null, h("th", { scope: "row", text: "All internal medicine" }), h("td", { class: "num", text: n0(im[0]) }), h("td", { class: "num", text: n0(im[1]) }),
      h("td", { class: "num", text: n0(im[2]) }), h("td", { class: "num", text: p1(im[2] / im[1]) }), h("td", { class: "num", text: "·" }), h("td", { class: "num", text: "·" }),
      h("td", { class: "num", text: "·" }), h("td", { class: "num", text: "·" }), h("td", { class: "num", text: "·" }), h("td", { class: "num", text: n0(im[3]) }),
      h("td", { class: "num", text: n0(im[4]) }), h("td", { class: "num", text: p1(im[4] / im[2]) }), h("td", { class: "num", text: n0(im[5]) }), h("td", { class: "num", text: n0(im[6]) }));
    host.append(h("table", { class: "grid-table fm-table" }, h("thead", null, head), tb, h("tfoot", null, foot)),
      h("p", { class: "fine fm-under", text: "All internal medicine counts NRMP's internal medicine subspecialties only, so it leaves out the multidisciplinary fellowships in this table (allergy and immunology, palliative, sleep and addiction)." }));
  }

  function renderFmYearViews() {
    renderFmYears(); renderFmStats(); renderFmPoints(); renderFmRank(); renderFmDegree(); renderFmStack(); renderFmScatter(); renderFmTable();
  }
  function renderFellowship() {
    if (!F) return;
    fillFmSelect(); renderFmYearViews(); renderFmDb(); renderFmDetail(); renderFmYoy();
  }

  /* ---------- looks ---------- */
  function setLook(name, persist) {
    if (LOOKS.indexOf(name) < 0) name = "clean";
    root.setAttribute("data-look", name);
    document.querySelectorAll("[data-look-btn]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lookBtn === name)); });
    if (persist) store("stethoscope-look", name);
    renderCities(); observe();
  }
  document.querySelectorAll("[data-look-btn]").forEach(function (b) { b.addEventListener("click", function () { setLook(b.dataset.lookBtn, true); }); });

  /* ---------- routing ---------- */
  var VIEWS = ["overview", "explorer", "specialties", "cities", "practice", "fellowship", "journal", "method"];
  var lastView = null;
  function route() {
    var v = (location.hash || "").replace("#", "");
    var wanted = v.indexOf("entry-") === 0 ? v.slice(6) : null;
    if (wanted) v = "journal";
    if (wanted !== targetEntry) { targetEntry = wanted; renderJournal(); }
    if (VIEWS.indexOf(v) < 0) v = "overview";
    document.querySelectorAll("[data-view]").forEach(function (sec) { sec.hidden = sec.dataset.view !== v; });
    document.querySelectorAll("[data-nav]").forEach(function (a) {
      if (a.dataset.nav === v) { a.setAttribute("aria-current", "page"); if (a.scrollIntoView && lastView) a.scrollIntoView({ block: "nearest", inline: "center" }); }
      else a.removeAttribute("aria-current");
    });
    if (lastView && lastView !== v) window.scrollTo(0, 0);
    lastView = v; hideTip();
    if (v === "fellowship" && F) renderFmScatter();
    if (v === "journal") {
      renderTrend();
      var card = targetEntry && document.getElementById("entry-card-" + targetEntry);
      if (card && card.scrollIntoView) card.scrollIntoView({ block: "start" });
    }
    observe();
  }

  fillSelects(); syncSelects();
  renderOverview(); renderSpecialties(); renderExplorer(); renderPractice(); renderFellowship(); renderJournal();
  setLook(store("stethoscope-look") || "clean", false);
  route();
  window.addEventListener("hashchange", route);
  var resizeTimer = null;
  window.addEventListener("resize", function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { if (lastView === "journal") renderTrend(); if (lastView === "fellowship" && F) { renderFmScatter(); var sc = $("#fm-scatter"); if (sc) sc.classList.add("in"); } }, 150); });
})();
