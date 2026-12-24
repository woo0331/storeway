"""Exercise every directory target and navigation shortcut using local fixtures."""
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
from pathlib import Path
import sys

root='http://127.0.0.1:8114'
with sync_playwright() as pw:
    engine=pw.webkit if 'webkit' in sys.argv else pw.chromium
    b=engine.launch(executable_path=engine.executable_path if engine.name=='webkit' else '/usr/bin/chromium')
    errors=[]
    for lang in ['en','ko','vi']:
        p=b.new_page(locale=lang,viewport={'width':375,'height':812},is_mobile=True,has_touch=True)
        p.set_default_timeout(45000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 else None)
        p.goto(root+('/' if lang=='en' else '/'+lang))
        for width in (320,390,768,1366):
            p.set_viewport_size({'width':width,'height':820})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,lang)
            assert p.locator('.hp-directory-bar').count()==1
            assert p.locator('#categories a').count()==19
        result=p.evaluate("""async()=>{
          const imgs=[...document.querySelectorAll('.hp-quick-icon,#categories img')];
          await Promise.all(imgs.map(i=>{i.loading='eager';return i.decode()}));
          return imgs.filter(i=>i.naturalWidth>0).length
        }""")
        assert result==23,result
        p.locator('.hp-dir-open').click()
        assert p.locator('.hp-dir-category-head').count()==19
        hrefs=p.locator('.hp-dir-dialog a, .hp-home-priority nav a, #categories a, .hp-dir-mainlink').evaluate_all('(a)=>a.map(n=>n.href)')
        for href in hrefs:
            u=urlsplit(href)
            assert u.netloc=='127.0.0.1:8114' and Path('dist'+u.path+'.html').is_file(),href
        p.fill('.hp-dir-search','eSIM')
        assert p.locator('.hp-dir-category-head[href^="/services/mobile"]').count()==1
        p.click('.hp-dir-close')
        p.locator('#life-home').scroll_into_view_if_needed()
        p.wait_for_selector('#life-profile')
        p.wait_for_selector('#life-summary .life-summary-head')
        p.locator('#daily-home').scroll_into_view_if_needed()
        p.wait_for_selector('.daily-home-heading')
        p.locator('#journeys').scroll_into_view_if_needed()
        p.wait_for_selector('[data-journey="work"]')
        assert not errors,errors
        print(engine.name,lang,len(hrefs),'internal links, 23 images, menu, search, scrolling PASS',flush=True)
        p.close()
    b.close()
