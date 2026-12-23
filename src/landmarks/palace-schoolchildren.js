/* Palace of Schoolchildren (1983, until 2009 the Republican Palace of Pioneers), Dostyk Avenue 114: a spiral of curved
   wings round a drum with a golden dome, and the observatory tower. Outlines and most heights from OpenStreetMap, the
   west front from the photos in reference/palace-schoolchildren/. See docs/sights/palace-schoolchildren.md.
   The dome and the tower are taller here than the 35 and 40 m of the map: four photographs, fitted together against the
   mapped plan, agree on about 41 and 53 m.
   Local x is south, local z is west, out of the main door; points are written in world metres and turned by P().
   Heights are from the ground at the door.
   Estimated: heights inside the walls, the stair (number of steps), low garden walls, flagpoles, spruces, night look.
   No photo seen of the north, east and south sides: they are kept plain. The bronze statue before the palace is left
   out, because its place is not mapped. */
import { glass, lit, part, rt } from '../city.js';
import * as THREE from 'three';
import { KERB } from '../map.js';
import { W } from '../world.js';
import { YEAR } from '../era.js';

const AX = 1291.8,
  AZ = 2006.5,
  P = ([x, z]) => [z - AZ, AX - x];

/* ---------- outlines, OpenStreetMap ---------- */
const ring = (t) =>
  t
    .trim()
    .split(/\s+/)
    .map((s) => P(s.split(',').map(Number)));
// the drum, from its join with the north wing round the west to the corner of the entrance
const DRUM = ring(`1283.8,1957.2 1283.9,1958 1281.8,1959 1279.9,1960.2 1277.9,1961.9 1276,1963.7 1274.4,1965.8
  1273.2,1967.3 1271.7,1969.7 1270.7,1969.3 1270.2,1971 1269.7,1973.5 1269.5,1975.7 1269.4,1978.2 1269.5,1980.7
  1270.2,1984.1 1270.7,1986.4 1269.7,1986.8 1270.7,1988.6 1271.9,1990.8 1273.4,1992.6 1275.7,1994.6 1278.1,1996.5
  1280.7,1997.9 1283.4,1998.8 1285.9,1999.3 1288.2,1999.6 1291.5,2000`);
const LINK = ring('1291.5,2000 1292.2,2010.2 1292.3,2012');
const DRUM_BACK = ring(`1292.3,2012 1295.1,2009.6 1297.7,2006.9 1301.3,2002.9 1304.2,1999.4 1305.8,1997.1 1308.7,1998.4
  1310,1995.2 1310.5,1992.1 1310.8,1989.1 1310.8,1985.6 1329.7,1984.7 1329.8,1987.6 1329.7,1991.3 1338.9,1991.5
  1338.9,1987.5 1338.7,1984.3 1330.4,1984.6 1329.4,1983.3 1313.5,1965.5 1311.7,1967.1 1308.7,1964.1 1306.9,1962.7
  1304.1,1961 1300.5,1959.4 1297.9,1958.5 1294.2,1957.5 1289.4,1957.1 1283.8,1957.2`);
// the big south wing: its hollow side to the plaza, then its end and its outer side
const SOUTH = ring(`1292.3,2012 1288.5,2015 1284,2017.9 1277.7,2021.4 1272.1,2023.9 1267.3,2025.4 1261.7,2026.6
  1255.5,2027.4 1249.4,2027.5 1243.3,2027.3 1237.9,2026.7 1232.3,2025.1 1224.3,2022.6 1223.3,2022.4 1222.2,2023
  1221.5,2023.9 1217.3,2034 1216.1,2035 1211.2,2036`);
const SOUTH_BACK = ring(`1211.2,2036 1209.5,2037.3 1209.6,2038.7 1213.6,2043 1218.4,2045 1228.1,2048 1241.9,2050
  1255.7,2050.3 1268.9,2048.4 1282.2,2044.4 1296.7,2037.4 1308,2029.2 1313.8,2023.7 1319.3,2017.6 1309.2,2009.3
  1301.3,2002.9 1292.3,2012`);
const NORTH = ring('1280.7,1920.4 1281.5,1930 1283.4,1952.3 1283.8,1957.2');
const NORTH_BACK = ring(`1283.8,1957.2 1289.4,1957.1 1297.9,1958.5 1304.1,1961 1308.7,1964.1 1311.7,1967.1
  1330.9,1950.1 1340,1942.4 1334,1936.5 1328.5,1932 1318.3,1926.1 1307.8,1922.3 1295,1920.4 1288.3,1920.2
  1280.7,1920.4`);
/* the parts behind: outline, bottom, top */
const REAR = [
  [
    '1329.4,1983.3 1346.8,1967.9 1330.9,1950.1 1340,1942.4 1369.8,1974.3 1374.3,1979.8 1367.4,1980.2 1358,1982.8 1338.7,1984.3 1330.4,1984.6',
    null,
    22,
  ],
  ['1329.4,1983.3 1313.5,1965.5 1330.9,1950.1 1346.8,1967.9', null, 24],
  [
    '1319.3,2017.6 1313.8,2023.7 1321.9,2031.3 1325.3,2027.2 1331.9,2017 1335,2010.8 1337,2004.6 1338.3,1997.7 1329.2,1996.9 1327.6,2003.7 1324.3,2011',
    null,
    17,
  ],
  ['1329.7,1991.3 1329.2,1996.9 1338.3,1997.7 1338.9,1991.5', 3.4, 17],
  [
    '1335,2010.8 1331.9,2017 1325.3,2027.2 1318.5,2035 1323.9,2040 1316.8,2046.9 1312.5,2050 1317.7,2061 1330.1,2051.5 1331,2052.6 1338.9,2044.3 1347.7,2032.5 1354.8,2018.8',
    null,
    11.4,
  ],
  [
    '1312.5,2050 1300.5,2057.5 1284.9,2064.1 1273.3,2066.7 1263.1,2069 1262.2,2070.5 1263.8,2073 1270.5,2071.6 1274.8,2081.5 1277.9,2095.3 1285.5,2094.7 1300.1,2089.9 1311,2085.1 1324.3,2077.5 1323.4,2075.4 1329.2,2070.8 1329.3,2068.4 1327.3,2067.6 1322.1,2070.9 1317.7,2061',
    null,
    19.4,
  ],
].map(([t, y0, y1]) => ({ r: ring(t), y0, y1 }));
/* the screen of metal fins hangs in three shells, each starting in front of the one before */
const SHELLS = [
  ring('1283.4,1956.9 1281.1,1958.4 1278.3,1960.6 1275.3,1963.4 1273.2,1965.9 1271.5,1968.5'),
  ring('1270.8,1966.7 1269.4,1971.2 1268.8,1975.1 1268.6,1979.3 1269.3,1983.6 1269.8,1985.6'),
  ring(`1268.2,1984.8 1269.5,1988.1 1271.4,1991.4 1274.4,1994.6 1278.3,1997.5 1282.7,1999.4 1287.2,2000.4 1288.7,2000.6
    1289.7,2001.2 1290.1,2002.2 1290.4,2006.6 1290.6,2012.6`),
];
const DOME = P([1291.3, 1980]),
  TOWER = P([1310.9, 2006.3]),
  CROWN = P([1295.8, 2002.7]);
