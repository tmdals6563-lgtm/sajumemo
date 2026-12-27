import type { Lang } from '../engine/types';

/**
 * ② 쌀점 · 척미점 — rice grain oracle.
 *
 * The number shown to the user MUST always equal the number of grains actually rendered outside
 * the centre pile. Both come from the same `count` and the same `scatterRice(count, seed)` output.
 */
export const RICE_MIN = 1;
export const RICE_MAX = 24;

/** Stage is a square: x/y are percentages (0–100) of the stage, centre at (50, 50). */
export const RICE_CENTER = 50;
/** Grains closer than this to the centre belong to the pile, not the count. */
export const RICE_PILE_RADIUS = 25;
export const RICE_RING_MIN = 30.5;
export const RICE_RING_MAX = 44;

export interface RiceGrain {
  x: number;
  y: number;
  rot: number;
  scale: number;
}

export type RiceParity = 'yang' | 'yin';
export type RiceRangeId = 'seed' | 'sprout' | 'stem' | 'fruit';

export interface RiceRange {
  id: RiceRangeId;
  min: number;
  max: number;
  label: Record<Lang, string>;
  span: Record<Lang, string>;
}

export interface RiceOutcomeCopy {
  title: string;
  meaning: string;
  action: string;
}

export interface RiceRangeContent {
  odd: Record<Lang, RiceOutcomeCopy>;
  even: Record<Lang, RiceOutcomeCopy>;
}

export const RICE_RANGES: RiceRange[] = [
  {
    id: 'seed',
    min: 1,
    max: 6,
    label: { ko: '씨앗', en: 'Seed', ja: '種' },
    span: { ko: '1–6알', en: '1–6 grains', ja: '1–6つぶ' },
  },
  {
    id: 'sprout',
    min: 7,
    max: 12,
    label: { ko: '싹', en: 'Sprout', ja: '芽' },
    span: { ko: '7–12알', en: '7–12 grains', ja: '7–12つぶ' },
  },
  {
    id: 'stem',
    min: 13,
    max: 18,
    label: { ko: '줄기', en: 'Stem', ja: '茎' },
    span: { ko: '13–18알', en: '13–18 grains', ja: '13–18つぶ' },
  },
  {
    id: 'fruit',
    min: 19,
    max: 24,
    label: { ko: '열매', en: 'Fruit', ja: '実' },
    span: { ko: '19–24알', en: '19–24 grains', ja: '19–24つぶ' },
  },
];

