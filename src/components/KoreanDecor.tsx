/**
 * Korean visual accents for the home hero (no external assets — inline SVG + CSS only).
 *
 * - `HeroInk`: a faint ink-wash landscape (rounded peaks, mist, pines, a full moon) on hanji.
 *   Purely decorative (aria-hidden) and painted behind the hero copy at low opacity so the
 *   headline keeps its contrast.
 * - `BookPlate`: a vertical old-book spine label (四柱備忘) with a small cinnabar seal,
 *   pinned to the top-right of the hero copy.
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
