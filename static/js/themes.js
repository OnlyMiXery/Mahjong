// =====================================================================
// THEMES: Kachel-Grafiken (SVG, selbst gezeichnet), Hintergründe, Effekte
// Jede Kachel ist 40 x 52 Einheiten groß.
// Kachel-Codes: P1-P9 Punkte, B1-B9 Bambus, Z1-Z9 Zahlen, WO/WS/WW/WN Winde,
// DR/DG/DW Drachen, F1-F4 Blumen, J1-J4 Jahreszeiten.
// =====================================================================

// ---- gemeinsame Bausteine
const C_RED = "#c0392b", C_GREEN = "#1e8449", C_BLUE = "#1f4e9c", C_INK = "#222";

// Positionen für 1-9 Punkte und Farbgruppe (0 = blau, 1 = rot, 2 = grün)
const DOTS = {
  2: [[20, 14, 0], [20, 38, 2]],
  3: [[10, 11, 0], [20, 26, 1], [30, 41, 2]],
  4: [[11, 14, 0], [29, 14, 2], [11, 38, 2], [29, 38, 0]],
  5: [[11, 13, 0], [29, 13, 2], [20, 26, 1], [11, 39, 2], [29, 39, 0]],
  6: [[12, 11, 2], [28, 11, 2], [12, 26, 1], [28, 26, 1], [12, 41, 1], [28, 41, 1]],
  7: [[11, 9, 2], [20, 13.5, 2], [29, 18, 2], [12, 31, 1], [28, 31, 1], [12, 43, 1], [28, 43, 1]],
  8: [[12, 8, 0], [28, 8, 0], [12, 20, 0], [28, 20, 0], [12, 32, 0], [28, 32, 0], [12, 44, 0], [28, 44, 0]],
  9: [[9, 11, 0], [20, 11, 0], [31, 11, 0], [9, 26, 1], [20, 26, 1], [31, 26, 1], [9, 41, 2], [20, 41, 2], [31, 41, 2]]
};
const DOT_R = { 2: 7.5, 3: 6.5, 4: 6.5, 5: 5.8, 6: 5.5, 7: 4.6, 8: 5, 9: 5 };

// Positionen für 2-9 Stäbe: [x, y, Höhe, Farbgruppe]
const STICKS = {
  2: [[20, 4, 20, 2], [20, 28, 20, 0]],
  3: [[20, 4, 20, 0], [13, 28, 20, 2], [27, 28, 20, 2]],
  4: [[13, 4, 20, 0], [27, 4, 20, 2], [13, 28, 20, 2], [27, 28, 20, 0]],
  5: [[10, 4, 20, 2], [30, 4, 20, 0], [20, 16, 20, 1], [10, 28, 20, 0], [30, 28, 20, 2]],
  6: [[10, 4, 20, 2], [20, 4, 20, 2], [30, 4, 20, 2], [10, 28, 20, 0], [20, 28, 20, 0], [30, 28, 20, 0]],
  7: [[20, 3, 13, 1], [10, 19, 13, 2], [20, 19, 13, 2], [30, 19, 13, 2],
      [10, 35, 13, 2], [20, 35, 13, 2], [30, 35, 13, 2]],
  8: [[8, 4, 20, 2], [16, 4, 20, 2], [24, 4, 20, 2], [32, 4, 20, 2],
      [8, 28, 20, 0], [16, 28, 20, 0], [24, 28, 20, 0], [32, 28, 20, 0]],
  9: [[10, 3, 14, 2], [20, 3, 14, 1], [30, 3, 14, 0], [10, 19, 14, 2], [20, 19, 14, 1], [30, 19, 14, 0],
      [10, 35, 14, 2], [20, 35, 14, 1], [30, 35, 14, 0]]
};

// Wind-Beschriftung in der eingestellten Sprache (OST/EAST ...)
const WIND_NAMES = new Proxy({}, { get: (o, f) => t("wind." + f) });
const WIND_LETTER = new Proxy({}, { get: (o, f) => t("windl." + f) });
const DRAGON_GROUP = { DR: 1, DG: 2, DW: 0 };

function txt(x, y, size, color, text, font, weight, extra) {
  return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + color
    + '" text-anchor="middle" font-family="' + font + '" font-weight="' + (weight || 700) + '"'
    + (extra || "") + '>' + text + '</text>';
}
function corner(n, color, font, size) {
  return '<text x="2.4" y="7.8" font-size="' + ((size || 6.5) + 1) + '" fill="' + color
    + '" font-family="' + (font || "sans-serif") + '" font-weight="700">' + n + '</text>';
}
function ring(cx, cy, r, color, n, rot) {
  // Punkte auf einem Kreis (für Blüten, Strahlen ...)
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = ((rot || 0) + i * 360 / n) * Math.PI / 180;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a), a]);
  }
  return out;
}
function f2(v) { return Number(v).toFixed(2); }

// =====================================================================
// THEME 1: KLASSISCH (Elfenbein, traditionelle Zeichen)
// =====================================================================
const CJK = "'Noto Serif SC','Noto Serif CJK SC','Source Han Serif SC','Songti SC','SimSun','Microsoft YaHei',serif";
const CL = [C_BLUE, C_RED, C_GREEN];
const CL_DARK = ["#163a75", "#7b241c", "#145a32"];

