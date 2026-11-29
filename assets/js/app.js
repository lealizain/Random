/* Stethoscope Income — rendering and interaction. No dependencies. */
(function () {
  "use strict";
  var A = window.ATLAS, G = window.ATLAS_GEO, META = window.JOURNAL_META || {};
  var NS = "http://www.w3.org/2000/svg";
  var SVG_TAGS = { svg: 1, g: 1, path: 1, circle: 1, rect: 1, text: 1, line: 1 };
  var COLORS = { heart: "#F0503C", gut: "#F59A23", cancer: "#F28FB1", lung: "#6CB8F0", systems: "#58C28A", general: "#F4D53C" };
  var PAPER = "#F6F5F0";

  /* ---------- helpers ---------- */
  function h(tag, props) {
    var n = SVG_TAGS[tag] ? document.createElementNS(NS, tag) : document.createElement(tag);
    for (var k in props || {}) {
      var v = props[k];
      if (v == null || v === false) continue;
      if (k === "text") n.textContent = v;
      else if (k === "style") { for (var s in v) n.style[s] = v[s]; }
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
  function hatch(c) { return "repeating-linear-gradient(135deg, " + c + " 0 7px, " + PAPER + " 7px 11px)"; }
  function fillFor(s) { return s.basis === "survey" ? COLORS[s.group] : hatch(COLORS[s.group]); }
  function ticks(max, stepK) {
    var box = h("div", { class: "ticks" });
    for (var k = 0; k <= max / 1000; k += stepK) box.append(h("span", { style: { left: (k * 1000 / max * 100).toFixed(2) + "%" }, text: k ? "$" + k + "K" : "$0" }));
    return box;
  }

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
  var OWN_NAME = { private: "Private practice", public: "Public (government)" };
  var LOCS = [{ id: "city", name: "Major city" }, { id: "suburb", name: "Suburbs" }, { id: "rural", name: "Rural" }];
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
  function estTag(s) { return s.basis === "survey" ? null : h("span", { class: "tag", text: "Est.", title: s.note }); }

  /* ---------- state ---------- */
  var state = { spec: "cards", metro: "", group: "all", sort: "pay" };
  try {
    var saved = JSON.parse(localStorage.getItem("stethoscope-income") || "{}");
    if (specById[saved.spec]) state.spec = saved.spec;
    if (saved.metro === "" || metroById[saved.metro]) state.metro = saved.metro || "";
  } catch (e) { /* storage unavailable: defaults are fine */ }
  function save() { try { localStorage.setItem("stethoscope-income", JSON.stringify({ spec: state.spec, metro: state.metro })); } catch (e) { /* ignore */ } }
  function setState(patch) {
    for (var k in patch) state[k] = patch[k];
    save(); syncSelects(); renderExplorer(); renderCities();
  }
  function go(view) { if (location.hash !== "#" + view) location.hash = view; else route(); }
  function openSpec(id) { setState({ spec: id }); go("explorer"); }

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
  function fig(value, label) { return h("div", { class: "fig" }, h("b", { text: value }), h("span", { text: label })); }
  function stripRow(opts) {
    return h(opts.onclick ? "button" : "div", {
      class: "strip-row", type: opts.onclick ? "button" : null, tabindex: opts.onclick ? null : "0", tip: opts.tip, onclick: opts.onclick
    },
      h("span", { class: "strip-name" },
        opts.rank ? h("span", { class: "rank", text: opts.rank }) : null,
        h("span", { class: opts.plate ? "plate" : null, style: opts.plate ? { background: opts.plate } : null, text: opts.name }),
        opts.tag || null),
      h("span", { class: "strip-track" }, h("span", { class: "strip", style: { width: (opts.frac * 100).toFixed(2) + "%", background: opts.fill } })),
      h("span", { class: "strip-pay", text: opts.pay }));
  }
  function resultTable(spec, metroId, withBars) {
    var rows = [], hi = -Infinity, lo = Infinity;
    LOCS.forEach(function (l) { ["private", "public"].forEach(function (o) {
      var v = price(spec, metroId, l.id, o); rows.push({ l: l, o: o, v: v }); hi = Math.max(hi, v); lo = Math.min(lo, v);
    }); });
    var head = h("tr", null,
      h("th", { scope: "col", text: "Place" }), h("th", { scope: "col", text: "Employer" }),
      h("th", { scope: "col", style: { textAlign: "right" }, text: "Result" }), h("th", { scope: "col", text: "Flag" }),
      withBars ? h("th", { scope: "col", text: "Scale, $0 to " + usdK(AX) }) : null);
    var body = h("tbody");
    rows.forEach(function (r) {
      var flag = r.v === hi ? h("span", { class: "flag f-hi", text: "H · Highest" }) : r.v === lo ? h("span", { class: "flag f-lo", text: "L · Lowest" }) : null;
      body.append(h("tr", null,
        h("th", { scope: "row", text: r.l.name }), h("td", { text: OWN_NAME[r.o] }),
        h("td", { class: "num", text: approx(r.v) }), h("td", null, flag),
        withBars ? h("td", null, h("div", { class: "rbar", tip: { t: r.l.name + " · " + OWN_NAME[r.o], v: approx(r.v), s: spec.name + ", " + metroLabel(metroId) } },
          h("i", { class: r.o === "public" ? "pub" : null, style: { width: (r.v / AX * 100).toFixed(2) + "%" } }))) : null));
    });
    return h("table", { class: "result" + (withBars ? " wide" : "") },
      h("caption", { hidden: true, text: "Modeled annual pay for " + spec.name + " in " + metroLabel(metroId) }), h("thead", null, head), body);
  }

  /* ---------- overview ---------- */
  function renderOverview() {
    var surveyed = byPay.filter(function (s) { return s.basis === "survey"; });
    var hi = surveyed[0], lo = surveyed[surveyed.length - 1];
    clear($("#stats")).append(
      fig(usd(hi.pay), "Highest published average · " + hi.name),
      fig(usd(lo.pay), "Lowest published average · " + lo.name),
      fig("+" + Math.round((PRIVATE_AVG / PUBLIC_AVG - 1) * 100) + "%", "Private practice over government employers"));
    var legend = clear($("#group-legend"));
    A.groups.forEach(function (g) { legend.append(h("span", null, h("i", { class: "sw", style: { background: COLORS[g.id] } }), g.name)); });
    legend.append(h("span", null, h("i", { class: "sw hatch" }), "Hatched = estimate, no survey figure"));
    var host = clear($("#rank-bars"));
    byPay.forEach(function (s, i) {
      host.append(stripRow({
        rank: (i < 9 ? "0" : "") + (i + 1), name: s.name, frac: s.pay / MAX_PAY, fill: fillFor(s), plate: s.basis === "survey" ? null : COLORS[s.group],
        pay: usd(s.pay), onclick: function () { openSpec(s.id); },
        tip: { t: s.name + " · " + groupById[s.group].name, v: usd(s.pay), s: s.basis === "survey" ? "Published survey average" : "Estimate. " + s.note }
      }));
    });
    clear($("#home-sheet")).append(resultTable(specById.cards, "", false));
    var top = clear($("#home-top")), low = clear($("#home-low")), n = G.metros.length;
    G.metros.slice(0, 5).forEach(function (m) { top.append(h("li", null, h("span", { text: m.name + ", " + m.st }), h("span", { text: usd(m.pay) }))); });
    G.metros.slice(n - 5).reverse().forEach(function (m) { low.append(h("li", null, h("span", { text: m.name + ", " + m.st }), h("span", { text: usd(m.pay) }))); });
  }

  /* ---------- paths ---------- */
  function renderSpecialties() {
    var chips = clear($("#group-chips"));
    [{ id: "all", name: "All 24" }].concat(A.groups).forEach(function (g) {
      chips.append(h("button", { class: "chip", type: "button", "aria-pressed": String(state.group === g.id), onclick: function () { state.group = g.id; renderSpecialties(); } },
        COLORS[g.id] ? h("i", { class: "sw", style: { background: COLORS[g.id] } }) : null, g.name));
    });
    var list = A.specialties.filter(function (s) { return state.group === "all" || s.group === state.group; });
    list.sort(state.sort === "name" ? function (a, b) { return a.name.localeCompare(b.name); }
      : state.sort === "train" ? function (a, b) { return a.fellowship - b.fellowship || b.pay - a.pay; }
      : function (a, b) { return b.pay - a.pay; });
    var grid = clear($("#spec-grid"));
    var scaleMax = MAX_PAY * placeFactor("", "rural") * OWN.private;
    list.forEach(function (s) {
      var lo = price(s, "", "city", "public"), hiV = price(s, "", "rural", "private"), squares = [];
      for (var i = 0; i < 3; i++) squares.push(h("i"));
      for (var j = 0; j < s.fellowship; j++) squares.push(h("i", { class: "f" }));
      grid.append(h("article", { class: "sheet spec-card" },
        h("div", { class: "spec-tab", style: { background: fillFor(s) } },
          h("span", { style: s.basis === "survey" ? null : { background: COLORS[s.group], padding: "0 6px" }, text: s.short }),
          h("small", { style: s.basis === "survey" ? null : { background: COLORS[s.group], padding: "2px 6px" }, text: s.basis === "survey" ? "Survey" : "Estimate" })),
        h("h3", { text: s.name }),
        h("p", { text: s.blurb }),
        h("div", { class: "spec-mid" },
          h("div", { class: "spec-pay" }, h("b", { text: usd(s.pay) }), h("span", { text: s.basis === "survey" ? "National average" : "Estimated national average" })),
          h("div", { tip: { t: s.name + ": modeled U.S. range", v: usdK(lo) + " to " + usdK(hiV), s: "From a public employer in an urban core to private practice in a rural area" } },
            h("div", { class: "mini-track" },
              h("i", { style: { left: (lo / scaleMax * 100).toFixed(2) + "%", width: ((hiV - lo) / scaleMax * 100).toFixed(2) + "%", background: COLORS[s.group] } }),
              h("b", { style: { left: (s.pay / scaleMax * 100).toFixed(2) + "%" } })),
            h("div", { class: "mini-ends" }, h("span", { text: usdK(lo) + " public, city" }), h("span", { text: usdK(hiV) + " private, rural" }))),
          s.note ? h("p", { class: "spec-note", text: s.note }) : null),
        h("div", { class: "spec-foot" },
          h("span", { class: "train", title: "3 years of residency" + (s.fellowship ? " plus " + s.fellowship + " of fellowship" : "") },
            squares, h("span", { style: { marginLeft: "6px" }, text: s.fellowship ? "3 + " + s.fellowship + " yrs" : "3 yrs" })),
          h("button", { class: "link-btn", type: "button", text: "Price it", "aria-label": "Price " + s.name + " in the explorer", onclick: function () { openSpec(s.id); } }))));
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
    $("#sort-spec").addEventListener("change", function (e) { state.sort = e.target.value; renderSpecialties(); });
  }
  function syncSelects() {
    document.querySelectorAll('select[data-bind="spec"]').forEach(function (s) { s.value = state.spec; });
    document.querySelectorAll('select[data-bind="metro"]').forEach(function (s) { s.value = state.metro; });
  }

  /* ---------- explorer ---------- */
  function renderExplorer() {
    var s = specById[state.spec], where = metroLabel(state.metro), m = state.metro ? metroById[state.metro] : null;
    var band = clear($("#ex-band"));
    band.style.background = COLORS[s.group];
    band.append(
      h("div", null,
        h("span", { class: "kicker", text: groupById[s.group].name + " · " + (s.basis === "survey" ? "published survey average" : "estimated national figure") }),
        h("h2", { class: "display d-md", text: s.name }),
        h("span", { class: "where", text: "in " + where })),
      h("div", null, h("span", { class: "kicker", text: "National average" }), h("span", { class: "big", text: usd(s.pay) })));
    clear($("#ex-sheet")).append(resultTable(s, state.metro, true));
    $("#ex-note").textContent = (s.basis === "survey" ? "" : "The national figure is an estimate. " + s.note + " ")
      + (m ? "All physicians in " + where + " average " + usd(m.pay) + ", against " + usd(A.national) + " nationally. " : "The national all-physician average is " + usd(A.national) + ". ")
      + "Results marked ≈ are modeled: specialty average × place factor × employer factor, rounded to the nearest $1,000. Solid bars are private practice; outlined bars are public employers.";
    $("#ex-ranges-eyebrow").textContent = "Reference ranges · " + where;
    var host = clear($("#ex-ranges"));
    host.append(h("div", { class: "range-axis" }, h("span"), ticks(AX, 200), h("span", { text: "low to high" })));
    byPay.forEach(function (sp) {
      var a = price(sp, state.metro, "city", "public"), b = price(sp, state.metro, "rural", "private");
      host.append(h("button", {
        class: "range-row" + (sp.id === s.id ? " is-current" : ""), type: "button", "aria-pressed": String(sp.id === s.id),
        tip: { t: sp.name + ", " + where, v: usdK(a) + " to " + usdK(b), s: "Lowest to highest of the six modeled prices" },
        onclick: function () { setState({ spec: sp.id }); }
      },
        h("span", { class: "range-name" }, sp.name, estTag(sp)),
        h("span", { class: "range-track" }, h("i", { style: { left: (a / AX * 100).toFixed(2) + "%", width: ((b - a) / AX * 100).toFixed(2) + "%", background: fillFor(sp) } })),
        h("span", { class: "range-span", text: usdK(a) + " to " + usdK(b) })));
    });
  }

  /* ---------- cities ---------- */
  function seqColor(t) {
    var a = [201, 208, 242], b = [31, 47, 156];
    return "rgb(" + a.map(function (x, i) { return Math.round(x + (b[i] - x) * Math.max(0, Math.min(1, t))); }).join(",") + ")";
  }
  function renderCities() {
    var pays = G.metros.map(function (m) { return m.pay; });
    var min = Math.min.apply(null, pays), max = Math.max.apply(null, pays);
    var svg = h("svg", { class: "map", viewBox: "0 0 975 610", role: "group", "aria-label": "Map of 60 U.S. metro areas colored by average physician pay" },
      h("path", { class: "land", d: G.nation }), h("path", { class: "borders", d: G.borders }));
    G.metros.slice().sort(function (a, b) { return (a.id === state.metro) - (b.id === state.metro) || a.pay - b.pay; }).forEach(function (m) {
      var sel = m.id === state.metro, pick = function () { setState({ metro: sel ? "" : m.id }); };
      svg.append(h("g", {
        class: "metro" + (sel ? " is-selected" : ""), tabindex: "0", role: "button", "aria-pressed": String(sel),
        "aria-label": m.name + ", " + m.st + ": " + usd(m.pay) + ", rank " + m.rank + " of 60",
        tip: { t: m.name + ", " + m.st, v: usd(m.pay), s: "Rank " + m.rank + " of 60 · all physicians" },
        onclick: pick, onkeydown: function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } }
      },
        h("circle", { class: "hit", cx: m.x, cy: m.y, r: 18 }),
        h("circle", { class: "dot", cx: m.x, cy: m.y, r: sel ? 13 : 9, fill: seqColor((m.pay - min) / (max - min)) })));
    });
    if (state.metro) {
      var sm = metroById[state.metro], right = sm.x > 720;
      svg.append(h("text", { class: "pin-label", x: sm.x + (right ? -20 : 20), y: sm.y + 7, "text-anchor": right ? "end" : "start", text: sm.name }));
    }
    clear($("#map-host")).append(svg);
    clear($("#map-scale")).append(h("span", { text: usdK(min) }),
      h("i", { style: { background: "linear-gradient(90deg," + seqColor(0) + "," + seqColor(1) + ")" } }), h("span", { text: usdK(max) }));

    var s = specById[state.spec], m = state.metro ? metroById[state.metro] : null, d = clear($("#metro-detail"));
    var kv = h("dl", { class: "kv" },
      h("dt", { text: "Average pay, all physicians" }), h("dd", { text: usd(m ? m.pay : A.national) }),
      m ? h("dt", { text: "Against the national average" }) : null, m ? h("dd", { text: pct(m.pay / A.national - 1) }) : null,
      h("dt", { class: "kv-head" }, s.name + " here, modeled", estTag(s)));
    LOCS.forEach(function (l) { ["private", "public"].forEach(function (o) {
      kv.append(h("dt", { text: l.name + ", " + (o === "private" ? "private" : "public") }), h("dd", { text: approx(price(s, state.metro, l.id, o)) }));
    }); });
    d.append(h("div", { class: "sheet-head", text: m ? "Metro record" : "No metro selected" }),
      h("div", { class: "detail-body" },
        h("h3", { class: "display d-sm", text: m ? m.name + ", " + m.st : "United States" }),
        m ? h("div", { class: "badges" },
          h("span", { class: "badge", text: "Rank " + m.rank + " of 60" }),
          m.col ? h("span", { class: "badge " + (m.col === "top" ? "b-top" : "b-low"), text: (m.col === "top" ? "Top 10" : "Bottom 10") + " after cost of living" }) : null)
          : h("p", { class: "fine", text: "Select a dot on the map or a row in the ranking. National figures are shown until you do." }),
        kv,
        h("a", { class: "btn btn-line", href: "#explorer", text: "Open in the explorer" })));

    var list = clear($("#metro-list"));
    G.metros.forEach(function (mm) {
      var sel = mm.id === state.metro;
      list.append(h("button", { class: "metro-row" + (sel ? " is-selected" : ""), type: "button", "aria-pressed": String(sel), onclick: function () { setState({ metro: sel ? "" : mm.id }); } },
        h("span", { class: "metro-rank", text: String(mm.rank) }),
        h("span", { class: "metro-name", text: mm.name + ", " + mm.st }),
        h("span", { class: "metro-track" }, h("i", { style: { width: (mm.pay / max * 100).toFixed(1) + "%" } })),
        h("span", { class: "metro-pay", text: usdK(mm.pay) })));
    });
  }

  /* ---------- employers ---------- */
  function renderPractice() {
    clear($("#practice-stats")).append(
      fig(usd(PRIVATE_AVG), "Private practice · mean of group and solo settings"),
      fig(usd(PUBLIC_AVG), "Public · VA, military, state and county employers"),
      fig(usd(ACADEMIC_AVG), "Academic medical centers, for reference"));
    var KIND = { private: ["#58C28A", "Private practice"], public: ["#6CB8F0", "Public (government)"], other: ["#CFCDC4", "Other employer"] };
    var max = A.settings[0].pay, host = clear($("#setting-bars"));
    A.settings.forEach(function (s) {
      host.append(stripRow({ name: s.name, frac: s.pay / max, fill: KIND[s.kind][0], pay: usd(s.pay),
        tip: { t: s.name + " · " + KIND[s.kind][1], v: usd(s.pay), s: pct(s.pay / A.national - 1) + " against the all-physician average" } }));
    });
    var DBX = 800000, db = clear($("#dumbbells"));
    byPay.forEach(function (s) {
      var pub = s.pay * OWN.public, pri = s.pay * OWN.private;
      db.append(h("div", { class: "db-row", tabindex: "0", tip: { t: s.name, v: approx(pri) + " private", s: approx(pub) + " public · gap " + approx(pri - pub) } },
        h("span", { class: "db-name" }, s.name, estTag(s)),
        h("span", { class: "db-track" },
          h("span", { class: "db-link", style: { left: (pub / DBX * 100).toFixed(2) + "%", width: ((pri - pub) / DBX * 100).toFixed(2) + "%" } }),
          h("span", { class: "db-dot public", style: { left: (pub / DBX * 100).toFixed(2) + "%" } }),
          h("span", { class: "db-dot private", style: { left: (pri / DBX * 100).toFixed(2) + "%" } })),
        h("span", { class: "db-vals", text: usdK(pub) + " → " + usdK(pri) })));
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
  function renderVitals() {
    var flow = clear($("#journal-flow")), trace = clear($("#journal-trace")), chips = clear($("#journal-metrics"));
    var avail = METRICS.filter(function (m) { return seriesFor(m.id).length > 0; });
    if (!avail.length) {
      trace.append(h("figcaption", { class: "trace-cap", text: "Trace" }),
        h("div", { class: "empty" }, h("strong", { text: "No figures on file yet" }), h("span", { text: "When a note records income, savings, debt or net worth, it is traced here." })));
      return;
    }
    if (!journalMetric || !avail.some(function (m) { return m.id === journalMetric; })) journalMetric = avail[0].id;
    avail.forEach(function (m) {
      chips.append(h("button", { class: "chip", type: "button", "aria-pressed": String(m.id === journalMetric), text: m.name, onclick: function () { journalMetric = m.id; renderVitals(); } }));
    });
    var withNums = J.filter(function (e) { return e.numbers; }).slice(0, 4).reverse();
    var tbody = h("tbody");
    avail.forEach(function (m) {
      var tr = h("tr", { class: m.id === journalMetric ? "is-traced" : null }, h("th", { scope: "row", text: m.name }));
      withNums.forEach(function (e) { tr.append(h("td", { text: typeof e.numbers[m.id] === "number" ? usd(e.numbers[m.id]) : "—" })); });
      tbody.append(tr);
    });
    flow.append(h("table", { class: "result flow" },
      h("thead", null, h("tr", null, h("th", { scope: "col", text: "Figure" }), withNums.map(function (e) { return h("th", { scope: "col", text: monthYear(e.date) }); }))), tbody));

    var metric = avail.filter(function (m) { return m.id === journalMetric; })[0], pts = seriesFor(metric.id);
    trace.append(h("figcaption", { class: "trace-cap", text: "Trace · " + metric.name }));
    var W = Math.max(280, trace.clientWidth || 600), Hh = 250, mL = 66, mR = 98, mT = 22, mB = 36;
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
    svg.append(h("line", { class: "axis", x1: mL, x2: mL, y1: mT - 6, y2: Hh - mB }), h("line", { class: "axis", x1: mL, x2: W - mR + 8, y1: Hh - mB, y2: Hh - mB }));
    var every = Math.ceil(pts.length / Math.max(2, Math.floor((W - mL - mR) / 90)));
    pts.forEach(function (p, i) {
      if (i % every === 0 || i === pts.length - 1) {
        if (i !== pts.length - 1 && X(t1) - X(p.t) < 78) return;
        svg.append(h("text", { x: X(p.t), y: Hh - mB + 20, "text-anchor": "middle", text: monthYear(p.date) }));
      }
    });
    if (pts.length > 1) svg.append(h("path", { class: "series", d: pts.map(function (p, i) { return (i ? "L" : "M") + X(p.t).toFixed(1) + " " + Y(p.v).toFixed(1); }).join(" ") }));
    pts.forEach(function (p) {
      svg.append(h("circle", { class: "pt", cx: X(p.t), cy: Y(p.v), r: 6 }),
        h("circle", { class: "pt-hit", cx: X(p.t), cy: Y(p.v), r: 18, tabindex: "0", role: "img", "aria-label": longDate(p.date) + ": " + usd(p.v),
          tip: { t: longDate(p.date) + (p.example ? " · specimen" : ""), v: usd(p.v), s: metric.name + " · " + p.title } }));
    });
    var last = pts[pts.length - 1];
    svg.append(h("text", { class: "end-label", x: X(last.t) + 12, y: Y(last.v) + 5, text: money(last.v) }));
    trace.append(svg);
    if (pts.some(function (p) { return p.example; })) trace.append(h("span", { class: "stamp", text: "Specimen" }));
  }
  function entryLink(id) { return location.href.split("#")[0] + "#entry-" + id; }
  function soapRow(letter, cls, title, content) {
    return h("div", { class: "soap-row" }, h("div", { class: "soap-letter " + cls, "aria-hidden": "true", text: letter }), h("div", { class: "soap-body" }, h("h3", { text: title }), content));
  }
  function renderJournal() {
    var label = clear($("#chart-label"));
    [["Name on the chart", META.name], ["Chief complaint", META.goal], ["Chart opened", META.opened ? longDate(META.opened) : ""]].forEach(function (f) {
      label.append(h("div", null, h("dt", { text: f[0] }), h("dd", { class: f[1] ? null : "blank", text: f[1] || "Not filled in yet" })));
    });
    var hasExample = J.some(function (e) { return e.example; }), real = J.filter(function (e) { return !e.example; });
    $("#journal-example-note").hidden = !hasExample;
    $("#journal-band-meta").textContent = real.length ? "Latest note: " + real[0].title : "Read the journal";
    var host = clear($("#journal-entries"));
    if (!J.length) host.append(h("div", { class: "sheet empty" }, h("strong", { text: "The first note is on its way" }), h("span", { text: "Notes are filed here, newest first." })));
    J.forEach(function (e) {
      var obj = null;
      if (e.numbers) {
        obj = h("dl", { class: "obj" });
        METRICS.forEach(function (m) { if (typeof e.numbers[m.id] === "number") obj.append(h("div", null, h("dt", { text: m.name }), h("dd", { text: usd(e.numbers[m.id]) }))); });
      }
      var subjective = e.s ? [e.s] : (e.body || []);
      var status = h("span", { role: "status" });
      host.append(h("article", { class: "sheet note" + (targetEntry === e.id ? " is-target" : ""), id: "entry-card-" + e.id },
        h("div", { class: "sheet-head" },
          h("span", null, "Progress note"),
          h("span", { text: longDate(e.date) + (e.type ? " · " + e.type : "") })),
        h("h3", { class: "note-title" }, e.title, e.example ? h("span", { class: "stamp s-inline", style: { display: "inline-block", marginLeft: "14px", verticalAlign: "middle" }, text: "Specimen" }) : null),
        subjective.length ? soapRow("S", "m-cancer", "Subjective", subjective.map(function (par) { return h("p", { text: par }); })) : null,
        obj ? soapRow("O", "m-lung", "Objective", obj) : null,
        e.a ? soapRow("A", "m-systems", "Assessment", h("p", { text: e.a })) : null,
        e.p ? soapRow("P", "m-gut", "Plan", h("p", { text: e.p })) : null,
        h("div", { class: "note-foot" },
          h("span", null, h("span", { class: "field-label", text: "Signed " }), h("span", { class: "typed", text: META.name || "—" })),
          h("span", { style: { display: "inline-flex", alignItems: "center", gap: "12px", flexWrap: "wrap" } }, status,
            h("button", {
              class: "btn btn-line", type: "button", text: "Copy link to this note",
              onclick: function () {
                var url = entryLink(e.id), done = function () { status.textContent = "Link copied"; }, fail = function () { status.textContent = url; };
                try { navigator.clipboard.writeText(url).then(done, fail); } catch (err) { fail(); }
              }
            })))));
    });
    renderVitals();
  }

  /* ---------- routing ---------- */
  var VIEWS = ["overview", "explorer", "specialties", "cities", "practice", "journal", "method"];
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
    if (v === "journal") {
      renderVitals();
      var card = targetEntry && document.getElementById("entry-card-" + targetEntry);
      if (card && card.scrollIntoView) card.scrollIntoView({ block: "start" });
    }
  }

  fillSelects(); syncSelects();
  renderOverview(); renderSpecialties(); renderExplorer(); renderCities(); renderPractice(); renderJournal();
  route();
  window.addEventListener("hashchange", route);
  var resizeTimer = null;
  window.addEventListener("resize", function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { if (lastView === "journal") renderVitals(); }, 150); });
})();
