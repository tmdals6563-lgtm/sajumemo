import { LOCKED_PREVIEWS } from '../content/products';
import type { Lang } from '../engine/types';
import { useApp } from '../state/AppContext';

const SAMPLE: Record<string, Record<Lang, string>> = {
  temperament: {
    ko: '겉으로는 차분하지만 안쪽에는 쉽게 휘지 않는 기준이 자리하고 있습니다. 십신의 배열을 따라가 보면 결정을 내릴 때 감정보다 오래 쌓아 온 판단이 먼저 움직이고, 사람들 사이에서 조용히 중심을 잡는 자리로 흐르는 결이 보입니다. 이 기질이 다칠 때와 빛날 때를 함께 짚어 봅니다.',
    en: 'On the surface calm, with a standard inside that does not bend easily. Following the arrangement of your ten gods, decisions tend to move from long-kept judgement rather than impulse, and you drift into the quiet centre of a group. This section reads where that temperament is wounded and where it shines.',
    ja: '表には落ち着いて見えても、内側には簡単には曲がらない基準があります。通変星の並びをたどると、決めるときは感情より長く積み重ねた判断が先に動き、人の間で静かに軸を取る位置へ流れる形が見えてきます。この気質が傷つくときと、輝くときをあわせて見ます。',
  },
  love: {
    ko: '끌림은 빠르게 오지만 마음을 여는 데는 시간이 걸리는 편입니다. 존중을 느끼는 순간 훨씬 솔직해지고, 갈등이 생기면 말보다 시간이 필요한 사람입니다. 잘 맞는 상대의 결, 오래가는 관계를 만드는 대화의 방식, 조심해야 할 신호를 풀어 봅니다.',
    en: 'Attraction arrives quickly, while opening up takes time. You become far more candid the moment you feel respected, and in conflict you need time more than words. This section covers the grain of a good match, the conversations that keep a bond long, and the signals to watch for.',
    ja: '惹かれるのは早いのに、心を開くには時間がかかるほうです。尊重されていると感じた瞬間に、ずっと素直になります。ぶつかったときは、言葉より時間が要る人です。相性のよい相手の形、長く続く関係をつくる話し方、気をつけたいサインを読み解きます。',
  },
  wealth: {
    ko: '돈은 한 번에 크게 들어오기보다 꾸준히 쌓이는 흐름에 가깝습니다. 어떤 방식으로 재물이 들어오고, 어디에서 새어 나가기 쉬우며, 어떤 자리에서 일이 잘 맞는지를 십신과 오행의 균형으로 읽습니다. 지금의 커리어 선택에 참고할 방향도 함께 담았습니다.',
    en: 'Money comes less in one large wave than in a steady build. This section reads how wealth reaches you, where it tends to leak, and the kinds of work that fit — drawn from your ten gods and the balance of your elements, with a direction to weigh for your next career step.',
    ja: 'お金は一度に大きく入るより、こつこつ積み上がる流れに近いです。どんな形で入り、どこからこぼれやすく、どんな場で仕事が回るのかを、通変星と五行のバランスから読みます。今の仕事の選び方に添える向きも、一緒に入れています。',
  },
  arc: {
    ko: '앞으로의 10년은 지금의 결을 어떻게 이어 갈까요. 대운의 흐름을 따라 시기별로 무엇을 준비하고 무엇을 내려놓으면 좋을지, 큰 흐름을 놓치지 않도록 네 갈래의 구간으로 나누어 해설합니다.',
    en: 'How will the next ten years carry the grain you already have? Following your luck cycles, this section explains what to prepare and what to set down in each stretch, laid out in four passages so the larger current stays in view.',
    ja: 'これからの10年は、今の形をどうつないでいくのでしょうか。大運の流れに沿って、時期ごとに何を用意し、何を手放すといいのかを、四つの区切りに分けて解説します。',
  },
};

export function LockedPreview() {
  const { t, lang } = useApp();
  const scrollToPricing = (): void => {
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="locked-wrap" data-testid="locked-preview">
      <div className="locked-grid">
        {LOCKED_PREVIEWS.map((item) => (
          <article key={item.id} className="lock-card">
            <div className="lock-head">
              <span className="lock-tag">
                <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor" />
                  <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
                {t.lockedTag}
              </span>
              <h3>{item[lang].title}</h3>
            </div>
            <p className="lock-hint">{item[lang].hint}</p>
            <p className="lock-sample" aria-hidden="true">
              {SAMPLE[item.id][lang]}
            </p>
          </article>
        ))}
      </div>
      <div className="locked-foot">
        <p className="fine-print">{t.lockedPreviewNote}</p>
        <button type="button" className="btn btn-outline" data-testid="locked-cta" onClick={scrollToPricing}>
          {t.lockedCta}
        </button>
      </div>
    </div>
  );
}