function clDot(x, y, r, c) {
  return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
    + '<circle cx="' + x + '" cy="' + y + '" r="' + f2(r * 0.62) + '" fill="#fbf7ea"/>'
    + '<circle cx="' + x + '" cy="' + y + '" r="' + f2(r * 0.32) + '" fill="' + c + '"/>';
}
function clStick(x, y, h, g) {
  const c = CL[g], d = CL_DARK[g], mid = y + h / 2;
  return '<rect x="' + (x - 2.6) + '" y="' + y + '" width="5.2" height="' + h + '" rx="2.6" fill="' + c + '"/>'
    + '<rect x="' + (x - 3.3) + '" y="' + (mid - 1) + '" width="6.6" height="2" rx="1" fill="' + d + '"/>'
    + '<rect x="' + (x - 3.3) + '" y="' + y + '" width="6.6" height="1.8" rx="0.9" fill="' + d + '"/>'
    + '<rect x="' + (x - 3.3) + '" y="' + (y + h - 1.8) + '" width="6.6" height="1.8" rx="0.9" fill="' + d + '"/>';
}
const CL_NUM = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
const CL_WIND = { WO: "東", WS: "南", WW: "西", WN: "北" };
const CL_FLOWER = { F1: ["梅", "#d6456f"], F2: ["蘭", C_BLUE], F3: ["菊", "#c98a0b"], F4: ["竹", C_GREEN] };
const CL_SEASON = { J1: ["春", C_GREEN], J2: ["夏", C_RED], J3: ["秋", "#c96a0b"], J4: ["冬", C_BLUE] };

function classicInner(face) {
  const k = face[0], n = Number(face.slice(1));
  const num = c => corner(n, c || "#6b6250");
  if (k === "P") {
    if (n === 1) {
      return '<circle cx="20" cy="26" r="13" fill="' + C_GREEN + '"/><circle cx="20" cy="26" r="10" fill="#fbf7ea"/>'
        + '<circle cx="20" cy="26" r="7.5" fill="' + C_RED + '"/><circle cx="20" cy="26" r="4.5" fill="#fbf7ea"/>'
        + '<circle cx="20" cy="26" r="2.2" fill="' + C_BLUE + '"/>' + num();
    }
    return DOTS[n].map(d => clDot(d[0], d[1], DOT_R[n], CL[d[2]])).join("") + num();
  }
  if (k === "B") {
    if (n === 1) {
      return '<ellipse cx="12" cy="16" rx="7" ry="2.6" fill="' + C_GREEN + '" transform="rotate(-35 12 16)"/>'
        + '<ellipse cx="28" cy="16" rx="7" ry="2.6" fill="' + C_GREEN + '" transform="rotate(35 28 16)"/>'
        + '<ellipse cx="13" cy="32" rx="6" ry="2.2" fill="' + C_GREEN + '" transform="rotate(-25 13 32)"/>'
        + clStick(20, 11, 36, 2) + '<circle cx="20" cy="8" r="4.5" fill="' + C_RED + '"/>'
        + '<circle cx="20" cy="8" r="1.8" fill="#f4d03f"/>' + num();
    }
    return STICKS[n].map(s => clStick(s[0], s[1], s[2], s[3])).join("") + num();
  }
  if (k === "Z") return txt(20, 22, 18, C_BLUE, CL_NUM[n - 1], CJK) + txt(20, 47, 20, C_RED, "萬", CJK) + num();
  if (k === "W") return txt(20, 37, 28, C_INK, CL_WIND[face], CJK) + corner(WIND_LETTER[face], C_BLUE);
  if (face === "DR") return txt(20, 37, 30, C_RED, "中", CJK);
  if (face === "DG") return txt(20, 37, 28, C_GREEN, "發", CJK);
  if (face === "DW") {
    return '<rect x="8" y="8" width="24" height="36" rx="2" fill="none" stroke="' + C_BLUE + '" stroke-width="3"/>'
      + '<rect x="12.5" y="12.5" width="15" height="27" rx="1" fill="none" stroke="' + C_BLUE + '" stroke-width="1.5"/>';
  }
  if (k === "F") {
    const f = CL_FLOWER[face];
    const petals = ring(20, 15, 5.5, null, 5, -90).map(p => '<circle cx="' + f2(p[0]) + '" cy="' + f2(p[1]) + '" r="4" fill="' + f[1] + '"/>').join("");
    return petals + '<circle cx="20" cy="15" r="3" fill="#f4d03f"/>' + txt(20, 46, 17, f[1], f[0], CJK) + num(f[1]);
  }
  if (k === "J") {
    const j = CL_SEASON[face];
    const rays = ring(20, 15, 9.5, null, 8, 0).map(p => '<circle cx="' + f2(p[0]) + '" cy="' + f2(p[1]) + '" r="1.3" fill="' + j[1] + '"/>').join("");
    return rays + '<circle cx="20" cy="15" r="6" fill="' + j[1] + '"/>' + txt(20, 46, 17, j[1], j[0], CJK) + num(j[1]);
  }
  return "";
}

// =====================================================================
// THEME 2: NATUR (Eichenholz, Beeren, Zweige, Pilze, Blüten)
// =====================================================================
const NA_FONT = "'Fraunces',Georgia,serif";
const NA_WOOD = "#6b4423", NA_LEAF = "#4f8a3c", NA_INK = "#4a2e17";
const NA_BERRY = ["#3e5c9a", "#c8402f", "#7aa83a"];   // Heidelbeere, rote Beere, Stachelbeere

