#!/usr/bin/env python3
"""SajuMemo verification (M1 + M2 sample report viewer) — local dist or live URL.

Usage: python3 verify.py [--url URL] [--shots DIR]
Without --url it serves DIST at http://127.0.0.1:4199/sajumemo/.
"""
import argparse
import functools
import http.server
import json
import os
import re
import shutil
import sys
import threading
import time
import urllib.parse

from playwright.sync_api import sync_playwright

HANGUL = re.compile('[\uac00-\ud7a3]')

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.environ.get('SAJUMEMO_DIST', '/workspace/sajumemo/dist')
SHOTS = os.path.join(ROOT, 'shots')
DOWNLOAD_DIR = '/workspace/downloads'

RESULTS = []


def check(name, cond, detail=''):
    RESULTS.append((name, bool(cond), detail))
    print(('PASS ' if cond else 'FAIL ') + name + ((' — ' + str(detail)) if (detail and not cond) else ''))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server(port):
    site = os.path.join(ROOT, 'site')
    if os.path.exists(site):
        shutil.rmtree(site)
    os.makedirs(site)
    shutil.copytree(DIST, os.path.join(site, 'sajumemo'))
    handler = functools.partial(Quiet, directory=site)
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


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


def hanok_stats(page):
    return page.evaluate(
        """() => {
          const rect = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return {x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height}; };
          const header = rect('.site-header');
          const eave = rect('.hanok-eave');
          const main = rect('.hanok-lantern-main');
          const small = rect('.hanok-lantern-small');
          const eyebrow = rect('.hero-eyebrow-row');
          const title = rect('.hero-title');
          const plate = rect('.book-plate');
          const vw = window.innerWidth;
          const okRects = header && eave && main && small && eyebrow && title && plate;
          const inside = okRects && [main, small].every(r => r.x >= -0.5 && r.right <= vw + 0.5 && r.y >= header.bottom - 1);
          const apart = (a, b) => a.right <= b.x + 0.5 || a.x >= b.right - 0.5 || a.bottom <= b.y + 0.5 || a.y >= b.bottom - 0.5;
          const clear = okRects && main.bottom <= eyebrow.y + 0.5 && small.bottom <= eyebrow.y + 0.5
            && main.bottom <= title.y + 0.5 && small.bottom <= title.y + 0.5
            && apart(main, plate) && apart(small, plate) && apart(main, eyebrow) && apart(small, eyebrow) && apart(main, title) && apart(small, title);
          const svgs = document.querySelectorAll('.hanok-eave svg.hanok-lantern').length;
          const anim = getComputedStyle(document.querySelector('.hanok-lantern-main')).animationName;
          return {svgs, inside, clear, anim, main, small, eyebrow};
        }"""
    )


def select_birth(page, year, month, day):
    page.select_option('[data-testid="birth-year"]', str(year))
    page.select_option('[data-testid="birth-month"]', str(month))
    page.select_option('[data-testid="birth-day"]', str(day))


def fill_and_submit(page, nickname=None, year=1998, month=1, day=23, hour=10, minute=30, gender='female', city=None, time_unknown=False):
    if nickname is not None:
        page.fill('[data-testid="nickname"]', nickname)
    select_birth(page, year, month, day)
    if city:
        page.select_option('[data-testid="birth-city"]', city)
    if time_unknown:
        page.check('[data-testid="time-unknown"]')
    else:
        page.select_option('[data-testid="birth-hour"]', str(hour))
        page.select_option('[data-testid="birth-minute"]', str(minute))
    if gender:
        page.check(f'[data-testid="gender-{gender}"]')
    page.click('[data-testid="submit-chart"]')


def canvas_stats(page):
    return page.evaluate(
        """() => {
          const c = document.querySelector('[data-testid="share-canvas"]');
          const ctx = c.getContext('2d');
          const d = ctx.getImageData(0, 0, c.width, c.height).data;
          let dark = 0, red = 0, n = 0;
          for (let i = 0; i < d.length; i += 4 * 97) {
            n++;
            if (d[i] < 90 && d[i+1] < 90 && d[i+2] < 90) dark++;
            if (d[i] > 140 && d[i] < 180 && d[i+1] < 80 && d[i+2] < 70) red++;
          }
          return { w: c.width, h: c.height, sampled: n, dark, red, bytes: c.toDataURL('image/png').length };
        }"""
    )



