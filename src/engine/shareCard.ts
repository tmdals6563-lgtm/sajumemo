import { DAY_MASTER_CONTENT } from '../content/dayMasters';
import { DAY_PILLAR_CONTENT } from '../content/dayPillars';
import { ELEMENT_CONTENT } from '../content/elements';
import type { ChartResult, ElementKey, Lang, ShareCardRatio } from './types';

export const SHARE_CARD_COLORS = {
  paper: '#F5F0E5',
  paperWarm: '#EDE4D3',
  ink: '#1F1D1A',
  soft: '#57524A',
  muted: '#6E685D',
  line: 'rgba(31, 29, 26, 0.22)',
  lineSoft: 'rgba(31, 29, 26, 0.1)',
  seal: '#9D3C2C',
  ivory: '#F8F3E9',
  // 오방색을 채도 낮게 옮긴 다섯 빛: 쑥빛 · 주홍 · 황토 · 먹빛 · 쪽빛
  elements: {
    wood: '#4E7A54',
    fire: '#B4483A',
    earth: '#A98544',
    metal: '#7D7A70',
    water: '#3F6478',
  } as Record<ElementKey, string>,
};

const SERIF_KO =
  '"Noto Serif CJK KR", "Noto Serif KR", "Nanum Myeongjo", Georgia, "Times New Roman", Batang, "바탕", serif';
const SANS_KO =
  '"Noto Sans CJK KR", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", Arial, sans-serif';
const SERIF_JA =
  '"Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", "Noto Serif CJK JP", "Noto Serif CJK KR", Georgia, serif';
const SANS_JA =
  '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "YuGothic", "Noto Sans JP", "Noto Sans CJK JP", "Noto Sans CJK KR", "IPAGothic", sans-serif';

const ELEMENT_ORDER: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

function serifFor(lang: Lang): string {
  return lang === 'ja' ? SERIF_JA : SERIF_KO;
}

function sansFor(lang: Lang): string {
  return lang === 'ja' ? SANS_JA : SANS_KO;
}

function font(weight: number, size: number, family: 'serif' | 'sans', lang: Lang): string {
  return `${weight} ${size}px ${family === 'serif' ? serifFor(lang) : sansFor(lang)}`;
}

/** Small deterministic PRNG so the hanji fibres look the same on every render. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Very quiet hanji fibre layer: short strands and a few specks, low alpha only. */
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

/** Draws letter-spaced text and returns its total width. */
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

/** A small window-lattice (창살) square: four panes made of plain straight lines. */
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
  ctx.fillStyle = SHARE_CARD_COLORS.seal;
  ctx.fill();
  const barW = size * 0.115;
  const bars: Array<[number, number]> = [
    [0.24, 0.47],
    [0.41, 0.66],
    [0.58, 0.4],
    [0.75, 0.55],
  ];
  ctx.fillStyle = SHARE_CARD_COLORS.ivory;
  for (const [fx, fh] of bars) {
    roundRect(ctx, x + size * fx, y + size * (0.86 - fh), barW, size * fh, barW * 0.25);
    ctx.fill();
  }
  ctx.restore();
}