function naLeaf(x, y, len, angle, color) {
  return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + len + '" ry="' + f2(len * 0.42) + '" fill="' + (color || NA_LEAF)
    + '" transform="rotate(' + angle + ' ' + x + ' ' + y + ')"/>';
}
function naBerry(x, y, r, c) {
  return '<line x1="' + x + '" y1="' + f2(y - r) + '" x2="' + f2(x + r * 0.5) + '" y2="' + f2(y - r * 1.6)
    + '" stroke="' + NA_WOOD + '" stroke-width="1" stroke-linecap="round"/>'
    + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
    + '<circle cx="' + f2(x - r * 0.35) + '" cy="' + f2(y - r * 0.35) + '" r="' + f2(r * 0.28) + '" fill="rgba(255,255,255,0.7)"/>';
}
function naTwig(x, y, h, g) {
  const wood = ["#5a3a1c", "#8b3a1e", NA_WOOD][g], leaf = ["#2f6b3a", NA_LEAF, "#6c9a35"][g];
  return '<line x1="' + x + '" y1="' + (y + h) + '" x2="' + x + '" y2="' + y + '" stroke="' + wood + '" stroke-width="2.3" stroke-linecap="round"/>'
    + naLeaf(x + 3.2, y + h * 0.3, 3.2, -35, leaf) + naLeaf(x - 3.2, y + h * 0.68, 3.2, 35, leaf);
}
function naMushroom(cap, stem, spots, outline) {
  let s = '<path d="M10 42 Q20 37.5 30 42" stroke="' + NA_LEAF + '" stroke-width="2" fill="none" stroke-linecap="round"/>'
    + '<rect x="16" y="25" width="8" height="15" rx="2.5" fill="' + stem + '"' + (outline ? ' stroke="#b9a98a" stroke-width="0.8"' : '') + '/>'
    + '<path d="M7 27 Q7 9 20 9 Q33 9 33 27 Z" fill="' + cap + '"' + (outline ? ' stroke="#b09a74" stroke-width="1"' : '') + '/>';
  if (spots) {
    s += [[14, 17, 2.1], [21, 13.5, 1.8], [27, 19, 2], [19, 22, 1.5], [10.5, 23, 1.3]]
      .map(d => '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="' + d[2] + '" fill="' + spots + '"/>').join("");
  }
  return s;
}
function naBlossom(color, center) {
  const petals = ring(20, 17, 6.5, null, 8, 0).map(p =>
    '<ellipse cx="' + f2(p[0]) + '" cy="' + f2(p[1]) + '" rx="4" ry="2.6" fill="' + color
    + '" transform="rotate(' + f2(p[2] * 180 / Math.PI) + ' ' + f2(p[0]) + ' ' + f2(p[1]) + ')"/>').join("");
  return '<line x1="20" y1="24" x2="20" y2="45" stroke="' + NA_LEAF + '" stroke-width="2" stroke-linecap="round"/>'
    + naLeaf(15.5, 36, 4.5, 30) + petals + '<circle cx="20" cy="17" r="3.8" fill="' + (center || NA_WOOD) + '"/>';
}
const NA_FLOWER = { F1: "#f2b53a", F2: "#e2577a", F3: "#5b7fd1", F4: "#b46fd1" };

function natureInner(face) {
  const k = face[0], n = Number(face.slice(1));
  const num = c => corner(n, c || NA_WOOD, NA_FONT, 7);
  if (k === "P") {
    if (n === 1) {
      return naLeaf(26, 15, 6, -25) + '<path d="M20 30 Q20 18 25 12" stroke="' + NA_WOOD + '" stroke-width="1.4" fill="none"/>'
        + '<circle cx="20" cy="32" r="9" fill="' + NA_BERRY[1] + '"/><circle cx="16.8" cy="28.8" r="2.4" fill="rgba(255,255,255,0.7)"/>' + num();
    }
    return DOTS[n].map(d => naBerry(d[0], d[1] + 1, f2(DOT_R[n] * 0.85), NA_BERRY[d[2]])).join("") + num();
  }
  if (k === "B") {
    if (n === 1) {
      return '<line x1="20" y1="46" x2="20" y2="8" stroke="' + NA_WOOD + '" stroke-width="3" stroke-linecap="round"/>'
        + naLeaf(25, 14, 5, -35) + naLeaf(15, 22, 5, 35) + naLeaf(25, 30, 5, -35) + naLeaf(15, 38, 5, 35)
        + '<circle cx="20" cy="7" r="3" fill="' + NA_BERRY[1] + '"/>' + num();
    }
    return STICKS[n].map(s => naTwig(s[0], s[1], s[2], s[3])).join("") + num();
  }
  if (k === "Z") {
    return txt(20, 32, 26, NA_INK, n, NA_FONT, 800) + naLeaf(20, 41, 7, -20)
      + '<line x1="14" y1="43" x2="26" y2="39" stroke="#2f5a26" stroke-width="0.7"/>' + num();
  }
  if (k === "W") {
    return '<g fill="none" stroke="#3d6f9e" stroke-width="2.1" stroke-linecap="round">'
      + '<path d="M7 16 H25 a4 4 0 1 0 -4 -4"/><path d="M7 22 H29 a4 4 0 1 1 -4 4"/><path d="M10 28 H19"/></g>'
      + txt(20, 44, 8.5, NA_INK, WIND_NAMES[face], NA_FONT, 800) + corner(WIND_LETTER[face], "#3d6f9e", NA_FONT, 7);
  }
  if (face === "DR") return naMushroom("#c8402f", "#f3ecdc", "#fff7ea");
  if (face === "DG") return naMushroom("#7a4a24", "#efe3c4", null);
  if (face === "DW") return naMushroom("#f6f1e6", "#fbf8f1", "#c9b48f", true);
  if (k === "F") return naBlossom(NA_FLOWER[face]) + num(NA_FLOWER[face]);
  if (k === "J") {
    let s = "";
    if (face === "J1") {          // Frühling: Keimling
      s = '<path d="M8 40 Q20 36 32 40" stroke="' + NA_WOOD + '" stroke-width="2" fill="none"/>'
        + '<line x1="20" y1="38" x2="20" y2="22" stroke="' + NA_LEAF + '" stroke-width="2"/>'
        + naLeaf(14.5, 21, 6, 25, "#7cc243") + naLeaf(25.5, 19, 6, -25, "#7cc243");
    } else if (face === "J2") {   // Sommer: Sonne
      s = ring(20, 24, 12, null, 10, 0).map(p => '<line x1="' + f2(20 + (p[0] - 20) * 0.72) + '" y1="' + f2(24 + (p[1] - 24) * 0.72)
        + '" x2="' + f2(p[0]) + '" y2="' + f2(p[1]) + '" stroke="#f2b53a" stroke-width="2" stroke-linecap="round"/>').join("")
        + '<circle cx="20" cy="24" r="7" fill="#f2b53a"/>';
    } else if (face === "J3") {   // Herbst: Blatt
      s = '<path d="M20 9 C30 15 31 28 20 40 C9 28 10 15 20 9 Z" fill="#d9752b"/>'
        + '<path d="M20 12 V44 M20 22 L15 18 M20 22 L25 18 M20 30 L14 26 M20 30 L26 26" stroke="#8a3f12" stroke-width="1" fill="none"/>';
    } else {                      // Winter: Schneeflocke
      s = '<g stroke="#3e6fb0" stroke-width="2" stroke-linecap="round">'
        + ring(20, 25, 12, null, 6, 90).map(p => '<line x1="20" y1="25" x2="' + f2(p[0]) + '" y2="' + f2(p[1]) + '"/>').join("")
        + ring(20, 25, 7, null, 6, 90).map(p => '<circle cx="' + f2(p[0]) + '" cy="' + f2(p[1]) + '" r="1.2" fill="#3e6fb0"/>').join("") + '</g>';
    }
    return s + num("#8a5a2b");
  }
  return "";
}

