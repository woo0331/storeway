from playwright.async_api import async_playwright
from pathlib import Path
import asyncio,re,json,sys
from urllib.parse import urlsplit
paths=re.findall(r'<loc>https://storeway.co.kr(.*?)</loc>',Path('dist/sitemap.xml').read_text())
async def main():
 failures=[]
 async with async_playwright() as pw:
  engine=pw.webkit if "webkit" in sys.argv else pw.chromium
  b=await engine.launch(executable_path=engine.executable_path if engine.name=="webkit" else "/usr/bin/chromium")
  async def worker(js,lang):
   p=await b.new_page(java_script_enabled=js,locale=lang)
   errors=[];stats=[]
   p.on('response',lambda r:stats.append(r.status) if r.status<400 else errors.append(str(r.status)+' '+r.url))
   p.on('requestfailed',lambda r:errors.append(r.failure+' '+r.url) if 'ABORTED' not in r.failure else None)
   p.on('pageerror',lambda e:errors.append(str(e)[:120]))
   p.on('console',lambda e:errors.append(e.text[:120]) if e.type=='error' else None)
   for path in paths:
    if (path.split('/')[1] if path.split('/')[1] in ['ko','vi'] else 'en')!=lang:continue
    errors.clear();stats.clear()
    try:
     await p.set_viewport_size({'width':390,'height':844})
     r=await p.goto('http://127.0.0.1:8114'+path,timeout=40000)
     for w in [390,1366]:
      await p.set_viewport_size({'width':w,'height':844})
      await p.wait_for_timeout(140 if js else 15)
      data=await p.evaluate("""()=>[document.documentElement.lang,document.body.innerText.length,document.querySelectorAll('h1').length,document.documentElement.scrollWidth,document.querySelector('h1')?.innerText?.slice(0,30),document.querySelectorAll('.hp-pre').length]""")
      if data[3]>w:errors.append('overflow '+str(w)+' '+str(data[3]))
     links=await p.evaluate('''()=>[...new Set([...document.querySelectorAll("a[href]")].filter(a=>a.origin===location.origin).map(a=>a.pathname))]''')
     for href in links:
      route=urlsplit(href).path.strip('/')
      if route and not Path('dist',route+'.html').is_file() and not Path('dist',route).is_file():
       errors.append('link '+href)
     if data[0]!=lang or data[1]<55 or data[2]!=1 or (js and data[5]) or not data[4]:errors.append('body')
     if errors or r.status!=200:failures.append(path)
     print(json.dumps([path,js,r.status,len(stats),data,errors],ensure_ascii=False),flush=True)
    except Exception as e:failures.append(path);print(json.dumps([path,js,0,0,[],[str(e)[:135]]]),flush=True)
   await p.close()
  await asyncio.gather(*(worker(j,l) for l in ['en','ko','vi'] for j in ([True] if engine.name=="webkit" else [True,False])))
  assert not failures, failures
asyncio.run(main())
