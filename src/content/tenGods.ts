import type { Lang, TenGodKey } from '../engine/types';

export interface TenGodCopy {
  name: string;
  hanja: string;
  roman: string;
  line: string;
}

export const TEN_GOD_CONTENT: Record<TenGodKey, Record<Lang, TenGodCopy>> = {
  bigyeon: {
    ko: { name: '비견', hanja: '比肩', roman: 'Bi-gyeon', line: '나와 같은 기운을 나란히 세운 자리. 자립심, 자기주장, 동료와의 선의의 경쟁으로 나타나요.' },
    en: { name: 'Friend', hanja: '比肩', roman: 'Bi-gyeon', line: 'A peer with the same energy as you — independence, self-assertion, and a healthy rivalry with equals.' },
    ja: { name: '比肩', hanja: '比肩', roman: 'ひけん', line: '自分と同じ気を並べて立てる星。自立心、自己主張、仲間との健全な競い合いとして現れます。' },
  },
  geopjae: {
    ko: { name: '겁재', hanja: '劫財', roman: 'Geop-jae', line: '과감하게 판을 흔드는 기운. 승부욕과 추진력이 강하지만, 지출과 욕심을 조심해야 해요.' },
    en: { name: 'Rival', hanja: '劫財', roman: 'Geop-jae', line: 'A bold energy that shakes the table — strong drive and appetite for the win, with a caution around spending and wanting too much.' },
    ja: { name: '劫財', hanja: '劫財', roman: 'ごうざい', line: '大胆に場を動かす気。勝負心と推進力が強いぶん、出費と欲張りには気をつけたい星です。' },
  },
  siksin: {
    ko: { name: '식신', hanja: '食神', roman: 'Sik-shin', line: '편안하게 흘러나오는 재능과 표현. 먹고 즐기고 만들어 내는 데서 기운이 살아나요.' },
    en: { name: 'Eating God', hanja: '食神', roman: 'Sik-shin', line: 'Talent and expression that flow out easily — energy comes alive through making, tasting and enjoying.' },
    ja: { name: '食神', hanja: '食神', roman: 'しょくじん', line: 'おだやかにあふれ出る才能と表現。食べること、楽しむこと、何かを作ることで力がわきます。' },
  },
  sanggwan: {
    ko: { name: '상관', hanja: '傷官', roman: 'Sang-gwan', line: '날카로운 표현과 창의성. 틀을 깨는 말솜씨가 있지만, 말이 앞서지 않게 다듬어야 해요.' },
    en: { name: 'Hurting Officer', hanja: '傷官', roman: 'Sang-gwan', line: 'Sharp expression and originality — a gift for saying what breaks the frame, best kept from running ahead of you.' },
    ja: { name: '傷官', hanja: '傷官', roman: 'しょうかん', line: '鋭い表現と独創性。枠を破る言葉の才があるぶん、口が先に走らないよう整えたい星です。' },
  },
  pyeonjae: {
    ko: { name: '편재', hanja: '偏財', roman: 'Pyeon-jae', line: '넓게 흐르는 기회와 사람을 다루는 감각. 큰돈을 다루는 재주가 있으나 씀씀이가 커지기 쉬워요.' },
    en: { name: 'Indirect Wealth', hanja: '偏財', roman: 'Pyeon-jae', line: 'A feel for opportunity and people across a wide field — good with big money, though spending swells easily.' },
    ja: { name: '偏財', hanja: '偏財', roman: 'へんざい', line: '広く流れる機会と、人を扱う感覚。大きなお金を動かす才がありますが、使い方も大きくなりやすいです。' },
  },
  jeongjae: {
    ko: { name: '정재', hanja: '正財', roman: 'Jeong-jae', line: '꾸준히 벌고 지키는 힘. 현실 감각과 성실함으로 신뢰를 쌓아요.' },
    en: { name: 'Direct Wealth', hanja: '正財', roman: 'Jeong-jae', line: 'The power to earn steadily and keep it — trust built through realism and consistency.' },
    ja: { name: '正財', hanja: '正財', roman: 'せいざい', line: 'こつこつ稼いで守る力。現実感覚と誠実さで信頼を積み上げます。' },
  },
  pyeongwan: {
    ko: { name: '편관', hanja: '偏官', roman: 'Pyeon-gwan', line: '압박을 이겨내며 단련되는 기운. 승부처에서 강하고, 남다른 권위를 가져요.' },
    en: { name: 'Seven Killings', hanja: '偏官', roman: 'Pyeon-gwan', line: 'Energy forged under pressure — strong in a contest, carrying an authority of its own.' },
    ja: { name: '偏官', hanja: '偏官', roman: 'へんかん', line: '圧を受けて鍛えられる気。勝負どころで強く、人とは違う威厳を持ちます。' },
  },
  jeonggwan: {
    ko: { name: '정관', hanja: '正官', roman: 'Jeong-gwan', line: '질서와 책임, 공적인 신뢰. 맡은 자리에서 바르게 서는 힘이에요.' },
    en: { name: 'Direct Officer', hanja: '正官', roman: 'Jeong-gwan', line: 'Order, responsibility and public trust — the strength to stand upright in the role you hold.' },
    ja: { name: '正官', hanja: '正官', roman: 'せいかん', line: '秩序と責任、公的な信頼。任された場所に正しく立つ力です。' },
  },
  pyeonin: {
    ko: { name: '편인', hanja: '偏印', roman: 'Pyeon-in', line: '남다른 배움과 직관. 정해진 길보다 옆길에서 답을 찾는 재주가 있어요.' },
    en: { name: 'Indirect Resource', hanja: '偏印', roman: 'Pyeon-in', line: 'Unusual learning and intuition — a knack for finding answers on the side path.' },
    ja: { name: '偏印', hanja: '偏印', roman: 'へんいん', line: '人とは違う学びと直感。決まった道より、横道に答えを見つける才があります。' },
  },
  jeongin: {
    ko: { name: '정인', hanja: '正印', roman: 'Jeong-in', line: '나를 지켜 주는 배움과 지원. 자격과 안정, 차분한 성장을 뜻해요.' },
    en: { name: 'Direct Resource', hanja: '正印', roman: 'Jeong-in', line: 'Learning and support that hold you up — credentials, calm growth and quiet protection.' },
    ja: { name: '正印', hanja: '正印', roman: 'せいいん', line: '自分を支える学びと後ろ盾。資格、安定、落ち着いた成長を表します。' },
  },
};
