#!/usr/bin/env python3
"""SajuMemo traditional oracles (오방기 · 쌀점 · 윷점) verification — local dist or live URL.

Usage: python3 verify_oracle.py [--url URL] [--shots DIR] [--tag local]
Without --url it serves SAJUMEMO_DIST at http://127.0.0.1:4198/sajumemo/.
"""
import argparse
import functools
import http.server
import json
import os
import re
import shutil
import sys
import tempfile
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.environ.get('SAJUMEMO_DIST', '/workspace/sajumemo/dist')
SHOTS = '/workspace/tmp/oracle-shots'
DOWNLOAD_DIR = '/workspace/downloads'
HANGUL = re.compile('[\uac00-\ud7a3]')
SHOTS_DIR = '/workspace/tmp/oracle-shots'

RESULTS = []


def check(name, cond, detail=''):
    RESULTS.append((name, bool(cond), detail))
    print(('PASS ' if cond else 'FAIL ') + name + ((' — ' + str(detail)) if (detail and not cond) else ''))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server(port):
    site = tempfile.mkdtemp(prefix='sajumemo-oracle-site-')
    shutil.copytree(DIST, os.path.join(site, 'sajumemo'))
    handler = functools.partial(Quiet, directory=site)
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, site


class PageLog:
    def __init__(self, page, base_root):
        self.console_errors = []
        self.page_errors = []
        self.failed = []
        self.external = []
        self.requests = 0
        page.on('console', self._console)
        page.on('pageerror', lambda e: self.page_errors.append(str(e)))
        page.on('requestfailed', lambda r: self.failed.append(f'{r.method} {r.url} {r.failure}'))
        page.on('request', lambda r: self._request(r, base_root))

    def _console(self, msg):
        if msg.type == 'error':
            self.console_errors.append(msg.text)

    def _request(self, r, base_root):
        self.requests += 1
        u = r.url
        if u.startswith(base_root) or u.startswith('data:') or u.startswith('blob:'):
            return
        self.external.append(u)


def overflow(page):
    d = page.evaluate("() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, iw: window.innerWidth})")
    return d['sw'] <= d['iw'] + 1, d


def canvas_stats(page):
    return page.evaluate(
        """() => {
          const c = document.querySelector('[data-testid="oracle-share-canvas"]');
          if (!c) return { missing: true };
          const ctx = c.getContext('2d');
          const d = ctx.getImageData(0, 0, c.width, c.height).data;
          let dark = 0, red = 0, n = 0;
          for (let i = 0; i < d.length; i += 4 * 97) {
            n++;
            if (d[i] < 90 && d[i+1] < 90 && d[i+2] < 90) dark++;
            if (d[i] > 130 && d[i] < 190 && d[i+1] < 90 && d[i+2] < 80) red++;
          }
          return { w: c.width, h: c.height, sampled: n, dark, red, bytes: c.toDataURL('image/png').length };
        }"""
    )


def download_card(page, save_as):
    try:
        with page.expect_download(timeout=15000) as dl:
            page.click('[data-testid="oracle-download-card"]')
        download = dl.value
        download.save_as(save_as)
        return download.suggested_filename, os.path.getsize(save_as)
    except Exception as e:  # noqa
        return None, str(e)


def rice_state(page):
    return page.evaluate(
        """() => {
          const stage = document.querySelector('[data-testid="rice-stage"]');
          const grains = [...document.querySelectorAll('.rice-grain')];
          const countEl = document.querySelector('[data-testid="rice-count"]');
          const rect = stage.getBoundingClientRect();
          const scx = rect.left + rect.width / 2, scy = rect.top + rect.height / 2;
          let outsidePile = 0, visible = 0, insideStage = 0;
          for (const g of grains) {
            const r = g.getBoundingClientRect();
            const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            const d = Math.hypot(cx - scx, cy - scy);
            if (d > rect.width * 0.25) outsidePile++;
            if (r.width > 0 && r.height > 0) visible++;
            const outer = document.querySelector('.rice-stage').getBoundingClientRect();
            if (cx >= outer.left && cx <= outer.right && cy >= outer.top && cy <= outer.bottom) insideStage++;
          }
          const pileCount = document.querySelectorAll('.rice-pile-grain').length;
          return {
            shown: countEl ? Number(countEl.textContent.trim()) : null,
            dom: grains.length, outsidePile, visible, insideStage,
            dataCount: Number(stage.dataset.count),
            pileCount,
            stageSize: Math.round(rect.width),
            grainTestids: document.querySelectorAll('[data-testid="rice-grain"]').length
          };
        }"""
    )


def storage_snapshot(page):
    return page.evaluate(
        "() => ({local: Object.keys(localStorage).sort(), session: Object.keys(sessionStorage).sort()})"
    )


def main_text(page):
    return page.inner_text('main')


def shot_at_result(page, selector, path):
    """Scroll so the result heading sits just below the sticky header, then shoot the viewport."""
    page.evaluate(
        """(sel) => {
          const el = document.querySelector(sel);
          if (!el) return;
          const y = el.getBoundingClientRect().top + window.scrollY - 76;
          window.scrollTo(0, Math.max(0, y));
        }""",
        selector,
    )
    page.wait_for_timeout(300)
    page.screenshot(path=path)


def parse_slot(text):
    """'개 · 2' → ('개', 2)"""
    parts = [p.strip() for p in text.split('·')]
    if len(parts) != 2:
        return None, None
    try:
        return parts[0], int(parts[1])
    except ValueError:
        return parts[0], None


KO_NAMES = {'blue': '청기', 'red': '홍기', 'yellow': '황기', 'white': '백기', 'black': '흑기'}
EN_NAMES = {'blue': 'Blue Flag', 'red': 'Red Flag', 'yellow': 'Yellow Flag', 'white': 'White Flag', 'black': 'Black Flag'}
JA_NAMES = {'blue': '青旗', 'red': '赤旗', 'yellow': '黄旗', 'white': '白旗', 'black': '黒旗'}
FLAT_FOR = {'도': 1, '개': 2, '걸': 3, '윷': 4, '모': 0}
GRADES_KO = ['대길', '길', '평', '소흉', '흉']
GRADES_JA = ['大吉', '吉', '平', '小凶', '凶']
GRADES_EN = ['Great fortune', 'Good', 'Even', 'Slight caution', 'Caution']