/* ---------- heights ---------- */
const F = 2.7, // the sill of the main doors
  SILL = 0.5, // granite below, shell rock above
  C0 = 7.6, // the stone band between the tall windows and the top floor
  C1 = 9.4,
  B0 = 11.8, // the fins
  B1 = 17.2,
  RS = 16.8, // roofs
  UN = 4.3, // the north wing stands one storey taller than the south wing
  RN = RS + UN,
  RD = 17,
  SHEET = 18.6; // the top of the painted upper sheet

/* round skylights: x, z, radius, foot */
const LIGHTS = [
  ...[
    [1288, 2033.7],
    [1281.5, 2036.1],
    [1275.2, 2039],
    [1220.7, 2038.2],
    [1227.1, 2040.4],
    [1233.8, 2042],
    [1240.7, 2042.9],
    [1247.6, 2043.3],
    [1254.4, 2043.2],
    [1261.3, 2042.8],
  ].map((p) => [...P(p), 3.2, RS]),
  ...[
    [1259.8, 2033.7],
    [1229.7, 2031],
    [1277.8, 2028.5],
  ].map((p) => [...P(p), 2.6, RS]),
  ...[
    [1312.9, 1974.4],
    [1307, 1968],
    [1299.5, 1963.4],
  ].map((p) => [...P(p), 2.8, 17]),
];

/* ---------- colours ---------- */
const METAL = '#bdbfbd',
  METAL2 = '#9c9e9b',
  STONE = '#ddd3c1',
  PINK = '#b98a7c',
  ROOF = '#77746d',
  OLD = YEAR < 2010; // the tower's copper dome was still brown then, today it is green

/* ---------- painted sheets ---------- */
/* shell rock slabs, upright, with rain streaks */
function slabs(g, x, y, w, h, sw, sh) {
  const n = Math.max(1, Math.round(w / sw)),
    m = Math.max(1, Math.round(h / sh));
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const c = ['#d3c8b3', '#cbbfaa', '#d8cdb9', '#c6bba7', '#d0c4ad'][(rt() * 5) | 0];
      part(g, 'rgba(70,58,44,1)', 104, x + (i * w) / n, y + (j * h) / m, w / n, h / m);
      part(g, c, 140, x + (i * w) / n, y + (j * h) / m, w / n - 0.8, h / m - 0.8);
    }
  for (let i = 0; i < (w * h) / 260; i++) {
    g.fillStyle = rt() < 0.55 ? 'rgba(80,64,46,.1)' : 'rgba(255,250,236,.12)';
    g.fillRect(x + rt() * w, y + rt() * h, 1 + rt() * 2, 1 + rt() * 9);
  }
}
const win = (g, e, x, y, w, h, split, p) => {
  glass(g, x, y, w, h, '#a5a59f', split);
  lit(e, x, y, w, h, p);
};
/* two bays of 4.5 m, from SILL to C0: a low window, a grey marble panel, a tall window, between paired piers */
function lower(g, e, W0, H0) {
  const k = H0 / (C0 - SILL),
    Y = (v) => (C0 - v) * k,
    w = W0 / 2;
  slabs(g, 0, 0, W0, H0, 26, 60);
  for (let i = 0; i < 2; i++) {
    const x = i * w + 46,
      b = w - 92;
    part(g, '#a99c88', 84, x - 6, Y(7.4), b + 12, Y(1.3) - Y(7.4));
    win(g, e, x, Y(7.25), b, Y(4.45) - Y(7.25), 2, 0.4);
    part(g, '#a39d9c', 120, x, Y(4.35), b, Y(3.3) - Y(4.35));
    for (let q = 0; q < 26; q++) {
      g.fillStyle = q % 2 ? 'rgba(235,228,228,.2)' : 'rgba(70,60,66,.16)';
      g.fillRect(x + rt() * b * 0.9, Y(4.35) + rt() * 70, 5 + rt() * 14, 1 + rt() * 4);
    }
    win(g, e, x, Y(3.2), b, Y(1.5) - Y(3.2), 3, 0.35);
    // the groove down the middle of each pair of piers
    part(g, '#94866f', 70, i * w - 3, 0, 6, H0);
    part(g, '#94866f', 70, (i + 1) * w - 3, 0, 6, H0);
  }
}
/* two bays from C1 to SHEET: the top floor's windows and the tall parapet with low arches, open or only drawn */
const upper = (open) => (g, e, W0, H0) => {
  const k = H0 / (SHEET - C1),
    Y = (v) => (SHEET - v) * k,
    w = W0 / 2;
  slabs(g, 0, 0, W0, H0, 64, 24);
  for (let i = 0; i < 2; i++) {
    const x = i * w;
    win(g, e, x + 26, Y(11.75), w - 52, Y(9.65) - Y(11.75), 3, 0.35);
    const arch = (a, c, v) => {
      const cx = x + w / 2,
        r = w / 2 - 34 + a,
        top = Y(15.2) - a,
        foot = Y(14.05) + a;
      for (const [q, f] of [
        [g, c],
        [null, null],
      ]) {
        if (!q) continue;
        q.fillStyle = f;
        q.beginPath();
        q.moveTo(cx - r, foot);
        q.lineTo(cx - r, foot - 24);
        q.quadraticCurveTo(cx - r * 0.55, top, cx, top);
        q.quadraticCurveTo(cx + r * 0.55, top, cx + r, foot - 24);
        q.lineTo(cx + r, foot);
        q.fill();
      }
      return v;
    };
    arch(5, '#a89b86');
    arch(0, open ? '#38332d' : '#cbbfaa');
  }
  part(g, '#b3a792', 90, 0, Y(12.35), W0, 5);
  part(g, '#e2d8c6', 170, 0, Y(13.15), W0, Y(12.45) - Y(13.15));
  part(g, '#8f8472', 100, 0, Y(12.45), W0, 3);
};
/* plain slabs, 4 by 4 m */
const rock = (g, e, W0, H0) => slabs(g, 0, 0, W0, H0, 60, 128);
/* pink Kordai granite blocks, 4 by 2 m */
function granite(g, e, W0, H0) {
  for (let j = 0; j < 4; j++)
    for (let i = -1; i < 6; i++) {
      const x = ((i + (j % 2) * 0.5) * W0) / 5,
        y = (j * H0) / 4;
      part(g, '#6f5148', 90, x, y, W0 / 5, H0 / 4);
      part(g, ['#b88b7d', '#ad7f72', '#c09587', '#b28577'][(rt() * 4) | 0], 140, x, y, W0 / 5 - 2, H0 / 4 - 2);
    }
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = ['rgba(60,40,38,.2)', 'rgba(240,214,204,.22)', 'rgba(120,80,72,.2)'][i % 3];
    g.fillRect(rt() * W0, rt() * H0, 1 + rt() * 2, 1 + rt() * 2);
  }
}
/* one rib of the dome, 7 plates wide and 12 rows high: gilded plates hung like scales */
function scales(g, e, W0, H0) {
  part(g, '#6a5118', 60, 0, 0, W0, H0);
  const w = W0 / 7,
    h = H0 / 12;
  let last = '';
  for (let j = 0; j < 12; j++)
    for (let i = -1; i < 7; i++) {
      const x = (i + (j % 2) * 0.5) * w,
        y = j * h,
        t = rt();
      const c = t < 0.14 ? '#fff6c4' : t < 0.42 ? '#ecd795' : t < 0.76 ? '#d8bf78' : '#b39b5c';
      // the first and the last plate of a shifted row are one, cut by the edge of the sheet
      if (i < 0) last = c;
      part(g, i === 6 && j % 2 ? last : c, 140, x + 2, y, w - 5, h - 6);
      g.fillStyle = 'rgba(255,248,200,.4)';
      g.fillRect(x + 2, y + h - 11, w - 5, 4);
      g.fillStyle = 'rgba(70,45,5,.3)';
      g.fillRect(x + 2, y, w - 5, 5);
    }
}
/* the entrance: [x, y, w, h] on 512 units */
const DOOR = [0, 0, 128, 300],
  SIGN = [0, 320, 512, 112],
  PIER = [140, 0, 60, 300],
  STRIP = [210, 0, 300, 160];
