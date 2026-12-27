def middle():
 page.mouse.down(button='middle')
 page.mouse.up(button='middle')
def verifies_reticle():
 result=ev("""() => {
 const x=hud.width/2|0,y=hud.height/2|0;
 paint();
 return [
  ['html','body','#hud','#scene'].every(s=>getComputedStyle(document.querySelector(s)).cursor==='none'),
  getComputedStyle(document.elementFromPoint(innerWidth/2,innerHeight/2)).cursor,
  [...g.getImageData(x,y,1,1).data],!!document.pointerLockElement,gl.getError()
 ]
 }""")
 print('active',result,flush=True)
 assert result[0] and result[1]=='none' and result[2][3]>180 and result[4]==0
assert ev('getComputedStyle($("start")).cursor==="pointer"')
page.click('#start')
page.wait_for_function('state==="run"&&hasLock&&document.pointerLockElement===document.body')
verifies_reticle()
before=ev('[P.yaw,P.pitch]')
page.mouse.move(610,295)
assert ev('[P.yaw,P.pitch]')!=before
before=ev('[P.yaw,P.pitch,slot,weapons[0].ammo]')
middle()
page.wait_for_timeout(120)
assert ev('[P.yaw,P.pitch,slot,weapons[0].ammo]')==before
verifies_reticle()
shot('cursorPlay')
page.keyboard.press('p')
page.wait_for_function('state==="pause"&&!document.pointerLockElement')
assert ev('getComputedStyle($("resume")).cursor==="pointer"&&getComputedStyle(document.body).cursor!=="none"')
print("pause cursor ok")
page.click('#resume')
page.wait_for_function('state==="run"&&hasLock')
verifies_reticle()
page.keyboard.press('Escape')
page.wait_for_function('state==="pause"&&!document.pointerLockElement')
assert ev('getComputedStyle($("resume")).cursor==="pointer"')
page.click('#quit')
page.wait_for_function('state==="menu"')
assert ev('getComputedStyle($("start")).cursor==="pointer"')
ev("""() => {
 document.body.requestPointerLock=()=>Promise.reject(new Error("lock unavailable"));
}""")
page.click('#libStart')
page.wait_for_timeout(200)
assert ev('!hasLock&&state==="run"')
verifies_reticle()
prev=ev('P.yaw')
page.mouse.move(450,250)
assert ev('P.yaw')!=prev
ev('delete document.body.requestPointerLock')
middle()
page.wait_for_function('hasLock&&document.pointerLockElement===document.body',timeout=4500)
verifies_reticle()
ev('document.exitPointerLock()')
page.wait_for_function('state==="pause"')
assert ev('getComputedStyle($("resume")).cursor==="pointer"')
print('CURSOR TESTS PASSED')
