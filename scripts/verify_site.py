#!/usr/bin/env python3
"""SajuMemo M1 verification — local dist or live URL.

Usage: python3 verify.py [--url URL] [--shots DIR]
Without --url it serves DIST at http://127.0.0.1:4199/sajumemo/.
"""
import argparse
import functools
import http.server
import json
import os
import shutil
import sys
import threading
import time
import urllib.parse

from playwright.sync_api import sync_playwright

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

        # pricing + modal
        pricing_text = page.inner_text('[data-testid="pricing-section"]')
        for needle in ['5,900원', '$4.99', '9,900원', '$9.99', '7,900원', '$7.99', '12,900원', '$12.99', '2027 신년 운세', '종합 사주 리포트', '둘이 궁합', '올인원 번들']:
            check(f'A22 pricing shows {needle}', needle in pricing_text)
        check('A23 four product cards', page.locator('[data-testid^="product-"]').count() == 4, page.locator('[data-testid^="product-"]').count())
        check('A24 four locked preview cards', page.locator('.lock-card').count() == 4)
        page.click('[data-testid="buy-full"]')
        page.wait_for_selector('[data-testid="checkout-modal"]')
        modal_text = page.inner_text('[data-testid="checkout-modal"]')
        check('A25 modal shows price & refund consent', '9,900원' in modal_text and '단순 변심' in modal_text)
        page.click('[data-testid="continue-payment"]', force=True)
        page.wait_for_timeout(150)
        check('A26 unchecked consent blocks payment (hint shown, no coming soon)', page.locator('[data-testid="coming-soon"]').count() == 0 and '체크박스' in page.inner_text('[data-testid="checkout-modal"]'))
        page.check('[data-testid="refund-confirm"]')
        page.click('[data-testid="continue-payment"]')
        page.wait_for_selector('[data-testid="coming-soon"]')
        cs = page.inner_text('[data-testid="coming-soon"]')
        check('A27 coming soon modal shown honestly', 'Coming soon — Payment integration in progress' in cs, cs.replace('\n', ' ')[:120])
        page.screenshot(path=os.path.join(shots, 'ko-modal-comingsoon.png'))
        page.click('[data-testid="modal-close"]')
        page.wait_for_timeout(150)
        check('A28 modal closed', page.locator('[data-testid="checkout-modal"]').count() == 0)
        ok, d = overflow(page)
        check('A29 no overflow after modal (390)', ok, d)

        page.screenshot(path=os.path.join(shots, 'ko-result-full.png'), full_page=True)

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
        page2.locator('[data-testid="pricing-section"]').screenshot(path=os.path.join(shots, 'en-pricing.png'))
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

        pricing_ja = page4.inner_text('[data-testid="pricing-section"]')
        for needle in ['¥680', '$4.99', '¥1,480', '$9.99', '¥1,180', '$7.99', '¥1,980', '$12.99', '2027年 新年の運勢', '総合四柱推命レポート', 'ふたりの相性', 'お得なセット']:
            check(f'D23 JA pricing shows {needle}', needle in pricing_ja)
        check('D24 JA four product cards & four locked previews', page4.locator('[data-testid^="product-"]').count() == 4 and page4.locator('.lock-card').count() == 4)
        page4.click('[data-testid="buy-full"]')
        page4.wait_for_selector('[data-testid="checkout-modal"]')
        modal_ja = page4.inner_text('[data-testid="checkout-modal"]')
        check('D25 JA modal shows ¥1,480 & refund consent', '¥1,480' in modal_ja and '返金' in modal_ja, modal_ja.replace('\n', ' ')[:120])
        page4.click('[data-testid="continue-payment"]', force=True)
        page4.wait_for_timeout(150)
        check('D26 JA unchecked consent blocks payment', page4.locator('[data-testid="coming-soon"]').count() == 0 and 'チェック' in page4.inner_text('[data-testid="checkout-modal"]'))
        page4.check('[data-testid="refund-confirm"]')
        page4.click('[data-testid="continue-payment"]')
        page4.wait_for_selector('[data-testid="coming-soon"]')
        cs_ja = page4.inner_text('[data-testid="coming-soon"]')
        check('D27 JA coming soon modal shown honestly', '準備中' in cs_ja, cs_ja.replace('\n', ' ')[:100])
        page4.click('[data-testid="modal-close"]')
        page4.wait_for_timeout(150)
        ok, d = overflow(page4)
        check('D28 JA no overflow after modal (390)', ok, d)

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