// =====================================================================
// THEME 3: RETRO (8-Bit-Pixel, Neon)
// =====================================================================
const RE_FONT = "'Press Start 2P',ui-monospace,monospace";
const RE_YEL = "#f2cf6b", RE_PINK = "#d978c4", RE_CYAN = "#7cd6d8", RE_GREEN = "#7fdca4", RE_RED = "#ec6f82";

// Zeichnet ein Pixelmuster zentriert bei (cx, cy). Zeichen: # Farbe, w Glanz, . leer
function pix(rows, cx, cy, px, color, shine) {
  px = Number(px);
  const w = rows[0].length * px, h = rows.length * px;
  const x0 = cx - w / 2, y0 = cy - h / 2;
  let s = "";
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === ".") continue;
      s += '<rect x="' + f2(x0 + c * px) + '" y="' + f2(y0 + r * px) + '" width="' + f2(px + 0.05) + '" height="' + f2(px + 0.05)
        + '" fill="' + (ch === "w" ? (shine || "#fff") : color) + '"/>';
    }
  });
  return s;
}
const RE_COIN = [".###.", "#w###", "#####", "#####", ".###."];
const RE_DIGIT = {
  1: [".#.", "##.", ".#.", ".#.", "###"], 2: ["###", "..#", "###", "#..", "###"], 3: ["###", "..#", "###", "..#", "###"],
  4: ["#.#", "#.#", "###", "..#", "..#"], 5: ["###", "#..", "###", "..#", "###"], 6: ["###", "#..", "###", "#.#", "###"],
  7: ["###", "..#", ".#.", ".#.", ".#."], 8: ["###", "#.#", "###", "#.#", "###"], 9: ["###", "#.#", "###", "..#", "###"]
};
const RE_HEART = [".##.##.", "#w#####", "#######", ".#####.", "..###..", "...#..."];
const RE_GEM = ["..###..", ".#w###.", "#######", ".#####.", "..###..", "...#..."];
const RE_CROWN = ["#..#..#", "#.###.#", "#######", "#w#####", "#######"];
const RE_STAR = ["...#...", "..###..", "#######", ".#####.", "..###..", ".##.##.", "#.....#"];
const RE_SEASON = {
  J1: ["..#.#..", ".##.##.", "..###..", "...#...", "...#...", ".#.#.#.", "#######"],
  J2: ["#..#..#", ".#####.", ".#####.", "#######", ".#####.", ".#####.", "#..#..#"],
  J3: ["....###", "...####", "..#####", ".#####.", ".####..", "#.##...", "#......"],
  J4: ["#..#..#", ".#.#.#.", "..###..", "#######", "..###..", ".#.#.#.", "#..#..#"]
};
const RE_SEASON_COLOR = { J1: RE_GREEN, J2: "#efb662", J3: "#e99a66", J4: RE_CYAN };
const RE_STAR_COLOR = { F1: RE_YEL, F2: RE_PINK, F3: RE_CYAN, F4: RE_GREEN };
const RE_BAR = [RE_CYAN, RE_PINK, RE_GREEN];

function reBar(x, y, h, g) {
  const c = RE_BAR[g];
  return '<rect x="' + (x - 2.2) + '" y="' + y + '" width="4.4" height="' + h + '" fill="' + c + '"/>'
    + '<rect x="' + (x - 3.6) + '" y="' + f2(y + h * 0.3) + '" width="7.2" height="1.4" fill="#e9fff3"/>'
    + '<rect x="' + (x - 3.6) + '" y="' + f2(y + h * 0.68) + '" width="7.2" height="1.4" fill="#e9fff3"/>';
}

function retroInner(face) {
  const k = face[0], n = Number(face.slice(1));
  const num = c => corner(n, c || RE_PINK, RE_FONT, 5);
  let s = '<g shape-rendering="crispEdges">';
  if (k === "P") {
    if (n === 1) s += pix(RE_COIN, 20, 26, 4, RE_YEL, "#fbeec0") + pix(["#"], 20, 26, 1.6, "#b8860b");
    else s += DOTS[n].map(d => pix(RE_COIN, d[0], d[1], f2(DOT_R[n] * 0.4), RE_YEL, "#fbeec0")).join("");
    s += num();
  } else if (k === "B") {
    if (n === 1) s += '<rect x="16" y="8" width="8" height="38" fill="' + RE_GREEN + '"/>'
      + [14, 24, 34].map(y => '<rect x="13" y="' + y + '" width="14" height="2" fill="#e9fff3"/>').join("");
    else s += STICKS[n].map(st => reBar(st[0], st[1], st[2], st[3])).join("");
    s += num();
  } else if (k === "Z") {
    s += pix(RE_DIGIT[n], 21.5, 27.5, 4.2, RE_PINK) + pix(RE_DIGIT[n], 20, 26, 4.2, RE_CYAN);
  } else if (k === "W") {
    s += [[8, 14, 18], [12, 20, 20], [8, 26, 12]].map(l => '<rect x="' + l[0] + '" y="' + l[1] + '" width="' + l[2] + '" height="2.4" fill="' + RE_CYAN + '"/>'
      + '<rect x="' + (l[0] + l[2]) + '" y="' + (l[1] - 2.4) + '" width="2.4" height="2.4" fill="' + RE_CYAN + '"/>').join("")
      + '</g>' + txt(20, 43, 5.6, RE_YEL, WIND_NAMES[face], RE_FONT, 400) + '<g>';
  } else if (face === "DR") s += pix(RE_HEART, 20, 26, 3.6, RE_RED, "#f6c3cc");
  else if (face === "DG") s += pix(RE_GEM, 20, 26, 3.6, RE_GREEN, "#d9f4e4");
  else if (face === "DW") s += pix(RE_CROWN, 20, 26, 3.6, "#cfd8ea", "#f2f5fb");
  else if (k === "F") s += pix(RE_STAR, 20, 26, 3.6, RE_STAR_COLOR[face], "#fff") + num(RE_STAR_COLOR[face]);
  else if (k === "J") s += pix(RE_SEASON[face], 20, 26, 3.6, RE_SEASON_COLOR[face]) + num(RE_SEASON_COLOR[face]);
  return s + '</g>';
}

