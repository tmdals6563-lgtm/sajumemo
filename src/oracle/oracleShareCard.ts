import type { Lang } from '../engine/types';
import { OBANGGI, OBANGGI_ORDER, type ObanggiId } from './obanggi';
import { RICE_CENTER, scatterRice, readRice } from './rice';
import { getYutGua, gradeLabel, yutCodeDigits } from './yutData';

/**
 * 1:1 (1080×1080) share cards for the three traditional oracles.
 * Same hanji paper, double scroll frame, window-lattice corners and 命 seal language as the
 * chart energy card (engine/shareCard.ts), drawn fully on-device with no external assets.
 */
export type OracleCard =
  | { kind: 'obanggi'; color: ObanggiId }
  | { kind: 'rice'; count: number }
  | { kind: 'yut'; code: string };

export const ORACLE_CARD_SIZE = 1080;

const C = {
  paper: '#F5F0E5',
  paperWarm: '#EDE4D3',
  ivory: '#F8F3E9',
  ink: '#1F1D1A',
  soft: '#45413A',
  muted: '#625C52',
  line: 'rgba(31, 29, 26, 0.22)',
  lineSoft: 'rgba(31, 29, 26, 0.1)',
  seal: '#9D3C2C',
};

const SERIF_KO =
  '"Noto Serif CJK KR", "Noto Serif KR", "Nanum Myeongjo", Georgia, "Times New Roman", Batang, "바탕", serif';
const SANS_KO =
  '"Noto Sans CJK KR", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", Arial, sans-serif';
const SERIF_JA =
  '"Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", "Noto Serif CJK JP", "Noto Serif CJK KR", Georgia, serif';
const SANS_JA =
  '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "YuGothic", "Noto Sans JP", "Noto Sans CJK JP", "Noto Sans CJK KR", "IPAGothic", sans-serif';