function entrance(g, e, W0, H0) {
  part(g, '#cabd9f', 128, 0, 0, W0, H0);
  {
    const [x, y, w, h] = DOOR;
    part(g, '#c98a34', 130, x, y, w, h);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = i % 2 ? 'rgba(110,60,10,.14)' : 'rgba(255,214,140,.14)';
      g.fillRect(x + rt() * w, y, 1 + rt() * 2, h);
    }
    // a diamond light above, slanting boards below
    for (const [q, c] of [
      [g, '#3a4a50'],
      [e, 'rgba(255,205,130,.9)'],
    ]) {
      q.fillStyle = c;
      q.beginPath();
      q.moveTo(x + 64, y + 14);
      q.lineTo(x + 116, y + 66);
      q.lineTo(x + 64, y + 118);
      q.lineTo(x + 12, y + 66);
      q.fill();
    }
    g.strokeStyle = 'rgba(95,52,12,.6)';
    g.lineWidth = 3;
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(x + 64, y + 150 + i * 36);
        g.lineTo(x + 64 + s * 58, y + 186 + i * 36);
        g.stroke();
      }
    part(g, '#5c3410', 70, x + 62, y + 124, 4, h - 124);
    part(g, '#7c4a16', 90, x, y + 122, w, 5);
    part(g, '#3f3a34', 180, x + 48, y + 196, 5, 30);
    part(g, '#3f3a34', 180, x + 75, y + 196, 5, 30);
  }
  {
    const [x, y, w, h] = PIER;
    for (let j = 0; j < 12; j++) {
      part(g, '#8e8061', 80, x, y + (j * h) / 12, w, h / 12);
      part(g, '#e6dabb', 150, x, y + (j * h) / 12, w, h / 12 - 5);
    }
  }
  {
    const [x, y, w, h] = SIGN;
    part(g, '#ddcda4', 150, x, y, w, h);
    part(g, '#efe2bf', 180, x, y, w, 12);
    part(g, '#b3a47d', 120, x, y + h - 8, w, 8);
    if (YEAR >= 2010) {
      g.font = '700 40px "Golos Text",Arial,sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#7a6330';
      g.fillText('АЛМАТЫ ОҚУШЫЛАР САРАЙЫ', x + w / 2, y + h / 2 + 2, w - 60);
    }
  }
  {
    const [x, y, w, h] = STRIP;
    part(g, '#c8bca6', 140, x, y, w, h);
    for (let i = 0; i < 3; i++) win(g, e, x + 14 + i * 98, y + 12, 76, h - 24, 2, 1);
  }
}

/* ---------- helpers ---------- */
/* one upright quad from a to b, facing left of the way from a to b when s is 1 */
function side(B, mat, a, b, y0, y1, n, color, uv) {
  B.quad(mat, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [n[0], 0, n[1]], color, uv);
}
const edge = (a, b) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return { l, u };
};
/* +1 or -1: which side of an outline is outside */
const turn = (r) =>
  r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) > 0 ? 1 : -1;
