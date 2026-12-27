import type { Lang } from '../engine/types';

/**
 * ③ 윷점 (yut divination) — 64 signs, 111~444.
 *
 * Throw the four yut sticks three times: do(도)=1, gae(개)=2, geol(걸)=3, and both yut(윷) and
 * mo(모)=4 (yut and mo count as the same sign, per the traditional method). The three throws give
 * the top, middle and bottom places, making 4×4×4 = 64 signs.
 *
 * The 64 점사 (names and hanja) follow the list of the 윷점 entry in the Encyclopedia of Korean
 * Culture (한국민족문화대백과사전). The plain-language oneLine/body/advice are written for this site.
 */
export type YutValue = 1 | 2 | 3 | 4;
export type YutResultKey = 'do' | 'gae' | 'geol' | 'yut' | 'mo';
export type YutGrade = 'daegil' | 'gil' | 'pyeong' | 'sohyung' | 'hyung';

export interface YutCopy {
  oneLine: string;
  body: string;
  advice: string;
}

export interface YutGua {
  code: string;
  hanja: string;
  grade: YutGrade;
  name: Record<Lang, string>;
  copy: Record<Lang, YutCopy>;
}

export interface YutResultInfo {
  key: YutResultKey;
  /** Number of sticks that landed flat side up: 0 = all round (모), 4 = all flat (윷). */
  flat: number;
  value: YutValue;
  ko: string;
  en: string;
  ja: string;
}

export const YUT_RESULTS: ReadonlyArray<YutResultInfo> = [
  { key: 'do', flat: 1, value: 1, ko: '도', en: 'Do', ja: '道' },
  { key: 'gae', flat: 2, value: 2, ko: '개', en: 'Gae', ja: 'ケ' },
  { key: 'geol', flat: 3, value: 3, ko: '걸', en: 'Geol', ja: 'ゴル' },
  { key: 'yut', flat: 4, value: 4, ko: '윷', en: 'Yut', ja: 'ユッ' },
  { key: 'mo', flat: 0, value: 4, ko: '모', en: 'Mo', ja: 'モ' },
];

/** 도=1 · 개=2 · 걸=3 · 윷=4 · 모=4 (윷과 모는 같은 4로 친다) */
export const YUT_RESULT_VALUE: Record<YutResultKey, YutValue> = {
  do: 1,
  gae: 2,
  geol: 3,
  yut: 4,
  mo: 4,
};

export const YUT_GRADES: Record<YutGrade, { ko: string; en: string; ja: string }> = {
  daegil: { ko: '대길', en: 'Great fortune', ja: '大吉' },
  gil: { ko: '길', en: 'Good', ja: '吉' },
  pyeong: { ko: '평', en: 'Even', ja: '平' },
  sohyung: { ko: '소흉', en: 'Slight caution', ja: '小凶' },
  hyung: { ko: '흉', en: 'Caution', ja: '凶' },
};

/** Flat-up stick count (0..4) → traditional result. */
export function yutResultFromFlatCount(flatCount: number): YutResultInfo {
  const flat = Math.max(0, Math.min(4, Math.round(flatCount)));
  const found = YUT_RESULTS.find((r) => r.flat === flat);
  return found ?? YUT_RESULTS[0];
}

/** Sticks array (true = flat side up) → result, value and flat count. */
export function yutThrowFromSticks(
  sticks: boolean[],
): YutResultInfo & { result: YutResultKey; sticks: boolean[] } {
  const normalized = [0, 1, 2, 3].map((i) => Boolean(sticks[i]));
  const flatCount = normalized.filter(Boolean).length;
  const info = yutResultFromFlatCount(flatCount);
  return { ...info, result: info.key, sticks: normalized };
}

/** One random throw: each of the four sticks lands flat side up with probability 1/2. */
export function rollYutSticks(rng: () => number = Math.random): boolean[] {
  return [0, 1, 2, 3].map(() => rng() < 0.5);
}

/** Three place values → three-digit code, e.g. (3,1,4) → '314'. */
export function yutCodeOf(values: ArrayLike<number>): string {
  return `${values[0]}${values[1]}${values[2]}`;
}

export const YUT_CODES: string[] = (() => {
  const out: string[] = [];
  for (const a of [1, 2, 3, 4]) for (const b of [1, 2, 3, 4]) for (const c of [1, 2, 3, 4]) out.push(`${a}${b}${c}`);
  return out;
})();

const LANGS: Lang[] = ['ko', 'en', 'ja'];
type Tri = [oneLine: string, body: string, advice: string];
type Names = [ko: string, en: string, ja: string];

function row(code: string, hanja: string, grade: YutGrade, names: Names, ko: Tri, en: Tri, ja: Tri): YutGua {
  const pack = (t: Tri): YutCopy => ({ oneLine: t[0], body: t[1], advice: t[2] });
  return {
    code,
    hanja,
    grade,
    name: { ko: names[0], en: names[1], ja: names[2] },
    copy: { ko: pack(ko), en: pack(en), ja: pack(ja) },
  };
}

