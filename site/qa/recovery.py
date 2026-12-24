"""Synthetic receipt recovery with no real customer or remote endpoint."""
from playwright.sync_api import sync_playwright
import sys

base='http://127.0.0.1:8114'
with sync_playwright() as pw:
    engine=getattr(pw,sys.argv[1] if len(sys.argv)>1 else 'chromium')
    browser=engine.launch(executable_path=engine.executable_path if engine.name=='webkit' else '/usr/bin/chromium')
    for lang in ('ko','vi','en'):
        p=browser.new_page(locale=lang,viewport={'width':375,'height':812},is_mobile=True,has_touch=True)
        p.set_default_timeout(45000)
        errors=[]
        calls=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        def mock(route):
            req=route.request.post_data_json
            if req['op']!='submit':
                route.fulfill(json={'data':[]})
                return
            calls.append(req['data'])
            if len(calls)==1:
                route.fulfill(status=200,body='<html>Checking browser</html>',content_type='text/html')
            elif len(calls)==2:
                route.fulfill(json={'data':{'status':'received'}})
            elif len(calls)==3:
                route.abort()
            else:
                route.fulfill(json={'data':{'id':'test-only','status':'received'}})
        p.route('**/api/kokoway',mock)
        prefix='' if lang=='en' else '/'+lang
        p.goto(base+prefix+'/services/mobile')
        p.click('.hp-guide a[href*="request"]')
        p.click('#intake-form button:has(+ #quote-prep)')
        p.click('#send')
        assert not calls
        p.check('#intake-form [name=consent]')
        p.evaluate('()=>{const form=document.querySelector("#intake-form");form.requestSubmit();form.requestSubmit()}')
        p.wait_for_selector('#retry-intake')
        assert len(calls)==1 and not p.locator('#receipt').is_visible()
        p.reload()
        p.wait_for_selector('#retry-intake')
        assert len(calls)==1
        for i in (2,3,4):
            p.click('#retry-intake')
            p.wait_for_selector('#retry-intake:enabled' if i<4 else '#receipt')
            assert len(calls)==i and calls[-1]==calls[0]
        assert calls[0]['token'] not in p.url
        assert p.locator('#receipt').is_visible() and not p.locator('#intake-form').is_visible()
        assert not errors,errors
        print(engine.name,lang,'PASS consent, repeated submit, malformed response, reload, offline retry, same key, receipt',flush=True)
        p.close()
    browser.close()
