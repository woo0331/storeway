from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844},locale='en-US')
 p.set_default_timeout(15000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 u='http://127.0.0.1:8114'
 p.goto(u+'/')
 for code in ['ko','vi','en']:
  p.locator('.kw-language-trigger').first.click()
  p.locator('input[value="'+code+'"]').locator('..').click()
  p.click('.kw-locale-apply')
  p.wait_for_url(u+'/'+('' if code=='en' else code))
  assert p.evaluate('document.documentElement.lang')==code
  print('language',code)
 p.click('#hp-menu summary');p.click('#life-region')
 p.locator('[data-life-field="region"]').select_option('seoul')
 p.click('#life-region-close');p.reload()
 assert 'Seoul' in p.locator('#life-region').text_content()
 print('region')
 p.click('[data-journey="work"]');p.wait_for_selector('#modal[open]');p.keyboard.press('Escape')
 print('modal')
 p.fill('#search','eSIM');p.press('#search','Enter')
 p.locator('.hp-dir-dialog[open] a[href^="/services/mobile"]').first.click();p.wait_for_url('**/services/mobile?browse=1#kw-fit')
 print('search')
 p.click('#save-service');p.reload()
 assert p.locator('#save-service').get_attribute('aria-pressed')=='true'
 p.goto(u+'/');p.click('#hp-menu summary');p.click('[data-action="saved"]')
 p.wait_for_url('**/my-plans');assert 'Mobile' in p.locator('body').inner_text()
 print('saved')
 p.goto(u+'/ko');p.click('.bottom-nav a[href="/jobs"]')
 p.wait_for_url('**/ko/jobs')
 print('navigation')
 p.goto(u+'/?q=eSIM');p.wait_for_selector('.hp-dir-dialog[open] a[href^="/services/mobile"]');assert p.input_value('#search')=='eSIM'
 p.click('.hp-dir-dialog[open] .hp-dir-close');p.click('.bottom-nav a[href="/account"]');p.wait_for_url('**/account');p.wait_for_selector('#vault-open');p.wait_for_selector('#vault-new')
 print('SearchAction + account entry',errors)
 assert not errors, errors
