import type { Lang } from '../engine/types';

export interface DayPillarCopy {
  name: string;
  line: string;
}

/** 60 day-pillar characters, keyed by the two-character Korean pillar (e.g. 경오). */
export const DAY_PILLAR_CONTENT: Record<string, Record<Lang, DayPillarCopy>> = {
  갑자: {
    ko: { name: '물 위의 큰 나무', line: '씨앗이 물을 만나 싹을 틔우는 시작형. 머리가 빠르고, 한번 마음먹으면 바로 움직여요.' },
    en: { name: 'Tree over Water', line: 'A seed that meets water — quick-minded and moving the moment the idea lands.' },
    ja: { name: '水の上の大きな木', line: '水を得た種が芽吹く始まり型。頭の回転が速く、決めたらすぐ動きます。' },
  },
  을축: {
    ko: { name: '겨울 밭의 새싹', line: '추운 땅에서 꿋꿋이 뿌리내리는 인내형. 늦게 피지만 오래가요.' },
    en: { name: 'Sprout in Winter Soil', line: 'Patient and rooted; blooms late and lasts long.' },
    ja: { name: '冬の畑の若芽', line: '寒い土にしっかり根を張る忍耐型。咲くのは遅いですが、長く続きます。' },
  },
  병인: {
    ko: { name: '아침 해를 맞은 숲', line: '기운이 맑고 앞장서는 개척형. 밝은 리더십으로 사람을 모아요.' },
    en: { name: 'Sunrise over the Forest', line: 'Bright, forward-leading energy that gathers people without trying.' },
    ja: { name: '朝陽を浴びた森', line: '気が清く、先頭に立つ開拓型。明るいリーダーシップで人を集めます。' },
  },
  정묘: {
    ko: { name: '봄밤의 촛불', line: '부드럽고 섬세하게 사람의 마음을 녹이는 감성형.' },
    en: { name: 'Candle in a Spring Night', line: 'A tender observer who warms hearts without making a sound.' },
    ja: { name: '春の夜のろうそく', line: 'やわらかく細やかに、人の心を溶かす感性型。' },
  },
  무진: {
    ko: { name: '구름 걷힌 큰 산', line: '묵묵히 품고, 필요할 때 크게 움직이는 중심형.' },
    en: { name: 'Mountain in the Clearing Mist', line: 'Quietly containing; moves big when it matters.' },
    ja: { name: '雲の晴れた大山', line: '黙って包み、いざというときに大きく動く中心型。' },
  },
  기사: {
    ko: { name: '따뜻한 화산 토양', line: '겉은 온순하지만 안에 뜨거운 열정과 추진력이 있는 실용형.' },
    en: { name: 'Warm Garden Soil', line: 'Gentle on the surface, quietly practical and smoldering inside.' },
    ja: { name: '温かな火山の土', line: '見た目はおだやか、内に熱い情熱と推進力を秘めた実用型。' },
  },
  경오: {
    ko: { name: '한낮의 칼날', line: '결단이 빠르고 정의감이 강한 행동형. 불 같은 추진력이 있어요.' },
    en: { name: 'Blade at Noon', line: 'Fast decisions, a strong sense of justice, and fire behind the action.' },
    ja: { name: '真昼の刃', line: '決断が速く正義感が強い行動型。火のような勢いがあります。' },
  },
  신미: {
    ko: { name: '흙 속의 보석', line: '조용히 다듬어지며 자기만의 품위를 만들어 가는 완성형.' },
    en: { name: 'Gem in the Soil', line: 'Quietly refined; polishes its own standard over time.' },
    ja: { name: '土の中の宝石', line: '静かに磨かれながら、自分だけの品位を築いていく完成型。' },
  },
  임신: {
    ko: { name: '바위를 만난 큰 물', line: '영리하고 유연하며, 판세를 읽고 빠르게 적응하는 지혜형.' },
    en: { name: 'River over Rock', line: 'Quick-witted and fluid, reading the field and adapting fast.' },
    ja: { name: '岩にぶつかる大きな水', line: '聡明で柔軟、形勢を読んで素早く適応する知恵型。' },
  },
  계유: {
    ko: { name: '가을비에 씻긴 거울', line: '직관이 맑고 미적 감각이 예리한 섬세형.' },
    en: { name: 'Rain-Washed Mirror', line: 'Clear intuition and a sharp eye for beauty and detail.' },
    ja: { name: '秋の雨に洗われた鏡', line: '直感が澄み、美しいものへの目が鋭い繊細型。' },
  },
  갑술: {
    ko: { name: '언덕 위의 나무', line: '기준이 분명하고 책임을 오래 지고 가는 신뢰형.' },
    en: { name: 'Tree on the Hill', line: 'Clear principles and a long memory for responsibility.' },
    ja: { name: '丘の上の木', line: '基準がはっきりしていて、責任を長く背負う信頼型。' },
  },
  을해: {
    ko: { name: '물가의 버드나무', line: '생각이 많고 섬세하며, 낭만과 적응력을 함께 가진 사람.' },
    en: { name: 'Willow by the Water', line: 'Reflective and delicate, with equal parts romance and adaptability.' },
    ja: { name: '水辺の柳', line: '考えが多く繊細で、ロマンと適応力を併せ持つ人。' },
  },
  병자: {
    ko: { name: '겨울 바다의 해', line: '겉은 밝고 안은 깊은 이중 결. 생각이 넓고 표현이 솔직해요.' },
    en: { name: 'Sun on Winter Water', line: 'Bright outside and deep within; broad-minded and plain-spoken.' },
    ja: { name: '冬の海の太陽', line: '外は明るく内は深い二重の質。視野が広く、物言いが率直です。' },
  },
  정축: {
    ko: { name: '겨울 밤의 등불', line: '묵묵한 인내 뒤에 따뜻한 마음을 품은 성실형.' },
    en: { name: 'Lamp in Winter', line: 'Quiet endurance wrapped around a steady, warm heart.' },
    ja: { name: '冬の夜の灯', line: '黙した忍耐の奥に、温かい心を抱えた誠実型。' },
  },
  무인: {
    ko: { name: '봄 산', line: '기운이 크고 책임감이 강한 대장형. 남을 품고 앞장서요.' },
    en: { name: 'Spring Mountain', line: 'Big-spirited and responsible; steps up to lead and shelter.' },
    ja: { name: '春の山', line: '気が大きく責任感の強い大将型。人を包んで先頭に立ちます。' },
  },
  기묘: {
    ko: { name: '봄 들판의 꽃밭', line: '온화하고 배려 깊으며, 사람들의 기분을 먼저 살피는 돌봄형.' },
    en: { name: 'Spring Meadow', line: 'Kind and attentive — the one who notices how everyone feels.' },
    ja: { name: '春の野の花畑', line: 'おだやかで思いやり深く、みんなの気分を先にうかがう世話型。' },
  },
  경진: {
    ko: { name: '용이 오른 쇠', line: '큰 뜻과 추진력을 가졌고, 강한 자리에서도 중심을 잃지 않는 사람.' },
    en: { name: 'Steel in the Dragon’s Keep', line: 'Large ambition with the mettle to hold its centre.' },
    ja: { name: '龍の昇った鉄', line: '大きな志と推進力を持ち、強い場でも軸を失わない人。' },
  },
  신사: {
    ko: { name: '불에 담금질한 보석', line: '부드러운 겉과 단단한 속. 자존심과 실력이 함께 단단해져요.' },
    en: { name: 'Tempered Gem', line: 'A soft surface and a hard core — pride and skill hardened together.' },
    ja: { name: '火で焼き入れした宝石', line: 'やわらかな外見と固い芯。誇りと実力が一緒に強くなります。' },
  },
  임오: {
    ko: { name: '한낮의 큰 강', line: '열정과 지혜가 함께 흐르는 활동형. 추진력이 좋고 여유도 있어요.' },
    en: { name: 'River at Noon', line: 'Passion and insight in one current — driven yet unhurried.' },
    ja: { name: '真昼の大河', line: '情熱と知恵が同じ流れに乗る活動型。勢いがあり、余裕もあります。' },
  },
  계미: {
    ko: { name: '여름 흙을 적시는 비', line: '조용히 스며들어 사람을 돌보고, 꼼꼼하게 마무리하는 성실형.' },
    en: { name: 'Summer Rain', line: 'Soaks in quietly, cares deeply, and finishes with care.' },
    ja: { name: '夏の土を湿らす雨', line: '静かにしみ込んで人を気づかい、丁寧に仕上げる誠実型。' },
  },
  갑신: {
    ko: { name: '가을 산의 나무', line: '결단력과 행동력이 좋고, 맡은 일은 끝을 보는 추진형.' },
    en: { name: 'Tree on Autumn Rock', line: 'Decisive and hands-on; sees things through to the end.' },
    ja: { name: '秋の山の木', line: '決断力と行動力があり、任された仕事は最後まで見届ける推進型。' },
  },
  을유: {
    ko: { name: '가을 들의 풀꽃', line: '미적 감각이 좋고 도량이 넓어, 부드럽게 자리를 지키는 사람.' },
    en: { name: 'Autumn Flower', line: 'Aesthetic and generous, holding its ground with grace.' },
    ja: { name: '秋の野の花', line: '美しいものを見る目がよく、度量が広くて、やわらかく居場所を守る人。' },
  },
  병술: {
    ko: { name: '석양의 붉은 해', line: '의리가 있고 열정적이며, 사람을 오래 기억하는 따뜻한 행동형.' },
    en: { name: 'Sunset Fire', line: 'Passionate and loyal, with a warm memory for people.' },
    ja: { name: '夕焼けの赤い太陽', line: '義理堅く情熱的で、人を長く覚えている温かな行動型。' },
  },
  정해: {
    ko: { name: '달빛 아래 촛불', line: '상상력과 직관이 풍부하고 마음이 깊은 예술형.' },
    en: { name: 'Moonlit Candle', line: 'Deep-feeling and imaginative, with a quiet artistic current.' },
    ja: { name: '月明かりの下のろうそく', line: '想像力と直感が豊かで、心の深い芸術型。' },
  },
  무자: {
    ko: { name: '겨울 산 아래 샘', line: '겉은 단단하고 속은 맑은 지혜형. 큰 일을 묵묵히 해내요.' },
    en: { name: 'Spring Beneath Winter Mountain', line: 'Solid outside, clear within — quietly accomplishes big things.' },
    ja: { name: '冬の山のふもとの泉', line: '外は固く内は清い知恵型。大きな仕事を黙って成し遂げます。' },
  },
  기축: {
    ko: { name: '겨울 논밭', line: '성실하고 현실 감각이 뛰어나며, 오래 참아내는 힘이 있어요.' },
    en: { name: 'Winter Paddy', line: 'Steady and grounded, with a deep capacity to endure.' },
    ja: { name: '冬の田んぼ', line: '誠実で現実感覚にすぐれ、長く耐え抜く力があります。' },
  },
  경인: {
    ko: { name: '숲을 베어낸 도끼', line: '기개가 있고 결단이 빠르며, 새로운 길을 여는 개척형.' },
    en: { name: 'Blade in the Forest', line: 'Bold and quick to decide; a path-opener at heart.' },
    ja: { name: '森を切り開く斧', line: '気概があり決断が速い、新しい道を開く開拓型。' },
  },
  신묘: {
    ko: { name: '봄빛을 받은 보석', line: '세심하고 감각적이며, 사람의 마음을 고운 말로 다듬는 사람.' },
    en: { name: 'Gem in Spring Light', line: 'Fine-sensing and careful with words that polish other people’s moods.' },
    ja: { name: '春の光を浴びた宝石', line: '細やかで感覚的、やわらかな言葉で人の心を整える人。' },
  },
  임진: {
    ko: { name: '용을 품은 바다', line: '스케일이 크고 리더십이 있으며, 판세를 읽는 안목이 있어요.' },
    en: { name: 'Ocean of the Dragon', line: 'Large-scale, natural leadership, and an eye for the larger tide.' },
    ja: { name: '龍を抱く海', line: 'スケールが大きくリーダーシップがあり、形勢を読む目があります。' },
  },
  계사: {
    ko: { name: '봄볕에 김이 오르는 샘', line: '영리하고 재치 있으며, 분위기를 읽어 재빨리 움직이는 사람.' },
    en: { name: 'Steaming Spring', line: 'Witty and quick, reading the room and moving at the right moment.' },
    ja: { name: '春の陽に湯気の立つ泉', line: '聡明で機知に富み、場の空気を読んで素早く動く人。' },
  },
  갑오: {
    ko: { name: '여름 산 위의 큰 나무', line: '열정이 뻗어 나가는 표현형. 꿈이 크고, 사람 앞에 서는 일이 많아요.' },
    en: { name: 'Tree in Summer Sun', line: 'Expansive and expressive — big dreams meant for the front of the room.' },
    ja: { name: '夏の山の上の大きな木', line: '情熱が伸びやかに外へ出る表現型。夢が大きく、人前に立つことが多いです。' },
  },
  을미: {
    ko: { name: '여름 끝의 넝쿨', line: '부드럽고 인내심이 강하며, 자기 자리를 묵묵히 지키는 사람.' },
    en: { name: 'Vine at Summer’s End', line: 'Gentle and patient, holding its place quietly.' },
    ja: { name: '夏の終わりのつる草', line: 'やわらかく忍耐強く、自分の場所を黙って守る人。' },
  },
  병신: {
    ko: { name: '가을 하늘의 해', line: '재치와 활동력이 넘치고, 새로운 것을 빠르게 배우는 사람.' },
    en: { name: 'Sun in Autumn Sky', line: 'Witty and kinetic, learning new things fast.' },
    ja: { name: '秋の空の太陽', line: '機知と行動力にあふれ、新しいことを素早く覚える人。' },
  },
  정유: {
    ko: { name: '가을 밤의 촛불', line: '예리한 관찰과 미적 감각을 가진 세련된 완성형.' },
    en: { name: 'Candle in Autumn Night', line: 'A refined finisher with a keen eye and taste.' },
    ja: { name: '秋の夜のろうそく', line: '鋭い観察と美意識を持つ、洗練された完成型。' },
  },
  무술: {
    ko: { name: '가을 산', line: '단단한 신념과 책임감을 가진 수호형. 말보다 행동으로 보여줘요.' },
    en: { name: 'Autumn Mountain', line: 'Firm conviction and a guard’s sense of duty — shown by deeds.' },
    ja: { name: '秋の山', line: '固い信念と責任感を持つ守りの型。口より行動で示します。' },
  },
  기해: {
    ko: { name: '저녁 들판의 흙', line: '넓게 품고 깊이 생각하는 사색형. 사람을 편하게 만드는 사람.' },
    en: { name: 'Evening Field', line: 'Wide-hearted and reflective — someone people feel at ease around.' },
    ja: { name: '夕暮れの野の土', line: '広く包み深く考える思索型。人を安心させる人です。' },
  },
  경자: {
    ko: { name: '겨울 쇠의 물', line: '냉철하고 계산이 빠르며, 어려운 문제를 정면으로 푸는 사람.' },
    en: { name: 'Winter Steel', line: 'Cool-headed and quick; meets hard problems head-on.' },
    ja: { name: '冬の鉄の水', line: '冷静で計算が速く、難しい問題に正面から向き合う人。' },
  },
  신축: {
    ko: { name: '겨울 흙 속 보석', line: '까다로울 만큼 섬세하지만, 한번 마음 주면 깊은 사람.' },
    en: { name: 'Gem in Winter Earth', line: 'Exacting in detail, but deeply devoted once committed.' },
    ja: { name: '冬の土の中の宝石', line: 'うるさいほど繊細ですが、一度心を許すと深い人。' },
  },
  임인: {
    ko: { name: '봄으로 흐르는 큰 강', line: '기운이 활발하고 낙천적이며, 주변을 즐겁게 하는 사람.' },
    en: { name: 'River into Spring', line: 'Lively and optimistic, brightening whatever room it flows into.' },
    ja: { name: '春へ流れる大河', line: '気が活発で楽天的、周りを明るくする人。' },
  },
  계묘: {
    ko: { name: '봄비에 자란 새싹', line: '상상력이 풍부하고 정이 많으며, 조용히 성장하는 사람.' },
    en: { name: 'Rain-Fed Sprout', line: 'Imaginative and fond of people; grows quietly and steadily.' },
    ja: { name: '春の雨に育った若芽', line: '想像力豊かで情が深く、静かに育っていく人。' },
  },
  갑진: {
    ko: { name: '용이 머문 큰 나무', line: '포부가 크고 배려가 깊으며, 사람을 키우는 리더형.' },
    en: { name: 'Tree of the Dragon', line: 'Ambitious and generous — a leader who grows other people.' },
    ja: { name: '龍がとどまる大きな木', line: '抱負が大きく思いやり深い、人を育てるリーダー型。' },
  },
  을사: {
    ko: { name: '봄볕의 넝쿨', line: '표현이 부드럽고 재주가 많으며, 분위기를 유연하게 바꾸는 사람.' },
    en: { name: 'Vine in Spring Light', line: 'Gentle in expression, many talents, and nimble with atmosphere.' },
    ja: { name: '春の陽のつる草', line: '表現がやわらかく才気があり、場の空気をしなやかに変える人。' },
  },
  병오: {
    ko: { name: '정오의 태양', line: '가장 뜨거운 에너지. 열정과 존재감이 넘쳐요.' },
    en: { name: 'Noon Sun', line: 'The hottest energy there is — full of passion and sheer presence.' },
    ja: { name: '正午の太陽', line: 'いちばん熱いエネルギー。情熱と存在感があふれます。' },
  },
  정미: {
    ko: { name: '여름 저녁의 등불', line: '따뜻하고 세심하며, 드러내지 않아도 깊이 챙기는 사람.' },
    en: { name: 'Summer Evening Lamp', line: 'Warm and attentive, caring deeply without needing to show it.' },
    ja: { name: '夏の夕暮れの灯', line: '温かく細やかで、表に出さなくても深く気にかける人。' },
  },
  무신: {
    ko: { name: '가을 산', line: '실행력과 현실 감각이 좋고, 기반을 단단히 세우는 사람.' },
    en: { name: 'Autumn Mountain Rock', line: 'Practical and sure-footed; builds on solid ground.' },
    ja: { name: '秋の山の岩', line: '実行力と現実感覚がよく、土台を固く築く人。' },
  },
  기유: {
    ko: { name: '가을 들판의 흙', line: '꼼꼼하고 감각적이며, 맡은 일을 곱게 마무리하는 사람.' },
    en: { name: 'Autumn Field', line: 'Meticulous and tasteful; finishes what is given with care.' },
    ja: { name: '秋の野の土', line: '丁寧で感覚的、任された仕事をきれいに仕上げる人。' },
  },
  경술: {
    ko: { name: '가을 칼날', line: '결단이 정확하고 정의감이 강한 신의형. 한번 한 말은 지켜요.' },
    en: { name: 'Autumn Blade', line: 'Exact in decision, strong in fairness — keeps their word.' },
    ja: { name: '秋の刃', line: '決断が正確で正義感が強い信義型。一度言ったことは守ります。' },
  },
  신해: {
    ko: { name: '가을비 내린 보석', line: '머리가 맑고 감수성이 깊으며, 표현이 세련된 사람.' },
    en: { name: 'Rain-Washed Gem', line: 'Clear-headed and sensitive, with refined expression.' },
    ja: { name: '秋の雨に濡れた宝石', line: '頭が澄み感受性が深く、表現が洗練された人。' },
  },
  임자: {
    ko: { name: '겨울의 큰 물', line: '지혜가 깊고 생각이 넓으며, 흐름을 읽는 전략형.' },
    en: { name: 'Winter Waters', line: 'Deep wisdom and broad thought — a strategist who reads the current.' },
    ja: { name: '冬の大きな水', line: '知恵が深く視野が広い、流れを読む戦略型。' },
  },
  계축: {
    ko: { name: '겨울 얼음 아래 샘', line: '조용하지만 속에 흐르는 힘이 있고, 끈기가 강한 사람.' },
    en: { name: 'Spring Under Ice', line: 'Quiet on the surface, persistent underneath.' },
    ja: { name: '冬の氷の下の泉', line: '静かでも内に流れる力があり、粘り強い人。' },
  },
  갑인: {
    ko: { name: '봄날의 큰 나무', line: '기운이 맑고 곧으며, 스스로 길을 여는 당당한 사람.' },
    en: { name: 'Spring Tree', line: 'Clear, upright energy that opens its own road.' },
    ja: { name: '春の日の大きな木', line: '気が清く真っすぐで、自分で道を開く堂々とした人。' },
  },
  을묘: {
    ko: { name: '봄날의 풀꽃', line: '온화하고 성실하며, 사람들에게 편안함을 주는 사람.' },
    en: { name: 'Spring Bloom', line: 'Gentle and steady — the kind of presence people relax around.' },
    ja: { name: '春の日の野の花', line: 'おだやかで誠実、人をくつろがせる人。' },
  },
  병진: {
    ko: { name: '구름 사이 해', line: '밝고 긍정적이며, 큰 무대에서 힘을 내는 사람.' },
    en: { name: 'Sun Through Clouds', line: 'Bright and optimistic; comes alive on the big stage.' },
    ja: { name: '雲の間の太陽', line: '明るく前向きで、大きな舞台で力を発揮する人。' },
  },
  정사: {
    ko: { name: '한낮 직전의 햇살', line: '열정적이고 재치 있으며, 사람의 마음을 읽는 데 빠른 사람.' },
    en: { name: 'Late Morning Sun', line: 'Passionate and quick-witted, fast to read what people feel.' },
    ja: { name: '昼直前の陽ざし', line: '情熱的で機知に富み、人の心を読むのが速い人。' },
  },
  무오: {
    ko: { name: '한낮의 산', line: '존재감이 크고 추진력이 강한 리더형. 한번 정하면 밀고 가요.' },
    en: { name: 'Mountain at Noon', line: 'Commanding presence and strong drive — once set, unstoppable.' },
    ja: { name: '真昼の山', line: '存在感が大きく推進力の強いリーダー型。決めたら押し通します。' },
  },
  기미: {
    ko: { name: '여름 끝의 밭', line: '성실하고 정이 많으며, 묵묵히 사람을 돌보는 돌봄형.' },
    en: { name: 'Late Summer Field', line: 'Earnest and affectionate — the quiet caretaker.' },
    ja: { name: '夏の終わりの畑', line: '誠実で情が深く、黙って人を世話する世話型。' },
  },
  경신: {
    ko: { name: '가을의 강철', line: '강단 있고 실행이 빠르며, 옳다고 믿는 것은 끝까지 가요.' },
    en: { name: 'Autumn Steel', line: 'Strong-willed and quick to act; goes all the way for what is right.' },
    ja: { name: '秋の鋼', line: '意思が強く実行が速く、正しいと信じたことは最後まで貫きます。' },
  },
  신유: {
    ko: { name: '가을 보석', line: '미적 감각이 뛰어나고 결단이 깔끔한 세련된 사람.' },
    en: { name: 'Autumn Jewel', line: 'Refined and decisive, with an unmistakable eye for beauty.' },
    ja: { name: '秋の宝石', line: '美しいものを見る目がすぐれ、決断がきっぱりした洗練された人。' },
  },
  임술: {
    ko: { name: '가을 산의 큰 물', line: '포용력이 크고 책임감이 강하며, 사람을 품는 지도자형.' },
    en: { name: 'River by Autumn Hill', line: 'Broad-hearted and responsible — a natural holder of people.' },
    ja: { name: '秋の山の大きな水', line: '包容力が大きく責任感が強い、人を包むリーダー型。' },
  },
  계해: {
    ko: { name: '겨울 바다의 비', line: '상상력과 지혜가 깊고, 사람을 조용히 품는 사람.' },
    en: { name: 'Winter Sea Rain', line: 'Deep imagination and wisdom; holds people quietly.' },
    ja: { name: '冬の海の雨', line: '想像力と知恵が深く、人を静かに包む人。' },
  },
};