export const RICE_CONTENT: Record<RiceRangeId, RiceRangeContent> = {
  seed: {
    odd: {
      ko: {
        title: '작은 씨앗에 물이 드는 때',
        meaning:
          '아직 겉으로 드러난 것은 적어요. 하지만 안쪽에서 방향이 정해지고 있으니, 지금은 결과보다 첫걸음을 내디디는 쪽이 이로워요. 주변의 작은 제안 하나가 씨앗에 물이 됩니다.',
        action: '누군가에게 짧게라도 먼저 물어보거나, 오늘 첫 단계 하나만 시작하기.',
      },
      en: {
        title: 'A seed is being watered',
        meaning:
          'Not much shows on the surface yet, but the direction is being set inside. Right now a first step helps more than a result — one small offer from someone nearby waters the seed.',
        action: 'Ask someone a quick question, or take just the first step today.',
      },
      ja: {
        title: '小さな種に水が入る時',
        meaning:
          'まだ表に現れたものは少ないでしょう。けれど内側で方向が決まりつつあります。いまは結果より、最初の一歩を踏み出すほうが実りになります。近くからの小さな申し出が、種に注ぐ水になります。',
        action: '誰かに短くても先に尋ねてみるか、今日は第一段階だけを始めてみる。',
      },
    },
    even: {
      ko: {
        title: '씨앗이 흙 속에서 숨을 고르는 때',
        meaning:
          '서두르면 아직 여물지 않은 것을 건드리게 돼요. 하고 싶은 마음은 접어 두고, 조건을 확인하거나 준비를 다지는 편이 안전해요. 하루만 더 기다려도 좋아요.',
        action: '결정을 내일로 미뤄 두고, 빠진 정보가 무엇인지 적어 보기.',
      },
      en: {
        title: 'A seed resting in the soil',
        meaning:
          'Rushing would disturb something not yet ripe. Keep the wish to yourself for now and check the conditions or tie up loose ends — that is the safer road. Waiting one more day is fine.',
        action: 'Leave the decision until tomorrow and write down what information is still missing.',
      },
      ja: {
        title: '種が土の中で息を整える時',
        meaning:
          '焦ると、まだ熟していないものを触ってしまいがちです。やりたい気持ちは少し脇に置き、条件を確かめたり準備を整えたりするほうが安全です。もう一日待ってもかまいません。',
        action: '決断は明日に回し、足りない情報は何かを書き出してみる。',
      },
    },
  },
  sprout: {
    odd: {
      ko: {
        title: '싹이 빠르게 올라오는 때',
        meaning:
          '멈춰 있던 일에 힘이 붙어 흐름이 생겨요. 마음이 내키는 쪽으로 한 걸음 옮기면 주변의 도움도 따라붙어요. 너무 오래 생각하지 말고 가볍게 시작해 보세요.',
        action: '미뤄 둔 연락이나 신청 하나를 오늘 바로 건네기.',
      },
      en: {
        title: 'A sprout rising fast',
        meaning:
          'Something that was stuck picks up strength and begins to move. Take one step toward what feels right and help follows from those around you. Don’t think too long — start lightly.',
        action: 'Make that one call or send that application you’ve been delaying, today.',
      },
      ja: {
        title: '芽が勢いよく伸びる時',
        meaning:
          '止まっていたことに力がつき、流れが生まれます。心が向くほうへ一歩踏み出すと、周りからの助けもついてきます。考えすぎず、軽やかに始めてみてください。',
        action: '先延ばしにしていた連絡や申し込みを、今日そのまま出してみる。',
      },
    },
    even: {
      ko: {
        title: '싹이 바람을 맞으며 방향을 고르는 때',
        meaning:
          '흐름이 보이지만 아직 바닥이 단단하지 않아요. 작은 변화에 마음이 흔들릴 수 있으니, 서두르기보다 상황을 한두 번 더 살펴보세요.',
        action: '떠오른 선택지를 둘만 적어 놓고, 하루 지켜보기.',
      },
      en: {
        title: 'A sprout choosing its direction in the wind',
        meaning:
          'You can see the movement, but the ground isn’t firm yet. Small changes may sway your mind, so look at things once or twice more before you push.',
        action: 'Write down just two options and watch for a day.',
      },
      ja: {
        title: '芽が風を受けて向きを選ぶ時',
        meaning:
          '流れは見えていますが、まだ足元が固まっていません。小さな変化に気持ちが揺れやすいので、急ぐよりあと一度か二度、状況を見てください。',
        action: '浮かんだ選択肢を二つだけ書き出し、一日ようすを見る。',
      },
    },
  },
  stem: {
    odd: {
      ko: {
        title: '줄기가 튼튼하게 뻗는 때',
        meaning:
          '일과 사람이 맞물려 바빠지지만, 그만큼 실속이 쌓이는 자리예요. 어렵게 느껴지는 일도 지금은 밀고 나갈 힘이 있으니 피하지 마세요. 중간에 누군가와 한 번 상의하면 길이 열려요.',
        action: '막힌 일 하나를 골라 도움을 청하거나 함께 풀어 보기.',
      },
      en: {
        title: 'A stem growing stronger',
        meaning:
          'Work and people lock together and things get busy, but this is where real gain builds up. Even the hard parts have push behind them now, so don’t dodge them. One honest conversation along the way opens the road.',
        action: 'Pick the one thing that’s stuck and ask for help or solve it together.',
      },
      ja: {
        title: '茎がしっかり伸びる時',
        meaning:
          '仕事と人が噛み合って忙しくなりますが、その分だけ実が積もる場所です。難しく感じることも、いまは押し進める力があるので避けずにいきましょう。途中で誰かと一度相談すると道が開けます。',
        action: '詰まっていることを一つ選び、助けを求めるか、一緒に解いてみる。',
      },
    },
    even: {
      ko: {
        title: '줄기가 엇갈려 고비를 지나는 때',
        meaning:
          '여러 일이 겹쳐 균형을 잡기 어려울 수 있어요. 욕심내어 한꺼번에 손대면 어느 것도 제대로 못 하니, 우선순위를 하나만 남기고 나머지는 잠시 놓아두세요.',
        action: '오늘 꼭 해야 할 일을 딱 한 가지 정하고, 나머지는 내일로 넘기기.',
      },
      en: {
        title: 'Stems crossing at a rough patch',
        meaning:
          'Several things may overlap and make balance hard to keep. If you grab at everything at once, nothing gets done properly — keep one priority and set the rest down for now.',
        action: 'Choose the one thing that must happen today and move the rest to tomorrow.',
      },
      ja: {
        title: '茎が絡み合い、峠を越える時',
        meaning:
          'いくつものことが重なって、バランスを取りにくくなります。欲張って一度に手を出すとどれも中途半端になるので、優先順位を一つだけ残し、ほかはしばらく置いておきましょう。',
        action: '今日必ずやることを一つだけ決め、ほかは明日に回す。',
      },
    },
  },
  fruit: {
    odd: {
      ko: {
        title: '열매가 익어 손에 들어오는 때',
        meaning:
          '애써 온 일이 결실을 맺을 자리에 왔어요. 마지막 확인만 거치면 좋은 결과를 손에 쥘 수 있으니, 끝까지 마음 놓지 마세요. 정리하고 마무리하는 일에 힘을 쓰세요.',
        action: '거의 끝난 일을 오늘 마지막 한 단계까지 끝내기.',
      },
      en: {
        title: 'Ripe fruit dropping into your hand',
        meaning:
          'What you’ve worked on is at the point of bearing fruit. After one last check you can hold a good result, so don’t let go of your attention yet. Spend your energy on tidying and finishing.',
        action: 'Take the thing that’s nearly done through its last step today.',
      },
      ja: {
        title: '実が熟して手に落ちる時',
        meaning:
          '力を尽くしてきたことが実を結ぶところまで来ました。最後の確認を一つ通せば、よい結果を手にできます。気を抜かず、片づけと仕上げに力を注いでください。',
        action: 'もう少しで終わることを、今日は最後の一歩まで終わらせる。',
      },
    },
    even: {
      ko: {
        title: '열매가 잘 익었는지 살피는 때',
        meaning:
          '결실이 눈앞이지만 서두르면 고르지 못한 것을 챙기게 돼요. 하나하나 확인하고, 마음에 들지 않으면 다음 기회로 미뤄도 괜찮아요. 받을 것은 받되 조건을 꼼꼼히 보세요.',
        action: '받을 것의 조건이나 금액을 한 번 더 확인해 보기.',
      },
      en: {
        title: 'Checking whether the fruit is truly ripe',
        meaning:
          'The result is close, but rushing could leave you with something unripe. Check each piece, and if it doesn’t feel right it’s fine to leave it for next time. Take what’s yours, but look closely at the conditions.',
        action: 'Check the terms or the amount one more time.',
      },
      ja: {
        title: '実がよく熟しているか確かめる時',
        meaning:
          '実りは目の前ですが、急ぐと熟しきっていないものを掴んでしまいます。一つずつ確かめ、気に入らなければ次の機会に回してもかまいません。受け取るものは、条件をよく見てください。',
        action: '受け取るものの条件や金額をもう一度確かめてみる。',
      },
    },
  },
};