def header_toggle_stats(page):
    return page.evaluate(
        """() => {
          const btns = [...document.querySelectorAll('.lang-toggle button')];
          const vw = window.innerWidth;
          const rects = btns.map(b => { const r = b.getBoundingClientRect(); return {id: b.dataset.testid, left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height, sw: b.scrollWidth, cw: b.clientWidth}; });
          const tops = new Set(rects.map(r => Math.round(r.top)));
          const within = rects.every(r => r.left >= 0 && r.right <= vw && r.sw <= r.cw + 1 && r.h >= 28);
          const oneRow = tops.size === 1;
          const brand = document.querySelector('.brand').getBoundingClientRect();
          const actions = document.querySelector('.header-actions').getBoundingClientRect();
          const header = document.querySelector('.site-header').getBoundingClientRect();
          const noOverlap = brand.right <= actions.left + 0.5;
          return {count: btns.length, within, oneRow, noOverlap, headerH: Math.round(header.height), rects};
        }"""
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default=None)
    ap.add_argument('--shots', default=SHOTS)
    ap.add_argument('--tag', default='local')
    args = ap.parse_args()
    shots = args.shots
    os.makedirs(shots, exist_ok=True)
    os.makedirs(DOWNLOAD_DIR, exist_ok=True)

    httpd = None
    if args.url:
        base = args.url if args.url.endswith('/') else args.url + '/'
    else:
        port = 4199
        httpd = start_server(port)
        base = f'http://127.0.0.1:{port}/sajumemo/'
    base_root = base
    print('BASE', base)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            env={**os.environ, 'FONTCONFIG_FILE': os.path.join(ROOT, 'fonts.conf')},
        )

        # ------------------------------------------------------------ A: Korean mobile, light
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', color_scheme='light', device_scale_factor=2, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        log = PageLog(page, base_root)
        page.goto(base, wait_until='networkidle')
        page.wait_for_selector('[data-testid="home-page"]')
        page.wait_for_timeout(250)

        check('A01 default lang ko', page.get_attribute('[data-testid="lang-ko"]', 'aria-pressed') == 'true')
        check('A02 html lang=ko', page.evaluate('document.documentElement.lang') == 'ko')
        csp = page.evaluate("document.querySelector('meta[http-equiv=\"Content-Security-Policy\"]')?.content || ''")
        check('A03 CSP meta present with connect-src none', "connect-src 'none'" in csp and "script-src 'self'" in csp, csp[:80])
        ok, d = overflow(page)
        check('A04 home no horizontal overflow (390)', ok, d)
        check('A05 hero title ko', '당신의 사주를' in page.inner_text('.hero-title'))
        hk = hanok_stats(page)
        check('A05b hanok eave + two hanging lanterns sit clear of hero copy (390)',
              hk['svgs'] == 2 and hk['inside'] and hk['clear'] and hk['anim'] == 'hanok-sway', hk)
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_timeout(80)
        hk_rm = hanok_stats(page)
        check('A05c lantern sway stops under prefers-reduced-motion', hk_rm['anim'] == 'none', hk_rm)
        page.emulate_media(reduced_motion='no-preference')
        page.wait_for_timeout(60)
        page.screenshot(path=os.path.join(shots, 'ko-home-top.png'))
        page.screenshot(path=os.path.join(shots, 'ko-home-full.png'), full_page=True)

        fill_and_submit(page, nickname='승민', year=1998, month=1, day=23, hour=10, minute=30, gender='female')
        page.wait_for_selector('[data-testid="result-page"]')
        page.wait_for_timeout(300)
        title = page.inner_text('[data-testid="result-title"]')
        check('A06 result title with nickname', '승민님의 4기둥' in title, title)
        py = page.inner_text('[data-testid="pillar-year"]')
        pm = page.inner_text('[data-testid="pillar-month"]')
        pd = page.inner_text('[data-testid="pillar-day"]')
        ph = page.inner_text('[data-testid="pillar-hour"]')
        check('A07 year pillar 丁丑', '丁' in py and '丑' in py, py.replace('\n', ' '))
        check('A08 month pillar 癸丑', '癸' in pm and '丑' in pm, pm.replace('\n', ' '))
        check('A09 day pillar 庚午 + Day Master tag', '庚' in pd and '午' in pd and '일간' in pd, pd.replace('\n', ' '))
        check('A10 hour pillar 辛巳', '辛' in ph and '巳' in ph, ph.replace('\n', ' '))
        ef = page.inner_text('[data-testid="element-fire"]')
        check('A11 fire element 3/8 38%', '3/8' in ef and '38%' in ef, ef.replace('\n', ' '))
        ew = page.inner_text('[data-testid="element-wood"]')
        check('A12 wood element 0/8 0%', '0/8' in ew and '0%' in ew, ew.replace('\n', ' '))
        check('A13 luck forward', '순행' in page.inner_text('[data-testid="luck-direction"]'))
        check('A14 luck start age 4년', '4년' in page.inner_text('[data-testid="luck-start-age"]'), page.inner_text('[data-testid="luck-start-age"]'))
        ok, d = overflow(page)
        check('A15 result no horizontal overflow (390 light)', ok, d)
        page.screenshot(path=os.path.join(shots, 'ko-result-top.png'))

        # calculation details
        page.click('[data-testid="calc-details"] summary')
        page.wait_for_timeout(120)
        cd = page.inner_text('[data-testid="calc-details"]')
        check('A16 calc details True Solar Time 09:46', '09:46' in cd and '진태양시' in cd, cd[:120].replace('\n', ' '))
        check('A17 calc details lunar date', '1997' in cd and '12' in cd and '25' in cd)
        page.click('[data-testid="calc-details"] summary')

        # share card
        stats = canvas_stats(page)
        check('A18 share canvas 1080x1080 painted', stats['w'] == 1080 and stats['h'] == 1080 and stats['dark'] > 10 and stats['red'] > 10, stats)
        try:
            with page.expect_download(timeout=15000) as dl:
                page.click('[data-testid="download-card"]')
            download = dl.value
            card_path = os.path.join(shots, 'sharecard_ko.png')
            download.save_as(card_path)
            check('A19 share card downloaded PNG', os.path.getsize(card_path) > 20000, f"name={download.suggested_filename} size={os.path.getsize(card_path)}")
        except Exception as e:  # noqa
            check('A19 share card downloaded PNG', False, str(e))
            card_path = None
        page.click('[data-testid="ratio-9x16"]')
        page.wait_for_timeout(200)
        stats2 = canvas_stats(page)
        check('A20 story ratio canvas 1080x1920 painted', stats2['w'] == 1080 and stats2['h'] == 1920 and stats2['dark'] > 10, stats2)
        ok, d = overflow(page)
        check('A21 no overflow with story preview (390)', ok, d)
        page.locator('[data-testid="energy-card"]').screenshot(path=os.path.join(shots, 'ko-card-story.png'))
        page.click('[data-testid="ratio-1x1"]')
        page.wait_for_timeout(150)

        # free + ads model (replaces the old pricing grid + checkout modal)
        result_text = page.inner_text('main.result-main')
        readings_text = page.inner_text('[data-testid="readings-section"]')
        for needle in ['2027 신년 운세', '종합 사주 리포트', '둘이 궁합', '올인원 세트', '무료', '광고']:
            check(f'A22 readings section shows {needle}', needle in readings_text, readings_text.replace('\n', ' ')[:160])
        check('A23 four reading cards and four sample buttons',
              page.locator('[data-testid^="reading-"]').count() == 4 and page.locator('[data-testid^="sample-"]').count() == 4,
              (page.locator('[data-testid^="reading-"]').count(), page.locator('[data-testid^="sample-"]').count()))
        check('A24 four deep-preview cards (coming soon)', page.locator('.deep-card').count() == 4, page.locator('.deep-card').count())
        deep_text = page.inner_text('[data-testid="deep-preview"]')
        check('A25 deep preview honestly marks the live AI reading as coming soon',
              '준비 중' in page.inner_text('main.result-main') and '예시' in deep_text and '샘플 리포트 보기' in deep_text, deep_text.replace('\n', ' ')[:140])
        aff_text_for_a26 = page.locator('[data-testid="affiliate-slot-result"]').inner_text() if page.locator('[data-testid="affiliate-slot-result"]').count() else ''
        result_text_no_aff = result_text.replace(aff_text_for_a26, '') if aff_text_for_a26 else result_text
        check('A26 no paid price or checkout wording on result page (affiliate disclosure excluded)',
              all(bad not in result_text_no_aff for bad in ['5,900', '9,900', '7,900', '12,900', '$4.99', '$9.99', '$7.99', '$12.99', '₩', '유료', '결제', '구매', 'Checkout', 'Buy'])
              and page.locator('[data-testid="checkout-modal"]').count() == 0 and page.locator('[data-testid^="buy-"]').count() == 0, '')
        free_note = page.inner_text('[data-testid="free-ad-note"]')
        check('A27 free + ads note explains ads, support and staying free',
              '광고' in free_note and '무료' in free_note and '준비' in free_note, free_note.replace('\n', ' ')[:140])
        ad_marker = page.locator('[data-testid="ad-slot-result"]')
        check('A28 ad slot result marker present in DOM, hidden while unconfigured (no ad script)',
              ad_marker.count() == 1 and ad_marker.get_attribute('data-ad-slot') == 'result' and ad_marker.get_attribute('data-ad-provider') == 'none' and not ad_marker.is_visible())
        support_text = page.inner_text('[data-testid="support-card"]')
        support_btn = page.locator('[data-testid="support-coffee"]')
        check('A29 support card has Buy Me a Coffee button, off until a support id is configured',
              '커피 한 잔' in support_text and support_btn.count() == 1 and support_btn.is_disabled() and support_btn.get_attribute('href') is None and '준비 중' in support_text,
              support_text.replace('\n', ' ')[:140])
        aff = page.locator('[data-testid="affiliate-slot-result"]')
        aff_link = page.locator('[data-testid="affiliate-slot-result"] [data-testid="affiliate-link"]')
        aff_disc = page.locator('[data-testid="affiliate-slot-result"] [data-testid="affiliate-disclosure"]')
        aff_text = aff.inner_text() if aff.count() else ''
        aff_style = aff_disc.evaluate("el => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return {display: s.display, visibility: s.visibility, opacity: parseFloat(s.opacity), fontSize: parseFloat(s.fontSize), w: r.width, h: r.height, color: s.color, bg: s.backgroundColor}; }") if aff_disc.count() else {}
        check('A29b affiliate card visible with Coupang Partners link, target/rel and KO disclosure',
              aff.count() == 1 and aff.get_attribute('data-affiliate-slot') == 'result' and aff.get_attribute('data-affiliate-provider') == 'coupang' and aff.is_visible()
              and aff_link.count() == 1 and aff_link.is_visible() and aff_link.get_attribute('href') == 'https://link.coupang.com/a/jRT0TreKcK'
              and aff_link.get_attribute('target') == '_blank' and (aff_link.get_attribute('rel') or '').split() == ['noopener', 'noreferrer', 'sponsored']
              and aff_disc.count() == 1 and aff_disc.is_visible()
              and aff_style.get('display') != 'none' and aff_style.get('visibility') == 'visible' and aff_style.get('opacity', 0) > 0.99
              and aff_style.get('fontSize', 0) >= 12 and aff_style.get('w', 0) > 100 and aff_style.get('h', 0) > 20
              and '이 포스팅/링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.' in aff_disc.inner_text(),
              f'{aff_text.replace(chr(10), " ")[:200]} / {aff_style}')
        ok, d = overflow(page)
        check('A29c no overflow with free/ads/support/affiliate sections (390)', ok, d)
        aff_disc.scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        page.locator('[data-testid="affiliate-slot-result"]').screenshot(path=os.path.join(shots, 'ko-affiliate.png'))
        page.evaluate("() => { const el = document.querySelector('[data-testid=\"affiliate-slot-result\"]'); if (el) el.scrollIntoView({block: 'center'}); }")
        page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(DOWNLOAD_DIR, '_sajumemo_coupang_affiliate_20261228.png'))
        page.locator('[data-testid="readings-section"]').screenshot(path=os.path.join(shots, 'ko-readings.png'))
        page.locator('[data-testid="support-card"]').screenshot(path=os.path.join(shots, 'ko-support.png'))
        page.locator('[data-testid="deep-preview"]').screenshot(path=os.path.join(shots, 'ko-deep-preview.png'))
        page.screenshot(path=os.path.join(shots, 'ko-result-full.png'), full_page=True)

        # a reading card opens the sample report directly, with no checkout step in between
        page.click('[data-testid="sample-full"]')
        page.wait_for_selector('[data-testid="report-page"]')
        page.wait_for_timeout(250)
        check('A29d sample button opens the sample report directly (no checkout step)',
              page.url.endswith('#/report/sample/full') and page.get_attribute('[data-testid="report-page"]', 'data-mode') == 'sample' and page.locator('[data-testid="checkout-modal"]').count() == 0, page.url)

        # legal
        page.goto(base + '#/legal/privacy')
        page.wait_for_selector('[data-testid="legal-privacy"]')
        page.wait_for_timeout(150)
        check('A30 privacy page ko', page.inner_text('[data-testid="legal-privacy"] h1') == '개인정보처리방침')
        check('A31 privacy sections >= 10', page.locator('[data-testid="legal-privacy"] .legal-section').count() >= 10, page.locator('[data-testid="legal-privacy"] .legal-section').count())
        ok, d = overflow(page)
        check('A32 privacy no overflow', ok, d)
        page.screenshot(path=os.path.join(shots, 'ko-legal-privacy.png'))
        for key, title in [('terms', '이용약관'), ('refund', '환불 정책'), ('disclaimer', '엔터테인먼트 면책 고지')]:
            page.goto(base + f'#/legal/{key}')
            page.wait_for_selector(f'[data-testid="legal-{key}"]')
            check(f'A33 legal {key} ko title', page.inner_text(f'[data-testid="legal-{key}"] h1') == title)

        # language switch on legal
        page.goto(base + '#/legal/privacy')
        page.wait_for_selector('[data-testid="legal-privacy"]')
        page.click('[data-testid="lang-en"]')
        page.wait_for_timeout(150)
        check('A34 EN switch: privacy title', page.inner_text('[data-testid="legal-privacy"] h1') == 'Privacy Policy')
        check('A35 EN switch: html lang', page.evaluate('document.documentElement.lang') == 'en')
        page.click('[data-testid="lang-ko"]')
        page.wait_for_timeout(150)
        check('A36 KO switch back', page.inner_text('[data-testid="legal-privacy"] h1') == '개인정보처리방침')

        # back to result, dark mode
        page.goto(base + '#/result')
        page.wait_for_selector('[data-testid="result-page"]')
        page.click('[data-testid="theme-toggle"]')
        page.wait_for_timeout(200)
        check('A37 dark theme attribute', page.evaluate('document.documentElement.dataset.theme') == 'dark')
        bg = page.evaluate("getComputedStyle(document.body).backgroundColor")
        check('A38 dark body background', bg in ('rgb(20, 23, 26)',), bg)
        ok, d = overflow(page)
        check('A39 result no overflow (390 dark)', ok, d)
        page.screenshot(path=os.path.join(shots, 'ko-result-dark-top.png'))
        page.screenshot(path=os.path.join(shots, 'ko-result-dark-full.png'), full_page=True)
        page.click('[data-testid="theme-toggle"]')
        page.wait_for_timeout(150)
        check('A40 light theme back', page.evaluate('document.documentElement.dataset.theme') == 'light')

        # unknown time
        page.goto(base + '#/')
        page.wait_for_selector('[data-testid="home-page"]')
        page.wait_for_timeout(150)
        check('A41 edit form remembers chart input', page.input_value('[data-testid="birth-year"]') == '1998')
        page.check('[data-testid="time-unknown"]')
        check('A42 hour select disabled when unknown', page.is_disabled('[data-testid="birth-hour"]'))
        page.click('[data-testid="submit-chart"]')
        page.wait_for_selector('[data-testid="result-page"]')
        page.wait_for_timeout(200)
        check('A43 unknown time: hour column shows 시간 모름', '시간 모름' in page.inner_text('[data-testid="pillar-hour-empty"]'))
        check('A44 unknown time: 6 characters counted', '2/6' in page.inner_text('[data-testid="element-fire"]') and '33%' in page.inner_text('[data-testid="element-fire"]'), page.inner_text('[data-testid="element-fire"]').replace('\n', ' '))
        luck_text = page.inner_text('[data-testid="luck"]')
        check('A45 unknown time: noon note shown', '정오' in luck_text, luck_text.replace('\n', ' ')[:160])
        ok, d = overflow(page)
        check('A46 unknown-time no overflow', ok, d)
        page.screenshot(path=os.path.join(shots, 'ko-result-unknown-time.png'))

        # start over
        page.click('[data-testid="start-over"]')
        page.wait_for_selector('[data-testid="home-page"]')
        page.wait_for_timeout(150)
        check('A47 start over clears form', page.input_value('[data-testid="birth-year"]') == '')

        # overseas DST + validation errors
        page.click('[data-testid="submit-chart"]')
        page.wait_for_timeout(150)
        err = page.inner_text('[data-testid="form-error"]')
        check('A48 empty date shows error', '생년월일' in err, err)
        fill_and_submit(page, nickname='NY', year=1990, month=7, day=4, hour=9, minute=30, gender='male', city='newyork')
        page.wait_for_selector('[data-testid="result-page"]')
        page.wait_for_timeout(200)
        page.click('[data-testid="calc-details"] summary')
        cd2 = page.inner_text('[data-testid="calc-details"]')
        check('A49 NY DST offset shown UTC−04:00', 'UTC−04:00' in cd2, cd2.replace('\n', ' ')[:220])
        check('A50 NY True Solar Time 08:30', '08:30' in cd2)
        ph2 = page.inner_text('[data-testid="pillar-hour"]')
        check('A51 NY hour pillar 庚辰 (진시)', '庚' in ph2 and '辰' in ph2, ph2.replace('\n', ' '))
        ok, d = overflow(page)
        check('A52 NY result no overflow', ok, d)

        # wipe data
        page.click('[data-testid="wipe-data"]')
        page.wait_for_selector('[data-testid="toast"]')
        page.wait_for_timeout(200)
        keys = page.evaluate("Object.keys(localStorage).filter(k => k.startsWith('sajumemo:'))")
        check('A53 wipe removes localStorage keys', keys == [], keys)
        check('A54 wipe returns to home', page.locator('[data-testid="home-page"]').count() == 1)
        page.goto(base + '#/result')
        page.wait_for_selector('[data-testid="result-empty"]')
        check('A55 after wipe/reload result is empty state', '차트가 아직 없어요' in page.inner_text('[data-testid="result-empty"]'))
        page.reload(wait_until='networkidle')
        page.wait_for_selector('[data-testid="result-empty"]')
        check('A56 reload on #/result stays in app (hash routing, no 404)', page.locator('[data-testid="result-empty"]').count() == 1)
        page.screenshot(path=os.path.join(shots, 'ko-result-empty.png'))

        check('A57 zero console errors (ko mobile)', log.console_errors == [], log.console_errors[:3])
        check('A58 zero page errors (ko mobile)', log.page_errors == [], log.page_errors[:3])
        check('A59 zero failed requests (ko mobile)', log.failed == [], log.failed[:3])
        check('A60 zero external requests (ko mobile)', log.external == [], log.external[:5])
        ctx.close()

        # ------------------------------------------------------------ B: English mobile
        ctx2 = browser.new_context(viewport={'width': 390, 'height': 844}, locale='en-US', color_scheme='light', device_scale_factor=2, is_mobile=True, has_touch=True)
        page2 = ctx2.new_page()
        log2 = PageLog(page2, base_root)
        page2.goto(base, wait_until='networkidle')
        page2.wait_for_selector('[data-testid="home-page"]')
        page2.wait_for_timeout(250)
        check('B01 default lang en (en-US browser)', page2.get_attribute('[data-testid="lang-en"]', 'aria-pressed') == 'true')
        check('B02 EN hero title names Saju chart', 'Your Saju chart,' in page2.inner_text('.hero-title'), page2.inner_text('.hero-title').replace('\n', ' '))
        check('B02b EN hero CTA and form name Saju chart', 'Saju chart' in page2.inner_text('[data-testid="hero-cta"]') and 'SAJU CHART' in page2.inner_text('#birth-form').upper(), page2.inner_text('[data-testid="hero-cta"]'))
        ok, d = overflow(page2)
        check('B03 EN home no overflow', ok, d)
        page2.screenshot(path=os.path.join(shots, 'en-home-top.png'))
        page2.screenshot(path=os.path.join(shots, 'en-home-full.png'), full_page=True)

        fill_and_submit(page2, nickname='Min', year=2000, month=2, day=4, hour=21, minute=40, gender='male')
        page2.wait_for_selector('[data-testid="result-page"]')
        page2.wait_for_timeout(300)
        check('B04 EN title', 'Min’s Four Pillars' in page2.inner_text('[data-testid="result-title"]'), page2.inner_text('[data-testid="result-title"]'))
        py2 = page2.inner_text('[data-testid="pillar-year"]')
        check('B05 2000-02-04 21:40 → 庚辰 year pillar (after 입춘)', '庚' in py2 and '辰' in py2, py2.replace('\n', ' '))
        check('B06 EN luck forward', 'Forward' in page2.inner_text('[data-testid="luck-direction"]'), page2.inner_text('[data-testid="luck-direction"]'))
        page2.click('[data-testid="calc-details"] summary')
        cd3 = page2.inner_text('[data-testid="calc-details"]')
        check('B07 EN boundary note mentions Ipchun 21:40', 'Ipchun' in cd3 and '21:40' in cd3, cd3.replace('\n', ' ')[:260])
        check('B08 EN True Solar Time shown', 'True Solar Time' in cd3 and 'Equation of time' in cd3)
        ok, d = overflow(page2)
        check('B09 EN result no overflow', ok, d)
        page2.screenshot(path=os.path.join(shots, 'en-result-top.png'))
        page2.screenshot(path=os.path.join(shots, 'en-result-full.png'), full_page=True)
        stats_en = canvas_stats(page2)
        check('B10 EN share canvas painted', stats_en['w'] == 1080 and stats_en['dark'] > 10, stats_en)
        page2.locator('[data-testid="readings-section"]').screenshot(path=os.path.join(shots, 'en-readings.png'))
        en_result_text = page2.inner_text('main.result-main')
        en_readings_l = page2.inner_text('[data-testid="readings-section"]').lower()
        en_support_l = page2.inner_text('[data-testid="support-card"]').lower()
        check('B10b EN result has free + ads note, support card and no prices',
              'supported by ads' in en_readings_l and 'buy me a coffee' in en_support_l
              and all(bad not in en_result_text for bad in ['$4.99', '$9.99', '$7.99', '$12.99', '9,900', 'Paid readings', 'Checkout']))
        en_aff = page2.locator('[data-testid="affiliate-slot-result"]')
        en_aff_link = page2.locator('[data-testid="affiliate-slot-result"] [data-testid="affiliate-link"]')
        en_aff_disc = page2.locator('[data-testid="affiliate-slot-result"] [data-testid="affiliate-disclosure"]')
        en_aff_disc_text = en_aff_disc.inner_text() if en_aff_disc.count() else ''
        check('B10c EN affiliate card visible with Coupang Partners link and English disclosure',
              en_aff.count() == 1 and en_aff.is_visible() and en_aff.get_attribute('data-affiliate-provider') == 'coupang'
              and en_aff_link.count() == 1 and en_aff_link.get_attribute('href') == 'https://link.coupang.com/a/jRT0TreKcK'
              and en_aff_link.get_attribute('target') == '_blank' and (en_aff_link.get_attribute('rel') or '').split() == ['noopener', 'noreferrer', 'sponsored']
              and en_aff_disc.count() == 1 and en_aff_disc.is_visible()
              and 'This post/link is part of Coupang Partners activity' in en_aff_disc_text,
              en_aff_disc_text.replace('\n', ' ')[:200])
        page2.locator('[data-testid="affiliate-slot-result"]').screenshot(path=os.path.join(shots, 'en-affiliate.png'))
        page2.locator('[data-testid="energy-card"]').screenshot(path=os.path.join(shots, 'en-card.png'))
        page2.click('[data-testid="theme-toggle"]')
        page2.wait_for_timeout(200)
        page2.screenshot(path=os.path.join(shots, 'en-result-dark-top.png'))
        page2.screenshot(path=os.path.join(shots, 'en-result-dark-full.png'), full_page=True)
        page2.click('[data-testid="theme-toggle"]')

        page2.goto(base + '#/legal/privacy')
        page2.wait_for_selector('[data-testid="legal-privacy"]')
        page2.wait_for_timeout(150)
        check('B11 EN privacy page', page2.inner_text('[data-testid="legal-privacy"] h1') == 'Privacy Policy')
        page2.screenshot(path=os.path.join(shots, 'en-legal-privacy.png'))
        check('B12 EN privacy sections >= 10', page2.locator('[data-testid="legal-privacy"] .legal-section').count() >= 10)
        for key, title in [('terms', 'Terms of Service'), ('refund', 'Refund Policy'), ('disclaimer', 'Entertainment Disclaimer')]:
            page2.goto(base + f'#/legal/{key}')
            page2.wait_for_selector(f'[data-testid="legal-{key}"]')
            check(f'B13 EN legal {key} title', page2.inner_text(f'[data-testid="legal-{key}"] h1') == title)
        ok, d = overflow(page2)
        check('B14 EN legal no overflow', ok, d)
        check('B15 zero console errors (en mobile)', log2.console_errors == [], log2.console_errors[:3])
        check('B16 zero page errors (en mobile)', log2.page_errors == [], log2.page_errors[:3])
        check('B17 zero failed requests (en mobile)', log2.failed == [], log2.failed[:3])
        check('B18 zero external requests (en mobile)', log2.external == [], log2.external[:5])
        ctx2.close()

        # ------------------------------------------------------------ C: Desktop 1280x720
        ctx3 = browser.new_context(viewport={'width': 1280, 'height': 720}, locale='ko-KR', color_scheme='light', device_scale_factor=1)
        page3 = ctx3.new_page()
        log3 = PageLog(page3, base_root)
        page3.goto(base, wait_until='networkidle')
        page3.wait_for_selector('[data-testid="home-page"]')
        page3.wait_for_timeout(250)
        ok, d = overflow(page3)
        check('C01 desktop home no overflow', ok, d)
        hk3 = hanok_stats(page3)
        check('C01b hanok lanterns clear of hero copy at desktop 1280',
              hk3['svgs'] == 2 and hk3['inside'] and hk3['clear'], hk3)
        page3.screenshot(path=os.path.join(shots, 'desktop-home-1280.png'))
        fill_and_submit(page3, nickname='', year=1995, month=3, day=15, hour=8, minute=0, gender='female')
        page3.wait_for_selector('[data-testid="result-page"]')
        page3.wait_for_timeout(300)
        check('C02 desktop title without nickname', page3.inner_text('[data-testid="result-title"]') == '당신의 4기둥, 한눈에')
        ok, d = overflow(page3)
        check('C03 desktop result no overflow', ok, d)
        page3.screenshot(path=os.path.join(shots, 'desktop-result-top-1280.png'))
        page3.screenshot(path=os.path.join(shots, 'desktop-result-full-1280.png'), full_page=True)
        # small viewport sanity (360px Android)
        page3.set_viewport_size({'width': 360, 'height': 740})
        page3.wait_for_timeout(200)
        ok, d = overflow(page3)
        check('C04 result no overflow at 360px', ok, d)
        check('C05 zero console errors (desktop)', log3.console_errors == [], log3.console_errors[:3])
        check('C06 zero page errors (desktop)', log3.page_errors == [], log3.page_errors[:3])
        check('C07 zero external requests (desktop)', log3.external == [], log3.external[:5])
        ctx3.close()

        # ------------------------------------------------------------ D: Japanese mobile
        ctx4 = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ja-JP', color_scheme='light', device_scale_factor=2, is_mobile=True, has_touch=True)
        page4 = ctx4.new_page()
        log4 = PageLog(page4, base_root)
        page4.goto(base, wait_until='networkidle')
        page4.wait_for_selector('[data-testid="home-page"]')
        page4.wait_for_timeout(250)

        check('D01 auto-detect ja from ja-JP browser', page4.get_attribute('[data-testid="lang-ja"]', 'aria-pressed') == 'true')
        check('D02 html lang=ja', page4.evaluate('document.documentElement.lang') == 'ja')
        check('D03 document.title ja', '四柱推命' in page4.title(), page4.title())
        hero_ja = page4.inner_text('.hero-title')
        check('D04 JA hero names 命式 and 四柱推命', '命式' in hero_ja and '四柱推命' in page4.inner_text('.hero-copy'), hero_ja.replace('\n', ' '))
        check('D05 JA header has 3-way toggle with accessible names',
              page4.locator('.lang-toggle button').count() == 3
              and page4.get_attribute('[data-testid="lang-ko"]', 'aria-label') == '한국어'
              and page4.get_attribute('[data-testid="lang-en"]', 'aria-label') == 'English'
              and page4.get_attribute('[data-testid="lang-ja"]', 'aria-label') == '日本語')
        hs = header_toggle_stats(page4)
        check('D06 JA toggle fits one row at 390 (no wrap/clip/overlap)', hs['count'] == 3 and hs['within'] and hs['oneRow'] and hs['noOverlap'] and hs['headerH'] <= 68, hs)
        ok, d = overflow(page4)
        check('D07 JA home no overflow (390)', ok, d)
        page4.screenshot(path=os.path.join(shots, 'ja-home-top.png'))
        page4.screenshot(path=os.path.join(shots, 'ja-home-full.png'), full_page=True)

        fill_and_submit(page4, nickname='はる', year=1998, month=1, day=23, hour=10, minute=30, gender='female')
        page4.wait_for_selector('[data-testid="result-page"]')
        page4.wait_for_timeout(300)
        title_ja = page4.inner_text('[data-testid="result-title"]')
        check('D08 JA result title', 'はるさんの四柱' in title_ja, title_ja)
        py4 = page4.inner_text('[data-testid="pillar-year"]')
        pd4 = page4.inner_text('[data-testid="pillar-day"]')
        ph4 = page4.inner_text('[data-testid="pillar-hour"]')
        check('D09 JA pillar labels 年柱/月柱/日柱/時柱', '年柱' in py4 and '月柱' in page4.inner_text('[data-testid="pillar-month"]') and '日柱' in pd4 and '時柱' in ph4)
        check('D10 JA year pillar 丁丑 (ひのと・うし)', '丁' in py4 and '丑' in py4 and 'ひのと' in py4 and 'うし' in py4, py4.replace('\n', ' '))
        check('D11 JA day master tag 日干 and 通変星', '日干' in pd4 and '正官' in py4, pd4.replace('\n', ' '))
        res_text_ja = page4.inner_text('main.result-main')
        check('D12 JA sections use 命式/通変星/大運/五行', all(w in res_text_ja for w in ['命式', '通変星', '大運', '五行', '二十四節気']), '')
        ef4 = page4.inner_text('[data-testid="element-fire"]')
        check('D13 JA fire element 3/8 38%', '3/8' in ef4 and '38%' in ef4, ef4.replace('\n', ' '))
        check('D14 JA luck 順行 and 4歳', '順行' in page4.inner_text('[data-testid="luck-direction"]') and '4歳' in page4.inner_text('[data-testid="luck-start-age"]'),
              page4.inner_text('[data-testid="luck-direction"]') + ' / ' + page4.inner_text('[data-testid="luck-start-age"]'))
        check('D15 JA reference term 立春', '立春' in page4.inner_text('[data-testid="luck"]'), page4.inner_text('[data-testid="luck"]').replace('\n', ' ')[:140])
        page4.click('[data-testid="calc-details"] summary')
        page4.wait_for_timeout(120)
        cd4 = page4.inner_text('[data-testid="calc-details"]')
        check('D16 JA calc details 真太陽時 09:46 and 均時差', '09:46' in cd4 and '真太陽時' in cd4 and '均時差' in cd4, cd4.replace('\n', ' ')[:160])
        check('D17 JA calc details lunar date 1997-12-25', '1997-12-25' in cd4, cd4.replace('\n', ' ')[:200])
        page4.click('[data-testid="calc-details"] summary')
        ok, d = overflow(page4)
        check('D18 JA result no overflow (390)', ok, d)
        page4.screenshot(path=os.path.join(shots, 'ja-result-top.png'))
        page4.screenshot(path=os.path.join(shots, 'ja-result-full.png'), full_page=True)

        stats_ja = canvas_stats(page4)
        check('D19 JA share canvas 1080x1080 painted', stats_ja['w'] == 1080 and stats_ja['h'] == 1080 and stats_ja['dark'] > 10 and stats_ja['red'] > 10, stats_ja)
        try:
            with page4.expect_download(timeout=15000) as dl4:
                page4.click('[data-testid="download-card"]')
            dl4v = dl4.value
            card_ja_path = os.path.join(shots, 'sharecard_ja.png')
            dl4v.save_as(card_ja_path)
            check('D20 JA share card downloaded PNG', os.path.getsize(card_ja_path) > 20000, f"name={dl4v.suggested_filename} size={os.path.getsize(card_ja_path)}")
        except Exception as e:  # noqa
            check('D20 JA share card downloaded PNG', False, str(e))
        page4.click('[data-testid="ratio-9x16"]')
        page4.wait_for_timeout(200)
        stats_ja2 = canvas_stats(page4)
        check('D21 JA story canvas 1080x1920 painted', stats_ja2['w'] == 1080 and stats_ja2['h'] == 1920 and stats_ja2['dark'] > 10, stats_ja2)
        ok, d = overflow(page4)
        check('D22 JA no overflow with story preview (390)', ok, d)
        page4.locator('[data-testid="energy-card"]').screenshot(path=os.path.join(shots, 'ja-card-story.png'))
        page4.click('[data-testid="ratio-1x1"]')
        page4.wait_for_timeout(150)

        readings_ja = page4.inner_text('[data-testid="readings-section"]')
        for needle in ['2027年 新年の運勢', '総合四柱推命レポート', 'ふたりの相性', 'お得なセット', '無料', '広告']:
            check(f'D23 JA readings section shows {needle}', needle in readings_ja, readings_ja.replace('\n', ' ')[:160])
        check('D24 JA four reading cards, four deep previews and four sample buttons',
              page4.locator('[data-testid^="reading-"]').count() == 4 and page4.locator('.deep-card').count() == 4 and page4.locator('[data-testid^="sample-"]').count() == 4,
              (page4.locator('[data-testid^="reading-"]').count(), page4.locator('.deep-card').count()))
        ja_result_text = page4.inner_text('main.result-main')
        check('D25 JA result has no prices or checkout wording',
              all(bad not in ja_result_text for bad in ['¥680', '¥1,480', '¥1,180', '¥1,980', '$4.99', '$9.99', '有料', '決済', 'Checkout'])
              and page4.locator('[data-testid="checkout-modal"]').count() == 0 and page4.locator('[data-testid^="buy-"]').count() == 0, '')
        ja_support = page4.inner_text('[data-testid="support-card"]')
        check('D26 JA support card offers a coffee button, off until configured, and deep preview says 準備中',
              'コーヒー' in ja_support and page4.locator('[data-testid="support-coffee"]').is_disabled() and '準備中' in ja_result_text and '準備中' in page4.inner_text('[data-testid="deep-preview"]'),
              ja_support.replace('\n', ' ')[:120])
        ja_ad = page4.locator('[data-testid="ad-slot-result"]')
        check('D27 JA ad slot marker hidden while unconfigured and JA result has zero Hangul',
              ja_ad.count() == 1 and ja_ad.get_attribute('data-ad-provider') == 'none' and not ja_ad.is_visible() and not HANGUL.search(ja_result_text), HANGUL.findall(ja_result_text)[:5])
        ok, d = overflow(page4)
        check('D28 JA no overflow with free/ads/support sections (390)', ok, d)
        ja_aff = page4.locator('[data-testid="affiliate-slot-result"]')
        ja_aff_link = page4.locator('[data-testid="affiliate-slot-result"] [data-testid="affiliate-link"]')
        ja_aff_disc = page4.locator('[data-testid="affiliate-slot-result"] [data-testid="affiliate-disclosure"]')
        ja_aff_disc_text = ja_aff_disc.inner_text() if ja_aff_disc.count() else ''
        check('D28b JA affiliate card visible with Coupang Partners link and Japanese disclosure',
              ja_aff.count() == 1 and ja_aff.is_visible() and ja_aff.get_attribute('data-affiliate-provider') == 'coupang'
              and ja_aff_link.count() == 1 and ja_aff_link.get_attribute('href') == 'https://link.coupang.com/a/jRT0TreKcK'
              and ja_aff_link.get_attribute('target') == '_blank' and (ja_aff_link.get_attribute('rel') or '').split() == ['noopener', 'noreferrer', 'sponsored']
              and ja_aff_disc.count() == 1 and ja_aff_disc.is_visible()
              and 'この投稿／リンクはCoupang Partners（クーパンパートナーズ）活動の一環であり' in ja_aff_disc_text and not HANGUL.search(ja_aff_disc_text),
              ja_aff_disc_text.replace('\n', ' ')[:200])
        page4.locator('[data-testid="affiliate-slot-result"]').screenshot(path=os.path.join(shots, 'ja-affiliate.png'))
        page4.locator('[data-testid="readings-section"]').screenshot(path=os.path.join(shots, 'ja-readings.png'))
        page4.locator('[data-testid="support-card"]').screenshot(path=os.path.join(shots, 'ja-support.png'))

        page4.goto(base + '#/legal/privacy')
        page4.wait_for_selector('[data-testid="legal-privacy"]')
        page4.wait_for_timeout(150)
        check('D29 JA privacy title', page4.inner_text('[data-testid="legal-privacy"] h1') == 'プライバシーポリシー', page4.inner_text('[data-testid="legal-privacy"] h1'))
        check('D30 JA privacy sections >= 10', page4.locator('[data-testid="legal-privacy"] .legal-section').count() >= 10, page4.locator('[data-testid="legal-privacy"] .legal-section').count())
        ok, d = overflow(page4)
        check('D31 JA legal no overflow', ok, d)
        page4.screenshot(path=os.path.join(shots, 'ja-legal-privacy.png'))
        for key, title_ja in [('terms', '利用規約'), ('refund', '返金ポリシー'), ('disclaimer', 'エンタメ免責事項')]:
            page4.goto(base + f'#/legal/{key}')
            page4.wait_for_selector(f'[data-testid="legal-{key}"]')
            check(f'D32 JA legal {key} title', page4.inner_text(f'[data-testid="legal-{key}"] h1') == title_ja, page4.inner_text(f'[data-testid="legal-{key}"] h1'))

        # language switch ja → en → ko → ja
        page4.goto(base + '#/legal/privacy')
        page4.wait_for_selector('[data-testid="legal-privacy"]')
        page4.click('[data-testid="lang-en"]')
        page4.wait_for_timeout(150)
        check('D33 JA → EN switch', page4.inner_text('[data-testid="legal-privacy"] h1') == 'Privacy Policy' and page4.evaluate('document.documentElement.lang') == 'en')
        page4.click('[data-testid="lang-ko"]')
        page4.wait_for_timeout(150)
        check('D34 EN → KO switch', page4.inner_text('[data-testid="legal-privacy"] h1') == '개인정보처리방침' and page4.evaluate('document.documentElement.lang') == 'ko')
        page4.click('[data-testid="lang-ja"]')
        page4.wait_for_timeout(150)
        check('D35 KO → JA switch back', page4.inner_text('[data-testid="legal-privacy"] h1') == 'プライバシーポリシー' and page4.evaluate('document.documentElement.lang') == 'ja')

        # stored language wins over browser language
        page4.evaluate("localStorage.setItem('sajumemo:lang', 'en')")
        page4.reload(wait_until='networkidle')
        page4.wait_for_selector('[data-testid="legal-privacy"]')
        page4.wait_for_timeout(150)
        check('D36 stored language overrides ja-JP browser', page4.get_attribute('[data-testid="lang-en"]', 'aria-pressed') == 'true' and page4.evaluate('document.documentElement.lang') == 'en')
        page4.click('[data-testid="lang-ja"]')
        page4.wait_for_timeout(150)

        # 360px compact header with three-language toggle
        page4.goto(base + '#/')
        page4.wait_for_selector('[data-testid="home-page"]')
        page4.set_viewport_size({'width': 360, 'height': 740})
        page4.wait_for_timeout(200)
        ok, d = overflow(page4)
        check('D37 JA home no overflow (360)', ok, d)
        hk4 = hanok_stats(page4)
        check('D37b hanok lanterns clear of hero copy at 360',
              hk4['svgs'] == 2 and hk4['inside'] and hk4['clear'], hk4)
        hs360 = header_toggle_stats(page4)
        check('D38 JA toggle fits one row at 360 (no wrap/clip/overlap)', hs360['count'] == 3 and hs360['within'] and hs360['oneRow'] and hs360['noOverlap'] and hs360['headerH'] <= 68, hs360)
        page4.screenshot(path=os.path.join(shots, 'ja-home-360.png'))
        fill_and_submit(page4, nickname='はる', year=1998, month=1, day=23, hour=10, minute=30, gender='female')
        page4.wait_for_selector('[data-testid="result-page"]')
        page4.wait_for_timeout(250)
        ok, d = overflow(page4)
        check('D39 JA result no overflow (360)', ok, d)
        page4.screenshot(path=os.path.join(shots, 'ja-result-360.png'))
        page4.set_viewport_size({'width': 390, 'height': 844})
        page4.wait_for_timeout(150)

        # unknown time in JA
        page4.goto(base + '#/')
        page4.wait_for_selector('[data-testid="home-page"]')
        page4.wait_for_timeout(150)
        page4.check('[data-testid="time-unknown"]')
        page4.click('[data-testid="submit-chart"]')
        page4.wait_for_selector('[data-testid="result-page"]')
        page4.wait_for_timeout(200)
        check('D40 JA unknown time shows 時刻不明 pillar', '時刻不明' in page4.inner_text('[data-testid="pillar-hour-empty"]'), page4.inner_text('[data-testid="pillar-hour-empty"]').replace('\n', ' '))
        check('D41 JA unknown time noon note', '正午' in page4.inner_text('[data-testid="luck"]'))

        check('D42 zero console errors (ja mobile)', log4.console_errors == [], log4.console_errors[:3])
        check('D43 zero page errors (ja mobile)', log4.page_errors == [], log4.page_errors[:3])
        check('D44 zero failed requests (ja mobile)', log4.failed == [], log4.failed[:3])
        check('D45 zero external requests (ja mobile)', log4.external == [], log4.external[:5])
        ctx4.close()

        # ------------------------------------------------------------ E: M2 sample report (ko mobile)
        ctx5 = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', color_scheme='light', device_scale_factor=2, is_mobile=True, has_touch=True)
        try:
            ctx5.grant_permissions(['clipboard-read', 'clipboard-write'])
        except Exception:
            pass
        page5 = ctx5.new_page()
        log5 = PageLog(page5, base_root)
        page5.goto(base, wait_until='networkidle')
        page5.wait_for_selector('[data-testid="home-page"]')
        page5.wait_for_timeout(200)
        fill_and_submit(page5, nickname='승민', year=1998, month=1, day=23, hour=10, minute=30, gender='female')
        page5.wait_for_selector('[data-testid="result-page"]')
        page5.wait_for_timeout(300)

        check('E01 four reading cards offer a sample report button',
              page5.locator('[data-testid^="reading-"]').count() == 4 and page5.locator('[data-testid^="sample-"]').count() == 4,
              (page5.locator('[data-testid^="reading-"]').count(), page5.locator('[data-testid^="sample-"]').count()))
        check('E02 no checkout modal, payment button or checkout wording exists',
              page5.locator('[data-testid="checkout-modal"]').count() == 0 and page5.locator('[data-testid="continue-payment"]').count() == 0 and page5.locator('[data-testid^="buy-"]').count() == 0
              and all(bad not in page5.inner_text('main.result-main') for bad in ['결제', '유료', '9,900', '$9.99']))
        page5.click('[data-testid="sample-full"]')
        page5.wait_for_selector('[data-testid="report-page"]')
        page5.wait_for_timeout(300)
        check('E03 sample button opens the sample viewer directly', page5.locator('[data-testid="checkout-modal"]').count() == 0 and page5.get_attribute('[data-testid="report-page"]', 'data-mode') == 'sample' and page5.url.endswith('#/report/sample/full'), page5.url)
        badge = page5.inner_text('[data-testid="report-sample-badge"]')
        check('E04 sample badge clearly marks preview, no server call, live AI still coming soon', '샘플' in badge and 'Sample' in badge and '서버 호출 없이' in badge and '준비 중' in badge, badge.replace('\n', ' ')[:120])
        mid_ad = page5.locator('[data-testid="ad-slot-report-mid"]')
        bot_ad = page5.locator('[data-testid="ad-slot-report-bottom"]')
        check('E04b report has mid + bottom ad slot markers (hidden while unconfigured)',
              mid_ad.count() == 1 and bot_ad.count() == 1 and mid_ad.get_attribute('data-ad-slot') == 'report-mid' and bot_ad.get_attribute('data-ad-slot') == 'report-bottom'
              and mid_ad.get_attribute('data-ad-provider') == 'none' and bot_ad.get_attribute('data-ad-provider') == 'none' and not mid_ad.is_visible() and not bot_ad.is_visible())
        mid_inside = page5.evaluate("() => { const m = document.querySelector('[data-testid=\"ad-slot-report-mid\"]'); const s = document.querySelector('.report-sections'); return !!(m && s && s.contains(m) && m.previousElementSibling && m.previousElementSibling.matches('[data-testid=\"report-section\"]') && m.nextElementSibling && m.nextElementSibling.matches('[data-testid=\"report-section\"]')); }")
        check('E04c report-mid ad slot sits between two report sections', mid_inside)
        check('E04d sample report carries no price or checkout wording',
              all(bad not in page5.inner_text('main.report-main') for bad in ['5,900', '9,900', '₩', '$9.99', '유료', '결제', 'Checkout']))
        title_ko = page5.inner_text('[data-testid="report-title"]')
        check('E05 sample report built from the just-calculated chart (庚 metal day master)', '한낮의 칼날' in title_ko and '도끼와 쇠' in title_ko and '庚(경)' in page5.inner_text('[data-testid="report-summary"]'), title_ko)
        sec_ids = page5.eval_on_selector_all('[data-testid="report-section"]', 'els => els.map(e => e.dataset.sectionId)')
        check('E06 full report has the 5 product sections in order', sec_ids == ['temperament', 'love', 'wealth', 'career', 'luck_10y'], sec_ids)
        ev_text = page5.inner_text('[data-testid="report-sections"], .report-sections')
        check('E07 evidence tag badges render as [일간] [오행] [십신] [대운]', '[일간]' in ev_text and '[오행]' in ev_text and '[십신]' in ev_text and '[대운]' in ev_text and page5.locator('[data-testid="evidence-tag"]').count() >= 10, page5.locator('[data-testid="evidence-tag"]').count())
        check('E08 keywords, strengths and cautions blocks are present', page5.locator('[data-testid="report-summary"] .keyword-row li').count() >= 3 and page5.locator('[data-testid="report-strengths"] li').count() >= 3 and page5.locator('[data-testid="report-cautions"] li').count() >= 2)
        check('E09 chart strip shows the four pillars', page5.locator('[data-testid="report-chart"] .report-pillar').count() == 4, page5.locator('[data-testid="report-chart"] .report-pillar').count())
        ok, d = overflow(page5)
        check('E10 sample report top has no horizontal overflow (390)', ok, d)
        page5.screenshot(path=os.path.join(DOWNLOAD_DIR, '_sajumemo_m2_report_ko_20261227.png'))
        page5.screenshot(path=os.path.join(shots, 'm2-report-ko-top.png'))

        # --- follow-up panel: 3 → 2 → 1 → 0
        page5.locator('[data-testid="followup-panel"]').scroll_into_view_if_needed()
        page5.wait_for_timeout(200)
        check('E11 follow-up counter starts at 3 / 3', '3 / 3' in page5.inner_text('[data-testid="followup-remaining"]'), page5.inner_text('[data-testid="followup-remaining"]'))
        check('E12 follow-up input and submit are shown', page5.locator('[data-testid="followup-input"]').count() == 1 and page5.locator('[data-testid="followup-submit"]').count() == 1)
        page5.fill('[data-testid="followup-input"]', '올해 연애운 어때?')
        page5.click('[data-testid="followup-submit"]')
        page5.wait_for_selector('[data-testid="followup-answer"]')
        page5.wait_for_timeout(200)
        ans1 = page5.inner_text('[data-testid="followup-answer"]')
        check('E13 first follow-up shows a chart-specific answer card with evidence tags', '올해 연애운 어때?' in ans1 and '庚(경)' in ans1 and ('[십신]' in ans1 or '[오행]' in ans1), ans1.replace('\n', ' ')[:140])
        check('E14 follow-up counter decrements 3 → 2', '2 / 3' in page5.inner_text('[data-testid="followup-remaining"]'), page5.inner_text('[data-testid="followup-remaining"]'))
        page5.screenshot(path=os.path.join(shots, 'm2-followup-ko-viewport.png'))
        page5.locator('[data-testid="followup-panel"]').screenshot(path=os.path.join(DOWNLOAD_DIR, '_sajumemo_m2_followup_ko_20261227.png'))

        page5.fill('[data-testid="followup-input"]', '돈 모으는 법 알려줘')
        page5.click('[data-testid="followup-submit"]')
        page5.wait_for_timeout(200)
        check('E15 follow-up counter decrements 2 → 1', '1 / 3' in page5.inner_text('[data-testid="followup-remaining"]') and page5.locator('[data-testid="followup-answer"]').count() == 2, page5.inner_text('[data-testid="followup-remaining"]'))
        page5.fill('[data-testid="followup-input"]', '2027년 운세는?')
        page5.click('[data-testid="followup-submit"]')
        page5.wait_for_timeout(250)
        check('E16 follow-up counter decrements 1 → 0 with three answer cards', '0 / 3' in page5.inner_text('[data-testid="followup-remaining"]') and page5.locator('[data-testid="followup-answer"]').count() == 3, page5.inner_text('[data-testid="followup-remaining"]'))
        check('E17 at 0 the panel ends: input removed and end notice shown', page5.locator('[data-testid="followup-input"]').count() == 0 and page5.locator('[data-testid="followup-ended"]').count() == 1 and '모두 사용' in page5.inner_text('[data-testid="followup-ended"]'))
        ok, d = overflow(page5)
        check('E18 report with three follow-up answers has no horizontal overflow (390)', ok, d)

        # --- copy link
        page5.evaluate("window.scrollTo(0, 0)")
        page5.wait_for_timeout(150)
        page5.click('[data-testid="report-copy-link"]')
        page5.wait_for_selector('[data-testid="toast"]')
        page5.wait_for_timeout(150)
        toast5 = page5.inner_text('[data-testid="toast"]')
        copied_flag = page5.get_attribute('[data-testid="report-copy-link"]', 'data-copied')
        clip = ''
        try:
            clip = page5.evaluate('navigator.clipboard.readText()')
        except Exception:
            clip = ''
        check('E19 copy-link button copies the unique report URL', '복사' in toast5 and copied_flag == 'true' and (clip == '' or clip.endswith('#/report/sample/full')), f'{toast5} / {copied_flag} / {clip[-40:]}')

        # --- print styles
        page5.emulate_media(media='print')
        page5.wait_for_timeout(200)
        disp = page5.evaluate("""() => {
          const g = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : 'missing'; };
          return { header: g('.site-header'), footer: g('.site-footer'), actions: g('[data-testid=\"report-actions\"]'), back: g('.report-back'), section: g('[data-testid=\"report-section\"]'), summary: g('[data-testid=\"report-summary\"]'), ad: g('[data-testid=\"ad-slot-report-mid\"]'), bodyBg: getComputedStyle(document.body).backgroundColor, grain: getComputedStyle(document.body, '::before').display };
        }""")
        check('E20 print styles hide site chrome, actions and ad slots', disp['header'] == 'none' and disp['footer'] == 'none' and disp['actions'] == 'none' and disp['back'] == 'none' and disp['grain'] == 'none' and disp['ad'] == 'none', disp)
        check('E21 print styles keep report content visible on white paper', disp['section'] != 'none' and disp['summary'] != 'none' and disp['bodyBg'] == 'rgb(255, 255, 255)', disp)
        page5.emulate_media(media='screen')
        page5.wait_for_timeout(150)

        # --- delete confirmation (cancel → confirm)
        page5.click('[data-testid="report-delete-open"]')
        page5.wait_for_selector('[data-testid="report-delete-dialog"]')
        dlg = page5.inner_text('[data-testid="report-delete-dialog"]')
        check('E22 delete asks for confirmation first', '삭제할까요' in dlg and '되돌릴 수 없어요' in dlg, dlg.replace('\n', ' ')[:80])
        page5.click('[data-testid="report-delete-cancel"]')
        page5.wait_for_timeout(150)
        check('E23 cancel keeps the report intact', page5.locator('[data-testid="report-delete-dialog"]').count() == 0 and page5.locator('[data-testid="report-page"]').count() == 1 and page5.locator('[data-testid="report-section"]').count() == 5)
        ok, d = overflow(page5)
        check('E24 report page no horizontal overflow after delete cancel (390)', ok, d)

        # dark theme sanity on report
        page5.click('[data-testid="theme-toggle"]')
        page5.wait_for_timeout(200)
        bg5 = page5.evaluate("getComputedStyle(document.body).backgroundColor")
        check('E25 report viewer works in dark theme', page5.evaluate("document.documentElement.dataset.theme") == 'dark' and bg5 == 'rgb(20, 23, 26)', bg5)
        page5.click('[data-testid="theme-toggle"]')
        page5.wait_for_timeout(150)

        page5.click('[data-testid="report-delete-open"]')
        page5.wait_for_selector('[data-testid="report-delete-dialog"]')
        page5.click('[data-testid="report-delete-confirm"]')
        page5.wait_for_selector('[data-testid="report-deleted"]')
        check('E26 confirm deletes: report is replaced by the deleted notice', page5.locator('[data-testid="report-page"]').count() == 0 and '삭제했어요' in page5.inner_text('[data-testid="report-deleted"]'))
        ok, d = overflow(page5)
        check('E27 deleted notice no horizontal overflow (390)', ok, d)

        # direct sample URL without any chart in memory → default sample chart
        page5.goto(base + '#/report/sample/newyear2027')
        page5.wait_for_selector('[data-testid="report-page"]')
        page5.wait_for_timeout(250)
        check('E28 direct sample URL of another product renders its own sample (2027, 7 sections)', '2027' in page5.inner_text('[data-testid="report-title"]') and page5.locator('[data-testid="report-section"]').count() == 7, page5.inner_text('[data-testid="report-title"]'))
        check('E29 newyear sample uses its own 1-question quota', '1 / 1' in page5.inner_text('[data-testid="followup-remaining"]'), page5.inner_text('[data-testid="followup-remaining"]'))
        page5.goto(base + '#/report/sample/couple')
        page5.wait_for_selector('[data-testid="report-page"]')
        page5.wait_for_timeout(250)
        check('E30 couple sample compares two charts (2 pillars strips, 3 sections, 2 questions)', page5.locator('[data-testid="report-chart"] .report-pillars').count() == 2 and page5.locator('[data-testid="report-section"]').count() == 3 and '2 / 2' in page5.inner_text('[data-testid="followup-remaining"]'), page5.inner_text('[data-testid="followup-remaining"]'))
        ok, d = overflow(page5)
        check('E31 couple sample no horizontal overflow (390)', ok, d)

        # live report link while the API server is not connected → honest offline panel
        page5.goto(base + '#/report/' + 'a' * 32)
        page5.wait_for_selector('[data-testid="report-offline"]')
        page5.wait_for_timeout(150)
        off = page5.inner_text('[data-testid="report-offline"]')
        check('E32 live link without API shows honest offline notice + sample link', '서버' in off and '샘플 리포트' in off and page5.locator('[data-testid="report-offline"] a[href="#/report/sample/full"]').count() == 1, off.replace('\n', ' ')[:120])
        ok, d = overflow(page5)
        check('E33 offline panel no horizontal overflow (390)', ok, d)

        check('E34 zero console errors (M2 ko)', log5.console_errors == [], log5.console_errors[:3])
        check('E35 zero page errors (M2 ko)', log5.page_errors == [], log5.page_errors[:3])
        check('E36 zero failed requests (M2 ko)', log5.failed == [], log5.failed[:3])
        check('E37 zero external requests (M2 ko)', log5.external == [], log5.external[:5])
        ctx5.close()

        # ------------------------------------------------------------ F: M2 sample report (ja mobile)
        ctx6 = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ja-JP', color_scheme='light', device_scale_factor=2, is_mobile=True, has_touch=True)
        page6 = ctx6.new_page()
        log6 = PageLog(page6, base_root)
        page6.goto(base + '#/report/sample/full', wait_until='networkidle')
        page6.wait_for_selector('[data-testid="report-page"]')
        page6.wait_for_timeout(250)
        check('F01 JA sample report uses Japanese by default', page6.evaluate('document.documentElement.lang') == 'ja' and 'サンプル' in page6.inner_text('[data-testid="report-sample-badge"]'), page6.inner_text('[data-testid="report-sample-badge"]').replace('\n', ' ')[:60])
        ja_title = page6.inner_text('[data-testid="report-title"]')
        check('F02 JA report title & summary in Japanese', ja_title == '斧と鉄 — 真昼の刃' and '日干' in page6.inner_text('[data-testid="report-summary"]'), ja_title)
        check('F03 JA full report has 5 sections with 日干/五行/通変星/大運 evidence tags', page6.locator('[data-testid="report-section"]').count() == 5 and '日干' in page6.inner_text('.report-sections') and '大運' in page6.inner_text('.report-sections'), page6.locator('[data-testid="report-section"]').count())
        check('F04 JA follow-up counter 3 / 3', '残りの質問 3 / 3' in page6.inner_text('[data-testid="followup-remaining"]'), page6.inner_text('[data-testid="followup-remaining"]'))
        ok, d = overflow(page6)
        check('F05 JA sample report no horizontal overflow (390)', ok, d)
        page6.screenshot(path=os.path.join(DOWNLOAD_DIR, '_sajumemo_m2_report_ja_20261227.png'))
        page6.screenshot(path=os.path.join(shots, 'm2-report-ja-top.png'))
        page6.locator('[data-testid="followup-panel"]').scroll_into_view_if_needed()
        page6.wait_for_timeout(200)
        page6.fill('[data-testid="followup-input"]', '仕事の運勢はどうですか')
        page6.click('[data-testid="followup-submit"]')
        page6.wait_for_selector('[data-testid="followup-answer"]')
        page6.wait_for_timeout(200)
        ja_ans = page6.inner_text('[data-testid="followup-answer"]')
        check('F06 JA follow-up answer in Japanese with evidence tags and 2 / 3 left', '仕事の運勢はどうですか' in ja_ans and '大運' in ja_ans and '残りの質問 2 / 3' in page6.inner_text('[data-testid="followup-remaining"]'), ja_ans.replace('\n', ' ')[:120])
        page6.set_viewport_size({'width': 360, 'height': 740})
        page6.wait_for_timeout(200)
        ok, d = overflow(page6)
        check('F07 JA report no horizontal overflow at 360px', ok, d)
        page6.set_viewport_size({'width': 390, 'height': 844})
        page6.wait_for_timeout(150)
        check('F08 zero console errors (M2 ja)', log6.console_errors == [], log6.console_errors[:3])
        check('F09 zero page errors (M2 ja)', log6.page_errors == [], log6.page_errors[:3])
        check('F10 zero failed requests (M2 ja)', log6.failed == [], log6.failed[:3])
        check('F11 zero external requests (M2 ja)', log6.external == [], log6.external[:5])
        ctx6.close()

        # ------------------------------------------------------------ G: M2 sample report (en desktop)
        ctx7 = browser.new_context(viewport={'width': 1280, 'height': 800}, locale='en-US', color_scheme='light', device_scale_factor=1)
        page7 = ctx7.new_page()
        log7 = PageLog(page7, base_root)
        page7.goto(base + '#/report/sample/bundle', wait_until='networkidle')
        page7.wait_for_selector('[data-testid="report-page"]')
        page7.wait_for_timeout(250)
        check('G01 EN sample bundle has 12 sections and 4 questions', page7.locator('[data-testid="report-section"]').count() == 12 and 'Questions left 4 / 4' in page7.inner_text('[data-testid="followup-remaining"]'), page7.inner_text('[data-testid="followup-remaining"]'))
        check('G02 EN evidence badges in English', '[Day Master]' in page7.inner_text('.report-sections') and '[Ten Gods]' in page7.inner_text('.report-sections') and 'Sample preview' in page7.inner_text('[data-testid="report-sample-badge"]'))
        ok, d = overflow(page7)
        check('G03 EN desktop report no horizontal overflow', ok, d)
        page7.screenshot(path=os.path.join(shots, 'm2-report-en-desktop.png'))
        page7.fill('[data-testid="followup-input"]', 'What about my money?')
        page7.click('[data-testid="followup-submit"]')
        page7.wait_for_selector('[data-testid="followup-answer"]')
        page7.wait_for_timeout(150)
        check('G04 EN follow-up answer with 3 / 4 left', 'wealth star' in page7.inner_text('[data-testid="followup-answer"]') and 'Questions left 3 / 4' in page7.inner_text('[data-testid="followup-remaining"]'), page7.inner_text('[data-testid="followup-remaining"]'))
        check('G05 zero console errors (M2 en)', log7.console_errors == [], log7.console_errors[:3])
        check('G06 zero page errors (M2 en)', log7.page_errors == [], log7.page_errors[:3])
        check('G07 zero external requests (M2 en)', log7.external == [], log7.external[:5])
        ctx7.close()

        browser.close()

    if httpd:
        httpd.shutdown()

    failed = [r for r in RESULTS if not r[1]]
    print(f'\nSUMMARY {args.tag}: {len(RESULTS) - len(failed)}/{len(RESULTS)} passed, {len(failed)} failed')
    with open(os.path.join(shots, f'results_{args.tag}.json'), 'w') as f:
        json.dump([{'name': n, 'ok': ok, 'detail': str(dt)} for n, ok, dt in RESULTS], f, ensure_ascii=False, indent=1)
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
