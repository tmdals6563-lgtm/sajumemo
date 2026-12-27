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
export const DAY_MASTER_CONTENT: Record<string, { ko: DayMasterCopy; en: DayMasterCopy }> = {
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
  },
};