/** Small deterministic PRNG (mulberry32) so a given count + seed always draws the same layout. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Positions for exactly `count` scattered grains — a golden-angle spiral in a ring outside the
 * centre pile. The returned array length is always exactly `count`.
 */
export function scatterRice(count: number, seed = 1): RiceGrain[] {
  const n = Math.max(0, Math.floor(count));
  const rnd = mulberry32(seed * 7919 + 17);
  const base = rnd() * Math.PI * 2;
  const grains: RiceGrain[] = [];
  for (let i = 0; i < n; i += 1) {
    const angle = base + i * 2.399963229728653 + (rnd() - 0.5) * 0.42;
    const band = (i * 7) % 13;
    const radius = RICE_RING_MIN + (band / 12) * (RICE_RING_MAX - RICE_RING_MIN) + (rnd() - 0.5) * 1.4;
    grains.push({
      x: RICE_CENTER + Math.cos(angle) * radius,
      y: RICE_CENTER + Math.sin(angle) * radius,
      rot: Math.round(rnd() * 360),
      scale: 0.9 + rnd() * 0.25,
    });
  }
  return grains;
}

/** Distance of a grain from the centre (percent of stage). */
export function riceGrainDistance(g: RiceGrain): number {
  return Math.hypot(g.x - RICE_CENTER, g.y - RICE_CENTER);
}

/** Random count in 1..24. */
export function rollRiceCount(rng: () => number = Math.random): number {
  const span = RICE_MAX - RICE_MIN + 1;
  const i = Math.min(span - 1, Math.floor(rng() * span));
  return RICE_MIN + Math.max(0, i);
}

/** Odd = yang (go ahead), even = yin (pause and look). */
export function riceParity(count: number): RiceParity {
  return count % 2 === 1 ? 'yang' : 'yin';
}

export function riceRange(count: number): RiceRange {
  const c = Math.min(RICE_MAX, Math.max(RICE_MIN, Math.floor(count)));
  return RICE_RANGES.find((r) => c >= r.min && c <= r.max) ?? RICE_RANGES[0];
}

export interface RiceReading {
  count: number;
  parity: RiceParity;
  range: RiceRange;
  copy: RiceOutcomeCopy;
}

export function readRice(count: number, lang: Lang): RiceReading {
  const parity = riceParity(count);
  const range = riceRange(count);
  const copy = RICE_CONTENT[range.id][parity === 'yang' ? 'odd' : 'even'][lang];
  return { count, parity, range, copy };
}
