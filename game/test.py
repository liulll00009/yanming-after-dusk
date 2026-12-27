from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
p=Path(__file__).resolve().parent
out=p.parent/'outputs'/'雁鸣尸潮'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling'])
 page=b.new_page(viewport={'width':1280,'height':720})
 page.on('pageerror',lambda e:print('JS error',e,e.stack,flush=True))
 page.on('console',lambda e:print(e.type,e.text[:480],flush=True) if e.type in ['warning','error'] else None)
 page.goto((out/'雁鸣尸潮.html').as_uri(),wait_until='load')
 ev=page.evaluate
 def shot(n):
  page.screenshot(path=str(p/(n+'.jpg')),quality=93,timeout=30000)
  print(n,ev('[state,t,gl.getError()]'),flush=True)
 page.wait_for_function('gameReady || $("loading").textContent.length>30',timeout=45000)
 if not ev('gameReady'):print(ev('$("loading").textContent'));sys.exit(1)
 if len(sys.argv)==1:
  shot('menu')
  page.click('#start')
  shot('start')
  print(ev('[hasLock,route.length,lead,P,mobs.length]'))
  page.keyboard.press('m');shot('map')
  page.keyboard.press('m')
  ev('P.x=0;P.y=-249;P.z=.43;P.pitch=.145;P.yaw=0;guide();paint()')
  shot('lake')
 else:exec((p/sys.argv[1]).read_text('utf8'))
 b.close()

