"""Validate generated search and advertising surfaces before deployment."""
from collections import Counter
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

root = Path('dist')
site = 'https://stressprompter.pages.dev'
publisher = 'pub-2656805989259054'


def locations(name):
    tree = ET.parse(root / name)
    return [node.text for node in tree.findall('./*/{*}loc')]


urls = locations('sitemap.xml')
assert urls and len(urls) == len(set(urls)), 'Missing or duplicate URLs'
parts = locations('sitemap-index.xml')
assert len(parts) == 4
assert sorted(url for part in parts for url in locations(part.split('/')[-1])) == sorted(urls)
assert f'Sitemap: {site}/sitemap.xml' in (root / 'robots.txt').read_text()
assert f'google.com, {publisher}, DIRECT, f08c47fec0942fa0' in (root / 'ads.txt').read_text()

slots = Counter()
for url in urls:
    assert url.startswith(site + '/'), url
    path = urlsplit(url).path
    relative = path[1:] + ('index.html' if path.endswith('/') else '.html')
    page = (root / relative).read_text()
    assert f'rel="canonical" href="{url}"' in page, url
    assert 'content="noindex' not in page, url
    local = re.sub(r'^/(zh|fr|es)/', '/', path)
    units = re.findall(r'data-placement="([^"]+)"', page)
    allowed = {'/words/': 'library', '/words/topic/ai/': 'ai'}.get(local)
    if local.startswith('/guides/'):
        allowed = 'guide'
    assert units == ([allowed] if allowed else []), url
    slots.update(units)
    if units or local == '/':
        assert f'name="google-adsense-account" content="ca-{publisher}"' in page, url
    if local == '/':
        assert 'adsbygoogle.js' not in page and 'id="pro-dialog"' not in page, url
        schemas = re.findall(r'<script type="application/ld\+json">(.*?)</script>', page, re.S)
        prices = [float(offer['price']) for schema in schemas
                  for offer in json.loads(schema).get('offers', [])]
        assert prices and all(price == 0 for price in prices), url
assert set(slots) == {'guide', 'library', 'ai'}
print(len(urls), 'unique canonical pages checked', dict(slots))
