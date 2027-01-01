/* Measuring tool readers: tape measure, micrometer, vernier caliper (public 2027-01-01).
   One file for three pages; the page says which readers it has in data-tools. Readings are whole numbers of
   the smallest step, so no rounding can creep in. Draws SVG, stores nothing, sends only GA4 counts
   (sim_start, mode_change, practice_finished with placement and trade). */
(function (root) {
  "use strict";
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function frac(n) { var w = Math.floor(n / 16), r = n % 16, g = gcd(r, 16); return r ? (w ? w + " " : "") + r / g + "/" + 16 / g : String(w); }
  function f2(v) { return v.toFixed(2); }
  function f3(v) { return v.toFixed(3); }
  function L(x1, y1, x2, y2, w, c) { return '<line x1="' + f2(x1) + '" y1="' + f2(y1) + '" x2="' + f2(x2) + '" y2="' + f2(y2) + '" stroke="' + (c || "#14202e") + '" stroke-width="' + (w || 1) + '"/>'; }
  function T(x, y, s, size, c, a) { return '<text x="' + f2(x) + '" y="' + f2(y) + '" font-size="' + size + '" fill="' + (c || "#14202e") + '" text-anchor="' + (a || "middle") + '" font-weight="700">' + s + "</text>"; }
  function R(x, y, w, h, f, s) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (s ? ' stroke="' + s + '"' : "") + "/>"; }
  var uid = 0;
  function svg(h, body, label) { return '<svg class="ms-svg" viewBox="0 0 360 ' + h + '" role="img" aria-label="' + label + '" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI,Arial,sans-serif">' + body + "</svg>"; }
  function clip(x, y, w, h, body) { var id = "msc" + (++uid); return '<defs><clipPath id="' + id + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/></clipPath></defs><g clip-path="url(#' + id + ')">' + body + "</g>"; }

  /* ---- tape: n steps, o.per steps in one numbered unit, o.px units of width per step */
  function tape(n, o) {
    var s0 = Math.max(0, n - 180 / o.px), x0 = s0 > 0 ? 0 : 18, b = R(0, 24, 360, 92, "#ffe169", "#8a7320"), i, x;
    var end = Math.ceil(s0 + 360 / o.px) + o.per;
    for (i = Math.ceil(s0); i <= end; i++) {
      x = x0 + (i - s0) * o.px;
      b += L(x, 24, x, 24 + o.len(i), i % o.per ? 1 : 1.5);
      if (i && i % o.per === 0) {
        b += T(x - 4, 104, i / o.per, i / o.per > 99 ? 15 : 19, o.red(i) ? "#b3261e" : "#14202e", "end");
        if (o.foot && i % (o.per * 12) === 0) b += T(x + 5, 104, i / (o.per * 12) + "F", 12, "#b3261e", "start");
      }
    }
    if (s0 === 0) b += R(0, 18, 18, 112, "#b4bfca", "#4a5568") + T(9, 78, "0", 13);
    x = x0 + (n - s0) * o.px;
    b = clip(0, 0, 360, 140, b) + '<path d="M' + f2(x) + ' 23 l-7 -15 h14 z" fill="#b3261e"/>';
    return svg(140, b, "Tape measure with a red pointer at the reading");
  }

  /* ---- micrometer: o.div thimble lines per turn, o.px width of one turn on the sleeve */
  function mic(n, o) {
    var cy = 110, edge = 205, turn = n / o.div, t = n % o.div, b, i, x, k, y, lab, big;
    var s = R(0, cy - 60, edge + 4, 120, "#e8edf2", "#7b8794") + L(0, cy, edge, cy, 1.6);
    for (i = Math.max(0, Math.ceil(turn - edge / o.px)); i <= turn + 1e-9; i++) {
      x = edge - (turn - i) * o.px; lab = o.sleeve(i);
      if (lab.below) s += L(x, cy, x, cy + 17, 1.2);
      else s += L(x, cy, x, cy - (lab.text !== "" ? 26 : 17), 1.2);
      if (lab.text !== "") s += T(x, cy - 31, lab.text, 15);
    }
    b = clip(0, 0, edge, 220, s);
    b += '<path d="M' + edge + " " + (cy - 84) + " L" + (edge + 48) + " " + (cy - 98) + " H360 V" + (cy + 98) + " H" + (edge + 48) + " L" + edge + " " + (cy + 84) + ' Z" fill="#c9d3dd" stroke="#5b6b7c"/>' + L(edge + 48, cy - 98, edge + 48, cy + 98, 1, "#5b6b7c");
    for (i = 290; i < 360; i += 9) b += L(i, cy - 97, i, cy + 97, 1, "#9aa7b4");
    for (k = Math.ceil(t - o.div / 5); k <= t + o.div / 5; k++) {
      y = cy - 82 * Math.sin((k - t) * 2 * Math.PI / o.div);
      i = ((k % o.div) + o.div) % o.div; big = i % 5 === 0;
      b += L(edge, y, edge + (big ? 20 : 13), y, 1.3);
      if (big) b += T(edge + 24, y + 5, i, 15, "#14202e", "start");
    }
    return svg(220, b, "Micrometer sleeve and thimble");
  }

  /* ---- vernier caliper, in vernier steps: main division = o.m steps, o.N vernier lines,
     line k sits k * (o.k * o.m - 1) steps past the vernier zero, so line k meets a main line when
     the reading is k steps past one */
  function calLine(o, k) { return k * (o.k * o.m - 1); }
  function cal(n, o) {
    var start = Math.floor(n / (o.m * o.num)) * o.num, px = o.px / o.m, i, x, X = function (v) { return 14 + (v - start * o.m) * px; };
    var b = R(0, 8, 360, 62, "#e8edf2", "#7b8794") + R(0, 70, 360, 56, "#d3dce5", "#7b8794");
    for (i = start; X(i * o.m) < 362; i++) {
      x = X(i * o.m);
      b += L(x, 70, x, 70 - (i % o.num === 0 ? 27 : i % o.mid === 0 ? 20 : 14));
      if (i % o.num === 0) b += T(x, 38, o.main(i), 12);
    }
    for (i = 0; i <= o.N; i++) {
      x = X(n + calLine(o, i));
      b += L(x, 70, x, 70 + (i % o.vnum === 0 ? 24 : 14), 1, "#7a1f1f");
      if (i % o.vnum === 0) b += T(x, 108, o.vlab(i), 12, "#7a1f1f");
    }
    return svg(132, clip(0, 0, 360, 132, b), "Vernier caliper: main scale above, sliding vernier scale below");
  }
  function glass(n, o, k) {
    var g = o.glass, c = n + calLine(o, k), i, x, X = function (v) { return 180 + (v - c) * g; };
    var b = R(0, 0, 360, 60, "#f6f9fc") + R(0, 60, 360, 60, "#e6ecf2");
    for (i = Math.max(0, Math.floor((c - 190 / g) / o.m)); X(i * o.m) < 362; i++) { x = X(i * o.m); b += L(x, 14, x, 60, 1.3); }
    for (i = 0; i <= o.N; i++) {
      x = X(n + calLine(o, i));
      if (x > -20 && x < 380) b += L(x, 60, x, 98, 1.3, "#7a1f1f") + T(x, 114, o.vval(i), 12, "#7a1f1f");
    }
    return svg(120, clip(0, 0, 360, 120, b) + '<rect x="1.5" y="1.5" width="357" height="117" fill="none" stroke="#1a3a5c" stroke-width="3" rx="8"/>', "Magnified view of the two scales");
  }

  var TOOLS = {
    "tape-in": { name: "Inches (1/16)", unit: "in", max: 1536, st: 1, big: 16, start: 437, hint: "for example 27 5/16", span: [3, 1535],
      say: frac, value: function (n) { return n / 16; },
      draw: function (n) { return tape(n, { px: 6.4, per: 16, foot: 1, red: function (i) { return i % 256 === 0; }, len: function (i) { return i % 16 === 0 ? 92 : i % 8 === 0 ? 50 : i % 4 === 0 ? 38 : i % 2 === 0 ? 27 : 17; } }); },
      steps: function (n) {
        var w = Math.floor(n / 16), r = n % 16, ft = Math.floor(w / 12);
        return [["Last long inch line at or before the pointer", w + " in"], ["Small spaces past it: " + r + " of 16", r ? r + "/16" + (frac(r) !== r + "/16" ? " = " + frac(r) : "") : "0"],
                ["Together", frac(n) + " in" + (ft ? " (" + ft + " ft " + frac(n - ft * 192) + " in)" : "")]];
      } },
    "tape-mm": { name: "Millimetres", unit: "mm", max: 2400, st: 1, big: 10, start: 347, hint: "for example 347", span: [12, 2395],
      say: String, value: function (n) { return n; },
      draw: function (n) { return tape(n, { px: 3.6, per: 10, red: function (i) { return i % 100 === 0; }, len: function (i) { return i % 10 === 0 ? 92 : i % 5 === 0 ? 42 : 25; } }); },
      steps: function (n) { var c = Math.floor(n / 10); return [["Last long centimetre line at or before the pointer", c + " cm = " + c * 10 + " mm"], ["Small spaces past it", n % 10 + " mm"], ["Together", n + " mm"]]; } },
    "mic-in": { name: "Inch (0.001)", unit: "in", max: 1000, st: 1, big: 25, start: 364, hint: "for example 0.364", span: [28, 972], guard: [25, 3],
      say: function (n) { return f3(n / 1000); }, value: function (n) { return n / 1000; },
      draw: function (n) { return mic(n, { div: 25, px: 13, sleeve: function (i) { return { text: i % 4 === 0 ? i / 4 % 10 : "" }; } }); },
      steps: function (n) {
        var a = Math.floor(n / 100), b = Math.floor(n % 100 / 25), t = n % 25;
        return [["Highest number showing on the sleeve: " + (a === 10 ? "0 again, which means 10" : a), f3(a / 10)], ["Lines showing past it: " + b + " × 0.025", f3(b * 0.025)], ["Thimble line on the long line: " + t, f3(t / 1000)], ["Add them", f3(n / 1000) + " in"]];
      } },
    "mic-mm": { name: "Metric (0.01 mm)", unit: "mm", max: 2500, st: 1, big: 50, start: 778, hint: "for example 7.78", span: [54, 2446], guard: [50, 4],
      say: function (n) { return f2(n / 100); }, value: function (n) { return n / 100; },
      draw: function (n) { return mic(n, { div: 50, px: 8, sleeve: function (i) { return { below: i % 2 === 1, text: i % 10 === 0 ? i / 2 : "" }; } }); },
      steps: function (n) {
        var a = Math.floor(n / 100), h = n % 100 >= 50, t = n % 50;
        return [["Last whole millimetre line showing (above the long line)", f2(a)], ["Half-millimetre line showing past it (below the line)? " + (h ? "Yes" : "No"), h ? "0.50" : "0.00"], ["Thimble line on the long line: " + t, f2(t / 100)], ["Add them", f2(n / 100) + " mm"]];
      } },
    "cal-mm5": { name: "Metric (0.05 mm)", unit: "mm", max: 15000, st: 5, big: 100, start: 2335, hint: "for example 23.35", span: [200, 14800], say: function (n) { return f2(n / 100); }, value: function (n) { return n / 100; } },
    "cal-mm2": { name: "Metric (0.02 mm)", unit: "mm", max: 15000, st: 2, big: 100, start: 4164, hint: "for example 41.64", span: [200, 14800], say: function (n) { return f2(n / 100); }, value: function (n) { return n / 100; } },
    "cal-in": { name: "Inch (0.001)", unit: "in", max: 6000, st: 1, big: 25, start: 1437, hint: "for example 1.437", span: [100, 5900], say: function (n) { return f3(n / 1000); }, value: function (n) { return n / 1000; } }
  };
  function caliper(id, o) {
    var t = TOOLS[id], m = o.m * t.st;
    t.scale = o;
    t.draw = function (n) { return cal(n / t.st, o); };
    t.glassDraw = function (n, k) { return glass(n / t.st, o, k); };
    /* printed close-up: the match is in view but not always in the middle */
    t.strip = function (n) { return glass(n / t.st, o, Math.min(o.N - 1, Math.max(1, t.best(n) + n / t.st * 7 % 3 - 1))); };
    t.best = function (n) { return n % m / t.st; };
    t.steps = function (n) {
      var r = n % m;
      return [["Main scale: last line at or left of the vernier zero", t.say(n - r)],
              ["Vernier: line " + r / t.st + " meets a main-scale line (the zero line counts as 0)", t.say(r)],
              ["Add them", t.say(n) + " " + t.unit]];
    };
  }
  caliper("cal-mm5", { m: 20, k: 2, N: 20, num: 10, mid: 5, vnum: 2, px: 6.7, glass: 2.4, main: String, vlab: function (i) { return i / 2; }, vval: function (i) { return f2(i * 0.05); } });
  caliper("cal-mm2", { m: 50, k: 1, N: 50, num: 10, mid: 5, vnum: 5, px: 5.6, glass: 2.4, main: String, vlab: function (i) { return i / 5; }, vval: function (i) { return f2(i * 0.02); } });
  caliper("cal-in", { m: 25, k: 2, N: 25, num: 4, mid: 2, vnum: 5, px: 6.2, glass: 2.8, main: function (i) { return (i / 40).toFixed(1); }, vlab: String, vval: function (i) { return f3(i / 1000); } });

  /* ---- sets: the same tool and set number give the same readings on every device */
  function rng(a) { return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function makeSet(id, num) {
    var t = TOOLS[id], h = 7, i, n, out = [], r, g = t.guard;
    for (i = 0; i < id.length; i++) h = Math.imul(h, 31) + id.charCodeAt(i) | 0;
    r = rng(h ^ Math.imul(num, 2654435761));
    while (out.length < 10) {
      n = t.span[0] + Math.floor(r() * (t.span[1] - t.span[0] + 1)); n -= n % t.st;
      /* a thimble within two or three lines of zero cannot be read fairly off a drawing: left out */
      if (g && (n % g[0] < g[1] || n % g[0] > g[0] - g[1])) continue;
      if (id === "tape-in" && n % 16 === 0) continue;
      if (out.indexOf(n) < 0) out.push(n);
    }
    return out;
  }
  function parse(id, s) {
    s = String(s).toLowerCase().replace(/,/g, ".").replace(/\u2032|\u2019|feet|foot|ft\.?/g, "'").replace(/\u2033|\u201d|"|inches|inch|in\b\.?|mm/g, " ").trim();
    var ft = 0, m;
    if (id === "tape-in") {
      if ((m = s.match(/^(\d+)\s*'\s*-?\s*(.*)$/))) { ft = +m[1]; s = m[2].trim(); if (!s) return ft * 12; }
      if ((m = s.match(/^(?:(\d+)[\s-]+)?(\d+)\s*\/\s*(\d+)$/))) return +m[3] ? ft * 12 + (+m[1] || 0) + m[2] / m[3] : NaN;
    }
    return /^(\d+\.?\d*|\.\d+)$/.test(s) ? ft * 12 + parseFloat(s) : NaN;
  }
  function right(id, n, v) { return Math.abs(v - TOOLS[id].value(n)) < 1e-7; }
  function clue(id, n, v) {
    var t = TOOLS[id], a = Math.round(Math.abs(v - t.value(n)) * 1e5) / 1e5, isCal = !!t.best;
    if (id === "mic-mm" && a === 0.5) return "You are 0.50 mm out. Check whether a half-millimetre line shows past the last whole-millimetre line, and add 0.50 only if it does.";
    if (id === "mic-in" && Math.abs(a / 0.025 - Math.round(a / 0.025)) < 1e-6) return "The thimble part is right. Recount the sleeve lines: each one is 0.025 in.";
    if (id === "tape-in" && a === Math.round(a)) return "The fraction is right. Use the last long inch line the pointer has reached: its number is printed just to its left.";
    if (id === "tape-mm" && a % 10 === 0) return "The last digit is right. Use the last long centimetre line the pointer has reached: its number is printed just to its left.";
    if (isCal && a <= 2.01 * t.st / (t.unit === "in" ? 1000 : 100)) return "Very close: you are one or two vernier lines off. Move the glass and look for the pair that forms one straight line.";
    return "Compare your reading with the steps below.";
  }
  var api = { TOOLS: TOOLS, makeSet: makeSet, parse: parse, right: right, clue: clue, calLine: calLine };
  root.Measure = api;
  if (typeof module !== "undefined") module.exports = api;
  if (typeof document === "undefined") return;

  document.addEventListener("DOMContentLoaded", function () {
    var app = document.getElementById("ms-app");
    if (!app) return;
    var $ = function (i) { return document.getElementById(i); }, ids = app.getAttribute("data-tools").split(" ");
    var q = function (k) { var m = location.search.match(new RegExp("[?&]" + k + "=([\\w-]*)")); return m ? m[1] : ""; };
    var lim = function (v) { return Math.min(9999, Math.max(1, parseInt(v, 10) || 1)); };
    var id = ids.indexOf(q("tool")) >= 0 ? q("tool") : ids[0], mode = q("set") ? "practice" : "explore", n = TOOLS[id].start, gk = 0;
    var setNo = q("set") ? lim(q("set")) : 1 + Math.floor(Math.random() * 999), set = [], pos = 0, score = 0, done = false, started = false;
    function ga(name, p) { try { if (typeof root.gtag === "function") root.gtag("event", name, { placement: p, trade: "multi" }); } catch (e) { /* never break the page */ } }
    function used() { if (!started) { started = true; ga("sim_start", mode); } }
    function rows(v) { return '<ol class="ms-steps">' + TOOLS[id].steps(v).map(function (s) { return "<li><span>" + s[0] + "</span> <b>" + s[1] + "</b></li>"; }).join("") + "</ol>"; }
    function cur() { return mode === "explore" ? n : set[pos]; }
    function paintGlass() {
      var t = TOOLS[id];
      $("ms-glass").hidden = !t.glassDraw;
      if (!t.glassDraw) return;
      $("ms-gk").max = t.scale.N; $("ms-gk").value = gk;
      $("ms-gk").setAttribute("aria-valuetext", "Vernier line " + gk);
      $("ms-gdraw").innerHTML = t.glassDraw(cur(), gk);
    }
    function paint() {
      var t = TOOLS[id], e = mode === "explore";
      $("ms-fig").innerHTML = t.draw(cur()); paintGlass();
      $("ms-explore").hidden = !e; $("ms-practice").hidden = e;
      app.setAttribute("data-mode", mode);
      [].forEach.call(app.querySelectorAll("[data-mode-btn]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode-btn") === mode)); });
      [].forEach.call(app.querySelectorAll("[data-tool]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-tool") === id)); });
      if (e) {
        $("ms-range").max = t.max; $("ms-range").step = t.st; $("ms-range").value = n;
        $("ms-range").setAttribute("aria-valuetext", t.say(n) + " " + t.unit);
        $("ms-read").textContent = t.say(n) + " " + t.unit; $("ms-break").innerHTML = rows(n);
      } else {
        $("ms-count").textContent = "Set " + setNo + ", reading " + (pos + 1) + " of 10. Score " + score + ".";
        $("ms-unit").textContent = t.unit; $("ms-in").placeholder = t.hint; $("ms-setno").value = setNo;
      }
    }
    function ask() {
      done = false; gk = 0; $("ms-in").value = ""; $("ms-in").disabled = false;
      $("ms-check").hidden = false; $("ms-show").hidden = false; $("ms-next").hidden = true; $("ms-fb").innerHTML = ""; paint();
    }
    function newSet(k) { setNo = k; set = makeSet(id, setNo); pos = 0; score = 0; ask(); }
    function finish(ok, head) {
      var t = TOOLS[id];
      done = true; if (ok) score++;
      if (t.best) gk = t.best(set[pos]);
      $("ms-in").disabled = true; $("ms-check").hidden = true; $("ms-show").hidden = true; $("ms-next").hidden = false;
      $("ms-next").textContent = pos < 9 ? "Next reading" : "Start a new set"; paint();
      $("ms-fb").innerHTML = '<p class="' + (ok ? "ms-ok" : "ms-no") + '">' + head + "</p>" + rows(set[pos]) + (pos === 9 ? '<p class="ms-final">Set ' + setNo + " finished: " + score + " of 10.</p>" : "");
      if (pos === 9) ga("practice_finished", id);
      $("ms-next").focus({ preventScroll: true });
    }
    function link() { return document.querySelector("link[rel=canonical]").href + "?tool=" + id + "&set=" + setNo; }
    $("ms-tools").innerHTML = ids.map(function (k) { return '<button type="button" class="sim-tog" data-tool="' + k + '">' + TOOLS[k].name + "</button>"; }).join("");
    $("ms-tools").addEventListener("click", function (e) { var k = e.target.getAttribute("data-tool"); if (!k || k === id) return; id = k; n = TOOLS[id].start; used(); newSet(setNo); });
    $("ms-modes").addEventListener("click", function (e) { var k = e.target.getAttribute("data-mode-btn"); if (!k || k === mode) return; mode = k; gk = 0; used(); ga("mode_change", mode); paint(); });
    $("ms-range").addEventListener("input", function () { n = +this.value; used(); paint(); });
    [["ms-m2", -1, 1], ["ms-m1", -1, 0], ["ms-p1", 1, 0], ["ms-p2", 1, 1]].forEach(function (b) {
      $(b[0]).addEventListener("click", function () { var t = TOOLS[id]; n = Math.min(t.max, Math.max(0, n + b[1] * (b[2] ? t.big : t.st))); used(); paint(); });
    });
    $("ms-gk").addEventListener("input", function () { gk = +this.value; used(); paintGlass(); });
    $("ms-form").addEventListener("submit", function (e) {
      e.preventDefault();
      if (done) return;
      used();
      var t = TOOLS[id], v = parse(id, $("ms-in").value), s = t.say(set[pos]) + " " + t.unit;
      if (isNaN(v)) { $("ms-fb").innerHTML = '<p class="ms-no">Type the reading in ' + (t.unit === "in" ? "inches" : "millimetres") + ", " + t.hint + ".</p>"; return; }
      if (right(id, set[pos], v)) finish(true, "Correct: " + s);
      else finish(false, "Not this time. The reading is " + s + ". " + clue(id, set[pos], v));
    });
    $("ms-show").addEventListener("click", function () { used(); finish(false, "The reading is " + TOOLS[id].say(set[pos]) + " " + TOOLS[id].unit + "."); });
    $("ms-next").addEventListener("click", function () { if (pos < 9) { pos++; ask(); } else newSet(setNo % 9999 + 1); $("ms-in").focus({ preventScroll: true }); });
    $("ms-load").addEventListener("click", function () { used(); newSet(lim($("ms-setno").value)); });
    $("ms-link").addEventListener("click", function () {
      var b = this, box = $("ms-url");
      box.hidden = false; box.value = link(); box.focus(); box.select();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(function () { b.textContent = "Link copied"; setTimeout(function () { b.textContent = "Copy class link"; }, 2500); }, function () { /* the link stays selected */ });
    });
    $("ms-print").addEventListener("click", function () {
      var t = TOOLS[id], old = $("ms-sheet"), d = document.createElement("div"), nm = app.getAttribute("data-name");
      if (old) old.remove();
      used(); d.id = "ms-sheet";
      d.innerHTML = "<h1>" + nm + ": set " + setNo + "</h1><p>" + t.name + ". Name: ______________________ Date: ____________</p><div class=\"ms-grid\">" +
        set.map(function (v, i) { return "<div class=\"ms-item\"><b>" + (i + 1) + ".</b>" + t.draw(v) + (t.strip ? "<p>Close-up of part of the vernier:</p>" + t.strip(v) : "") + "<p>Reading: ________________ " + t.unit + "</p></div>"; }).join("") +
        "</div><div class=\"ms-key\"><h2>Answer key: " + nm + ", set " + setNo + "</h2><ol>" + set.map(function (v) { return "<li>" + t.say(v) + " " + t.unit + "</li>"; }).join("") + "</ol><p>" + link() + "</p></div>";
      document.body.appendChild(d); document.body.classList.add("ms-printing"); window.print();
    });
    window.addEventListener("afterprint", function () { document.body.classList.remove("ms-printing"); });
    newSet(setNo);
    app.setAttribute("data-ready", "1");
  });
})(typeof window !== "undefined" ? window : globalThis);
