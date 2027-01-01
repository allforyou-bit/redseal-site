/* Welding symbols: build one, write one from a description, practice sets, chart (AWS A2.4 layout).
   One spec object draws both the symbol and the finished joint. Facts record: redseal-internal docs/sim/welding/README.md */
(function (root) {
  "use strict";
  var INK = "#14202e", WELD = "#e58a3c", PLATE = "#c9d3dd", BLUE = "#1a3a5c";
  var TYPES = {
    fillet: { name: "Fillet weld", joint: "tee", h: 26, what: "A triangular weld in the corner between two pieces, most often a tee, lap or corner joint." },
    square: { name: "Square groove weld", joint: "butt", h: 32, what: "A butt joint with straight, square-cut edges. No bevel." },
    v: { name: "V-groove weld", joint: "butt", h: 36, what: "Both plate edges are bevelled, so the groove looks like a V." },
    bevel: { name: "Bevel-groove weld", joint: "butt", h: 36, what: "Only one of the two edges is bevelled. A broken arrow points at that piece." },
    u: { name: "U-groove weld", joint: "butt", h: 36, what: "Both edges are cut to a curve. The radius is given in a detail or note." },
    j: { name: "J-groove weld", joint: "butt", h: 36, what: "Only one edge is cut to a curve. A broken arrow points at that piece." },
    plug: { name: "Plug weld", joint: "lap", h: 24, what: "A round hole in one piece is filled with weld to join it to the piece behind. A slot weld uses the same rectangle, without the diameter sign." },
    flarev: { name: "Flare-V-groove weld", h: 32, what: "The groove between two rounded edges, such as two round bars or tube corners side by side." },
    flareb: { name: "Flare-bevel-groove weld", h: 32, what: "The groove between one rounded edge and one flat face, such as a tube corner on a plate." },
    spot: { name: "Spot or projection weld", h: 24, what: "A round weld between overlapping sheets. A circle centred on the line has no side significance." },
    seam: { name: "Seam weld", h: 24, what: "A long weld between overlapping sheets, made through or between them." },
    back: { name: "Back or backing weld", h: 15, what: "A weld on the root side, opposite a groove weld. Backing is made before the groove weld, back is made after it." },
    surf: { name: "Surfacing weld", h: 12, what: "Weld metal laid on a surface to build it up. It joins nothing, so it has no other side." }
  };
  var VAL = {
    mm: { T: "20", PT: "10", size: ["5", "6", "8", "10", "12"], len: ["40", "50", "75"], pitch: ["100", "150", "200", "300"], depth: ["6", "8", "10", "12"], ws: ["8", "10", "12", "14"], root: ["2", "3", "5"], dia: ["12", "16", "20"], fill: ["5", "6"], ppitch: ["75", "100"] },
    "in": { T: "3/4", PT: "3/8", size: ["3/16", "1/4", "5/16", "3/8", "1/2"], len: ["2", "3"], pitch: ["5", "6", "8", "12"], depth: ["1/4", "3/8", "1/2"], ws: ["3/8", "1/2", "5/8"], root: ["1/16", "1/8", "3/16"], dia: ["1/2", "5/8", "3/4"], fill: ["3/16", "1/4"], ppitch: ["3", "4"] }
  };
  var ANG = { v: ["45", "60", "90"], bevel: ["30", "45"], u: ["20", "30"], j: ["20", "30"] };
  var TAILS = ["SMAW", "GMAW", "FCAW", "GTAW", "TYP"];
  var FIN = { G: "grinding", M: "machining", C: "chipping" };
  var groove = function (t) { return /^(square|v|bevel|u|j)$/.test(t); };
  var one = function (t) { return t === "bevel" || t === "j"; };
  function num(v) { var w = String(v).split(" "), p = w.pop().split("/"); return (w.length ? +w[0] : 0) + (p.length > 1 ? p[0] / p[1] : +p[0]); }
  function mm(v, u) { return num(v) * (u === "in" ? 25.4 : 1); }
  function q(v, u) { if (u !== "in" && /\//.test(v)) v = num(v); return v + (u === "in" ? " in" : " mm"); }
  function frac(x) { if (x === Math.round(x)) return String(x); var d = 16, n = Math.round(x * 16); while (n % 2 === 0) { n /= 2; d /= 2; } return (n > d ? Math.floor(n / d) + " " : "") + n % d + "/" + d; }

  /* ---- a spec is always put in order first: nothing impossible can be drawn */
  function norm(a) {
    var s = { u: a.u === "in" ? "in" : "mm", type: a.type || "" }, V = VAL[s.u], t = s.type, j = TYPES[t] && TYPES[t].joint;
    function opt(k, list) { s[k] = list.indexOf(a[k]) >= 0 ? a[k] : ""; }
    s.field = !!a.field; opt("tail", TAILS);
    if (!j) { s.from = a.from === "right" ? "right" : "left"; return s; }
    s.side = a.side === "other" || (a.side === "both" && t !== "plug") ? a.side : "arrow";
    s.from = j === "tee" ? (a.from === "right" ? "right" : "left") : (a.from === "bottom" ? "bottom" : "top");
    if (t === "fillet") {
      opt("size", V.size); s.all = !!a.all; if (s.all) s.side = "arrow";
      if (s.side === "both") { opt("size2", V.size); if (!s.size2 || !s.size) s.size2 = s.size; }
      if (!s.all) { opt("len", V.len); if (s.len) opt("pitch", V.pitch); if (s.pitch && s.side === "both") s.stag = !!a.stag; }
    }
    if (groove(t)) {
      if (t === "square") opt("ws", wsList(s)); else { opt("depth", dList(s)); if (s.depth) opt("ws", wsList(s)); }
      opt("root", V.root); if (ANG[t]) opt("angle", ANG[t]);
      if (one(t)) s.prep = a.prep === "left" ? "left" : "right";
      if (s.side !== "both" && !s.depth && !s.ws) opt("opp", ["back", "bar", "barR"]);
    }
    if (t === "plug") { opt("size", V.dia); opt("fill", V.fill); opt("pitch", V.ppitch); opt("n", ["3", "4", "6"]); }
    opt("contour", t === "fillet" ? ["flush", "convex", "concave"] : ["flush", "convex"]);
    if (t === "plug" && s.fill) s.contour = "";
    if (s.contour) opt("finish", Object.keys(FIN));
    return s;
  }
  function half(s, list) { var T = num(VAL[s.u].T); return list.filter(function (v) { return num(v) * (s.side === "both" ? 2 : 1) <= T + 1e-9; }); }
  function dList(s) { return half(s, VAL[s.u].depth); }
  function wsList(s) { return half(s, VAL[s.u].ws).filter(function (v) { return !s.depth || num(v) >= num(s.depth); }); }

  /* ---- drawing helpers */
  function T(x, y, t, z, c, a, w) { return '<text x="' + x + '" y="' + y + '" font-size="' + (z || 14) + '" text-anchor="' + (a || "middle") + '" fill="' + (c || INK) + '" font-weight="' + (w || 700) + '">' + t + "</text>"; }
  function P(d, o) { o = o || {}; return '<path d="' + d + '" fill="' + (o.f || "none") + '" stroke="' + (o.c || INK) + '" stroke-width="' + (o.w || 2) + '"' + (o.d ? ' stroke-dasharray="' + o.d + '"' : "") + (o.k ? ' class="' + o.k + '"' : "") + ' stroke-linejoin="round" stroke-linecap="round"/>'; }
  function R(x, y, w, h, f) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '" stroke="' + INK + '" stroke-width="1.6"/>'; }
  function svg(w, h, label, b, y0) { return '<svg class="ws-svg" viewBox="0 ' + (y0 || 0) + " " + w + " " + h + '" role="img" aria-label="' + label + '" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI,Arial,sans-serif">' + b + "</svg>"; }
  function head(x, y, fx, fy) { var n = Math.hypot(x - fx, y - fy), a = (x - fx) / n, b = (y - fy) / n; return P("M" + x + " " + y + " L" + (x - 13 * a + 4.5 * b) + " " + (y - 13 * b - 4.5 * a) + " L" + (x - 13 * a - 4.5 * b) + " " + (y - 13 * b + 4.5 * a) + " Z", { f: INK, w: 1 }); }

  /* the weld symbol itself; g = 1 below the line, -1 above it */
  function glyph(t, x, y, g, wide) {
    var Y = function (v) { return y + g * v; }, sw = g > 0 ? 0 : 1;
    switch (t) {
      case "fillet": return P("M" + (x - 13) + " " + y + " V" + Y(26) + " L" + (x + 13) + " " + y, { k: "ws-g" });
      case "square": wide = wide ? 18 : 7; return P("M" + (x - wide) + " " + y + " V" + Y(32) + " M" + (x + wide) + " " + y + " V" + Y(32), { k: "ws-g" });
      case "v": return P("M" + (x - 22) + " " + Y(36) + " L" + x + " " + y + " L" + (x + 22) + " " + Y(36), { k: "ws-g" });
      case "bevel": return P("M" + (x - 16) + " " + Y(36) + " V" + y + " L" + (x + 30) + " " + Y(36), { k: "ws-g" });
      case "u": return P("M" + x + " " + y + " V" + Y(15) + " M" + (x - 18) + " " + Y(36) + " C" + (x - 18) + " " + Y(8) + " " + (x + 18) + " " + Y(8) + " " + (x + 18) + " " + Y(36), { k: "ws-g" });
      case "j": return P("M" + (x - 14) + " " + y + " V" + Y(36) + " M" + (x - 14) + " " + Y(10) + " Q" + (x + 20) + " " + Y(10) + " " + (x + 20) + " " + Y(36), { k: "ws-g" });
      case "flarev": return P("M" + (x - 4) + " " + y + " Q" + (x - 4) + " " + Y(24) + " " + (x - 21) + " " + Y(32) + " M" + (x + 4) + " " + y + " Q" + (x + 4) + " " + Y(24) + " " + (x + 21) + " " + Y(32), { k: "ws-g" });
      case "flareb": return P("M" + (x - 7) + " " + y + " V" + Y(32) + " M" + (x + 2) + " " + y + " Q" + (x + 2) + " " + Y(24) + " " + (x + 19) + " " + Y(32), { k: "ws-g" });
      case "plug": return P("M" + (x - 18) + " " + y + " V" + Y(24) + " H" + (x + 18) + " V" + y, { k: "ws-g" });
      case "bar": case "barR": return P("M" + (x - 17) + " " + y + " V" + Y(17) + " H" + (x + 17) + " V" + y, { k: "ws-g" }) + (t === "barR" ? T(x, g > 0 ? y + 13.5 : y - 4, "R", 13) : "");
      case "spot": case "seam": return '<circle class="ws-g" cx="' + x + '" cy="' + Y(12) + '" r="12" fill="none" stroke="' + INK + '" stroke-width="2"/>' + (t === "seam" ? P("M" + (x - 19) + " " + Y(8) + " H" + (x + 19) + " M" + (x - 19) + " " + Y(16) + " H" + (x + 19)) : "");
      case "back": return P("M" + (x - 15) + " " + y + " A15 15 0 0 " + sw + " " + (x + 15) + " " + y, { k: "ws-g" });
      case "surf": return P("M" + (x - 22) + " " + y + " A11 11 0 0 " + sw + " " + x + " " + y + " A11 11 0 0 " + sw + " " + (x + 22) + " " + y, { k: "ws-g" });
    }
    return "";
  }
  /* one side of the line with all its numbers */
  function part(s, x, y, g, size) {
    var t = s.type, h = TYPES[t].h, b = glyph(t, x, y, g, s.root), p = h, L = "", r = "", ty = g > 0 ? y + 18 : y - 8;
    var put = function (txt, z) { b += T(x, g > 0 ? y + p + 13 : y - p - 4, txt, z || 13); p += 15; };
    if (t === "fillet") { L = size; r = s.len ? s.len + (s.pitch ? "-" + s.pitch : "") : ""; }
    else if (t === "plug") { L = s.size ? "\u00d8" + s.size : ""; r = s.pitch; }
    else L = (s.depth || "") + (s.ws ? "(" + s.ws + ")" : "");
    if (L) b += T(x - (t === "fillet" ? 19 : t === "square" ? 24 : t === "plug" ? 23 : 22), ty, L, 14, INK, "end");
    if (r) b += T(x + (t === "fillet" ? s.contour ? 29 : 18 : 23), ty, r, 14, INK, "start");
    if (t === "plug" && s.fill) b += T(x, g > 0 ? y + 17 : y - 7, s.fill, 13);
    if (s.root) b += T(x + (t === "j" ? 3 : 0), g > 0 ? y + h - 2 : y - h + 11, s.root, 12);
    if (s.angle) put(s.angle + "\u00b0");
    if (s.contour && t === "fillet") {
      var k = 7 / Math.SQRT2, mx = x + k, my = y + g * (13 + k), e = 8, c = s.contour === "flush" ? 0 : s.contour === "convex" ? 9 : -9, n = c / Math.SQRT2;
      b += P("M" + (mx - e) + " " + (my + g * e) + " Q" + (mx + n) + " " + (my + g * n) + " " + (mx + e) + " " + (my - g * e), { k: "ws-c" });
      if (s.finish) b += T(x + 17, g > 0 ? y + 38 : y - 28, s.finish, 13);
    } else if (s.contour) {
      p += 5; c = s.contour === "convex" ? 10 : 0;
      b += P("M" + (x - 12) + " " + (y + g * p) + " Q" + x + " " + (y + g * (p + c)) + " " + (x + 12) + " " + (y + g * p), { k: "ws-c" }); p += c ? 6 : 2;
      if (s.finish) put(s.finish);
    }
    if (s.n) put("(" + s.n + ")");
    return b;
  }
  /* the whole welding symbol. X = where the arrow meets the line, dir = 1 when the tail is on the right */
  function symbol(s, X, y, dir, tip, blank) {
    var end = X + dir * 215, x = X + dir * 107.5, o = s.stag ? 17 : 0, b = P("M" + X + " " + y + " H" + end), d, a;
    if (tip) {
      if (one(s.type)) { a = tip[1] > y ? 1 : -1; var k = Math.abs(tip[1] - y) < 90 ? 0.48 : 1; d = [[X, y], [X + dir * 72 * k, y + a * 74 * k], [X + dir * 56 * k, y + a * 90 * k], tip]; }
      else d = [[X, y], tip];
      b += P("M" + d.map(function (p) { return p.join(" "); }).join(" L"), { k: "ws-arrow" }) + head(tip[0], tip[1], d[d.length - 2][0], d[d.length - 2][1]);
    }
    if (blank) return b + T(x, y - 10, "?", 22, "#8a2c0d");
    if (s.tail) b += P("M" + (end + dir * 12) + " " + (y - 12) + " L" + end + " " + y + " L" + (end + dir * 12) + " " + (y + 12)) + T(end + dir * 16, y + 5, s.tail, 13, INK, dir > 0 ? "start" : "end");
    if (s.all) b += '<circle class="ws-all" cx="' + X + '" cy="' + y + '" r="7" fill="none" stroke="' + INK + '" stroke-width="2"/>';
    if (s.field) b += P("M" + X + " " + y + " V" + (y - 40)) + P("M" + X + " " + (y - 40) + " L" + (X + dir * 22) + " " + (y - 32) + " L" + X + " " + (y - 24) + " Z", { f: INK, w: 1, k: "ws-flag" });
    if (!TYPES[s.type]) return b;
    if (s.side !== "other") b += '<g data-pos="below">' + part(s, x - o, y, 1, s.size) + "</g>";
    if (s.side !== "arrow") b += '<g data-pos="above">' + part(s, x + o, y, -1, s.side === "both" && s.type === "fillet" ? s.size2 : s.size) + "</g>";
    if (s.opp) b += '<g data-pos="' + (s.side === "arrow" ? "above" : "below") + '" data-opp="1">' + glyph(s.opp, x, y, s.side === "arrow" ? -1 : 1) + "</g>";
    return b;
  }

  /* ---- the finished joint, cut through */
  var S3 = 3;
  function dimV(x, a, b, t, side) { return P("M" + (x - 4) + " " + a + " h8 M" + (x - 4) + " " + b + " h8 M" + x + " " + a + " V" + b, { w: 1.4, c: BLUE }) + T(x + (side < 0 ? -8 : 8), (a + b) / 2 + 5, t, 13, BLUE, side < 0 ? "end" : "start"); }
  function dimH(y, a, b, t, ty) { return P("M" + a + " " + (y - 4) + " v8 M" + b + " " + (y - 4) + " v8 M" + a + " " + y + " H" + b, { w: 1.4, c: BLUE }) + T((a + b) / 2, ty, t, 13, BLUE); }
  function tag(x, y, t) { return '<circle cx="' + x + '" cy="' + y + '" r="13" fill="#fff" stroke="' + BLUE + '" stroke-width="2"/>' + T(x, y + 5, t, 15, BLUE); }
  function filletShape(x, y, g, leg, contour) {          // x,y = the corner; g = -1 left of the plate, 1 right of it
    var c = contour === "convex" ? 0.28 : contour === "concave" ? -0.22 : 0, m = leg * (0.5 + c);
    return P("M" + x + " " + y + " h" + g * leg + " Q" + (x + g * m) + " " + (y - m) + " " + x + " " + (y - leg) + " Z", { f: WELD, w: 1.6, k: "ws-weld" });
  }
  function tee(s, o) {
    var y = 285, b = R(50, y, 260, 32, PLATE) + R(168, 180, 24, 105, PLATE), px = function (v) { return Math.max(14, (v ? mm(v, s.u) : 7) * 2.6); }, L = s.from === "left" ? -1 : 1, c = { "-1": 168, "1": 192 }, done = TYPES[s.type] && !o.bare, tip;
    if (done) {
      if (s.side !== "other") b += '<g data-weld="arrow">' + filletShape(c[L], y, L, px(s.size), s.contour) + "</g>";
      if (s.side !== "arrow" || s.all) b += '<g data-weld="other">' + filletShape(c[-L], y, -L, px(s.side === "both" ? s.size2 : s.size), s.contour) + "</g>";
      if (!o.nodim) [["arrow", L, s.size], ["other", -L, s.side === "both" ? s.size2 : s.size]].forEach(function (k) {
        if (k[2] && (s.side === "both" || s.side === k[0])) { var a = c[k[1]], e = a + k[1] * px(k[2]); b += dimH(y + 8, Math.min(a, e), Math.max(a, e), k[2], y + 27); }
      });
    }
    tip = done && s.side !== "other" ? px(s.size) * 0.5 : 3;
    if (o.ab) b += tag(95, 262, "A") + tag(265, 262, "B");
    else if (!o.nolab) b += T(L < 0 ? 92 : 268, 276, "arrow side", 13, BLUE) + T(L < 0 ? 268 : 92, 276, "other side", 13, BLUE);
    return { b: b, X: L < 0 ? 55 : 305, y: 92, dir: -L, tip: [c[L] + L * tip, y - tip], h: 326 };
  }
  function grooveShape(s, x, y, g, D, cap) {             // from face y going g into the plate; D = plate thickness in px
    var both = s.side === "both", r = s.root ? mm(s.root, s.u) * S3 / 2 : 0, full = !s.depth && !s.ws, d = s.type === "square" ? 0 : s.depth ? mm(s.depth, s.u) * S3 : both ? D / 2 : D, w = s.ws ? mm(s.ws, s.u) * S3 : full ? (both ? D / 2 : D) : d, t = s.type, an = (s.angle ? +s.angle : { v: 60, bevel: 45, u: 20, j: 20 }[t] || 0) * Math.PI / 180;
    var Y = function (v) { return y + g * v; }, edge = function (k) {       // one plate edge, from the face down to the root
      var cut = t === "v" || t === "u" || (one(t) && k === (s.prep === "left" ? -1 : 1)), a = one(t) ? an : an / 2, e = k * r;
      if (!cut) return [[x + e, 0], [x + e, d]];
      if (t === "u" || t === "j") { var c = Math.min(15, d * 0.45); return [[x + e + k * (c + (d - c) * Math.tan(a)), 0]].concat([0, 18, 36, 54, 72, 90].map(function (z) { z *= Math.PI / 180; return [x + e + k * c * Math.cos(z), d - c + c * Math.sin(z)]; })); }
      return [[x + e + k * d * Math.tan(a), 0], [x + e, d]];
    };
    if (t === "square") { r = r || 4; d = w; }
    var l = edge(-1), q2 = edge(1), m = Math.max(r, w > d ? 4 : 0), str = function (p) { return p[0].toFixed(1) + " " + Y(p[1]).toFixed(1); };
    var bot = w > d ? " Q" + (x - m) + " " + Y(w) + " " + x + " " + Y(w) + " Q" + (x + m) + " " + Y(w) + " " : " L";
    if (r) bot = " L" + (x - r) + " " + Y(w) + " L" + (x + r) + " " + Y(w) + " L";
    var mid = (l[0][0] + q2[0][0]) / 2;
    return { d: d, w: w, top: [l[0][0], q2[0][0]], b: P("M" + l.map(str).join(" L") + bot + q2.reverse().map(str).join(" L") + " Q" + mid + " " + Y(-cap * 2) + " " + str(l[0]) + " Z", { f: WELD, w: 1.6, k: "ws-weld" }) };
  }
  function butt(s, o) {
    var up = s.from === "top", y = up ? 218 : 34, D = Math.round(mm(VAL[s.u].T, s.u) * S3 * 100) / 100, x = 180, b = R(50, y, 130, D, PLATE) + R(180, y, 130, D, PLATE), face = up ? y : y + D, far = up ? y + D : y, g = up ? 1 : -1, r, f, k, dir = s.prep === "left" ? -1 : 1, tx = dir > 0 ? 262 : 98;
    var cap = s.contour === "flush" ? 0 : s.contour === "convex" ? 10 : 4, tip = [x + (one(s.type) ? dir * 5 : 0), face];
    if (!o.bare) {
      if (s.root) b += '<rect x="' + (x - mm(s.root, s.u) * S3 / 2) + '" y="' + (y - 1) + '" width="' + mm(s.root, s.u) * S3 + '" height="' + (D + 2) + '" fill="#fff"/>';
      if (s.side !== "other") { r = grooveShape(s, x, face, g, D, cap); b += '<g data-weld="arrow">' + r.b + "</g>"; tip[1] = face - g * cap; }
      if (s.side !== "arrow") { f = grooveShape(s, x, far, -g, D, cap); b += '<g data-weld="other">' + f.b + "</g>"; r = r || f; }
      if (s.opp) {
        k = s.side === "arrow" ? 1 : -1; var oy = k > 0 ? far : face;
        b += '<g data-extra="' + s.opp + '">' + (s.opp === "back" ? P("M" + (x - 16) + " " + oy + " Q" + x + " " + (oy + g * k * 16) + " " + (x + 16) + " " + oy + " Q" + x + " " + (oy - g * k * 22) + " " + (x - 16) + " " + oy + " Z", { f: "#f4b67f", w: 1.6 }) : P("M" + (x - 32) + " " + oy + " h64 v" + g * k * 11 + " h-64 Z", { f: s.opp === "bar" ? "#8fa0b0" : "#fff", w: 1.6, d: s.opp === "barR" ? "4 3" : "" })) + "</g>";
        if (k < 0) tip[1] = oy - g * (s.opp === "back" ? 8 : 11);
      }
      if (!o.nodim && s.side) {
        k = s.side !== "other"; var a = k ? face : far, h = k ? g : -g;
        if (s.depth) b += dimV(r.top[0] - 12, a, a + h * r.d, s.depth, -1);
        if (s.ws) b += dimV(r.top[1] + 12, a, a + h * r.w, "(" + s.ws + ")", 1);
      }
    }
    b += dimV(322, y, y + D, VAL[s.u].T, 1);
    if (o.ab) b += tag(tx, y - 17, "A") + tag(tx, y + D + 17, "B");
    else if (!o.nolab) b += T(tx, up ? y - 7 : y + D + 17, "arrow side", 13, BLUE) + T(tx, up ? y + D + 17 : y - 7, "other side", 13, BLUE);
    return { b: b, X: dir > 0 ? 45 : 315, y: up ? 92 : 222, dir: dir, tip: tip, h: 314 };
  }
  function lap(s, o) {
    var up = s.from === "top", y = up ? 218 : 34, D = 30, x = 180, b = R(50, y, 222, D, up ? PLATE : "#b4c1cd") + R(110, y + D, 200, D, up ? "#b4c1cd" : PLATE), w = Math.max(16, (s.size ? mm(s.size, s.u) : 14) * S3) / 2, top = (s.side === "arrow") === up, face = top ? y : y + 2 * D, g = top ? 1 : -1, f = s.fill ? mm(s.fill, s.u) * S3 : D, cap = s.fill ? 0 : s.contour === "flush" ? 0 : s.contour === "convex" ? 9 : 4, in0 = face + g * (D - f);
    if (!o.bare) {
      b += '<rect x="' + (x - w) + '" y="' + Math.min(face, face + g * D) + '" width="' + 2 * w + '" height="' + D + '" fill="#fff" stroke="' + INK + '" stroke-width="1.6"/><g data-weld="' + s.side + '">' + P("M" + (x - w) + " " + in0 + " V" + (face + g * D) + " Q" + x + " " + (face + g * (D + 12)) + " " + (x + w) + " " + (face + g * D) + " V" + in0 + " Q" + x + " " + (in0 - g * cap * 2) + " " + (x - w) + " " + in0 + " Z", { f: WELD, w: 1.6, k: "ws-weld" }) + "</g>";
      if (!o.nodim && s.fill) b += dimV(x + w + 12, face + g * D, in0, s.fill, 1);
    }
    if (!o.nolab) b += T(262, up ? y - 7 : y + 2 * D + 17, "arrow side", 13, BLUE) + T(262, up ? y + 2 * D + 17 : y - 7, "other side", 13, BLUE);
    return { b: b, X: 45, y: up ? 92 : 222, dir: 1, tip: [x, (up ? y : y + 2 * D) + (s.side === "arrow" && !o.bare ? (up ? -cap : cap) : 0)], h: 314 };
  }
  function joint(s, o) { var j = TYPES[s.type] ? TYPES[s.type].joint : "tee"; return (j === "tee" ? tee : j === "butt" ? butt : lap)(s, o); }
  /* o: bare (no weld yet), ab (sides marked A and B), blank (a ? instead of the symbol), nodim, nolab; symbolOf = draw another spec's symbol on this joint */
  function draw(s, o) {
    o = o || {};
    var y = o.symbolOf || s, k = joint(o.symbolOf ? Object.assign({}, s, { prep: y.prep }) : s, o),   // a broken arrow goes where the student points it
      dir = k.dir;
    return svg(360, k.h, o.label || (o.bare || o.blank ? "Joint with a welding symbol" : "Welding symbol and the finished joint: " + words(s)), k.b + symbol(y, k.X, k.y, dir, k.tip, o.blank));
  }
  function heads(s) { return s.from === "right" || s.prep === "left" ? -1 : 1; }
  /* the symbol on its own; dir = which end the arrow is on, crop = no room for a tail (answer buttons) */
  function only(s, label, dir, crop) { var d = dir || heads(s), X = d > 0 ? 45 : 315, b = symbol(s, X, 92, d, [X + d * (one(s.type) ? 68 : 33), s.from === "bottom" ? 26 : 158]); return svg(360, 166, label || "Welding symbol", b, 10).replace(crop ? "0 10 360 166" : "\u0000", (d > 0 ? 32 : 83) + " 14 245 156"); }
  function chartPic(t) { return svg(120, 84, (TYPES[t] || { name: "" }).name + " symbol", P("M10 30 H110") + glyph(t, 60, 30, 1), 4); }
  function supPic(k) {
    var base = { u: "mm", type: "fillet", side: "arrow", from: "left" }, b = P("M34 52 H118 M34 52 L10 92") + head(10, 92, 34, 52);
    if (k === "all") b += '<circle cx="34" cy="52" r="7" fill="none" stroke="' + INK + '" stroke-width="2"/>';
    if (k === "field") b += P("M34 52 V12") + P("M34 12 L56 20 L34 28 Z", { f: INK, w: 1 });
    if (k === "tail") b = P("M34 52 H84 M96 40 L84 52 L96 64 M34 52 L10 92") + head(10, 92, 34, 52) + T(99, 57, "GMAW", 11, INK, "start");
    if (k === "melt") b += P("M63 52 A15 15 0 0 1 93 52 Z", { f: INK, k: "ws-g" }) + glyph("v", 78, 52, 1);
    if (k === "bar" || k === "barR") b += glyph(k, 78, 52, -1) + glyph("v", 78, 52, 1);
    if (/^(flush|convex|concave)$/.test(k)) { base.contour = k; if (k === "flush") base.finish = "G"; }
    if (!/^(tail|bar|barR|melt)$/.test(k)) b += part(norm(base), 78, 52, 1, "");
    if (k === "stag") b = P("M34 52 H132 M34 52 L10 92") + head(10, 92, 34, 52) + part({ type: "fillet" }, 72, 52, 1, "") + part({ type: "fillet" }, 98, 52, -1, "");
    return svg(140, 96, "", b, 4).replace(' role="img" aria-label=""', ' aria-hidden="true"');
  }
  function isoPic() {
    return svg(360, 96, "AWS symbol and ISO System A symbol for the same weld on the other side", P("M20 60 H150") + glyph("fillet", 85, 60, -1) + P("M210 48 H340") + P("M210 58 H340", { d: "7 5" }) + glyph("fillet", 275, 58, 1) + T(85, 84, "AWS: above the line", 13) + T(266, 102, "ISO System A: on the dashes", 13), 16);
  }
  /* along the joint, from above */
  function plan(s, o) {
    o = o || {};
    var plug = s.type === "plug", fil = s.type === "fillet", b, W = 280, x0 = 40, y = 62, u = s.u, L, p, n, sc, seg, i, d, side;
    if (!(fil || (plug && s.pitch))) return "";
    if (plug) {
      n = +s.n || 3; d = Math.min(100, W / n); p = x0 + (W - d * (n - 1)) / 2;
      b = R(x0, 30, W, 46, PLATE); for (i = 0; i < n; i++) b += '<circle class="ws-weld" cx="' + (p + i * d).toFixed(1) + '" cy="53" r="13" fill="' + WELD + '" stroke="' + INK + '" stroke-width="1.6"/>';
      return svg(360, 112, "Plug welds seen from the side with the holes", T(x0, 20, "Seen from the side with the holes", 13, INK, "start") + b + dimH(90, p, p + d, s.pitch, 108));
    }
    L = s.len ? num(s.len) : 0; p = s.pitch ? num(s.pitch) : 0; sc = W / (p ? 2 * p + L : L ? 4 * L : 1);
    b = R(x0, y, W, 12, PLATE);
    seg = function (below, off) {
      var list = !L ? [[x0, W]] : !p ? [[x0 + (W - L * sc) / 2, L * sc]] : (off ? [0.5, 1.5] : [0, 1, 2]).map(function (k) { return [x0 + k * p * sc, L * sc]; });
      b += '<g data-plan="' + (below ? "arrow" : "other") + '">' + list.map(function (k) { return '<rect class="ws-weld" x="' + k[0].toFixed(1) + '" y="' + (below ? y + 12 : y - 9) + '" width="' + k[1].toFixed(1) + '" height="9" fill="' + WELD + '" stroke="' + INK + '" stroke-width="1.3"/>'; }).join("") + "</g>";
    };
    if (s.all) b = '<rect class="ws-weld" x="' + (x0 - 9) + '" y="' + (y - 9) + '" width="' + (W + 18) + '" height="30" fill="' + WELD + '" stroke="' + INK + '" stroke-width="1.3"/>' + b;
    else { if (s.side !== "other") seg(true); if (s.side !== "arrow") seg(false, s.stag); }
    if (L && !o.nodim) {
      side = s.side === "other" ? -1 : 1; d = function (k) { return side > 0 ? y + 12 + k : y - k; };
      n = p ? x0 : x0 + (W - L * sc) / 2; b += dimH(d(18), n, n + L * sc, s.len, side > 0 ? d(18) + 17 : d(18) - 7);
      if (p) b += dimH(d(18), x0 + L * sc / 2 + p * sc, x0 + L * sc / 2 + 2 * p * sc, s.pitch, side > 0 ? d(18) + 17 : d(18) - 7);
    }
    return svg(360, 132, "The same joint seen from above", T(x0, 14, "Seen from above", 13, INK, "start") + (o.nolab ? "" : T(x0 + W, side < 0 ? 14 : 44, "other side", 13, BLUE, "end") + T(x0 + W, side < 0 || !L ? y + 42 : 126, "arrow side", 13, BLUE, "end")) + b);
  }

  /* ---- words */
  function where(s) { return s.from === "bottom" ? "underneath" : s.from === "top" ? "on top" : "on the " + s.from; }
  function read(s) {
    var o = [], u = s.u, t = s.type, add = function (k, v) { o.push([k, v]); };
    if (!TYPES[t]) return o;
    add("Shape", TYPES[t].name + ".");
    add(s.side === "both" ? "Above and below the line" : s.side === "other" ? "Above the line" : "Below the line", s.all ? "The size and shape belong to the arrow side, then the circle carries them around." : s.side === "both" ? "Weld both sides of the joint." : s.side === "other" ? "Weld the other side: the side the arrow does not touch." : "Weld the arrow side: the side the arrow touches (" + where(s) + " here).");
    if (t === "fillet") {
      if (s.size) add("Number on the left", s.side === "both" && s.size !== s.size2 ? "Leg size: " + q(s.size, u) + " on the arrow side, " + q(s.size2, u) + " on the other side." : "Leg size: each leg of the weld is " + q(s.size, u) + "."); else add("No size", "Look for a general note on the drawing that gives the fillet size.");
      if (s.pitch) add("Numbers on the right", "Length, then pitch. Each weld is " + q(s.len, u) + " long and the centres are " + q(s.pitch, u) + " apart. That leaves " + q(frac(num(s.pitch) - num(s.len)), u) + " unwelded between them.");
      else if (s.len) add("Number on the right", "Length: one weld, " + q(s.len, u) + " long" + (s.side === "both" ? " on each side" : "") + ". The drawing shows where it goes.");
      else if (!s.all) add("No length", "Weld the full length of the joint.");
      if (s.stag) add("Shapes offset from each other", "Staggered: the welds on one side sit between the welds on the other side.");
      else if (s.pitch && s.side === "both") add("Shapes in line", "Chain: the welds on the two sides are opposite each other.");
    }
    if (groove(t)) {
      if (s.depth) add("Number on the left", "Depth of the groove: " + q(s.depth, u) + ". In plate " + q(VAL[u].T, u) + " thick that leaves " + (s.side === "both" ? (num(VAL[u].T) - 2 * num(s.depth) > 1e-9 ? q(frac(num(VAL[u].T) - 2 * num(s.depth)), u) + " of square edge in the middle." : "no square edge in the middle.") : q(frac(num(VAL[u].T) - num(s.depth)), u) + " of square edge (root face)."));
      if (s.ws) add("Number in brackets", "Groove weld size: the finished weld goes " + q(s.ws, u) + " deep" + (s.side === "both" ? " from each side." : "."));
      else if (s.depth) add("No number in brackets", "The weld must be at least as deep as the groove.");
      else add("No number on the left", "Complete joint penetration: weld through the full thickness.");
      if (s.root) add("Number inside the shape", "Root opening: leave a " + q(s.root, u) + " gap between the plates.");
      if (s.angle) add("Angle", "Groove angle: " + s.angle + "\u00b0" + (t === "v" || t === "u" ? " in total, so " + s.angle / 2 + "\u00b0 on each plate." : ", all on the one prepared plate."));
      if (one(t)) add("Broken arrow", "The last part of the arrow points at the plate to prepare: the " + s.prep + "-hand one.");
      if (s.opp === "back") add("Half circle on the opposite side", "Back or backing weld on the root side. Look for a note or a second reference line that gives the order.");
      if (s.opp === "bar") add("Rectangle on the opposite side", "Use backing behind the root. The material and size are in the tail or a note.");
      if (s.opp === "barR") add("Rectangle with R", "Use backing behind the root, and remove it after welding.");
    }
    if (t === "plug") {
      if (s.size) add("Number on the left", "Hole diameter at the bottom of the hole: " + q(s.size, u) + ".");
      add(s.fill ? "Number inside the rectangle" : "Empty rectangle", s.fill ? "Depth of filling: " + q(s.fill, u) + ", not to the top." : "Fill the hole completely.");
      if (s.pitch) add("Number on the right", "Pitch: " + q(s.pitch, u) + " from centre to centre.");
      if (s.n) add("Number in brackets", s.n + " plug welds.");
    }
    if (s.contour) add("Line at the face of the shape", { flush: t === "fillet" ? "Make the face flat" : "Make the face flush with the plate", convex: "Leave the face convex (raised)", concave: "Make the face concave (hollow)" }[s.contour] + (s.finish ? ", by " + FIN[s.finish] + " (" + s.finish + ")." : "."));
    if (s.all) add("Circle at the bend", "Weld all around: carry on around the whole joint, ends included.");
    if (s.field) add("Flag", "Field weld: made on site, not in the shop.");
    if (s.tail === "TYP") add("Tail", "TYP means typical: the same weld applies at the similar joints."); else if (s.tail) add("Tail", "Process: " + s.tail + ".");
    return o;
  }
  var ONSIDE = { arrow: "on the arrow side", other: "on the other side", both: "on both sides" };
  function words(s) {
    var t = s.type, u = s.u, w;
    if (!TYPES[t]) return "";
    if (t === "plug") w = (s.n ? s.n + " plug welds" : "Plug weld") + (s.size ? ", " + q(s.size, u) + " diameter" : "") + ", " + ONSIDE[s.side] + (s.pitch ? ", " + q(s.pitch, u) + " centre to centre" : "") + (s.fill ? ", filled only " + q(s.fill, u) + " deep" : ", filled completely");
    else if (t === "fillet") w = (s.size && s.size2 && s.size !== s.size2 ? "Fillet welds: " + q(s.size, u) + " on the arrow side and " + q(s.size2, u) + " on the other side" : (s.size ? q(s.size, u) + " fillet weld" : "Fillet weld") + (s.all ? " all around the joint" : " " + ONSIDE[s.side])) + (s.all ? "" : s.pitch ? ", in " + q(s.len, u) + " lengths, " + q(s.pitch, u) + " centre to centre" + (s.side === "both" ? s.stag ? ", staggered" : ", directly opposite each other" : "") : s.len ? ", one weld " + q(s.len, u) + " long" + (s.side === "both" ? " on each side" : "") : ", full length");
    else w = TYPES[t].name + " " + ONSIDE[s.side] + (one(t) ? ", with the " + s.prep + "-hand plate prepared" : "") + (s.depth ? ", groove " + q(s.depth, u) + " deep" + (s.side === "both" ? " on each side" : "") : "") + (s.ws ? ", finished weld " + q(s.ws, u) + " deep" + (s.side === "both" ? " from each side" : "") : s.depth ? "" : ", complete joint penetration") + (s.root ? ", " + q(s.root, u) + " root opening" : "") + (s.angle ? ", " + s.angle + "\u00b0 groove angle" : "") + (s.opp ? { back: ", with a back or backing weld", bar: ", with backing left in place", barR: ", with backing removed after welding" }[s.opp] : "");
    if (s.contour) w += ", " + (s.contour === "flush" ? t === "fillet" ? "flat face" : "flush face" : s.contour + " face") + (s.finish ? " by " + FIN[s.finish] : "");
    return w + "." + (s.field ? " Welded on site." : "") + (s.tail === "TYP" ? " Typical." : s.tail ? " Use " + s.tail + "." : "");
  }

  /* ---- the controls that make sense for this spec: [key, label, [[value, text]...]] */
  function fields(s, free) {
    var V = VAL[s.u], t = s.type, f = [], un = s.u === "in" ? " (in)" : " (mm)", add = function (k, l, list, none) { f.push([k, l, (none === undefined ? [] : [["", none]]).concat(list.map(function (v) { return typeof v === "string" ? [v, v] : v; }))]); };
    add("type", "Weld type", ["fillet", "square", "v", "bevel", "u", "j", "plug"].map(function (k) { return [k, TYPES[k].name]; }), free ? undefined : "Choose the shape");
    if (!t) return f;
    if (!s.all) add("side", "Where the shape sits", [["arrow", "Below the line"], ["other", "Above the line"]].concat(t === "plug" ? [] : [["both", "Above and below"]]));
    if (t === "fillet") {
      add("size", "Number on the left" + un, V.size, "none"); if (s.side === "both" && s.size) add("size2", "Left number above the line" + un, V.size);
      if (!s.all) { add("len", "First number on the right" + un, V.len, "none"); if (s.len) add("pitch", "Second number on the right" + un, V.pitch, "none"); if (s.pitch && s.side === "both") add("stag", "The two shapes", [["1", "Offset from each other"]], "In line"); }
    }
    if (groove(t)) {
      if (t !== "square") add("depth", "Number on the left" + un, dList(s), "none");
      if (t === "square" || s.depth) add("ws", "Number in brackets" + un, wsList(s).map(function (v) { return [v, "(" + v + ")"]; }), "none");
      add("root", "Number inside the shape" + un, V.root, "none"); if (ANG[t]) add("angle", "Angle", ANG[t].map(function (v) { return [v, v + "\u00b0"]; }), "none");
      if (one(t)) add("prep", "Arrow breaks toward", [["right", "Right-hand plate"], ["left", "Left-hand plate"]]);
      if (s.side !== "both" && !s.depth && !s.ws) add("opp", "Opposite side of the line", [["back", "Half circle"], ["bar", "Rectangle"], ["barR", "Rectangle with R"]], "nothing");
    }
    if (t === "plug") { add("size", "Number on the left" + un, V.dia, "none"); add("fill", "Number inside" + un, V.fill, "none"); add("pitch", "Number on the right" + un, V.ppitch, "none"); add("n", "Number of welds, in brackets", ["3", "4", "6"].map(function (v) { return [v, "(" + v + ")"]; }), "none"); }
    if (!(t === "plug" && s.fill)) add("contour", "Line at the face", [["flush", "Flat line"], ["convex", "Curved outward"]].concat(t === "fillet" ? [["concave", "Curved inward"]] : []), "none");
    if (s.contour) add("finish", "Finish letter", ["G", "M", "C"], "none");
    if (t === "fillet") add("all", "Circle at the bend", [["1", "Yes"]], "No");
    add("field", "Flag", [["1", "Yes"]], "No"); add("tail", "Tail", TAILS, "none");
    if (free) add("from", "Arrow touches", t === "fillet" ? [["left", "Left side"], ["right", "Right side"]] : [["top", "Top"], ["bottom", "Underside"]]);
    return f;
  }
  var HINT = {
    type: "The shape is not the right weld type.", side: "The shape is on the wrong side of the line. Below = arrow side, above = other side.", size: "Check the number on the left.", size2: "Check the left number above the line: it is the size on the other side.", len: "Check the first number on the right: the length of each weld.", pitch: "Check the pitch: the centre-to-centre distance goes on the right.", stag: "Check whether the two shapes line up. Staggered welds have offset shapes.", depth: "Check the depth of the groove: the left number without brackets.", ws: "Check the finished weld size: the left number in brackets.", root: "Check the root opening: the number inside the shape.", angle: "Check the groove angle.", prep: "The broken arrow should point at the plate that is prepared.", opp: "Check what goes on the opposite side of the line.", fill: "Check the number inside the rectangle: how deep the hole is filled.", n: "Check the number of welds, in brackets.", contour: "Check the line at the face of the shape.", finish: "Check the finish letter.", all: "Check the circle at the bend: it means weld all around.", field: "Check the flag: it means weld on site.", tail: "Check the tail."
  };
  function compare(mine, goal) { if (mine.type !== goal.type) return ["type"]; return Object.keys(HINT).filter(function (k) { return (mine[k] || "") !== (goal[k] || ""); }); }

  /* ---- numbered tasks and sets: same number, same content on every device */
  function rng(a) { return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  function shuffle(r, a) { a = a.slice(); for (var i = a.length - 1, j, t; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function rand(r, u, type, more) {
    var V = VAL[u], s = { u: u, type: type, side: pick(r, type === "plug" ? ["arrow", "other"] : ["arrow", "other", "both"]), from: pick(r, type === "fillet" ? ["left", "right"] : ["top", "bottom"]), prep: pick(r, ["left", "right"]) }, k;
    Object.keys(more || {}).forEach(function (k) { s[k] = more[k]; });
    if (type === "fillet") { s.size = pick(r, V.size); s.size2 = s.size; } else if (type === "plug") { s.size = pick(r, V.dia); s.n = pick(r, ["3", "4", "6"]); s.pitch = pick(r, V.ppitch); }
    for (k in more) if (more.hasOwnProperty(k)) s[k] = more[k];
    return s;
  }
  function makeTask(no, u) {
    var r = rng(Math.imul(no, 2654435761) ^ 501), t, s, V = VAL[u]; r();
    t = pick(r, ["fillet", "fillet", "fillet", "v", "v", "bevel", "square", "u", "j", "plug"]); s = rand(r, u, t);
    if (t === "fillet") { var k = pick(r, ["plain", "two", "inter", "inter", "all", "len"]); if (k === "two") { s.side = "both"; s.size2 = pick(r, V.size); } if (k === "inter") { s.len = pick(r, V.len); s.pitch = pick(r, V.pitch); s.stag = r() < 0.5; } if (k === "all") s.all = true; if (k === "len") s.len = pick(r, V.len); }
    if (groove(t)) { s.root = pick(r, [""].concat(V.root)); s.angle = pick(r, ANG[t] || [""]); if (r() < 0.45 && t !== "square") { s.depth = pick(r, V.depth); s.ws = pick(r, V.ws); } else if (r() < 0.4) s.opp = pick(r, ["back", "bar", "barR"]); }
    if (t === "plug" && r() < 0.5) s.fill = pick(r, V.fill);
    if (r() < 0.25) { s.contour = pick(r, ["flush", "flush", "convex"]); if (s.contour === "flush") s.finish = pick(r, ["G", "M", ""]); }
    if (r() < 0.3) s.field = true; if (r() < 0.3) s.tail = pick(r, TAILS);
    return norm(s);
  }

  var LOOK = { fillet: ["bevel", "flareb", "plug"], square: ["plug", "flarev", "seam"], v: ["bevel", "u", "flarev"], bevel: ["v", "fillet", "j", "flareb"], u: ["j", "v", "flarev"], j: ["u", "bevel", "flareb"], plug: ["square", "spot", "back"], flarev: ["v", "u", "flareb"], flareb: ["bevel", "j", "flarev"], spot: ["seam", "plug", "back"], seam: ["spot", "plug", "square"], back: ["surf", "spot", "plug"], surf: ["back", "seam", "spot"] };
  function mk(r, ask, right, wrong, why, pic) {             // right answer + three different wrong ones
    var list = [right]; wrong.forEach(function (w) { if (list.indexOf(w) < 0 && list.length < 4) list.push(w); });
    var c = shuffle(r, list); return { ask: ask, choices: c, answer: c.indexOf(right), why: why, pic: pic };
  }
  function sideQ(r, u, type) {
    var s = norm(rand(r, u, type, type === "fillet" && r() < 0.28 ? { all: true } : {})), tee = type === "fillet", near = s.from === "left" || s.from === "top" ? "A" : "B", far = near === "A" ? "B" : "A";
    var ch = ["Side A only", "Side B only", tee ? "Both sides, but not around the ends" : "Both sides"].concat(tee ? ["All the way around, ends included"] : []), a = s.all ? 3 : s.side === "both" ? 2 : "AB".indexOf(s.side === "arrow" ? near : far);
    return { kind: "side", s: s, ask: "Where does the weld go?", choices: ch, answer: a, pic: draw(s, { bare: true, ab: true }), sol: draw(s), why: s.all ? "The circle at the bend means weld all around: both sides and both ends." : s.side === "both" ? "There is a shape above and a shape below the line, so both sides are welded." : "The arrow touches side " + near + ", so side " + near + " is the arrow side. The shape is " + (s.side === "arrow" ? "below the line, which means the arrow side." : "above the line, which means the other side: " + far + ".") };
  }
  function title(t) { return t === "plug" ? "Plug or slot weld" : TYPES[t].name; }
  function nameQ(r, t) {
    var s = { u: "mm", type: t, side: t === "surf" || r() < 0.6 ? "arrow" : "other", from: "left" };
    var d = r() < 0.5 ? 1 : -1;
    return Object.assign(mk(r, "What type of weld is this?", title(t), shuffle(r, LOOK[t]).map(title), TYPES[t].what, svg(360, 166, "Welding symbol with one weld shape", symbol(s, d > 0 ? 45 : 315, 92, d, [d > 0 ? 78 : 282, 158]), 10)), { kind: "name", key: t });
  }
  var NUM = {
    leg: function (r, u) { var s = norm(rand(r, u, "fillet")); return mk(r, "What does the " + s.size + " on the left mean?", "Each leg of the weld is " + q(s.size, u), ["The weld is " + q(s.size, u) + " long", "The throat of the weld is " + q(s.size, u), "Make " + (u === "in" ? "the welds " + q(s.size, u) + " apart" : s.size + " separate welds")], "The number left of a fillet shape is the leg size. Lengths go on the right. In this layout a throat size is not written as a plain number.", only(s)); },
    gap: function (r, u) { var s = norm(rand(r, u, "fillet", { side: pick(r, ["arrow", "other"]), len: pick(r, VAL[u].len), pitch: pick(r, VAL[u].pitch) })), l = num(s.len), p = num(s.pitch); return mk(r, "How much is left unwelded between one weld and the next?", q(frac(p - l), u), [q(s.pitch, u), q(frac(p + l), u), q(s.len, u), q(frac(p / 2), u), q(frac(p - l / 2), u)], "Pitch is measured centre to centre. " + s.pitch + " minus " + s.len + " leaves " + q(frac(p - l), u) + " between the welds.", only(s)); },
    pitch: function (r, u) { var s = norm(rand(r, u, "fillet", { side: pick(r, ["arrow", "other"]), len: pick(r, VAL[u].len), pitch: pick(r, VAL[u].pitch) })); return mk(r, "What do the two numbers on the right mean?", "Welds " + q(s.len, u) + " long, " + q(s.pitch, u) + " from centre to centre", ["Welds " + q(s.len, u) + " long with " + q(s.pitch, u) + " gaps between them", "Welds " + q(s.pitch, u) + " long, " + q(s.len, u) + " from centre to centre", "Welds " + q(s.len, u) + " to " + q(s.pitch, u) + " long"], "Length comes first, then pitch. Pitch is centre to centre, not the clear gap.", only(s)); },
    face: function (r, u) { var s = norm(rand(r, u, pick(r, ["v", "u"]), { side: pick(r, ["arrow", "other"]), depth: pick(r, VAL[u].depth) })), Th = num(VAL[u].T), d = num(s.depth); return mk(r, "The plate is " + q(VAL[u].T, u) + " thick. How much square edge (root face) is left under the groove?", q(frac(Th - d), u), [q(s.depth, u), q(frac(Th - d / 2), u), q(frac(d / 2), u), q(frac((Th - d) / 2), u), q(VAL[u].T, u)], "The number on the left is the depth of the groove. " + VAL[u].T + " minus " + s.depth + " leaves " + q(frac(Th - d), u) + ".", only(s)); },
    size: function (r, u) { var V = VAL[u], d = pick(r, V.depth.slice(0, 2)), s = norm(rand(r, u, "v", { side: pick(r, ["arrow", "other"]), depth: d, ws: pick(r, V.ws.filter(function (w) { return num(w) > num(d); })) })); return mk(r, "How deep must the finished weld go?", q(s.ws, u), [q(s.depth, u), q(frac(num(s.ws) + num(s.depth)), u), q(frac(num(s.ws) - num(s.depth)), u), q(frac(num(s.depth) / 2), u)], "The number in brackets is the finished weld size. The number without brackets is how deep the groove is cut.", only(s)); },
    root: function (r, u) { var t = pick(r, ["v", "bevel"]), s = norm(rand(r, u, t, { side: pick(r, ["arrow", "other"]), root: pick(r, VAL[u].root), angle: pick(r, ANG[t]) })); return mk(r, "What does the " + s.root + " inside the shape mean?", "Leave a " + q(s.root, u) + " gap between the plates", ["Cut the groove " + q(s.root, u) + " deep", "Leave a " + q(s.root, u) + " square edge at the root", "Build the weld up " + q(s.root, u) + " above the plate"], "The number inside a groove shape is the root opening: the gap between the plates before welding.", only(s)); },
    angle: function (r, u) { var s = norm(rand(r, u, "v", { side: pick(r, ["arrow", "other"]), angle: pick(r, ["60", "90"]) })), a = +s.angle; return mk(r, "Both plates are bevelled equally. What bevel does each plate get?", a / 2 + "\u00b0", [a + "\u00b0", a * 2 + "\u00b0", (90 - a / 2 === a / 2 ? 30 : 90 - a / 2) + "\u00b0", "15\u00b0"], "The angle on a V-groove is the whole groove, both plates together. Half of " + a + "\u00b0 is " + a / 2 + "\u00b0 each.", only(s)); },
    fill: function (r, u) { var s = norm(rand(r, u, "plug", { fill: pick(r, VAL[u].fill), n: "" , pitch: "" })); return mk(r, "What does the " + s.fill + " inside the rectangle mean?", "Fill the hole " + q(s.fill, u) + " deep", ["Stop " + q(s.fill, u) + " below the top of the hole", "Make the hole " + q(s.fill, u) + " wide", "Space the holes " + q(s.fill, u) + " apart"], "A number inside the rectangle is the depth of filling. An empty rectangle means fill the hole completely.", only(s)); },
    two: function (r, u) { var V = VAL[u], z = shuffle(r, V.size), s = norm(rand(r, u, "fillet", { side: "both", size: z[0], size2: z[1] })); return mk(r, "How big is the weld on the side the arrow does NOT touch?", q(z[1], u), [q(z[0], u), q(frac(num(z[0]) + num(z[1])), u), q(z[2], u), q(z[3], u)], "Above the line is the other side. The number there is " + z[1] + ".", only(s)); }
  };
  var SUP = {
    field: [{ field: true }, "What does the flag mean?", "Weld it on site, not in the shop", ["Weld all the way around", "This weld must be inspected", "Weld this joint first"], "A flag where the arrow meets the line is a field weld: it is made on site. Which way the flag points does not change that."],
    all: [{ all: true }, "What does the circle at the bend mean?", "Weld all the way around the joint", ["Make a round spot weld", "Weld it on site, not in the shop", "Grind the weld smooth"], "A circle where the arrow meets the line means weld all around."],
    flat: [{ contour: "flush", finish: "G" }, "What do the short line and the G mean?", "Make the face flat by grinding", ["Gouge the root before welding", "Use gas-shielded welding", "Weld with a gap"], "The line next to the shape is the contour: flat. G is the finish method: grinding."],
    convex: [{ contour: "convex" }, "What does the curved line next to the triangle mean?", "Leave the weld face raised (convex)", ["Weld all the way around", "Make the weld face hollow (concave)", "Follow a curved joint"], "The curve bulges away from the shape, so the face is convex."],
    typ: [{ tail: "TYP" }, "What does TYP in the tail mean?", "The same weld applies at the similar joints", ["Use the shop's usual size", "Tack weld only", "The size that applies everywhere on the drawing"], "TYP is short for typical."],
    proc: [{ tail: "FCAW" }, "What does the tail tell you here?", "The welding process to use", ["The type of joint", "The welder's qualification number", "The order of the welds"], "The tail holds extra information. FCAW is flux-cored arc welding."],
    stag: [{ side: "both", stag: true, pitch: 1 }, "The two triangles are offset. What does that mean?", "The welds on one side sit between the welds on the other", ["The welds on both sides are directly opposite each other", "One side is welded on a later day", "The two sides have different leg sizes"], "Offset shapes mean staggered welds. Shapes in line mean the welds are opposite each other."]
  };
  var SUPG = {
    barR: [{ opp: "barR", side: "arrow" }, "What does the rectangle with an R mean?", "Use backing, and remove it after welding", ["Put a plug weld on the root side", "Use backing, and leave it in place", "Repair the root after welding"], "A rectangle opposite a groove shape is backing. R means remove it after welding."],
    bar: [{ opp: "bar", side: "arrow" }, "There is a rectangle on the opposite side from the V. What is it?", "Backing behind the root", ["A plug weld", "A second square groove", "A slot cut in the plate"], "A rectangle opposite a groove shape is backing. With no groove shape on the other side it would be a plug or slot weld."],
    brk: [{ side: "arrow" }, "Why does the arrow have a break in it?", "It points at the one plate that gets bevelled", ["It means weld both sides", "It means the weld is made on site", "It means the joint is longer than drawn"], "On bevel and J grooves only one plate is prepared. The last part of the broken arrow points at it."]
  };
  function supQ(r, u, k) {
    var g = SUPG[k], d = g || SUP[k], s = rand(r, u, k === "brk" ? "bevel" : g ? "v" : "fillet", d[0]);
    if (k === "stag") { s.len = pick(r, VAL[u].len); s.pitch = pick(r, VAL[u].pitch); }
    s = norm(s); return Object.assign(mk(r, d[1], d[2], d[3], d[4], only(s)), { kind: "sup", key: k });
  }
  function matchQ(r, u, t) {
    var s = norm(rand(r, u, t, t === "fillet" && r() < 0.5 ? { side: pick(r, ["arrow", "other"]), len: pick(r, VAL[u].len), pitch: pick(r, VAL[u].pitch) } : t === "fillet" ? {} : { side: pick(r, ["arrow", "other", "both"]) })), V = VAL[u], alt = [], c, list = [s], key = [JSON.stringify(s)], flip = { arrow: "other", other: "arrow", both: "arrow" };
    alt.push({ side: flip[s.side] });
    if (s.pitch) { alt.push({ len: "", pitch: "" }, { side: "both" }, { size: pick(r, V.size) }); }
    else if (t === "fillet") alt.push({ side: s.side === "both" ? "other" : "both" }, { all: true }, { size: pick(r, V.size.filter(function (v) { return v !== s.size; })) });
    else alt.push({ type: t === "v" ? "bevel" : "v" }, { type: t === "bevel" ? "j" : "u" }, { side: s.side === "both" ? "other" : "both" });
    alt.forEach(function (a) { c = norm(Object.assign({}, s, a, a.size ? { size2: a.size } : {})); if (list.length < 4 && key.indexOf(JSON.stringify(c)) < 0) { key.push(JSON.stringify(c)); list.push(c); } });
    list = shuffle(r, list);
    return { kind: "match", s: s, ask: "This is the finished weld. Which symbol asks for it?", pics: list.map(function (k) { return only(k, "Symbol: " + words(k), heads(s), true); }), specs: list, choices: list.map(function (k, i) { return "Symbol " + "ABCD"[i]; }), answer: list.indexOf(s), pic: draw(s, { blank: true, nolab: true }) + (t === "fillet" ? plan(s, { nolab: true }) : ""), why: words(s) + " The arrow touches the " + { left: "left side", right: "right side", top: "top", bottom: "underside" }[s.from] + ", so that is the arrow side." + (s.side === "arrow" ? " The weld is there, so the shape goes below the line." : s.side === "other" ? " The weld is on the opposite side, so the shape goes above the line." : " Both sides are welded, so there is a shape above and below the line." + (t === "fillet" ? " The ends are bare, so there is no circle at the bend." : "")) };
  }
  function makeSet(no, u) {
    var r = rng(Math.imul(no, 2654435761) ^ 9001), o = [], n; r();
    o.push(sideQ(r, u, "fillet"), sideQ(r, u, pick(r, ["v", "bevel", "square", "u"])));
    shuffle(r, Object.keys(LOOK)).slice(0, 2).forEach(function (t) { o.push(nameQ(r, t)); });
    shuffle(r, Object.keys(NUM)).slice(0, 3).forEach(function (k) { n = NUM[k](r, u); n.kind = "num"; n.key = k; o.push(n); });
    o.push(supQ(r, u, pick(r, Object.keys(SUP).concat(Object.keys(SUPG)))));
    o.push(matchQ(r, u, "fillet"), matchQ(r, u, pick(r, ["v", "bevel"])));
    return shuffle(r, o);
  }

  var api = { TYPES: TYPES, VAL: VAL, norm: norm, draw: draw, only: only, plan: plan, read: read, words: words, fields: fields, compare: compare, makeTask: makeTask, makeSet: makeSet, chartPic: chartPic, supPic: supPic, isoPic: isoPic, num: num, HINT: HINT };
  root.WeldSym = api;
  if (typeof module !== "undefined") module.exports = api;
  if (typeof document === "undefined") return;

  document.addEventListener("DOMContentLoaded", function () {
    var app = document.getElementById("ws-app");
    if (!app) return;
    var $ = function (i) { return document.getElementById("ws-" + i); };
    var arg = function (k) { var m = location.search.match(new RegExp("[?&]" + k + "=([^&#]*)")); return m ? decodeURIComponent(m[1]) : ""; };
    var lim = function (v) { return Math.min(9999, Math.max(1, parseInt(v, 10) || 1)); }, any = function () { return 1 + Math.floor(Math.random() * 999); };
    var KEYS = ["type", "side", "from", "size", "size2", "len", "pitch", "stag", "depth", "ws", "root", "angle", "prep", "opp", "fill", "n", "contour", "finish", "all", "field", "tail"];
    var mode = arg("set") ? "practice" : arg("task") ? "write" : ["build", "write", "practice"].indexOf(arg("mode")) >= 0 ? arg("mode") : "build", u = arg("u") === "in" ? "in" : "mm";
    var s = {}, mine, goal, taskNo = lim(arg("task") || any()), solved, setNo = lim(arg("set") || any()), set, at, score, done, started = false;
    function ga(name, p) { try { if (typeof root.gtag === "function") root.gtag("event", name, { placement: p, trade: "multi" }); } catch (e) { /* never break the page */ } }
    function used() { if (!started) { started = true; ga("sim_start", mode); } }
    KEYS.forEach(function (k) { s[k] = arg(k); }); s.u = u;
    s = norm(s.type ? s : { u: u, type: "fillet", side: "arrow", size: u === "in" ? "1/4" : "6", from: "left" });
    function newTask(k) { taskNo = k; goal = makeTask(k, u); mine = norm({ u: u, type: "", from: goal.from }); solved = false; $("wfb").innerHTML = ""; }
    function newSet(k) { setNo = k; set = makeSet(k, u); at = 0; score = 0; done = false; }
    function controls(sp, free) {
      return fields(sp, free).map(function (f) {
        var v = sp[f[0]] === true ? "1" : sp[f[0]] || "";
        return '<label class="ws-f"><span>' + f[1] + '</span><select data-k="' + f[0] + '">' + f[2].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>";
      }).join("");
    }
    function list(sp) { return '<dl class="ws-read">' + read(sp).map(function (k) { return "<div><dt>" + k[0] + "</dt><dd>" + k[1] + "</dd></div>"; }).join("") + "</dl>"; }
    function paint() {
      var it;
      app.setAttribute("data-mode", mode);
      [].forEach.call(app.querySelectorAll("[data-mode-btn]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode-btn") === mode)); });
      [].forEach.call(app.querySelectorAll("[data-u]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-u") === u)); });
      ["build", "write", "practice"].forEach(function (k) { $(k).hidden = k !== mode; });
      if (mode === "build") { $("fig").innerHTML = draw(s); $("plan").innerHTML = plan(s); $("ctl").innerHTML = controls(s, true); $("say").textContent = words(s); $("list").innerHTML = list(s); }
      else if (mode === "write") {
        $("fig").innerHTML = solved ? draw(goal) : draw(goal, { bare: true, nolab: false, symbolOf: mine, label: "The joint with your symbol so far" });
        $("plan").innerHTML = solved ? plan(goal) : "";
        $("tno").textContent = "Task " + taskNo; $("goal").textContent = words(goal); $("wctl").innerHTML = controls(mine, false); $("tset").value = taskNo; $("check").hidden = $("show").hidden = solved; $("tnext").hidden = !solved;
      } else {
        it = set[at]; $("fig").innerHTML = done && it.sol ? it.sol : it.pic; $("plan").innerHTML = "";
        $("count").textContent = "Set " + setNo + ", question " + (at + 1) + " of 10. Score " + score + "."; $("ask").textContent = it.ask; $("setno").value = setNo; $("next").hidden = !done;
        $("choices").className = it.pics ? "ws-pics" : "";
        $("choices").innerHTML = it.choices.map(function (c, i) { return '<button type="button" class="sw-choice" data-pick="' + i + '"' + (done ? " disabled" : "") + (done && i === it.answer ? ' data-right="1"' : "") + ">" + c + (it.pics ? it.pics[i] : "") + "</button>"; }).join("");
        if (!done) $("fb").innerHTML = "";
      }
    }
    function say(el, ok, h, more) { $(el).innerHTML = '<p class="' + (ok ? "ms-ok" : "ms-no") + '">' + h + "</p>" + (more || ""); }
    function change(e) {
      var k = e.target.getAttribute("data-k"), sp = mode === "build" ? s : mine, box = mode === "build" ? "ctl" : "wctl", t, n;
      if (!k) return;
      used(); t = Object.assign({}, sp); t[k] = e.target.value; if (k === "type") t.from = mode === "build" ? "" : goal.from; if (k === "size" && t.size2 === sp.size) t.size2 = t.size; if (k === "all" && !t.all) t.side = "arrow";
      t = norm(t); if (mode === "build") s = t; else { mine = t; $("wfb").innerHTML = ""; }
      paint(); n = $(box).querySelector('[data-k="' + k + '"]'); if (n) n.focus({ preventScroll: true });
    }
    $("modes").addEventListener("click", function (e) { var k = e.target.getAttribute("data-mode-btn"); if (!k || k === mode) return; mode = k; used(); ga("mode_change", mode); paint(); });
    $("units").addEventListener("click", function (e) { var k = e.target.getAttribute("data-u"), V, W, t; if (!k || k === u) return; used(); V = VAL[u]; W = VAL[k]; t = Object.assign({}, s, { u: k }); // keep the same place in the list of sizes
      [["size", s.type === "plug" ? "dia" : "size"], ["size2", "size"], ["len", "len"], ["pitch", s.type === "plug" ? "ppitch" : "pitch"], ["depth", "depth"], ["ws", "ws"], ["root", "root"], ["fill", "fill"]].forEach(function (p) { if (t[p[0]]) t[p[0]] = W[p[1]][Math.min(W[p[1]].length - 1, V[p[1]].indexOf(t[p[0]]))]; });
      u = k; s = norm(t); newTask(taskNo); newSet(setNo); paint(); });
    $("ctl").addEventListener("change", change); $("wctl").addEventListener("change", change);
    $("check").addEventListener("click", function () {
      var bad = compare(mine, goal); used();
      if (!bad.length) { solved = true; paint(); say("wfb", true, "Correct. Your symbol asks for exactly this weld.", list(goal)); ga("practice_finished", "write"); $("tnext").focus({ preventScroll: true }); }
      else say("wfb", false, mine.type ? "Not yet. " + (bad.length === 1 ? "One thing" : bad.length + " things") + " to fix:" : "Choose a weld type first.", mine.type ? '<ul class="sw-notes">' + bad.map(function (k) { return "<li>" + HINT[k] + "</li>"; }).join("") + "</ul>" : "");
    });
    $("show").addEventListener("click", function () { used(); mine = goal; solved = true; paint(); say("wfb", false, "This is the symbol:", list(goal)); });
    $("tnext").addEventListener("click", function () { newTask(taskNo % 9999 + 1); paint(); });
    $("tload").addEventListener("click", function () { used(); newTask(lim($("tset").value)); paint(); });
    $("choices").addEventListener("click", function (e) {
      var b = e.target.closest("[data-pick]"), it = set[at], k, ok;
      if (!b || done) return;
      k = +b.getAttribute("data-pick"); used(); done = true; ok = k === it.answer; if (ok) score++;
      paint(); say("fb", ok, ok ? "Correct." : "Not this time. The answer is: " + it.choices[it.answer] + ".", "<p>" + it.why + "</p>" + (at === 9 ? '<p class="ms-final">Set ' + setNo + " finished: " + score + " of 10.</p>" : ""));
      $("next").textContent = at < 9 ? "Next question" : "Start a new set"; if (at === 9) ga("practice_finished", "set"); $("next").focus({ preventScroll: true });
    });
    $("next").addEventListener("click", function () { if (at < 9) { at++; done = false; } else newSet(setNo % 9999 + 1); paint(); });
    $("load").addEventListener("click", function () { used(); newSet(lim($("setno").value)); paint(); });
    function link() {
      var c = document.querySelector("link[rel=canonical]").href, a = u === "in" ? "&u=in" : "";
      return c + (mode === "practice" ? "?set=" + setNo + a : mode === "write" ? "?task=" + taskNo + a : "?" + KEYS.filter(function (k) { return s[k]; }).map(function (k) { return k + "=" + (s[k] === true ? 1 : encodeURIComponent(s[k])); }).join("&") + a);
    }
    $("link").addEventListener("click", function () {
      var b = this, box = $("url");
      box.hidden = false; box.value = link(); box.focus(); box.select();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(function () { b.textContent = "Link copied"; setTimeout(function () { b.textContent = "Copy link to this"; }, 2500); }, function () { /* the link stays selected */ });
    });
    $("save").addEventListener("click", function () {
      var im = new Image(), src = only(s).replace("<svg ", '<svg width="1080" height="498" ');
      used(); ga("file_save", "symbol");
      im.onload = function () { var c = document.createElement("canvas"), g, a = document.createElement("a"); c.width = 1080; c.height = 498; g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 1080, 498); g.drawImage(im, 0, 0, 1080, 498); a.href = c.toDataURL("image/png"); a.download = "welding-symbol.png"; document.body.appendChild(a); a.click(); a.remove(); };
      im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src);
    });
    function sheet(html) { var was = document.getElementById("ms-sheet"), d = document.createElement("div"); if (was) was.remove(); used(); d.id = "ms-sheet"; d.innerHTML = html; document.body.appendChild(d); document.body.classList.add("ms-printing"); window.print(); }
    $("print").addEventListener("click", function () {
      sheet("<h1>Welding symbols: set " + setNo + '</h1><p>Name: ______________________ Date: ____________</p><p>AWS A2.4 layout. Sizes in ' + (u === "in" ? "inches" : "millimetres") + '.</p><div class="ms-grid ws-grid">' +
        set.map(function (it, i) { return '<div class="ms-item"><p><b>' + (i + 1) + ".</b> " + it.ask + "</p>" + it.pic + '<ol type="A" class="sw-abc' + (it.pics ? " ws-abcp" : "") + '">' + it.choices.map(function (c, k) { return "<li>" + (it.pics ? it.pics[k] : c) + "</li>"; }).join("") + "</ol></div>"; }).join("") +
        '</div><div class="ms-key"><h2>Answer key: welding symbols, set ' + setNo + "</h2><ol>" + set.map(function (it) { return "<li>" + "ABCD"[it.answer] + ". " + (it.pics ? "" : it.choices[it.answer] + ". ") + it.why + "</li>"; }).join("") + "</ol><p>" + link() + "</p></div>");
    });
    var ch = document.getElementById("ws-chartbtn");
    if (ch) ch.addEventListener("click", function () { ga("file_save", "chart"); sheet('<h1>Welding symbols chart</h1><p>AWS A2.4 layout. Below the line = arrow side. Above the line = other side.</p><div class="ws-chart">' + document.getElementById("ws-chart1").innerHTML + "</div><h2>Extra marks</h2><div class=\"ws-chart\">" + document.getElementById("ws-chart2").innerHTML + "</div><p>" + document.querySelector("link[rel=canonical]").href + "</p>"); });
    window.addEventListener("afterprint", function () { document.body.classList.remove("ms-printing"); });
    newTask(taskNo); newSet(setNo); paint(); app.setAttribute("data-ready", "1");
  });
})(typeof window !== "undefined" ? window : globalThis);
