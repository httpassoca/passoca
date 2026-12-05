// ASCII page morph: rasterises the visible page content onto a monospace
// character grid, then flips every cell from the outgoing page's glyph to the
// incoming page's one through a short scramble. Driven by PageTransition.svelte
// (start() in onNavigate, finish() in afterNavigate); the real content stays
// hidden via html[data-ascii-morph] while the canvas overlay plays.

const RAMP = " .:-=+*#%@";
const SCRAMBLE = "!<>-_\\/[]{}=+*^?#$%&01";

/** Wave duration: when the last cell flips, measured from the new page's capture. */
const WAVE_MS = 460;
/** How long a cell scrambles before it settles. */
const SCRAMBLE_MS = 170;
/** Scramble glyphs change this often. */
const SCRAMBLE_STEP_MS = 55;
/** Freshly settled cells flash the accent colour this long. */
const FLASH_MS = 80;
/** Glyphs leave their real spot for the grid while the old page fades. */
const IN_MS = 220;
/** Glyphs glide from the grid back to their real spot while the new page fades in. */
const OUT_MS = 280;
/** Give up if the new page never shows (aborted or failed navigation). */
const STALE_MS = 2500;

const MAX_CHARS = 9000;
const MAX_ELEMENTS = 4000;

interface Metrics {
  font: string;
  fs: number;
  /** Baseline offset from a cell's top edge. */
  base: number;
  cw: number;
  ch: number;
  cols: number;
  rows: number;
  vw: number;
  vh: number;
}

interface Grid {
  /** Char code per cell, 0 = empty. */
  code: Uint16Array;
  /** Palette index per cell. */
  color: Uint16Array;
  /** Where the glyph really sits on the page (centre x, baseline y); NaN for
   *  cells with no single source glyph (image shading, borders). */
  ox: Float32Array;
  oy: Float32Array;
  /** Fonts index of the source glyph. */
  font: Uint16Array;
}

interface FontRef {
  /** style + weight, e.g. "normal 700" */
  prefix: string;
  size: number;
  family: string;
  /** Ascent at `size`, for placing the baseline inside a glyph's box. */
  asc: number;
}

class Fonts {
  list: FontRef[] = [];
  private index = new Map<string, number>();
  constructor(private ctx: CanvasRenderingContext2D) {}
  id(cs: CSSStyleDeclaration): number {
    const prefix = `${cs.fontStyle} ${cs.fontWeight}`;
    const key = `${prefix} ${cs.fontSize} ${cs.fontFamily}`;
    let i = this.index.get(key);
    if (i === undefined) {
      const size = parseFloat(cs.fontSize) || 16;
      const prev = this.ctx.font;
      this.ctx.font = key;
      const mm = this.ctx.measureText("Mg");
      const asc = mm.fontBoundingBoxAscent ?? size * 0.8;
      const desc = mm.fontBoundingBoxDescent ?? size * 0.2;
      this.ctx.font = prev;
      i = this.list.length;
      // normalised so asc/(asc+desc) can be applied to whatever box height the browser reports
      this.list.push({ prefix, size, family: cs.fontFamily, asc: asc / (asc + desc || 1) });
      this.index.set(key, i);
    }
    return i;
  }
}

const newGrid = (size: number): Grid => ({
  code: new Uint16Array(size),
  color: new Uint16Array(size),
  ox: new Float32Array(size).fill(NaN),
  oy: new Float32Array(size).fill(NaN),
  font: new Uint16Array(size),
});

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

class Palette {
  list: string[] = [];
  private index = new Map<string, number>();
  id(color: string): number {
    let i = this.index.get(color);
    if (i === undefined) {
      i = this.list.length;
      this.list.push(color);
      this.index.set(color, i);
    }
    return i;
  }
}

const isTransparent = (c: string) =>
  c === "transparent" || /,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c);

