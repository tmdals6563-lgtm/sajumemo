import { DAY_MASTER_CONTENT } from '../content/dayMasters';
import { DAY_PILLAR_CONTENT } from '../content/dayPillars';
import { ELEMENT_CONTENT } from '../content/elements';
import type { ChartResult, ElementKey, Lang, ShareCardRatio } from './types';

export const SHARE_CARD_COLORS = {
  paper: '#F5F0E5',
  paperWarm: '#EDE4D3',
  ink: '#1F1D1A',
  soft: '#57524A',
  muted: '#756F64',
  line: 'rgba(31, 29, 26, 0.22)',
  seal: '#9D3C2C',
  ivory: '#F8F3E9',
  elements: {
    wood: '#4E7A54',
    fire: '#B4483A',
    earth: '#A98544',
    metal: '#7D7A70',
    water: '#3F6478',
  } as Record<ElementKey, string>,
};

const SERIF =
  '"Noto Serif CJK KR", "Noto Serif KR", "Nanum Myeongjo", Georgia, "Times New Roman", Batang, "바탕", serif';
const SANS =
  '"Noto Sans CJK KR", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", Arial, sans-serif';

const ELEMENT_ORDER: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

function font(weight: number, size: number, family: 'serif' | 'sans'): string {
  return `${weight} ${size}px ${family === 'serif' ? SERIF : SANS}`;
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
  const k = story ? 1 : 0.92; // global scale for the feed format

  // Paper background
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#F8F3E9');
  grad.addColorStop(0.55, SHARE_CARD_COLORS.paper);
  grad.addColorStop(1, SHARE_CARD_COLORS.paperWarm);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Frame
  const frame = story ? 46 : 40;
  ctx.strokeStyle = SHARE_CARD_COLORS.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(frame, frame, W - frame * 2, H - frame * 2);

  // Header
  const pad = story ? 104 : 86;
  drawBrandMark(ctx, pad, pad + 4, 58 * k + 4);
  ctx.fillStyle = SHARE_CARD_COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = font(700, 36, 'serif');
  ctx.fillText('SajuMemo', pad + 78, pad + 40);
  ctx.font = font(400, 22, 'sans');
  ctx.fillStyle = SHARE_CARD_COLORS.muted;
  ctx.fillText(lang === 'ko' ? '사주메모 · K-Saju note' : '사주메모 · K-Saju note', pad + 78, pad + 70);

  ctx.font = font(600, 21, 'sans');
  ctx.fillStyle = SHARE_CARD_COLORS.muted;
  spacedText(ctx, lang === 'ko' ? '에너지 카드' : 'ENERGY CARD', W - pad, pad + 42, 5, 'right');

  const dm = chart.dayMaster;
  const dmContent = DAY_MASTER_CONTENT[dm.ko]?.[lang];
  const pillarContent = DAY_PILLAR_CONTENT[chart.dayPillar.hangul]?.[lang];
  const elName = (e: ElementKey): string => ELEMENT_CONTENT[e][lang].name;
  const dmTitle = dmContent?.title ?? dm.roman;
  const dmEpithet = dmContent?.epithet ?? '';
  const keywords = dmContent?.keywords ?? [];
  const polarityLabel =
    lang === 'ko' ? (dm.yinYang === 'yang' ? '양' : '음') : dm.yinYang === 'yang' ? 'Yang' : 'Yin';
  const dmLine =
    lang === 'ko'
      ? `${dm.hanja} ${dm.ko} · ${polarityLabel}의 ${elName(dm.element)}`
      : `${dm.hanja} ${dm.roman} · ${polarityLabel} ${elName(dm.element)}`;

  // Vertical anchors differ between the feed and story formats.
  const sealSize = story ? 330 : 250;
  const sealTop = story ? 370 : 196;
  const cx = W / 2;
  const sealLeft = cx - sealSize / 2;

  // Soft concentric rings behind the seal
  ctx.save();
  ctx.strokeStyle = 'rgba(157, 60, 44, 0.13)';
  ctx.lineWidth = 2;
  [sealSize * 0.78, sealSize * 0.94].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, sealTop + sealSize / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();

  // Nickname (optional)
  if (chart.nickname) {
    ctx.font = font(500, story ? 30 : 27, 'sans');
    ctx.fillStyle = SHARE_CARD_COLORS.seal;
    ctx.textAlign = 'center';
    ctx.fillText(`for ${chart.nickname}`, cx, sealTop - (story ? 44 : 36));
  }

  // Seal with Day Master hanja
  ctx.save();
  ctx.shadowColor = 'rgba(31, 29, 26, 0.16)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, sealLeft, sealTop, sealSize, sealSize, sealSize * 0.14);
  ctx.fillStyle = SHARE_CARD_COLORS.seal;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, sealLeft + 12, sealTop + 12, sealSize - 24, sealSize - 24, sealSize * 0.1);
  ctx.strokeStyle = 'rgba(248, 243, 233, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = SHARE_CARD_COLORS.ivory;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(700, sealSize * 0.58, 'serif');
  ctx.fillText(dm.hanja, cx, sealTop + sealSize / 2 + sealSize * 0.02);
  ctx.textBaseline = 'alphabetic';

  let y = sealTop + sealSize + (story ? 96 : 78);

  // Day master line
  ctx.textAlign = 'center';
  ctx.font = font(600, story ? 32 : 28, 'sans');
  ctx.fillStyle = SHARE_CARD_COLORS.seal;
  spacedText(ctx, dmLine, cx, y, story ? 4 : 3, 'center');

  y += story ? 96 : 82;
  ctx.fillStyle = SHARE_CARD_COLORS.ink;
  ctx.font = font(700, story ? 86 : 70, 'serif');
  ctx.fillText(dmTitle, cx, y);

  if (dmEpithet) {
    y += story ? 56 : 46;
    ctx.fillStyle = SHARE_CARD_COLORS.soft;
    ctx.font = `italic 400 ${story ? 34 : 29}px ${SERIF}`;
    ctx.fillText(dmEpithet, cx, y);
  }

  y += story ? 84 : 68;
  ctx.font = font(500, story ? 34 : 29, 'sans');
  ctx.fillStyle = SHARE_CARD_COLORS.soft;
  const dayLine =
    lang === 'ko'
      ? `${chart.dayPillar.hanja} ${chart.dayPillar.hangul}일주 · ${pillarContent?.name ?? chart.dayPillar.roman}`
      : `${chart.dayPillar.roman} · ${pillarContent?.name ?? chart.dayPillar.roman}`;
  ctx.fillText(dayLine, cx, y);

  // Five elements
  const barsTop = story ? y + 110 : y + 84;
  const barsHeight = story ? 300 : 150;
  const barsLeft = story ? 130 : 116;
  const barsRight = story ? W - 130 : W - 116;
  const colW = (barsRight - barsLeft) / 5;
  const barW = story ? 74 : 58;
  const maxBarH = barsHeight - (story ? 96 : 78);

  ctx.save();
  ELEMENT_ORDER.forEach((el, i) => {
    const colCx = barsLeft + colW * i + colW / 2;
    const ratioVal = chart.elements.ratios[el];
    const count = chart.elements.counts[el];
    const h = Math.max(8, Math.round(maxBarH * ratioVal));
    const bx = colCx - barW / 2;
    const baseY = barsTop + maxBarH;
    // track
    ctx.fillStyle = 'rgba(31, 29, 26, 0.07)';
    roundRect(ctx, bx, barsTop, barW, maxBarH, barW / 2);
    ctx.fill();
    // value
    ctx.fillStyle = SHARE_CARD_COLORS.elements[el];
    roundRect(ctx, bx, baseY - h, barW, h, barW / 2);
    ctx.fill();
    // label (hanja + name)
    ctx.fillStyle = SHARE_CARD_COLORS.ink;
    ctx.textAlign = 'center';
    ctx.font = font(700, story ? 34 : 28, 'serif');
    ctx.fillText(ELEMENT_CONTENT[el][lang].hanja, colCx, baseY + (story ? 58 : 46));
    ctx.font = font(500, story ? 25 : 21, 'sans');
    ctx.fillStyle = SHARE_CARD_COLORS.muted;
    ctx.fillText(`${ELEMENT_CONTENT[el][lang].name} ${Math.round(ratioVal * 100)}%`, colCx, baseY + (story ? 94 : 74));
    void count;
  });
  ctx.restore();

  // Keywords
  const kwY = barsTop + maxBarH + (story ? 210 : 150);
  if (keywords.length) {
    ctx.textAlign = 'center';
    ctx.font = font(500, story ? 36 : 30, 'serif');
    ctx.fillStyle = SHARE_CARD_COLORS.ink;
    const joiner = lang === 'ko' ? '  ·  ' : '  ·  ';
    ctx.fillText(keywords.join(joiner), cx, kwY);
  }

  if (story && pillarContent) {
    ctx.textAlign = 'center';
    ctx.font = `italic 400 30px ${SERIF}`;
    ctx.fillStyle = SHARE_CARD_COLORS.muted;
    wrapText(ctx, pillarContent.line, cx, kwY + 120, W - 260, 46);
  }

  // Footer
  const footY = H - (story ? 122 : 84);
  ctx.strokeStyle = SHARE_CARD_COLORS.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, footY);
  ctx.lineTo(W - pad, footY);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = font(500, story ? 24 : 21, 'sans');
  ctx.fillStyle = SHARE_CARD_COLORS.soft;
  ctx.fillText('sajumemo', pad, footY + (story ? 48 : 40));
  ctx.textAlign = 'right';
  ctx.fillStyle = SHARE_CARD_COLORS.muted;
  ctx.fillText(
    lang === 'ko' ? '진태양시 · 24절기 기준 · 기기에서 계산' : 'True Solar Time & 24 Solar Terms · on-device',
    W - pad,
    footY + (story ? 48 : 40),
  );
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): void {
  const words = langSplit(text);
  let line = '';
  let cursorY = y;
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

/** Korean wraps better on spaces; English the same. */
function langSplit(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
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
