// news-image-20261127 — "THE WORLD", Friday 27 November 2026.
// Draws the day's world news as a newspaper front page and writes entry.png.
// Node 22, standard library only. Deterministic: no clock, no randomness,
// no network. Writes MAKEFUN_OUTPUT_DIR/entry.png (or /output/entry.png).

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

type RGB = [number, number, number];

const PAPER: RGB = [246, 241, 229];
const PANEL: RGB = [250, 247, 238];
const INK: RGB = [26, 26, 26];
const RED: RGB = [178, 44, 32];
const BLUE: RGB = [31, 78, 121];
const SKY: RGB = [168, 198, 220];
const SKY2: RGB = [214, 228, 238];
const GRAY: RGB = [120, 120, 116];
const DARK: RGB = [70, 70, 68];
const ORANGE: RGB = [214, 110, 30];
const YELLOW: RGB = [232, 180, 40];
const GREEN: RGB = [46, 110, 60];
const SEA: RGB = [38, 110, 140];
const SAND: RGB = [210, 190, 150];
const STORM: RGB = [96, 104, 112];
const NIGHT: RGB = [58, 58, 64];
const WHITE: RGB = [255, 255, 255];

// ---------------------------------------------------------------- canvas
class Page {
  readonly data: Uint8Array;
  constructor() {
    this.data = new Uint8Array(W * H * 3);
    this.rect(0, 0, W, H, PAPER);
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(W, x + w);
    const y1 = Math.min(H, y + h);
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) {
        const i = (yy * W + xx) * 3;
        this.data[i] = c[0];
        this.data[i + 1] = c[1];
        this.data[i + 2] = c[2];
      }
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0);
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }
  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy));
      this.rect(cx - dx, cy + dy, dx * 2 + 1, 1, c);
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
    for (let dy = -ry; dy <= ry; dy++) {
      const t = 1 - (dy * dy) / (ry * ry);
      if (t < 0) continue;
      const dx = Math.floor(rx * Math.sqrt(t));
      this.rect(cx - dx, cy + dy, dx * 2 + 1, 1, c);
    }
  }
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const pts: Array<[number, number]> = [
      [x0, y0],
      [x1, y1],
      [x2, y2],
    ].sort((a, b) => a[1] - b[1]);
    const [ax, ay] = pts[0];
    const [bx, by] = pts[1];
    const [cx, cy] = pts[2];
    const lerp = (xa: number, ya: number, xb: number, yb: number, y: number): number => {
      if (yb === ya) return xa;
      return xa + Math.floor(((xb - xa) * (y - ya)) / (yb - ya));
    };
    for (let y = ay; y <= cy; y++) {
      let xa: number;
      let xb: number;
      if (y < by) {
        xa = lerp(ax, ay, bx, by, y);
        xb = lerp(ax, ay, cx, cy, y);
      } else {
        xa = lerp(bx, by, cx, cy, y);
        xb = lerp(ax, ay, cx, cy, y);
      }
      const lo = Math.min(xa, xb);
      const hi = Math.max(xa, xb);
      this.rect(lo, y, hi - lo + 1, 1, c);
    }
  }
  burst(cx: number, cy: number, r: number, c1: RGB, c2: RGB): void {
    const dirs: Array<[number, number]> = [
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [-1, -1],
      [0, -1],
      [1, -1],
    ];
    for (let i = 0; i < 8; i++) {
      const d = dirs[i];
      const d2 = dirs[(i + 1) % 8];
      const x1 = cx + d[0] * r;
      const y1 = cy + d[1] * r;
      const x2 = cx + d2[0] * Math.floor(r / 2);
      const y2 = cy + d2[1] * Math.floor(r / 2);
      this.tri(cx, cy, x1, y1, x2, y2, i % 2 === 0 ? c1 : c2);
    }
    this.disc(cx, cy, Math.floor(r / 3), c2);
  }
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph is 7 rows of 5 cells; '#' is ink, '.' is blank.
const FONT: Record<string, string[]> = {
  A: [" ### ", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"],
  B: ["#### ", "#   #", "#   #", "#### ", "#   #", "#   #", "#### "],
  C: [" ### ", "#   #", "#    ", "#    ", "#    ", "#   #", " ### "],
  D: ["#### ", "#   #", "#   #", "#   #", "#   #", "#   #", "#### "],
  E: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#####"],
  F: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#    "],
  G: [" ### ", "#   #", "#    ", "#  ##", "#   #", "#   #", " ### "],
  H: ["#   #", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"],
  I: [" ### ", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", " ### "],
  J: ["  ###", "   # ", "   # ", "   # ", "   # ", "#  # ", " ##  "],
  K: ["#   #", "#  # ", "# #  ", "##   ", "# #  ", "#  # ", "#   #"],
  L: ["#    ", "#    ", "#    ", "#    ", "#    ", "#    ", "#####"],
  M: ["#   #", "## ##", "# # #", "# # #", "#   #", "#   #", "#   #"],
  N: ["#   #", "##  #", "# # #", "#  ##", "#   #", "#   #", "#   #"],
  O: [" ### ", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
  P: ["#### ", "#   #", "#   #", "#### ", "#    ", "#    ", "#    "],
  Q: [" ### ", "#   #", "#   #", "#   #", "# # #", "#  # ", " ## #"],
  R: ["#### ", "#   #", "#   #", "#### ", "# #  ", "#  # ", "#   #"],
  S: [" ####", "#    ", "#    ", " ### ", "    #", "    #", "#### "],
  T: ["#####", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "  #  "],
  U: ["#   #", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
  V: ["#   #", "#   #", "#   #", "#   #", "#   #", " # # ", "  #  "],
  W: ["#   #", "#   #", "#   #", "# # #", "# # #", "## ##", "#   #"],
  X: ["#   #", "#   #", " # # ", "  #  ", " # # ", "#   #", "#   #"],
  Y: ["#   #", "#   #", " # # ", "  #  ", "  #  ", "  #  ", "  #  "],
  Z: ["#####", "    #", "   # ", "  #  ", " #   ", "#    ", "#####"],
  "0": [" ### ", "#   #", "#  ##", "# # #", "##  #", "#   #", " ### "],
  "1": ["  #  ", " ##  ", "  #  ", "  #  ", "  #  ", "  #  ", " ### "],
  "2": [" ### ", "#   #", "    #", "   # ", "  #  ", " #   ", "#####"],
  "3": ["#### ", "    #", "    #", " ### ", "    #", "    #", "#### "],
  "4": ["   # ", "  ## ", " # # ", "#  # ", "#####", "   # ", "   # "],
  "5": ["#####", "#    ", "#### ", "    #", "    #", "#   #", " ### "],
  "6": [" ### ", "#   #", "#    ", "#### ", "#   #", "#   #", " ### "],
  "7": ["#####", "    #", "   # ", "   # ", "  #  ", "  #  ", "  #  "],
  "8": [" ### ", "#   #", "#   #", " ### ", "#   #", "#   #", " ### "],
  "9": [" ### ", "#   #", "#   #", " ####", "    #", "#   #", " ### "],
  " ": ["     ", "     ", "     ", "     ", "     ", "     ", "     "],
  ".": ["     ", "     ", "     ", "     ", "     ", " ##  ", " ##  "],
  ",": ["     ", "     ", "     ", "     ", " ##  ", "  #  ", " #   "],
  ":": ["     ", " ##  ", " ##  ", "     ", " ##  ", " ##  ", "     "],
  ";": ["     ", " ##  ", " ##  ", "     ", " ##  ", "  #  ", " #   "],
  "!": ["  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "     ", "  #  "],
  "?": [" ### ", "#   #", "    #", "   # ", "  #  ", "     ", "  #  "],
  "'": ["  #  ", "  #  ", " #   ", "     ", "     ", "     ", "     "],
  '"': [" # # ", " # # ", "     ", "     ", "     ", "     ", "     "],
  "-": ["     ", "     ", "     ", "#####", "     ", "     ", "     "],
  "(": ["   # ", "  #  ", " #   ", " #   ", " #   ", "  #  ", "   # "],
  ")": [" #   ", "  #  ", "   # ", "   # ", "   # ", "  #  ", " #   "],
  "/": ["    #", "   # ", "   # ", "  #  ", " #   ", " #   ", "#    "],
  "&": [" ##  ", "#  # ", "# #  ", " #   ", "# # #", "#  # ", " ## #"],
  "%": ["##  #", "## # ", "   # ", "  #  ", " #   ", "# ## ", "#  ##"],
  "+": ["     ", "  #  ", "  #  ", "#####", "  #  ", "  #  ", "     "],
  "=": ["     ", "     ", "#####", "     ", "#####", "     ", "     "],
  "#": [" # # ", " # # ", "#####", " # # ", "#####", " # # ", " # # "],
  $: ["  #  ", " ####", "# #  ", " ### ", "  # #", "#### ", "  #  "],
  "@": [" ### ", "#   #", "# ###", "# # #", "# ## ", "#    ", " ### "],
  "*": ["     ", "  #  ", "# # #", " ### ", "# # #", "  #  ", "     "],
  "[": [" ### ", " #   ", " #   ", " #   ", " #   ", " #   ", " ### "],
  "]": [" ### ", "   # ", "   # ", "   # ", "   # ", "   # ", " ### "],
  _: ["     ", "     ", "     ", "     ", "     ", "     ", "#####"],
  "|": ["  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "  #  "],
};

function textWidth(s: string, scale: number): number {
  let w = 0;
  for (const ch of s.toUpperCase()) {
    void ch;
    w += 6 * scale;
  }
  return w > 0 ? w - scale : 0;
}

function drawText(p: Page, s: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT[" "];
    for (let r = 0; r < 7; r++) {
      const row = g[r];
      for (let col = 0; col < 5; col++) {
        if (row[col] === "#") p.rect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(p: Page, s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(p, s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

function wrapText(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (textWidth(t, scale) <= maxW) {
      cur = t;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawPara(p: Page, s: string, x: number, y: number, maxW: number, scale: number, c: RGB, lh: number): number {
  const lines = wrapText(s, maxW, scale);
  for (const ln of lines) {
    drawText(p, ln, x, y, scale, c);
    y += lh;
  }
  return y;
}

// ---------------------------------------------------------------- pictures
// Each picture draws into the box (x, y, w, h) with flat, bold shapes.

function picDrone(p: Page, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, SKY2);
  p.disc(x + w - 26, y + 20, 11, YELLOW);
  p.rect(x, y + h - 26, w, 26, SAND);
  p.rect(x + 8, y + h - 62, 34, 36, DARK);
  p.rect(x + 52, y + h - 48, 26, 22, DARK);
  p.rect(x + w - 52, y + h - 56, 30, 30, DARK);
  // drone silhouette
  const dx = x + Math.floor(w * 0.38);
  const dy = y + 30;
  p.rect(dx, dy, 44, 14, INK);
  p.rect(dx + 18, dy + 14, 8, 10, INK);
  p.disc(dx - 4, dy - 4, 7, INK);
  p.disc(dx + 48, dy - 4, 7, INK);
  p.disc(dx - 4, dy + 16, 7, INK);
  p.disc(dx + 48, dy + 16, 7, INK);
  // explosion on the ground
  const ex = x + Math.floor(w * 0.68);
  const ey = y + h - 34;
  p.burst(ex, ey, 26, ORANGE, YELLOW);
  p.burst(ex, ey, 14, RED, ORANGE);
  p.disc(ex - 22, ey - 26, 7, GRAY);
  p.disc(ex - 12, ey - 34, 9, GRAY);
  p.disc(ex + 6, ey - 30, 6, GRAY);
}

function picGaza(p: Page, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, [203, 206, 208]);
  const base = y + h;
  p.rect(x + 10, base - 46, 44, 46, DARK);
  p.rect(x + 62, base - 66, 38, 66, INK);
  p.rect(x + 108, base - 38, 46, 38, DARK);
  p.rect(x + 162, base - 58, 36, 58, INK);
  p.rect(x + 206, base - 42, 44, 42, DARK);
  p.rect(x + 258, base - 60, 34, 60, INK);
  // smoke columns
  p.disc(x + 80, y + 22, 10, GRAY);
  p.disc(x + 76, y + 38, 13, GRAY);
  p.disc(x + 84, y + 54, 9, GRAY);
  p.disc(x + 222, y + 28, 9, GRAY);
  p.disc(x + 218, y + 44, 12, GRAY);
  // glow at the base
  p.rect(x + 62, base - 12, 38, 12, ORANGE);
  p.rect(x + 162, base - 10, 36, 10, ORANGE);
}

function picKyiv(p: Page, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, SKY);
  const base = y + h;
  p.rect(x + 6, base - 40, 40, 40, DARK);
  p.rect(x + 52, base - 58, 34, 58, INK);
  p.rect(x + 92, base - 34, 48, 34, DARK);
  p.rect(x + 146, base - 52, 36, 52, INK);
  p.rect(x + 188, base - 44, 42, 44, DARK);
  p.rect(x + 236, base - 62, 34, 62, INK);
  p.rect(x + 276, base - 38, 30, 38, DARK);
  // golden dome on the middle tower
  p.disc(x + 116, base - 40, 12, YELLOW);
  p.line(x + 116, base - 58, x + 116, base - 46, YELLOW);
  p.line(x + 110, base - 52, x + 122, base - 52, YELLOW);
  // missile trail from the top right
  p.line(x + w - 8, y + 6, x + 150, y + 52, WHITE);
  p.disc(x + 168, y + 44, 6, WHITE);
  p.disc(x + 186, y + 36, 8, WHITE);
  p.disc(x + 206, y + 28, 6, WHITE);
  p.disc(x + w - 10, y + 8, 5, RED);
}

function picFire(p: Page, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, NIGHT);
  const base = y + h;
  p.rect(x + 14, base - 58, 22, 58, DARK);
  p.rect(x + 44, base - 74, 18, 74, GRAY);
  p.rect(x + 70, base - 50, 26, 50, DARK);
  p.rect(x + 104, base - 66, 20, 66, GRAY);
  p.rect(x + 132, base - 44, 30, 44, DARK);
  p.rect(x + 170, base - 70, 18, 70, GRAY);
  p.rect(x + 196, base - 52, 26, 52, DARK);
  p.rect(x + 230, base - 64, 20, 64, GRAY);
  p.rect(x + 258, base - 46, 28, 46, DARK);
  p.rect(x + 10, base - 78, 286, 4, DARK);
  // flame over the middle tower
  const fx = x + 147;
  const fy = base - 44;
  p.tri(fx - 26, fy, fx, fy - 34, fx + 26, fy, RED);
  p.tri(fx - 18, fy, fx, fy - 24, fx + 18, fy, ORANGE);
  p.tri(fx - 10, fy, fx, fy - 14, fx + 10, fy, YELLOW);
  // smoke
  p.disc(x + 224, y + 20, 10, DARK);
  p.disc(x + 246, y + 10, 12, GRAY);
  p.disc(x + 268, y + 22, 8, DARK);
}

function picParade(p: Page, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, STORM);
  // storm cloud
  p.disc(x + 60, y + 26, 22, DARK);
  p.disc(x + 100, y + 18, 26, DARK);
  p.disc(x + 150, y + 26, 22, DARK);
  p.disc(x + 200, y + 20, 20, DARK);
  p.disc(x + 250, y + 26, 18, DARK);
  p.rect(x + 30, y + 30, 260, 14, DARK);
  // rain
  for (let i = 0; i < 9; i++) {
    const rx = x + 20 + i * 32;
    p.line(rx, y + 52, rx - 8, y + 72, SKY);
    p.line(rx + 12, y + 74, rx + 4, y + 92, SKY);
  }
  // balloon
  const bx = x + Math.floor(w / 2);
  const by = y + h - 26;
  p.line(bx - 18, by - 34, bx - 10, by - 8, INK);
  p.line(bx + 18, by - 34, bx + 10, by - 8, INK);
  p.ellipse(bx, by - 46, 34, 26, RED);
  p.rect(bx - 12, by - 10, 24, 12, SAND);
  p.rect(bx - 12, by - 10, 24, 3, INK);
}

function picChart(p: Page, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, PANEL);
  const base = y + h - 14;
  p.line(x + 16, y + 12, x + 16, base, INK);
  p.line(x + 16, base, x + w - 16, base, INK);
  const bars = [26, 40, 54, 70];
  for (let i = 0; i < 4; i++) {
    const bw = 44;
    const bx = x + 34 + i * 66;
    p.rect(bx, base - bars[i], bw, bars[i], i === 3 ? RED : BLUE);
  }
  p.line(x + 120, base - 62, x + w - 40, base - 86, RED);
  p.tri(x + w - 40, base - 86, x + w - 56, base - 86, x + w - 40, base - 72, RED);
  drawText(p, "4.3%", x + 20, y + 10, 3, RED);
}

function picMigration(p: Page, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, PANEL);
  const base = y + h - 14;
  p.line(x + 16, y + 12, x + 16, base, INK);
  p.line(x + 16, base, x + w - 16, base, INK);
  const bars = [72, 56, 40, 24];
  for (let i = 0; i < 4; i++) {
    const bw = 36;
    const bx = x + 30 + i * 60;
    p.rect(bx, base - bars[i], bw, bars[i], BLUE);
  }
  // big down arrow
  const ax = x + 274;
  p.rect(ax - 5, y + 14, 10, 46, RED);
  p.tri(ax - 18, y + 60, ax + 18, y + 60, ax, y + 82, RED);
}

// ---------------------------------------------------------------- stories
type Story = {
  kicker: string;
  headline: string;
  summary: string;
  pic: (p: Page, x: number, y: number, w: number, h: number) => void;
};

function story(p: Page, x: number, y: number, w: number, s: Story): void {
  s.pic(p, x, y, w, 104);
  drawText(p, s.kicker, x, y + 112, 2, RED);
  const hl = wrapText(s.headline, w, 3);
  let yy = y + 132;
  for (const ln of hl) {
    drawText(p, ln, x, yy, 3, INK);
    yy += 24;
  }
  drawPara(p, s.summary, x, yy + 4, w, 2, INK, 16);
}

function buildPage(): Page {
  const p = new Page();
  const M = 28;
  const RW = W - M * 2;

  // masthead
  p.rect(M, 14, RW, 4, INK);
  drawTextCentered(p, "THE WORLD", W / 2, 30, 9, INK);
  drawText(p, "FRIDAY, 27 NOVEMBER 2026", M, 106, 3, INK);
  const tag = "ONE DAY, ONE PICTURE";
  drawText(p, tag, W - M - textWidth(tag, 3), 106, 3, RED);
  p.rect(M, 134, RW, 3, INK);

  // lead story: drone strike on Kuwait
  const leadY = 148;
  picDrone(p, M, leadY, 312, 238);
  drawText(p, "LEAD STORY - MIDDLE EAST", M + 332, leadY + 6, 2, RED);
  let ly = leadY + 30;
  for (const ln of ["DRONE STRIKE", "ON KUWAIT", "KILLS TWO"]) {
    drawText(p, ln, M + 332, ly, 4, INK);
    ly += 32;
  }
  drawPara(
    p,
    "Iran denies any role after the attack kills two Italian workers. Kuwait condemns the strike and vows a response.",
    M + 332,
    ly + 8,
    RW - 332,
    2,
    INK,
    16,
  );
  drawText(p, "MORE INSIDE: GAZA - KYIV - BANGKOK", M + 332, leadY + 208, 2, BLUE);
  p.rect(M, 400, RW, 3, INK);

  // row 1
  const row1: Story[] = [
    {
      kicker: "GAZA",
      headline: "ISRAELI STRIKES KILL 10 IN GAZA",
      summary: "Hamas weighs its response as the ceasefire strains.",
      pic: picGaza,
    },
    {
      kicker: "UKRAINE",
      headline: "RUSSIAN MISSILES HIT KYIV",
      summary: "Ballistic strikes pound the capital overnight.",
      pic: picKyiv,
    },
    {
      kicker: "THAILAND",
      headline: "FIRE AT BANGKOK REFINERY",
      summary: "Blaze injures several; Bangchak shuts all units.",
      pic: picFire,
    },
  ];
  const colW = 312;
  const colX = [M, M + 328, M + 656];
  for (let i = 0; i < 3; i++) story(p, colX[i], 416, colW, row1[i]);
  p.rect(M, 660, RW, 3, INK);

  // row 2
  const row2: Story[] = [
    {
      kicker: "NEW YORK",
      headline: "STORM POSTPONES MACY'S PARADE",
      summary: "First postponement of the 100th parade; 500,000 homes lose power.",
      pic: picParade,
    },
    {
      kicker: "WASHINGTON",
      headline: "TRUMP CALLS GDP FIGURES 'FAKE'",
      summary: "Growth revised to 4.3%; new tariffs target excess capacity.",
      pic: picChart,
    },
    {
      kicker: "BRITAIN",
      headline: "UK MIGRATION AT LOWEST SINCE 1997",
      summary: "Net migration falls to its lowest since 1997.",
      pic: picMigration,
    },
  ];
  for (let i = 0; i < 3; i++) story(p, colX[i], 676, colW, row2[i]);
  p.rect(M, 920, RW, 3, INK);

  // ticker
  drawText(p, "ALSO TODAY", M, 934, 2, RED);
  drawPara(
    p,
    "Tanker capsizes off Ibiza, one dead | Saudi intercepts two Houthi missiles | Kim vows more nuclear weapons | Depardieu to stand trial | Spain's ex-central bank chief to lead ECB | Guinea-Bissau vote delayed to 2028 | Black Friday begins | Chess: Gukesh-Sindarov draw | Sinner out of Australian Open",
    M,
    948,
    RW,
    2,
    INK,
    16,
  );
  p.rect(M, 1014, RW, 3, INK);

  return p;
}

// ---------------------------------------------------------------- PNG
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePNG(p: Page): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(p.data.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ---------------------------------------------------------------- main
function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const page = buildPage();
  const png = encodePNG(page);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.png"), png);
  console.log("wrote entry.png " + png.length + " bytes");
}

try {
  main();
} catch (err) {
  console.error(err);
  process.exit(1);
}