function capture(root: HTMLElement, mt: Metrics, palette: Palette, fonts: Fonts): Grid {
  const { cw, ch, cols, rows, vw, vh } = mt;
  const size = cols * rows;
  const grid = newGrid(size);
  // Box borders are drawn last and only into cells nothing else claimed.
  const weak = newGrid(size);
  const dark = document.documentElement.dataset.theme !== "light";
  const fallbackColor = getComputedStyle(root).color;

  const put = (g: Grid, c: number, r: number, char: number, color: number) => {
    if (c < 0 || r < 0 || c >= cols || r >= rows) return;
    const i = r * cols + c;
    if (g.code[i] === 0) {
      g.code[i] = char;
      g.color[i] = color;
    }
  };
  const offscreen = (b: DOMRect) => b.bottom <= 0 || b.top >= vh || b.right <= 0 || b.left >= vw;

  const shade = (el: Element, b: DOMRect, cs: CSSStyleDeclaration) => {
    const c0 = Math.max(0, Math.floor(b.left / cw));
    const c1 = Math.min(cols - 1, Math.floor((b.right - 1) / cw));
    const r0 = Math.max(0, Math.floor(b.top / ch));
    const r1 = Math.min(rows - 1, Math.floor((b.bottom - 1) / ch));
    const nc = c1 - c0 + 1;
    const nr = r1 - r0 + 1;
    if (nc < 1 || nr < 1) return;
    const tone = palette.id(isTransparent(cs.color) ? fallbackColor : cs.color);
    if (nc <= 2 && nr <= 2) {
      // icon-sized: one glyph
      put(grid, Math.floor((b.left + b.width / 2) / cw), Math.floor((b.top + b.height / 2) / ch), 42, tone);
      return;
    }
    // Sample real pixels when the browser lets us (same-origin, decoded).
    let px: Uint8ClampedArray | null = null;
    const drawable =
      (el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0) ||
      el instanceof HTMLCanvasElement ||
      (el instanceof HTMLVideoElement && el.readyState >= 2);
    if (drawable) {
      try {
        const cv = document.createElement("canvas");
        // the element's full cell footprint, so clipped edges still line up
        const fc0 = Math.floor(b.left / cw);
        const fr0 = Math.floor(b.top / ch);
        const fw = Math.max(1, Math.floor((b.right - 1) / cw) - fc0 + 1);
        const fh = Math.max(1, Math.floor((b.bottom - 1) / ch) - fr0 + 1);
        cv.width = fw;
        cv.height = fh;
        const cx = cv.getContext("2d", { willReadFrequently: true })!;
        cx.drawImage(el as CanvasImageSource, 0, 0, fw, fh);
        const data = cx.getImageData(0, 0, fw, fh).data;
        px = new Uint8ClampedArray(nc * nr * 4);
        for (let r = 0; r < nr; r++)
          for (let c = 0; c < nc; c++) {
            const s = ((r0 + r - fr0) * fw + (c0 + c - fc0)) * 4;
            px.set(data.subarray(s, s + 4), (r * nc + c) * 4);
          }
      } catch {
        px = null; // cross-origin without CORS taints the canvas
      }
    }
    for (let r = 0; r < nr; r++)
      for (let c = 0; c < nc; c++) {
        if (px) {
          const o = (r * nc + c) * 4;
          if (px[o + 3] < 40) continue;
          const lum = (0.2126 * px[o] + 0.7152 * px[o + 1] + 0.0722 * px[o + 2]) / 255;
          const v = dark ? lum : 1 - lum;
          const char = RAMP.charCodeAt(1 + Math.min(RAMP.length - 2, Math.floor(v * (RAMP.length - 1))));
          const q = (n: number) => Math.min(255, (n & 0xf0) | 0x08);
          put(grid, c0 + c, r0 + r, char, palette.id(`rgb(${q(px[o])},${q(px[o + 1])},${q(px[o + 2])})`));
        } else {
          const char = RAMP.charCodeAt(2 + (((c0 + c) * 7 + (r0 + r) * 13) % 5));
          put(grid, c0 + c, r0 + r, char, tone);
        }
      }
  };

  const box = (b: DOMRect, cs: CSSStyleDeclaration) => {
    const c0 = Math.floor(b.left / cw);
    const c1 = Math.floor((b.right - 1) / cw);
    const r0 = Math.floor(b.top / ch);
    const r1 = Math.floor((b.bottom - 1) / ch);
    if (c1 - c0 < 3 || r1 - r0 < 2) return;
    const side = (w: string, s: string, c: string) => parseFloat(w) > 0 && s !== "none" && !isTransparent(c);
    const top = side(cs.borderTopWidth, cs.borderTopStyle, cs.borderTopColor);
    const bottom = side(cs.borderBottomWidth, cs.borderBottomStyle, cs.borderBottomColor);
    const left = side(cs.borderLeftWidth, cs.borderLeftStyle, cs.borderLeftColor);
    const right = side(cs.borderRightWidth, cs.borderRightStyle, cs.borderRightColor);
    if (!top && !bottom && !left && !right) return;
    const H = 45; // -
    const V = 124; // |
    const X = 43; // +
    if (top) {
      const col = palette.id(cs.borderTopColor);
      for (let c = c0; c <= c1; c++) put(weak, c, r0, (c === c0 && left) || (c === c1 && right) ? X : H, col);
    }
    if (bottom) {
      const col = palette.id(cs.borderBottomColor);
      for (let c = c0; c <= c1; c++) put(weak, c, r1, (c === c0 && left) || (c === c1 && right) ? X : H, col);
    }
    if (left) {
      const col = palette.id(cs.borderLeftColor);
      for (let r = r0; r <= r1; r++) put(weak, c0, r, V, col);
    }
    if (right) {
      const col = palette.id(cs.borderRightColor);
      for (let r = r0; r <= r1; r++) put(weak, c1, r, V, col);
    }
  };

  let chars = 0;
  let elements = 0;
  const styles = new Map<Element, CSSStyleDeclaration>();
  const range = document.createRange();

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node.nodeType !== Node.ELEMENT_NODE) return NodeFilter.FILTER_ACCEPT;
      const el = node as Element;
      if (elements++ > MAX_ELEMENTS) return NodeFilter.FILTER_REJECT;
      const b = el.getBoundingClientRect();
      const hasBox = b.width > 0 && b.height > 0;
      // display:contents and friends report an empty box but still have
      // visible children, so only boxes that really sit offscreen are pruned.
      if (hasBox && offscreen(b)) return NodeFilter.FILTER_REJECT;
      const cs = getComputedStyle(el);
      if (cs.display === "none") return NodeFilter.FILTER_REJECT;
      styles.set(el, cs);
      if (!hasBox || cs.visibility === "hidden") return NodeFilter.FILTER_SKIP;
      const tag = el.tagName;
      if (tag === "IMG" || tag === "VIDEO" || tag === "CANVAS" || tag === "svg" || tag === "IFRAME") {
        shade(el, b, cs);
        return NodeFilter.FILTER_REJECT;
      }
      if (tag === "HR") {
        const r = Math.floor((b.top + b.height / 2) / ch);
        const col = palette.id(isTransparent(cs.borderTopColor) ? cs.color : cs.borderTopColor);
        for (let c = Math.floor(b.left / cw); c <= Math.floor((b.right - 1) / cw); c++) put(weak, c, r, 45, col);
        return NodeFilter.FILTER_SKIP;
      }
      box(b, cs);
      return NodeFilter.FILTER_SKIP;
    },
  });

  for (let node = walker.nextNode(); node && chars < MAX_CHARS; node = walker.nextNode()) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const text = node.nodeValue ?? "";
    if (!text.trim()) continue;
    const parent = node.parentElement;
    if (!parent) continue;
    const cs = styles.get(parent) ?? getComputedStyle(parent);
    if (cs.visibility === "hidden") continue;
    range.selectNodeContents(node);
    if (offscreen(range.getBoundingClientRect())) continue;
    const color = palette.id(isTransparent(cs.color) ? fallbackColor : cs.color);
    const font = fonts.id(cs);
    const asc = fonts.list[font].asc;
    const upper = cs.textTransform === "uppercase";
    const lower = cs.textTransform === "lowercase";
    for (let i = 0; i < text.length && chars < MAX_CHARS; i++) {
      let code = text.charCodeAt(i);
      if (code <= 32 || code === 160) continue;
      if (upper || lower) {
        const ch1 = upper ? text[i].toUpperCase() : text[i].toLowerCase();
        if (ch1.length === 1) code = ch1.charCodeAt(0);
      }
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const b = range.getBoundingClientRect();
      if (b.width === 0 || offscreen(b)) continue;
      // Big type simply lands one glyph per cell at its centre, so headings
      // read as letter-spaced terminal text.
      const c = Math.floor((b.left + b.width / 2) / cw);
      const r = Math.floor((b.top + b.height / 2) / ch);
      if (c >= 0 && r >= 0 && c < cols && r < rows && grid.code[r * cols + c] === 0) {
        const i2 = r * cols + c;
        grid.code[i2] = code;
        grid.color[i2] = color;
        grid.ox[i2] = b.left + b.width / 2;
        grid.oy[i2] = b.top + b.height * asc;
        grid.font[i2] = font;
      }
      chars++;
    }
  }

  for (let i = 0; i < size; i++)
    if (grid.code[i] === 0 && weak.code[i] !== 0) {
      grid.code[i] = weak.code[i];
      grid.color[i] = weak.color[i];
    }
  return grid;
}