// =====================================================================
// THEME 4: FUTURISTISCH (Glas, Leuchtlinien)
// =====================================================================
const FU_FONT = "'Orbitron',ui-sans-serif,sans-serif";
const FU_CYAN = "#3ee8ff", FU_MAG = "#ff3fa4", FU_VIO = "#9d8bff", FU_MINT = "#5dffb0";
const FU = [FU_CYAN, FU_MAG, FU_VIO];

// Linie mit Leuchten: breite, blasse Linie unter einer dünnen, hellen
function glow(shape, color, w) {
  return shape.replace("/>", ' fill="none" stroke="' + color + '" stroke-width="' + ((w || 1.4) * 2.6) + '" opacity="0.22"/>')
    + shape.replace("/>", ' fill="none" stroke="' + color + '" stroke-width="' + (w || 1.4) + '" stroke-linecap="round" stroke-linejoin="round"/>');
}
function fuOrbit(x, y, r, c) {
  return glow('<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>', c, 1.3)
    + '<circle cx="' + x + '" cy="' + y + '" r="' + f2(r * 0.36) + '" fill="' + c + '"/>';
}
function fuColumn(x, y, h, g) {
  const c = [FU_CYAN, FU_MAG, FU_VIO][g === 1 ? 1 : (g === 0 ? 2 : 0)];
  const mid = y + h / 2;
  return glow('<rect x="' + (x - 2.8) + '" y="' + y + '" width="5.6" height="' + h + '" rx="2.8"/>', c, 1.2)
    + '<line x1="' + x + '" y1="' + f2(mid - h * 0.18) + '" x2="' + x + '" y2="' + f2(mid + h * 0.18) + '" stroke="' + FU_MAG + '" stroke-width="1.2" stroke-linecap="round"/>';
}
function fuHex(inner) {
  const pts = ring(20, 25, 12, null, 6, 30).map(p => f2(p[0]) + "," + f2(p[1])).join(" ");
  return glow('<polygon points="' + pts + '"/>', FU_MAG, 1.6) + inner;
}
const FU_WIND_ROT = { WO: 0, WS: 90, WW: 180, WN: 270 };

function futureInner(face) {
  const k = face[0], n = Number(face.slice(1));
  const num = c => corner(n, c || FU_CYAN, FU_FONT, 6);
  if (k === "P") {
    if (n === 1) {
      return glow('<circle cx="20" cy="26" r="12"/>', FU_CYAN, 1.3) + glow('<circle cx="20" cy="26" r="6.5"/>', FU_MAG, 1.2)
        + '<circle cx="20" cy="26" r="2.4" fill="' + FU_CYAN + '"/><circle cx="31" cy="21" r="1.8" fill="' + FU_VIO + '"/>' + num();
    }
    const pts = DOTS[n];
    let lines = "";
    for (let i = 1; i < pts.length; i++) {
      lines += '<line x1="' + pts[i - 1][0] + '" y1="' + pts[i - 1][1] + '" x2="' + pts[i][0] + '" y2="' + pts[i][1]
        + '" stroke="' + FU_CYAN + '" stroke-width="0.7" opacity="0.35"/>';
    }
    return lines + pts.map(d => fuOrbit(d[0], d[1], f2(DOT_R[n] * 0.82), FU[d[2]])).join("") + num();
  }
  if (k === "B") {
    if (n === 1) {
      return glow('<rect x="14" y="7" width="12" height="40" rx="6"/>', FU_CYAN, 1.4)
        + glow('<rect x="18" y="13" width="4" height="28" rx="2"/>', FU_MAG, 1.1) + num();
    }
    return STICKS[n].map(s => fuColumn(s[0], s[1], s[2], s[3])).join("") + num();
  }
  if (k === "Z") {
    const t = "0" + n;
    return txt(20, 31, 15, "none", t, FU_FONT, 800, ' stroke="' + FU_CYAN + '" stroke-width="3" opacity="0.3"')
      + txt(20, 31, 15, "#e8fdff", t, FU_FONT, 800);
  }
  if (k === "W") {
    const ch = [0, 7, 14].map(dx => glow('<polyline points="' + (9 + dx) + ',16 ' + (15 + dx) + ',23 ' + (9 + dx) + ',30"/>',
      dx === 14 ? FU_CYAN : "#2aa9c0", 1.8)).join("");
    return '<g transform="rotate(' + FU_WIND_ROT[face] + ' 20 23)">' + ch + '</g>'
      + txt(20, 45, 6.5, FU_MAG, WIND_NAMES[face], FU_FONT, 700, ' letter-spacing="1"');
  }
  if (face === "DR") return fuHex(glow('<polygon points="20,18 26.5,29.5 13.5,29.5"/>', "#ffffff", 1.2) + '<circle cx="20" cy="26" r="1.8" fill="' + FU_MAG + '"/>');
  if (face === "DG") return fuHex(glow('<circle cx="20" cy="25" r="5.5"/>', "#ffffff", 1.2) + '<circle cx="20" cy="25" r="1.8" fill="' + FU_MAG + '"/>');
  if (face === "DW") return fuHex(glow('<rect x="15.5" y="20.5" width="9" height="9" rx="1"/>', "#ffffff", 1.2) + '<circle cx="20" cy="25" r="1.8" fill="' + FU_MAG + '"/>');
  if (k === "F") {
    return [0, 60, 120].map(a => glow('<ellipse cx="20" cy="25" rx="12" ry="4.3" transform="rotate(' + a + ' 20 25)"/>', FU_VIO, 1.2)).join("")
      + '<circle cx="20" cy="25" r="2.6" fill="' + FU_CYAN + '"/>' + num(FU_VIO);
  }
  if (k === "J") {
    let s = "";
    if (face === "J1") s = glow('<circle cx="20" cy="25" r="6.5"/>', FU_MINT, 1.3) + glow('<ellipse cx="20" cy="25" rx="13" ry="3.6" transform="rotate(-20 20 25)"/>', FU_MINT, 1.1);
    else if (face === "J2") s = ring(20, 25, 11, null, 8, 0).map(p => glow('<line x1="' + f2(20 + (p[0] - 20) * 0.45) + '" y1="' + f2(25 + (p[1] - 25) * 0.45) + '" x2="' + f2(p[0]) + '" y2="' + f2(p[1]) + '"/>', FU_MINT, 1.3)).join("") + '<circle cx="20" cy="25" r="3" fill="' + FU_MINT + '"/>';
    else if (face === "J3") s = glow('<path d="M24 14 A11 11 0 1 0 24 36 A8.5 8.5 0 1 1 24 14 Z"/>', FU_MINT, 1.3);
    else s = ring(20, 25, 12, null, 6, 90).map(p => glow('<line x1="20" y1="25" x2="' + f2(p[0]) + '" y2="' + f2(p[1]) + '"/>', FU_MINT, 1.2)).join("") + glow('<polygon points="' + ring(20, 25, 5, null, 6, 30).map(p => f2(p[0]) + "," + f2(p[1])).join(" ") + '"/>', FU_MINT, 1.1);
    return s + num(FU_MINT);
  }
  return "";
}

