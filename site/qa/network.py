"""Synthetic mobile check. Run with the local site/qa/server.cjs fixture."""
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for device,lang in [('Pixel 5','vi'),('iPhone 13','ko')]:
        p=b.new_page(**pw.devices[device],locale=lang)
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
        c=p.context.new_cdp_session(p)
        c.send('Network.enable')
        c.send('Network.emulateNetworkConditions',dict(offline=False,latency=150,downloadThroughput=200000,uploadThroughput=90000,connectionType='cellular4g'))
        p.goto('http://127.0.0.1:8113/'+lang,timeout=90000)
        p.locator('.hp-dir-open').first.click()
        p.wait_for_selector('.hp-dir-dialog[open]')
        p.keyboard.press('Escape')
        p.fill('#search','eSIM')
        p.press('#search','Enter')
        p.locator('.hp-dir-dialog[open] a[href^="/services/mobile"]').first.click()
        p.wait_for_url('**/'+lang+'/services/mobile?browse=1#kw-fit',timeout=90000)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        print(device,lang,'PASS')
        p.close()
    b.close()