/** The font size most of the visible text is set in, so the grid is drawn at
 *  the size the page already reads at instead of blowing the text up. */
function dominantFontSize(root: HTMLElement, vw: number, vh: number): number {
  const fallback = parseFloat(getComputedStyle(root).fontSize) || 16;
  const tally = new Map<number, number>();
  const seen = new Map<Element, number | null>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let nodes = 0;
  for (let node = walker.nextNode(); node && nodes < MAX_ELEMENTS; node = walker.nextNode()) {
    const len = node.nodeValue?.trim().length ?? 0;
    const parent = node.parentElement;
    if (!len || !parent) continue;
    nodes++;
    let size = seen.get(parent);
    if (size === undefined) {
      const b = parent.getBoundingClientRect();
      const visible = b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < vh && b.right > 0 && b.left < vw;
      size = visible ? parseFloat(getComputedStyle(parent).fontSize) || null : null;
      seen.set(parent, size);
    }
    if (size) tally.set(size, (tally.get(size) ?? 0) + len);
  }
  let best = fallback;
  let most = 0;
  for (const [size, count] of tally)
    if (count > most) {
      most = count;
      best = size;
    }
  return Math.max(10, Math.min(best, 24));
}

export interface AsciiMorph {
  /** Ease the current page into its ASCII grid. Resolves once the real
   *  content is hidden, so the navigation can be held until then. */
  start(root: HTMLElement): Promise<void>;
  /** Morph to the page now rendered in `root`, then ease back into it. */
  finish(root: HTMLElement): void;
  /** Drop the overlay and show the content immediately. */
  cancel(): void;
  readonly active: boolean;
}