HUB_SHOT = os.path.join(DOWNLOAD_DIR, '_sajumemo_oracle_hub_ko_20261227.png')
OBANGGI_SHOT = os.path.join(DOWNLOAD_DIR, '_sajumemo_oracle_obanggi_20261227.png')
RICE_SHOT = os.path.join(DOWNLOAD_DIR, '_sajumemo_oracle_rice_20261227.png')
YUT_SHOT = os.path.join(DOWNLOAD_DIR, '_sajumemo_oracle_yut_20261227.png')


def check_oracle_monetization(page, prefix, lang, result_testid):
    """Support card, hidden ad marker and the configured affiliate card under an oracle result."""
    coffee = {'ko': '커피', 'en': 'coffee', 'ja': 'コーヒー'}.get(lang, '커피')
    soon = {'ko': '준비 중', 'en': 'not open yet', 'ja': '準備中'}.get(lang, '준비 중')
    support = page.inner_text('[data-testid="support-card"]')
    btn = page.locator('[data-testid="support-coffee"]')
    in_result = page.locator(f'[data-testid="{result_testid}"] [data-testid="support-card"]').count() == 1
    check(f'{prefix}A support card sits inside the oracle result/share area with a coffee button (off until configured)',
          in_result and coffee in support and soon in support and btn.count() == 1 and btn.is_disabled() and btn.get_attribute('href') is None,
          support.replace('\n', ' ')[:140])
    ad = page.locator('[data-testid="ad-slot-oracle"]')
    order = page.evaluate(
        """(rid) => { const r = document.querySelector(`[data-testid="${rid}"]`); const n = r && r.nextElementSibling; return n ? (n.getAttribute('data-testid') || '') : ''; }""",
        result_testid,
    )
    check(f'{prefix}B oracle ad slot marker comes right after the result card, hidden while unconfigured',
          ad.count() == 1 and ad.get_attribute('data-ad-slot') == 'oracle' and ad.get_attribute('data-ad-provider') == 'none' and not ad.is_visible() and order == 'ad-slot-oracle',
          f'count={ad.count()} next={order}')
    aff = page.locator('[data-testid="affiliate-slot-oracle"]')
    aff_link = page.locator('[data-testid="affiliate-slot-oracle"] [data-testid="affiliate-link"]')
    aff_disc = page.locator('[data-testid="affiliate-slot-oracle"] [data-testid="affiliate-disclosure"]')
    expected_disc = {
        'ko': '이 포스팅/링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.',
        'en': 'This post/link is part of Coupang Partners activity',
        'ja': 'この投稿／リンクはCoupang Partners（クーパンパートナーズ）活動の一環であり',
    }.get(lang, '쿠팡 파트너스')
    aff_disc_text = aff_disc.inner_text() if aff_disc.count() else ''
    check(f'{prefix}C oracle affiliate card visible with Coupang link, target/rel and {lang} disclosure',
          aff.count() == 1 and aff.get_attribute('data-affiliate-slot') == 'oracle' and aff.get_attribute('data-affiliate-provider') == 'coupang' and aff.is_visible()
          and aff_link.count() == 1 and aff_link.is_visible() and aff_link.get_attribute('href') == 'https://link.coupang.com/a/jtAaBxA6yi'
          and aff_link.get_attribute('target') == '_blank' and (aff_link.get_attribute('rel') or '').split() == ['noopener', 'noreferrer', 'sponsored']
          and aff_disc.count() == 1 and aff_disc.is_visible() and expected_disc in aff_disc_text,
          aff_disc_text.replace('\n', ' ')[:200])
    ok, d = overflow(page)
    check(f'{prefix}D oracle result with support/ad/affiliate slots no horizontal overflow', ok, d)


