/* Stethoscope Income — rendering and interaction. No dependencies. */
(function () {
  "use strict";
  var A = window.ATLAS, G = window.ATLAS_GEO;
  var NS = "http://www.w3.org/2000/svg";
  var SVG_TAGS = { svg: 1, g: 1, path: 1, circle: 1, rect: 1, text: 1, line: 1, title: 1 };
  var root = document.documentElement;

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
  function usd(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function usdK(n) { return "$" + Math.round(n / 1000) + "K"; }
  function approx(n) { return "≈ " + usd(Math.round(n / 1000) * 1000); }
  function pct(n) { return (n >= 0 ? "+" : "−") + Math.abs(n * 100).toFixed(1) + "%"; }
  function clamp(t) { return Math.max(0, Math.min(1, t)); }
  function isDark() {
    var t = root.getAttribute("data-theme");
    if (t) return t === "dark";
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  /* ---------- sequential color (one hue; darker = more in light, lighter = more in dark) ---------- */
  var RAMP = ["#cce3fd", "#b6d5f8", "#9dc8f7", "#84b9f3", "#6aabf1", "#519ced", "#338ced", "#257de0", "#2370cd", "#1b64be", "#1757ac", "#0f4a96", "#0e3d7e"];
  function rgb(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]; }
  function seq(t, lo) {
    lo = lo || 0;
    var u = lo + (1 - lo) * clamp(t);
    if (isDark()) u = 1 - u;
    var p = u * (RAMP.length - 1), i = Math.floor(p), f = p - i;
    var a = rgb(RAMP[i]), b = rgb(RAMP[Math.min(i + 1, RAMP.length - 1)]);
    var c = a.map(function (x, j) { return Math.round(x + (b[j] - x) * f); });
    return { css: "rgb(" + c.join(",") + ")", lum: (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 };
  }
  function inkOn(lum) { return lum > 0.52 ? "#0b0b0b" : "#ffffff"; }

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
  var LOCS = [
    { id: "city", name: "Major city", sub: "Urban core" },
    { id: "suburb", name: "Suburbs", sub: "Outer metro" },
    { id: "rural", name: "Rural", sub: "Nearby non-metro areas" }
  ];
  function placeFactor(metroId, loc) {
    var m = metroId ? metroById[metroId].pay / A.national : 1;
    if (loc === "city") return m * A.model.city;
    if (loc === "suburb") return m * A.model.suburb;
    return (A.model.ruralBlend * m + (1 - A.model.ruralBlend)) * A.model.rural;
  }
  function price(spec, metroId, loc, own) { return spec.pay * placeFactor(metroId, loc) * OWN[own]; }
  var byPay = A.specialties.slice().sort(function (a, b) { return b.pay - a.pay; });
  var MAX_PAY = byPay[0].pay;
  var GLOBAL_MAX = 0;
  A.specialties.forEach(function (s) {
    [""].concat(G.metros.map(function (m) { return m.id; })).forEach(function (id) {
      LOCS.forEach(function (l) { GLOBAL_MAX = Math.max(GLOBAL_MAX, price(s, id, l.id, "private")); });
    });
  });
  function metroLabel(id) { return id ? metroById[id].name + ", " + metroById[id].st : "United States"; }
  function basisTag(s) { return s.basis === "survey" ? null : h("span", { class: "tag", text: "Est.", title: s.note }); }

  /* ---------- state ---------- */
  var state = { spec: "cards", metro: "", group: "all", sort: "pay" };
  try {
    var saved = JSON.parse(localStorage.getItem("im-pay-atlas") || "{}");
    if (specById[saved.spec]) state.spec = saved.spec;
    if (saved.metro === "" || metroById[saved.metro]) state.metro = saved.metro || "";
  } catch (e) { /* storage unavailable: defaults are fine */ }
  function save() { try { localStorage.setItem("im-pay-atlas", JSON.stringify({ spec: state.spec, metro: state.metro })); } catch (e) { /* ignore */ } }
  function setState(patch) {
    for (var k in patch) state[k] = patch[k];
    save(); syncSelects(); renderExplorer(); renderCities();
  }
  function go(view) { if (location.hash !== "#" + view) location.hash = view; else route(); }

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
    var left = Math.min(Math.max(8, x + 14), W - r.width - 8);
    var top = y + 18 + r.height > H ? y - r.height - 12 : y + 18;
    tip.style.left = left + "px"; tip.style.top = Math.max(8, top) + "px";
  }
  function hideTip() { tip.hidden = true; }
  function tipTarget(e) { return e.target && e.target.closest ? e.target.closest("[data-tv]") : null; }
  document.addEventListener("pointermove", function (e) { var t = tipTarget(e); if (t) showTip(t, e.clientX, e.clientY); else hideTip(); });
  document.addEventListener("pointerdown", function (e) { var t = tipTarget(e); if (t && e.pointerType !== "mouse") showTip(t, e.clientX, e.clientY); });
  document.addEventListener("focusin", function (e) { var t = tipTarget(e); if (t) { var r = t.getBoundingClientRect(); showTip(t, r.left + Math.min(r.width, 240) / 2, r.bottom - 8); } });
  document.addEventListener("focusout", hideTip);
  window.addEventListener("scroll", hideTip, { passive: true });

  /* ---------- overview ---------- */
  function renderEcg() {
    var beats = A.specialties.filter(function (s) { return s.basis === "survey"; }).sort(function (a, b) { return a.pay - b.pay; });
    var W = 1200, Hh = 300, base = 232, pad = 24, bw = (W - pad * 2) / beats.length, maxH = 176;
    var d = "M" + pad + " " + base, groups = [];
    beats.forEach(function (s, i) {
      var x = pad + i * bw, r = s.pay / MAX_PAY * maxH, px = x + bw * 0.55;
      d += " H" + (x + bw * 0.16)
        + " Q" + (x + bw * 0.25) + " " + (base - 11) + " " + (x + bw * 0.34) + " " + base
        + " H" + (x + bw * 0.44)
        + " L" + (x + bw * 0.48) + " " + (base + 7)
        + " L" + px + " " + (base - r)
        + " L" + (x + bw * 0.62) + " " + (base + 13)
        + " L" + (x + bw * 0.66) + " " + base
        + " H" + (x + bw * 0.72)
        + " Q" + (x + bw * 0.83) + " " + (base - 17) + " " + (x + bw * 0.94) + " " + base
        + " H" + (x + bw);
      groups.push(h("g", {
        class: "beat", tabindex: "0", role: "button", "aria-label": s.name + ", " + usd(s.pay) + " national average. Open in the pay explorer.",
        tip: { t: s.name, v: usd(s.pay), s: "National average, 2025" },
        onclick: function () { setState({ spec: s.id }); go("explorer"); },
        onkeydown: function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setState({ spec: s.id }); go("explorer"); } }
      },
        h("rect", { x: x + 2, y: 34, width: bw - 4, height: Hh - 40, rx: 6 }),
        h("text", { class: "beat-val", x: px, y: base - r - 9, "text-anchor": "middle", text: usdK(s.pay) }),
        h("text", { class: "beat-name", x: x + bw / 2, y: base + 40, "text-anchor": "middle", text: s.short })
      ));
    });
    var trace = h("path", { class: "trace", d: d });
    var pulse = h("path", { class: "pulse", d: d, "aria-hidden": "true" });
    var svg = h("svg", { class: "ecg", viewBox: "0 0 " + W + " " + Hh, "aria-hidden": "false" },
      h("text", { class: "strip-label", x: pad, y: 22, text: "LEAD II  ·  25 MM/S  ·  12 PUBLISHED SURVEY AVERAGES" }),
      groups, trace, pulse);
    clear($("#ecg-host")).append(svg);
    var len = Math.ceil(trace.getTotalLength ? trace.getTotalLength() : 4200);
    pulse.style.strokeDasharray = "90 " + len;
    pulse.animate && pulse.getAnimations().forEach(function (a) { a.cancel(); });
    if (pulse.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pulse.style.animation = "none";
      pulse.animate([{ strokeDashoffset: 90 }, { strokeDashoffset: -len }], { duration: 9000, iterations: Infinity });
    }
  }
  function statTile(label, value, sub) {
    return h("div", { class: "stat" }, h("span", { class: "stat-label", text: label }), h("span", { class: "stat-value", text: value }), h("span", { class: "stat-sub", text: sub }));
  }
  function renderOverview() {
    var surveyed = byPay.filter(function (s) { return s.basis === "survey"; });
    var hi = surveyed[0], lo = surveyed[surveyed.length - 1];
    clear($("#stats")).append(
      statTile("Highest published average", usd(hi.pay), hi.name),
      statTile("Lowest published average", usd(lo.pay), lo.name),
      statTile("Gap between them", (hi.pay / lo.pay).toFixed(1) + "×", usd(hi.pay - lo.pay) + " a year"),
      statTile("Private practice vs government", "+" + Math.round((PRIVATE_AVG / PUBLIC_AVG - 1) * 100) + "%", usd(PRIVATE_AVG) + " vs " + usd(PUBLIC_AVG) + ", all physicians")
    );
    var host = clear($("#rank-bars"));
    byPay.forEach(function (s) {
      host.append(h("button", {
        class: "bar-row", type: "button",
        tip: { t: s.name, v: usd(s.pay), s: s.basis === "survey" ? "Published survey average" : "Estimate. " + s.note },
        onclick: function () { setState({ spec: s.id }); go("explorer"); }
      },
        h("span", { class: "bar-name" }, s.name, basisTag(s)),
        h("span", { class: "bar-track" },
          h("span", { class: "bar-fill" + (s.basis === "survey" ? "" : " soft"), style: { width: "calc((100% - 84px) * " + (s.pay / MAX_PAY).toFixed(4) + ")" } }),
          h("span", { class: "bar-val", text: usd(s.pay) }))
      ));
    });
    renderEcg();
  }

  /* ---------- specialties ---------- */
  function renderSpecialties() {
    var chips = clear($("#group-chips"));
    [{ id: "all", name: "All 24" }].concat(A.groups).forEach(function (g) {
      chips.append(h("button", {
        class: "chip", type: "button", "aria-pressed": String(state.group === g.id), text: g.name,
        onclick: function () { state.group = g.id; renderSpecialties(); }
      }));
    });
    var list = A.specialties.filter(function (s) { return state.group === "all" || s.group === state.group; });
    list.sort(state.sort === "name" ? function (a, b) { return a.name.localeCompare(b.name); }
      : state.sort === "train" ? function (a, b) { return a.fellowship - b.fellowship || b.pay - a.pay; }
      : function (a, b) { return b.pay - a.pay; });
    var grid = clear($("#spec-grid"));
    var scaleMax = MAX_PAY * placeFactor("", "rural") * OWN.private;
    list.forEach(function (s) {
      var lo = price(s, "", "city", "public"), hiV = price(s, "", "rural", "private");
      var squares = [];
      for (var i = 0; i < 3; i++) squares.push(h("i"));
      for (var j = 0; j < s.fellowship; j++) squares.push(h("i", { class: "f" }));
      grid.append(h("article", { class: "spec-card" },
        h("div", { class: "spec-top" },
          h("span", { class: "spec-group", text: groupById[s.group].name }),
          h("span", { class: "tag", style: { margin: "0" }, text: s.basis === "survey" ? "Survey" : "Est." })),
        h("h3", { text: s.name }),
        h("p", { text: s.blurb }),
        h("div", { class: "stack", style: { gap: "12px" } },
          h("div", { class: "spec-pay" }, h("strong", { text: usd(s.pay) }), h("span", { text: s.basis === "survey" ? "national average" : "estimated national average" })),
          h("div", { class: "range", tip: { t: s.name + ": modeled U.S. range", v: usdK(lo) + " to " + usdK(hiV), s: "From public employment in an urban core to private practice in a rural area" } },
            h("div", { class: "range-track" },
              h("div", { class: "range-fill", style: { left: (lo / scaleMax * 100).toFixed(2) + "%", width: ((hiV - lo) / scaleMax * 100).toFixed(2) + "%" } }),
              h("div", { class: "range-mark", style: { left: (s.pay / scaleMax * 100).toFixed(2) + "%" } })),
            h("div", { class: "range-ends" }, h("span", { text: usdK(lo) + " public, city" }), h("span", { text: usdK(hiV) + " private, rural" }))),
          s.note ? h("p", { class: "spec-note", text: s.note }) : null),
        h("div", { class: "spec-meta" },
          h("span", { class: "train", title: "3 years of residency" + (s.fellowship ? " plus " + s.fellowship + " of fellowship" : "") },
            squares, h("span", { style: { marginLeft: "6px" }, text: s.fellowship ? "3 + " + s.fellowship + " yrs training" : "3 yrs training" })),
          h("button", { class: "link-btn", type: "button", text: "Price it →", "aria-label": "Price " + s.name + " in the pay explorer", onclick: function () { setState({ spec: s.id }); go("explorer"); } }))
      ));
    });
  }

  /* ---------- selects ---------- */
  function fillSelects() {
    document.querySelectorAll('select[data-bind="spec"]').forEach(function (sel) {
      clear(sel);
      A.groups.forEach(function (g) {
        var og = h("optgroup", { label: g.name });
        A.specialties.filter(function (s) { return s.group === g.id; }).forEach(function (s) {
          og.append(h("option", { value: s.id, text: s.name + (s.basis === "survey" ? "" : " (est.)") }));
        });
        sel.append(og);
      });
      sel.addEventListener("change", function () { setState({ spec: sel.value }); });
    });
    document.querySelectorAll('select[data-bind="metro"]').forEach(function (sel) {
      clear(sel).append(h("option", { value: "", text: "United States (average metro)" }));
      G.metros.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (m) {
        sel.append(h("option", { value: m.id, text: m.name + ", " + m.st }));
      });
      sel.addEventListener("change", function () { setState({ metro: sel.value }); });
    });
    $("#sort-spec").addEventListener("change", function (e) { state.sort = e.target.value; renderSpecialties(); });
  }
  function syncSelects() {
    document.querySelectorAll('select[data-bind="spec"]').forEach(function (s) { s.value = state.spec; });
    document.querySelectorAll('select[data-bind="metro"]').forEach(function (s) { s.value = state.metro; });
  }

  /* ---------- explorer ---------- */
  function renderExplorer() {
    var s = specById[state.spec], where = metroLabel(state.metro);
    $("#matrix-title").textContent = s.name + " in " + (state.metro ? where : "the United States");
    var chart = clear($("#matrix-chart"));
    LOCS.forEach(function (l) {
      var bars = h("div", { class: "loc-bars" });
      ["private", "public"].forEach(function (o) {
        var v = price(s, state.metro, l.id, o);
        bars.append(h("div", {
          class: "loc-bar", tabindex: "0",
          tip: { t: l.name + ", " + (o === "private" ? "private practice" : "public (government)"), v: approx(v), s: s.name + ", " + where }
        },
          h("span", { class: "bar-fill " + o, style: { width: "calc((100% - 150px) * " + (v / GLOBAL_MAX).toFixed(4) + ")" } }),
          h("span", { class: "bar-val", text: approx(v) }),
          h("small", { text: o === "private" ? "private" : "public" })));
      });
      chart.append(h("div", { class: "loc-group" },
        h("div", { class: "loc-name" }, l.name, h("small", { text: l.sub })), bars));
    });

    var best = { v: 0 }, worst = { v: Infinity };
    LOCS.forEach(function (l) { ["private", "public"].forEach(function (o) {
      var v = price(s, state.metro, l.id, o);
      if (v > best.v) best = { v: v, l: l, o: o };
      if (v < worst.v) worst = { v: v, l: l, o: o };
    }); });
    var side = clear($("#explorer-side"));
    side.append(
      h("div", { class: "headline" },
        h("span", { class: "headline-kicker" }, s.name + ", national average", basisTag(s)),
        h("span", { class: "headline-value", text: usd(s.pay) }),
        h("span", { class: "headline-sub", text: s.blurb })),
      h("dl", { class: "kv" },
        h("dt", { text: "Best-paying combination" }), h("dd", { text: approx(best.v) }),
        h("dt", { text: best.l.name + ", " + (best.o === "private" ? "private practice" : "public") }), h("dd"),
        h("div", { class: "sep" }),
        h("dt", { text: "Lowest-paying combination" }), h("dd", { text: approx(worst.v) }),
        h("dt", { text: worst.l.name + ", " + (worst.o === "private" ? "private practice" : "public") }), h("dd"),
        h("div", { class: "sep" }),
        h("dt", { text: "Spread" }), h("dd", { text: approx(best.v - worst.v) }),
        state.metro ? h("dt", { text: where + " vs national, all physicians" }) : null,
        state.metro ? h("dd", { text: pct(metroById[state.metro].pay / A.national - 1) }) : null),
      h("p", { class: "note-box", text: s.basis === "survey"
        ? "The national average is a published survey figure. Place and employer figures marked ≈ are modeled from it."
        : "This national figure is an estimate. " + s.note }));

    /* heat table */
    $("#heat-title").textContent = "Every subspecialty in " + (state.metro ? where : "the average U.S. metro");
    var cells = [], min = Infinity, max = 0;
    byPay.forEach(function (sp) {
      var row = [];
      LOCS.forEach(function (l) { ["private", "public"].forEach(function (o) {
        var v = price(sp, state.metro, l.id, o); row.push(v); min = Math.min(min, v); max = Math.max(max, v);
      }); });
      cells.push(row);
    });
    var thead = h("thead", null,
      h("tr", null, h("td"), LOCS.map(function (l) { return h("th", { colspan: "2", scope: "colgroup", text: l.name }); })),
      h("tr", null, h("th", { scope: "col", style: { textAlign: "left" }, text: "Subspecialty" }),
        LOCS.map(function () { return [h("th", { scope: "col", text: "Private" }), h("th", { scope: "col", text: "Public" })]; }).reduce(function (a, b) { return a.concat(b); }, [])));
    var tbody = h("tbody");
    byPay.forEach(function (sp, i) {
      var tr = h("tr", { class: sp.id === state.spec ? "is-current" : null }, h("th", { scope: "row" }, sp.name, basisTag(sp)));
      cells[i].forEach(function (v, j) {
        var c = seq((v - min) / (max - min));
        tr.append(h("td", {
          text: usdK(v), style: { background: c.css, color: inkOn(c.lum) },
          tip: { t: sp.name + " · " + LOCS[Math.floor(j / 2)].name + " · " + (j % 2 ? "public" : "private"), v: approx(v), s: where }
        }));
      });
      tbody.append(tr);
    });
    clear($("#heat-host")).append(h("table", { class: "heat" }, h("caption", { class: "sr-only", text: "Modeled annual pay by subspecialty, place and employer, " + where }), thead, tbody));
    scaleLegend($("#heat-scale"), min, max, 0);
  }
  function scaleLegend(host, min, max, lo) {
    var stops = [0, 0.25, 0.5, 0.75, 1].map(function (t) { return seq(t, lo).css; });
    clear(host).append(
      h("span", { text: usdK(min) }),
      h("span", { class: "scale-bar", style: { background: "linear-gradient(90deg," + stops.join(",") + ")" } }),
      h("span", { text: usdK(max) }));
  }

  /* ---------- cities ---------- */
  var MAP_LO = 0.25;
  function renderCities() {
    var pays = G.metros.map(function (m) { return m.pay; });
    var min = Math.min.apply(null, pays), max = Math.max.apply(null, pays);
    var svg = h("svg", { class: "map", viewBox: "0 0 975 610", role: "group", "aria-label": "Map of 60 U.S. metro areas colored by average physician pay" },
      h("path", { class: "land", d: G.nation }), h("path", { class: "borders", d: G.borders }));
    var ordered = G.metros.slice().sort(function (a, b) { return (a.id === state.metro) - (b.id === state.metro) || a.pay - b.pay; });
    ordered.forEach(function (m) {
      var sel = m.id === state.metro, c = seq((m.pay - min) / (max - min), MAP_LO);
      var pick = function () { setState({ metro: sel ? "" : m.id }); };
      svg.append(h("g", {
        class: "metro" + (sel ? " is-selected" : ""), tabindex: "0", role: "button", "aria-pressed": String(sel),
        "aria-label": m.name + ", " + m.st + ": " + usd(m.pay) + ", rank " + m.rank + " of 60",
        tip: { t: m.name + ", " + m.st, v: usd(m.pay), s: "Rank " + m.rank + " of 60 · all physicians" },
        onclick: pick, onkeydown: function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } }
      },
        h("circle", { class: "hit", cx: m.x, cy: m.y, r: 18 }),
        h("circle", { class: "dot", cx: m.x, cy: m.y, r: sel ? 13 : 9, fill: c.css })));
    });
    if (state.metro) {
      var sm = metroById[state.metro], right = sm.x > 760;
      svg.append(h("text", { class: "pin-label", x: sm.x + (right ? -19 : 19), y: sm.y + 7, "text-anchor": right ? "end" : "start", text: sm.name }));
    }
    clear($("#map-host")).append(svg);
    scaleLegend($("#map-scale"), min, max, MAP_LO);

    /* detail */
    var d = clear($("#metro-detail")), s = specById[state.spec], m = state.metro ? metroById[state.metro] : null;
    d.append(h("span", { class: "lead-label", text: m ? "Selected metro" : "No metro selected" }),
      h("h3", { text: m ? m.name + ", " + m.st : "United States" }));
    if (m) {
      d.append(h("span", { class: "badge", text: "Rank " + m.rank + " of 60 metros" }));
      if (m.col) d.append(h("span", { class: "badge", text: (m.col === "top" ? "Top 10" : "Bottom 10") + " after cost-of-living adjustment" }));
    } else {
      d.append(h("p", { class: "note-box", text: "Select a dot on the map or a row in the ranking to price the subspecialty there. National figures are shown until you do." }));
    }
    var kv = h("dl", { class: "kv" },
      h("dt", { text: "Average pay, all physicians" }), h("dd", { text: usd(m ? m.pay : A.national) }),
      m ? h("dt", { text: "Compared with the national average" }) : null, m ? h("dd", { text: pct(m.pay / A.national - 1) }) : null,
      h("div", { class: "sep" }),
      h("dt", { style: { gridColumn: "1 / -1", color: "var(--ink)", fontWeight: "600" } }, s.name + " here, modeled", basisTag(s)));
    LOCS.forEach(function (l) { ["private", "public"].forEach(function (o) {
      kv.append(h("dt", { text: l.name + ", " + o }), h("dd", { text: approx(price(s, state.metro, l.id, o)) }));
    }); });
    d.append(kv, h("a", { class: "btn btn-ghost", href: "#explorer", style: { width: "fit-content" }, text: "Open in the pay explorer" }));

    /* ranked list */
    var list = clear($("#metro-list"));
    G.metros.forEach(function (mm) {
      var sel = mm.id === state.metro;
      list.append(h("button", {
        class: "metro-row" + (sel ? " is-selected" : ""), type: "button", "aria-pressed": String(sel), style: { breakInside: "avoid" },
        onclick: function () { setState({ metro: sel ? "" : mm.id }); }
      },
        h("span", { class: "metro-rank", text: String(mm.rank) }),
        h("span", { text: mm.name + ", " + mm.st }),
        h("span", { class: "bar-track" },
          h("span", { class: "bar-fill", style: { width: "calc((100% - 66px) * " + (mm.pay / max).toFixed(4) + ")" } }),
          h("span", { class: "bar-val", text: usdK(mm.pay) }))));
    });
  }

  /* ---------- practice ---------- */
  function renderPractice() {
    clear($("#practice-stats")).append(
      statTile("Private practice", usd(PRIVATE_AVG), "Mean of group and solo practice settings"),
      statTile("Public (government)", usd(PUBLIC_AVG), "VA, military, state and county employers"),
      statTile("Academic, for reference", usd(ACADEMIC_AVG), "University-affiliated medical centers"));
    var max = A.settings[0].pay, host = clear($("#setting-bars"));
    A.settings.forEach(function (s) {
      var kind = s.kind === "private" ? "Private practice" : s.kind === "public" ? "Public (government)" : "Other employer";
      host.append(h("div", { class: "bar-row", tabindex: "0", tip: { t: s.name + " · " + kind, v: usd(s.pay), s: pct(s.pay / A.national - 1) + " vs the all-physician average" } },
        h("span", { class: "bar-name", text: s.name }),
        h("span", { class: "bar-track" },
          h("span", { class: "bar-fill" + (s.kind === "private" ? "" : " k-" + s.kind), style: { width: "calc((100% - 84px) * " + (s.pay / max).toFixed(4) + ")" } }),
          h("span", { class: "bar-val", text: usd(s.pay) }))));
    });

    var AX = 800000, db = clear($("#dumbbells"));
    byPay.forEach(function (s) {
      var pub = s.pay * OWN.public, pri = s.pay * OWN.private;
      db.append(h("div", { class: "db-row", tabindex: "0", tip: { t: s.name, v: approx(pri) + " private", s: approx(pub) + " public · gap " + approx(pri - pub) } },
        h("span", { class: "db-name" }, s.name, basisTag(s)),
        h("span", { class: "db-track" },
          h("span", { class: "db-link", style: { left: (pub / AX * 100).toFixed(2) + "%", width: ((pri - pub) / AX * 100).toFixed(2) + "%" } }),
          h("span", { class: "db-dot public", style: { left: (pub / AX * 100).toFixed(2) + "%" } }),
          h("span", { class: "db-dot private", style: { left: (pri / AX * 100).toFixed(2) + "%" } })),
        h("span", { class: "db-vals" }, h("b", { text: usdK(pub) }), " → ", h("b", { text: usdK(pri) }))));
    });
    var axis = h("div");
    [0, 200, 400, 600, 800].forEach(function (k) { axis.append(h("span", { style: { left: (k / 800 * 100) + "%" }, text: k ? "$" + k + "K" : "$0" })); });
    axis.lastChild.style.transform = "translateX(-100%)";
    clear($("#db-axis")).append(h("div"), axis, h("div"));
  }

  /* ---------- journal ---------- */
  var J = (window.JOURNAL || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  var METRICS = [
    { id: "netWorth", name: "Net worth" }, { id: "income", name: "Monthly income" }, { id: "saved", name: "Saved" },
    { id: "invested", name: "Invested" }, { id: "debt", name: "Debt remaining" }
  ];
  var journalMetric = null, targetEntry = null;
  function parseDate(d) { var p = d.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function longDate(d) { return parseDate(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }); }
  function shortDate(d) { return parseDate(d).toLocaleDateString("en-US", { year: "numeric", month: "short", timeZone: "UTC" }); }
  function money(n) {
    var a = Math.abs(n), sign = n < 0 ? "−" : "";
    if (a >= 1e6) return sign + "$" + (a / 1e6).toFixed(a % 1e6 ? 2 : 0) + "M";
    if (a >= 1e4) return sign + "$" + (a / 1e3).toFixed(a % 1e3 ? 1 : 0) + "K";
    return sign + "$" + Math.round(a).toLocaleString("en-US");
  }
  function niceStep(raw) { var p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
  function seriesFor(id) {
    return J.filter(function (e) { return e.numbers && typeof e.numbers[id] === "number"; })
      .map(function (e) { return { date: e.date, t: parseDate(e.date).getTime(), v: e.numbers[id], title: e.title }; })
      .sort(function (a, b) { return a.t - b.t; });
  }
  function renderJournalChart() {
    var host = $("#journal-chart"), avail = METRICS.filter(function (m) { return seriesFor(m.id).length > 0; });
    var chips = clear($("#journal-metrics"));
    clear(host);
    if (!avail.length) {
      $("#journal-chart-title").textContent = "Progress over time";
      host.append(h("div", { class: "empty" }, h("strong", { text: "No figures logged yet" }), h("span", { text: "When an entry includes income, savings, debt or net worth, it is charted here." })));
      return;
    }
    if (!journalMetric || !avail.some(function (m) { return m.id === journalMetric; })) journalMetric = avail[0].id;
    avail.forEach(function (m) {
      chips.append(h("button", { class: "chip", type: "button", "aria-pressed": String(m.id === journalMetric), text: m.name, onclick: function () { journalMetric = m.id; renderJournalChart(); } }));
    });
    var metric = avail.filter(function (m) { return m.id === journalMetric; })[0], pts = seriesFor(metric.id);
    $("#journal-chart-title").textContent = metric.name + " over time";
    $("#journal-chart-sub").textContent = pts.length + (pts.length === 1 ? " entry has" : " entries have") + " this figure. Hover or tap a point for the value.";
    var W = Math.max(280, host.clientWidth || 720), Hh = 260, mL = 62, mR = 70, mT = 18, mB = 34;
    var vs = pts.map(function (p) { return p.v; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    if (lo === hi) { lo -= Math.abs(lo) * 0.1 || 1; hi += Math.abs(hi) * 0.1 || 1; }
    var step = niceStep((hi - lo) / 3), y0 = Math.floor(lo / step) * step, y1 = Math.ceil(hi / step) * step;
    var t0 = pts[0].t, t1 = pts[pts.length - 1].t;
    var X = function (t) { return t1 === t0 ? (mL + W - mR) / 2 : mL + (t - t0) / (t1 - t0) * (W - mL - mR); };
    var Y = function (v) { return mT + (1 - (v - y0) / (y1 - y0)) * (Hh - mT - mB); };
    var svg = h("svg", { class: "line-chart", viewBox: "0 0 " + W + " " + Hh, width: W, height: Hh, role: "group", "aria-label": metric.name + " over time, " + pts.length + " points" });
    for (var v = y0; v <= y1 + step / 2; v += step) {
      svg.append(h("line", { class: "grid", x1: mL, x2: W - mR + 8, y1: Y(v), y2: Y(v) }),
        h("text", { x: mL - 8, y: Y(v) + 4, "text-anchor": "end", text: money(v) }));
    }
    svg.append(h("line", { class: "axis", x1: mL, x2: W - mR + 8, y1: Hh - mB, y2: Hh - mB }));
    var maxLabels = Math.max(2, Math.floor((W - mL - mR) / 84)), every = Math.ceil(pts.length / maxLabels);
    pts.forEach(function (p, i) {
      if (i % every === 0 || i === pts.length - 1) {
        if (i !== pts.length - 1 && X(t1) - X(p.t) < 72) return;
        svg.append(h("text", { x: X(p.t), y: Hh - mB + 20, "text-anchor": "middle", text: shortDate(p.date) }));
      }
    });
    if (pts.length > 1) {
      var d = pts.map(function (p, i) { return (i ? "L" : "M") + X(p.t).toFixed(1) + " " + Y(p.v).toFixed(1); }).join(" ");
      svg.append(h("path", { class: "wash", d: d + " L" + X(t1).toFixed(1) + " " + (Hh - mB) + " L" + X(t0).toFixed(1) + " " + (Hh - mB) + " Z" }),
        h("path", { class: "series", d: d }));
    }
    var cross = h("line", { class: "cross", y1: mT, y2: Hh - mB, hidden: true });
    svg.append(cross);
    pts.forEach(function (p) {
      svg.append(h("circle", { class: "pt", cx: X(p.t), cy: Y(p.v), r: 5 }),
        h("circle", {
          class: "pt-hit", cx: X(p.t), cy: Y(p.v), r: 16, tabindex: "0", role: "img", "aria-label": longDate(p.date) + ": " + usd(p.v).replace("$-", "−$"),
          tip: { t: longDate(p.date), v: money(p.v), s: metric.name + " · " + p.title },
          onpointerenter: function () { cross.setAttribute("x1", X(p.t)); cross.setAttribute("x2", X(p.t)); cross.removeAttribute("hidden"); },
          onpointerleave: function () { cross.setAttribute("hidden", ""); }
        }));
    });
    var last = pts[pts.length - 1];
    svg.append(h("text", { class: "end-label", x: X(last.t) + 10, y: Y(last.v) + 4, text: money(last.v) }));
    host.append(svg);
  }
  function entryLink(id) { return location.href.split("#")[0] + "#entry-" + id; }
  function renderJournal() {
    var hasExample = J.some(function (e) { return e.example; }), real = J.filter(function (e) { return !e.example; });
    $("#journal-example-note").hidden = !hasExample;
    $("#journal-band-meta").textContent = real.length ? "Latest: " + real[0].title + " →" : "Read the journal →";
    var host = clear($("#journal-entries"));
    if (!J.length) {
      host.append(h("div", { class: "card empty" }, h("strong", { text: "The first entry is on its way" }), h("span", { text: "Entries will appear here, newest first." })));
    }
    J.forEach(function (e) {
      var nums = null;
      if (e.numbers) {
        nums = h("dl", { class: "entry-nums" });
        METRICS.forEach(function (m) { if (typeof e.numbers[m.id] === "number") nums.append(h("div", null, h("dt", { text: m.name }), h("dd", { text: usd(Math.abs(e.numbers[m.id])).replace("$", e.numbers[m.id] < 0 ? "−$" : "$") }))); });
      }
      var status = h("span", { role: "status" });
      host.append(h("article", { class: "card entry" + (targetEntry === e.id ? " is-target" : ""), id: "entry-card-" + e.id },
        h("div", { class: "entry-meta" },
          h("span", { class: "entry-date", text: longDate(e.date) }),
          e.example ? h("span", { class: "tag", text: "Example" }) : null,
          (e.tags || []).map(function (t) { return h("span", { class: "tag", text: t }); })),
        h("h2", { text: e.title }),
        h("div", { class: "entry-body" }, (e.body || []).map(function (par) { return h("p", { text: par }); })),
        nums,
        h("div", { class: "entry-foot" },
          h("button", {
            class: "link-btn", type: "button", text: "Copy link to this entry",
            onclick: function () {
              var url = entryLink(e.id);
              var done = function () { status.textContent = "Link copied"; }, fail = function () { status.textContent = url; };
              try { navigator.clipboard.writeText(url).then(done, fail); } catch (err) { fail(); }
            }
          }), status)));
    });
    renderJournalChart();
  }

  /* ---------- routing & theme ---------- */
  var VIEWS = ["overview", "journal", "specialties", "explorer", "cities", "practice", "method"];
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
    if (v === "overview") renderEcg();
    if (v === "journal") {
      renderJournalChart();
      var card = targetEntry && document.getElementById("entry-card-" + targetEntry);
      if (card && card.scrollIntoView) card.scrollIntoView({ block: "start" });
    }
  }
  function renderAll() { renderOverview(); renderSpecialties(); renderExplorer(); renderCities(); renderPractice(); renderJournal(); }

  $("#theme-btn").addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("im-pay-atlas-theme", next); } catch (e) { /* ignore */ }
  });
  try { var th = localStorage.getItem("im-pay-atlas-theme"); if (th === "light" || th === "dark") root.setAttribute("data-theme", th); } catch (e) { /* ignore */ }
  new MutationObserver(function () { renderExplorer(); renderCities(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onScheme = function () { renderExplorer(); renderCities(); };
    if (mq.addEventListener) mq.addEventListener("change", onScheme); else if (mq.addListener) mq.addListener(onScheme);
  }

  fillSelects(); syncSelects(); renderAll(); route();
  window.addEventListener("hashchange", route);
  var resizeTimer = null;
  window.addEventListener("resize", function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { if (lastView === "journal") renderJournalChart(); }, 150); });
})();