const ROWS: YutGua[] = [
  row(
    '111',
    '兒見慈母',
    'daegil',
    ['어린아이가 인자한 어머니를 만난다', 'A child meets a loving mother', '幼子が慈しみ深い母に会う'],
    [
      '아이를 안아 주는 어머니처럼, 따뜻한 기운이 곁을 지켜요.',
      '기댈 곳을 만나 마음이 놓이는 괘예요. 누군가의 보살핌이나 오래된 인연이 넉넉하게 나를 받쳐 주는 때라, 어린아이처럼 솔직하게 도움을 청해도 좋아요. 시작하는 일이 있다면 마음 편히 내디뎌도 괜찮아요.',
      '오늘은 고마운 사람에게 안부를 전하고, 그 기운을 받아 새 일의 첫걸음을 떼 보세요.',
    ],
    [
      'Warm support stays close, like a mother holding a child.',
      'This is the sign of finding somewhere to lean and letting your mind rest. Someone’s care or an old bond carries you generously now, so it is fine to ask for help as openly as a child. If you are starting something, step forward with an easy heart.',
      'Send a hello to someone you are grateful for today, and take the first step of something new with that warmth.',
    ],
    [
      '幼子を抱く母のように、温かい気がそばを守ります。',
      '寄りかかれる場所を得て、心が安らぐ卦です。誰かのいたわりや古くからの縁が、今のあなたをゆったりと支えてくれます。幼子のように素直に助けを求めてもいいでしょう。始めたいことがあるなら、安心して踏み出して大丈夫です。',
      '今日は感謝している人に安否を伝え、そのぬくもりを受けて新しいことの第一歩を踏み出してみてください。',
    ],
  ),
  row(
    '112',
    '鼠入倉中',
    'gil',
    ['쥐가 곳간에 든다', 'A mouse finds the granary', '鼠が蔵に入る'],
    [
      '쥐가 곳간에 든 것처럼, 필요한 것이 곁에 넉넉해요.',
      '먹을 것이 쌓인 곳간을 만난 쥐처럼, 부족함이 채워지고 마음이 든든해지는 괘예요. 급하게 새로 구하기보다 이미 가진 것 안에서 요긴한 것을 찾아 쓰는 편이 이로워요. 작은 소득이 쌓여 나중에 큰 버팀목이 됩니다.',
      '오늘은 미뤄 둔 살림이나 저축을 한 번 점검하고, 이미 내게 있는 좋은 것을 챙겨 쓰세요.',
    ],
    [
      'Like a mouse in the granary, what you need is close at hand.',
      'As a mouse finds a storehouse full of grain, what was lacking is filled and your mind settles. Rather than buying something new in a hurry, it pays to find and use what is useful among what you already have. Small gains pile up into a sturdy support later.',
      'Look over your household or savings today, and put the good things you already own to use.',
    ],
    [
      '鼠が蔵に入るように、必要なものがすぐそばにたっぷりあります。',
      '食べ物が積まれた蔵に出会った鼠のように、足りないものが満たされ、心が安らぐ卦です。急いで新しく求めるより、すでに持っているものの中から役に立つものを見つけて使うほうが得です。小さな収入が積もり、のちに大きな支えになります。',
      '今日は先延ばしにしていた家計や貯蓄を一度点検し、すでにあるよいものを活かしてください。',
    ],
  ),
  row(
    '113',
    '昏夜得燭',
    'gil',
    ['어두운 밤에 촛불을 얻는다', 'A candle in the dark night', '暗い夜に灯火を得る'],
    [
      '어두운 밤에 촛불 하나 얻은 것처럼, 길이 환해져요.',
      '앞이 보이지 않던 일에 작은 빛이 들어오는 괘예요. 누군가의 한마디나 우연히 본 자료가 방향을 가리켜 주니, 그 불빛을 잘 지켜보세요. 작은 불이지만 걸음을 옮기기에는 충분해요.',
      '오늘은 막혀 있던 문제를 누군가에게 짧게 물어보거나, 관련된 글을 한 편 찾아 읽어 보세요.',
    ],
    [
      'Like getting a candle in the dark night, the road grows brighter.',
      'A small light comes into something you could not see your way through. A word from someone or a page you happen upon points the direction, so keep an eye on that light. It is small, but enough to take a step by.',
      'Ask someone a quick question about the stuck problem today, or find and read one piece about it.',
    ],
    [
      '暗い夜に灯火を得るように、道が明るくなります。',
      '先が見えなかったことに小さな光が差し込む卦です。誰かのひとことや、たまたま目にした資料が方向を指し示しますので、その明かりをよく見ておいてください。小さな火でも、足を進めるには十分です。',
      '今日は詰まっていた問題を誰かに短く尋ねてみるか、関連する文章を一本探して読んでみてください。',
    ],
  ),
  row(
    '114',
    '蒼蠅遇春',
    'gil',
    ['파리가 봄을 만난다', 'A fly meets spring', '蠅が春に出会う'],
    [
      '파리에게 봄이 오듯, 작은 기회가 기운을 불어넣어요.',
      '크게 드러나지는 않아도 생기가 돌고 움직일 힘이 생기는 괘예요. 그동안 잠잠했던 일에 작은 계기가 찾아오니, 부끄러워 말고 가볍게 올라타 보세요. 다만 기세만 믿고 함부로 날아오르면 오래가지 못합니다.',
      '오늘은 눈에 띄는 작은 기회 하나에 가볍게 응해 보세요.',
    ],
    [
      'Like a fly finding spring, a small chance brings new life.',
      'Nothing grand shows yet, but fresh energy returns and the will to move comes back. A small opening arrives for something that had gone quiet, so don’t be shy — hop on lightly. Just don’t let the lift carry you too far; it won’t last that way.',
      'Say yes lightly to one small chance that catches your eye today.',
    ],
    [
      '蠅に春が来るように、小さな機会が元気を吹き込みます。',
      '大きく表には出なくても、生気が巡り、動く力がわいてくる卦です。これまで静かだったことに小さなきっかけが訪れますので、照れずに軽やかに乗ってみてください。ただ、勢いだけで調子に乗ると長続きしません。',
      '今日は目に留まった小さな機会に、気軽に応じてみてください。',
    ],
  ),
  row(
    '121',
    '大水逆流',
    'sohyung',
    ['큰물이 거슬러 흐른다', 'A great flood flowing backwards', '大水が逆に流れる'],
    [
      '큰물이 거꾸로 흐르듯, 흐름을 거스르면 힘만 들어요.',
      '물이 본래 가야 할 길을 벗어나 거슬러 오르는 괘예요. 무리해서 밀어붙이거나 남과 반대 방향으로 가면 애쓴 만큼 되돌아오지 않아요. 잠시 멈추고 지금 흐름이 어디로 향하는지부터 살펴보세요.',
      '오늘은 억지로 고집하기보다 주위의 흐름을 먼저 읽고, 순서를 바꿔 보세요.',
    ],
    [
      'Like a flood running backwards, pushing against the current only drains you.',
      'Water is climbing back the way it should not go. If you force things or head against the crowd, your effort will not come back to you. Stop for a moment and read where the current is actually heading.',
      'Rather than insisting today, read the flow around you first and change the order of things.',
    ],
    [
      '大水が逆に流れるように、流れに逆らうと力ばかり使います。',
      '水が本来行くべき道を外れて逆上る卦です。無理に押し通したり、人と反対の方向へ進んだりすると、苦労した分だけ報われません。いったん止まり、いま流れがどちらへ向かっているかを先に見てください。',
      '今日は意地を張るより、周りの流れを先に読み、順番を変えてみてください。',
    ],
  ),
  row(
    '122',
    '罪中立功',
    'pyeong',
    ['죄 중에 공을 세운다', 'Winning merit while at fault', '罪の中に功を立てる'],
    [
      '죄 중에 공을 세우듯, 어려운 자리에서 오히려 실적을 남겨요.',
      '좋지 않은 상황 속에서도 묘수를 찾아 공을 세우는 괘예요. 남의 눈치를 보기보다 맡은 몫을 묵묵히 해내면 오히려 인정을 받을 수 있어요. 다만 잘 풀린다고 우쭐대지 말고 겸손함을 지켜야 오래가요.',
      '오늘은 불리하다고 느끼는 일에서 할 수 있는 작은 공 하나를 골라 제대로 해내 보세요.',
    ],
    [
      'Like earning merit while at fault, you win credit from a difficult spot.',
      'Even in a poor situation, this sign finds the clever move and earns credit. Instead of watching others’ eyes, quietly doing your part can actually bring recognition. But do not let one good turn go to your head — keep your humility and it lasts.',
      'Pick one small thing you can do well in the situation that feels unfair, and see it through today.',
    ],
    [
      '罪の中に功を立てるように、難しい立場でこそ実績を残します。',
      'よくない状況のなかでも妙手を見つけて功を立てる卦です。人の目を気にするより、任された分を黙々とこなすと、かえって認められることがあります。ただ、うまくいったからと調子に乗らず、謙虚でいると長続きします。',
      '今日は不利だと感じる場面で、自分にできる小さな功績を一つ選んで、きちんとやり遂げてみてください。',
    ],
  ),
  row(
    '123',
    '飛蛾撲燈',
    'hyung',
    ['나비가 등불을 친다', 'A moth dashing into the lamp', '蝶が灯に打ちかかる'],
    [
      '나비가 등불로 날아들 듯, 반짝임에 홀려 위험을 부릅니다.',
      '불빛이 좋아 보여 달려들지만 그 안에 위험이 숨어 있는 괘예요. 당장 달콤해 보이는 유혹이나 충동적인 제안일수록 한 번 더 의심해 보세요. 잠시 멀리서 지켜보면 피할 수 있습니다.',
      '오늘은 끌리는 제안일수록 하루 묵혀 두고, 밤늦은 결정은 피하세요.',
    ],
    [
      'Like a moth drawn to a lamp, a bright lure leads you into danger.',
      'The light looks inviting, but danger hides inside it. The sweeter a temptation or the more impulsive an offer feels, the more you should look twice. Watching from a little distance for now lets you step aside.',
      'Let today’s tempting offers sit for a day, and avoid late-night decisions.',
    ],
    [
      '蝶が灯に飛び込むように、まぶしさに誘われて危険を招きます。',
      '明かりがよく見えて飛び込むものの、その中に危うさが隠れている卦です。いま甘く見える誘いや衝動的な申し出ほど、もう一度疑ってみてください。少し離れて眺めれば避けられます。',
      '今日は心を引く申し出ほど一日寝かせ、夜遅い決断は避けてください。',
    ],
  ),
  row(
    '124',
    '金鐵遇火',
    'gil',
    ['쇠가 불을 만난다', 'Iron meeting fire', '鉄が火に出会う'],
    [
      '쇠가 불을 만나 단단한 그릇이 돼요.',
      '단단하지만 부족한 쇠가 불을 만나 쓸모 있는 그릇으로 바뀌는 괘예요. 매운 훈련이나 시련이 곧 나를 다듬는 과정이니 피하지 말고 견뎌 보세요. 고생 끝에 전보다 훨씬 쓸모 있는 사람이 됩니다.',
      '오늘은 힘들어도 배움이라고 느껴지는 일 하나를 끝까지 해 보세요.',
    ],
    [
      'Like iron meeting fire, rough metal becomes a strong vessel.',
      'Solid but unshaped iron meets fire and turns into a useful vessel. Hard training or a trial is the very process that shapes you, so do not dodge it — see it through. After the heat, you come out far more useful than before.',
      'See one hard but worthwhile task through to the end today.',
    ],
    [
      '鉄が火に出会い、丈夫な器になります。',
      '硬いけれど足りない鉄が火に出会い、使い道のある器に変わる卦です。厳しい訓練や試練こそあなたを整える過程なので、避けずに耐えてみてください。苦労のあとには、前よりずっと役に立つ人になります。',
      '今日は大変でも、学びだと感じることを一つ、最後までやり切ってみてください。',
    ],
  ),
  row(
    '131',
    '鶴失羽翼',
    'sohyung',
    ['학이 날개를 잃는다', 'A crane losing its wings', '鶴が翼を失う'],
    [
      '학이 날개를 잃은 듯, 힘을 못 펴고 답답할 수 있어요.',
      '높이 날던 학이 날개를 잃고 내려앉는 괘예요. 뜻대로 되지 않거나 기대했던 일이 틀어질 수 있으니, 무리해서 높이 오르려 하지 마세요. 대신 발밑을 정리하며 다시 날 준비를 하면 됩니다.',
      '오늘은 큰 욕심을 접고, 몸과 주변을 돌보며 힘을 아껴 두세요.',
    ],
    [
      'Like a crane losing its wings, you may feel stuck and unable to rise.',
      'The crane that soared high has lost its wings and come down. Things may not go as planned or a hope may slip, so do not try to climb higher by force. Settle what is under your feet and prepare to fly again.',
      'Set the big ambition aside today, take care of your body and surroundings, and save your strength.',
    ],
    [
      '鶴が翼を失ったように、力を出せずもどかしいことがあります。',
      '高く飛んでいた鶴が翼を失って降りる卦です。思うように進まなかったり、期待していたことが崩れたりしますので、無理に高く上ろうとしないでください。足元を整えて、また飛ぶ準備をすれば大丈夫です。',
      '今日は大きな欲をいったん置き、体と周りをいたわって力を蓄えておきましょう。',
    ],
  ),
  row(
    '132',
    '飢者得食',
    'gil',
    ['굶주린 자가 먹을 것을 얻는다', 'The hungry find food', '飢えた者が食べ物を得る'],
    [
      '굶주린 사람이 먹을 것을 얻듯, 딱 필요한 것이 들어와요.',
      '간절하게 기다리던 것이 때맞춰 채워지는 괘예요. 지금 부족하다고 느끼는 것이 있다면 주변을 잘 살펴보세요. 생각보다 가까운 곳에서 도움이나 소득의 길이 열려 있습니다.',
      '오늘은 필요한 것을 혼자 해결하려 하지 말고, 가까운 사람에게 한 번 요청해 보세요.',
    ],
    [
      'Like the hungry finding food, exactly what you need arrives in time.',
      'What you have been waiting for is filled right on time. If something feels lacking now, look carefully around you. Help or a source of gain is closer than you think.',
      'Don’t try to solve today’s need alone — ask someone nearby once.',
    ],
    [
      '飢えた者が食べ物を得るように、必要なものがちょうど届きます。',
      '切望して待っていたものが、時を同じくして満たされる卦です。いま足りないと感じることがあれば、周りをよく見てみてください。思ったより近いところに、助けや収入の道が開けています。',
      '今日は必要なことを一人で抱え込まず、近くの人に一度頼ってみてください。',
    ],
  ),
  row(
    '133',
    '龍入大海',
    'daegil',
    ['용이 큰 바다에 들어간다', 'A dragon entering the great sea', '龍が大海に入る'],
    [
      '용이 큰 바다에 든 듯, 넓은 곳에서 힘껏 뻗어요.',
      '작은 물을 떠나 큰 바다에 들어간 용처럼, 활동 무대가 넓어지는 괘예요. 그동안 갇혀 있던 자리에서 벗어나 새로운 일에 도전하기에 아주 좋습니다. 마음만 먹으면 생각보다 크게 될 수 있어요.',
      '오늘은 더 넓은 기회를 향해 연락하거나 지원하거나, 미뤄 둔 도전을 시작하세요.',
    ],
    [
      'Like a dragon entering the great sea, you can stretch out in wide waters.',
      'Leaving a small pond for the great sea, your field of action opens up. It is an excellent sign for stepping out of where you’ve been stuck and taking on something new. If you set your mind to it, it can turn out bigger than you imagined.',
      'Reach out or apply for the wider opportunity today, or begin the challenge you’ve postponed.',
    ],
    [
      '龍が大海に入るように、広い場所でのびのびと力を伸ばせます。',
      '小さな水を離れて大海へ入る龍のように、活躍の場が広がる卦です。これまで閉じ込められていた場所から抜け出し、新しいことに挑むのにとても向いています。その気になれば、思った以上に大きな結果になります。',
      '今日はもっと広い機会へ連絡や応募をしてみるか、先延ばしにしていた挑戦を始めてください。',
    ],
  ),
  row(
    '134',
    '龜入筍中',
    'pyeong',
    ['거북이 대밭에 들어간다', 'A turtle entering the bamboo grove', '亀が竹やぶに入る'],
    [
      '거북이 대밭에 든 듯, 몸은 좁아도 숨을 곳은 얻어요.',
      '큰 뜻을 펴기보다 잠시 엎드려 몸을 숨기는 편이 나은 괘예요. 답답하고 궁색해 보여도 지금의 자리는 나를 지켜 주는 은신처가 됩니다. 이 안에서 때를 기다리며 조용히 힘을 기르세요.',
      '오늘은 나서기보다 한 걸음 물러나 지켜보고, 조용히 실력을 쌓아 두세요.',
    ],
    [
      'Like a turtle in the bamboo grove, narrow as it is, you find cover.',
      'Rather than spreading big ambitions, it is better to lie low and shelter for now. Even if it feels cramped and shabby, this place protects you. Wait for the right time inside it and quietly build your strength.',
      'Step back and watch today rather than stepping forward, and quietly work on your skills.',
    ],
    [
      '亀が竹やぶに入るように、狭くても身を隠す場所は得られます。',
      '大きな志を広げるより、しばらく伏せて身を隠すほうがよい卦です。窮屈で見すぼらしく思えても、いまの場所はあなたを守る隠れ家になります。そこで時を待ちながら、静かに力を養ってください。',
      '今日は前に出るより一歩下がって見守り、静かに実力を蓄えておきましょう。',
    ],
  ),
  row(
    '141',
    '樹木無根',
    'hyung',
    ['나무에 뿌리가 없다', 'A tree without roots', '木に根がない'],
    [
      '뿌리 없는 나무처럼, 기반이 약해 오래 버티기 어려워요.',
      '가지와 잎만 있고 뿌리가 없는 나무는 바람이 불면 쉽게 넘어져요. 지금 서두르는 일은 겉은 그럴듯해도 속이 비어 있을 수 있으니 시작을 다시 점검해 보세요. 기초를 세우기 전에 크게 벌이면 나중에 애를 먹습니다.',
      '오늘은 새로 벌이기보다, 하고 있는 일의 기본과 바탕부터 다시 챙겨 보세요.',
    ],
    [
      'Like a tree without roots, a weak base won’t hold for long.',
      'A tree with leaves but no roots falls at the first strong wind. Anything you rush into now may look fine outside but be hollow inside, so check the start again. Spreading wide before the foundation is set brings trouble later.',
      'Rather than starting something new today, go back over the basics of what you already have going.',
    ],
    [
      '根のない木のように、土台が弱く長くは持ちこたえられません。',
      '枝と葉ばかりで根のない木は、風が吹くと簡単に倒れてしまいます。いま急いでいることは、見た目はよくても中身が空っぽかもしれません。始まりをもう一度確かめてください。基礎を固める前に大きく広げると、あとで苦労します。',
      '今日は新しく始めるより、やっていることの基本と土台から見直してみてください。',
    ],
  ),
  row(
    '142',
    '死者復生',
    'daegil',
    ['죽은 자가 다시 살아난다', 'The dead come back to life', '死んだ者が生き返る'],
    [
      '죽은 자가 다시 살아나듯, 끊어진 일에 다시 숨이 붙어요.',
      '완전히 끝났다고 생각했던 일이 되살아나는 괘예요. 포기했던 관계나 일에 예상치 못한 기회가 다시 찾아오니, 문을 닫아 두지 마세요. 두 번째 기회는 첫 번째보다 더 단단합니다.',
      '오늘은 그만두었던 일이나 오래 끊긴 연락을 한 번 다시 꺼내 보세요.',
    ],
    [
      'Like the dead coming back to life, what had ended draws breath again.',
      'Something you thought was finished comes back to life. A relationship or task you gave up on may get an unexpected second chance, so don’t keep the door shut. The second chance is sturdier than the first.',
      'Pick up the thing you dropped or a long-silent contact once more today.',
    ],
    [
      '死んだ者が生き返るように、途絶えたことに再び息が入ります。',
      'すっかり終わったと思っていたことがよみがえる卦です。諦めた縁や仕事に、思いがけない機会がまた訪れますので、扉を閉め切らないでください。二度目の機会は一度目よりもしっかりしています。',
      '今日はやめてしまったことや、長く途切れている連絡を一度引っぱり出してみてください。',
    ],
  ),
  row(
    '143',
    '寒者得衣',
    'gil',
    ['추운 자가 옷을 얻는다', 'The cold find clothes', '寒い者が衣を得る'],
    [
      '추운 사람이 옷을 얻듯, 꼭 필요한 것이 때맞춰 와요.',
      '떨고 있던 사람에게 옷이 입혀지듯, 부족하던 부분이 채워지는 괘예요. 지금 힘들다면 도움을 요청해도 괜찮아요. 주위에 이미 나를 덮어 줄 따뜻한 손이 있습니다.',
      '오늘은 힘든 부분을 솔직하게 말하고, 받을 수 있는 도움이나 지원을 찾아보세요.',
    ],
    [
      'Like the cold finding clothes, what you lack arrives right when you need it.',
      'As if a shivering person is handed a coat, what was lacking is filled. If things are hard right now, it is fine to ask for help. A warm hand is already nearby to cover you.',
      'Say plainly what is hard today, and look for the help or support you can receive.',
    ],
    [
      '寒い者が衣を得るように、必要なものが時を同じくして届きます。',
      '震えていた人に衣が着せられるように、足りない部分が満たされる卦です。いまつらければ、助けを求めても大丈夫です。周りに、すでにあなたを包んでくれる温かい手があります。',
      '今日はつらいところを素直に話し、受けられる助けや支援を探してみてください。',
    ],
  ),
  row(
    '144',
    '貧者得寶',
    'daegil',
    ['가난한 자가 보배를 얻는다', 'The poor find treasure', '貧しい者が宝を得る'],
    [
      '가난한 사람이 보배를 얻듯, 뜻밖의 큰 소득이 들어요.',
      '아무것도 없다고 생각했던 곳에서 귀한 보물을 찾는 괘예요. 값지게 여기지 않던 재주나 인연이 다시 빛을 보며, 생각지 못한 이득이 생깁니다. 마음이 넓어질 만큼 기뻐하되 겸손함도 잊지 마세요.',
      '오늘은 잊고 지내던 내 재주나 오래된 인연을 찾아보세요. 거기서 보배가 나옵니다.',
    ],
    [
      'Like the poor finding treasure, a large gain comes from an unexpected place.',
      'You find something precious where you thought nothing was left. A skill or a tie you never valued comes into the light again, bringing a gain you did not expect. Be glad enough to open your heart — and keep your modesty too.',
      'Look back at a skill or an old tie you’ve forgotten today. That’s where the treasure is.',
    ],
    [
      '貧しい者が宝を得るように、思いがけない大きな収入があります。',
      '何もないと思っていた場所で、貴重な宝を見つける卦です。値打ちだと思っていなかった才能や縁がまた光を放ち、思いも寄らない利益が生まれます。心が広くなるほど喜びつつ、謙虚さも忘れないでください。',
      '今日は忘れていた自分の才能や古い縁をたどってみてください。そこに宝があります。',
    ],
  ),
  row(
    '211',
    '日入雲中',
    'sohyung',
    ['해가 구름 속에 들어간다', 'The sun hidden in clouds', '日が雲の中に入る'],
    [
      '해가 구름 속에 든 듯, 잠시 답답하고 빛이 가려져요.',
      '한낮의 해가 구름 뒤로 숨는 괘예요. 지금은 힘을 내도 사람들이 알아주지 않고, 의욕도 가라앉기 쉬워요. 구름은 오래가지 않으니 조급해하지 말고 조용히 기다리세요.',
      '오늘은 드러내기보다 안으로 다잡으며, 무리한 발표나 승부는 미루세요.',
    ],
    [
      'Like the sun behind clouds, your light is hidden and things feel dim for now.',
      'The midday sun slips behind a cloud. Right now your effort may go unnoticed and your drive can dip. Clouds don’t last, so don’t get impatient — wait quietly.',
      'Hold inward today instead of showing off, and postpone big announcements or contests.',
    ],
    [
      '日が雲に入るように、しばらくもどかしく光が隠れます。',
      '真昼の太陽が雲の後ろに隠れる卦です。いまは力を使っても人に認められにくく、やる気も沈みがちです。雲は長くは続きませんので、焦らず静かに待ってください。',
      '今日は表に出すより内側を整え、無理な発表や勝負は先に延ばしましょう。',
    ],
  ),
  row(
    '212',
    '霖天見日',
    'gil',
    ['장마철 하늘에 해를 본다', 'Seeing the sun in the rainy season', '長雨の空に日を見る'],
    [
      '장마철 끝에 해를 보듯, 긴 터널 끝에 맑음이 와요.',
      '오랫동안 답답하던 장마가 끝나고 해가 드는 괘예요. 막혀 있던 일에 드디어 실마리가 보이니, 그때를 놓치지 마세요. 어둠이 있었기에 햇살이 더 반갑게 느껴집니다.',
      '오늘은 멈춰 있던 일을 다시 꺼내 확인하고, 보이기 시작한 첫걸음을 떼세요.',
    ],
    [
      'Like seeing the sun after the long rains, clear skies come at the end of the tunnel.',
      'The long rainy spell breaks and the sun comes out. A stuck matter finally shows a thread, so don’t miss it. After the dark, the sunlight feels all the more welcome.',
      'Take up the stalled matter again today and make the first step that has just come into view.',
    ],
    [
      '長雨のあとに日を見るように、長いトンネルの先に晴れが来ます。',
      '長くもどかしかった長雨が終わり、日が差す卦です。詰まっていたことにようやく糸口が見えますので、その時を逃さないでください。暗さがあったからこそ、日差しはいっそうありがたく感じられます。',
      '今日は止まっていたことをもう一度取り出して確かめ、見えはじめた第一歩を踏み出してください。',
    ],
  ),
  row(
    '213',
    '弓失羽箭',
    'sohyung',
    ['활이 화살을 잃는다', 'A bow losing its arrow', '弓が矢を失う'],
    [
      '활이 화살을 잃은 듯, 준비가 빠져 뜻을 펴기 어려워요.',
      '활만 있고 쏠 화살이 없는 괘예요. 의욕은 있어도 실질적인 준비나 도구가 빠져 일이 중간에 멈출 수 있으니, 서두르지 말고 빠진 것을 먼저 채우세요. 화살이 갖춰지면 활은 제 몫을 합니다.',
      '오늘은 시작 전에 빠진 준비물이나 정보가 없는지 목록을 하나 적어 확인하세요.',
    ],
    [
      'Like a bow that lost its arrow, a missing piece keeps you from hitting the mark.',
      'The bow is there but the arrow is gone. Your will may be strong, yet without the right preparation or tools things stall halfway — don’t rush; fill the gap first. Once the arrow is ready, the bow does its job.',
      'Before starting today, list what supply or detail might be missing and check it.',
    ],
    [
      '弓が矢を失ったように、準備が欠けて思うように進みません。',
      '弓はあっても放つ矢がない卦です。やる気はあっても、実際の準備や道具が欠けていると途中で止まってしまいます。急がず、足りないところを先に埋めてください。矢がそろえば、弓は本来の働きをします。',
      '今日は始める前に、足りない道具や情報がないか、リストにして確かめてください。',
    ],
  ),
  row(
    '214',
    '鳥無羽翰',
    'hyung',
    ['새에 날개가 없다', 'A bird without wings', '鳥に翼がない'],
    [
      '날개 없는 새처럼, 아무리 마음이 급해도 날 수 없어요.',
      '몸은 있지만 날개가 없어 하늘을 나는 새의 꼴이자 흉한 괘예요. 하고 싶은 일이 있어도 지금은 수단이나 힘이 받쳐 주지 않으니 무리하지 마세요. 날개를 기르는 동안은 땅에서 조용히 때를 기다려야 합니다.',
      '오늘은 큰 시도 대신 실력을 보태는 공부나 연습으로 날개를 기르세요.',
    ],
    [
      'Like a bird without wings, no matter the urge, you cannot take off yet.',
      'A bird with a body but no wings cannot fly — a sign of effort without the means. Even if you want to move, you lack the support or strength right now, so don’t force it. While you grow your wings, wait quietly on the ground.',
      'Spend today on study or practice that builds your wings instead of a big attempt.',
    ],
    [
      '翼のない鳥のように、気持ちが焦ってもまだ飛べません。',
      '体はあっても翼がなく、空を飛べない鳥の卦で、凶の気配です。やりたいことがあっても、いまは手段や力が支えてくれませんので無理をしないでください。翼を育てるあいだは、地面で静かに時を待ちましょう。',
      '今日は大きな挑戦の代わりに、実力をつける勉強や練習で翼を育ててください。',
    ],
  ),
  row(
    '221',
    '弱馬馱重',
    'sohyung',
    ['약한 말에 짐이 무겁다', 'A weak horse carrying a heavy load', '弱い馬に荷が重い'],
    [
      '약한 말에 무거운 짐을 실은 듯, 버거워 넘어지기 쉬워요.',
      '힘은 모자라고 맡은 짐은 무거운 괘예요. 욕심내어 일을 더 떠안으면 몸도 마음도 지쳐 마무리를 못 할 수 있으니, 지금은 덜어 내는 것이 곧 지혜입니다. 할 수 있는 몫을 정해 두고 나머지는 분명히 거절하세요.',
      '오늘은 맡은 일 가운데 하나를 덜어 내거나, 기한을 솔직히 조정해 보세요.',
    ],
    [
      'Like a weak horse loaded heavy, the weight is more than you can carry.',
      'The strength is short and the load is heavy. Taking on more out of ambition can tire body and mind until nothing gets finished — right now, letting go is wisdom. Decide what you can carry and clearly decline the rest.',
      'Set one task down today, or honestly renegotiate a deadline.',
    ],
    [
      '弱い馬に重い荷を載せたように、重すぎて倒れやすくなります。',
      '力は足りず、背負った荷は重い卦です。欲張って仕事を増やすと、体も心も疲れて最後まで終えられなくなるので、いまは手放すことが知恵です。自分が運べる分だけを決め、ほかははっきり断ってください。',
      '今日は任されている仕事のうち一つを下ろすか、期限を正直に調整してみてください。',
    ],
  ),
  row(
    '222',
    '鶴登于天',
    'daegil',
    ['학이 하늘에 오른다', 'A crane rising to the sky', '鶴が天に昇る'],
    [
      '학이 하늘에 오르듯, 높은 곳으로 이름이 드높아져요.',
      '학이 날개를 펴고 하늘로 오르는 괘예요. 그동안 쌓아 온 노력이 드디어 높이 빛나며, 이름이나 지위가 오를 좋은 기회입니다. 겸손한 자세를 잃지 않으면 더 멀리까지 올라갑니다.',
      '오늘은 자신을 드러낼 자리에 나가거나, 오르려 준비해 온 일에 지원하세요.',
    ],
    [
      'Like a crane rising to the sky, your name climbs high.',
      'The crane spreads its wings and rises into the sky. Years of effort finally shine high, and this is a good chance for your name or standing to rise. Keep your modesty and you rise even farther.',
      'Step into the place where you can show yourself today, or apply for what you’ve prepared to rise toward.',
    ],
    [
      '鶴が天に昇るように、名が高く響きます。',
      '鶴が翼を広げて天に昇る卦です。積み重ねてきた努力がようやく高く光り、名や地位が上がるよい機会です。謙虚な姿勢を忘れなければ、さらに遠くまで上がれます。',
      '今日は自分を表に出す場に立つか、上がるために準備してきたことに応募してください。',
    ],
  ),
  row(
    '223',
    '飢鷹得肉',
    'gil',
    ['주린 매가 고기를 얻는다', 'A hungry hawk finds meat', '飢えた鷹が肉を得る'],
    [
      '주린 매가 고기를 얻듯, 노려온 것이 마침내 손에 들어요.',
      '배고픈 매가 먹이를 낚아채듯, 오래 기다리고 노려온 일이 결실을 맺는 괘예요. 기회가 왔을 때 망설이지 말고 정확하게 움켜쥐세요. 다만 주변을 살피지 않으면 한 몫을 놓칠 수 있습니다.',
      '오늘은 기다려 온 기회에 바로 답하고, 필요한 확인만 빠르게 챙기세요.',
    ],
    [
      'Like a hungry hawk catching meat, what you’ve watched for finally lands in hand.',
      'The hawk takes its prey — what you’ve waited and watched for bears fruit. When the chance comes, don’t hesitate; take hold of it cleanly. Still, if you don’t glance around you may miss your share.',
      'Answer the chance you’ve been waiting for today, and take care of only the quick checks you need.',
    ],
    [
      '飢えた鷹が肉を得るように、狙ってきたものがとうとう手に入ります。',
      '腹を空かせた鷹が獲物を掴むように、長く待って狙ってきたことが実を結ぶ卦です。機会が来たらためらわず、的確に掴んでください。ただ、周りを見ないと取り分を逃すことがあります。',
      '今日は待っていた機会にすぐ応じ、必要な確認だけをすばやく済ませてください。',
    ],
  ),
  row(
    '224',
    '車無兩輪',
    'hyung',
    ['수레에 두 바퀴가 없다', 'A cart without two wheels', '車に二つの輪がない'],
    [
      '두 바퀴 없는 수레처럼, 한쪽이 빠져 굴러가지 못해요.',
      '수레에 바퀴가 하나만 있어 아무리 밀어도 가지 않는 괘예요. 짝이 되는 사람이나 조건이 빠져 일이 굴러가지 않으니, 혼자 애쓰지 말고 빠진 쪽이 무엇인지 찾아보세요. 보완이 되면 다시 움직일 수 있습니다.',
      '오늘은 진행 중인 일에서 빠진 조건이나 동료를 점검하고, 그것부터 채우세요.',
    ],
    [
      'Like a cart with one wheel missing, nothing rolls no matter how you push.',
      'A cart with only one wheel will not roll however hard you push. The partner or condition that completes it is missing, so don’t strain alone — find what’s on the other side. Once it’s filled in, things move again.',
      'Check what condition or colleague is missing from today’s task, and fill that first.',
    ],
    [
      '輪のない車のように、片側が欠けて転がりません。',
      '車に車輪が一つしかなく、いくら押しても進まない卦です。対になる人や条件が欠けて物事が回らないので、一人で頑張らず、何が足りないのかを探してください。補えれば、また動き出せます。',
      '今日は進めていることから抜けている条件や仲間を点検し、そこから埋めてください。',
    ],
  ),
  row(
    '231',
    '嬰兒得乳',
    'daegil',
    ['갓난아이가 젖을 얻는다', 'A newborn finds milk', '赤ん坊が乳を得る'],
    [
      '갓난아이가 젖을 얻듯, 가장 필요한 보살핌이 바로 옵니다.',
      '갓 태어난 아기가 어머니의 젖을 찾아 넉넉히 먹는 괘예요. 아직 어리고 서툴러도 주위의 보살핌과 좋은 기운이 따라와 무럭무럭 자랍니다. 지금 시작하는 일은 작아도 걱정 없이 키울 수 있습니다.',
      '오늘은 가족이나 가까운 사람의 도움을 편히 받아들이고, 새로 시작한 일을 잘 돌보세요.',
    ],
    [
      'Like a newborn finding milk, the care you need most arrives right away.',
      'A newborn finds its mother’s milk and is well fed. Even if you are new and clumsy, care and good energy around you help you grow strong. What you begin now is small but can be raised without worry.',
      'Accept help from family or close ones with an easy heart today, and look after what you have just begun.',
    ],
    [
      '赤ん坊が乳を得るように、いちばん必要な世話がすぐに届きます。',
      '生まれたばかりの子が母の乳を求めてたっぷり飲む卦です。まだ未熟でぎこちなくても、周りのいたわりとよい気がついてきて、ぐんぐん育ちます。いま始めたことは小さくても、心配せず育てられます。',
      '今日は家族や近い人の助けを素直に受け入れ、新しく始めたことを大切に育ててください。',
    ],
  ),
  row(
    '232',
    '重病得藥',
    'gil',
    ['중한 병에 약을 얻는다', 'A serious illness finds medicine', '重い病に薬を得る'],
    [
      '중한 병에 약을 얻듯, 어려운 상황에 꼭 맞는 해법이 와요.',
      '앓던 병에 딱 맞는 약을 만난 괘예요. 막막했던 문제에 해결의 실마리나 도와줄 사람이 나타나니, 고민만 하지 말고 찾아가 물어보세요. 약은 편히 써야 효과가 있습니다.',
      '오늘은 막막했던 문제를 믿을 만한 사람에게 털어놓고 조언을 구해 보세요.',
    ],
    [
      'Like medicine for a serious illness, the right remedy arrives for a hard problem.',
      'You find the medicine that fits the illness. A clue or a helpful person appears for a problem that felt hopeless, so don’t only brood — go and ask. The medicine works when you take it properly.',
      'Tell a trusted person about the problem that has felt hopeless today and ask for their advice.',
    ],
    [
      '重い病に薬を得るように、難しい状況にぴったりの処方が届きます。',
      '患っていた病に合う薬に出会う卦です。行き詰まっていた問題に糸口や助けてくれる人が現れますので、一人で悩まず訪ねて尋ねてください。薬はきちんと使ってこそ効きます。',
      '今日は行き詰まった問題を信頼できる人に打ち明け、助言を求めてみてください。',
    ],
  ),
  row(
    '233',
    '蝴蝶得花',
    'gil',
    ['나비가 꽃을 얻는다', 'A butterfly finds a flower', '蝶が花を得る'],
    [
      '나비가 꽃을 얻듯, 마음이 맞는 좋은 인연을 만나요.',
      '나비가 꽃을 만나 서로를 빛내는 괘예요. 좋아하는 일이나 마음이 통하는 사람을 만나 기분 좋은 일이 생기고, 관계도 한층 가까워집니다. 다만 들뜬 마음에 주위를 잊지 않도록 하세요.',
      '오늘은 마음에 드는 사람에게 가볍게 안부를 전하거나, 좋아하는 일에 시간을 내 보세요.',
    ],
    [
      'Like a butterfly finding a flower, you meet a person or passion that fits you.',
      'The butterfly meets its flower and both shine brighter. Meeting something you love or someone on your wavelength brings a pleasant turn and draws you closer. Just don’t let the excitement make you forget those around you.',
      'Send a light hello to someone you like today, or make time for what you love.',
    ],
    [
      '蝶が花を得るように、気の合うよい縁に出会います。',
      '蝶が花に出会って互いを引き立て合う卦です。好きなことや心が通う人と出会い、うれしいことが起きて、関係も一層近くなります。ただ、浮かれた気持ちで周りを忘れないようにしてください。',
      '今日は気になる人に軽く安否を伝えるか、好きなことに時間を取ってみてください。',
    ],
  ),
  row(
    '234',
    '弓得羽箭',
    'gil',
    ['활이 살을 얻는다', 'A bow finds its arrow', '弓が矢を得る'],
    [
      '활이 제 살을 얻듯, 내게 맞는 짝을 만나 뜻을 이뤄요.',
      '활이 자기에게 꼭 맞는 화살을 만나 멀리까지 쏘게 되는 괘예요. 내 재주를 알아봐 줄 사람이나 일을 만나 실력이 제대로 발휘됩니다. 맡은 일에 집중하면 기대 이상의 성과를 냅니다.',
      '오늘은 내 강점을 알아봐 줄 사람에게 의견을 구하거나, 맡은 일에 집중하세요.',
    ],
    [
      'Like a bow finding its own arrow, you meet the match that makes your aim true.',
      'The bow finds the arrow made for it and shoots far. You meet the person or work that recognizes your skill, and your ability shows itself fully. Focus on your part and you produce more than expected.',
      'Ask someone who sees your strengths for their view today, or focus on the task at hand.',
    ],
    [
      '弓が自分の矢を得るように、身の丈に合った相手を得て志を遂げます。',
      '弓が自分にぴったりの矢を得て、遠くまで放てる卦です。自分の技を認めてくれる人や仕事に出会い、実力を十分に発揮できます。任されたことに集中すれば、期待以上の成果を出します。',
      '今日は自分の強みを分かってくれる人に意見を求めたり、任されたことに集中したりしてください。',
    ],
  ),
  row(
    '241',
    '拜見疎賓',
    'gil',
    ['드문 손님을 절하여 만난다', 'Bowing to a rare guest', '珍しい客に会釈して会う'],
    [
      '드문 손님을 반가이 맞듯, 뜻밖의 귀한 인연이 찾아와요.',
      '멀리서 귀한 손님이 찾아와 절을 하며 반기는 괘예요. 평소 가깝지 않던 사람이나 오래된 인연을 통해 반가운 소식과 기회가 옵니다. 낯설다고 문전을 닫지 말고 반갑게 맞으세요.',
      '오늘은 오랜만에 연락이 온 사람이나 새로운 얼굴에게 열린 태도로 응하세요.',
    ],
    [
      'Like welcoming a rare guest, a precious unexpected connection arrives.',
      'A valued guest comes from afar and is greeted with a bow. Someone you were not close to, or an old tie, brings welcome news and a chance. Don’t close the door because they are unfamiliar — greet them warmly.',
      'Answer with an open manner today when someone you haven’t heard from, or a new face, reaches out.',
    ],
    [
      '珍しい客を迎えるように、思いがけない貴い縁が訪れます。',
      '遠くから貴い客が訪れ、礼をして迎える卦です。ふだん近くない人や古い縁を通じて、うれしい知らせや機会が届きます。見知らぬ相手だからと門を閉ざさず、にこやかに迎えてください。',
      '今日は久しぶりに連絡がきた人や新しい顔に、開いた姿勢で応じてください。',
    ],
  ),
  row(
    '242',
    '河魚失水',
    'hyung',
    ['강고기가 물을 잃는다', 'A river fish out of water', '川の魚が水を失う'],
    [
      '강고기가 물을 잃은 듯, 있던 자리에서 밀려나기 쉬워요.',
      '물속에서 살아야 할 고기가 뭍으로 나온 괘예요. 나에게 맞지 않는 자리나 환경을 벗어나려다 오히려 힘들어질 수 있으니, 섣불리 움직이지 마세요. 지금 있는 곳에서 버틸 방법을 먼저 찾으세요.',
      '오늘은 충동적으로 자리나 관계를 정리하기보다, 버틸 수 있는 조건을 먼저 챙기세요.',
    ],
    [
      'Like a river fish out of water, you are easily pushed out of your place.',
      'A fish meant for water has been left on land. Moving away from a place or setting that suits you can make things harder, so don’t move rashly. First find a way to hold on where you are.',
      'Rather than impulsively cutting a place or relationship today, secure the conditions you need to hold on.',
    ],
    [
      '川の魚が水を失うように、居場所から押し出されやすいときです。',
      '水の中で生きるべき魚が陸に上がった卦です。自分に合わない場所や環境から抜けようとして、かえって苦しくなるかもしれません。軽々しく動かないでください。いまいる場所で持ちこたえる方法を先に探しましょう。',
      '今日は衝動的に居場所や関係を切り離すより、持ちこたえられる条件を先に整えてください。',
    ],
  ),
  row(
    '243',
    '水上生紋',
    'sohyung',
    ['물 위에 무늬가 생긴다', 'Ripples on the water', '水の上に文様が生じる'],
    [
      '물 위에 무늬가 생긴 듯, 겉은 그럴듯해도 오래가지 않아요.',
      '물 위에 잠깐 생겼다 사라지는 물결무늬 같은 괘예요. 말로만 그럴듯한 약속이나 겉보기 좋은 제안에 속지 않도록, 실제 알맹이를 확인하세요. 허상에 마음을 쓰면 힘만 빠집니다.',
      '오늘은 듣기 좋은 말보다 확인할 수 있는 사실과 조건을 따져 보세요.',
    ],
    [
      'Like ripples on water, it looks convincing but will not last.',
      'Ripples on the water vanish as quickly as they appear. Don’t be taken by sweet promises or offers that only look good — check what is solid inside. Spending your heart on a mirage only drains you.',
      'Weigh verifiable facts and terms today more than pleasant words.',
    ],
    [
      '水の上に文様が生じるように、見た目はよくても長続きしません。',
      '水の上に一瞬できて消える波紋のような卦です。口先だけの約束や、見た目だけよい申し出に乗せられないよう、実際の中身を確かめてください。まぼろしに心を使うと、力が抜けるだけです。',
      '今日は耳に心地よいことばより、確かめられる事実や条件を吟味してください。',
    ],
  ),
  row(
    '244',
    '龍得如意',
    'daegil',
    ['용이 여의주를 얻는다', 'A dragon finds the wish-fulfilling jewel', '龍が如意の玉を得る'],
    [
      '용이 여의주를 얻듯, 바라던 바를 마침내 쥐어요.',
      '용이 여의주를 물어 하늘로 오르는 괘예요. 오랫동안 바라던 일이나 물건이 마침내 내 손에 들어오니, 기회를 놓치지 말고 다가가세요. 원하던 것을 얻는 큰 길입니다.',
      '오늘은 간절히 바라던 일에 바로 한 걸음 다가가세요. 좋은 소식이 옵니다.',
    ],
    [
      'Like a dragon taking the wish-fulfilling jewel, you finally hold what you wished for.',
      'The dragon takes the jewel and rises. Something long hoped for finally comes into your hands, so step toward it without missing the moment. This is a great sign of getting what you wished for.',
      'Take one step toward the thing you’ve been longing for today. Good news is coming.',
    ],
    [
      '龍が如意の玉を得るように、願っていたものをとうとう手にします。',
      '龍が如意の玉をくわえて天に昇る卦です。長く望んできたことや物が、ようやくあなたの手に入りますので、機会を逃さず近づいてください。願いが叶う大きな吉の卦です。',
      '今日は切に望んできたことに、すぐ一歩近づいてください。よい知らせが届きます。',
    ],
  ),
  row(
    '311',
    '大魚入水',
    'gil',
    ['큰 고기가 물에 들어간다', 'A big fish entering the water', '大きな魚が水に入る'],
    [
      '큰 고기가 물에 든 듯, 넓은 곳에서 잘 풀려요.',
      '큰 고기가 물을 만나 힘차게 헤엄치는 괘예요. 나에게 맞는 곳에 들어가 능력을 마음껏 펼치게 되니, 망설이던 자리나 일에 들어가 보세요. 물을 만난 고기처럼 일이 술술 풀립니다.',
      '오늘은 하고 싶었던 일에 한 발 들어가 보세요. 자리가 나를 도와줍니다.',
    ],
    [
      'Like a big fish entering the water, you thrive in a wider place.',
      'A large fish finds water and swims with ease. You step into a place that fits you and your abilities open up, so try the spot or work you were hesitating over. Like a fish in water, things move smoothly.',
      'Step a little further into what you wanted to do today. The place will support you.',
    ],
    [
      '大きな魚が水に入るように、広い場所でよく運びます。',
      '大きな魚が水を得て、力強く泳ぐ卦です。自分に合う場所に入り、能力を存分に発揮できるので、ためらっていた場所や仕事に飛び込んでみてください。水を得た魚のように、物事がすらすら進みます。',
      '今日はやってみたかったことに一歩足を踏み入れてみてください。場があなたを助けます。',
    ],
  ),
  row(
    '312',
    '炎天贈扇',
    'gil',
    ['염천에 부채를 선물한다', 'A fan offered in midsummer', '炎天に扇を贈る'],
    [
      '더위에 부채를 선물받듯, 꼭 필요할 때 딱 맞는 것이 와요.',
      '한여름 땡볕에 시원한 부채를 얻은 괘예요. 지금 필요로 하는 것을 적절한 때에 적절하게 받게 되니, 고맙게 받아 쓰세요. 주위의 배려가 큰 힘이 됩니다.',
      '오늘은 필요한 것을 솔직히 말하고, 주어지는 도움이나 선물을 기쁘게 받으세요.',
    ],
    [
      'Like getting a fan in the midsummer heat, the right thing arrives right on time.',
      'You receive a cool fan under the summer sun. What you need comes just at the right moment, so take it with thanks. Someone’s thoughtfulness becomes a big strength.',
      'Say plainly what you need today, and accept the help or gift that comes gladly.',
    ],
    [
      '炎天に扇を贈られるように、必要なときにぴったりのものが届きます。',
      '真夏の照りつける日差しの中で、涼しい扇を得る卦です。いま必要なものを、ちょうどよい時にちょうどよく受け取れますので、ありがたく使ってください。周りの心づかいが大きな力になります。',
      '今日は必要なことを素直に伝え、与えられる助けや贈り物を喜んで受け取ってください。',
    ],
  ),
  row(
    '313',
    '鷙鷹無爪',
    'sohyung',
    ['매에 발톱이 없다', 'A hawk without talons', '鷹に爪がない'],
    [
      '매에 발톱이 없듯, 뜻은 커도 무엇인가가 받쳐 주지 않아요.',
      '하늘을 나는 매에게 먹이를 잡을 발톱이 없는 괘예요. 포부는 크지만 그 뜻을 실현할 수단이나 준비가 빠져 있어 보기보다 애를 먹습니다. 서두르지 말고 부족한 부분을 채울 때까지 기다리세요.',
      '오늘은 뜻을 세우기보다, 그 뜻에 필요한 능력이나 도구를 하나 준비하세요.',
    ],
    [
      'Like a hawk without talons, your aim is high but nothing holds it up.',
      'The hawk that soars has no talons to catch its prey. Your ambition is big, but the means or preparation to reach it are missing, so it is harder than it looks. Wait until you fill the gap.',
      'Rather than setting big aims today, prepare one skill or tool that your aim needs.',
    ],
    [
      '鷹に爪がないように、志は大きくても支えになるものがないときです。',
      '空を舞う鷹に、獲物を掴む爪がない卦です。抱負は大きいものの、それを実現する手段や準備が欠けていて、見た目より苦労します。急がず、足りない部分を満たすまで待ちましょう。',
      '今日は志を立てるより、その志に必要な力や道具を一つ用意してください。',
    ],
  ),
  row(
    '314',
    '擲珠江中',
    'sohyung',
    ['강 속에 구슬을 던진다', 'Throwing a pearl into the river', '川の中に玉を投げる'],
    [
      '강 속에 구슬을 던진 듯, 힘과 정성을 헛되이 쏟기 쉬워요.',
      '더 없는 구슬을 깊은 강물에 던지는 괘예요. 아까운 정성이나 돈을 알아보지 않는 곳에 쓰면 헛수고가 되니, 지금 하려는 투자는 한 번 더 따져 보세요. 정말 가치를 알아봐 줄 곳이 어디인지 확인하세요.',
      '오늘은 큰 지출이나 마음을 쏟는 일을 보류하고, 알아봐 줄 곳인지부터 확인하세요.',
    ],
    [
      'Like throwing a pearl into the river, effort and care are easily wasted.',
      'You toss a priceless pearl into the deep river. Spending your care or money where it isn’t valued becomes wasted work, so weigh what you’re about to put in once more. Check where your worth will actually be recognised.',
      'Hold off on big spending or giving your heart today, and first check whether it will be appreciated.',
    ],
    [
      '川の中に玉を投げるように、力と心をむだにしやすいときです。',
      '何よりの玉を深い川に投げる卦です。値打ちを分かってくれない場所に大事な心やお金を使うと、むだ働きになります。いましようとしている投資をもう一度よく見てください。本当に価値を分かってくれるのはどこかを確かめてください。',
      '今日は大きな出費や心を注ぐことを保留し、受け取ってもらえる場所かを先に確かめてください。',
    ],
  ),
  row(
    '321',
    '龍頭生角',
    'daegil',
    ['용 머리에 뿔이 난다', 'Horns growing on a dragon’s head', '龍の頭に角が生える'],
    [
      '용 머리에 뿔이 나듯, 한 단계 더 높고 단단해져요.',
      '용이 머리에 뿔을 얻어 더 위엄 있게 변신하는 괘예요. 지금의 노력이 나를 한 단계 성장시키며, 전보다 실력과 품격이 높아집니다. 성장하는 만큼 책임도 커지니 그에 맞게 행동하세요.',
      '오늘은 내게 맡겨진 일의 품질을 한 단계 높이는 데 힘을 쓰세요.',
    ],
    [
      'Like horns growing on a dragon’s head, you rise a level stronger.',
      'The dragon gains horns and becomes more majestic. Your effort now grows you a level, raising both skill and bearing. With the growth comes more responsibility, so carry it with the right manner.',
      'Put your energy today into raising the quality of the work entrusted to you by a notch.',
    ],
    [
      '龍の頭に角が生えるように、一段高く、より強くなります。',
      '龍が頭に角を得て、さらに威厳を増す卦です。いまの努力があなたを一段成長させ、前より実力も品格も高まります。成長した分だけ責任も大きくなるので、それにふさわしく振る舞ってください。',
      '今日は任された仕事の質を一段高めることに力を注いでください。',
    ],
  ),
  row(
    '322',
    '貧而且賤',
    'hyung',
    ['가난한데다 천하기까지 하다', 'Poor and lowly too', '貧しく、しかも卑しい'],
    [
      '가난한데 천하기까지 하듯, 형편이 크게 기울 수 있어요.',
      '가난한 데다 천한 대우까지 받는 괘예요. 형편이 좋지 않고 사람들에게 무시당하는 느낌이 들 수 있으니, 남과 비교하거나 과시하지 말고 조용히 살림을 지키세요. 이 시기를 버티면 다시 일어날 기운이 옵니다.',
      '오늘은 큰 지출과 남의 시선을 멀리하고, 재물과 마음을 조용히 지키세요.',
    ],
    [
      'Poor and lowly at once, your situation may tip far down.',
      'Poor and treated without regard. Your circumstances may feel poor and people may seem to look down on you, so don’t compare or show off — quietly guard your household. Get through this stretch, and the strength to rise returns.',
      'Stay away from big spending and others’ opinions today, and guard your money and mind quietly.',
    ],
    [
      '貧しく、しかも卑しいとされるように、境遇が大きく傾きやすいときです。',
      '貧しいうえに卑しい扱いまで受ける卦です。暮らし向きが苦しく、人に軽んじられるように感じるかもしれません。人と比べたり見栄を張ったりせず、静かに生計を守ってください。この時期を耐えれば、また立ち上がる気が戻ります。',
      '今日は大きな出費と人の目から離れ、財産と心を静かに守ってください。',
    ],
  ),
  row(
    '323',
    '貧士得祿',
    'gil',
    ['가난한 선비가 녹을 얻는다', 'A poor scholar receiving a stipend', '貧しい学者が禄を得る'],
    [
      '가난한 선비가 녹을 얻 듯, 어려움 끝에 제 몫을 받아요.',
      '배고픈 선비가 벼슬록을 받아 생활이 넉넉해지는 괘예요. 그동안 어렵게 버텨 온 시간이 헛되지 않아 제 몫을 인정받고 품격 있는 대우를 받습니다. 다만 받은 자리에서 겸손을 잃지 마세요.',
      '오늘은 그동안 준비해 온 일을 정식으로 신청하거나, 받을 몫을 당당히 요청하세요.',
    ],
    [
      'Like a poor scholar receiving a stipend, after hardship you get your due.',
      'The hungry scholar receives a stipend and is provided for. The hard time you endured is not wasted — your share is recognised and you are treated with honour. Just don’t lose your modesty in the seat you’re given.',
      'Apply formally today for what you’ve been preparing, or confidently ask for the share that is yours.',
    ],
    [
      '貧しい学者が禄を得るように、苦労の末に取り分を受け取ります。',
      '飢えた学者が俸禄を受け、暮らしが満ちる卦です。苦しく耐えてきた時間はむだにならず、自分の取り分が認められ、品位ある扱いを受けます。ただ、与えられた場所で謙虚さを忘れないでください。',
      '今日は準備してきたことを正式に申し込むか、受け取るべき分を堂々と求めましょう。',
    ],
  ),
  row(
    '324',
    '貓兒得鼠',
    'gil',
    ['고양이가 쥐를 얻는다', 'A cat catching a mouse', '猫が鼠を得る'],
    [
      '고양이가 쥐를 얻듯, 노려 둔 것이 마침내 손에 들어요.',
      '고양이가 쥐를 잡듯, 기다리던 일을 쉽게 손에 넣는 괘예요. 셈이 정확하고 때를 잘 잡으니, 작은 이득이라도 놓치지 않으면 쌓여서 실속이 됩니다. 다만 욕심을 부리면 판이 흐트러집니다.',
      '오늘은 노려 둔 작은 이득을 정확하게 챙기고, 욕심은 내려놓으세요.',
    ],
    [
      'Like a cat catching a mouse, what you’ve stalked finally comes to hand.',
      'The cat catches the mouse — what you waited for comes easily into hand. Your reckoning is sharp and your timing good, so catching even small gains adds up. But greed will upset the board.',
      'Take the small gain you’ve been eyeing today with precision, and set greed aside.',
    ],
    [
      '猫が鼠を得るように、狙っていたものがとうとう手に入ります。',
      '猫が鼠を捕らえるように、待っていたものをたやすく手に入れる卦です。勘定が正確で時機もよいので、小さな得でも逃さなければ積もって実になります。ただ欲張ると盤面が乱れます。',
      '今日は狙っていた小さな得を的確に取り込み、欲は手放してください。',
    ],
  ),
  row(
    '331',
    '魚變成龍',
    'daegil',
    ['고기가 변하여 용이 된다', 'A fish turning into a dragon', '魚が化して龍になる'],
    [
      '고기가 변해 용이 되듯, 크게 도약할 기회가 와요.',
      '물고기가 용으로 변신하듯 한 번에 큰 존재로 뛰어오르는 괘예요. 그동안 묻혀 있던 재능이 세상에 드러나 이름을 얻고 크게 성취합니다. 큰일일수록 겁내지 말고 당당하게 나아가세요.',
      '오늘은 미뤄 둔 큰 도전에 지원하거나, 재능을 보일 자리에 나서 보세요.',
    ],
    [
      'Like a fish turning into a dragon, a chance for a great leap arrives.',
      'A fish transforms into a dragon and leaps up at once. A talent kept hidden comes into view, earns a name, and achieves greatly. The bigger the task, the less you should fear it — go forward with confidence.',
      'Apply for the big challenge you’ve put off today, or step into a place where your talent can show.',
    ],
    [
      '魚が化して龍になるように、大きく飛躍する機会が来ます。',
      '魚が龍に変身するように、一気に大きな存在へと飛躍する卦です。これまで埋もれていた才能が世に現れ、名を得て大きく成し遂げます。大きなことほど恐れず、堂々と進んでください。',
      '今日は先延ばしにしていた大きな挑戦に応募するか、才能を見せられる場に立ってみてください。',
    ],
  ),
  row(
    '332',
    '牛得蒭荳',
    'gil',
    ['소가 꼴과 콩을 얻는다', 'An ox finding hay and beans', '牛がまぐさと豆を得る'],
    [
      '소가 꼴과 콩을 얻듯, 꾸준히 일한 만큼 배불리 챙겨요.',
      '부지런히 일한 소가 맛있는 꼴과 콩을 얻는 괘예요. 묵묵히 해 온 일이 알맞은 보상으로 돌아오고, 생활도 넉넉해집니다. 화려하지 않아도 꾸준함이 가장 큰 재산이 되는 때입니다.',
      '오늘은 하던 일을 묵묵히 이어 가고, 수고에 걸맞은 보상을 정당하게 챙기세요.',
    ],
    [
      'Like an ox getting hay and beans, steady work is well fed.',
      'The diligent ox receives sweet hay and beans. Quiet, steady effort comes back as fitting reward and life grows comfortable. Even if it isn’t flashy, consistency is your greatest asset now.',
      'Keep steadily at your work today, and claim fair reward for your effort.',
    ],
    [
      '牛がまぐさと豆を得るように、地道に働いた分だけたっぷり得ます。',
      'よく働いた牛がうまいまぐさと豆をもらう卦です。黙々としてきたことが相応の報いとなって返り、暮らしも豊かになります。華やかでなくても、続けることがいちばんの財産になる時期です。',
      '今日はやっていることを黙々と続け、苦労に見合う報いをきちんと受け取りましょう。',
    ],
  ),
  row(
    '333',
    '樹花成實',
    'daegil',
    ['나무 꽃에 열매가 열린다', 'A tree’s blossoms setting fruit', '木の花が実を結ぶ'],
    [
      '나무 꽃에 열매가 열리듯, 애써 온 일이 알찬 결실을 맺어요.',
      '꽃이 피고 열매가 맺는 괘예요. 그동안 공들인 일이 눈에 보이는 성과로 돌아오고, 주변의 인정도 따릅니다. 열매를 맺은 뒤에도 나무를 돌보듯 마무리와 관리에 힘을 쓰세요.',
      '오늘은 거의 다 된 일의 마지막 열매를 확인하고, 그 결과를 잘 챙겨 두세요.',
    ],
    [
      'Like blossoms setting fruit, work you tended bears a full harvest.',
      'Flowers bloom and bear fruit. What you have carefully tended returns as visible results and earns recognition around you. After the fruit forms, tend the tree still — put care into finishing and maintaining.',
      'Check the fruit of the work that is nearly done today, and store the result well.',
    ],
    [
      '木の花が実を結ぶように、力を尽くしたことが実りをもたらします。',
      '花が咲いて実を結ぶ卦です。これまで手間をかけてきたことが目に見える成果となって返り、周りの評価もついてきます。実がなったあとも木を手入れするように、仕上げと管理に力を注いでください。',
      '今日はもう少しで終わる仕事の最後の実を確かめ、その結果をしっかり収めておきましょう。',
    ],
  ),
  row(
    '334',
    '沙門還俗',
    'pyeong',
    ['중이 속인으로 돌아온다', 'A monk returning to lay life', '僧が俗人に戻る'],
    [
      '중이 속인으로 돌아오듯, 본래의 자리로 돌아가 편해져요.',
      '수행하던 중이 속인의 삶으로 돌아가는 괘예요. 떠나 있던 곳에서 본래의 자리로 돌아오거나, 하던 일을 정리하고 일상으로 돌아갈 때입니다. 화려하지 않지만 내게 맞는 자리를 찾아 한숨 돌리세요.',
      '오늘은 어색하게 버티기보다 본래 잘하던 일이나 익숙한 자리로 돌아가 보세요.',
    ],
    [
      'Like a monk returning to lay life, you go back to where you belong and breathe easier.',
      'The monk returns to the life of a layperson. It is a time to come back from where you wandered, or to wind up a chapter and return to daily life. It isn’t flashy, but find the place that fits you and take a rest.',
      'Rather than forcing yourself to fit awkwardly today, return to what you did well or where you feel at home.',
    ],
    [
      '僧が俗人に戻るように、本来の場所へ帰って楽になります。',
      '修行していた僧が俗の暮らしへ戻る卦です。離れていた場所から本来の持ち場に戻ったり、していたことを区切って日常へ帰ったりする時期です。華やかではありませんが、自分に合う場所を見つけて一息ついてください。',
      '今日は無理に合わせて頑張るより、もともと得意だったことや慣れた場所に戻ってみてください。',
    ],
  ),
  row(
    '341',
    '行人思家',
    'pyeong',
    ['나그네가 집을 생각한다', 'A traveller thinking of home', '旅人が家を思う'],
    [
      '나그네가 집을 생각하듯, 마음이 뿌리 쪽으로 향해요.',
      '길을 가는 나그네가 고향을 그리워하는 괘예요. 멀리 떠나 있거나 바쁘게 돌아다니느라 소홀했던 곳에 마음이 가니, 잠시 돌아보고 쉬어 가세요. 돌아갈 곳을 아는 사람은 멀리 가도 흔들리지 않습니다.',
      '오늘은 오래 연락 못 한 가족이나 편안한 곳에 안부를 전하고, 잠시 쉬어 가세요.',
    ],
    [
      'Like a traveller thinking of home, your heart turns back toward its roots.',
      'The traveller on the road misses home. Your mind heads toward what you left behind or neglected while busy, so look back and rest a while. Someone who knows where to return does not waver far from home.',
      'Send a hello to family you haven’t spoken to, or to a place where you feel at ease, and rest a moment today.',
    ],
    [
      '旅人が家を思うように、心が根のほうへ向かいます。',
      '道を行く旅人が故郷を恋しがる卦です。遠く離れていたり、忙しく動き回るうちに疎かにしていた場所へ心が向かいますので、少し振り返って休んでください。帰る場所を知っている人は、遠くへ行っても揺らぎません。',
      '今日はしばらく連絡していない家族や、気楽な場所に安否を伝えて、少しひと休みしてください。',
    ],
  ),
  row(
    '342',
    '馬無鞭策',
    'sohyung',
    ['말에 채찍이 없다', 'A horse without a whip', '馬にむちがない'],
    [
      '말에 채찍이 없듯, 가야 할 곳은 있어도 나아가기 어려워요.',
      '달리고 싶지만 채찍이 없어 말이 떠나지 않는 괘예요. 가야 할 방향은 정해졌는데 마음이 움직이지 않거나, 등을 밀어 줄 사람이 없어 힘이 빠집니다. 스스로를 다그치기보다 작은 동기 하나를 만들어 보세요.',
      '오늘은 의지로 버티기보다, 나를 움직여 줄 작은 보상이나 함께할 사람을 정해 보세요.',
    ],
    [
      'Like a horse without a whip, you know where to go but cannot get moving.',
      'The horse wants to run but has no whip to spur it on. The direction is set, yet your heart won’t move, or no one is there to push your back and energy drains. Instead of scolding yourself, make one small motivator.',
      'Rather than relying on willpower today, set a small reward or a partner to get you moving.',
    ],
    [
      '馬にむちがないように、行く先はあっても進みにくいときです。',
      '走りたいのにむちがなく、馬が踏み出せない卦です。進む方向は決まっているのに心が動かない、あるいは背中を押してくれる人がいなくて力が抜けます。自分を責めるより、小さな動機を一つ作ってみてください。',
      '今日は意志だけで耐えるより、あなたを動かす小さなご褒美や一緒にやる人を決めてみてください。',
    ],
  ),
  row(
    '343',
    '行人得路',
    'gil',
    ['행인이 길을 얻는다', 'A traveller finding the road', '旅人が道を得る'],
    [
      '행인이 길을 얻 듯, 가려던 곳에 드디어 답이 잡혀요.',
      '길을 잃었던 행인이 제대로 된 길을 만나는 괘예요. 막혀 있던 일에 분명한 방법이 보이고, 가는 곳마다 순조롭게 열립니다. 길이 보였을 때 망설이지 말고 발걸음을 옮기세요.',
      '오늘은 찾아낸 방법대로 바로 움직이고, 미뤄 둔 이동이나 연락을 실행하세요.',
    ],
    [
      'Like a traveller finding the road, the way to where you were heading opens.',
      'The lost traveller finds the right road. A clear method appears for what was blocked, and the way opens smoothly as you go. When the road is in sight, don’t hesitate — take the step.',
      'Move right away along the method you’ve found today, and carry out the trip or call you’ve put off.',
    ],
    [
      '旅人が道を得るように、向かおうとしていた場所へようやく道が通じます。',
      '道に迷った旅人が正しい道に出会う卦です。詰まっていたことに明快な方法が見え、進む先が順調に開けていきます。道が見えたらためらわず、足を踏み出してください。',
      '今日は見つけた方法のとおりにすぐ動き、先延ばしにしていた移動や連絡を実行しましょう。',
    ],
  ),
  row(
    '344',
    '日照草露',
    'pyeong',
    ['해가 풀이슬을 비춘다', 'Sunlight on the morning dew', '日が草の露を照らす'],
    [
      '해가 풀 이슬을 비추듯, 잠깐 반짝이지만 오래가진 않아요.',
      '아침 해가 풀잎의 이슬을 반짝 비추는 괘예요. 순간적으로 빛나고 사람들의 주목을 받을 수 있지만, 이슬은 해가 오르면 사라지듯 오래가지는 않습니다. 잠시의 영광에 취하지 말고 실속을 챙기세요.',
      '오늘은 반짝이는 기회를 재미로 즐기되, 지킬 것과 챙길 것은 차분히 확인하세요.',
    ],
    [
      'Like sunlight on dewdrops, a brief shine that doesn’t last long.',
      'The morning sun glints on dew. You may shine for a moment and draw attention, but as dew vanishes when the sun climbs, it does not last. Don’t get drunk on a brief glory — take hold of what is solid.',
      'Enjoy the bright moment today, but calmly check what to keep and what to secure.',
    ],
    [
      '日が草の露を照らすように、一瞬輝くけれど長くは続きません。',
      '朝日が草葉の露をきらりと照らす卦です。一瞬輝いて注目を集めることはあっても、日が昇れば露が消えるように長続きはしません。一時の栄光に酔わず、実のあるものを手に入れてください。',
      '今日はきらめく機会を楽しみつつ、守るもの・確保するものを落ち着いて確かめてください。',
    ],
  ),
  row(
    '411',
    '父母得子',
    'daegil',
    ['부모가 아들을 얻는다', 'Parents gaining a son', '親が子を得る'],
    [
      '부모가 아들을 얻듯, 기다리던 기쁜 소식이 찾아와요.',
      '부모가 아들을 얻어 집안에 기쁨이 넘치는 괘예요. 오랫동안 바라던 일이나 가족의 경사가 생겨 마음이 든든해집니다. 기쁜 일은 가까운 사람들과 나누며 감사를 잊지 마세요.',
      '오늘은 기다리던 소식을 가족이나 가까운 사람에게 알리고 함께 기뻐하세요.',
    ],
    [
      'Like parents gaining a son, long-awaited joyful news arrives.',
      'Parents gain a son and the house overflows with joy. Something long hoped for comes to pass, or a family celebration lifts your heart. Share the good news with those close to you and don’t forget to give thanks.',
      'Share the news you’ve been waiting for with family or close ones today, and celebrate together.',
    ],
    [
      '親が子を得るように、待ちわびたうれしい知らせが届きます。',
      '親が子を得て家じゅうに喜びがあふれる卦です。長く望んでいたことが叶ったり、家族の慶事が起きたりして心が安まります。うれしいことは近い人と分かち合い、感謝を忘れないでください。',
      '今日は待っていた知らせを家族や近い人に伝え、一緒に喜んでください。',
    ],
  ),
  row(
    '412',
    '有功無賞',
    'sohyung',
    ['공은 있으나 상이 없다', 'Merit without reward', '功はあるが賞がない'],
    [
      '공은 있으나 상이 없듯, 애쓴 만큼 인정받지 못해 아쉬워요.',
      '수고는 많이 했는데 상이나 대가는 따르지 않는 괘예요. 열심히 한 일이 제대로 평가받지 못해 서운할 수 있으니, 기대를 조금 낮추고 스스로를 먼저 챙기세요. 지금 쌓은 공은 훗날 알아봐 줄 사람이 나타납니다.',
      '오늘은 서운함을 따지기보다, 내 수고를 스스로 인정하고 기록으로 남겨 두세요.',
    ],
    [
      'Like merit without reward, you put in the work but recognition lags behind.',
      'You have done much, yet the reward does not follow. It stings when hard work isn’t properly valued, so lower your expectations a little and take care of yourself first. The credit you build now will be seen by someone later.',
      'Instead of arguing the unfairness today, acknowledge your own effort and keep a record of it.',
    ],
    [
      '功はあるが賞がないように、苦労した分だけ認められず残念です。',
      '苦労はしたのに、賞や報酬がついてこない卦です。一生懸命やったことが正しく評価されず、悔しい思いをすることがあります。期待を少し下げ、まずは自分をいたわってください。いま積んだ功は、のちに分かってくれる人に届きます。',
      '今日は不満を問い詰めるより、自分の苦労を自分で認め、記録に残しておきましょう。',
    ],
  ),
  row(
    '413',
    '龍入深淵',
    'gil',
    ['용이 깊은 못에 들어간다', 'A dragon entering a deep pool', '龍が深い淵に入る'],
    [
      '용이 깊은 못에 든 듯, 조용히 깊어지며 힘을 기려요.',
      '용이 깊은 연못으로 들어가 몸을 낮추는 괘예요. 겉으로 드러나지는 않지만 안으로 힘을 쌓고 실력을 다지는 좋은 때입니다. 조용한 곳에서 숨을 고르며 다음 도약을 준비하세요.',
      '오늘은 드러내기보다 한 곳에 집중해 내공을 쌓고, 잠시 쉬어 가세요.',
    ],
    [
      'Like a dragon entering a deep pool, you grow deeper and gather strength quietly.',
      'The dragon goes down into a deep pool and lowers itself. Nothing shows outside, but it is a good time to store strength and deepen your skill within. Rest in a quiet place and prepare for the next rise.',
      'Focus on one thing and build your inner strength today rather than showing off, and take a short rest.',
    ],
    [
      '龍が深い淵に入るように、静かに深まり力を蓄えます。',
      '龍が深い淵へ入り身を低くする卦です。外には見えませんが、内に力をためて実力を磨くよい時期です。静かな場所で息を整え、次の飛躍に備えてください。',
      '今日は表に出すより一つのことに集中して内面を養い、しばらく休んでください。',
    ],
  ),
  row(
    '414',
    '盲人直門',
    'pyeong',
    ['소경이 곧바로 문에 들어간다', 'A blind person walking straight to the door', '目の見えない人がまっすぐ門に入る'],
    [
      '소경이 바로 문에 들 듯, 보이지 않아도 요행히 길을 찾아요.',
      '눈이 어두운 사람이 그래도 문을 바로 찾아 들어가는 괘예요. 앞이 잘 보이지 않아 불안하지만, 생각보다 운이 따라 뜻밖에 올바른 길로 듭니다. 다만 요행만 믿지 말고 주위의 안내를 귀담아들으세요.',
      '오늘은 혼자 판단하기보다 주변의 안내나 조언을 한 번 더 확인하세요.',
    ],
    [
      'Like a blind person walking straight to the door, you find the way even without seeing.',
      'A person with poor sight still finds the door straight ahead. Not seeing well makes you uneasy, yet luck follows and you land on the right path. Still, don’t rely on luck alone — listen to the guidance around you.',
      'Check the guidance or advice around you once more today rather than deciding alone.',
    ],
    [
      '目の見えない人がまっすぐ門に入るように、見えなくても幸運に道を見つけます。',
      '目の不自由な人が、それでもまっすぐ門を見つけて入る卦です。先が見えず不安でも、思ったより運に恵まれて、思いがけず正しい道に入ります。ただ、幸運だけを頼りにせず、周りの案内に耳を傾けてください。',
      '今日は一人で判断するより、周りの案内や助言をもう一度確かめてください。',
    ],
  ),
  row(
    '421',
    '暗中見火',
    'gil',
    ['어두움 속에서 불을 본다', 'Seeing fire in the dark', '暗闇の中で火を見る'],
    [
      '어둠 속에서 불을 보듯, 답답한 가운데 실마리가 번쩍 보여요.',
      '캄캄한 어둠 속에서 불빛을 발견하는 괘예요. 막막하던 상황에서 작은 희망이나 해결의 실마리가 보이니, 그 빛을 놓치지 말고 따라가세요. 작은 불이라도 어둠을 밝히기에는 충분합니다.',
      '오늘은 눈에 띈 작은 단서나 제안을 놓치지 말고 바로 확인해 보세요.',
    ],
    [
      'Like seeing fire in the dark, a bright clue appears in the middle of a gloomy patch.',
      'You spot a fire in the pitch dark. A small hope or thread of a solution shows up in a hopeless situation, so follow that light without losing it. Even a small flame is enough to light the dark.',
      'Don’t let the small clue or offer you notice today slip by — check it right away.',
    ],
    [
      '暗闇の中で火を見るように、行き詰まったなかで糸口がぱっと見えます。',
      '真っ暗な闇の中で火を見つける卦です。行き詰まった状況のなかで、小さな希望や解決の糸口が見えますので、その光を逃さず追ってください。小さな火でも闇を照らすには十分です。',
      '今日は目に留まった小さな手がかりや申し出を見逃さず、すぐ確かめてみてください。',
    ],
  ),
  row(
    '422',
    '人無手臂',
    'hyung',
    ['사람이 손과 팔이 없다', 'A person without arms', '人に腕がない'],
    [
      '사람이 손과 팔이 없듯, 하고 싶어도 일을 해낼 수단이 없어요.',
      '몸은 있지만 손과 팔이 없어 아무 일도 해낼 수 없는 괘예요. 의욕은 있어도 실제로 움직일 수단이나 도움이 없어 마음만 애태웁니다. 이럴 때는 혼자 버티지 말고 주위에 도움을 구하거나 때를 기다리세요.',
      '오늘은 무리하게 일을 밀어붙이지 말고, 도와줄 사람이나 필요한 수단을 구하세요.',
    ],
    [
      'Like a person without arms, you have the will but no means to carry it out.',
      'A body with no arms can do no work. You may want to act, yet without the means or help to move, only your heart frets. At such a time, don’t hold out alone — ask around for help or wait for the right moment.',
      'Don’t push the work today; ask for the help or the means you need.',
    ],
    [
      '人に腕がないように、したいと思っても成し遂げる手段がありません。',
      '体はあっても腕がなく、何もやり遂げられない卦です。やる気はあっても、実際に動く手段や助けがなく、心だけが焦れます。こういう時は一人で抱えず、周りに助けを求めるか、時を待ってください。',
      '今日は無理に仕事を押し進めず、助けてくれる人や必要な手段を探してください。',
    ],
  ),
  row(
    '423',
    '利見大人',
    'daegil',
    ['대인을 봄이 이롭다', 'It is good to meet a great person', '大人に会うのがよい'],
    [
      '대인을 봄이 이롭다 — 귀한 사람을 만나 길이 열려요.',
      '높은 사람이나 귀한 인연을 만나는 것이 이로운 괘예요. 혼자 해결하기 어려운 일을 믿을 만한 어른이나 스승의 도움으로 풀게 되니, 찾아가 조언을 청하세요. 다만 아부가 아니라 정직한 태도로 대해야 합니다.',
      '오늘은 존경하는 사람이나 경험 많은 어른께 찾아가 조언을 구해 보세요.',
    ],
    [
      'It is good to meet a great person — a valued connection opens the way.',
      'This sign favours meeting someone of standing or a precious connection. A hard problem gets solved with the help of a trusted elder or teacher, so go and ask for advice. Approach them with honesty, not flattery.',
      'Visit someone you respect, or an elder with experience, and ask for their advice today.',
    ],
    [
      '大人に会うのがよい — 貴い人に出会って道が開けます。',
      '高い立場の人や貴い縁に出会うのがよい卦です。一人で解くのが難しいことも、信頼できる年長者や師の助けで解けますので、訪ねて助言を求めてください。ただ、おべっかではなく誠実な態度で接することが大切です。',
      '今日は尊敬する人や経験のある年長者を訪ね、助言を求めてみてください。',
    ],
  ),
  row(
    '424',
    '角弓無弦',
    'sohyung',
    ['각궁에 시위가 없다', 'A horn bow without its string', '角弓に弦がない'],
    [
      '각궁에 시위가 없듯, 좋은 활도 줄이 빠져 제구실을 못 해요.',
      '좋은 활이 있지만 시위가 없어 쏠 수 없는 괘예요. 재주나 조건은 갖췄는데 결정적인 한 가지가 빠져 일이 멈춰 있습니다. 빠진 것이 무엇인지 찾아 채우면 활은 곧 제 힘을 냅니다.',
      '오늘은 시작하기 전에 빠진 조건 하나를 먼저 확인하고 준비하세요.',
    ],
    [
      'Like a fine bow without its string, one missing piece stops it working.',
      'A good bow with no string cannot shoot. You have the skill or the conditions, but one crucial thing is missing and things have stalled. Find the gap and fill it, and the bow will do its work.',
      'Before you start today, check the one missing condition and prepare it first.',
    ],
    [
      '角弓に弦がないように、よい弓も糸が抜けて役に立ちません。',
      'よい弓があっても弦がなく、放てない卦です。技や条件はそろっているのに、決定的な一つが欠けて物事が止まっています。欠けているものを見つけて埋めれば、弓はすぐに力を発揮します。',
      '今日は始める前に、欠けている条件を一つ確かめ、準備してください。',
    ],
  ),
  row(
    '431',
    '耳邊生風',
    'pyeong',
    ['귓가에 바람이 인다', 'Wind passing by the ear', '耳もとに風が立つ'],
    [
      '귓가에 바람이 인 듯, 소문과 바람결에 마음이 흔들려요.',
      '귓가를 스치는 바람처럼 소문이나 주변의 말이 들려와 마음이 어지러운 괘예요. 들은 이야기를 곧이곧대로 믿지 말고, 바람이 지나가듯 흘려보내세요. 흔들리지 않으면 해가 없습니다.',
      '오늘은 남의 말이나 소문에 바로 반응하지 말고, 하루 지나고 다시 판단하세요.',
    ],
    [
      'Like wind passing by the ear, rumour and passing talk sway your mind.',
      'Like a breeze brushing past your ear, gossip or others’ words reach you and stir your mind. Don’t take what you hear at face value — let it pass like the wind. If you stay steady, there is no harm.',
      'Don’t react right away to others’ words or rumours today; decide again after a day.',
    ],
    [
      '耳もとに風が立つように、うわさや風の便りに心が揺れます。',
      '耳元をかすめる風のように、うわさや周りのことばが聞こえてきて心が乱れる卦です。聞いた話をそのまま信じず、風が過ぎるように流してください。揺れなければ害はありません。',
      '今日は人のことばやうわさにすぐ反応せず、一日置いてからもう一度判断してください。',
    ],
  ),
  row(
    '432',
    '穉兒得寶',
    'daegil',
    ['어린아이가 보배를 얻는다', 'A child finding treasure', '幼い子が宝を得る'],
    [
      '어린아이가 보배를 얻듯, 순수한 마음이 귀한 것을 불러와요.',
      '어린아이가 귀한 보물을 얻는 괘예요. 욕심없이 순수하게 대하는 태도가 사람들의 마음을 열어 값진 기회와 재물을 불러옵니다. 어른답게 계산하기보다 아이처럼 솔직하게 해 보세요.',
      '오늘은 계산 없이 솔직하게 마음을 표현하고, 주위의 좋은 것을 즐기세요.',
    ],
    [
      'Like a child finding treasure, a pure heart draws precious things to you.',
      'A child finds a precious treasure. An uncalculating, innocent manner opens people’s hearts and brings valuable chances and gain. Rather than thinking like a grown-up, try being as straightforward as a child.',
      'Speak your heart plainly today without calculating, and enjoy the good things around you.',
    ],
    [
      '幼い子が宝を得るように、純粋な心が貴いものを引き寄せます。',
      '幼い子が貴重な宝を得る卦です。欲なく素直に接する態度が人の心を開き、値打ちある機会や富を引き寄せます。大人のように計算するより、子どものように素直にやってみてください。',
      '今日は損得なく素直に気持ちを表し、周りのよいものを楽しんでください。',
    ],
  ),
  row(
    '433',
    '得人還失',
    'sohyung',
    ['사람을 얻었다가 다시 잃는다', 'Gaining a person, then losing them again', '人を得たがまた失う'],
    [
      '사람을 얻었다가 다시 잃듯, 손에 쥔 인연이 흐를 수 있어요.',
      '애써 얻은 사람이나 기회를 다시 잃게 되는 괘예요. 좋은 인연을 만났다고 방심하면 소홀함에 멀어질 수 있으니, 얻은 뒤의 관리가 더 중요합니다. 마음을 계속 써야 오래갑니다.',
      '오늘은 소홀히 하던 가까운 관계에 연락하거나 감사 인사를 전해 보세요.',
    ],
    [
      'Like gaining a person then losing them again, a connection in hand can slip away.',
      'A person or chance you worked to gain may be lost again. Relaxing because a good connection has come can let neglect push it away, so tending it after is more important. Keep giving your care and it lasts.',
      'Reach out to a close relationship you have neglected today, or send a word of thanks.',
    ],
    [
      '人を得たがまた失うように、手にした縁が流れていきやすいときです。',
      '苦労して得た人や機会をまた失う卦です。よい縁に出会ったと安心すると、手抜きによって遠ざかることがありますので、得たあとの手入れがいっそう大切です。心をかけ続けてこそ長続きします。',
      '今日は疎かにしていた近い関係に連絡したり、感謝のことばを伝えてみてください。',
    ],
  ),
  row(
    '434',
    '亂而不吉',
    'hyung',
    ['어지럽고 또한 불길하다', 'Confused, and not auspicious', '乱れて、しかも吉ならず'],
    [
      '어지럽고 불길하니, 일이 뒤엉키면 한 발 물러서세요.',
      '여러 일이 뒤엉켜 어지럽고 길하지 않은 괘예요. 욕심내어 손을 대면 더 꼬일 수 있으니, 지금은 새 일을 벌이지 말고 복잡한 것을 단순하게 정리하세요. 흐트러진 마음을 가라앉히는 것이 먼저입니다.',
      '오늘은 새로운 결정을 미루고, 어지러운 일을 하나씩 정리하며 마음을 가라앉히세요.',
    ],
    [
      'Confused and not auspicious — when things tangle, take a step back.',
      'Many things tangle together and the sign is not favourable. Grabbing at them out of greed can knot them further, so don’t start anything new now — simplify what is complicated. Settling your scattered mind comes first.',
      'Postpone new decisions today, tidy the tangled matters one by one, and calm your mind.',
    ],
    [
      '乱れて吉ならず — 物事がもつれたら一歩下がりましょう。',
      'いくつものことが絡み合って乱れ、吉とはいえない卦です。欲張って手を出すとかえってこじれるので、いまは新しいことを始めず、複雑なものを単純に整理してください。散らかった心を落ち着かせることが先です。',
      '今日は新しい決断を先に延ばし、乱れたことを一つずつ片づけて心を落ち着けてください。',
    ],
  ),
  row(
    '441',
    '生事茫然',
    'sohyung',
    ['생긴 일이 망연하다', 'What happened is all unclear', '起こったことは茫洋とする'],
    [
      '생긴 일이 망연하듯, 일의 갈피를 못 잡고 막막해요.',
      '벌어진 일이 어디서부터 손대야 할지 망연한 괘예요. 사방이 막힌 듯 느껴지지만, 이럴수록 크게 벌이지 말고 가장 가까운 일 하나부터 정리하세요. 안개는 곧 걷히고 길이 드러납니다.',
      '오늘은 멀리 내다보기보다 눈앞의 일 하나만 정리하며 하루를 넘기세요.',
    ],
    [
      'Like an event lost in fog, you can’t find the thread and feel at a loss.',
      'What has happened feels too foggy to know where to begin. Every way may seem blocked, but the more so, the less you should expand — tidy just the nearest thing first. The mist clears soon and the road shows.',
      'Look no further than one task in front of you today, and let the day pass with that.',
    ],
    [
      '起こったことが茫洋とするように、糸口がつかめず途方に暮れます。',
      '起きたことがどこから手をつければよいか分からない卦です。四方ふさがったように感じても、こういうときほど大きく広げず、いちばん身近なこと一つから片づけてください。霧はやがて晴れ、道が見えてきます。',
      '今日は遠くを見るより、目の前の一つだけを整えて一日を過ごしてください。',
    ],
  ),
  row(
    '442',
    '魚呑釣鉤',
    'hyung',
    ['고기가 낚시바늘을 삼킨다', 'A fish swallowing the hook', '魚が釣り針を飲む'],
    [
      '고기가 낚시바늘을 삼키듯, 달콤한 미끼에 걸려들기 쉬워요.',
      '고기가 먹이인 줄 알고 낚싯바늘을 삼키는 괘예요. 당장 눈앞의 이득처럼 보이는 것이 함정일 수 있으니, 조건이 좋아 보이는 제안일수록 꼼꼼히 따져 보세요. 한 번 걸리면 빠져나오기 어렵습니다.',
      '오늘은 지나치게 좋은 조건의 제안은 거절하고, 서명이나 약속을 미루세요.',
    ],
    [
      'Like a fish swallowing the hook, a sweet bait is easy to fall for.',
      'The fish takes the bait and swallows the hook. What looks like an easy gain right now may be a trap, so the better the terms look, the more carefully you should check them. Once caught, it is hard to get free.',
      'Decline offers with terms that seem too good today, and postpone any signing or promise.',
    ],
    [
      '魚が釣り針を飲むように、甘い餌にかかりやすいときです。',
      '魚が餌だと思って釣り針を飲み込む卦です。目の前の得に見えるものが罠かもしれませんので、条件のよさそうな申し出ほどよく確かめてください。一度かかると抜け出すのが難しいです。',
      '今日は条件がよすぎる申し出は断り、署名や約束は先に延ばしてください。',
    ],
  ),
  row(
    '443',
    '飛鳥遇人',
    'gil',
    ['나는 새가 사람을 만난다', 'A flying bird meeting a person', '飛ぶ鳥が人に出会う'],
    [
      '나는 새가 사람을 만나듯, 사람을 통해 좋은 일이 생겨요.',
      '높이 날던 새가 사람을 만나 깃을 내려앉는 괘예요. 생각지 못한 사람과의 만남이 좋은 인연으로 이어지고, 도움을 받거나 기회를 얻습니다. 먼저 다가온 사람에게 반갑게 응하세요.',
      '오늘은 먼저 말을 걸어오는 사람이나 새로운 인연에 열린 마음으로 응하세요.',
    ],
    [
      'Like a flying bird meeting a person, someone brings you something good.',
      'A bird in flight meets a person and comes down to rest. An unexpected meeting turns into a good connection, and you receive help or a chance. Greet warmly the person who approaches you first.',
      'Welcome with an open heart the person who speaks to you first today, or a new connection.',
    ],
    [
      '飛ぶ鳥が人に出会うように、人を通じてよいことが起きます。',
      '高く飛ぶ鳥が人に出会って翼を休める卦です。思いがけない人との出会いがよい縁へと続き、助けを得たり機会をつかんだりできます。先に近づいてきた人に、にこやかに応じてください。',
      '今日は先に話しかけてくる人や新しい縁に、開いた心で応じてください。',
    ],
  ),
  row(
    '444',
    '哥哥得弟',
    'daegil',
    ['형이 아우를 얻는다', 'An elder brother gaining a younger brother', '兄が弟を得る'],
    [
      '형이 아우를 얻듯, 든든한 동료와 함께 기쁨이 배가 돼요.',
      '형이 아우를 얻어 서로 의지하는 괘예요. 좋은 동료나 협력자를 만나 혼자서는 못 이룰 일을 함께 해내고, 그 기쁨이 두 배가 됩니다. 힘을 합치면 큰일도 이룰 수 있으니 곁을 살펴보세요.',
      '오늘은 혼자 하려던 일에 동료나 가족을 함께 끌어들여 보세요.',
    ],
    [
      'Like an elder brother gaining a younger brother, a dependable partner doubles your joy.',
      'An elder brother gains a younger brother and they lean on each other. With a good colleague or partner you accomplish what you could not alone, and the joy doubles. Together you can carry big things, so look to the people beside you.',
      'Bring a colleague or family member into the task you were doing alone today.',
    ],
    [
      '兄が弟を得るように、頼もしい仲間と喜びが二倍になります。',
      '兄が弟を得て互いに頼り合う卦です。よい仲間や協力者に出会い、一人では成し得ないことを一緒にやり遂げ、喜びはいっそう大きくなります。力を合わせれば大きなこともできますので、身近な人を見てみてください。',
      '今日は一人でやろうとしていたことに、仲間や家族を誘ってみてください。',
    ],
  ),
];

export const YUT_GUA: Record<string, YutGua> = Object.fromEntries(ROWS.map((r) => [r.code, r]));

export function getYutGua(code: string): YutGua | undefined {
  return YUT_GUA[code];
}

export function gradeLabel(grade: YutGrade, lang: Lang): string {
  return YUT_GRADES[grade][lang];
}

export function yutResultLabel(key: YutResultKey, lang: Lang): string {
  const r = YUT_RESULTS.find((x) => x.key === key);
  if (!r) return key;
  return r[lang];
}

/** The three places of a code, e.g. '314' → [3, 1, 4]. */
export function yutCodeDigits(code: string): [YutValue, YutValue, YutValue] {
  const d = [Number(code[0]), Number(code[1]), Number(code[2])] as [YutValue, YutValue, YutValue];
  return d;
}

/** True when every language of every sign is present (used by tests and data checks). */
export function yutGuaIsComplete(g: YutGua): boolean {
  return LANGS.every(
    (l) =>
      g.name[l].trim().length > 0 &&
      g.copy[l].oneLine.trim().length > 0 &&
      g.copy[l].body.trim().length > 0 &&
      g.copy[l].advice.trim().length > 0,
  );
}
