"""Run against the built site and the local mock server only."""
from playwright.sync_api import sync_playwright
url = 'http://127.0.0.1:8113'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    errors=[]
    for code in ['vi','ko','en']:
        p=browser.new_page(locale=code,viewport={'width':360,'height':780})
        p.on('pageerror',lambda e: errors.append(str(e)))
        prefix='' if code=='en' else '/'+code
        p.goto(url+'/')
        p.wait_for_url(url+(prefix or '/'))
        p.locator('.hp-dir-open').first.click()
        p.wait_for_selector('.hp-dir-dialog[open] .hp-dir-result-count')
        p.keyboard.press('Escape')
        p.locator('#daily-home').scroll_into_view_if_needed()
        p.wait_for_selector('#daily-home .daily-home-heading')
        p.locator('#services').scroll_into_view_if_needed()
        p.wait_for_selector('#categories button.category')
        assert p.locator('#categories button.category').count()==12
        p.goto(url+prefix+'/services/mobile')
        p.click('.hp-guide a[href*="compare"]')
        p.wait_for_url(url+prefix+'/compare#cost-guide')
        for name,value in zip(['months','monthlyA','extraA','monthlyB','extraB'],['12','20000','10000','22000','0']):
            p.fill('#hp-cost [name='+name+']',value)
        out=p.locator('#hp-cost output')
        assert '14000' in out.inner_text().replace(',','').replace('.',''),out.inner_text()
        p.fill('#hp-cost [name=months]','-3')
        assert not out.inner_text()
        p.goto(url+'/request?category=mobile')
        btn=p.locator('#intake-form button:has(+ #quote-prep)')
        btn.click()
        assert p.input_value('#intake-form [name=subject]')
        assert len(p.input_value('#intake-form [name=detail]'))>40
        assert btn.is_hidden() and not p.is_checked('#intake-form [name=consent]')
        assert p.locator('.hp-legal a').first.get_attribute('href')==prefix+'/terms'
        assert p.evaluate('document.documentElement.scrollWidth')==360
        print(code,'menu, lazy services, quote, request, privacy OK')
        p.close()
    p=browser.new_page(locale='en',viewport={'width':390,'height':844})
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(url+'/')
    codes=p.evaluate('KokoLocale.locales.map(l=>l.code)')
    assert len(codes)==31
    for code in codes:
        if code in ('ko','vi','en'):continue
        p.evaluate('c=>KokoLocale.choose(c)',code)
        p.wait_for_function('c=>KokoLocale.current().code===c && document.querySelector("#search").placeholder===KokoLocale.current().search',arg=code,timeout=4000)
        assert p.evaluate('document.documentElement.scrollWidth')==390,code
    assert not errors,errors
    print('All additional navigation packs passed')
    browser.close()