const out = (u, t) => [u[1] * t, -u[0] * t];
/* a line moved out by d, with mitred corners */
function shift(line, t, d) {
  return line.map((p, i) => {
    const a = i ? out(edge(line[i - 1], p).u, t) : null,
      b = i < line.length - 1 ? out(edge(p, line[i + 1]).u, t) : a,
      c = a || b,
      k = d / Math.max(0.45, 1 + c[0] * b[0] + c[1] * b[1]);
    return [p[0] + (c[0] + b[0]) * k, p[1] + (c[1] + b[1]) * k];
  });
}
/* a wall along a line; the sheet is `wide` metres across and shows y from v0 to v1 */
function wall(B, mat, line, t, y0, y1, color, wide, v0, v1) {
  let L = 0;
  for (let i = 1; i < line.length; i++) L += edge(line[i - 1], line[i]).l;
  const k = Math.max(1, Math.round((L / wide) * 2)) / 2 / L,
    v = (y) => (y - v0) / (v1 - v0);
  let s = 0;
  for (let i = 1; i < line.length; i++) {
    const { l, u } = edge(line[i - 1], line[i]);
    if (l < 0.02) continue;
    side(B, mat, line[i - 1], line[i], y0, y1, out(u, t), color, [
      s * k,
      v(y0),
      (s + l) * k,
      v(y0),
      (s + l) * k,
      v(y1),
      s * k,
      v(y1),
    ]);
    s += l;
  }
}
/* a band standing out from a line: face, top and underside */
function band(B, mat, line, t, d0, d1, y0, y1, color, under = '#8d8474') {
  const a = shift(line, t, d0),
    b = shift(line, t, d1);
  wall(B, mat, b, t, y0, y1, color, 4, 0, 4);
  for (let i = 1; i < line.length; i++)
    for (const [y, up, c] of [
      [y1, 1, color],
      [y0, -1, under],
    ])
      B.quad(
        'plain',
        [a[i - 1][0], y, a[i - 1][1]],
        [a[i][0], y, a[i][1]],
        [b[i][0], y, b[i][1]],
        [b[i - 1][0], y, b[i - 1][1]],
        [0, up, 0],
        c,
      );
  for (const [i, s] of [
    [0, -1],
    [line.length - 1, 1],
  ]) {
    const { u } = s < 0 ? edge(line[0], line[1]) : edge(line[i - 1], line[i]);
    side(B, 'plain', a[i], b[i], y0, y1, [u[0] * s, u[1] * s], color);
  }
}
function lid(B, r, y, color, up = 1) {
  for (const t of THREE.ShapeUtils.triangulateShape(
    r.map(([x, z]) => new THREE.Vector2(x, z)),
    [],
  )) {
    const [a, b, c] = t.map((i) => [r[i][0], y, r[i][1]]);
    B.quad('plain', a, b, c, c, [0, up, 0], color);
  }
}
/* the same outline without the point where its two halves meet */
const whole = (a, b) => [...a, ...b.slice(1, -1)];
const low = (r, ground) => Math.min(0, ...r.map((p) => ground(...p))) - 0.6;

