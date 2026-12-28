/**
 * Korean visual accents for the home hero (no external assets — inline SVG + CSS only).
 *
 * - `HeroInk`: a faint ink-wash landscape (rounded peaks, mist, pines, a full moon) on hanji.
 *   Purely decorative (aria-hidden) and painted behind the hero copy at low opacity so the
 *   headline keeps its contrast.
 * - `BookPlate`: a vertical old-book spine label (四柱備忘) with a small cinnabar seal,
 *   pinned to the top-right of the hero copy.
 * - `HanokEave`: a faint curved hanok eave under the header with two small lanterns hanging
 *   from it — a square wooden hanji lantern and a smaller blue-and-red cheongsachorong.
 *   Decorative only; its glow and palette are driven by CSS (light hanji / dark amber).
 */
export function HeroInk() {
  return (
    <svg
      className="hero-ink"
      viewBox="0 0 600 620"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="hi-moon-halo" cx="50%" cy="50%" r="50%">
          <stop className="hi-stop-halo-1" offset="0%" />
          <stop className="hi-stop-halo-2" offset="55%" />
          <stop className="hi-stop-halo-3" offset="100%" />
        </radialGradient>
        <linearGradient id="hi-peak-far" x1="0" y1="0" x2="0" y2="1">
          <stop className="hi-stop-far-1" offset="0%" />
          <stop className="hi-stop-far-2" offset="100%" />
        </linearGradient>
        <linearGradient id="hi-peak-mid" x1="0" y1="0" x2="0" y2="1">
          <stop className="hi-stop-mid-1" offset="0%" />
          <stop className="hi-stop-mid-2" offset="100%" />
        </linearGradient>
        <linearGradient id="hi-peak-near" x1="0" y1="0" x2="0" y2="1">
          <stop className="hi-stop-near-1" offset="0%" />
          <stop className="hi-stop-near-2" offset="100%" />
        </linearGradient>
        <linearGradient id="hi-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="1" />
          <stop offset="80%" stopColor="#fff" stopOpacity="1" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="hi-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="620">
          <rect x="0" y="0" width="600" height="620" fill="url(#hi-fade)" />
        </mask>
        <filter id="hi-blur-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id="hi-blur-mist" x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
      </defs>

      <g mask="url(#hi-mask)">
        {/* full moon: halo + disc */}
        <circle className="hi-moon-halo" cx="392" cy="132" r="128" fill="url(#hi-moon-halo)" />
        <circle className="hi-moon" cx="392" cy="132" r="58" />

        {/* drifting cloud wisps across the moon */}
        <g className="hi-clouds" filter="url(#hi-blur-soft)">
          <path d="M232 168c44-14 104-13 156-5 26 4 56 3 82-5 8 11-6 21-38 24-62 6-140 6-204-3Z" />
          <path d="M300 212c30-9 68-8 104-3 18 2 38 1 56-4 6 8-4 15-26 17-42 4-94 4-138-3Z" />
          <path d="M128 120c26-8 60-7 92-3 16 2 34 1 50-3 5 7-4 13-23 15-37 3-83 3-122-2Z" />
        </g>

        {/* far ridge */}
        <path
          className="hi-peak hi-peak-far"
          fill="url(#hi-peak-far)"
          d="M-20 492 C24 470 56 452 96 434 C122 422 140 394 168 388 C192 383 206 410 228 428 C250 446 268 446 290 424 C314 400 334 398 356 420 C378 442 396 452 420 434 C446 414 466 384 494 386 C520 388 536 420 560 438 C578 452 594 458 620 452 L620 640 L-20 640 Z"
        />

        {/* mid ridge — rounded Korean hills */}
        <path
          className="hi-peak hi-peak-mid"
          fill="url(#hi-peak-mid)"
          d="M-20 560 C18 544 44 524 78 498 C104 478 126 476 150 498 C174 520 192 524 216 504 C240 484 262 480 288 500 C316 522 342 528 370 506 C394 488 418 484 444 502 C470 520 494 522 522 504 C544 490 566 486 592 496 C604 501 612 504 620 508 L620 640 L-20 640 Z"
        />

        {/* mist bands between ridges */}
        <g className="hi-mist" filter="url(#hi-blur-mist)">
          <ellipse cx="150" cy="446" rx="190" ry="20" />
          <ellipse cx="470" cy="458" rx="180" ry="18" />
          <ellipse cx="300" cy="526" rx="270" ry="20" />
        </g>

        {/* near ridge */}
        <path
          className="hi-peak hi-peak-near"
          fill="url(#hi-peak-near)"
          d="M-20 640 L-20 598 C28 586 66 566 112 558 C154 551 190 560 226 580 C258 598 292 602 330 588 C366 574 402 554 444 548 C490 541 532 552 570 574 C588 584 604 592 620 596 L620 640 Z"
        />

        {/* stylised pines on the near ridge */}
        <g className="hi-pines">
          <g>
            <path d="M462 552 C462 534 460 520 456 506" />
            <path d="M444 512 C452 506 462 506 470 512" />
            <path d="M448 502 C455 497 462 497 468 502" />
            <path d="M451 493 C456 489 461 489 465 493" />
            <path d="M454 484 C457 481 460 481 462 484" />
          </g>
          <g>
            <path d="M512 566 C512 552 510 542 507 532" />
            <path d="M498 538 C504 533 512 533 518 538" />
            <path d="M501 529 C506 525 512 525 516 529" />
            <path d="M504 521 C507 518 511 518 513 521" />
          </g>
          <g>
            <path d="M118 584 C118 574 116 568 114 562" />
            <path d="M106 567 C112 563 118 563 124 567" />
            <path d="M109 560 C113 557 118 557 121 560" />
            <path d="M112 554 C114 552 117 552 119 554" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** Vertical old-book spine label (四柱備忘) with a cinnabar seal. Decorative only. */
export function BookPlate() {
  return (
    <aside className="book-plate" aria-hidden="true">
      <span className="book-plate-title">四柱備忘</span>
      <span className="book-plate-seal">命</span>
    </aside>
  );
}

/** Hanok eave silhouette + two hanging lanterns (square hanji lantern · cheongsachorong). */
export function HanokEave() {
  return (
    <div className="hanok-eave" aria-hidden="true" data-testid="hanok-eave">
      <svg className="hanok-eave-roof" viewBox="0 0 1200 40" preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id="he-wash" x1="0" y1="0" x2="0" y2="1">
            <stop className="he-stop-wash-1" offset="0%" />
            <stop className="he-stop-wash-2" offset="100%" />
          </linearGradient>
        </defs>
        <path className="he-wash" fill="url(#he-wash)" d="M0 0 H1200 V8 C 990 22 820 28 600 28 C 380 28 210 22 0 8 Z" />
        <path className="he-line he-line-main" d="M0 8 C 210 22 380 28 600 28 C 820 28 990 22 1200 8" />
        <path
          className="he-line he-line-low"
          d="M0 12.2 C 210 26.2 380 32.2 600 32.2 C 820 32.2 990 26.2 1200 12.2"
        />
        <path
          className="he-rafters"
          d="M100 19.1 v 5.2 M200 24.2 v 5.2 M300 28.3 v 5.2 M400 30.9 v 5.2 M500 32.3 v 5.2 M600 32.8 v 5.2 M700 32.3 v 5.2 M800 30.9 v 5.2 M900 28.3 v 5.2 M1000 24.2 v 5.2 M1100 19.1 v 5.2"
        />
      </svg>
      <div className="hanok-eave-inner shell">
        <div className="hanok-lanterns">
          <svg className="hanok-lantern hanok-lantern-main" viewBox="0 0 44 88" focusable="false">
            <defs>
              <radialGradient id="ln-main-glow" cx="50%" cy="46%" r="62%">
                <stop className="ln-stop-paper-1" offset="0%" />
                <stop className="ln-stop-paper-2" offset="58%" />
                <stop className="ln-stop-paper-3" offset="100%" />
              </radialGradient>
              <linearGradient id="ln-main-cap" x1="0" y1="0" x2="0" y2="1">
                <stop className="ln-stop-wood-1" offset="0%" />
                <stop className="ln-stop-wood-2" offset="100%" />
              </linearGradient>
            </defs>
            <path className="ln-cord" d="M22 0 V 11.5" />
            <circle className="ln-cord-knot" cx="22" cy="5.6" r="1.5" />
            <path className="ln-finial-stem" d="M22 7.6 V 10.2" />
            <circle className="ln-finial" cx="22" cy="10.6" r="1.9" />
            <path
              className="ln-cap"
              fill="url(#ln-main-cap)"
              d="M4.5 18.6 C 8 14.6 13 11.6 22 11.6 C 31 11.6 36 14.6 39.5 18.6 L 35.6 21.6 H 8.4 Z"
            />
            <path
              className="ln-cap-hi"
              d="M5.6 18.2 C 9 14.4 13.4 11.4 22 11.4 C 30.6 11.4 35 14.4 38.4 18.2"
            />
            <rect className="ln-body" x="7" y="24" width="30" height="33" rx="1.4" fill="url(#ln-main-glow)" />
            <path
              className="ln-lattice"
              d="M14.6 24 V 57 M22 24 V 57 M29.4 24 V 57 M7 32.3 H 37 M7 40.5 H 37 M7 48.8 H 37"
            />
            <rect className="ln-body-frame" x="7" y="24" width="30" height="33" rx="1.4" />
            <rect className="ln-collar" x="6.6" y="21.2" width="30.8" height="3.2" rx="1" />
            <rect className="ln-collar" x="6.6" y="56.8" width="30.8" height="3.2" rx="1" />
            <rect className="ln-rim" x="8.6" y="60" width="26.8" height="3.2" rx="1.2" fill="url(#ln-main-cap)" />
            <circle className="ln-bead" cx="22" cy="65.2" r="2" />
            <path
              className="ln-tassel"
              d="M22 67.6 C 21 72 19.4 78 18.4 84.2 M22 67.6 C 21.5 73 20.8 79.6 20.3 86.2 M22 67.6 V 86.8 M22 67.6 C 22.5 73 23.2 79.6 23.7 86.2 M22 67.6 C 23 72 24.6 78 25.6 84.2"
            />
          </svg>
          <svg className="hanok-lantern hanok-lantern-small" viewBox="0 0 30 68" focusable="false">
            <defs>
              <radialGradient id="ln-small-glow" cx="50%" cy="46%" r="64%">
                <stop className="ln-stop-paper-1" offset="0%" />
                <stop className="ln-stop-paper-2" offset="58%" />
                <stop className="ln-stop-paper-3" offset="100%" />
              </radialGradient>
              <linearGradient id="ln-small-cap" x1="0" y1="0" x2="0" y2="1">
                <stop className="ln-stop-wood-1" offset="0%" />
                <stop className="ln-stop-wood-2" offset="100%" />
              </linearGradient>
            </defs>
            <path className="ln-cord" d="M15 0 V 10.5" />
            <circle className="ln-cord-knot" cx="15" cy="5" r="1.35" />
            <circle className="ln-finial" cx="15" cy="10.2" r="1.7" />
            <path
              className="ln-cap"
              fill="url(#ln-small-cap)"
              d="M5.2 15.6 C 7.4 12.6 10.6 11.2 15 11.2 C 19.4 11.2 22.6 12.6 24.8 15.6 L 22.6 18 H 7.4 Z"
            />
            <path
              className="ln-cap-hi"
              d="M6.2 15.2 C 8.2 12.4 11 11 15 11 C 19 11 21.8 12.4 23.8 15.2"
            />
            <path
              className="ln-body"
              fill="url(#ln-small-glow)"
              d="M7.2 20.4 C 6.2 26.4 6.2 33.2 7.2 39.2 H 22.8 C 23.8 33.2 23.8 26.4 22.8 20.4 Z"
            />
            <path className="ln-ribs" d="M10.8 20.6 V 39 M15 20.4 V 39.2 M19.2 20.6 V 39" />
            <path className="ln-hoop" d="M6.5 28.4 Q 15 30.3 23.5 28.4" />
            <path
              className="ln-body-frame"
              d="M7.2 20.4 C 6.2 26.4 6.2 33.2 7.2 39.2 H 22.8 C 23.8 33.2 23.8 26.4 22.8 20.4 Z"
            />
            <rect className="ln-silk" x="6.5" y="18" width="17" height="2.8" rx="0.9" />
            <rect className="ln-silk" x="6.5" y="38.8" width="17" height="2.8" rx="0.9" />
            <rect className="ln-rim" x="7.6" y="41.6" width="14.8" height="2.8" rx="1.1" fill="url(#ln-small-cap)" />
            <circle className="ln-bead" cx="15" cy="47.2" r="1.7" />
            <path
              className="ln-tassel"
              d="M15 49.2 C 14.2 53 13.2 58 12.4 62.4 M15 49.2 C 14.8 54 14.6 59 14.5 64 M15 49.2 V 64.6 M15 49.2 C 15.2 54 15.4 59 15.5 64 M15 49.2 C 15.8 53 16.8 58 17.6 62.4"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