// =====================================================================
// THEME 5: OZEAN (Perlmutt, Blasen, Seegras, Fische, Seesterne)
// =====================================================================
const OC_FONT = "'Quicksand',ui-rounded,system-ui,sans-serif";
const OC_TEAL = "#137a80", OC_CORAL = "#ff7a59", OC_SEA = "#2a9d6a", OC_DEEP = "#0d4f5c";
const OC = [OC_TEAL, OC_CORAL, OC_SEA];

function ocBubble(x, y, r, c) {
  return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="rgba(255,255,255,0.4)" stroke="' + c + '" stroke-width="1.7"/>'
    + '<path d="M' + f2(x - r * 0.55) + ' ' + f2(y - r * 0.05) + ' A' + f2(r * 0.55) + ' ' + f2(r * 0.55) + ' 0 0 1 ' + f2(x - r * 0.05) + ' ' + f2(y - r * 0.55)
    + '" stroke="' + c + '" stroke-width="1.1" fill="none" stroke-linecap="round"/>';
}
function ocWeed(x, y, h, g) {
  const c = [OC_TEAL, OC_CORAL, OC_SEA][g];
  return '<path d="M' + x + ' ' + (y + h) + ' Q' + (x + 3.6) + ' ' + f2(y + h * 0.83) + ' ' + x + ' ' + f2(y + h * 0.66)
    + ' T' + x + ' ' + f2(y + h * 0.33) + ' T' + x + ' ' + y + '" stroke="' + c + '" stroke-width="2.7" fill="none" stroke-linecap="round"/>';
}
function ocFish(body, outline) {
  const st = outline ? ' stroke="' + OC_TEAL + '" stroke-width="1.2"' : "";
  return '<polygon points="26,25 34,18 33,32" fill="' + body + '"' + st + ' stroke-linejoin="round"/>'
    + '<ellipse cx="18" cy="25" rx="10" ry="6.2" fill="' + body + '"' + st + '/>'
    + '<path d="M20 19.5 Q23 25 20 30.5" stroke="rgba(255,255,255,0.75)" stroke-width="1.3" fill="none"/>'
    + '<circle cx="12.5" cy="23.5" r="1.5" fill="' + OC_DEEP + '"/>';
}
function ocStar(color) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? 4.8 : 12;
    pts.push(f2(20 + r * Math.cos(a)) + "," + f2(25 + r * Math.sin(a)));
  }
  return '<polygon points="' + pts.join(" ") + '" fill="' + color + '" stroke="' + color + '" stroke-width="2" stroke-linejoin="round"/>'
    + [[20, 19], [15.5, 24], [24.5, 24], [17, 30], [23, 30], [20, 25]].map(d => '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="0.9" fill="rgba(255,255,255,0.85)"/>').join("");
}
function ocShell(color) {
  return '<path d="M20 13 L9 31 Q20 39 31 31 Z" fill="' + color + '" stroke="' + color + '" stroke-width="1.5" stroke-linejoin="round"/>'
    + [-8, -4, 0, 4, 8].map(dx => '<line x1="20" y1="14" x2="' + (20 + dx * 1.2) + '" y2="' + (34 - Math.abs(dx) * 0.4) + '" stroke="rgba(255,255,255,0.7)" stroke-width="0.9"/>').join("")
    + '<rect x="16.5" y="34" width="7" height="3" rx="1.2" fill="' + color + '"/>';
}
const OC_STAR = { F1: OC_CORAL, F2: "#f2b84b", F3: "#e86aa6", F4: "#8f7ee0" };
const OC_SHELL = { J1: "#f4a596", J2: "#f2c14e", J3: "#e8935a", J4: "#7fc7d4" };