/* ---------- the building ---------- */
function front(B, line, t, top, sheet, ground, up = 0) {
  const y = low(line, ground),
    foot = up ? 0.9 : SILL;
  wall(B, 'dsGranite', shift(line, t, 0.12), t, y, foot, '#fff', 4, 0, 2);
  band(B, 'plain', line, t, 0, 0.16, foot - 0.1, foot, '#c79d90');
  // where the ground falls away to the north there is one more row of windows
  if (up) wall(B, 'dsLower', line, t, foot, SILL + up, '#fff', 9, SILL, C0);
  wall(B, 'dsLower', line, t, SILL + up, C0 + up, '#fff', 9, SILL + up, C0 + up);
  wall(B, sheet, line, t, C1 + up, top, '#fff', 9, C1 + up, SHEET + up);
  band(B, 'dsRock', line, t, 0, 0.7, C0 + up, C1 + up, '#fff');
  band(B, 'plain', line, t, 0, 0.35, 12.4 + up, 13 + up, '#d9cfbc');
  band(B, 'plain', line, t, -0.4, 0.18, top, top + 0.22, '#c9bfae');
}
function back(B, line, t, top, ground, y0 = null) {
  const y = y0 ?? low(line, ground);
  if (y0 === null) wall(B, 'dsGranite', line, t, y, SILL, '#fff', 4, 0, 2);
  // two storeys of windows as on the front, then bare stone: no photo seen
  for (let a = y0 ?? SILL; a < top - 0.1; a += C0 - SILL) {
    const b = Math.min(top, a + C0 - SILL);
    if (b - a > 7 && y0 === null) wall(B, 'dsLower', line, t, a, b, '#fff', 9, a, a + C0 - SILL);
    else wall(B, 'dsRock', line, t, a, b, '#fff', 4, 0, 4);
  }
}
/* metal fins between two rails, in front of a dark gallery */
function shell(B, line, t, first) {
  const skin = shift(line, t, 0.1);
  band(B, 'plain', line, t, -0.75, 0.1, B0, B0 + 0.42, METAL, '#8b8a85');
  band(B, 'plain', line, t, -0.75, 0.1, B1 - 0.62, B1, METAL);
  band(B, 'plain', line, t, -0.6, -0.5, B1 - 1.1, B1 - 0.62, METAL2);
  let next = first;
  // a smooth plate where a shell begins in front of the last one
  const { u } = edge(skin[0], skin[1]),
    e = [skin[0][0] + u[0] * 1.3, skin[0][1] + u[1] * 1.3];
  if (first > 1) {
    side(B, 'plain', skin[0], e, B0, B1, out(u, t), '#c2c4c3');
    const n = out(u, t),
      q = [skin[0][0] - n[0] * 0.85, skin[0][1] - n[1] * 0.85];
    side(B, 'plain', q, skin[0], B0, B1, [-u[0], -u[1]], '#b4b6b4');
  }
  let s = 0;
  for (let i = 1; i < skin.length; i++) {
    const { l, u } = edge(skin[i - 1], skin[i]),
      n = out(u, t),
      at = (a, d) => [skin[i - 1][0] + u[0] * a + n[0] * d, skin[i - 1][1] + u[1] * a + n[1] * d];
    for (; next < s + l; next += 0.74) {
      const a = next - s,
        p = at(a, -0.04),
        q = at(a + 0.3, -0.04),
        y0 = B0 + 0.42,
        y1 = B1 - 0.62;
      side(B, 'plain', p, q, y0, y1, n, METAL);
      side(B, 'plain', at(a, -0.5), p, y0, y1, [-u[0], -u[1]], METAL2);
      side(B, 'plain', q, at(a + 0.3, -0.5), y0, y1, u, METAL2);
    }
    s += l;
  }
}
/* the golden dome: 24 ribs, narrower and closer towards the top */
const GOLDEN = [
  [12.8, 22.5],
  [12.9, 24.8],
  [12.6, 27.6],
  [12, 29.7],
  [11.2, 31.8],
  [10.2, 33.8],
  [9.1, 35.7],
  [8, 37.3],
];
const RIBS = 24;
function dome(B, far) {
  const [x, z] = DOME,
    seg = far ? 24 : RIBS * 4,
    mat = far ? 'plain' : 'dsGold',
    b = B.buf(mat),
    n0 = b.p.length / 3;
  B.lathe(mat, x, z, GOLDEN, seg, far ? '#d3a83e' : '#fff', (i, j) =>
    far ? ['#d3a83e', '#e0b84c'][i % 2] : i % 4 === 0 ? '#a08c5c' : i % 2 ? '#e8e0c8' : '#ffffff',
  );
  if (!far) {
    // press the ribs into the round shape
    const c = b.p.length / 3,
      [X, Z, k, s] = B.tf,
      cx = X + x * k + z * s,
      cz = Z - x * s + z * k;
    for (let i = n0; i < c; i++) {
      const a = (i - n0) % (seg + 1),
        w = Math.sin(((a % 4) / 4) * Math.PI),
        f = 0.955 + 0.045 * w,
        dx = b.p[i * 3] - cx,
        dz = b.p[i * 3 + 2] - cz,
        l = Math.hypot(dx, dz),
        lean = [0, -0.34, 0, 0.34][a % 4],
        nx = b.n[i * 3] - (dz / l) * lean,
        nz = b.n[i * 3 + 2] + (dx / l) * lean,
        m = Math.hypot(nx, b.n[i * 3 + 1], nz);
      b.p[i * 3] = cx + dx * f;
      b.p[i * 3 + 2] = cz + dz * f;
      // the lower edge hangs in scallops
      if (i - n0 <= seg) b.p[i * 3 + 1] += 0.55 * (1 - w);
      b.n[i * 3] = nx / m;
      b.n[i * 3 + 1] /= m;
      b.n[i * 3 + 2] = nz / m;
      b.u[i * 2] = a / 4;
      b.u[i * 2 + 1] *= 2.4;
    }
    // inside of the hanging edge, and the glass storey under it
    B.lathe('plain', x, z, [[11.9, 22.7], [11.1, 22.75]].reverse(), 32, '#4a4132'); // prettier-ignore
  }
  B.lathe(far ? 'plain' : 'dsRock', x, z, [[11.2, RD - 0.1], [11.2, 20.6]], far ? 16 : 40, far ? STONE : '#b9b0a2'); // prettier-ignore
  const glassy = B.buf(far ? 'plain' : 'dsUpper'),
    g0 = glassy.u.length;
  B.lathe(far ? 'plain' : 'dsUpper', x, z, [[11.2, 20.6], [11.2, 23]], far ? 16 : 40, far ? '#6d675c' : '#fff'); // prettier-ignore
  for (let i = g0; i < glassy.u.length; i += 2) {
    glassy.u[i] *= 7;
    glassy.u[i + 1] = glassy.u[i + 1] ? 0.262 : 0.02;
  }
  // the open ring under the cap, the brown cap and the flag
  const S = far ? 12 : 32;
  B.lathe('plain', x, z, [[7.7, 37.2], [7, 38.2]], S, '#453a2c'); // prettier-ignore
  B.lathe('plain', x, z, [[7, 38.2], [8.1, 38], [8, 38.6], [7.2, 39.6], [5.6, 40.3], [3.2, 40.8], [0, 41]], S, '#7d6340'); // prettier-ignore
  if (far) return;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    B.box('plain', x + Math.sin(a) * 7.8, 37.2, z + Math.cos(a) * 7.8, 0.2, 0.9, 0.2, '#b28a45', 'b');
  }
  flag(B, x, 40.9, z, 5.2, '#23a7bd');
}
/* a plain cloth on a pole, blowing a little */
function flag(B, x, y, z, h, color, w = 2.6) {
  B.cyl('plain', x, y, z, 0.06, h, '#d5d8d8', 5, 0.04);
  const top = y + h - 0.1,
    t = w * 0.5,
    pts = [0, 0.33, 0.66, 1].map((k) => [x + k * w * 0.94, z + Math.sin(k * 5) * 0.16]);
  for (let i = 1; i < 4; i++)
    for (const s of [-1, 1]) side(B, 'plain', pts[i - 1], pts[i], top - t - i * 0.04, top - i * 0.04, [0, s], color);
}
/* ---------- the observatory ---------- */
function tower(B, far) {
  const [x, z] = TOWER,
    S = far ? 10 : 28,
    stone = far ? 'plain' : 'dsRock',
    tint = far ? STONE : '#fff',
    copper = OLD ? '#8a7a55' : '#7d8f80',
    dark = OLD ? '#6b5d3e' : '#617265';
  const b = B.buf(stone),
    n0 = b.u.length;
  B.lathe(stone, x, z, [[3.4, -1], [3.4, 41]], S, tint); // prettier-ignore
  for (let i = n0; i < b.u.length; i += 2) {
    b.u[i] *= 5;
    b.u[i + 1] *= 10.5;
  }
  // the platform: round, with a wedge to the south-east (OpenStreetMap way 1453333818)
  const deck = (r) => {
    const p = [];
    for (let i = 0; i <= 12; i++) {
      const a = -0.35 + (i / 12) * Math.PI * 1.22;
      p.push([x - Math.cos(a) * r * 1, z + Math.sin(a) * r]);
    }
    const c = P([1310.4, 2012.2]),
      d = P([1316.8, 2008.3]),
      f = (q) => [x + ((q[0] - x) * r) / 4.1, z + ((q[1] - z) * r) / 4.1];
    return { p, c: f(c), d: f(d) };
  };
  const plate = (r, y0, y1, color, mat) => {
    const { p, c, d } = deck(r),
      all = hull([...p, c, d]),
      t = turn(all);
    wall(B, far ? 'plain' : mat, [...all, all[0]], t, y0, y1, color, 4, 0, 4);
    lid(B, all, y1, '#b5ab99');
    lid(B, all, y0, '#7f7668', -1);
    return all;
  };
  plate(4.3, 39.8, 43, tint, 'dsRock');
  B.lathe('plain', x, z, [[3.6, 42.9], [3.6, 44.5]], S, '#857c6c'); // prettier-ignore
  const top = plate(4.5, 44.4, 45.1, far ? STONE : '#efe7d8', 'plain');
  // the dome: a skirt, then a tall round head with the slit between two ribs
  const head = [
    [3.8, 45.1],
    [3.8, 46.5],
    [4.05, 46.5],
    [4, 47.5],
    [3.85, 48.8],
    [3.5, 50.3],
    [2.9, 51.7],
    [2.05, 52.7],
    [1, 53.4],
    [0, 53.6],
  ];
  B.lathe('plain', x, z, head, far ? 10 : 24, copper, (i, j) => (j < 2 ? dark : i % 4 ? copper : dark));
  if (far) return;
  // the ribs run over the top from west to east; between them the closed shutter
  const arc = head.slice(3),
    line = [...arc.map(([r, y]) => [r, y]), ...arc.slice(0, -1).reverse().map(([r, y]) => [-r, y])]; // prettier-ignore
  for (let i = 1; i < line.length; i++) {
    const [a, b2] = [line[i - 1], line[i]],
      q = (s, [r, y], o) => {
        const l = Math.hypot(r, y - 47.5) || 1;
        return [x + s, y + ((y - 47.5) / l) * o, z + r + (r / l) * o];
      };
    const up = [0, (a[1] + b2[1]) / 2 - 47, (a[0] + b2[0]) / 2];
    for (const [s0, s1, o, c] of [
      [-1.05, -0.8, 0.45, dark],
      [0.8, 1.05, 0.45, dark],
      [-0.8, 0.8, 0.28, copper],
    ]) {
      B.quad('plain', q(s0, a, o), q(s1, a, o), q(s1, b2, o), q(s0, b2, o), up, c);
      if (o > 0.3)
        for (const [s, d] of [
          [s0, -1],
          [s1, 1],
        ])
          B.quad('plain', q(s, a, -0.4), q(s, b2, -0.4), q(s, b2, o), q(s, a, o), [d, 0, 0], dark);
    }
  }
  // the box with three windows under the wedge, and slits up the shaft
  const c = P([1313.6, 2009.6]),
    d = edge([x, z], c),
    n = d.u,
    u = [n[1], -n[0]],
    at = (a, o) => [x + u[0] * a + n[0] * o, z + u[1] * a + n[1] * o];
  const box = (w, d0, d1, y0, y1, color) => {
    const r = [at(-w, d0), at(w, d0), at(w, d1), at(-w, d1)];
    for (let i = 0; i < 4; i++) {
      const p = r[i],
        q = r[(i + 1) % 4],
        g = edge(p, q);
      side(B, 'dsRock', p, q, y0, y1, out(g.u, turn(r)), color, [0, y0 / 4, g.l / 4, y0 / 4, g.l / 4, y1 / 4, 0, y1 / 4]); // prettier-ignore
    }
    lid(B, r, y0, '#7f7668', -1);
  };
  box(1.9, 2, 5, 34.8, 39.9, '#fff');
  box(1.5, 2, 3.9, -1, 34.9, '#ebe4d8');
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const o = 3.15 + i * 0.6,
        p = at(1.93 * s, o),
        q = at(1.93 * s, o + 0.36);
      side(B, 'plain', p, q, 37.4, 39.2, [u[0] * s, u[1] * s], '#2f3436');
    }
  for (let i = 0; i < 7; i++)
    for (const a of [-0.25, 2.6]) {
      const y = 12 + i * 4,
        m = [x + Math.sin(a) * 3.43, z + Math.cos(a) * 3.43],
        e = [Math.cos(a) * 0.2, -Math.sin(a) * 0.2];
      side(B, 'plain', [m[0] - e[0], m[1] - e[1]], [m[0] + e[0], m[1] + e[1]], y, y + 1.3, [Math.sin(a), Math.cos(a)], '#26282a'); // prettier-ignore
    }
  // the railing on the upper deck
  for (let i = 0; i < top.length; i++) {
    const p = top[i],
      q = top[(i + 1) % top.length],
      g = edge(p, q),
      f = Math.max(1, Math.round(g.l / 1.2)),
      far0 = Math.hypot((p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - z) > 4.25;
    if (!far0) continue;
    for (const s of [-1, 1]) side(B, 'plain', p, q, 46.05, 46.12, [g.u[1] * s, -g.u[0] * s], '#8f9492');
    for (let k = 0; k < f; k++) {
      const m = [p[0] + (g.u[0] * g.l * k) / f, p[1] + (g.u[1] * g.l * k) / f];
      B.box('plain', m[0], 45.1, m[1], 0.05, 1, 0.05, '#8f9492', 'b');
    }
  }
}
/* the outline round a set of points */
function hull(q) {
  const s = [...q].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    half = (l) => {
      const h = [];
      for (const p of l) {
        while (
          h.length > 1 &&
          (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0
        )
          h.pop();
        h.push(p);
      }
      return h.slice(0, -1);
    };
  return [...half(s), ...half(s.reverse())];
}
/* the small round crown of curved fins on the roof beside the tower */
function crown(B) {
  const [x, z] = CROWN;
  B.cyl('plain', x, RD, z, 2.2, 2.6, '#6f6a62', 14);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2,
      s = Math.sin(a),
      c = Math.cos(a),
      q = (r, w) => [x + s * r + c * w, z + c * r - s * w];
    side(B, 'plain', q(2.9, -0.17), q(2.9, 0.17), RD, RD + 3.4, [s, c], METAL);
    side(B, 'plain', q(2.45, 0.17), q(2.9, 0.17), RD, RD + 3.4, [c, -s], METAL2);
    side(B, 'plain', q(2.45, -0.17), q(2.9, -0.17), RD, RD + 3.4, [-c, s], METAL2);
  }
}
/* ---------- the entrance ---------- */
const HW = 4.2, // half the width of the stair
  UP = 2.6, // landing, upper flight, middle landing, lower flight: where each ends, west of the door
  MID = UP + 12 * 0.34,
  LAND = MID + 1.7,
  FOOT = LAND + 6 * 0.34,
  R = F / 18;