function serif(lang: Lang): string {
  return lang === 'ja' ? SERIF_JA : SERIF_KO;
}
function sans(lang: Lang): string {
  return lang === 'ja' ? SANS_JA : SANS_KO;
}
function font(weight: number, size: number, family: 'serif' | 'sans', lang: Lang): string {
  return `${weight} ${size}px ${family === 'serif' ? serif(lang) : sans(lang)}`;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawHanjiTexture(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  const rnd = mulberry32(20260123);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 180; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    const len = 16 + rnd() * 64;
    const ang = rnd() * Math.PI;
    ctx.strokeStyle = `rgba(124, 98, 62, ${0.025 + rnd() * 0.035})`;
    ctx.lineWidth = 0.7 + rnd() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  for (let i = 0; i < 60; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    ctx.fillStyle = `rgba(110, 86, 54, ${0.03 + rnd() * 0.03})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + rnd() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function spacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
  align: 'left' | 'center' | 'right' = 'left',
): number {
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
  let cursor = align === 'left' ? x : align === 'center' ? x - total / 2 : x - total;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((ch, i) => {
    ctx.fillText(ch, cursor, y);
    cursor += widths[i] + spacing;
  });
  ctx.textAlign = prevAlign;
  return total;
}

function drawLattice(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  const half = size / 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x, y, size, size);
  ctx.beginPath();
  ctx.moveTo(x + half, y);
  ctx.lineTo(x + half, y + size);
  ctx.moveTo(x, y + half);
  ctx.lineTo(x + size, y + half);
  ctx.stroke();
  ctx.restore();
}

function drawBrandMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.save();
  roundRect(ctx, x, y, size, size, size * 0.22);
  ctx.fillStyle = C.seal;
  ctx.fill();
  const barW = size * 0.115;
  const bars: Array<[number, number]> = [
    [0.24, 0.47],
    [0.41, 0.66],
    [0.58, 0.4],
    [0.75, 0.55],
  ];
  ctx.fillStyle = C.ivory;
  for (const [fx, fh] of bars) {
    roundRect(ctx, x + size * fx, y + size * (0.86 - fh), barW, size * fh, barW * 0.25);
    ctx.fill();
  }
  ctx.restore();
}

function drawSmallSeal(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, glyph = '命'): void {
  ctx.save();
  ctx.shadowColor = 'rgba(31, 29, 26, 0.18)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  roundRect(ctx, x, y, size, size, size * 0.16);
  ctx.fillStyle = C.seal;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x + size * 0.12, y + size * 0.12, size * 0.76, size * 0.76, size * 0.1);
  ctx.strokeStyle = 'rgba(248, 243, 233, 0.5)';
  ctx.lineWidth = Math.max(1.5, size * 0.03);
  ctx.stroke();
  ctx.fillStyle = C.ivory;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${size * 0.5}px ${SERIF_KO}`;
  ctx.fillText(glyph, x + size / 2, y + size / 2 + size * 0.02);
  ctx.textBaseline = 'alphabetic';
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, charWrap: boolean): string[] {
  const lines: string[] = [];
  if (charWrap) {
    const noLineStart = '、。・）」』ーぁぃぅぇぉっゃゅょ！？';
    let line = '';
    for (const ch of text) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) {
        if (noLineStart.includes(ch)) {
          lines.push(test);
          line = '';
          continue;
        }
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

interface FitOptions {
  cx: number;
  y: number;
  maxWidth: number;
  maxLines: number;
  sizes: number[];
  lineFactor: number;
  weight: number;
  family: 'serif' | 'sans';
  lang: Lang;
  color: string;
  align?: 'center' | 'left';
  charWrap?: boolean;
}

/** Draws wrapped text, stepping the font size down until it fits within maxLines. Returns the bottom y. */
function drawFitted(ctx: CanvasRenderingContext2D, text: string, o: FitOptions): number {
  const charWrap = o.charWrap ?? o.lang === 'ja';
  let chosen = o.sizes[o.sizes.length - 1];
  let lines: string[] = [];
  for (const size of o.sizes) {
    ctx.font = font(o.weight, size, o.family, o.lang);
    lines = wrapLines(ctx, text, o.maxWidth, charWrap);
    chosen = size;
    if (lines.length <= o.maxLines) break;
  }
  ctx.fillStyle = o.color;
  ctx.textAlign = o.align ?? 'center';
  const lineHeight = Math.round(chosen * o.lineFactor);
  let y = o.y;
  const shown = lines.slice(0, o.maxLines);
  if (lines.length > o.maxLines && shown.length) {
    const last = shown[shown.length - 1];
    shown[shown.length - 1] = `${last.slice(0, Math.max(0, last.length - 1))}…`;
  }
  for (const line of shown) {
    ctx.fillText(line, o.cx, y);
    y += lineHeight;
  }
  return y - lineHeight;
}

function drawFrame(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, C.ivory);
  grad.addColorStop(0.55, C.paper);
  grad.addColorStop(1, C.paperWarm);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  drawHanjiTexture(ctx, W, H);

  const frame = 40;
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(frame, frame, W - frame * 2, H - frame * 2);
  const inner = frame + 10;
  ctx.strokeStyle = C.lineSoft;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(inner, inner, W - inner * 2, H - inner * 2);

  const latSize = 22;
  const latInset = inner + 7;
  const latColor = 'rgba(157, 60, 44, 0.28)';
  drawLattice(ctx, latInset, latInset, latSize, latColor);
  drawLattice(ctx, W - latInset - latSize, latInset, latSize, latColor);
  drawLattice(ctx, latInset, H - latInset - latSize, latSize, latColor);
  drawLattice(ctx, W - latInset - latSize, H - latInset - latSize, latSize, latColor);
}

function drawHeader(ctx: CanvasRenderingContext2D, W: number, lang: Lang, kindLabel: string): void {
  const pad = 86;
  drawBrandMark(ctx, pad, pad + 4, 58);
  ctx.fillStyle = C.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = font(700, 36, 'serif', 'ko');
  ctx.fillText('SajuMemo', pad + 78, pad + 40);
  ctx.font = font(400, 22, 'sans', lang);
  ctx.fillStyle = C.muted;
  const sub = lang === 'ko' ? '전통 점 · 옛 놀이' : lang === 'ja' ? '伝統占い · 昔の遊び' : 'Traditional Korean oracles';
  ctx.fillText(sub, pad + 78, pad + 70);

  ctx.font = font(600, 21, 'sans', lang);
  ctx.fillStyle = C.muted;
  spacedText(ctx, kindLabel, W - pad, pad + 38, lang === 'ko' ? 4 : 5, 'right');

  const ruleY = pad + 92;
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pad, ruleY);
  ctx.lineTo(W - pad, ruleY);
  ctx.moveTo(pad, ruleY + 5);
  ctx.lineTo(W - pad, ruleY + 5);
  ctx.stroke();
  ctx.fillStyle = C.paper;
  ctx.fillRect(W / 2 - 12, ruleY - 9, 24, 23);
  drawLattice(ctx, W / 2 - 7, ruleY - 4, 14, 'rgba(157, 60, 44, 0.45)');
}

function drawFooter(ctx: CanvasRenderingContext2D, W: number, H: number, lang: Lang): void {
  const pad = 86;
  const footY = H - 84;
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, footY);
  ctx.lineTo(W - pad, footY);
  ctx.stroke();
  ctx.strokeStyle = C.lineSoft;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(pad, footY + 5);
  ctx.lineTo(W - pad, footY + 5);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = font(500, 21, 'sans', lang);
  ctx.fillStyle = C.soft;
  ctx.fillText('sajumemo', pad, footY + 42);
  ctx.textAlign = 'right';
  ctx.fillStyle = C.muted;
  const tag =
    lang === 'ko'
      ? '무료 전통 점 · 기기에서만 계산'
      : lang === 'ja'
        ? '無料の伝統占い · 端末の中だけ'
        : 'free traditional oracles · on-device';
  ctx.fillText(tag, W - pad, footY + 42);
}

const KIND_LABEL: Record<Lang, { obanggi: string; rice: string; yut: string }> = {
  ko: { obanggi: '오방기 뽑기 · OBANGGI', rice: '쌀점 · 척미점', yut: '윷점 · 64괘' },
  en: { obanggi: 'OBANGGI FLAG PULL', rice: 'RICE GRAIN ORACLE', yut: 'YUT STICKS ORACLE' },
  ja: { obanggi: '五方旗引き', rice: '米占い · 尺米占', yut: 'ユッ占い · 64卦' },
};

function drawActionPanel(
  ctx: CanvasRenderingContext2D,
  lang: Lang,
  label: string,
  text: string,
  top: number,
  height: number,
  tint: string,
): void {
  const pad = 86;
  const left = pad;
  const right = ORACLE_CARD_SIZE - pad;
  ctx.save();
  roundRect(ctx, left, top, right - left, height, 10);
  ctx.fillStyle = tint;
  ctx.fill();
  ctx.strokeStyle = 'rgba(157, 60, 44, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = font(700, 21, 'sans', lang);
  ctx.fillStyle = C.seal;
  spacedText(ctx, label, ORACLE_CARD_SIZE / 2, top + 36, lang === 'ko' ? 3 : 4, 'center');
  drawFitted(ctx, text, {
    cx: ORACLE_CARD_SIZE / 2,
    y: top + 78,
    maxWidth: right - left - 72,
    maxLines: 2,
    sizes: [27, 26, 25, 24, 23],
    lineFactor: 1.3,
    weight: 500,
    family: 'sans',
    lang,
    color: C.ink,
  });
}

function drawObanggiCard(ctx: CanvasRenderingContext2D, lang: Lang, color: ObanggiId): void {
  const W = ORACLE_CARD_SIZE;
  const cx = W / 2;
  const flag = OBANGGI[color];
  const copy = flag.copy[lang];

  // Big flag seal
  const sealSize = 226;
  const sealTop = 214;
  const sealLeft = cx - sealSize / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(31, 29, 26, 0.16)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 9;
  roundRect(ctx, sealLeft, sealTop, sealSize, sealSize, sealSize * 0.14);
  ctx.fillStyle = flag.cloth;
  ctx.fill();
  ctx.restore();
  if (color === 'white') {
    roundRect(ctx, sealLeft, sealTop, sealSize, sealSize, sealSize * 0.14);
    ctx.strokeStyle = 'rgba(31, 29, 26, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  roundRect(ctx, sealLeft + 10, sealTop + 10, sealSize - 20, sealSize - 20, sealSize * 0.1);
  ctx.strokeStyle = 'rgba(248, 243, 233, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = color === 'white' ? C.ink : C.ivory;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${sealSize * 0.56}px ${SERIF_KO}`;
  ctx.fillText(flag.hanja, cx, sealTop + sealSize / 2 + sealSize * 0.02);
  ctx.textBaseline = 'alphabetic';
  drawSmallSeal(ctx, sealLeft + sealSize - 48 - 8, sealTop + sealSize - 48 - 8, 48, '命');

  // Five colour swatches — the picked one is ringed
  const sw = 62;
  const gap = 14;
  const total = sw * 5 + gap * 4;
  const sx = cx - total / 2;
  const sy = sealTop + sealSize + 16;
  OBANGGI_ORDER.forEach((id, i) => {
    const x = sx + i * (sw + gap);
    roundRect(ctx, x, sy, sw, 14, 7);
    ctx.fillStyle = OBANGGI[id].cloth;
    ctx.fill();
    if (id === 'white') {
      ctx.strokeStyle = 'rgba(31, 29, 26, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (id === color) {
      roundRect(ctx, x - 3, sy - 3, sw + 6, 20, 10);
      ctx.strokeStyle = C.seal;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  });

  // Name + direction/element
  ctx.textAlign = 'center';
  ctx.fillStyle = C.ink;
  ctx.font = font(700, 68, 'serif', lang);
  ctx.fillText(copy.name, cx, sealTop + sealSize + 94);

  ctx.font = font(600, 27, 'sans', lang);
  ctx.fillStyle = flag.ink;
  const dirLine = `${copy.direction} · ${copy.element}`;
  spacedText(ctx, dirLine, cx, sealTop + sealSize + 138, 2, 'center');

  ctx.font = font(500, 30, 'serif', lang);
  ctx.fillStyle = C.soft;
  ctx.fillText(`${copy.keyword}`, cx, sealTop + sealSize + 182);

  // Energy phrase + advice
  ctx.font = font(600, 28, 'sans', lang);
  ctx.fillStyle = C.seal;
  ctx.fillText(`“${copy.energy}”`, cx, sealTop + sealSize + 226);

  drawFitted(ctx, copy.advice, {
    cx,
    y: sealTop + sealSize + 274,
    maxWidth: W - 86 * 2 - 20,
    maxLines: 3,
    sizes: [28, 27, 26, 25, 24],
    lineFactor: 1.45,
    weight: 400,
    family: 'sans',
    lang,
    color: C.ink,
  });

  drawActionPanel(
    ctx,
    lang,
    lang === 'ko' ? '오늘 해볼 일' : lang === 'ja' ? '今日やってみること' : 'TRY TODAY',
    copy.action,
    826,
    128,
    flag.tint,
  );
}

function drawRiceCard(ctx: CanvasRenderingContext2D, lang: Lang, count: number): void {
  const W = ORACLE_CARD_SIZE;
  const cx = W / 2;
  const reading = readRice(count, lang);

  // Brass bowl (top view)
  const cy = 424;
  const R = 192;
  const bowl = ctx.createRadialGradient(cx - 50, cy - 60, 20, cx, cy, R);
  bowl.addColorStop(0, '#d9b46a');
  bowl.addColorStop(0.7, '#b08a45');
  bowl.addColorStop(1, '#7d5f2a');
  ctx.save();
  ctx.shadowColor = 'rgba(31, 29, 26, 0.22)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = bowl;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, R - 12, 0, Math.PI * 2);
  const inner = ctx.createRadialGradient(cx, cy, 10, cx, cy, R - 12);
  inner.addColorStop(0, '#8f6f34');
  inner.addColorStop(1, '#a37f3d');
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(248, 243, 233, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, R - 12, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(31, 29, 26, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Centre pile — NOT counted. Drawn as a quiet mound inside the pile radius.
  const scale = R / 50; // stage percent → pixels
  const pileR = 25 * scale * 0.92;
  const rnd = mulberry32(4242 + count * 13);
  const pileGrains = 34;
  for (let i = 0; i < pileGrains; i += 1) {
    const a = (i / pileGrains) * Math.PI * 2 + rnd() * 0.6;
    const r = Math.sqrt(rnd()) * pileR;
    drawGrain(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, rnd() * 180, 11, 4.6, 'rgba(248, 243, 233, 0.92)');
  }

  // Scattered grains — EXACTLY `count` of them (same scatterRice output the page uses)
  const grains = scatterRice(count, count);
  for (const g of grains) {
    const px = cx + (g.x - RICE_CENTER) * scale;
    const py = cy + (g.y - RICE_CENTER) * scale;
    drawGrain(ctx, px, py, g.rot, 12 * g.scale, 5 * g.scale, C.ivory, 'rgba(31, 29, 26, 0.35)');
  }

  // Count + parity
  ctx.textAlign = 'center';
  ctx.fillStyle = C.ink;
  ctx.font = `700 108px ${serif(lang)}`;
  const unit = lang === 'ko' ? '알' : lang === 'ja' ? 'つぶ' : 'grains';
  const numText = String(count);
  const numW = ctx.measureText(numText).width;
  ctx.font = font(500, 32, 'sans', lang);
  const unitW = ctx.measureText(unit).width;
  const totalW = numW + 10 + unitW;
  const startX = cx - totalW / 2;
  ctx.textAlign = 'left';
  ctx.font = `700 108px ${serif(lang)}`;
  ctx.fillStyle = C.ink;
  ctx.fillText(numText, startX, 704);
  ctx.font = font(500, 32, 'sans', lang);
  ctx.fillStyle = C.muted;
  ctx.fillText(unit, startX + numW + 10, 704);

  ctx.textAlign = 'center';
  ctx.font = font(600, 28, 'sans', lang);
  ctx.fillStyle = C.seal;
  const parityWord = reading.parity === 'yang'
    ? (lang === 'ko' ? '홀수 · 陽 · 나아가기' : lang === 'ja' ? '奇数 · 陽 · 進む' : 'ODD · YANG · GO AHEAD')
    : (lang === 'ko' ? '짝수 · 陰 · 멈추고 살피기' : lang === 'ja' ? '偶数 · 陰 · 立ち止まって見る' : 'EVEN · YIN · PAUSE AND LOOK');
  spacedText(ctx, parityWord, cx, 748, lang === 'en' ? 2 : 1, 'center');

  drawFitted(ctx, reading.copy.title, {
    cx,
    y: 810,
    maxWidth: W - 86 * 2 - 30,
    maxLines: 1,
    sizes: [44, 40, 36, 32, 28],
    lineFactor: 1.3,
    weight: 600,
    family: 'serif',
    lang,
    color: C.ink,
  });

  drawFitted(ctx, reading.copy.action, {
    cx,
    y: 860,
    maxWidth: W - 86 * 2 - 24,
    maxLines: 2,
    sizes: [26, 25, 24, 23],
    lineFactor: 1.35,
    weight: 500,
    family: 'sans',
    lang,
    color: C.soft,
  });
}

function drawGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rotDeg: number,
  rx: number,
  ry: number,
  fill: string,
  stroke?: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawYutCard(ctx: CanvasRenderingContext2D, lang: Lang, code: string): void {
  const W = ORACLE_CARD_SIZE;
  const cx = W / 2;
  const gua = getYutGua(code);
  if (!gua) return;
  const digits = yutCodeDigits(code);

  // Three seal squares
  const s = 142;
  const gap = 26;
  const total = s * 3 + gap * 2;
  const startX = cx - total / 2;
  const top = 214;
  digits.forEach((d, i) => {
    const x = startX + i * (s + gap);
    ctx.save();
    ctx.shadowColor = 'rgba(31, 29, 26, 0.16)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    roundRect(ctx, x, top, s, s, 18);
    ctx.fillStyle = C.seal;
    ctx.fill();
    ctx.restore();
    roundRect(ctx, x + 8, top + 8, s - 16, s - 16, 12);
    ctx.strokeStyle = 'rgba(248, 243, 233, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = C.ivory;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 88px ${SERIF_KO}`;
    ctx.fillText(String(d), x + s / 2, top + s / 2 + 4);
    ctx.textBaseline = 'alphabetic';
  });
  drawSmallSeal(ctx, startX + total - 48 - 6, top + s - 48 - 6, 48, '命');

  // Name + hanja + grade
  ctx.textAlign = 'center';
  drawFitted(ctx, gua.name[lang], {
    cx,
    y: top + s + 64,
    maxWidth: W - 86 * 2 - 40,
    maxLines: 1,
    sizes: [46, 42, 38, 34, 30, 26],
    lineFactor: 1.25,
    weight: 600,
    family: 'serif',
    lang,
    color: C.ink,
  });

  // fixed second line: hanja · grade
  const line2Y = top + s + 118;
  ctx.font = font(600, 28, 'sans', lang);
  ctx.fillStyle = C.seal;
  const grade = gradeLabel(gua.grade, lang);
  const gradeText = lang === 'ko' ? `길흉 · ${grade}` : lang === 'ja' ? `吉凶 · ${grade}` : `Tone · ${grade}`;
  ctx.fillText(`${gua.hanja}  ·  ${gradeText}`, cx, line2Y);

  // oneLine
  drawFitted(ctx, gua.copy[lang].oneLine, {
    cx,
    y: top + s + 168,
    maxWidth: W - 86 * 2 - 30,
    maxLines: 2,
    sizes: [34, 32, 30, 28, 26],
    lineFactor: 1.3,
    weight: 500,
    family: 'serif',
    lang,
    color: C.ink,
  });

  // body: 2–3 sentences, fits 4 lines
  drawFitted(ctx, gua.copy[lang].body, {
    cx,
    y: 618,
    maxWidth: W - 86 * 2 - 20,
    maxLines: 4,
    sizes: [27, 26, 25, 24, 23],
    lineFactor: 1.42,
    weight: 400,
    family: 'sans',
    lang,
    color: C.soft,
  });

  drawActionPanel(
    ctx,
    lang,
    lang === 'ko' ? '이달의 조언' : lang === 'ja' ? '今月の助言' : 'ADVICE FOR THIS MONTH',
    gua.copy[lang].advice,
    832,
    136,
    'rgba(157, 60, 44, 0.07)',
  );
}

export function drawOracleCard(canvas: HTMLCanvasElement, card: OracleCard, lang: Lang): void {
  const W = ORACLE_CARD_SIZE;
  const H = ORACLE_CARD_SIZE;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);
  drawFrame(ctx, W, H);
  drawHeader(ctx, W, lang, KIND_LABEL[lang][card.kind]);
  if (card.kind === 'obanggi') drawObanggiCard(ctx, lang, card.color);
  if (card.kind === 'rice') drawRiceCard(ctx, lang, card.count);
  if (card.kind === 'yut') drawYutCard(ctx, lang, card.code);
  drawFooter(ctx, W, H, lang);
}

export function oracleCardFilename(card: OracleCard): string {
  if (card.kind === 'obanggi') return `sajumemo-obanggi-${card.color}.png`;
  if (card.kind === 'rice') return `sajumemo-rice-${card.count}.png`;
  return `sajumemo-yut-${card.code}.png`;
}

export function renderOracleCardToBlob(card: OracleCard, lang: Lang): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    drawOracleCard(canvas, card, lang);
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not create the oracle card image.'));
    }, 'image/png');
  });
}