export function createAsciiMorph(): AsciiMorph {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let mt: Metrics | null = null;
  let palette = new Palette();
  let fonts: Fonts | null = null;
  let from: Grid | null = null;
  let raf = 0;
  let stale = 0;
  let run = 0; // bumps on every start/cancel so stale frames bail out
  let fading: Animation | null = null;

  const cleanup = () => {
    cancelAnimationFrame(raf);
    clearTimeout(stale);
    fading?.cancel();
    fading = null;
    canvas?.remove();
    canvas = ctx = mt = from = fonts = null;
    delete document.documentElement.dataset.asciiMorph;
  };

  const drawCell = (i: number, code: number, color: string) => {
    const m = mt!;
    const c = i % m.cols;
    const r = (i - c) / m.cols;
    ctx!.clearRect(c * m.cw, r * m.ch, m.cw, m.ch);
    if (code === 0) return;
    ctx!.fillStyle = color;
    ctx!.fillText(String.fromCharCode(code), (c + 0.5) * m.cw, r * m.ch + m.base);
  };

  const drawGrid = (g: Grid) => {
    const m = mt!;
    ctx!.globalAlpha = 1;
    ctx!.font = m.font;
    ctx!.clearRect(0, 0, m.vw, m.vh);
    for (let i = 0; i < g.code.length; i++) if (g.code[i]) drawCell(i, g.code[i], palette.list[g.color[i]]);
  };

  /** Cells split into free-moving glyphs (grouped by font) and grid-only ones. */
  const split = (g: Grid) => {
    const text: number[] = [];
    const fixed: number[] = [];
    for (let i = 0; i < g.code.length; i++) {
      if (!g.code[i]) continue;
      if (Number.isNaN(g.ox[i])) fixed.push(i);
      else text.push(i);
    }
    text.sort((x, y) => g.font[x] - g.font[y]);
    return { text, fixed };
  };

  /** One frame between the real layout (p = 0) and the grid (p = 1). */
  const drawFree = (g: Grid, parts: { text: number[]; fixed: number[] }, p: number, textAlpha: number, fixedAlpha: number) => {
    const m = mt!;
    const cx = ctx!;
    const colors = palette.list;
    cx.clearRect(0, 0, m.vw, m.vh);
    if (fixedAlpha > 0.01) {
      cx.globalAlpha = fixedAlpha;
      cx.font = m.font;
      for (const i of parts.fixed) {
        const c = i % m.cols;
        const r = (i - c) / m.cols;
        cx.fillStyle = colors[g.color[i]];
        cx.fillText(String.fromCharCode(g.code[i]), (c + 0.5) * m.cw, r * m.ch + m.base);
      }
    }
    if (textAlpha > 0.01) {
      cx.globalAlpha = textAlpha;
      let current = -1;
      for (const i of parts.text) {
        const fi = g.font[i];
        if (fi !== current) {
          current = fi;
          const f = fonts!.list[fi];
          cx.font = `${f.prefix} ${(f.size + (m.fs - f.size) * p).toFixed(2)}px ${f.family}`;
        }
        const c = i % m.cols;
        const r = (i - c) / m.cols;
        const gx = (c + 0.5) * m.cw;
        const gy = r * m.ch + m.base;
        cx.fillStyle = colors[g.color[i]];
        cx.fillText(String.fromCharCode(g.code[i]), g.ox[i] + (gx - g.ox[i]) * p, g.oy[i] + (gy - g.oy[i]) * p);
      }
    }
    cx.globalAlpha = 1;
    cx.font = m.font;
  };

  return {
    get active() {
      return canvas !== null;
    },

    start(root) {
      cleanup();
      const mine = ++run;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const fs = dominantFontSize(root, vw, vh);
      const family = getComputedStyle(document.documentElement).getPropertyValue("--ss-font-mono").trim() || "monospace";
      const font = `${fs}px ${family}`;

      canvas = document.createElement("canvas");
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = `position:fixed;inset:0;width:${vw}px;height:${vh}px;pointer-events:none;z-index:1`;
      ctx = canvas.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";

      const mm = ctx.measureText("Mg");
      const cw = ctx.measureText("M").width || fs * 0.6;
      const ch = Math.round(fs * 1.3);
      const asc = mm.fontBoundingBoxAscent ?? fs * 0.8;
      const desc = mm.fontBoundingBoxDescent ?? fs * 0.2;
      const base = (ch - (asc + desc)) / 2 + asc;
      mt = { font, fs, base, cw, ch, cols: Math.ceil(vw / cw), rows: Math.ceil(vh / ch), vw, vh };

      palette = new Palette();
      fonts = new Fonts(ctx);
      const a = (from = capture(root, mt, palette, fonts));
      const parts = split(a);
      document.body.appendChild(canvas);

      // The real page fades out underneath while its glyphs drift onto the grid.
      fading = root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: IN_MS, easing: "ease-in", fill: "forwards" });

      return new Promise<void>((resolve) => {
        const t0 = performance.now();
        const frame = (now: number) => {
          if (mine !== run || !canvas) return resolve();
          const t = Math.min(1, (now - t0) / IN_MS);
          if (t < 1) {
            drawFree(a, parts, easeInOut(t), Math.min(1, t * 3), t);
            raf = requestAnimationFrame(frame);
            return;
          }
          drawGrid(a);
          document.documentElement.dataset.asciiMorph = "";
          stale = window.setTimeout(cleanup, STALE_MS);
          resolve();
        };
        drawFree(a, parts, 0, 0, 0);
        raf = requestAnimationFrame(frame);
      });
    },

    finish(root) {
      if (!canvas || !mt || !from || !fonts) return;
      clearTimeout(stale);
      const mine = run;
      const m = mt;
      const a = from;
      const b = capture(root, m, palette, fonts);
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--ss-accent").trim() || "currentColor";
      const colors = palette.list;

      // Only cells that hold a glyph on either page take part.
      const cells: number[] = [];
      for (let i = 0; i < a.code.length; i++) if (a.code[i] || b.code[i]) cells.push(i);
      const n = cells.length;
      const flip = new Float32Array(n); // when the cell settles on the new glyph
      const begin = new Float32Array(n); // when it starts scrambling
      const seed = new Uint32Array(n);
      // 0 = old glyph, 1 = scrambling, 2 = flashing, 3 = settled
      const state = new Uint8Array(n);
      const step = new Int32Array(n).fill(-1);
      for (let k = 0; k < n; k++) {
        const row = Math.floor(cells[k] / m.cols);
        // top-to-bottom sweep, roughened so it reads as noise, not a wipe
        flip[k] = SCRAMBLE_MS + (0.5 * (row / m.rows) + 0.5 * Math.random()) * (WAVE_MS - SCRAMBLE_MS);
        begin[k] = flip[k] - SCRAMBLE_MS * (0.6 + 0.4 * Math.random());
        seed[k] = (Math.random() * 0xffffffff) >>> 0;
      }

      const parts = split(b);
      let outStart = 0;
      const t0 = performance.now();

      const out = (now: number) => {
        if (mine !== run || !canvas) return;
        const t = Math.min(1, (now - outStart) / OUT_MS);
        if (t < 1) {
          // glyphs travel home first, then hand over to the real text
          drawFree(b, parts, 1 - easeInOut(t), 1 - Math.max(0, (t - 0.45) / 0.55), 1 - t);
          raf = requestAnimationFrame(out);
          return;
        }
        canvas.remove();
        canvas = ctx = mt = from = fonts = null;
      };

      const frame = (now: number) => {
        if (mine !== run || !canvas) return;
        const t = now - t0;
        for (let k = 0; k < n; k++) {
          const s = state[k];
          if (s === 3) continue;
          const i = cells[k];
          if (t >= flip[k] + FLASH_MS) {
            drawCell(i, b.code[i], colors[b.color[i]]);
            state[k] = 3;
          } else if (t >= flip[k]) {
            if (s !== 2) {
              drawCell(i, b.code[i], accent);
              state[k] = 2;
            }
          } else if (t >= begin[k]) {
            const st = Math.floor(t / SCRAMBLE_STEP_MS);
            if (st !== step[k]) {
              step[k] = st;
              state[k] = 1;
              const glyph = SCRAMBLE.charCodeAt(((seed[k] + Math.imul(st, 40503)) >>> 0) % SCRAMBLE.length);
              drawCell(i, glyph, colors[b.code[i] ? b.color[i] : a.color[i]]);
            }
          }
        }
        if (t < WAVE_MS + FLASH_MS) {
          raf = requestAnimationFrame(frame);
          return;
        }
        // Settled: ease the grid back into the real page.
        delete document.documentElement.dataset.asciiMorph;
        root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: OUT_MS, easing: "ease-in-out" });
        outStart = now;
        raf = requestAnimationFrame(out);
      };
      raf = requestAnimationFrame(frame);
    },

    cancel() {
      run++;
      cleanup();
    },
  };
}