def run_obanggi_flow(page, tag_prefix, lang, expected_names, shot=None, name_map=None):
    page.click('[data-testid="oracle-card-obanggi"]')
    page.wait_for_selector('[data-testid="oracle-obanggi-page"]')
    page.wait_for_timeout(250)
    flags = page.locator('[data-testid^="obanggi-flag-"]').count()
    check(f'{tag_prefix}01 obanggi page shows the 5 rolled flags', flags == 5, flags)
    check(f'{tag_prefix}02 nothing picked before draw', page.locator('[data-testid="obanggi-flag-"][data-picked="true"], [data-picked="true"]').count() == 0)
    ok, d = overflow(page)
    check(f'{tag_prefix}03 obanggi idle no horizontal overflow', ok, d)

    page.click('[data-testid="obanggi-draw"]')
    page.wait_for_selector('[data-testid="obanggi-result"]', timeout=6000)
    page.wait_for_timeout(450)

    picked = page.locator('[data-picked="true"]')
    check(f'{tag_prefix}04 exactly one flag is picked after drawing', picked.count() == 1, picked.count())
    picked_id = picked.first.get_attribute('data-testid') if picked.count() else ''
    color = picked_id.replace('obanggi-flag-', '')
    name = page.inner_text('[data-testid="obanggi-name"]')
    expected_for_color = (name_map or KO_NAMES).get(color)
    check(f'{tag_prefix}05 picked flag matches the result name', expected_for_color == name, f'{picked_id} -> {name}')
    check(f'{tag_prefix}06 result name is one of the five colours', name in expected_names, name)
    fields = {
        'direction': page.inner_text('[data-testid="obanggi-direction"]'),
        'element': page.inner_text('[data-testid="obanggi-element"]'),
        'keyword': page.inner_text('[data-testid="obanggi-keyword"]'),
        'energy': page.inner_text('[data-testid="obanggi-energy"]'),
        'advice': page.inner_text('[data-testid="obanggi-advice"]'),
        'caution': page.inner_text('[data-testid="obanggi-caution"]'),
        'action': page.inner_text('[data-testid="obanggi-action"]'),
        'body': page.inner_text('[data-testid="obanggi-body"]'),
    }
    check(f'{tag_prefix}07 result has direction / element / keyword / energy / advice / caution / action / body',
          all(v.strip() for v in fields.values()), {k: len(v) for k, v in fields.items()})
    check(f'{tag_prefix}08 advice and caution spell out traditional guidance and a caution',
          len(fields['advice']) >= 12 and len(fields['caution']) >= 8)

    st = canvas_stats(page)
    check(f'{tag_prefix}09 share card canvas 1080x1080 painted', st.get('w') == 1080 and st.get('h') == 1080 and st.get('dark', 0) > 10 and st.get('red', 0) > 10, st)

    fname, size = download_card(page, os.path.join(SHOTS_DIR, f'oracle-card-obanggi-{lang}.png'))
    check(f'{tag_prefix}10 share card PNG downloaded with colour filename',
          bool(fname) and re.match(r'^sajumemo-obanggi-(blue|red|yellow|white|black)\.png$', fname) is not None and fname == f'sajumemo-obanggi-{color}.png' and isinstance(size, int) and size > 20000,
          f'{fname} / {size}')
    ok, d = overflow(page)
    check(f'{tag_prefix}11 obanggi result no horizontal overflow', ok, d)
    check_oracle_monetization(page, f'{tag_prefix}11', lang, 'obanggi-result')

    if shot:
        shot_at_result(page, '[data-testid="obanggi-result"]', shot)

    # draw again
    before = color
    page.click('[data-testid="obanggi-again"]')
    page.wait_for_selector('[data-testid="obanggi-result"]', timeout=6000)
    page.wait_for_timeout(450)
    picked2 = page.locator('[data-picked="true"]')
    check(f'{tag_prefix}12 draw again gives another result and still exactly one picked flag',
          picked2.count() == 1 and page.locator('[data-testid="obanggi-result"]').count() == 1,
          f'before={before} after={picked2.first.get_attribute("data-testid") if picked2.count() else None}')
    return name


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default=None)
    ap.add_argument('--shots', default=SHOTS)
    ap.add_argument('--tag', default='local')
    args = ap.parse_args()
    shots = args.shots
    global SHOTS_DIR
    SHOTS_DIR = shots
    os.makedirs(shots, exist_ok=True)
    os.makedirs(DOWNLOAD_DIR, exist_ok=True)

    httpd = None
    site = None
    if args.url:
        base = args.url if args.url.endswith('/') else args.url + '/'
    else:
        port = 4198
        httpd, site = start_server(port)
        base = f'http://127.0.0.1:{port}/sajumemo/'
    base_root = base
    print('BASE', base)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            env={**os.environ, 'FONTCONFIG_FILE': os.path.join(ROOT, 'fonts.conf')},
        )

        # ------------------------------------------------------------ A: Korean mobile, light (full oracle flows)
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', color_scheme='light', device_scale_factor=2, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        log = PageLog(page, base_root)

        # --- home entry
        page.goto(base, wait_until='networkidle')
        page.wait_for_selector('[data-testid="home-page"]')
        page.wait_for_timeout(200)
        check('A01 home has the oracle teaser section under the hero', page.locator('[data-testid="home-oracles"]').count() == 1)
        check('A02 home teaser links to the three oracles and the hub',
              page.locator('[data-testid="home-oracle-obanggi"]').count() == 1
              and page.locator('[data-testid="home-oracle-rice"]').count() == 1
              and page.locator('[data-testid="home-oracle-yut"]').count() == 1
              and page.locator('[data-testid="home-oracle-all"]').count() == 1)
        check('A03 home teaser says 전통 점 and stays free of sign-up',
              '전통 점' in page.inner_text('[data-testid="home-oracles"]') and '무료' in page.inner_text('[data-testid="home-oracles"]'))
        ok, d = overflow(page)
        check('A04 home with oracle teaser no horizontal overflow (390)', ok, d)
        # the Saju form still works on the same page
        check('A05 Saju chart form still present untouched on home', page.locator('#birth-form').count() == 1 and page.locator('[data-testid="submit-chart"]').count() == 1)

        page.click('[data-testid="home-oracle-all"]')
        page.wait_for_selector('[data-testid="oracle-hub-page"]')
        page.wait_for_timeout(250)
        hub_text = main_text(page)
        check('A06 hub lists the three oracles in order',
              page.locator('.oracle-card').count() == 3
              and '오방기 뽑기' in hub_text and '쌀점 · 척미점' in hub_text and '윷점 · 64괘' in hub_text)
        check('A07 hub explains that questions and results are not saved',
              '저장하지' in hub_text and '새로고침' in hub_text and '전송되지' in hub_text)
        check('A08 hub shows the entertainment disclaimer', '중요한 결정은 스스로' in hub_text)
        ok, d = overflow(page)
        check('A09 hub no horizontal overflow (390)', ok, d)
        page.screenshot(path=HUB_SHOT)
        page.screenshot(path=os.path.join(shots, 'hub-ko-390.png'), full_page=True)

        # --- ① 오방기
        ob_name = run_obanggi_flow(page, 'A10.', 'ko', list(KO_NAMES.values()), shot=OBANGGI_SHOT)
        page.click('[data-testid="oracle-cta-saju"]')
        page.wait_for_selector('[data-testid="home-page"]')
        page.wait_for_timeout(700)
        active = page.evaluate('document.activeElement ? document.activeElement.id : ""')
        check('A10.13 "내 사주로 더 깊이 보기" goes home and focuses the Saju form', active == 'nickname',
              f'active={active} hash={page.evaluate("location.hash")}')

        # --- ② 쌀점
        page.goto(base + '#/oracle/rice')
        page.wait_for_selector('[data-testid="oracle-rice-page"]')
        page.wait_for_timeout(250)
        check('A14 rice page title & optional question input', '쌀점' in page.inner_text('[data-testid="oracle-title"]') and page.locator('[data-testid="rice-question-input"]').count() == 1)
        check('A15 rice page has three quick question chips',
              page.locator('[data-testid^="rice-chip-"]').count() == 3
              and page.inner_text('[data-testid="rice-chip-0"]') == '연락해 볼까?'
              and page.inner_text('[data-testid="rice-chip-1"]') == '지금 결정해도 될까?'
              and page.inner_text('[data-testid="rice-chip-2"]') == '이번 주 흐름은?')
        page.click('[data-testid="rice-chip-0"]')
        check('A16 quick question chip fills the input', page.input_value('[data-testid="rice-question-input"]') == '연락해 볼까?')
        custom_q = '이번 주에 연락이 올까?'
        page.fill('[data-testid="rice-question-input"]', custom_q)
        before_store = storage_snapshot(page)
        check('A17 typed question is not written to localStorage or sessionStorage',
              before_store['session'] == [] and all(k in ('sajumemo:lang', 'sajumemo:theme') for k in before_store['local']), before_store)

        page.click('[data-testid="rice-scatter"]')
        page.wait_for_selector('[data-testid="rice-result"]', timeout=6000)
        page.wait_for_timeout(900)
        rs = rice_state(page)
        check('A18 shown count is inside 1..24', rs['shown'] is not None and 1 <= rs['shown'] <= 24, rs)
        check('A19 rendered scattered grains == shown count == data-count', rs['dom'] == rs['shown'] == rs['dataCount'] and rs['grainTestids'] == rs['shown'], rs)
        check('A20 every rendered grain sits outside the centre pile and inside the bowl', rs['outsidePile'] == rs['shown'] and rs['insideStage'] == rs['shown'] and rs['visible'] == rs['shown'], rs)
        check('A21 centre pile is decorative only (not .rice-grain)', rs['pileCount'] > 0 and rs['dom'] == rs['shown'], rs)

        count = rs['shown']
        parity_text = page.inner_text('[data-testid="rice-parity"]')
        odd_even = page.inner_text('[data-testid="rice-odd-even"]')
        if count % 2 == 1:
            check('A22 odd count → 홀수 · 陽 · 나아가기', '홀수' in odd_even and '陽' in parity_text and '나아가기' in parity_text, f'{count}: {odd_even} / {parity_text}')
        else:
            check('A22 even count → 짝수 · 陰 · 멈추고 살피기', '짝수' in odd_even and '陰' in parity_text and '멈추고' in parity_text and '살피기' in parity_text, f'{count}: {odd_even} / {parity_text}')
        ranges = [(1, 6, '1–6알', '씨앗'), (7, 12, '7–12알', '싹'), (13, 18, '13–18알', '줄기'), (19, 24, '19–24알', '열매')]
        exp_span, exp_label = next((s, l) for lo, hi, s, l in ranges if lo <= count <= hi)
        range_text = page.inner_text('[data-testid="rice-range"]')
        check('A23 range chip matches the count band', exp_span in range_text and exp_label in range_text, f'{count}: {range_text}')

        check('A24 the typed question is echoed back (memory only)', custom_q in page.inner_text('[data-testid="rice-question-echo"]'))
        check('A25 result shows reading title, meaning and action',
              len(page.inner_text('[data-testid="rice-title"]')) > 2 and len(page.inner_text('[data-testid="rice-meaning"]')) > 20 and len(page.inner_text('[data-testid="rice-action"]')) > 10)
        after_store = storage_snapshot(page)
        check('A26 no question or result stored after scattering', after_store == before_store, after_store)

        st = canvas_stats(page)
        check('A27 rice share card canvas 1080x1080 painted', st.get('w') == 1080 and st.get('h') == 1080 and st.get('dark', 0) > 10 and st.get('red', 0) > 10, st)
        fname, size = download_card(page, os.path.join(shots, 'oracle-card-rice-ko.png'))
        check('A28 rice share card PNG downloaded with count filename',
              fname == f'sajumemo-rice-{count}.png' and isinstance(size, int) and size > 20000, f'{fname} / {size}')
        ok, d = overflow(page)
        check('A29 rice result no horizontal overflow (390)', ok, d)
        check_oracle_monetization(page, 'A29', 'ko', 'rice-result')

        shot_at_result(page, '[data-testid="rice-result"]', RICE_SHOT)

        # scatter repeatedly: invariant must hold every time
        all_ok = True
        seen = {count}
        detail = []
        for i in range(5):
            page.click('[data-testid="rice-again"]')
            page.wait_for_selector('[data-testid="rice-result"]', timeout=6000)
            page.wait_for_timeout(750)
            s2 = rice_state(page)
            seen.add(s2['shown'])
            good = s2['dom'] == s2['shown'] == s2['dataCount'] and s2['outsidePile'] == s2['shown'] and 1 <= s2['shown'] <= 24
            if not good:
                all_ok = False
                detail.append(s2)
            p2 = page.inner_text('[data-testid="rice-parity"]')
            if s2['shown'] % 2 == 1 and not ('陽' in p2 and '나아가기' in p2):
                all_ok = False
                detail.append(('parity-odd', s2, p2))
            if s2['shown'] % 2 == 0 and not ('陰' in p2 and '멈추고' in p2):
                all_ok = False
                detail.append(('parity-even', s2, p2))
        check('A30 five more scatters: rendered grains == shown count and parity holds every time', all_ok, detail)
        check('A31 scatter results vary (not a fixed number)', len(seen) > 1, sorted(seen))

        # leaving the page drops the in-memory question
        page.click('[data-testid="rice-again"]') if page.locator('[data-testid="rice-again"]').count() else None
        page.wait_for_selector('[data-testid="rice-result"]', timeout=6000)
        page.goto(base + '#/oracle')
        page.wait_for_selector('[data-testid="oracle-hub-page"]')
        page.goto(base + '#/oracle/rice')
        page.wait_for_selector('[data-testid="oracle-rice-page"]')
        page.wait_for_timeout(200)
        check('A32 question input is empty again after re-entering (nothing persisted)', page.input_value('[data-testid="rice-question-input"]') == '')
        check('A33 rice page back at idle (no leftover result)', page.locator('[data-testid="rice-result"]').count() == 0 and page.locator('.rice-grain').count() == 0)

        # --- ③ 윷점
        page.goto(base + '#/oracle/yut')
        page.wait_for_selector('[data-testid="oracle-yut-page"]')
        page.wait_for_timeout(250)
        check('A34 yut page shows 4 sticks and 3 empty slots',
              page.locator('[data-testid^="yut-stick-"]').count() == 4
              and page.locator('.yut-slot.is-empty').count() == 3
              and page.locator('.yut-slot.is-filled').count() == 0)
        ok, d = overflow(page)
        check('A35 yut idle no horizontal overflow (390)', ok, d)

        page.click('[data-testid="yut-throw"]')
        page.wait_for_selector('.yut-slot.is-filled', timeout=5000)
        page.wait_for_timeout(250)
        v1 = page.inner_text('[data-testid="yut-slot-value-1"]')
        lbl1, num1 = parse_slot(v1)
        flats = page.evaluate("() => [...document.querySelectorAll('[data-testid^=\"yut-stick-\"]')].map(e => e.dataset.flat)")
        flat_count = sum(1 for f in flats if f == '1')
        check('A36 throw 1: slot shows a yut result and its number (도1·개2·걸3·윷·모4)',
              lbl1 in FLAT_FOR and num1 == {'도': 1, '개': 2, '걸': 3, '윷': 4, '모': 4}.get(lbl1), v1)
        check('A37 the four sticks shown match the throw (flat-up count)', len(flats) == 4 and FLAT_FOR.get(lbl1) == flat_count, f'{v1} flats={flats}')
        check('A38 throw button advances to (2/3)', '(2/3)' in page.inner_text('[data-testid="yut-throw"]'), page.inner_text('[data-testid="yut-throw"]'))

        page.click('[data-testid="yut-throw"]')
        page.wait_for_function("() => document.querySelectorAll('.yut-slot.is-filled').length === 2", timeout=5000)
        page.wait_for_timeout(200)
        page.click('[data-testid="yut-throw"]')
        page.wait_for_selector('[data-testid="yut-result"]', timeout=6000)
        page.wait_for_timeout(450)
        vals = [page.inner_text(f'[data-testid="yut-slot-value-{i}"]') for i in (1, 2, 3)]
        parsed = [parse_slot(v) for v in vals]
        code = page.inner_text('[data-testid="yut-code"]').replace('\n', '').strip()
        check('A39 three throws fill 상괘·중괘·하괘 with valid results', all(p[0] in FLAT_FOR and p[1] in (1, 2, 3, 4) for p in parsed), vals)
        check('A40 gua code is 3 digits 111~444 built from the three throws',
              re.match(r'^[1-4]{3}$', code) is not None and code == ''.join(str(p[1]) for p in parsed), f'{code} vs {parsed}')
        yname = page.inner_text('[data-testid="yut-name"]')
        ygrade = page.inner_text('[data-testid="yut-grade"]')
        yone = page.inner_text('[data-testid="yut-oneline"]')
        ybody = page.inner_text('[data-testid="yut-body"]')
        yadv = page.inner_text('[data-testid="yut-advice"]')
        check('A41 result shows name, 4-character hanja, grade, one-liner, 2+ sentence body and advice',
              len(yname) > 2 and any(g in ygrade for g in GRADES_KO) and len(yone) > 5 and len(ybody) > 30 and len(yadv) > 10,
              f'{yname} / {ygrade}')
        hanja = page.inner_text('[data-testid="yut-result"] .yut-hanja')
        check('A42 result shows the traditional 4-character hanja 점사', len(hanja.strip()) == 4, hanja)
        check('A43 advice label is 이달의 조언 and body has at least two sentences',
              '이달의 조언' in yadv and ybody.count('.') >= 2, ybody[:60])

        st = canvas_stats(page)
        check('A44 yut share card canvas 1080x1080 painted', st.get('w') == 1080 and st.get('h') == 1080 and st.get('dark', 0) > 10 and st.get('red', 0) > 10, st)
        fname, size = download_card(page, os.path.join(shots, 'oracle-card-yut-ko.png'))
        check('A45 yut share card PNG downloaded with gua code filename',
              fname == f'sajumemo-yut-{code}.png' and isinstance(size, int) and size > 20000, f'{fname} / {size}')
        ok, d = overflow(page)
        check('A46 yut result no horizontal overflow (390)', ok, d)
        check_oracle_monetization(page, 'A46', 'ko', 'yut-result')

        shot_at_result(page, '[data-testid="yut-result"]', YUT_SHOT)

        # 3번 한 번에 던지기
        page.click('[data-testid="yut-again"]')
        page.wait_for_selector('.yut-slot.is-empty', timeout=3000)
        check('A47 다시 던지기 resets the slots and removes the result',
              page.locator('.yut-slot.is-empty').count() == 3 and page.locator('[data-testid="yut-result"]').count() == 0)
        page.click('[data-testid="yut-throw-all"]')
        page.wait_for_selector('[data-testid="yut-result"]', timeout=6000)
        page.wait_for_timeout(300)
        code2 = page.inner_text('[data-testid="yut-code"]').replace('\n', '').strip()
        check('A48 "3번 한 번에 던지기" fills all three slots and yields a valid code',
              page.locator('.yut-slot.is-filled').count() == 3 and re.match(r'^[1-4]{3}$', code2) is not None, code2)

        check('A49 zero console errors (ko mobile)', log.console_errors == [], log.console_errors[:3])
        check('A50 zero page errors (ko mobile)', log.page_errors == [], log.page_errors[:3])
        check('A51 zero failed requests (ko mobile)', log.failed == [], log.failed[:3])
        check('A52 zero external requests (ko mobile)', log.external == [], log.external[:5])
        ctx.close()

        # ------------------------------------------------------------ B: English mobile
        ctx2 = browser.new_context(viewport={'width': 390, 'height': 844}, locale='en-US', color_scheme='light', device_scale_factor=2, is_mobile=True, has_touch=True)
        page2 = ctx2.new_page()
        log2 = PageLog(page2, base_root)
        page2.goto(base, wait_until='networkidle')
        page2.wait_for_selector('[data-testid="home-page"]')
        page2.wait_for_timeout(200)
        home_en = page2.inner_text('[data-testid="home-oracles"]')
        home_en_l = home_en.lower()
        check('B01 EN home teaser names the traditional oracles', 'traditional oracles' in home_en_l and 'obanggi' in home_en_l, home_en[:80])
        ok, d = overflow(page2)
        check('B02 EN home no horizontal overflow (390)', ok, d)

        page2.goto(base + '#/oracle')
        page2.wait_for_selector('[data-testid="oracle-hub-page"]')
        page2.wait_for_timeout(200)
        hub_en = main_text(page2)
        check('B03 EN hub names Obanggi Flag Pull, Rice Grain Oracle, Yut Sticks Oracle',
              'Obanggi Flag Pull' in hub_en and 'Rice Grain Oracle' in hub_en and 'Yut Sticks Oracle' in hub_en)
        ok, d = overflow(page2)
        check('B04 EN hub no horizontal overflow (390)', ok, d)

        en_name = run_obanggi_flow(page2, 'B05.', 'en', ['Blue Flag', 'Red Flag', 'Yellow Flag', 'White Flag', 'Black Flag'], name_map=EN_NAMES)

        page2.goto(base + '#/oracle/rice')
        page2.wait_for_selector('[data-testid="oracle-rice-page"]')
        page2.wait_for_timeout(200)
        check('B05.13 EN rice quick chips', page2.inner_text('[data-testid="rice-chip-0"]') == 'Should I reach out?' and page2.locator('[data-testid^="rice-chip-"]').count() == 3)
        page2.click('[data-testid="rice-scatter"]')
        page2.wait_for_selector('[data-testid="rice-result"]', timeout=6000)
        page2.wait_for_timeout(800)
        rs_en = rice_state(page2)
        par_en = page2.inner_text('[data-testid="rice-parity"]')
        expect_par = 'Yang · Go ahead' if rs_en['shown'] % 2 == 1 else 'Yin · Pause and look'
        check('B05.14 EN rice: grain count matches and parity copy is English',
              rs_en['dom'] == rs_en['shown'] == rs_en['dataCount'] and par_en.strip() == expect_par, f"{rs_en} / {par_en}")
        check('B05.15 EN rice: reading title, meaning and action in English',
              len(page2.inner_text('[data-testid="rice-title"]')) > 5 and len(page2.inner_text('[data-testid="rice-meaning"]')) > 30 and 'grains' in page2.inner_text('[data-testid="rice-range"]'))
        check('B05.16 EN rice: no Korean text leaked into the result',
              not HANGUL.search(main_text(page2)), HANGUL.findall(main_text(page2))[:5])
        st = canvas_stats(page2)
        check('B05.17 EN rice share canvas painted', st.get('w') == 1080 and st.get('dark', 0) > 10, st)
        fname, size = download_card(page2, os.path.join(shots, 'oracle-card-rice-en.png'))
        check('B05.17b EN rice share card PNG downloaded', fname == f'sajumemo-rice-{rs_en["shown"]}.png' and isinstance(size, int) and size > 20000, f'{fname} / {size}')

        page2.goto(base + '#/oracle/yut')
        page2.wait_for_selector('[data-testid="oracle-yut-page"]')
        page2.wait_for_timeout(200)
        page2.click('[data-testid="yut-throw-all"]')
        page2.wait_for_selector('[data-testid="yut-result"]', timeout=6000)
        page2.wait_for_timeout(400)
        code_en = page2.inner_text('[data-testid="yut-code"]').replace('\n', '').strip()
        check('B05.18 EN yut: 3-throw result with a 111~444 code and English grade',
              re.match(r'^[1-4]{3}$', code_en) is not None and any(g in page2.inner_text('[data-testid="yut-grade"]') for g in GRADES_EN), f'{code_en} / {page2.inner_text("[data-testid=\"yut-grade\"]")}')
        en_yut_main = main_text(page2)
        check('B05.19 EN yut: English copy only (no Korean text leaked)', not HANGUL.search(en_yut_main) and 'ADVICE FOR THIS MONTH' in en_yut_main.upper(), HANGUL.findall(en_yut_main)[:5])
        ok, d = overflow(page2)
        check('B05.20 EN yut result no horizontal overflow (390)', ok, d)
        st = canvas_stats(page2)
        fname, size = download_card(page2, os.path.join(shots, 'oracle-card-yut-en.png'))
        check('B05.20b EN yut share card PNG downloaded', st.get('w') == 1080 and fname == f'sajumemo-yut-{code_en}.png' and isinstance(size, int) and size > 20000, f'{fname} / {size}')
        check('B05.21 zero console errors (en mobile)', log2.console_errors == [], log2.console_errors[:3])
        check('B05.22 zero page errors (en mobile)', log2.page_errors == [], log2.page_errors[:3])
        check('B05.23 zero external requests (en mobile)', log2.external == [], log2.external[:5])
        page2.screenshot(path=os.path.join(shots, 'yut-en-390.png'))
        ctx2.close()

        # ------------------------------------------------------------ C: Japanese mobile
        ctx3 = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ja-JP', color_scheme='light', device_scale_factor=2, is_mobile=True, has_touch=True)
        page3 = ctx3.new_page()
        log3 = PageLog(page3, base_root)
        page3.goto(base, wait_until='networkidle')
        page3.wait_for_selector('[data-testid="home-page"]')
        page3.wait_for_timeout(200)
        check('C01 ja auto-detected from browser language', page3.get_attribute('[data-testid="lang-ja"]', 'aria-pressed') == 'true' and page3.evaluate('document.documentElement.lang') == 'ja')
        home_ja = page3.inner_text('[data-testid="home-oracles"]')
        check('C02 JA home teaser says 伝統占い', '伝統占い' in home_ja)
        ok, d = overflow(page3)
        check('C03 JA home no horizontal overflow (390)', ok, d)

        page3.goto(base + '#/oracle')
        page3.wait_for_selector('[data-testid="oracle-hub-page"]')
        page3.wait_for_timeout(200)
        hub_ja = main_text(page3)
        check('C04 JA hub names 五方旗引き · 米占い · ユッ占い 64卦',
              '五方旗引き' in hub_ja and '米占い' in hub_ja and 'ユッ占い' in hub_ja and '64卦' in hub_ja)
        check('C05 JA hub has zero Hangul syllables', not HANGUL.search(hub_ja), HANGUL.findall(hub_ja)[:5])
        ok, d = overflow(page3)
        check('C06 JA hub no horizontal overflow (390)', ok, d)
        page3.screenshot(path=os.path.join(shots, 'hub-ja-390.png'), full_page=True)

        ja_name = run_obanggi_flow(page3, 'C07.', 'ja', ['青旗', '赤旗', '黄旗', '白旗', '黒旗'], name_map=JA_NAMES)
        ob_ja_main = main_text(page3)
        check('C07.13 JA obanggi result is Japanese only (no Hangul)', not HANGUL.search(ob_ja_main), HANGUL.findall(ob_ja_main)[:5])

        page3.goto(base + '#/oracle/rice')
        page3.wait_for_selector('[data-testid="oracle-rice-page"]')
        page3.wait_for_timeout(200)
        check('C07.14 JA rice chips', page3.locator('[data-testid^="rice-chip-"]').count() == 3 and page3.inner_text('[data-testid="rice-chip-0"]') == '連絡してみてもいい？')
        page3.click('[data-testid="rice-scatter"]')
        page3.wait_for_selector('[data-testid="rice-result"]', timeout=6000)
        page3.wait_for_timeout(800)
        rs_ja = rice_state(page3)
        par_ja = page3.inner_text('[data-testid="rice-parity"]')
        oe_ja = page3.inner_text('[data-testid="rice-odd-even"]')
        exp_ok = ('奇数' in oe_ja and '陽' in par_ja and '進む' in par_ja) if rs_ja['shown'] % 2 == 1 else ('偶数' in oe_ja and '陰' in par_ja and '立ち止まって' in par_ja)
        check('C07.15 JA rice: rendered grains == shown count and 奇数/偶数 · 陽/陰 copy',
              rs_ja['dom'] == rs_ja['shown'] == rs_ja['dataCount'] and exp_ok, f'{rs_ja} / {oe_ja} / {par_ja}')
        rice_ja_main = main_text(page3)
        check('C07.16 JA rice result has zero Hangul syllables', not HANGUL.search(rice_ja_main), HANGUL.findall(rice_ja_main)[:5])
        st = canvas_stats(page3)
        check('C07.17 JA rice share canvas painted', st.get('w') == 1080 and st.get('dark', 0) > 10, st)
        fname, size = download_card(page3, os.path.join(shots, 'oracle-card-rice-ja.png'))
        check('C07.17b JA rice share card PNG downloaded', fname == f'sajumemo-rice-{rs_ja["shown"]}.png' and isinstance(size, int) and size > 20000, f'{fname} / {size}')

        page3.goto(base + '#/oracle/yut')
        page3.wait_for_selector('[data-testid="oracle-yut-page"]')
        page3.wait_for_timeout(200)
        page3.click('[data-testid="yut-throw-all"]')
        page3.wait_for_selector('[data-testid="yut-result"]', timeout=6000)
        page3.wait_for_timeout(400)
        code_ja = page3.inner_text('[data-testid="yut-code"]').replace('\n', '').strip()
        yut_ja_main = main_text(page3)
        check('C07.18 JA yut: 3-throw result with a valid code and Japanese grade',
              re.match(r'^[1-4]{3}$', code_ja) is not None and any(g in page3.inner_text('[data-testid="yut-grade"]') for g in GRADES_JA), f'{code_ja} / {page3.inner_text("[data-testid=\"yut-grade\"]")}')
        check('C07.19 JA yut result has zero Hangul syllables', not HANGUL.search(yut_ja_main), HANGUL.findall(yut_ja_main)[:5])
        ok, d = overflow(page3)
        check('C07.20 JA yut result no horizontal overflow (390)', ok, d)
        st = canvas_stats(page3)
        fname, size = download_card(page3, os.path.join(shots, 'oracle-card-yut-ja.png'))
        check('C07.20b JA yut share card PNG downloaded', st.get('w') == 1080 and fname == f'sajumemo-yut-{code_ja}.png' and isinstance(size, int) and size > 20000, f'{fname} / {size}')
        page3.screenshot(path=os.path.join(shots, 'yut-ja-390.png'))

        # 360px compact
        page3.set_viewport_size({'width': 360, 'height': 740})
        page3.wait_for_timeout(200)
        ok, d = overflow(page3)
        check('C08 JA yut result no horizontal overflow (360)', ok, d)
        page3.goto(base + '#/oracle/obanggi')
        page3.wait_for_selector('[data-testid="oracle-obanggi-page"]')
        page3.wait_for_timeout(200)
        ok, d = overflow(page3)
        check('C09 JA obanggi idle no horizontal overflow (360)', ok, d)
        page3.click('[data-testid="obanggi-draw"]')
        page3.wait_for_selector('[data-testid="obanggi-result"]', timeout=6000)
        page3.wait_for_timeout(400)
        ok, d = overflow(page3)
        check('C10 JA obanggi result no horizontal overflow (360)', ok, d)
        page3.goto(base + '#/oracle/rice')
        page3.wait_for_selector('[data-testid="oracle-rice-page"]')
        page3.wait_for_timeout(200)
        page3.click('[data-testid="rice-scatter"]')
        page3.wait_for_selector('[data-testid="rice-result"]', timeout=6000)
        page3.wait_for_timeout(700)
        ok, d = overflow(page3)
        check('C11 JA rice result no horizontal overflow (360)', ok, d)
        page3.goto(base + '#/oracle')
        page3.wait_for_selector('[data-testid="oracle-hub-page"]')
        page3.wait_for_timeout(200)
        ok, d = overflow(page3)
        check('C12 JA hub no horizontal overflow (360)', ok, d)

        # dark mode 390
        page3.set_viewport_size({'width': 390, 'height': 844})
        page3.click('[data-testid="theme-toggle"]')
        page3.wait_for_timeout(250)
        bg = page3.evaluate("getComputedStyle(document.body).backgroundColor")
        check('C13 dark theme applies on oracle pages', page3.evaluate('document.documentElement.dataset.theme') == 'dark' and bg == 'rgb(20, 23, 26)', bg)
        ok, d = overflow(page3)
        check('C14 JA hub dark no horizontal overflow (390)', ok, d)
        page3.goto(base + '#/oracle/yut')
        page3.wait_for_selector('[data-testid="oracle-yut-page"]')
        page3.wait_for_timeout(200)
        page3.click('[data-testid="yut-throw-all"]')
        page3.wait_for_selector('[data-testid="yut-result"]', timeout=6000)
        page3.wait_for_timeout(400)
        ok, d = overflow(page3)
        check('C15 JA yut result dark no horizontal overflow (390)', ok, d)
        card_dark = page3.evaluate(
            """() => {
              const el = document.querySelector('.oracle-result');
              const cs = getComputedStyle(el);
              const link = document.querySelector('[data-testid="obanggi-again"], .oracle-actions .btn-outline');
              return { bg: cs.backgroundColor, color: getComputedStyle(document.querySelector('.oracle-body')).color };
            }"""
        )
        check('C16 dark oracle result uses dark surface and light ink (not light-only colors)', card_dark['bg'] == 'rgb(27, 31, 36)' and card_dark['color'] != 'rgb(69, 65, 58)', card_dark)
        page3.screenshot(path=os.path.join(shots, 'yut-ja-dark-390.png'))
        page3.click('[data-testid="theme-toggle"]')
        page3.wait_for_timeout(200)

        check('C17 zero console errors (ja mobile)', log3.console_errors == [], log3.console_errors[:3])
        check('C18 zero page errors (ja mobile)', log3.page_errors == [], log3.page_errors[:3])
        check('C19 zero external requests (ja mobile)', log3.external == [], log3.external[:5])
        ctx3.close()

        # ------------------------------------------------------------ D: Desktop 1280 + chart regression
        ctx4 = browser.new_context(viewport={'width': 1280, 'height': 800}, locale='ko-KR', color_scheme='light', device_scale_factor=1)
        page4 = ctx4.new_page()
        log4 = PageLog(page4, base_root)
        page4.goto(base + '#/oracle', wait_until='networkidle')
        page4.wait_for_selector('[data-testid="oracle-hub-page"]')
        page4.wait_for_timeout(250)
        ok, d = overflow(page4)
        check('D01 desktop hub no horizontal overflow (1280)', ok, d)
        page4.screenshot(path=os.path.join(shots, 'hub-ko-1280.png'), full_page=True)
        page4.click('[data-testid="oracle-card-obanggi"]')
        page4.wait_for_selector('[data-testid="oracle-obanggi-page"]')
        page4.click('[data-testid="obanggi-draw"]')
        page4.wait_for_selector('[data-testid="obanggi-result"]', timeout=6000)
        page4.wait_for_timeout(400)
        ok, d = overflow(page4)
        check('D02 desktop obanggi result no horizontal overflow (1280)', ok, d)
        page4.screenshot(path=os.path.join(shots, 'obanggi-ko-1280.png'), full_page=True)
        page4.goto(base + '#/oracle/rice')
        page4.wait_for_selector('[data-testid="oracle-rice-page"]')
        page4.click('[data-testid="rice-chip-1"]')
        page4.click('[data-testid="rice-scatter"]')
        page4.wait_for_selector('[data-testid="rice-result"]', timeout=6000)
        page4.wait_for_timeout(700)
        ok, d = overflow(page4)
        check('D03 desktop rice result no horizontal overflow (1280)', ok, d)
        page4.screenshot(path=os.path.join(shots, 'rice-ko-1280.png'), full_page=True)
        page4.goto(base + '#/oracle/yut')
        page4.wait_for_selector('[data-testid="oracle-yut-page"]')
        page4.click('[data-testid="yut-throw-all"]')
        page4.wait_for_selector('[data-testid="yut-result"]', timeout=6000)
        page4.wait_for_timeout(400)
        ok, d = overflow(page4)
        check('D04 desktop yut result no horizontal overflow (1280)', ok, d)
        page4.screenshot(path=os.path.join(shots, 'yut-ko-1280.png'), full_page=True)

        # existing Saju chart flow still works with the teaser on home (regression)
        page4.goto(base)
        page4.wait_for_selector('[data-testid="home-page"]')
        page4.wait_for_timeout(200)
        page4.fill('[data-testid="nickname"]', '승민')
        page4.select_option('[data-testid="birth-year"]', '1998')
        page4.select_option('[data-testid="birth-month"]', '1')
        page4.select_option('[data-testid="birth-day"]', '23')
        page4.select_option('[data-testid="birth-hour"]', '10')
        page4.select_option('[data-testid="birth-minute"]', '30')
        page4.check('[data-testid="gender-female"]')
        page4.click('[data-testid="submit-chart"]')
        page4.wait_for_selector('[data-testid="result-page"]')
        page4.wait_for_timeout(300)
        check('D05 existing Saju chart flow unchanged: 1998-01-23 10:30 → 승민님의 4기둥', '승민님의 4기둥' in page4.inner_text('[data-testid="result-title"]'))
        st = page4.evaluate(
            """() => {
              const c = document.querySelector('[data-testid="share-canvas"]');
              if (!c) return { missing: true };
              return { w: c.width, h: c.height, bytes: c.toDataURL('image/png').length };
            }"""
        )
        check('D06 existing energy share card still renders 1080x1080', st.get('w') == 1080 and st.get('h') == 1080 and st.get('bytes', 0) > 5000, st)
        page4.set_viewport_size({'width': 390, 'height': 844})
        page4.wait_for_timeout(200)
        ok, d = overflow(page4)
        check('D07 existing result page no horizontal overflow after oracle additions (390)', ok, d)
        check('D08 zero console errors (desktop)', log4.console_errors == [], log4.console_errors[:3])
        check('D09 zero page errors (desktop)', log4.page_errors == [], log4.page_errors[:3])
        check('D10 zero external requests (desktop)', log4.external == [], log4.external[:5])
        ctx4.close()

        browser.close()

    if httpd:
        httpd.shutdown()
    if site:
        shutil.rmtree(site, ignore_errors=True)

    failed = [r for r in RESULTS if not r[1]]
    print(f'\nSUMMARY {args.tag}: {len(RESULTS) - len(failed)}/{len(RESULTS)} passed, {len(failed)} failed')
    with open(os.path.join(shots, f'results_oracle_{args.tag}.json'), 'w') as f:
        json.dump([{'name': n, 'ok': ok, 'detail': str(dt)} for n, ok, dt in RESULTS], f, ensure_ascii=False, indent=1)
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
