"""Check every static page and verify ZIP members against the public work manifest."""
import hashlib, html, json, re, sys, zipfile
import xml.etree.ElementTree as et
from pathlib import Path

root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent/'public'
origin='https://skill.chcbz.net'
rows=json.loads((root/'work.json').read_text())
keys={r['id'] for r in json.loads((root/'inventory.json').read_text())}
with zipfile.ZipFile(root/'work-12.zip') as z:
    assert len(z.infolist())==len(rows)==12 and z.testzip() is None
    for row in rows:
        key=row['id']
        assert key not in keys
        keys.add(key)
        data=z.read(f'skills/{key}/SKILL.md')
        assert data.startswith(f'---\nname: {key}\ndescription: '.encode())
        assert row['url']==origin+f'/work/{key}/SKILL.md'
        assert data==(root/f'work/{key}/SKILL.md').read_bytes()
        assert hashlib.sha256(data).hexdigest()==row['sha256']
assert len(keys)==5012
paths=[node.text[len(origin):] for node in et.parse(root/'sitemap.xml').iterfind('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
urls=set(paths)
assert len(paths)==len(urls)==10074
found=set()
for path in paths:
    assert path.startswith('/') and path.endswith('/') and '#' not in path
    page=(root/path[1:]/'index.html').read_text()
    assert page.count('<h1>')==1 and f'rel="canonical" href="{origin}{path}"' in page,path
    en=path[3:] if path.startswith('/zh/') else path
    for language,link in [('en',en),('zh-CN','/zh'+en),('x-default',en)]:
        assert link in urls and f'hreflang="{language}" href="{origin}{link}"' in page,path
    if path not in ['/','/zh/']:
        ld=json.loads(re.search(r'application/ld\+json">(.*?)</script>',page).group(1))
        assert ld['itemListElement'][-1]['item']==origin+path
    for ref in re.findall(r'href="(/[^"]*)"',page):
        ref=html.unescape(ref).split('#')[0].split('?')[0]
        if ref.endswith('/'):
            assert ref in urls,(path,ref)
            if '/categories/' in path and '/skills/' in ref:
                found.add(ref)
        else:
            assert (root/ref[1:]).is_file(),(path,ref)
assert found=={f'{prefix}/skills/{key}/' for prefix in ['', '/zh'] for key in keys}
print(len(found),'linked detail pages;',len(paths),'canonical URLs; ZIP hashes OK')
