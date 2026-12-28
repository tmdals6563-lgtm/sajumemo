#!/usr/bin/env python3
"""Builds the M1 review sheets from the live (or local) site.

  _sajumemo_m1_ko_mobile_<date>.png   KO 390×844: landing/input · free teaser · energy card · paid previews
  _sajumemo_m1_en_mobile_<date>.png   EN 390×844: result · paid previews · legal
  _sajumemo_m1_sharecard_<date>.png   the PNG downloaded by the in-app "Download PNG" button

Usage: python3 make_deliverables.py [--url URL] [--outdir /workspace/downloads] [--date 20261227]
Local default: serves DIST at http://127.0.0.1:4196/sajumemo/.
"""
import argparse
import functools
import http.server
import os
import shutil
import tempfile
import threading

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.environ.get('SAJUMEMO_DIST', '/workspace/sajumemo/dist')
PAPER = (244, 239, 228)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server(port):
    site = os.path.join(ROOT, 'site')
    if os.path.exists(site):
        shutil.rmtree(site)
    os.makedirs(site)
    shutil.copytree(DIST, os.path.join(site, 'sajumemo'))
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Quiet, directory=site))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def stack(paths, out_path, gap=28):
    imgs = [Image.open(p).convert('RGB') for p in paths]
    width = max(im.width for im in imgs)
    height = sum(im.height for im in imgs) + gap * (len(imgs) - 1) + gap * 2
    sheet = Image.new('RGB', (width, height), PAPER)
    y = gap
    for im in imgs:
        sheet.paste(im, ((width - im.width) // 2, y))
        y += im.height + gap
    sheet.save(out_path, optimize=True)
    print('sheet', out_path, sheet.size)


def set_form(page, nickname, year, month, day, hour, minute, gender):
    page.fill('[data-testid="nickname"]', nickname)
    page.select_option('[data-testid="birth-year"]', str(year))
    page.select_option('[data-testid="birth-month"]', str(month))
    page.select_option('[data-testid="birth-day"]', str(day))
    page.select_option('[data-testid="birth-hour"]', str(hour))
    page.select_option('[data-testid="birth-minute"]', str(minute))
    page.check(f'[data-testid="gender-{gender}"]')
    page.click('[data-testid="submit-chart"]')
    page.wait_for_selector('[data-testid="result-page"]')
    page.wait_for_timeout(400)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default=None)
    ap.add_argument('--outdir', default='/workspace/downloads')
    ap.add_argument('--date', default='20261227')
    args = ap.parse_args()

    httpd = None
    if args.url:
        base = args.url if args.url.endswith('/') else args.url + '/'
    else:
        httpd = start_server(4196)
        base = 'http://127.0.0.1:4196/sajumemo/'
    print('BASE', base)

    work = tempfile.mkdtemp(prefix='sajumemo-sheet-')
    os.makedirs(args.outdir, exist_ok=True)
    env = {**os.environ, 'FONTCONFIG_FILE': os.path.join(ROOT, 'fonts.conf')}

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, env=env)

        # ---------- KO mobile
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', color_scheme='light', device_scale_factor=2, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        page.goto(base, wait_until='networkidle')
        page.wait_for_selector('[data-testid="home-page"]')
        page.wait_for_timeout(300)
        home_full = os.path.join(work, 'ko_home_full.png')
        page.screenshot(path=home_full, full_page=True)
        box = page.locator('#birth-form').bounding_box()
        form_bottom = int((box['y'] + box['height'] + 26) * 2)
        home = Image.open(home_full).convert('RGB')
        home_crop = os.path.join(work, 'ko_home_crop.png')
        home.crop((0, 0, home.width, min(form_bottom, home.height))).save(home_crop)

        set_form(page, '승민', 1998, 1, 23, 10, 30, 'female')
        page.add_style_tag(content='.site-header{display:none !important} body{background-image:none !important}')
        parts = [home_crop]
        for i, sel in enumerate([
            'main.result-main > header.result-head',
            'section[aria-labelledby="h-pillars"]',
            'section[aria-labelledby="h-daymaster"]',
            'section[aria-labelledby="h-elements"]',
            'section[aria-labelledby="h-luck"]',
            'section[aria-labelledby="h-card"]',
            'section[aria-labelledby="h-free"]',
        ]):
            path = os.path.join(work, f'ko_{i}.png')
            page.locator(sel).screenshot(path=path)
            parts.append(path)
        ko_out = os.path.join(args.outdir, f'_sajumemo_m1_ko_mobile_{args.date}.png')
        stack(parts, ko_out)

        # share card download
        with page.expect_download(timeout=15000) as dl:
            page.click('[data-testid="download-card"]')
        card_out = os.path.join(args.outdir, f'_sajumemo_m1_sharecard_{args.date}.png')
        dl.value.save_as(card_out)
        print('card', card_out, Image.open(card_out).size)
        ctx.close()

        # ---------- EN mobile
        ctx2 = browser.new_context(viewport={'width': 390, 'height': 844}, locale='en-US', color_scheme='light', device_scale_factor=2, is_mobile=True, has_touch=True)
        page2 = ctx2.new_page()
        page2.goto(base, wait_until='networkidle')
        page2.wait_for_selector('[data-testid="home-page"]')
        page2.wait_for_timeout(200)
        set_form(page2, 'Min', 2000, 2, 4, 21, 40, 'male')
        page2.add_style_tag(content='.site-header{display:none !important} body{background-image:none !important}')
        en_parts = []
        for i, sel in enumerate([
            'main.result-main > header.result-head',
            'section[aria-labelledby="h-pillars"]',
            'section[aria-labelledby="h-daymaster"]',
            'section[aria-labelledby="h-card"]',
            'section[aria-labelledby="h-free"]',
        ]):
            path = os.path.join(work, f'en_{i}.png')
            page2.locator(sel).screenshot(path=path)
            en_parts.append(path)
        page2.goto(base + '#/legal/privacy')
        page2.wait_for_selector('[data-testid="legal-privacy"]')
        page2.wait_for_timeout(400)
        legal_path = os.path.join(work, 'en_legal.png')
        page2.screenshot(path=legal_path, clip={'x': 0, 'y': 0, 'width': 390, 'height': 1500})
        en_parts.append(legal_path)
        en_out = os.path.join(args.outdir, f'_sajumemo_m1_en_mobile_{args.date}.png')
        stack(en_parts, en_out)
        ctx2.close()

        browser.close()
    if httpd:
        httpd.shutdown()
    shutil.rmtree(work, ignore_errors=True)


if __name__ == '__main__':
    main()
