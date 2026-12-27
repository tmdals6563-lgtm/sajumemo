import type { Lang } from '../engine/types';

export interface DayMasterCopy {
  /** Image name, e.g. "The Tall Tree" */
  title: string;
  /** One-line epithet. */
  epithet: string;
  /** Two short editorial paragraphs. */
  body: [string, string];
  keywords: [string, string, string];
  strengths: [string, string, string];
  watch: [string, string];
}

/** Keyed by the Korean stem character (갑 · 을 · 병 …). */
export const DAY_MASTER_CONTENT: Record<string, Record<Lang, DayMasterCopy>> = {
  갑: {
    ko: {
      title: '큰 나무',
      epithet: '곧게 자라는 숲의 기둥',
      body: [
        '갑목은 겨울을 버티고 가장 먼저 하늘을 향해 올라가는 나무예요. 방향이 한번 정해지면 옆을 돌아보지 않고 위로 자라죠. 새 일을 시작할 때, 아무도 가 보지 않은 길을 먼저 열 때 힘이 나는 사람이에요.',
        '다만 곧음이 지나치면 부러지기 쉬워요. 내 기준을 남에게 그대로 요구하지 않으려는 한 박자, 그리고 가끔은 숙여서 바람을 통과하는 유연함이 이 나무를 오래 살게 해요.',
      ],
      keywords: ['방향', '시작', '원칙'],
      strengths: ['큰 그림을 먼저 그려요', '맡은 일을 끝까지 밀고 가요', '사람들이 믿고 따르는 기준이 돼요'],
      watch: ['고집이 신념이 될 때가 있어요', '쉬지 않고 위로만 자라려 해요'],
    },
    en: {
      title: 'The Tall Tree',
      epithet: 'The pillar that grows straight up',
      body: [
        'Yang Wood is the tree that outlasts winter and climbs toward the sky first. Once a direction is set, it grows upward without looking sideways. You come alive when starting something new or opening a road nobody has taken yet.',
        'Yet what grows straight can snap. Give others the same room you give yourself, and bend with the wind now and then — that is what keeps this tree alive for a long time.',
      ],
      keywords: ['Direction', 'Initiative', 'Principle'],
      strengths: ['You see the big picture first', 'You push what you take on to the end', 'People trust your standard and follow it'],
      watch: ['Stubbornness can pass for conviction', 'You grow upward without resting'],
    },
    ja: {
      title: '大きな木',
      epithet: 'まっすぐ伸びる森の柱',
      body: [
        '甲の木は、冬を越えて最初に空へ伸びる木です。向きが決まれば横を見ず、上へ上へと育ちます。何かを始めるとき、誰も歩いていない道を先に開くときに力が出ます。',
        'ただし真っすぐすぎると折れやすいもの。自分の基準をそのまま人に求めない一呼吸と、ときには体を低くして風を通すしなやかさが、この木を長く生かします。',
      ],
      keywords: ['方向', '始まり', '筋を通す'],
      strengths: ['まず全体の絵を描きます', '引き受けたことを最後まで進めます', '人から信頼される基準になります'],
      watch: ['頑固さが信念に変わりやすいです', '休まず上へ伸びようとします'],
    },
  },
  을: {
    ko: {
      title: '덩굴과 들풀',
      epithet: '바람에 몸을 맡겨 더 멀리 닿는',
      body: [
        '을목은 딱딱한 곳도 비집고 올라오는 유연한 식물이에요. 주어진 환경에서 자원을 찾아내는 감각이 뛰어나고, 사람들 사이를 부드럽게 잇는 데 재능이 있어요.',
        '곁에 기댈 나무가 있으면 훨씬 멀리까지 뻗어요. 다만 거절을 잘 못 해서 남의 부탁을 떠안기 쉬우니, 내 몫의 자리를 지키는 연습이 필요해요.',
      ],
      keywords: ['유연함', '연결', '적응'],
      strengths: ['분위기를 읽고 사람을 편하게 해요', '작은 자원도 끝까지 써요', '어려운 환경에서도 살아남아요'],
      watch: ['남의 몫까지 떠안기 쉬워요', '속마음을 늦게 꺼내요'],
    },
    en: {
      title: 'The Vine',
      epithet: 'Bends with the wind to reach further',
      body: [
        'Yin Wood is the plant that pushes up through hard ground. You have an instinct for finding resources in whatever setting you are given, and a gift for linking people gently.',
        'With something sturdy to lean on, you reach much farther. But you struggle to say no and end up carrying other people’s requests — practise keeping the place that is yours.',
      ],
      keywords: ['Adaptability', 'Connection', 'Grace'],
      strengths: ['You read the room and put people at ease', 'You make the most of small resources', 'You survive tough conditions'],
      watch: ['You take on what belongs to others', 'You show your feelings late'],
    },
    ja: {
      title: 'つる草と野の花',
      epithet: '風に身をゆだね、もっと遠くへ届く',
      body: [
        '乙の木は、かたい地面も押しのけて芽を出すしなやかな植物です。与えられた環境の中で資源を見つける勘がよく、人の間をやわらかくつなぐのが得意です。',
        '寄りかかれる木があると、ずっと遠くまで伸びていけます。ただ断るのが苦手で、人の頼みを抱え込みやすいので、自分の居場所を守る練習が要ります。',
      ],
      keywords: ['しなやかさ', 'つながり', '順応'],
      strengths: ['場の空気を読み、人を安心させます', '小さな資源も最後まで生かします', '厳しい環境でも生き残ります'],
      watch: ['人の分まで背負いやすいです', '本音を出すのが遅くなります'],
    },
  },
  병: {
    ko: {
      title: '해',
      epithet: '가리지 않고 모두를 비추는',
      body: [
        '병화는 한낮의 해예요. 숨기는 법이 없고, 감정이 얼굴에 그대로 드러나며, 사람들 앞에 서면 에너지가 커져요. 분위기를 데우고 이야기의 방향을 트는 데 타고난 재주가 있어요.',
        '해는 모두의 것이라 혼자만의 그늘을 만들기 어려워요. 남을 밝히느라 지치기 전에, 스스로 그늘에 들어가 쉬는 시간을 챙겨야 해요.',
      ],
      keywords: ['표현', '열정', '베풂'],
      strengths: ['사람을 끌어모으는 밝음이 있어요', '앞장서서 분위기를 바꿔요', '솔직해서 믿음이 빨라요'],
      watch: ['기운을 너무 많이 쏟아요', '감정의 기복이 크게 보여요'],
    },
    en: {
      title: 'The Sun',
      epithet: 'Shines on everyone without choosing',
      body: [
        'Yang Fire is the sun at noon. It hides nothing, feelings sit plainly on your face, and standing in front of people makes your energy grow. You have a natural flair for warming a room and turning the direction of a conversation.',
        'Yet the sun belongs to everyone, so it is hard to find shade of your own. Before you burn out lighting others up, let yourself step into the shade and rest.',
      ],
      keywords: ['Expression', 'Warmth', 'Presence'],
      strengths: ['You draw people in with brightness', 'You step forward and shift the mood', 'Your candour makes trust come fast'],
      watch: ['You pour out too much at once', 'Your moods show in wide swings'],
    },
    ja: {
      title: '太陽',
      epithet: '誰もえこひいきせず照らす',
      body: [
        '丙の火は真昼の太陽です。隠し事がなく、感情はそのまま顔に出て、人の前に立つと力がわいてきます。場を温め、話の向きを変える生まれつきの才があります。',
        '太陽はみんなのものなので、自分だけの日陰をつくるのが苦手です。人を照らして疲れる前に、自分から日陰に入って休む時間を持ちましょう。',
      ],
      keywords: ['表現', '情熱', '分け与える'],
      strengths: ['人を引き寄せる明るさがあります', '先頭に立って場の空気を変えます', '率直なので信頼されやすいです'],
      watch: ['力を出しすぎます', '感情の起伏が大きく見えます'],
    },
  },
  정: {
    ko: {
      title: '촛불과 별',
      epithet: '가까운 곳을 깊이 비추는',
      body: [
        '정화는 어두운 방 한켠을 밝히는 촛불 같아요. 크게 퍼지기보다 가까운 사람에게 오래, 깊게 비춰요. 섬세한 관찰과 세밀한 손끝, 눈에 잘 띄지 않는 것을 알아보는 감각을 가졌어요.',
        '불을 밝히려면 기름이 필요해요. 마음에 드는 일과 사람에 온전히 집중하고, 소모적인 관계에서는 불꽃을 아껴야 오래 빛날 수 있어요.',
      ],
      keywords: ['섬세함', '집중', '직관'],
      strengths: ['작은 변화를 먼저 알아차려요', '한 가지에 깊이 파고들어요', '마음을 따뜻하게 녹여요'],
      watch: ['생각이 많아 밤을 새기 쉬워요', '상처를 오래 곱씹어요'],
    },
    en: {
      title: 'The Lantern',
      epithet: 'Lights what is close, deeply',
      body: [
        'Yin Fire is a candle lighting one corner of a dark room. Rather than spreading wide, it shines long and deep on the people nearby. You have a delicate eye, careful hands, and a sense for what goes unnoticed.',
        'A flame needs oil. Give your full attention to the work and people you love, and keep the flame from burning out in draining relationships.',
      ],
      keywords: ['Subtlety', 'Focus', 'Intuition'],
      strengths: ['You notice small changes first', 'You go deep on one thing', 'You warm hearts slowly and surely'],
      watch: ['Overthinking keeps you up at night', 'You turn old wounds over for a long time'],
    },
    ja: {
      title: 'ろうそくと星',
      epithet: '近くを深く照らす',
      body: [
        '丁の火は、暗い部屋の片隅を照らすろうそくのようです。広く照らすより、近くの人を長く深く照らします。細やかな観察と丁寧な手つき、目立たないものに気づく感覚を持っています。',
        '火を絶やさないには油が要ります。好きな仕事と人に集中し、すり減る関係では灯をためておくと、長く光り続けられます。',
      ],
      keywords: ['繊細さ', '集中', '直感'],
      strengths: ['小さな変化に先に気づきます', 'ひとつのことを深く掘ります', '人の心をゆっくり温めます'],
      watch: ['考えすぎて夜更かししやすいです', '傷を長く反すうします'],
    },
  },
  무: {
    ko: {
      title: '산',
      epithet: '제자리를 지키며 때를 기다리는',
      body: [
        '무토는 움직이지 않는 산이에요. 쉽게 흔들리지 않고, 맡은 자리를 묵묵히 지켜요. 주변을 품어 안는 넓이와 위기 속에서도 중심을 잡는 안정감이 이 사람의 힘이에요.',
        '산은 냇물을 막고 가둘 수도 있어요. 곁에 있는 사람의 흐름을 지켜봐 주고, 내 생각을 조금만 내려놓으면 사람들이 산 아래에 모여들어요.',
      ],
      keywords: ['안정', '신뢰', '중심'],
      strengths: ['위기에도 흔들리지 않아요', '주변을 묵묵히 챙겨요', '한번 맺은 신뢰를 지켜요'],
      watch: ['변화를 늦게 받아들여요', '속 이야기를 잘 꺼내지 않아요'],
    },
    en: {
      title: 'The Mountain',
      epithet: 'Holds its ground and waits for the season',
      body: [
        'Yang Earth is the mountain that does not move. You are not easily shaken and you keep the place you are given. Your strength is the breadth to shelter those around you and the steadiness to hold the centre in a crisis.',
        'Yet a mountain can also block the stream. Watch the flow of the people beside you, and let go of your own view just a little — then they gather at your foot.',
      ],
      keywords: ['Steadiness', 'Trust', 'Ground'],
      strengths: ['You do not waver in a crisis', 'You quietly look after those around you', 'You keep the trust you have earned'],
      watch: ['You accept change late', 'You rarely say what is on your mind'],
    },
    ja: {
      title: '山',
      epithet: 'その場を守り、時を待つ',
      body: [
        '戊の土は動かない山です。簡単には揺れず、任された場所を黙って守ります。周りを包み込む広さと、危機でも軸を保つ安定感がこの人の力です。',
        '山は川の流れをせき止めることもあります。そばにいる人の流れを見守り、自分の考えを少しだけ手放すと、人が山のふもとに集まってきます。',
      ],
      keywords: ['安定', '信頼', '軸'],
      strengths: ['危機でも揺れません', '周りを黙って気にかけます', '一度結んだ信頼を守ります'],
      watch: ['変化を受け入れるのが遅めです', '本音をなかなか出しません'],
    },
  },
  기: {
    ko: {
      title: '밭흙',
      epithet: '무엇이든 자라게 하는 부드러운 땅',
      body: [
        '기토는 씨앗을 품는 밭흙이에요. 눈에 띄지 않게 사람을 돌보고, 현실적인 문제를 하나씩 정리해요. 실용적인 감각과 꼼꼼한 손이 있어서 주변이 이 사람에게 기대요.',
        '모든 씨앗을 다 받아 주기 때문에 자기 밭이 거칠어지기 쉬워요. 무엇을 키우지 않을지 고르는 것이 이 토양을 기름지게 지키는 방법이에요.',
      ],
      keywords: ['돌봄', '실용', '성실'],
      strengths: ['사람의 필요를 먼저 챙겨요', '계획을 현실로 옮겨요', '세세한 것을 놓치지 않아요'],
      watch: ['거절을 잘 못 해요', '걱정이 앞서 시작을 늦춰요'],
    },
    en: {
      title: 'The Garden Soil',
      epithet: 'Soft earth that lets things grow',
      body: [
        'Yin Earth is the garden bed that holds the seed. You look after people without making a show of it and sort out practical problems one by one. Your practical sense and careful hands are why people around you lean on you.',
        'Because you accept every seed, your own field wears thin. Choosing what not to grow is how this soil stays rich.',
      ],
      keywords: ['Nurture', 'Practicality', 'Care'],
      strengths: ['You notice what people need first', 'You turn plans into real steps', 'You do not miss small details'],
      watch: ['You find it hard to say no', 'Worry delays your start'],
    },
    ja: {
      title: '畑の土',
      epithet: '何でも育てるやわらかな大地',
      body: [
        '己の土は種を抱く畑の土です。目立たない形で人を世話し、現実の問題をひとつずつ片づけます。実用的な感覚と丁寧な手つきがあって、周りがこの人を頼りにします。',
        'どの種も受け入れるので、自分の畑が荒れやすくなります。何を育てないかを選ぶことが、この土を肥えたまま保つ方法です。',
      ],
      keywords: ['世話', '実用', '誠実'],
      strengths: ['人の必要に先に気づきます', '計画を現実の一歩に変えます', '細かいことを見逃しません'],
      watch: ['断るのが苦手です', '心配が先に立ち、始めるのが遅れます'],
    },
  },
  경: {
    ko: {
      title: '도끼와 쇠',
      epithet: '불필요한 것을 끊어내는 결단',
      body: [
        '경금은 단단한 원광에서 벼려낸 쇠예요. 옳고 그름이 분명하고, 잘못된 것을 그냥 넘기지 못해요. 결단이 필요할 때 가장 먼저 손을 들고, 말보다 행동으로 증명해요.',
        '날이 너무 앞서면 곁을 베게 돼요. 같은 말도 조금 부드럽게 다듬어 두면, 이 결단력이 가장 믿음직한 무기가 돼요.',
      ],
      keywords: ['결단', '의리', '실행'],
      strengths: ['결정이 빠르고 확실해요', '약속과 의리를 지켜요', '문제의 핵심을 바로 찍어요'],
      watch: ['말이 직설적으로 들릴 수 있어요', '참기보다 자르는 쪽을 택해요'],
    },
    en: {
      title: 'The Blade',
      epithet: 'Decisive — cuts what does not belong',
      body: [
        'Yang Metal is steel beaten out of raw ore. You know clearly what is right, and you cannot let a wrong thing slide. When a decision is needed you raise your hand first and prove it by doing rather than talking.',
        'But an edge too far forward cuts the people beside you. Round the same words a little, and this decisiveness becomes the most reliable blade in the room.',
      ],
      keywords: ['Decisiveness', 'Loyalty', 'Action'],
      strengths: ['Your decisions are fast and firm', 'You keep your word and your loyalty', 'You strike the heart of a problem'],
      watch: ['Your words can land bluntly', 'You cut rather than endure'],
    },
    ja: {
      title: '斧と鉄',
      epithet: '要らないものを断ち切る決断',
      body: [
        '庚の金は、固い鉱石から打ち出した鉄です。善し悪しがはっきりしていて、間違いをそのまま見過ごせません。決断が要るときに最初に手を挙げ、口より行動で示します。',
        '刃が前に出すぎると、そばの人を切ってしまいます。同じ言葉も少しやわらかく整えておけば、この決断力は何より頼れる武器になります。',
      ],
      keywords: ['決断', '義理', '実行'],
      strengths: ['決めるのが速く確かです', '約束と義理を守ります', '問題の核心をまっすぐ突きます'],
      watch: ['言葉が直球に響くことがあります', '耐えるより切る方を選びます'],
    },
  },
  신: {
    ko: {
      title: '보석',
      epithet: '고운 결을 알아보는 정교한 눈',
      body: [
        '신금은 깎이고 다듬어질수록 빛나는 보석이에요. 미적인 감각이 좋고, 작은 흠도 그냥 지나치지 않아요. 품위를 지키고, 자기만의 방식으로 정확하게 일을 마무리해요.',
        '완벽을 향한 눈은 자신에게 가장 엄격해지기 쉬워요. 대충 넘어가는 한 곳을 남겨 두는 여유가 오히려 더 오래 반짝이게 해요.',
      ],
      keywords: ['정교함', '품위', '완성'],
      strengths: ['디테일을 놓치지 않아요', '미적인 안목이 있어요', '끝맺음을 정확히 해요'],
      watch: ['스스로에게 너무 엄격해요', '상처를 좀처럼 잊지 않아요'],
    },
    en: {
      title: 'The Gemstone',
      epithet: 'A fine eye for what is precious and exact',
      body: [
        'Yin Metal is the gem that shines more as it is cut and polished. You have good aesthetic sense and cannot overlook even a small flaw. You keep your dignity and finish work precisely, in your own way.',
        'An eye fixed on perfection turns hardest on yourself. Leaving one thing unfussed gives this stone a longer shine.',
      ],
      keywords: ['Precision', 'Refinement', 'Polish'],
      strengths: ['You do not miss the details', 'You have an eye for beauty', 'You close things out cleanly'],
      watch: ['You are too hard on yourself', 'You rarely forget a wound'],
    },
    ja: {
      title: '宝石',
      epithet: '細かな輝きを見抜く目',
      body: [
        '辛の金は、削り磨かれるほど光る宝石です。美しいものを見る目がよく、小さな傷も見過ごしません。品位を保ち、自分なりのやり方で正確に仕上げます。',
        '完璧を求める目は、自分にいちばん厳しくなりがちです。ひとつくらい雑でいいと決めておく余裕が、かえって長く輝かせます。',
      ],
      keywords: ['精密', '品位', '仕上がり'],
      strengths: ['細部を落としません', '美を見る目があります', '最後まできちんと閉じます'],
      watch: ['自分に厳しすぎます', '傷をなかなか忘れません'],
    },
  },
  임: {
    ko: {
      title: '바다와 큰 강',
      epithet: '가두지 않고 흘러가며 품는',
      body: [
        '임수는 멈추지 않는 큰 물이에요. 생각의 폭이 넓고, 큰 흐름을 읽는 눈이 있어요. 여러 사람과 일을 엮고 새로운 곳으로 나아가는 데 두려움이 없어요.',
        '물은 방향을 잃으면 넘치기도 해요. 지금 쏟는 에너지를 어디로 흘려보낼지 한 줄로 정리해 두면, 이 넓이가 사람을 키우는 힘이 돼요.',
      ],
      keywords: ['확장', '지혜', '흐름'],
      strengths: ['큰 흐름과 판세를 읽어요', '사람을 가리지 않고 품어요', '새로운 곳으로 나서는 용기가 있어요'],
      watch: ['일에 휩쓸려 마감을 놓쳐요', '마음 가는 대로 움직여요'],
    },
    en: {
      title: 'The Ocean',
      epithet: 'Uncontained — flows and holds everything',
      body: [
        'Yang Water is the great body of water that never stops. Your thinking is wide and you can read the larger current. Weaving people together and heading somewhere new does not frighten you.',
        'Water that loses direction floods. Set one clear line for where the energy should flow, and this breadth becomes a force that grows people.',
      ],
      keywords: ['Expansion', 'Insight', 'Flow'],
      strengths: ['You read the big current and the field', 'You hold people regardless of who they are', 'You have the nerve to go somewhere new'],
      watch: ['You get swept up and miss deadlines', 'You move wherever the mood takes you'],
    },
    ja: {
      title: '海と大きな川',
      epithet: 'せき止めず、流れながら包む',
      body: [
        '壬の水は止まらない大きな水です。考える幅が広く、大きな流れを読む目があります。多くの人と仕事を組み、新しい場所へ踏み出すことに怖さがありません。',
        '水は向きを失うとあふれます。今使う力をどこへ流すのかを一行で決めておくと、この広さは人を育てる力になります。',
      ],
      keywords: ['広がり', '知恵', '流れ'],
      strengths: ['大きな流れと形勢を読みます', '人をえり好みせず包みます', '新しい場所へ出る勇気があります'],
      watch: ['仕事に流されて締め切りを逃します', '気の向くままに動きます'],
    },
  },
  계: {
    ko: {
      title: '비와 이슬',
      epithet: '마른 땅을 조용히 적시는',
      body: [
        '계수는 밤새 내리는 가는 비와 이슬이에요. 소리 없이 스며들어 사람의 마음을 읽고, 필요한 곳에 정확히 닿아요. 직관과 상상력이 좋고, 눈에 보이지 않는 결을 잘 느껴요.',
        '비는 스스로를 드러내지 않아서 지친 것을 아무도 모를 때가 있어요. 내 감정을 말로 꺼내는 연습이 이 물을 맑게 유지해요.',
      ],
      keywords: ['직관', '상상', '감수성'],
      strengths: ['마음의 결을 잘 읽어요', '조용히 꾸준히 해내요', '새로운 아이디어가 샘처럼 나와요'],
      watch: ['생각이 많아 지치기 쉬워요', '속마음을 잘 보여주지 않아요'],
    },
    en: {
      title: 'The Rain',
      epithet: 'Quietly soaks what is dry',
      body: [
        'Yin Water is the fine rain and dew that falls through the night. It seeps in without a sound, reads what people feel, and reaches exactly where it is needed. Your intuition and imagination are strong, and you sense the grain of what cannot be seen.',
        'Rain never shows itself, so no one notices when it is worn out. Practising saying your feelings out loud keeps this water clear.',
      ],
      keywords: ['Intuition', 'Imagination', 'Sensitivity'],
      strengths: ['You read the grain of a heart', 'You keep going quietly and steadily', 'Ideas spring from you like water'],
      watch: ['Too many thoughts tire you out', 'You keep your inner life out of view'],
    },
    ja: {
      title: '雨と露',
      epithet: '乾いた大地を静かに潤す',
      body: [
        '癸の水は、夜通し降る細い雨と露です。音もなくしみ込み、人の心を読み、必要な場所にきちんと届きます。直感と想像力がよく、目に見えない形を感じ取ります。',
        '雨は自分を表に出さないので、疲れていても誰も気づかないことがあります。感じていることを言葉にする練習が、この水を澄んだまま保ちます。',
      ],
      keywords: ['直感', '想像', '感受性'],
      strengths: ['心の機微をよく読みます', '静かに続けられます', '新しい発想が泉のように出ます'],
      watch: ['考えすぎて疲れやすいです', '本音をあまり見せません'],
    },
  },
};
