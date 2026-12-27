#!/usr/bin/env python3
"""Capture the 2026-12-27 Korean-accent (kstyle) first-screen shots + JA share card from the live site.

  /workspace/downloads/_sajumemo_ko_kstyle_20261227.png   390×844 @2x first screen
  /workspace/downloads/_sajumemo_en_kstyle_20261227.png   390×844 @2x first screen
  /workspace/downloads/_sajumemo_ja_kstyle_20261227.png   390×844 @2x first screen
  /workspace/downloads/_sajumemo_sharecard_ja_20261227.png  energy card PNG (ja, 1:1)
"""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = '/workspace/downloads'
BASE = sys.argv[1] if len(sys.argv) > 1 else 'https://tmdals6563-lgtm.github.io/sajumemo/'
DATE = sys.argv[2] if len(sys.argv) > 2 else '20261227'


def first_screen(browser, locale, shot_name, nickname):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale=locale, color_scheme='light',
                              device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.goto(BASE, wait_until='networkidle')
    page.wait_for_selector('[data-testid="home-page"]')
    page.wait_for_timeout(350)
    path = os.path.join(OUT, f'_sajumemo_{shot_name}_kstyle_{DATE}.png')
    page.screenshot(path=path)
    print('shot', path)
    return ctx, page


def main():
    os.makedirs(OUT, exist_ok=True)
    env = {**os.environ, 'FONTCONFIG_FILE': os.path.join(ROOT, 'fonts.conf')}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, env=env)

        ctx, page = first_screen(browser, 'ko-KR', 'ko', '승민')
        ctx.close()

        ctx, page = first_screen(browser, 'en-US', 'en', 'Min')
        ctx.close()

        ctx, page = first_screen(browser, 'ja-JP', 'ja', 'はる')
        page.fill('[data-testid="nickname"]', 'はる')
        page.select_option('[data-testid="birth-year"]', '1998')
        page.select_option('[data-testid="birth-month"]', '1')
        page.select_option('[data-testid="birth-day"]', '23')
        page.select_option('[data-testid="birth-hour"]', '10')
        page.select_option('[data-testid="birth-minute"]', '30')
        page.check('[data-testid="gender-female"]')
        page.click('[data-testid="submit-chart"]')
        page.wait_for_selector('[data-testid="result-page"]')
        page.wait_for_timeout(400)
        with page.expect_download(timeout=15000) as dl:
            page.click('[data-testid="download-card"]')
        card = os.path.join(OUT, f'_sajumemo_sharecard_ja_{DATE}.png')
        dl.value.save_as(card)
        print('card', card, os.path.getsize(card))
        ctx.close()

        browser.close()


if __name__ == '__main__':
    main()