function oceanInner(face) {
  const k = face[0], n = Number(face.slice(1));
  const num = c => corner(n, c || OC_TEAL, OC_FONT, 7);
  if (k === "P") {
    if (n === 1) return ocBubble(20, 26, 11, OC_TEAL) + ocBubble(29, 13, 2.8, OC_TEAL) + num();
    return DOTS[n].map(d => ocBubble(d[0], d[1], f2(DOT_R[n] * 0.88), OC[d[2]])).join("") + num();
  }
  if (k === "B") {
    if (n === 1) return ocWeed(20, 7, 40, 2) + ocWeed(13, 20, 27, 2) + ocWeed(27, 16, 31, 0) + num();
    return STICKS[n].map(s => ocWeed(s[0], s[1], s[2], s[3])).join("") + num();
  }
  if (k === "Z") {
    return txt(20, 31, 24, OC_CORAL, n, OC_FONT, 700)
      + '<path d="M11 41 q4.5 -4 9 0 t9 0" stroke="' + OC_TEAL + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>' + num();
  }
  if (k === "W") {
    return '<g fill="none" stroke="' + OC_TEAL + '" stroke-width="2.2" stroke-linecap="round">'
      + '<path d="M8 25 C11 17 19 13 24 17 C27 20 25 24 21 23"/><path d="M7 30 C12 27 16 27 20 30 S28 33 33 30"/></g>'
      + txt(20, 44, 7.5, OC_DEEP, WIND_NAMES[face], OC_FONT, 700, ' letter-spacing="1"')
      + corner(WIND_LETTER[face], OC_TEAL, OC_FONT, 7);
  }
  if (face === "DR") return ocFish(OC_CORAL);
  if (face === "DG") return ocFish(OC_SEA);
  if (face === "DW") return ocFish("#f7fcff", true);
  if (k === "F") return ocStar(OC_STAR[face]) + num(OC_STAR[face]);
  if (k === "J") return ocShell(OC_SHELL[face]) + num(OC_SHELL[face]);
  return "";
}

// =====================================================================
// THEME-LISTE
// =====================================================================
const THEMES = {
  classic: {
    get name() { return t("theme.classic"); }, get desc() { return t("theme.classic.d"); }, inner: classicInner, sample: "DR",
    icon: { bg: "#1d5c3b", face: "#f6f0e1", edge: "#2f8a58", radius: 4 },
    effect: "flash", sound: "classic"
  },
  nature: {
    get name() { return t("theme.nature"); }, get desc() { return t("theme.nature.d"); }, inner: natureInner, sample: "F1",
    icon: { bg: "#55703c", face: "#ebcf9d", edge: "#946232", radius: 4 },
    effect: "leaves", sound: "nature"
  },
  retro: {
    get name() { return t("theme.retro"); }, get desc() { return t("theme.retro.d"); }, inner: retroInner, sample: "F1",
    icon: { bg: "#2a0d47", face: "#1d0b33", edge: "#ff4fd8", radius: 0 },
    effect: "pixels", sound: "retro"
  },
  future: {
    get name() { return t("theme.future"); }, get desc() { return t("theme.future.d"); }, inner: futureInner, sample: "DR",
    icon: { bg: "#08101f", face: "#10263a", edge: "#3ee8ff", radius: 4 },
    effect: "scan", sound: "future"
  },
  ocean: {
    get name() { return t("theme.ocean"); }, get desc() { return t("theme.ocean.d"); }, inner: oceanInner, sample: "WO",
    icon: { bg: "#0e5d69", face: "#f3f8fa", edge: "#7cc8c5", radius: 6 },
    effect: "bubbles", sound: "ocean"
  }
};

let themeId = "classic";
try { const t = localStorage.getItem("mj_theme"); if (t && THEMES[t]) themeId = t; } catch (e) {}

const svgCache = {};
function tileSVG(face, id) {
  const th = id || themeId;
  const key = th + ":" + LANG + ":" + face;
  if (!svgCache[key]) {
    svgCache[key] = '<svg viewBox="0 0 40 52" xmlns="http://www.w3.org/2000/svg">' + THEMES[th].inner(face) + '</svg>';
  }
  return svgCache[key];
}

// Schriften erst laden, wenn ein Theme sie braucht
const loadedFonts = {};
function loadFonts(id) {
  // Die Schriften liegen auf dem eigenen Server (kein Google-Aufruf, datenschutzfreundlich).
  // Fehlt die Datei (Skript schriften_holen.py noch nicht ausgeführt), werden Ersatzschriften benutzt.
  if (loadedFonts[id]) return;
  loadedFonts[id] = true;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = "/static/fonts/" + id + ".css";
  document.head.appendChild(l);
}

