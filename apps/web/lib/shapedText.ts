import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Correct Bangla text on generated images (story cards, link previews).
 *
 * The image renderer (satori) draws glyphs one by one without text shaping, so
 * Bangla vowel signs land in the wrong place and joined letters (ক্ষ, স্প) break
 * apart. Here the text is shaped with HarfBuzz (the engine Chrome and Android use),
 * wrapped into lines, and returned as an SVG of glyph outlines that the card shows
 * as an image. Latin runs inside Bangla text (e.g. "(SpaceX)") use Inter.
 */

const BENGALI = /[\u0980-\u09FF\u0964\u0965]/; // Bengali block + danda (।) and double danda (॥)
export const hasBengali = (text?: string) => !!text && BENGALI.test(text);

type Weight = 400 | 700;
type HbFont = { font: any; upem: number; id: string };
type Glyph = { g: number; x: number; y: number; font: HbFont };
type Word = { glyphs: Glyph[]; width: number }; // in em units

const FONT_FILES = {
  bn: { 400: "noto-sans-bengali-400.ttf", 700: "noto-sans-bengali-700.ttf" },
  latin: { 400: "inter-latin-400.ttf", 700: "inter-latin-800.ttf" }
} as const;

// Noto Sans Bengali vertical metrics (per em): ascender .917, descender .408.
const ASC = 0.917;
const DESC = 0.408;

let hbPromise: Promise<any> | null = null;
const fonts = new Map<string, Promise<HbFont>>();

function harfbuzz() {
  if (!hbPromise) {
    hbPromise = import("harfbuzzjs").then(m => (m as any).default ?? m).then((p: any) => p);
  }
  return hbPromise;
}

function loadFont(kind: "bn" | "latin", weight: Weight): Promise<HbFont> {
  const key = `${kind}-${weight}`;
  let f = fonts.get(key);
  if (!f) {
    f = (async () => {
      const hb = await harfbuzz();
      const data = await readFile(join(process.cwd(), "assets", "fonts", FONT_FILES[kind][weight]));
      const blob = hb.createBlob(new Uint8Array(data).buffer);
      const face = hb.createFace(blob, 0);
      const font = hb.createFont(face);
      return { font, upem: face.upem as number, id: key };
    })();
    fonts.set(key, f);
  }
  return f;
}

/** Split a word into runs of Bangla vs other characters (the Bangla font has no Latin or ASCII punctuation). */
function runs(text: string) {
  const out: { bn: boolean; text: string }[] = [];
  for (const ch of text) {
    const bn = BENGALI.test(ch) || ch === "\u200c" || ch === "\u200d";
    const last = out[out.length - 1];
    if (last && last.bn === bn) last.text += ch;
    else out.push({ bn, text: ch });
  }
  return out;
}

async function shapeWord(text: string, weight: Weight): Promise<Word> {
  const hb = await harfbuzz();
  const glyphs: Glyph[] = [];
  let x = 0;
  for (const run of runs(text)) {
    const f = await loadFont(run.bn ? "bn" : "latin", weight);
    const buf = hb.createBuffer();
    buf.addText(run.text);
    buf.guessSegmentProperties();
    hb.shape(f.font, buf);
    for (const g of buf.json() as { g: number; ax: number; dx: number; dy: number }[]) {
      glyphs.push({ g: g.g, x: x + g.dx / f.upem, y: g.dy / f.upem, font: f });
      x += g.ax / f.upem;
    }
    buf.destroy();
  }
  return { glyphs, width: x };
}

export type ShapedBlock = { src: string; width: number; height: number; lines: number; truncated: boolean };

/**
 * Shape and wrap `text` into at most `maxLines` lines of `maxWidth` px.
 * Returns an SVG data URI sized to the text (use as <img src>).
 */
export async function shapeBlock(
  text: string,
  opts: { size: number; maxWidth: number; maxLines: number; weight?: Weight; color: string; lineHeight?: number }
): Promise<ShapedBlock> {
  const { size, maxWidth, maxLines, color } = opts;
  const weight = opts.weight ?? 400;
  const lh = (opts.lineHeight ?? 1.4) * size;
  const words = await Promise.all(text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean).map(w => shapeWord(w, weight)));
  const space = (await shapeWord("a b", weight)).width - (await shapeWord("ab", weight)).width;
  const ellipsis = await shapeWord("…", weight);

  const lines: Word[][] = [];
  let line: Word[] = [];
  let lineW = 0;
  let truncated = false;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const add = (line.length ? space : 0) + w.width;
    if (line.length && (lineW + add) * size > maxWidth) {
      lines.push(line);
      if (lines.length === maxLines) { truncated = true; break; }
      line = [w];
      lineW = w.width;
    } else {
      line.push(w);
      lineW += add;
    }
  }
  if (!truncated && line.length) lines.push(line);

  // Shorten the last line to fit "…" when text was cut.
  if (truncated) {
    const last = lines[lines.length - 1];
    const width = () => last.reduce((a, w, i) => a + w.width + (i ? space : 0), 0);
    while (last.length > 1 && (width() + ellipsis.width) * size > maxWidth) last.pop();
    last.push(ellipsis);
  }

  let widest = 0;
  const paths: string[] = [];
  const cache = new Map<string, string>();
  lines.forEach((ln, li) => {
    const baseline = li * lh + (lh - (ASC + DESC) * size) / 2 + ASC * size;
    let x = 0;
    ln.forEach((w, wi) => {
      if (wi && w !== ellipsis) x += space;
      for (const g of w.glyphs) {
        const key = `${g.font.id}:${g.g}`;
        const d = cache.get(key) ?? g.font.font.glyphToPath(g.g);
        cache.set(key, d);
        if (!d) continue;
        const k = size / g.font.upem;
        paths.push(`<path transform="translate(${((x + g.x) * size).toFixed(2)} ${(baseline - g.y * size).toFixed(2)}) scale(${k.toFixed(5)} ${(-k).toFixed(5)})" d="${d}"/>`);
      }
      x += w.width;
    });
    widest = Math.max(widest, x * size);
  });
  const width = Math.ceil(Math.min(maxWidth, widest) + 2);
  const height = Math.ceil(lines.length * lh);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><g fill="${color}">${paths.join("")}</g></svg>`;
  return { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, width, height, lines: lines.length, truncated };
}