/** A small cinnabar seal (낙관) stamped next to the day-master seal. */
function drawSmallSeal(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, glyph: string): void {
  ctx.save();
  ctx.shadowColor = 'rgba(31, 29, 26, 0.18)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  roundRect(ctx, x, y, size, size, size * 0.16);
  ctx.fillStyle = SHARE_CARD_COLORS.seal;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x + size * 0.12, y + size * 0.12, size * 0.76, size * 0.76, size * 0.1);
  ctx.strokeStyle = 'rgba(248, 243, 233, 0.5)';
  ctx.lineWidth = Math.max(1.5, size * 0.03);
  ctx.stroke();
  ctx.fillStyle = SHARE_CARD_COLORS.ivory;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${size * 0.5}px ${SERIF_KO}`;
  ctx.fillText(glyph, x + size / 2, y + size / 2 + size * 0.02);
  ctx.textBaseline = 'alphabetic';
}

export function shareCardDimensions(ratio: ShareCardRatio): { width: number; height: number } {
  return ratio === '1:1' ? { width: 1080, height: 1080 } : { width: 1080, height: 1920 };
}

/**
 * Renders the energy card. Deliberately uses ONLY derived chart data —
 * no birth date, time or place ever reaches this function's drawing code.
 */
export function drawShareCard(
  canvas: HTMLCanvasElement,
  chart: ChartResult,
  lang: Lang,
  ratio: ShareCardRatio,
): void {
  const { width: W, height: H } = shareCardDimensions(ratio);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const story = ratio === '9:16';
  const ja = lang === 'ja';

  // Paper background — hanji ivory wash
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#F8F3E9');
  grad.addColorStop(0.55, SHARE_CARD_COLORS.paper);
  grad.addColorStop(1, SHARE_CARD_COLORS.paperWarm);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Quiet paper fibres (kept under the type and frames)
  drawHanjiTexture(ctx, W, H);

  // Double frame — an outer scroll edge and a finer inner ruled line (문틀)
  const frame = story ? 46 : 40;
  ctx.strokeStyle = SHARE_CARD_COLORS.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(frame, frame, W - frame * 2, H - frame * 2);
  const inner = frame + 10;
  ctx.strokeStyle = SHARE_CARD_COLORS.lineSoft;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(inner, inner, W - inner * 2, H - inner * 2);

  // Window-lattice corner squares (창살) in the four corners of the inner frame
  const latSize = story ? 26 : 22;
  const latInset = inner + 7;
  const latColor = 'rgba(157, 60, 44, 0.28)';
  drawLattice(ctx, latInset, latInset, latSize, latColor);
  drawLattice(ctx, W - latInset - latSize, latInset, latSize, latColor);
  drawLattice(ctx, latInset, H - latInset - latSize, latSize, latColor);
  drawLattice(ctx, W - latInset - latSize, H - latInset - latSize, latSize, latColor);

  // ---- Header
  const pad = story ? 104 : 86;
  drawBrandMark(ctx, pad, pad + 4, story ? 62 : 58);
  ctx.fillStyle = SHARE_CARD_COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = font(700, story ? 38 : 36, 'serif', 'ko');
  ctx.fillText('SajuMemo', pad + (story ? 82 : 78), pad + 40);
  ctx.font = font(400, 22, 'sans', lang);
  ctx.fillStyle = SHARE_CARD_COLORS.muted;
  ctx.fillText(ja ? '사주메모 · 四柱推命ノート' : '사주메모 · K-Saju note', pad + (story ? 82 : 78), pad + 70);

  ctx.font = font(600, 21, 'sans', lang);
  ctx.fillStyle = SHARE_CARD_COLORS.muted;
  spacedText(
    ctx,
    lang === 'ko' ? '에너지 카드' : ja ? 'エネルギーカード' : 'ENERGY CARD',
    W - pad,
    pad + 38,
    ja ? 3 : 5,
    'right',
  );
  if (chart.nickname) {
    ctx.font = font(500, story ? 30 : 26, 'sans', lang);
    ctx.fillStyle = SHARE_CARD_COLORS.seal;
    ctx.textAlign = 'right';
    const nameLine = lang === 'ko' ? `${chart.nickname} 님` : ja ? `${chart.nickname} さん` : `for ${chart.nickname}`;
    ctx.fillText(nameLine, W - pad, pad + (story ? 84 : 76));
  }

  // Header rule — double hairline with a small lattice at its centre
  const ruleY = pad + (story ? 108 : 92);
  ctx.strokeStyle = SHARE_CARD_COLORS.line;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pad, ruleY);
  ctx.lineTo(W - pad, ruleY);
  ctx.moveTo(pad, ruleY + 5);
  ctx.lineTo(W - pad, ruleY + 5);
  ctx.stroke();
  ctx.fillStyle = SHARE_CARD_COLORS.paper;
  ctx.fillRect(W / 2 - 12, ruleY - 9, 24, 23);
  drawLattice(ctx, W / 2 - 7, ruleY - 4, 14, 'rgba(157, 60, 44, 0.45)');

  const dm = chart.dayMaster;
  const dmContent = DAY_MASTER_CONTENT[dm.ko]?.[lang];
  const pillarContent = DAY_PILLAR_CONTENT[chart.dayPillar.hangul]?.[lang];
  const elName = (e: ElementKey): string => ELEMENT_CONTENT[e][lang].name;
  const dmTitle = dmContent?.title ?? dm.roman;
  const dmEpithet = dmContent?.epithet ?? '';
  const keywords = dmContent?.keywords ?? [];
  const polarityLabel =
    lang === 'ko'
      ? dm.yinYang === 'yang'
        ? '양'
        : '음'
      : ja
        ? dm.yinYang === 'yang'
          ? '陽'
          : '陰'
        : dm.yinYang === 'yang'
          ? 'Yang'
          : 'Yin';
  const dmLine =
    lang === 'ko'
      ? `${dm.hanja} ${dm.ko} · ${polarityLabel}의 ${elName(dm.element)}`
      : ja
        ? `日干 ${dm.hanja} · ${polarityLabel}の${elName(dm.element)}`
        : `${dm.hanja} ${dm.roman} · ${polarityLabel} ${elName(dm.element)}`;

  // ---- Layout anchors (1080×1080 feed vs 1080×1920 story)
  const sealSize = story ? 320 : 176;
  const sealTop = story ? 356 : 204;
  const cx = W / 2;
  const sealLeft = cx - sealSize / 2;
  const sealCx = cx;
  const sealCy = sealTop + sealSize / 2;

  // Soft radial halo behind the seal (no outline rings: they would cross the text below)
  const halo = ctx.createRadialGradient(sealCx, sealCy, sealSize * 0.45, sealCx, sealCy, sealSize * 1.25);
  halo.addColorStop(0, 'rgba(157, 60, 44, 0.13)');
  halo.addColorStop(1, 'rgba(157, 60, 44, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sealCx, sealCy, sealSize * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // Seal with Day Master hanja
  ctx.save();
  ctx.shadowColor = 'rgba(31, 29, 26, 0.16)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, sealLeft, sealTop, sealSize, sealSize, sealSize * 0.14);
  ctx.fillStyle = SHARE_CARD_COLORS.seal;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, sealLeft + 10, sealTop + 10, sealSize - 20, sealSize - 20, sealSize * 0.1);
  ctx.strokeStyle = 'rgba(248, 243, 233, 0.55)';
  ctx.lineWidth = story ? 3 : 2.5;
  ctx.stroke();
  ctx.fillStyle = SHARE_CARD_COLORS.ivory;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${sealSize * 0.58}px ${SERIF_KO}`;
  ctx.fillText(dm.hanja, cx, sealCy + sealSize * 0.02);
  ctx.textBaseline = 'alphabetic';

  // Small '命' seal stamped beside the big seal (낙관)
  const stampSize = story ? 84 : 54;
  drawSmallSeal(ctx, sealLeft + sealSize - stampSize * 0.34, sealTop + sealSize - stampSize * 0.34, stampSize, '命');

  // ---- Day master line, title, epithet, day pillar
  const dmLineY = sealTop + sealSize + (story ? 96 : 62);
  ctx.textAlign = 'center';
  ctx.font = font(600, story ? 32 : 27, 'sans', lang);
  ctx.fillStyle = SHARE_CARD_COLORS.seal;
  spacedText(ctx, dmLine, cx, dmLineY, ja ? 2 : story ? 4 : 3, 'center');

  const titleY = dmLineY + (story ? 104 : 78);
  ctx.fillStyle = SHARE_CARD_COLORS.ink;
  ctx.font = font(700, story ? 84 : 64, 'serif', lang);
  ctx.fillText(dmTitle, cx, titleY);

  let y = titleY;
  if (dmEpithet) {
    y += story ? 56 : 40;
    ctx.fillStyle = SHARE_CARD_COLORS.soft;
    ctx.font = ja ? `400 ${story ? 34 : 28}px ${SERIF_JA}` : `italic 400 ${story ? 34 : 28}px ${SERIF_KO}`;
    ctx.fillText(dmEpithet, cx, y);
  } else {
    y += story ? 56 : 40;
  }

  y += story ? 82 : 48;
  ctx.font = font(500, story ? 33 : 27, 'sans', lang);
  ctx.fillStyle = SHARE_CARD_COLORS.soft;
  const dayLine =
    lang === 'ko'
      ? `${chart.dayPillar.hanja} ${chart.dayPillar.hangul}일주 · ${pillarContent?.name ?? chart.dayPillar.roman}`
      : ja
        ? `${chart.dayPillar.hanja}日柱 · ${pillarContent?.name ?? chart.dayPillar.roman}`
        : `${chart.dayPillar.roman} · ${pillarContent?.name ?? chart.dayPillar.roman}`;
  ctx.fillText(dayLine, cx, y);

  // ---- Five elements
  const barsTop = y + (story ? 104 : 36);
  const barsLeft = story ? 130 : 116;
  const barsRight = story ? W - 130 : W - 116;
  const colW = (barsRight - barsLeft) / 5;
  const barW = story ? 74 : 58;
  const maxBarH = story ? 210 : 104;
  const baseY = barsTop + maxBarH;

  ELEMENT_ORDER.forEach((el, i) => {
    const colCx = barsLeft + colW * i + colW / 2;
    const ratioVal = chart.elements.ratios[el];
    const h = Math.max(8, Math.round(maxBarH * ratioVal));
    const bx = colCx - barW / 2;
    // track
    ctx.fillStyle = 'rgba(31, 29, 26, 0.07)';
    roundRect(ctx, bx, barsTop, barW, maxBarH, barW / 2);
    ctx.fill();
    // value
    ctx.fillStyle = SHARE_CARD_COLORS.elements[el];
    roundRect(ctx, bx, baseY - h, barW, h, barW / 2);
    ctx.fill();
    // label (hanja + name pct)
    ctx.textAlign = 'center';
    ctx.fillStyle = SHARE_CARD_COLORS.ink;
    ctx.font = font(700, story ? 33 : 27, 'serif', lang);
    ctx.fillText(ELEMENT_CONTENT[el][lang].hanja, colCx, baseY + (story ? 58 : 42));
    ctx.font = font(500, story ? 24 : 20, 'sans', lang);
    ctx.fillStyle = SHARE_CARD_COLORS.muted;
    ctx.fillText(
      `${ELEMENT_CONTENT[el][lang].name} ${Math.round(ratioVal * 100)}%`,
      colCx,
      baseY + (story ? 94 : 72),
    );
  });
  // a hairline under the bars, like a ruled chart line
  ctx.strokeStyle = SHARE_CARD_COLORS.line;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(barsLeft, baseY + 3);
  ctx.lineTo(barsRight, baseY + 3);
  ctx.stroke();

  // ---- Keywords
  const kwY = baseY + (story ? 236 : 128);
  if (keywords.length) {
    ctx.textAlign = 'center';
    ctx.font = font(500, story ? 36 : 29, 'serif', lang);
    ctx.fillStyle = SHARE_CARD_COLORS.ink;
    ctx.fillText(keywords.join(ja ? '・' : '  ·  '), cx, kwY);
  }

  if (story && pillarContent) {
    ctx.textAlign = 'center';
    ctx.font = ja ? `400 30px ${SERIF_JA}` : `italic 400 30px ${SERIF_KO}`;
    ctx.fillStyle = SHARE_CARD_COLORS.muted;
    wrapText(ctx, pillarContent.line, cx, kwY + 112, W - 260, 46, ja);
  }

  // ---- Footer
  const footY = H - (story ? 122 : 84);
  ctx.strokeStyle = SHARE_CARD_COLORS.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, footY);
  ctx.lineTo(W - pad, footY);
  ctx.stroke();
  ctx.strokeStyle = SHARE_CARD_COLORS.lineSoft;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(pad, footY + 5);
  ctx.lineTo(W - pad, footY + 5);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = font(500, story ? 24 : 21, 'sans', lang);
  ctx.fillStyle = SHARE_CARD_COLORS.soft;
  ctx.fillText('sajumemo', pad, footY + (story ? 48 : 42));
  ctx.textAlign = 'right';
  ctx.fillStyle = SHARE_CARD_COLORS.muted;
  ctx.fillText(
    lang === 'ko'
      ? '진태양시 · 24절기 기준 · 기기에서 계산'
      : ja
        ? '真太陽時・二十四節気・端末で計算'
        : 'True Solar Time & 24 Solar Terms · on-device',
    W - pad,
    footY + (story ? 48 : 42),
  );
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  charWrap = false,
): void {
  let cursorY = y;
  if (charWrap) {
    const chars = [...text];
    const noLineStart = '、。・）」』ーぁぃぅぇぉっゃゅょ！？';
    let line = '';
    for (const ch of chars) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) {
        if (noLineStart.includes(ch)) {
          ctx.fillText(test, cx, cursorY);
          line = '';
          cursorY += lineHeight;
          continue;
        }
        ctx.fillText(line, cx, cursorY);
        line = ch;
        cursorY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, cx, cursorY);
    return;
  }
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, cursorY);
      line = w;
      cursorY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, cursorY);
}

export function renderShareCardToBlob(
  chart: ChartResult,
  lang: Lang,
  ratio: ShareCardRatio,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    drawShareCard(canvas, chart, lang, ratio);
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not create the card image.'));
    }, 'image/png');
  });
}
