import type { ElementKey } from '../engine/types';

export interface ElementCopy {
  name: string;
  hanja: string;
  theme: string;
  /** What it means when this element is plentiful in the chart. */
  strong: string;
  /** What to invite when this element is absent. */
  absent: string;
}

export const ELEMENT_CONTENT: Record<ElementKey, { ko: ElementCopy; en: ElementCopy }> = {
  wood: {
    ko: {
      name: '나무',
      hanja: '木',
      theme: '성장 · 기획 · 유연함',
      strong:
        '나무가 많은 사주는 시작과 추진, 계획 쪽에 기운이 쏠려 있어요. 성장하려는 욕구가 크고, 남을 돕고 이끄는 쪽으로 에너지가 잘 흐르는 편이에요.',
      absent:
        '나무가 없으면 ‘새로 시작하는 힘’을 의식적으로 챙겨 주세요. 할 일을 한 줄 적어 두는 습관, 공부나 초록이 있는 공간이 그 결을 보태요.',
    },
    en: {
      name: 'Wood',
      hanja: '木',
      theme: 'Growth · planning · flexibility',
      strong:
        'With Wood in abundance, your energy leans toward beginnings, plans and forward motion. The urge to grow is strong, and you tend to lead and help others upward.',
      absent:
        'With no Wood, invite the power of starting. One written line of next steps, a bit of study, or a walk where things grow adds what is missing.',
    },
  },
  fire: {
    ko: {
      name: '불',
      hanja: '火',
      theme: '표현 · 열정 · 드러냄',
      strong:
        '불이 많은 사주는 표현과 열정, 사람 앞에 서는 기운이 강해요. 안에 담아 두기보다 밖으로 꺼내야 기운이 순해져요.',
      absent:
        '불이 없으면 ‘드러내는 힘’을 연습해 보세요. 좋은 일을 말로 나누고, 햇볕 아래 걷는 시간이 그 결을 보태요.',
    },
    en: {
      name: 'Fire',
      hanja: '火',
      theme: 'Expression · passion · visibility',
      strong:
        'With Fire in abundance, expression, warmth and presence run strong. Energy settles best when it is brought out into the open rather than held in.',
      absent:
        'With no Fire, practise being seen. Say the good things out loud, and give yourself time in real sunlight — it adds the warmth that is missing.',
    },
  },
  earth: {
    ko: {
      name: '흙',
      hanja: '土',
      theme: '중심 · 안정 · 신뢰',
      strong:
        '흙이 많은 사주는 안정과 중심, 사람을 품는 힘이 두터워요. 다만 변화 앞에서 한 박자 늦어지지 않도록 유연함을 곁들여요.',
      absent:
        '흙이 없으면 ‘걸어둘 자리’를 의식적으로 만들어 주세요. 루틴 하나, 자주 가는 장소 하나가 그 결을 보탭니다.',
    },
    en: {
      name: 'Earth',
      hanja: '土',
      theme: 'Centre · steadiness · trust',
      strong:
        'With Earth in abundance, steadiness, centre and the capacity to hold others run deep. Add a little flexibility so change does not catch you a beat late.',
      absent:
        'With no Earth, build yourself somewhere to stand. One small routine or one familiar place adds the ground that is missing.',
    },
  },
  metal: {
    ko: {
      name: '쇠',
      hanja: '金',
      theme: '결단 · 정리 · 기준',
      strong:
        '쇠가 많은 사주는 결단과 정리, 옳고 그름을 가리는 기준이 단단해요. 날이 서지 않게 부드러운 표현을 곁들이면 좋아요.',
      absent:
        '쇠가 없으면 ‘정리하고 끊는 힘’을 챙겨 주세요. 안 쓰는 물건을 비우고, 할 일과 하지 않을 일을 구분해 적는 것이 그 결을 보탭니다.',
    },
    en: {
      name: 'Metal',
      hanja: '金',
      theme: 'Decision · order · standards',
      strong:
        'With Metal in abundance, decision, clarity and a firm sense of right and wrong are solid. Soften the edge in how you say things and the blade serves you well.',
      absent:
        'With no Metal, practise cutting and sorting. Clear out what you do not use, and write down what you will not do as clearly as what you will.',
    },
  },
  water: {
    ko: {
      name: '물',
      hanja: '水',
      theme: '지혜 · 확장 · 흐름',
      strong:
        '물이 많은 사주는 생각이 넓고 흐름을 읽는 지혜가 깊어요. 머리로 흘려보내기보다 한 줄로 정리해 움직이면 힘이 돼요.',
      absent:
        '물이 없으면 ‘쉬어 흐르게 하는 힘’을 챙겨 주세요. 충분히 자고, 혼자 조용히 생각할 시간을 만드는 것이 그 결을 보탭니다.',
    },
    en: {
      name: 'Water',
      hanja: '水',
      theme: 'Insight · expansion · flow',
      strong:
        'With Water in abundance, thought runs wide and you read the current beneath things. Move on one clear line instead of letting it all stream past, and the depth becomes strength.',
      absent:
        'With no Water, make room to rest and flow. Enough sleep and a little quiet time alone add the depth that is missing.',
    },
  },
};