// ---- Hintergrund-Dekoration je Theme
function bgDecor(id) {
  if (id === "nature") {
    const leaf = '<path d="M0 0 C60 10 110 60 120 140 C60 130 10 80 0 0 Z" fill="rgba(18,38,14,0.55)"/>'
      + '<path d="M6 8 C50 40 85 85 112 132" stroke="rgba(120,160,80,0.35)" stroke-width="2" fill="none"/>';
    return '<svg viewBox="0 0 130 150" style="right:-30px;top:-20px;width:240px;transform:rotate(100deg)">' + leaf + '</svg>'
      + '<svg viewBox="0 0 130 150" style="left:-40px;bottom:-30px;width:280px;transform:rotate(-80deg)">' + leaf + '</svg>'
      + '<svg viewBox="0 0 130 150" style="right:-50px;bottom:10%;width:200px;transform:rotate(200deg);opacity:0.7">' + leaf + '</svg>';
  }
  if (id === "retro") {
    let stars = "";
    for (let i = 0; i < 40; i++) {
      const x = (i * 37) % 100, y = (i * 53) % 60, s = i % 3 === 0 ? 0.6 : 0.35;
      stars += '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="#fff" opacity="' + (0.4 + (i % 4) * 0.15) + '"/>';
    }
    let grid = "";
    for (let i = -10; i <= 10; i++) grid += '<line x1="50" y1="0" x2="' + (50 + i * 12) + '" y2="100" stroke="#9a4f93" stroke-width="0.22"/>';
    for (let j = 0; j < 7; j++) { const y = Math.pow(j / 6, 1.8) * 100; grid += '<line x1="0" y1="' + y + '" x2="100" y2="' + y + '" stroke="#9a4f93" stroke-width="0.25"/>'; }
    let sun = '<defs><linearGradient id="rs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8b65a"/><stop offset="1" stop-color="#c0567a"/></linearGradient></defs>'
      + '<circle cx="50" cy="50" r="48" fill="url(#rs)" opacity="0.5"/>';
    for (let k = 0; k < 6; k++) sun += '<rect x="0" y="' + f2(26 + k * 4.2) + '" width="100" height="' + f2(1 + k * 0.55) + '" fill="#1b0d33"/>';
    return '<svg viewBox="0 0 100 60" preserveAspectRatio="none" style="inset:0;width:100%;height:70%">' + stars + '</svg>'
      + '<svg viewBox="0 0 100 50" style="left:50%;bottom:28%;width:min(70vw,460px);transform:translateX(-50%)">' + sun + '</svg>'
      + '<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="left:0;bottom:0;width:100%;height:30%;background:linear-gradient(#1f0d38,#0c061c)">' + grid + '</svg>';
  }
  if (id === "future") {
    const hex = '<defs><pattern id="hx" width="28" height="48.5" patternUnits="userSpaceOnUse" patternTransform="scale(1.2)">'
      + '<path d="M14 0 L28 8 L28 24 L14 32 L0 24 L0 8 Z M14 32 L14 48.5" fill="none" stroke="rgba(62,232,255,0.07)" stroke-width="1"/></pattern></defs>'
      + '<rect width="100%" height="100%" fill="url(#hx)"/>';
    const circuit = '<path d="M0 20 H90 L120 50 H230" stroke="rgba(62,232,255,0.35)" stroke-width="1.5" fill="none"/><circle cx="234" cy="50" r="4" stroke="rgba(62,232,255,0.5)" fill="none" stroke-width="1.5"/>'
      + '<path d="M0 60 H50 L70 80 H140" stroke="rgba(157,139,255,0.3)" stroke-width="1.2" fill="none"/><circle cx="143" cy="80" r="3" stroke="rgba(157,139,255,0.5)" fill="none"/>';
    return '<svg style="inset:0;width:100%;height:100%">' + hex + '</svg>'
      + '<svg viewBox="0 0 240 100" style="right:0;top:6%;width:300px;transform:scaleX(-1)">' + circuit + '</svg>'
      + '<svg viewBox="0 0 240 100" style="left:0;bottom:4%;width:280px">' + circuit + '</svg>';
  }
  if (id === "ocean") {
    const weed = (c) => '<path d="M20 200 Q35 160 20 120 T20 40 T25 0" stroke="' + c + '" stroke-width="7" fill="none" stroke-linecap="round"/>'
      + '<path d="M45 200 Q30 170 45 140 T45 80" stroke="' + c + '" stroke-width="6" fill="none" stroke-linecap="round"/>';
    let bubbles = "";
    [[8, 70, 3], [12, 55, 2], [6, 40, 4], [92, 65, 3], [88, 48, 2], [94, 30, 3.5]].forEach(b => {
      bubbles += '<circle cx="' + b[0] + '%" cy="' + b[1] + '%" r="' + (b[2] * 3) + '" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>';
    });
    return '<svg style="inset:0;width:100%;height:100%">' + bubbles + '</svg>'
      + '<svg viewBox="0 0 70 200" style="left:-6px;bottom:-10px;height:46%">' + weed("rgba(30,140,90,0.7)") + '</svg>'
      + '<svg viewBox="0 0 70 200" style="right:-6px;bottom:-10px;height:38%;transform:scaleX(-1)">' + weed("rgba(30,140,90,0.6)") + '</svg>';
  }
  return "";
}

// ---- Effekt beim Paar (an der Stelle der entfernten Kachel)
function pairEffect(pos, board) {
  const cx = pos.cx, cy = pos.cy;
  const add = (cls, style) => {
    const d = document.createElement("div");
    d.className = "fx " + cls;
    d.style.cssText = "left:" + cx + "px;top:" + cy + "px;" + (style || "");
    board.appendChild(d);
    setTimeout(() => d.remove(), 1100);
  };
  const eff = THEMES[themeId].effect;
  if (eff === "flash") add("fx-flash");
  else if (eff === "leaves") {
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 30;
      add("fx-leaf", "--dx:" + Math.round(Math.cos(a) * r) + "px;--dy:" + Math.round(Math.sin(a) * r - 15) + "px;--rot:" + Math.round(Math.random() * 360) + "deg;background:" + (i % 2 ? "#5e9a3e" : "#8bbf4d"));
    }
  } else if (eff === "pixels") {
    const cols = ["#d978c4", "#7cd6d8", "#f2cf6b", "#7fdca4"];
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 30;
      add("fx-pix", "--dx:" + Math.round(Math.cos(a) * r) + "px;--dy:" + Math.round(Math.sin(a) * r) + "px;--rot:0deg;background:" + cols[i % 4]);
    }
  } else if (eff === "scan") {
    add("fx-scan", "top:" + pos.top + "px;width:" + pos.w + "px;margin-left:" + (-pos.w / 2) + "px;--scan:" + pos.h + "px");
  } else if (eff === "bubbles") {
    for (let i = 0; i < 7; i++) {
      add("fx-bubble", "--dx:" + Math.round((Math.random() - 0.5) * 30) + "px;--dy:" + Math.round(-50 - Math.random() * 40) + "px;--rot:0deg;animation-delay:" + (i * 60) + "ms;width:" + (6 + i % 3 * 3) + "px;height:" + (6 + i % 3 * 3) + "px");
    }
  }
}
