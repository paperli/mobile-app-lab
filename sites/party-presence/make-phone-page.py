#!/usr/bin/env python3
"""Writes dist/phone.html, the phone hub endpoint, from dist/index.html (the
desktop hub endpoint). The pages share every script and stylesheet; phone.html
only sets data-view="phone" on <html> and its own title. Run after editing
dist/index.html:  python3 sites/party-presence/make-phone-page.py"""
from pathlib import Path

dist = Path(__file__).resolve().parent / 'dist'
html = (dist / 'index.html').read_text()
html = html.replace('<html lang="en">', '<html lang="en" data-view="phone">', 1)
html = html.replace('<title>Weekend · A little more party</title>', '<title>Weekend · Phone hub</title>', 1)
html = html.replace('<!doctype html>', '<!doctype html>\n<!-- Generated from index.html by make-phone-page.py. Edit index.html, then re-run it. -->', 1)
(dist / 'phone.html').write_text(html)
print('wrote', dist / 'phone.html')
