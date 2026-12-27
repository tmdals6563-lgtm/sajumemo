import type { Lang } from '../engine/types';

/**
 * ① 오방기 뽑기 — the five directional flags of obangsaek.
 * 청(동·목·봄) · 홍(남·화·여름) · 황(중앙·토) · 백(서·금·가을) · 흑(북·수·겨울)
 */
export type ObanggiId = 'blue' | 'red' | 'yellow' | 'white' | 'black';

export interface ObanggiCopy {
  name: string;
  direction: string;
  element: string;
  keyword: string;
  energy: string;
  body: string;
  advice: string;
  caution: string;
  action: string;
}

export interface ObanggiFlag {
  id: ObanggiId;
  hanja: string;
  /** Flag cloth colour on the hanji background */
  cloth: string;
  /** Deep shade for text and card accents (kept above 4.5:1 on paper) */
  ink: string;
  /** Tint used for soft panels */
  tint: string;
  copy: Record<Lang, ObanggiCopy>;
}

export const OBANGGI_ORDER: ObanggiId[] = ['blue', 'red', 'yellow', 'white', 'black'];

export const OBANGGI: Record<ObanggiId, ObanggiFlag> = {
  blue: {
    id: 'blue',
    hanja: '靑',
    cloth: '#3f6b8a',
    ink: '#2b4e66',
    tint: 'rgba(63, 107, 138, 0.12)',
    copy: {
      ko: {
        name: '청기',
        direction: '동쪽 · 봄',
        element: '목(木)',
        keyword: '살핌 · 준비 · 첫걸음',
        energy: '트고 돋아나는 기운',
        body: '겨울을 견딘 씨앗이 땅을 뚫고 올라오는 기운이에요. 아직 크게 벌이기보다는 무엇을 할지 가만히 살피고 밑그림을 그리기에 좋은 때예요.',
        advice: '오늘은 결론을 서두르지 말고, 해보고 싶은 일의 순서를 한 번 적어 보세요. 준비가 단단하면 다음 걸음이 가벼워져요.',
        caution: '남보다 늦어 보인다고 재촉하면 애써 모은 힘이 흩어져요.',
        action: '미뤄 둔 일 하나를 꺼내 첫 단계만 오늘 해 보기.',
      },
      en: {
        name: 'Blue Flag',
        direction: 'East · Spring',
        element: 'Wood',
        keyword: 'Watching · Preparing · First step',
        energy: 'The energy of a seed breaking ground',
        body: 'It carries the feeling of a seed pushing up through soil after winter. It is a good time to watch quietly and sketch out what comes next rather than opening something big.',
        advice: 'Don’t rush the conclusion today. Write down the order of one thing you want to try — steady preparation makes the next step lighter.',
        caution: 'Pushing yourself because you seem slower than others scatters the strength you have gathered.',
        action: 'Pull out one thing you’ve been putting off and do just its first step today.',
      },
      ja: {
        name: '青旗',
        direction: '東 · 春',
        element: '木',
        keyword: '見きわめ · 準備 · 第一歩',
        energy: '芽吹いて伸びはじめる気',
        body: '冬を越した種が土を割って芽を出すような気です。大きく動くより、これから何をするかを静かに見きわめ、下書きを描くのに向いた時期です。',
        advice: '今日は結論を急がず、やってみたいことの順番を一度書き出してみてください。準備が固まると、次の一歩が軽くなります。',
        caution: '人より遅れている気がして焦ると、せっかく集めた力が散らばります。',
        action: '先延ばしにしていたことを一つ選び、その第一段階だけを今日やる。',
      },
    },
  },
  red: {
    id: 'red',
    hanja: '赤',
    cloth: '#b4483a',
    ink: '#8f3023',
    tint: 'rgba(180, 72, 58, 0.12)',
    copy: {
      ko: {
        name: '홍기',
        direction: '남쪽 · 여름',
        element: '화(火)',
        keyword: '열정 · 성사 · 드러냄',
        energy: '활활 타오르는 기운',
        body: '한낮의 해처럼 환하고 힘이 넘치는 기운이에요. 미뤄 두었던 일을 밀어붙이거나 사람 앞에 나서서 이야기하기에 좋은 날이에요.',
        advice: '하고 싶은 일이 있다면 오늘 한 번 말로 꺼내 보세요. 불씨는 드러낼 때 크게 번져요.',
        caution: '기세가 오를수록 말이 앞서거나 주위를 잊기 쉬우니, 한 박자 쉬고 표현해요.',
        action: '마음에 둔 제안이나 연락을 오늘 먼저 건네기.',
      },
      en: {
        name: 'Red Flag',
        direction: 'South · Summer',
        element: 'Fire',
        keyword: 'Passion · Fruition · Visibility',
        energy: 'The energy of a fire burning bright',
        body: 'Like the midday sun, it is warm and full of drive. It is a good day to push forward something you’ve postponed, or to step up and say what you want.',
        advice: 'If there is something you want, say it out loud once today. A spark spreads when you let it show.',
        caution: 'The more momentum you feel, the easier it is to speak ahead of yourself or forget the people around you. Pause a beat before you speak.',
        action: 'Send the message or make the offer you’ve been holding back today.',
      },
      ja: {
        name: '赤旗',
        direction: '南 · 夏',
        element: '火',
        keyword: '情熱 · 成就 · 表に出す',
        energy: '燃え盛る火の気',
        body: '真昼の太陽のように明るく、力のあふれる気です。先延ばしにしていたことを押し進めたり、人前に出て話したりするのに向いた日です。',
        advice: 'やりたいことがあるなら、今日一度ことばに出してみてください。火種は表に出すと大きく広がります。',
        caution: '勢いが出るほど、先にことばが走ったり周りを忘れがちになります。一拍おいてから伝えてください。',
        action: '心に留めていた提案や連絡を、今日こちらから出してみる。',
      },
    },
  },
  yellow: {
    id: 'yellow',
    hanja: '黃',
    cloth: '#b08a3e',
    ink: '#755a20',
    tint: 'rgba(176, 138, 62, 0.15)',
    copy: {
      ko: {
        name: '황기',
        direction: '가운데',
        element: '토(土)',
        keyword: '중심 · 안정 · 뿌리',
        energy: '모든 것을 품는 기운',
        body: '오방의 한가운데에서 다섯 빛을 고루 감싸는 기운이에요. 발밑을 다지고, 집안이나 오래된 인연을 돌아보기에 좋은 때예요.',
        advice: '오늘은 자리를 크게 옮기기보다 지금 있는 곳을 단단히 해 보세요. 정리한 책상, 고른 식사 하나가 중심을 잡아 줘요.',
        caution: '안정을 지키려고 새로운 일을 모두 마다하면 흐름이 멈출 수 있어요.',
        action: '오래 연락하지 않은 가족이나 가까운 사람에게 안부 한마디 보내기.',
      },
      en: {
        name: 'Yellow Flag',
        direction: 'Center',
        element: 'Earth',
        keyword: 'Center · Grounding · Roots',
        energy: 'The energy that holds everything together',
        body: 'From the middle of the five directions, it wraps all five colours together. It is a good time to steady your footing and look back on family or long-held ties.',
        advice: 'Rather than moving somewhere new today, firm up where you already stand. A cleared desk or one good meal helps you find your centre.',
        caution: 'Saying no to everything new just to stay safe can bring the flow to a stop.',
        action: 'Send a short hello to a family member or close person you haven’t talked to in a while.',
      },
      ja: {
        name: '黄旗',
        direction: '中央',
        element: '土',
        keyword: '中心 · 安定 · 根',
        energy: 'すべてを包み込む気',
        body: '五方の真ん中で、五つの色をまんべんなく包む気です。足元を固め、家のことや古くからの縁を見直すのに向いた時期です。',
        advice: '今日は大きく場所を移るより、いまいる場所をしっかり整えてみてください。片づけた机や、きちんと取った食事が軸をつくります。',
        caution: '安全を守ろうと新しいことを全部断ると、流れが止まってしまうことがあります。',
        action: 'しばらく連絡していない家族や近い人に、短い安否のあいさつを送る。',
      },
    },
  },
  white: {
    id: 'white',
    hanja: '白',
    cloth: '#e9e2d2',
    ink: '#5f5a4d',
    tint: 'rgba(120, 112, 96, 0.13)',
    copy: {
      ko: {
        name: '백기',
        direction: '서쪽 · 가을',
        element: '금(金)',
        keyword: '정화 · 결단 · 새 출발',
        energy: '가지런히 거두는 기운',
        body: '가을바람이 묵은 것을 쓸어 내고 속을 맑게 하는 기운이에요. 불필요한 것을 덜어 내고 새로 시작하기에 깔끔한 때예요.',
        advice: '미련이 남는 일 하나를 오늘 정리해 보세요. 비운 자리에 새 일이 들어와요.',
        caution: '깔끔하게 자르려다 말 한마디가 차갑게 들릴 수 있으니, 부드럽게 전하세요.',
        action: '안 쓰는 물건 하나를 치우거나, 끝낼 일에 마침표를 찍어 두기.',
      },
      en: {
        name: 'White Flag',
        direction: 'West · Autumn',
        element: 'Metal',
        keyword: 'Clearing · Resolve · Fresh start',
        energy: 'The energy that sweeps clean and gathers in',
        body: 'Like an autumn wind sweeping away the old, it clears the air inside you. It is a clean time to set down what you no longer need and begin again.',
        advice: 'Tidy up one loose end you keep circling back to today. Where you make room, something new can land.',
        caution: 'Cutting things off cleanly can make a sentence sound cold — say it gently.',
        action: 'Clear away one thing you don’t use, or put a full stop on a task that’s finished.',
      },
      ja: {
        name: '白旗',
        direction: '西 · 秋',
        element: '金',
        keyword: '浄化 · 決断 · 新たな出発',
        energy: '古いものを払って整える気',
        body: '秋風が古いものを吹き払い、内側を澄ませるような気です。要らないものを手放し、新しく始めるのにすっきりした時期です。',
        advice: '心に残っていることを一つ、今日片づけてみてください。空いた場所に新しいことが入ってきます。',
        caution: 'きっぱり断ろうとして、ひとことが冷たく響くことがあります。やわらかく伝えてください。',
        action: '使っていないものを一つ手放すか、終わったことに区切りをつける。',
      },
    },
  },
  black: {
    id: 'black',
    hanja: '黑',
    cloth: '#2e3238',
    ink: '#25282d',
    tint: 'rgba(46, 50, 56, 0.12)',
    copy: {
      ko: {
        name: '흑기',
        direction: '북쪽 · 겨울',
        element: '수(水)',
        keyword: '멈춤 · 비움 · 재정비',
        energy: '깊이 가라앉아 쉬는 기운',
        body: '한밤의 강물처럼 겉으로는 조용하지만 안쪽에 힘을 쌓는 기운이에요. 일이 막혔다고 느껴진다면 억지로 밀지 말고 잠시 멈춰 쉬라는 신호예요.',
        advice: '오늘은 새로운 일을 벌이기보다 어제까지의 계획을 다시 살펴보세요. 덜어 낼 것을 덜어 내면 길이 다시 보여요.',
        caution: '막힌 것을 억지로 뚫으려 하거나 밤늦게까지 생각을 늘어놓으면 더 지쳐요.',
        action: '잠들기 전에 오늘의 걱정을 세 줄만 적어 내려놓고, 평소보다 일찍 쉬기.',
      },
      en: {
        name: 'Black Flag',
        direction: 'North · Winter',
        element: 'Water',
        keyword: 'Pause · Emptying · Regrouping',
        energy: 'The energy of sinking deep and resting',
        body: 'Like a river at night, it is quiet on the surface while storing strength underneath. If things feel blocked, it is a signal to stop pushing and rest for a while.',
        advice: 'Instead of starting something new today, look over the plan you have so far. Letting go of what isn’t needed shows you the road again.',
        caution: 'Forcing your way through a block or chewing on it late into the night will only leave you more tired.',
        action: 'Before bed, write down the day’s worries in three lines, then turn in earlier than usual.',
      },
      ja: {
        name: '黒旗',
        direction: '北 · 冬',
        element: '水',
        keyword: '立ち止まり · 手放す · 立て直し',
        energy: '深く沈んで休む気',
        body: '夜の川のように、表は静かでも内側に力をためる気です。行き詰まったと感じたら、無理に押さず、しばらく止まって休めという合図です。',
        advice: '今日は新しく何かを始めるより、ここまでの計画を見直してみてください。要らないものを手放すと、道がまた見えてきます。',
        caution: '詰まったものを無理に押し通したり、夜遅くまで考え続けたりすると、かえって疲れてしまいます。',
        action: '寝る前に今日の心配を三行だけ書き出して手放し、いつもより早めに休む。',
      },
    },
  },
};

/** Picks one of the five flags with equal probability. */
export function rollObanggi(rng: () => number = Math.random): ObanggiId {
  const i = Math.min(OBANGGI_ORDER.length - 1, Math.floor(rng() * OBANGGI_ORDER.length));
  return OBANGGI_ORDER[Math.max(0, i)];
}

/** Returns a shuffled copy — used for the flag-bundle shuffle animation. */
export function shuffleFlags<T>(items: T[], rng: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
