/* 3-way and 4-way switch wiring: see it work, wire it, find the fault, practice sets (public 2027-01-01).
   The circuit is solved from what is connected to what, never from a stored answer. Every layout is a chain of
   boxes joined by cables, drawn top to bottom. Draws SVG, stores nothing, sends only GA4 counts
   (sim_start, mode_change, practice_finished with placement and trade). */
(function (root) {
  "use strict";
  /* lanes: N neutral, H hot feed, 1 and 2 travellers, S switched wire going on to the light, R switched wire coming back to it */
  var X = { N: 30, R: 100, "1": 140, H: 180, S: 180, "2": 220 };
  var COL = { b: ["black", "#15181c"], r: ["red", "#c62828"], u: ["blue", "#1e5bb8"], w: ["white", "#ffffff"], m: ["white*", "#ffffff"] };
  var LAY = {
    "power-at-switch": { name: "Power at the switch", boxes: ["S1", "S2", "L"], cab: ["H:b N:w", "1:b 2:r N:w", "S:b N:w"] },
    "power-at-light": { name: "Power at the light", boxes: ["L", "S1", "S2"], cab: ["H:b N:w", "H:b R:r N:w", "1:b 2:u R:r N:w"], old: ["H:b N:w", "H:m R:b", "1:m 2:r R:b"] },
    "light-in-middle": { name: "Light in the middle", boxes: ["S1", "L", "S2"], cab: ["H:b N:w", "1:b 2:r N:w", "1:b 2:r R:u N:w"], old: ["H:b N:w", "1:b 2:r N:w", "1:m 2:r R:b"] },
    "two-lights": { name: "Two lights", boxes: ["S1", "S2", "L", "L2"], cab: ["H:b N:w", "1:b 2:r N:w", "S:b N:w", "S:b N:w"] },
    "4-way": { name: "4-way (3 switches)", boxes: ["S1", "F", "S2", "L"], cab: ["H:b N:w", "1:b 2:r N:w", "1:b 2:r N:w", "S:b N:w"] }
  };
  var NAME = { P: "the panel", S1: "switch 1", S2: "switch 2", F: "the 4-way switch", L: "the light", L2: "light 2" };
  var TITLE = { S1: "Switch 1", S2: "Switch 2", F: "4-way", L: "Light", L2: "Light 2" };
  var SCREW = { C: "Common (dark screw)", A: "Traveller, left brass screw", B: "Traveller, right brass screw" };
  var SCREW4 = { A: "Pair 1, left", B: "Pair 1, right", P: "Pair 2, left", Q: "Pair 2, right" };

  /* ---- build a layout: conductor ends, which screw each belongs on, what is joined in each box */
  function build(id, old) {
    var L = LAY[id], cab = (old && L.old ? L.old : L.cab).map(function (s) { return s.split(" ").map(function (c) { return { lane: c[0], col: c[2] }; }); });
    var m = { id: id, old: !!(old && L.old), boxes: L.boxes, cab: cab, ends: {}, right: {}, free: {}, sw: L.boxes.filter(function (b) { return "S1S2F".indexOf(b) >= 0; }) };
    L.boxes.forEach(function (b, i) {
      var e = {}, r = {};
      cab[i].forEach(function (c) { e["u" + c.lane] = { col: c.col, lane: c.lane, side: "u", to: i ? L.boxes[i - 1] : "P" }; });
      (cab[i + 1] || []).forEach(function (c) { e["d" + c.lane] = { col: c.col, lane: c.lane, side: "d", to: L.boxes[i + 1] }; });
      if (b === "S1") r = { C: "uH", A: "d1", B: "d2" };
      if (b === "S2") r = { C: e.uR ? "uR" : "dS", A: "u1", B: "u2" };
      if (b === "F") r = { A: "u1", B: "u2", P: "d1", Q: "d2" };
      m.ends[b] = e; m.right[b] = r;
      m.free[b] = Object.keys(r).map(function (k) { return r[k]; }).sort();
    });
    return m;
  }
  function wiring(m) { var w = {}; m.sw.forEach(function (b) { w[b] = {}; Object.keys(m.right[b]).forEach(function (k) { w[b][k] = m.right[b][k]; }); }); return w; }
  function endName(m, b, e) { var c = m.ends[b][e]; return (c.col === "m" ? "White marked black" : COL[c.col][0].charAt(0).toUpperCase() + COL[c.col][0].slice(1)) + (c.side === "u" ? ", from " : ", to ") + (c.to === "L" && m.boxes.indexOf("L2") < 0 ? "the light" : NAME[c.to]); }

  /* ---- solve: w wiring, pos handle positions (0 or 1 per switch), f fault */
  function solve(m, w, pos, f) {
    f = f || {};
    var par = {};
    function find(a) { if (par[a] === undefined) par[a] = a; while (par[a] !== a) a = par[a]; return a; }
    function join(a, b) { par[find(a)] = find(b); }
    m.cab.forEach(function (c, i) {
      c.forEach(function (k) {
        if (f.type === "open" && f.cable === i && f.lane === k.lane) return;
        join(i ? m.boxes[i - 1] + ".d" + k.lane : "P." + k.lane, m.boxes[i] + ".u" + k.lane);
      });
    });
    m.boxes.forEach(function (b) {
      var e = m.ends[b], sw = m.sw.indexOf(b), p;
      Object.keys(e).forEach(function (k) { var o = "d" + k.slice(1); if (k[0] === "u" && e[o] && m.free[b].indexOf(k) < 0 && m.free[b].indexOf(o) < 0) join(b + "." + k, b + "." + o); });
      if (sw >= 0) {
        Object.keys(w[b]).forEach(function (t) { if (w[b][t]) join(b + "." + t, b + "." + w[b][t]); });
        p = f.type === "stuck" && f.box === b ? f.at : pos[sw];
        if (b === "F") { join("F.A", p ? "F.Q" : "F.P"); join("F.B", p ? "F.P" : "F.Q"); } else join(b + ".C", b + (p ? ".B" : ".A"));
      } else { join(b + ".hot", b + (e.uS ? ".uS" : ".dR")); join(b + ".neu", b + ".uN"); }
    });
    var h = find("P.H"), n = find("P.N"), on = m.boxes.filter(function (b) { return b[0] === "L" && f.type !== "lamp" && find(b + ".hot") === h && find(b + ".neu") === n; });
    return { live: function (a) { return find(a) === h; }, on: on.length > 0, lamps: on };
  }
  function combos(k) { var o = [], i, j, r; for (i = 0; i < 1 << k; i++) { r = []; for (j = 0; j < k; j++) r.push(i >> (k - 1 - j) & 1); o.push(r); } return o; }
  function table(m, w, f) { return combos(m.sw.length).map(function (p) { return { pos: p, on: solve(m, w, p, f).on }; }); }
  function flip(p, i) { var q = p.slice(); q[i] = 1 - q[i]; return q; }
  function judge(m, w, f) {
    var t = table(m, w, f), on = function (p) { return solve(m, w, p, f).on; }, n = t.filter(function (r) { return r.on; }).length;
    var moves = m.sw.map(function (b, i) { return t.filter(function (r) { return on(flip(r.pos, i)) !== r.on; }).length; });
    return { table: t, ok: moves.every(function (k) { return k === t.length; }), on: n, dead: m.sw.filter(function (b, i) { return !moves[i]; }) };
  }
  function symptom(m, j) {
    if (j.ok) return "Every switch turns the light on and off, whatever the others are doing. That is correct 3-way switching.";
    if (!j.on) return "The light never comes on.";
    if (j.on === j.table.length) return "The light never goes off.";
    if (j.dead.length) return TITLE[j.dead[0]] + (j.dead[0] === "F" ? " switch" : "") + " does nothing.";
    return "The light comes on in only " + j.on + " of the " + j.table.length + " switch combinations, so a switch seems to work only when another one is in the right position.";
  }
  /* what is wrong with a wiring, box by box */
  function notes(m, w) {
    var o = [];
    m.sw.forEach(function (b) {
      var r = m.right[b], c = w[b], miss = Object.keys(r).filter(function (k) { return !c[k]; }), pair = function (a, d) { return [c[a], c[d]].sort().join(); };
      if (miss.length) { o.push(TITLE[b] + ": " + miss.length + (miss.length > 1 ? " screws have" : " screw has") + " no wire yet."); return; }
      if (b === "F") { if (pair("A", "B") !== "u1,u2" && pair("A", "B") !== "d1,d2") o.push("4-way: both travellers from one cable must be on the same pair of screws."); }
      else if (c.C !== r.C) o.push(TITLE[b] + ": " + (b === "S1" ? "the wire that is always live" : "the wire that goes to the light") + " belongs on the common screw. It is on a brass screw now.");
    });
    return o;
  }

  /* ---- drawing */
  function T(x, y, s, z, c, a) { return '<text x="' + x + '" y="' + y + '" font-size="' + z + '" fill="' + (c || "#14202e") + '" text-anchor="' + (a || "middle") + '" font-weight="700">' + s + "</text>"; }
  function wire(d, col, live, tag) {
    var s = '<g fill="none" stroke-linejoin="round" stroke-linecap="butt"' + (tag ? ' data-w="' + tag + '"' : "") + ">" + (live ? '<path class="sw-live" d="' + d + '" stroke="#ffb300" stroke-width="13" stroke-opacity=".62"/>' : "");
    if (col === "w" || col === "m") s += '<path d="' + d + '" stroke="#55606e" stroke-width="6"/><path d="' + d + '" stroke="#fff" stroke-width="3.6"/>' + (col === "m" ? '<path d="' + d + '" stroke="#15181c" stroke-width="6" stroke-dasharray="5 9"/>' : "");
    else s += '<path d="' + d + '" stroke="' + COL[col][1] + '" stroke-width="5"/>';
    return s + "</g>";
  }
  var PH = 34, CH = 32, BH = 100;
  function topOf(i) { return PH + CH + i * (BH + CH); }
  function termXY(b, t, y) {
    var up = { S1: { C: 180 }, S2: { A: 140, B: 220 }, F: { A: 140, B: 220 } }[b], dn = { S1: { A: 140, B: 220 }, S2: { C: 180 }, F: { P: 140, Q: 220 } }[b];
    return up[t] ? [up[t], y + 27, "u"] : [dn[t], y + 73, "d"];
  }
  function lead(b, e, t, y, n) {
    var x = X[e.lane], q = termXY(b, t, y), o = n * 7, yy = e.side === "u" ? y : y + BH;
    if (e.side === q[2]) return "M" + x + " " + yy + " L" + q[0] + " " + q[1];
    if (e.lane === "R") return "M100 " + y + " V" + (y + 89) + " H" + q[0] + " V" + q[1];
    if (e.side === "u") return "M" + x + " " + y + " L" + (249 + o) + " " + (y + 13) + " V" + (y + 87) + " L" + q[0] + " " + q[1];
    return "M" + x + " " + yy + " L" + (113 - o) + " " + (y + 87) + " V" + (y + 13) + " L" + q[0] + " " + q[1];
  }
  /* o: pos, w, fault, live (show what is live), lamp (show the lamp state), cover (hide the inside of the switches),
     blank (box whose leads are left off), volts (list of test points), tap (interactive) */
  function draw(m, o) {
    var w = o.w || wiring(m), s = solve(m, w, o.pos, o.fault), H = topOf(m.boxes.length) - CH + 6, b = "", f = o.fault || {}, top = "";
    var L = function (a) { return !!o.live && s.live(a); };
    b += '<rect x="10" y="2" width="340" height="' + (PH - 2) + '" rx="6" fill="#dfe6ee" stroke="#5b6b7c"/>' + T(344, 23, "Panel (120 V)", 13, "#14202e", "end") + T(30, 16, "N", 11) + T(180, 16, "hot", 11);
    m.cab.forEach(function (c, i) {
      var y0 = i ? topOf(i) - CH : PH - 12, y1 = topOf(i), xs = c.map(function (k) { return X[k.lane]; }), lo = Math.min.apply(0, xs) - 12, hi = Math.max.apply(0, xs) + 12;
      b += '<rect x="' + lo + '" y="' + (i ? y0 + 2 : PH + 2) + '" width="' + (hi - lo) + '" height="' + (CH - 4) + '" rx="8" fill="#e9e4d4"/>';
      c.forEach(function (k) {
        var x = X[k.lane], from = (i ? m.boxes[i - 1] + ".d" : "P.") + k.lane, to = m.boxes[i] + ".u" + k.lane, cut = f.type === "open" && f.cable === i && f.lane === k.lane && !o.cover;
        if (cut) b += wire("M" + x + " " + y0 + " V" + (y0 + 9), k.col, L(from)) + wire("M" + x + " " + (y1 - 9) + " V" + y1, k.col, L(to)) + T(x, y0 + 21, "✕", 14, "#b3261e");
        else b += wire("M" + x + " " + y0 + " V" + y1, k.col, L(to), i + k.lane);
        if (!cut) top += T(x + 6, (i ? y0 : PH) + 21, COL[k.col][0], 11, "#14202e", "start");
      });
    });
    m.boxes.forEach(function (bx, i) {
      var y = topOf(i), e = m.ends[bx], sw = m.sw.indexOf(bx), ks = Object.keys(e), nu = 0, nd = 0, on = s.lamps.indexOf(bx) >= 0, hx = e.uS ? 180 : 100, cx, r, p;
      var g = '<rect x="10" y="' + y + '" width="340" height="' + BH + '" rx="8" fill="#f7f9fb" stroke="#5b6b7c" stroke-width="1.5"/>', joins = "";
      ks.forEach(function (k) {
        var lane = k.slice(1), d = "d" + lane, x = X[lane];
        if (m.free[bx].indexOf(k) >= 0) return;
        if (sw < 0 && (lane === "N" || lane === "S" || lane === "R")) return;
        if (k[0] === "u" && e[d]) {
          if (e[k].col === e[d].col) g += wire("M" + x + " " + y + " V" + (y + BH), e[k].col, L(bx + "." + k));
          else g += wire("M" + x + " " + y + " V" + (y + 50), e[k].col, L(bx + "." + k)) + wire("M" + x + " " + (y + 50) + " V" + (y + BH), e[d].col, L(bx + "." + k));
          joins += '<path d="M' + (x - 7) + " " + (y + 57) + " l3 -15 h8 l3 15 z\" fill=\"#e07b1f\" stroke=\"#8a4508\"/>";
        } else if (k[0] === "u") { g += wire("M" + x + " " + y + " V" + (y + 42), e[k].col, L(bx + "." + k)); joins += '<path d="M' + (x - 7) + " " + (y + 38) + " h14 l-3 15 h-8 z\" fill=\"#e07b1f\" stroke=\"#8a4508\"/>"; }
      });
      g += joins;
      if (sw < 0) {
        g += wire("M30 " + y + " V" + (e.dN ? y + BH : y + 50), "w", false);
        cx = (30 + hx) / 2; r = hx === 180 ? 21 : 17;
        if (e.uS) g += wire("M180 " + y + " V" + (e.dS ? y + BH : y + 52), "b", L(bx + ".hot")); else g += wire("M100 " + (y + BH) + " V" + (y + 48), e.dR.col, L(bx + ".hot"));
        g += wire("M30 " + (y + 50) + " H" + (cx - r), "w", false) + wire("M" + hx + " " + (y + 50) + " H" + (cx + r), e.uS ? "b" : e.dR.col, L(bx + ".hot"));
        if (o.lamp && on) g += '<circle cx="' + cx + '" cy="' + (y + 50) + '" r="' + (r + 9) + '" fill="#ffe27a" opacity=".75"/>';
        g += '<circle class="sw-lamp" data-on="' + (o.lamp ? +on : "") + '" cx="' + cx + '" cy="' + (y + 50) + '" r="' + r + '" fill="' + (o.lamp && on ? "#ffd21f" : "#fff") + '" stroke="#14202e" stroke-width="2"/>';
        p = r * 0.7; g += '<path d="M' + (cx - p) + " " + (y + 50 - p) + " l" + 2 * p + " " + 2 * p + " M" + (cx + p) + " " + (y + 50 - p) + " l" + -2 * p + " " + 2 * p + '" stroke="#14202e" stroke-width="1.6"/>';
        if (e.dN) g += '<circle cx="30" cy="' + (y + 50) + '" r="5" fill="#55606e"/>';
        if (e.dS) g += '<circle cx="180" cy="' + (y + 50) + '" r="5" fill="#15181c"/>';
        g += T(344, y + 20, TITLE[bx], 14, "#14202e", "end") + (o.lamp ? T(344, y + 56, on ? "ON" : "OFF", 20, on ? "#8a5a00" : "#55606e", "end") : "");
      } else {
        if (!o.cover && o.blank !== bx) Object.keys(w[bx]).forEach(function (t) {
          var k = w[bx][t], q;
          if (!k) return;
          q = termXY(bx, t, y)[2];
          g += wire(lead(bx, e[k], t, y, e[k].side === q ? 0 : e[k].side === "u" ? nu++ : nd++), e[k].col, L(bx + "." + k));
        });
        m.free[bx].forEach(function (k) {
          var used = Object.keys(w[bx]).some(function (t) { return w[bx][t] === k; }), x = X[k[1]], yy = k[0] === "u" ? y : y + BH;
          if (o.cover || o.blank === bx || !used) g += wire("M" + x + " " + yy + " V" + (k[0] === "u" ? y + 10 : y + BH - 10), e[k].col, !o.cover && L(bx + "." + k));
        });
        g += '<rect x="122" y="' + (y + 27) + '" width="116" height="46" rx="5" fill="' + (o.cover ? "#8d99a6" : "#fff") + '" stroke="#14202e" stroke-width="1.5"/>';
        if (o.blank === bx) g += T(180, y + 54, "which wire?", 13);
        else if (!o.cover) {
          p = f.type === "stuck" && f.box === bx ? f.at : o.pos[sw];
          (bx === "F" ? [["A", p ? "Q" : "P"], ["B", p ? "P" : "Q"]] : [["C", p ? "B" : "A"]]).forEach(function (z) {
            var a = termXY(bx, z[0], y), c = termXY(bx, z[1], y), d = "M" + a[0] + " " + a[1] + " L" + c[0] + " " + c[1];
            g += (L(bx + "." + z[0]) ? '<path d="' + d + '" stroke="#ffb300" stroke-width="13" stroke-opacity=".62"/>' : "") + '<path class="sw-blade" d="' + d + '" stroke="#3a4754" stroke-width="5"/>';
          });
        } else g += T(180, y + 54, bx === "F" ? "4-way" : "3-way", 13, "#fff");
        if (o.blank !== bx) Object.keys(w[bx]).forEach(function (t) {
          var q = termXY(bx, t, y), com = t === "C", k = bx + "." + t, v = (o.volts || []).indexOf(k) >= 0;
          g += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="6.5" fill="' + (com || t === "P" || t === "Q" ? "#14202e" : "#dca63a") + '" stroke="#14202e" stroke-width="1.5"/>';
          if (com && !o.cover) g += T(180, q[2] === "u" ? y + 67 : y + 42, "COM", 11);
          else if (com) g += T(q[0] + (v ? 25 : 11), q[2] === "u" ? q[1] - 8 : q[1] + 17, "COM", 11, "#14202e", "start");
          if (v) top += volt(q[0], q[2] === "u" ? q[1] - 12 : q[1] + 12, s.live(k));
          if (o.tap && o.cover) top += '<rect class="sw-hit" data-test="' + k + '" role="button" tabindex="0" aria-label="Test ' + TITLE[bx] + ", " + (bx === "F" ? SCREW4[t] : SCREW[t]) + '" x="' + (q[0] - 25) + '" y="' + (q[2] === "u" ? y - 2 : y + 52) + '" width="50" height="50" fill="transparent"/>';
        });
        p = o.pos[sw];
        g += T(344, y + 17, TITLE[bx], 14, "#14202e", "end") + '<rect x="290" y="' + (y + 24) + '" width="34" height="56" rx="5" fill="#fff" stroke="#14202e" stroke-width="1.5"/><rect x="296" y="' + (p ? y + 52 : y + 29) + '" width="22" height="23" rx="3" fill="#1a3a5c"/>' + T(307, y + 94, p ? "down" : "up", 12);
        if (o.tap) top += '<rect class="sw-hit" data-flip="' + sw + '" role="button" tabindex="0" aria-label="Flip ' + TITLE[bx] + ", now " + (p ? "down" : "up") + '" x="268" y="' + y + '" width="80" height="' + BH + '" fill="transparent"/>';
      }
      if (sw < 0) {
        if ((o.volts || []).indexOf(bx + ".hot") >= 0) top += volt(hx, hx === 100 ? y + 78 : y + 72, s.live(bx + ".hot"));
        if (o.tap && o.cover) top += '<rect class="sw-hit" data-test="' + bx + '.hot" role="button" tabindex="0" aria-label="Test the wire at ' + NAME[bx] + '" x="' + (hx - 25) + '" y="' + (y + 25) + '" width="50" height="50" fill="transparent"/><circle cx="' + hx + '" cy="' + (y + 50) + '" r="6.5" fill="#14202e" pointer-events="none"/>';
      }
      b += '<g data-box="' + bx + '">' + g + "</g>";
    });
    return '<svg class="sw-svg" viewBox="0 0 360 ' + H + '" role="' + (o.tap ? "group" : "img") + '" aria-label="' + LAY[m.id].name + " wiring: " + m.boxes.map(function (k) { return TITLE[k]; }).join(", ") + '" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI,Arial,sans-serif">' + b + top + "</svg>";
  }
  function volt(x, y, live) { return '<g pointer-events="none"><rect x="' + (x - 21) + '" y="' + (y - 10) + '" width="42" height="20" rx="5" fill="' + (live ? "#b3261e" : "#33424f") + '"/>' + T(x, y + 5, live ? "120 V" : "0 V", 13, "#fff") + "</g>"; }

  /* ---- faults: each returns wiring + fault for a layout; v picks the variant */
  var FAULTS = {
    swap1: { say: "The live feed is on a brass screw at switch 1, not on the common", how: "At switch 1 one brass screw stays at 120 V whichever way the handle is, and the common does not. The feed belongs on the common." },
    swap2: { say: "The wire to the light is on a brass screw at switch 2, not on the common", how: "With switch 2 in one position, both brass screws at switch 1 are live at once. Switch 2 is joining the two travellers, so a traveller is on its common and the wire to the light is on a brass screw." },
    open: { say: "A traveller is broken or loose between two boxes", how: "Switch 1 is normal: its common is always live and one brass screw at a time is live. But one of the travellers is live where it leaves a box and dead where it reaches the next one. The break is between those two points." },
    stuck1: { say: "Switch 1 is worn out: its handle moves but the contact does not", how: "The common of switch 1 is live and the same brass screw stays live in both handle positions. The contact is not moving." },
    stuck2: { say: "Switch 2 is worn out: its handle moves but the contact does not", how: "The common of switch 2 always reads the same as one of its brass screws, whichever way its handle is. The contact is not moving." },
    stuckF: { say: "The 4-way switch is worn out: its handle moves but the contacts do not", how: "Moving the 4-way handle changes nothing at its second pair of screws. A good one swaps the two travellers." },
    mixF: { say: "At the 4-way switch, the two cables are mixed across the pairs", how: "One handle position joins the two travellers of the same cable, so nothing gets through. Keep each cable on its own pair of screws." },
    lamp: { say: "The bulb is burned out, or the neutral at the light is open", how: "The wire at the light reads 120 V and the light is still off, so the switches are doing their job. On a real light, 120 V to bond but not to neutral means the neutral is open. 120 V to both means look at the bulb or socket." }
  };
  function faultList(m) { return Object.keys(FAULTS).filter(function (k) { return m.sw.indexOf("F") >= 0 || (k !== "stuckF" && k !== "mixF"); }); }
  function makeFault(m, kind, v) {
    var w = wiring(m), f = {}, t = v & 1 ? "B" : "A", c;
    if (kind === "swap1" || kind === "swap2") { c = w[kind === "swap1" ? "S1" : "S2"]; f = c.C; c.C = c[t]; c[t] = f; f = {}; }
    if (kind === "mixF") { if (v & 1) { f = w.F.A; w.F.A = w.F.Q; w.F.Q = f; } else { f = w.F.B; w.F.B = w.F.P; w.F.P = f; } f = {}; }
    if (kind === "open") { c = []; m.cab.forEach(function (k, i) { if (k.some(function (q) { return q.lane === "1"; })) c.push(i); }); f = { type: "open", cable: c[(v >> 1) % c.length], lane: v & 1 ? "2" : "1" }; }
    if (kind.slice(0, 5) === "stuck") f = { type: "stuck", box: kind === "stuckF" ? "F" : "S" + kind[5], at: v & 1 };
    if (kind === "lamp") f = { type: "lamp" };
    return { kind: kind, w: w, fault: f };
  }
  function points(m) { var o = []; m.boxes.forEach(function (b) { if (m.sw.indexOf(b) < 0) o.push(b + ".hot"); else Object.keys(m.right[b]).forEach(function (t) { o.push(b + "." + t); }); }); return o; }
  function signature(m, c) { return combos(m.sw.length).map(function (p) { var s = solve(m, c.w, p, c.fault); return +s.on + ":" + points(m).map(function (k) { return +s.live(k); }).join(""); }).join("|"); }

  /* ---- numbered sets and cases: same number, same content on every device */
  function rng(a) { return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  function shuffle(r, a) { a = a.slice(); for (var i = a.length - 1, j, t; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var CASELAY = ["power-at-switch", "power-at-light", "light-in-middle", "4-way"];
  function makeCase(num) { var r = rng(Math.imul(num, 2654435761) ^ 77), m, k; r(); m = build(pick(r, CASELAY)); k = pick(r, faultList(m)); k = makeFault(m, k, Math.floor(r() * 4)); k.m = m; return k; }
  function makeSet(num) {
    var r = rng(Math.imul(num, 2654435761) ^ 1234), out = [], seen = {}, kinds = shuffle(r, ["light", "light", "light", "miswired", "screw", "screw", "screw", "fault", "fault", "fault"]), used = {}, ids = Object.keys(LAY), want = shuffle(r, [1, 1, 0, 0]);
    kinds.forEach(function (kind) {
      var q, key, m, w, pos, b, list, c, target = kind === "light" || kind === "miswired" ? want.pop() : 0, guard = 0;
      do {
        guard++;
        if (kind === "light" || kind === "miswired") {
          m = build(pick(r, kind === "miswired" ? ids.slice(0, 3) : ids), r() < 0.3); w = wiring(m);
          if (kind === "miswired") w = makeFault(m, pick(r, ["swap1", "swap2"]), Math.floor(r() * 4)).w;
          pos = m.sw.map(function () { return Math.floor(r() * 2); }); c = solve(m, w, pos).on;
          q = { type: "light", m: m, w: w, pos: pos, ask: "Trace the live wire. Is the light on or off" + (kind === "miswired" ? "? (Check the screws: this one may not be wired correctly.)" : "?"), choices: ["On", "Off"], answer: c ? 0 : 1 };
          key = "l" + m.id + m.old + pos + JSON.stringify(w); if (+c !== target) key = null;
        } else if (kind === "screw") {
          m = build(pick(r, ids), r() < 0.4); b = pick(r, ["S1", "S2"]); list = shuffle(r, m.free[b]);
          q = { type: "screw", m: m, pos: m.sw.map(function () { return 0; }), blank: b, ask: TITLE[b] + " is not connected yet. Which wire goes on its common (dark) screw?", choices: list.map(function (k) { return endName(m, b, k); }), answer: list.indexOf(m.right[b].C) };
          key = "s" + m.id + m.old + b;
        } else {
          m = build("power-at-switch"); list = shuffle(r, faultList(m)).slice(0, 4); b = pick(r, list); c = makeFault(m, b, Math.floor(r() * 4));
          q = { type: "fault", m: m, c: c, pos: [0, 0], ask: "The light does not work properly. The table shows a voltage test at every screw, to neutral. What is wrong?", choices: list.map(function (k) { return FAULTS[k].say; }), answer: list.indexOf(b), why: FAULTS[b].how };
          key = "f" + b;
        }
      } while ((key === null || seen[key]) && guard < 400);
      seen[key] = 1; out.push(q);
    });
    return out;
  }
  function readTable(q) {
    var h = ["Sw 1", "Sw 2", "COM", "left", "right", "left", "right", "COM", "wire", "Light"], pts = ["S1.C", "S1.A", "S1.B", "S2.A", "S2.B", "S2.C", "L.hot"];
    return '<table class="sw-read"><thead><tr><th colspan="2">Handles</th><th colspan="3">At switch 1</th><th colspan="3">At switch 2</th><th colspan="2">Light</th></tr><tr>' + h.map(function (c, i) { return '<th scope="col">' + (i === 9 ? "lit?" : c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      combos(2).map(function (p) { var s = solve(q.m, q.c.w, p, q.c.fault); return "<tr><td>" + (p[0] ? "down" : "up") + "</td><td>" + (p[1] ? "down" : "up") + "</td>" + pts.map(function (k) { return s.live(k) ? '<td class="v">120</td>' : "<td>0</td>"; }).join("") + "<td>" + (s.on ? "yes" : "no") + "</td></tr>"; }).join("") + "</tbody></table>";
  }
  function picture(q) { return q.type === "fault" ? readTable(q) : draw(q.m, { pos: q.pos, w: q.w, blank: q.blank }); }
  function explain(q) {
    if (q.type === "fault") return q.why;
    if (q.type === "screw") return q.blank === "S1" ? "The common takes the wire that is live all the time. Follow the hot wire from the panel: it arrives on this wire." : "At the last switch the common takes the wire that goes to the light. The other two are travellers from the other switch.";
    if (q.w && notes(q.m, q.w).length) return notes(q.m, q.w).join(" ") + (q.answer === 0 ? " In this one handle combination the light still gets power." : " With the handles like this, the light gets no voltage.");
    return q.answer === 0 ? "The live wire has a complete path through the switches to the light." : "The path is broken inside a switch, so the light gets no voltage.";
  }

  var api = { LAY: LAY, FAULTS: FAULTS, build: build, wiring: wiring, solve: solve, table: table, judge: judge, symptom: symptom, notes: notes, draw: draw, faultList: faultList, makeFault: makeFault, makeCase: makeCase, makeSet: makeSet, signature: signature, endName: endName, combos: combos, points: points, picture: picture };
  root.Switch3 = api;
  if (typeof module !== "undefined") module.exports = api;
  if (typeof document === "undefined") return;

  document.addEventListener("DOMContentLoaded", function () {
    var app = document.getElementById("sw-app");
    if (!app) return;
    var $ = function (i) { return document.getElementById(i); };
    var q = function (k) { var m = location.search.match(new RegExp("[?&]" + k + "=([\\w-]*)")); return m ? m[1] : ""; };
    var lim = function (v) { return Math.min(9999, Math.max(1, parseInt(v, 10) || 1)); };
    var any = function () { return 1 + Math.floor(Math.random() * 999); };
    var mode = q("set") ? "practice" : q("case") ? "fault" : ["see", "wire", "fault", "practice"].indexOf(q("mode")) >= 0 ? q("mode") : "see";
    var id = LAY[q("layout")] ? q("layout") : "power-at-switch", old = q("old") === "1", m, pos, mine, tested = false, started = false, finished = false;
    var caseNo = q("case") ? lim(q("case")) : any(), cs, volts, solved, cpos, setNo = q("set") ? lim(q("set")) : any(), set, at, score, done;
    function ga(name, p) { try { if (typeof root.gtag === "function") root.gtag("event", name, { placement: p, trade: "multi" }); } catch (e) { /* never break the page */ } }
    function used() { if (!started) { started = true; ga("sim_start", mode); } }
    function zero(k) { return k.sw.map(function (b, i) { return i === k.sw.length - 1 ? 1 : 0; }); }
    function empty() { var w = {}; m.sw.forEach(function (b) { w[b] = {}; Object.keys(m.right[b]).forEach(function (t) { w[b][t] = ""; }); }); return w; }
    function load() { m = build(id, old); pos = zero(m); mine = empty(); tested = false; finished = false; }
    function newCase(k) { caseNo = k; cs = makeCase(k); cpos = zero(cs.m); volts = []; solved = false; $("sw-cfb").innerHTML = ""; }
    function newSet(k) { setNo = k; set = makeSet(k); at = 0; score = 0; done = false; }
    function truth(j, k) {
      return '<div class="sim-tbl"><table class="sw-truth"><thead><tr>' + k.sw.map(function (b) { return '<th scope="col">' + TITLE[b] + "</th>"; }).join("") + '<th scope="col">Light</th></tr></thead><tbody>' +
        j.table.map(function (r) { return "<tr>" + r.pos.map(function (p) { return "<td>" + (p ? "down" : "up") + "</td>"; }).join("") + "<td><b>" + (r.on ? "ON" : "off") + "</b></td></tr>"; }).join("") + "</tbody></table></div>";
    }
    function selects() {
      return m.sw.map(function (b) {
        return '<fieldset class="sw-box"><legend>' + TITLE[b] + (b === "F" ? " switch" : "") + "</legend>" + Object.keys(m.right[b]).map(function (t) {
          return '<label><span>' + (b === "F" ? SCREW4[t] : SCREW[t]) + '</span><select data-screw="' + b + "." + t + '"><option value="">no wire</option>' + m.free[b].map(function (e) { return '<option value="' + e + '"' + (mine[b][t] === e ? " selected" : "") + ">" + endName(m, b, e) + "</option>"; }).join("") + "</select></label>";
        }).join("") + "</fieldset>";
      }).join("");
    }
    function paint() {
      var s, it, e = mode === "see" || mode === "wire";
      app.setAttribute("data-mode", mode);
      [].forEach.call(app.querySelectorAll("[data-mode-btn]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode-btn") === mode)); });
      [].forEach.call(app.querySelectorAll("[data-lay]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lay") === id)); });
      $("sw-lays").hidden = !e; $("sw-oldrow").hidden = !e || !LAY[id].old; $("sw-old").checked = old;
      ["see", "wire", "fault", "practice"].forEach(function (k) { $("sw-" + k).hidden = k !== mode; });
      if (mode === "see") {
        s = solve(m, wiring(m), pos);
        $("sw-fig").innerHTML = draw(m, { pos: pos, live: true, lamp: true, tap: true });
        $("sw-state").textContent = "The light is " + (s.on ? "ON." : "OFF.");
        $("sw-truth").innerHTML = truth(judge(m, wiring(m)), m);
      } else if (mode === "wire") {
        $("sw-fig").innerHTML = draw(m, { pos: pos, w: mine, live: tested, lamp: tested, tap: true });
      } else if (mode === "fault") {
        $("sw-fig").innerHTML = draw(cs.m, { pos: cpos, w: cs.w, fault: cs.fault, lamp: true, tap: true, cover: !solved, live: solved, volts: volts });
        $("sw-cno").textContent = "Case " + caseNo + ": " + LAY[cs.m.id].name.toLowerCase() + ".";
        $("sw-causes").innerHTML = faultList(cs.m).map(function (k) { return '<button type="button" class="sw-choice" data-cause="' + k + '"' + (solved ? " disabled" : "") + ">" + FAULTS[k].say + "</button>"; }).join("");
        $("sw-cset").value = caseNo; $("sw-cnext").hidden = !solved; $("sw-cshow").hidden = solved;
      } else {
        it = set[at];
        $("sw-fig").innerHTML = picture(it);
        $("sw-count").textContent = "Set " + setNo + ", question " + (at + 1) + " of 10. Score " + score + ".";
        $("sw-ask").textContent = it.ask; $("sw-setno").value = setNo; $("sw-next").hidden = !done;
        $("sw-choices").innerHTML = it.choices.map(function (c, i) { return '<button type="button" class="sw-choice" data-pick="' + i + '"' + (done ? " disabled" : "") + (done && i === it.answer ? ' data-right="1"' : "") + ">" + c + "</button>"; }).join("");
        if (!done) $("sw-fb").innerHTML = "";
      }
    }
    function say(el, ok, head, more) { $(el).innerHTML = '<p class="' + (ok ? "ms-ok" : "ms-no") + '">' + head + "</p>" + (more || ""); }
    function verdict() {
      var j = judge(m, mine), n = notes(m, mine), trav = m.sw.some(function (b) { return b !== "F" && !n.length && mine[b].A !== m.right[b].A; });
      say("sw-wfb", j.ok, j.ok ? "It works. " + symptom(m, j) : symptom(m, j), (n.length ? '<ul class="sw-notes">' + n.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>" : "") +
        (j.ok && trav ? "<p>Two travellers are the other way round from the diagram. That is fine: only the common has to be right.</p>" : "") + truth(j, m));
      if (j.ok && !finished) { finished = true; ga("practice_finished", "wire"); }
    }
    function refocus(sel) { var n = $("sw-fig").querySelector(sel); if (n) n.focus({ preventScroll: true }); }
    function act(t) {
      var k = t.getAttribute("data-flip"), v = t.getAttribute("data-test");
      if (k === null && v === null) return;
      used();
      if (k !== null) { if (mode === "fault") cpos = flip(cpos, +k); else pos = flip(pos, +k); paint(); refocus('[data-flip="' + k + '"]'); }
      else { if (volts.indexOf(v) < 0) volts.push(v); else volts.splice(volts.indexOf(v), 1); paint(); refocus('[data-test="' + v + '"]'); }
      if (mode === "fault") { k = solve(cs.m, cs.w, cpos, cs.fault); $("sw-clive").textContent = "Light " + (k.on ? "on" : "off") + ". " + volts.map(function (p) { var a = p.split("."); return (a[1] === "hot" ? "Wire at " + NAME[a[0]] : TITLE[a[0]] + ", " + (a[0] === "F" ? SCREW4[a[1]] : SCREW[a[1]]).toLowerCase()) + ": " + (k.live(p) ? "120 V" : "0 V"); }).join(". "); }
      else if (mode === "wire" && tested) $("sw-wlive").textContent = "The light is " + (solve(m, mine, pos).on ? "ON." : "OFF.");
    }
    $("sw-lays").innerHTML = Object.keys(LAY).map(function (k) { return '<button type="button" class="sim-tog" data-lay="' + k + '">' + LAY[k].name + "</button>"; }).join("");
    $("sw-modes").addEventListener("click", function (e) { var k = e.target.getAttribute("data-mode-btn"); if (!k || k === mode) return; mode = k; used(); ga("mode_change", mode); if (k === "wire") { $("sw-selects").innerHTML = selects(); } paint(); });
    function relay() { load(); $("sw-selects").innerHTML = selects(); $("sw-wfb").innerHTML = ""; $("sw-wlive").textContent = ""; used(); paint(); }
    $("sw-lays").addEventListener("click", function (e) { var k = e.target.getAttribute("data-lay"); if (!k || k === id) return; id = k; relay(); });
    $("sw-old").addEventListener("change", function () { old = this.checked; relay(); });
    $("sw-fig").addEventListener("click", function (e) { act(e.target); });
    $("sw-fig").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(e.target); } });
    $("sw-selects").addEventListener("change", function (e) {
      var a = e.target.getAttribute("data-screw").split("."), v = e.target.value, key = e.target.getAttribute("data-screw");
      if (v) Object.keys(mine[a[0]]).forEach(function (t) { if (mine[a[0]][t] === v) mine[a[0]][t] = ""; });
      mine[a[0]][a[1]] = v; tested = false; $("sw-wfb").innerHTML = ""; $("sw-wlive").textContent = ""; used();
      $("sw-selects").innerHTML = selects(); paint(); $("sw-selects").querySelector('[data-screw="' + key + '"]').focus({ preventScroll: true });
    });
    $("sw-test").addEventListener("click", function () { used(); tested = true; paint(); verdict(); });
    $("sw-clear").addEventListener("click", function () { relay(); });
    $("sw-fill").addEventListener("click", function () { used(); finished = true; mine = wiring(m); tested = true; $("sw-selects").innerHTML = selects(); paint(); verdict(); });
    $("sw-causes").addEventListener("click", function (e) {
      var k = e.target.getAttribute("data-cause");
      if (!k || solved) return;
      used();
      if (k === cs.kind) { solved = true; volts = []; paint(); say("sw-cfb", true, "Found it. " + FAULTS[k].say + ".", "<p>" + FAULTS[k].how + "</p>"); ga("practice_finished", "fault"); $("sw-cnext").focus({ preventScroll: true }); }
      else say("sw-cfb", false, "Not this one.", "<p>" + (volts.length ? "With that fault you would see this: " + FAULTS[k].how : "Tap a screw in the drawing to test its voltage, then flip the handles and watch what changes.") + "</p>");
    });
    $("sw-cshow").addEventListener("click", function () { used(); solved = true; volts = []; paint(); say("sw-cfb", false, FAULTS[cs.kind].say + ".", "<p>" + FAULTS[cs.kind].how + "</p>"); });
    $("sw-cnext").addEventListener("click", function () { newCase(caseNo % 9999 + 1); $("sw-clive").textContent = ""; paint(); });
    $("sw-cload").addEventListener("click", function () { used(); newCase(lim($("sw-cset").value)); $("sw-clive").textContent = ""; paint(); });
    $("sw-choices").addEventListener("click", function (e) {
      var k = e.target.getAttribute("data-pick"), it = set[at], ok;
      if (k === null || done) return;
      used(); done = true; ok = +k === it.answer; if (ok) score++;
      paint(); say("sw-fb", ok, ok ? "Correct." : "Not this time. The answer is: " + it.choices[it.answer] + ".", "<p>" + explain(it) + "</p>" + (at === 9 ? '<p class="ms-final">Set ' + setNo + " finished: " + score + " of 10.</p>" : ""));
      if (it.type === "light") $("sw-fig").innerHTML = draw(it.m, { pos: it.pos, w: it.w, live: true, lamp: true });
      if (it.type === "screw") $("sw-fig").innerHTML = draw(it.m, { pos: it.pos });
      $("sw-next").textContent = at < 9 ? "Next question" : "Start a new set"; if (at === 9) ga("practice_finished", "set"); $("sw-next").focus({ preventScroll: true });
    });
    $("sw-next").addEventListener("click", function () { if (at < 9) { at++; done = false; } else newSet(setNo % 9999 + 1); paint(); });
    $("sw-load").addEventListener("click", function () { used(); newSet(lim($("sw-setno").value)); paint(); });
    function link() {
      var u = document.querySelector("link[rel=canonical]").href;
      return u + (mode === "practice" ? "?set=" + setNo : mode === "fault" ? "?case=" + caseNo : "?mode=" + mode + "&layout=" + id + (old && LAY[id].old ? "&old=1" : ""));
    }
    $("sw-link").addEventListener("click", function () {
      var b = this, box = $("sw-url");
      box.hidden = false; box.value = link(); box.focus(); box.select();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(function () { b.textContent = "Link copied"; setTimeout(function () { b.textContent = "Copy link to this"; }, 2500); }, function () { /* the link stays selected */ });
    });
    function sheet(html) {
      var was = $("ms-sheet"), d = document.createElement("div");
      if (was) was.remove();
      used(); d.id = "ms-sheet"; d.innerHTML = html; document.body.appendChild(d); document.body.classList.add("ms-printing"); window.print();
    }
    $("sw-print").addEventListener("click", function () {
      var name = "3-way switch wiring";
      sheet("<h1>" + name + ": set " + setNo + '</h1><p>Name: ______________________ Date: ____________</p><p>On a 3-way switch the dark screw is the common (COM). A 4-way switch has no common: its dark and brass screws mark the two pairs. White* = a white wire marked black because it is live. Bond wires are left out.</p><div class="ms-grid sw-grid">' +
        set.map(function (it, i) { return '<div class="ms-item"><p><b>' + (i + 1) + ".</b> " + it.ask + "</p>" + picture(it) + "<ol type=\"A\" class=\"sw-abc\">" + it.choices.map(function (c) { return "<li>" + c + "</li>"; }).join("") + "</ol></div>"; }).join("") +
        '</div><div class="ms-key"><h2>Answer key: ' + name + ", set " + setNo + "</h2><ol>" + set.map(function (it) { return "<li>" + "ABCD"[it.answer] + ". " + it.choices[it.answer] + "</li>"; }).join("") + "</ol><p>" + link() + "</p></div>");
    });
    $("sw-pdf").addEventListener("click", function () {
      var w = wiring(m);
      sheet("<h1>" + LAY[id].name + ": 3-way switch wiring" + (m.old ? " (older wiring)" : "") + '</h1><div class="sw-one">' + draw(m, { pos: pos }) + "</div><ul>" + m.sw.map(function (b) { return "<li><b>" + TITLE[b] + ":</b> " + Object.keys(w[b]).map(function (t) { return (b === "F" ? SCREW4[t] : SCREW[t]) + " = " + endName(m, b, w[b][t]).toLowerCase(); }).join("; ") + "</li>"; }).join("") +
        "</ul><p>" + (id === "4-way" ? "A 4-way switch has no common: its dark and brass screws mark the two pairs. " : "") + "White* = a white wire marked black because it is live. Bond (ground) wires are left out of the drawing. Learning diagram: follow your local electrical code.</p><p>" + link() + "</p>");
    });
    window.addEventListener("afterprint", function () { document.body.classList.remove("ms-printing"); });
    load(); newCase(caseNo); newSet(setNo); $("sw-selects").innerHTML = selects(); paint();
    app.setAttribute("data-ready", "1");
  });
})(typeof window !== "undefined" ? window : globalThis);