const uvOf = ([x, y, w, h]) => {
  const a = (x + 1) / 512,
    b = (x + w - 1) / 512,
    t = 1 - (y + 1) / 512,
    d = 1 - (y + h - 1) / 512;
  return [a, d, b, d, b, t, a, t];
};
function door(B) {
  // x runs south along the wall from the corner of the drum to the south wing
  const face = (x0, x1, y0, y1, z, box, color = '#fff') =>
    side(B, 'dsDoor', [x0, z], [x1, z], y0, y1, [0, 1], color, uvOf(box));
  const [a, , c] = LINK,
    t = turn(whole([...DRUM, ...LINK.slice(1)], DRUM_BACK));
  wall(B, 'dsRock', [a, c], t, -0.8, 9.3, '#b7a7a2', 4, 0, 4); // grey-pink marble either side of the doors
  wall(B, 'dsRock', [a, c], t, 9.3, B1, '#8a8279', 4, 0, 4);
  const z = 0.45;
  for (let i = 0; i < 3; i++) face(-3.75 + i * 2.65, -3.75 + i * 2.65 + 1.75, F, F + 3.75, z, DOOR);
  for (let i = 0; i < 4; i++) {
    const x = -4.65 + i * 2.65;
    face(x, x + 0.9, F, F + 3.75, z + 0.28, PIER);
    for (const [q, s] of [
      [x, -1],
      [x + 0.9, 1],
    ])
      side(B, 'plain', [q, z - 0.4], [q, z + 0.28], F, F + 3.75, [s, 0], '#c3b695');
    B.box('lamp', x + 0.45, F + 2.9, z + 0.38, 0.22, 0.34, 0.2, '#fff1cf');
  }
  B.box('plain', -0.23, F + 3.75, 0.62, 10, 0.1, 1.3, '#a4977a');
  B.box('plain', -0.23, F + 3.85, 0.6, 10.2, 2.45, 1.3, '#ddcda4');
  face(-5.33, 4.87, F + 3.85, F + 6.3, 1.27, SIGN);
  face(-4.6, 4.1, 9.35, 11.6, 0.35, STRIP);
  // the stair: a landing, twelve steps, a landing, six steps
  const y0 = -1.2,
    step = (z0, z1, y, c) => {
      B.quad('plain', [-HW, y, z0], [HW, y, z0], [HW, y, z1], [-HW, y, z1], [0, 1, 0], c);
      B.quad('plain', [-HW, y - R, z1], [HW, y - R, z1], [HW, y, z1], [-HW, y, z1], [0, 0, 1], '#8e6156');
    };
  step(-0.4, UP, F, '#b58a7c');
  for (let i = 1; i < 12; i++) step(UP + (i - 1) * 0.34, UP + i * 0.34, F - i * R, i % 2 ? '#b98f81' : '#b18576');
  step(MID - 0.34, LAND, F - 12 * R, '#b58a7c');
  for (let i = 1; i < 6; i++) step(LAND + (i - 1) * 0.34, LAND + i * 0.34, F - (12 + i) * R, i % 2 ? '#b98f81' : '#b18576'); // prettier-ignore
  const block = (s, z0, z1, top) => {
    const x0 = s * HW,
      x1 = s * (HW + 0.75),
      r = [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ],
      t = turn(r);
    wall(B, 'dsGranite', [...r, r[0]], t, y0, top, '#fff', 2, 0, 2);
    const m = shift([...r, r[0]], t, 0.08).slice(0, 4);
    lid(B, m, top + 0.14, '#cfa294');
    wall(B, 'plain', [...m, m[0]], t, top, top + 0.14, '#bd8f81', 4, 0, 4);
  };
  for (const s of [-1, 1]) {
    block(s, 0, UP + 2.2, F + 0.35);
    block(s, UP + 2.2, LAND - 0.2, F - 0.75);
    block(s, LAND - 0.2, FOOT + 0.5, 1.15);
  }
}
/* low granite walls round the beds at the foot of the building: course ESTIMATED */
const BEDS = [
  ring('1281.6,2001.3 1278.4,2000.6 1274.4,1998.4 1270.6,1995 1267.6,1990.6'),
  ring('1281.6,2011.7 1277.6,2015.4 1271.6,2018.9 1265,2021.3 1257.6,2022.7 1249,2023 1241,2022.5'),
];
function beds(B, ground) {
  for (const line of BEDS) {
    const a = shift(line, 1, 0.22),
      b = shift(line, 1, -0.22);
    for (let i = 1; i < line.length; i++) {
      const { u } = edge(line[i - 1], line[i]),
        [g0, g1] = [ground(...line[i - 1]) + 0.72, ground(...line[i]) + 0.72],
        n = out(u, 1),
        q = (p, y) => [p[0], y, p[1]];
      for (const [l, s] of [
        [a, 1],
        [b, -1],
      ])
        B.quad('dsGranite', q(l[i - 1], g0 - 1.1), q(l[i], g1 - 1.1), q(l[i], g1), q(l[i - 1], g0), [n[0] * s, 0, n[1] * s], '#fff', [0, 0, 1, 0, 1, 0.5, 0, 0.5]); // prettier-ignore
      B.quad('plain', q(a[i - 1], g0), q(a[i], g1), q(b[i], g1), q(b[i - 1], g0), [0, 1, 0], '#cfa294');
    }
    for (const [i, j] of [
      [0, 1],
      [line.length - 1, line.length - 2],
    ]) {
      const { u } = edge(line[j], line[i]),
        g = ground(...line[i]);
      side(B, 'plain', a[i], b[i], g - 0.4, g + 0.72, u, PINK);
    }
  }
}

const DRUM_RING = whole([...DRUM, ...LINK.slice(1)], DRUM_BACK),
  SOUTH_RING = whole(SOUTH, SOUTH_BACK),
  NORTH_RING = whole(NORTH, NORTH_BACK),
  TD = turn(DRUM_RING),
  TS = turn(SOUTH_RING),
  TN = turn(NORTH_RING);

function build(B, { ground }) {
  // the drum behind its screen
  const y = low(DRUM, ground);
  wall(B, 'dsGranite', shift(DRUM, TD, 0.12), TD, y, SILL, '#fff', 4, 0, 2);
  wall(B, 'dsLower', DRUM, TD, SILL, C0, '#fff', 9, SILL, C0);
  wall(B, 'dsUpper', DRUM, TD, C1, B0 + 0.3, '#fff', 9, C1, SHEET);
  wall(B, 'dsRock', DRUM, TD, B0 + 0.3, RD, '#8a8279', 4, 0, 4);
  band(B, 'dsRock', DRUM, TD, 0, 0.75, C0, C1, '#fff');
  SHELLS.forEach((l, i) => shell(B, l, TD, i ? 1.5 : 0.4));
  back(B, DRUM_BACK, TD, RD, ground);
  lid(B, DRUM_RING, RD, ROOF);
  door(B);
  // the wings
  front(B, SOUTH, TS, RS, 'dsOpen', ground);
  back(B, SOUTH_BACK, TS, RS, ground);
  lid(B, SOUTH_RING, RS, ROOF);
  front(B, NORTH, TN, RN, 'dsUpper', ground, UN);
  back(B, NORTH_BACK, TN, RN, ground);
  lid(B, NORTH_RING, RN, ROOF);
  for (const { r, y0, y1 } of REAR) {
    back(B, [...r, r[0]], turn(r), y1, ground, y0);
    lid(B, r, y1, ROOF);
    if (y0 !== null) lid(B, r, y0, '#8d8474', -1);
  }
  for (const [x, z, r, h] of LIGHTS) B.cyl('plain', x, h, z, r, 1.4, '#b4b6b4', 12);
  dome(B, false);
  tower(B, false);
  crown(B);
  beds(B, ground);
}
function far(B, { ground }) {
  const box = (r, y1, y0 = low(r, ground)) => {
    wall(B, 'plain', [...r, r[0]], turn(r), y0, y1, '#c9beaa', 4, 0, 4);
    lid(B, r, y1, ROOF);
  };
  box(DRUM_RING, RD);
  box(SOUTH_RING, RS);
  box(NORTH_RING, RN);
  for (const { r, y0, y1 } of REAR) box(r, y1, y0 ?? undefined);
  for (const [l, t, up] of [
    [DRUM, TD, 0],
    [SOUTH, TS, 0],
    [NORTH, TN, UN],
  ]) {
    wall(B, 'plain', shift(l, t, 0.1), t, 1.4 + up, C0 + up, '#8f8a80', 4, 0, 4);
    wall(B, 'plain', shift(l, t, 0.1), t, C1 + up, 11.8 + up, '#77756e', 4, 0, 4);
  }
  for (const l of SHELLS) wall(B, 'plain', l, TD, B0, B1, '#a7a7a2', 4, 0, 4);
  dome(B, true);
  tower(B, true);
}

/* ---------- the park side: spruces and flags, in the map square to the west ---------- */
const FLAGS = [1261.5, 1957.5, 1262.5, 1973]; // where they stand is ESTIMATED from tyl-2018.jpg
const SPRUCES = [
  [1277.2, 1996.2],
  [1272.2, 1990.4],
  [1266.4, 1985.4],
  [1280.4, 2014.8],
  [1273.6, 2019.4],
  [1266, 2022.9],
  [1257.6, 2024.6],
  [1247, 2025],
];
const done = new WeakSet();
function plant() {
  for (const [X, Z] of [
    [1200, 2000],
    [1300, 2000],
  ]) {
    const c = W.city?.at(X, Z);
    if (!c?.d || done.has(c.d)) continue;
    done.add(c.d);
    // the row before the drum is spruce on the photos, not poplar
    c.d.trees = c.d.trees.map((t) =>
      Math.abs(c.x + t[0] / 10 - 1255) < 4 && c.z + t[1] / 10 > 1930 && c.z + t[1] / 10 < 1980 ? [t[0], t[1], 2] : t,
    );
    for (const [x, z] of SPRUCES)
      if (x >= c.x && x < c.x + 256) c.d.trees.push([Math.round((x - c.x) * 10), Math.round((z - c.z) * 10), 2]);
  }
}
function park(B, { ground, year }) {
  plant();
  if (year < 2010) return;
  const [x0, z0, x1, z1] = FLAGS.map((v, i) => v - (i % 2 ? 1965 : 1262)),
    n = 8,
    g = ground((x0 + x1) / 2, (z0 + z1) / 2) + KERB;
  B.box('conc', (x0 + x1) / 2, g - 1.2, (z0 + z1) / 2, 1.3, 1.7, z1 - z0 + 2, '#e4e2dc');
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n,
      x = x0 + (x1 - x0) * k,
      z = z0 + (z1 - z0) * k;
    flag(B, x, g + 0.5, z, 7.6, i % 2 ? '#2b6fc0' : '#4aa3d8', 1.5);
  }
}

const loop = (r) => r.map((p, i) => [...p, ...r[(i + 1) % r.length]]);
const lines = (l) => l.slice(1).map((p, i) => [...l[i], ...p]);
export default [
  {
    x: AX,
    z: AZ,
    yaw: -Math.PI / 2,
    skins: Object.fromEntries(
      [
        'r19877636',
        ...[788, 789, 790, 791, 792].map((n) => 'w1453333' + n),
        ...Array.from({ length: 25 }, (_, i) => 'w1453333' + (794 + i)),
      ].map((k) => [k, null]),
    ),
    facades: {
      dsLower: lower,
      dsUpper: upper(false),
      dsOpen: upper(true),
      dsRock: rock,
      dsGranite: granite,
      dsGold: scales,
      dsDoor: entrance,
    },
    floors: [
      { x0: -HW, x1: HW, z0: -0.5, z1: UP, h0: F, h1: F },
      { x0: -HW, x1: HW, z0: UP, z1: MID, h0: F, h1: F - 12 * R },
      { x0: -HW, x1: HW, z0: MID, z1: LAND, h0: F - 12 * R, h1: F - 12 * R },
      { x0: -HW, x1: HW, z0: LAND, z1: FOOT, h0: F - 12 * R, h1: KERB },
    ],
    walls: [
      ...lines(DRUM),
      [-6.5, 0.2, 5.5, 0.2],
      ...lines(DRUM_BACK),
      ...loop(SOUTH_RING),
      ...loop(NORTH_RING),
      ...REAR.filter((p) => p.y0 === null).flatMap((p) => loop(p.r)),
      ...loop(Array.from({ length: 8 }, (_, i) => [TOWER[0] + Math.sin(i * 0.785) * 3, TOWER[1] + Math.cos(i * 0.785) * 3])), // prettier-ignore
      ...[-1, 1].map((s) => [s * (HW + 0.4), 0.4, s * (HW + 0.4), FOOT + 0.1]),
      ...BEDS.flatMap(lines),
    ],
    build,
    far,
  },
  { x: 1262, z: 1965, yaw: 0, build: park, far: plant },
];
