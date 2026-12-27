def middle():
 page.mouse.down(button='middle')
 page.mouse.up(button='middle')

errors=[]
page.on('pageerror',lambda e:errors.append(str(e)))

# 1. Verify prewarmed rigs & zero GL errors on menu
rigs_count,gl_err=ev('[rigs.size,gl.getError()]')
print('boot rigs:',rigs_count,'gl:',gl_err,flush=True)
assert rigs_count==14 and gl_err==0, f'Expected 14 prewarmed rigs, got {rigs_count}'
shot('newHome')

# 2. Settings persistence across reload
page.click('#options')
page.fill('#sens','1.6')
ev('$("sens").dispatchEvent(new Event("input"))')
page.select_option('#quality','1.35')
ev('$("quality").dispatchEvent(new Event("change"))')
page.reload(wait_until='load')
page.wait_for_function('gameReady',timeout=45000)
cfg=ev('[$("sens").value,$("quality").value]')
print('reloaded cfg:',cfg,flush=True)
assert cfg==['1.6','1.35'], f'Settings did not persist: {cfg}'
# Restore default High for consistent screenshots
page.click('#options')
page.select_option('#quality','1')
ev('$("quality").dispatchEvent(new Event("change"))')
page.fill('#sens','1')
ev('$("sens").dispatchEvent(new Event("input"))')
page.click('#resume')

# 3. Start story mode, test mouse spike clamp, wheel debounce, 3rd weapon DMR scope, melee shove, Esc resume
page.click('#start')
page.wait_for_function('state==="run"&&hasLock',timeout=10000)
# Spike clamp test
y0=ev('P.yaw')
ev('document.dispatchEvent(new MouseEvent("mousemove",{movementX:5000,movementY:0,bubbles:true}))')
dy=ev('Math.abs(P.yaw-'+str(y0)+')')
print('spike clamped dy:',round(dy,4),flush=True)
assert dy<0.75, f'Mouse spike not clamped: {dy}'

# Wheel debounce test (4 rapid wheel ticks should only switch once: 0 -> 1)
ev('for(let i=0;i<4;i++)document.dispatchEvent(new WheelEvent("wheel",{deltaY:120}))')
s1=ev('slot')
assert s1==1, f'Wheel debounce failed: slot={s1}'
page.wait_for_timeout(210)
ev('document.dispatchEvent(new WheelEvent("wheel",{deltaY:120}))')
s2=ev('slot')
assert s2==2, f'Expected slot 2 (DMR), got {s2}'
# Aim DMR scope + shoot tracer
page.mouse.down(button='right')
page.wait_for_timeout(220)
page.mouse.down(button='left')
page.wait_for_timeout(60)
page.mouse.up(button='left')
shot('dmrScope')
page.mouse.up(button='right')
assert ev('lens>2.6 && weapons[2].ammo===9'), 'DMR scope or shot failed'

# Melee shove test
page.keyboard.press('v')
assert ev('shove>0 && shoveCool>0'), 'Melee shove did not trigger'

# Esc pause & Esc resume test
page.keyboard.press('p')
page.wait_for_function('state==="pause"',timeout=5000)
page.keyboard.press('Escape')
page.wait_for_function('state==="run"',timeout=5000)
print('controls & Esc resume ok',flush=True)

# Left click re-lock test when pointer lock was dropped
ev('hasLock=false;if(document.pointerLockElement)document.exitPointerLock()')
page.wait_for_timeout(150)
# Click left button directly to verify it fires and attempts lockMouse without error
page.mouse.down(button='left')
page.mouse.up(button='left')
assert ev('state==="run" && gl.getError()===0')

# 4. Auditorium quick start, 1F interior, 2F balcony, Map 1F/2F/Tab toggle, Lore terminal
page.keyboard.press('p')
page.wait_for_function('state==="pause"',timeout=5000)
page.click('#quit')
page.click('#audStart')
page.wait_for_function('state==="run"',timeout=5000)
# Place player inside Auditorium 1F looking toward stage
ev('mobs=[];entered=255;spawnTime=9999;P.x=0;P.y=257;P.z=ground(0,257,0);P.upper=false;P.yaw=0;P.pitch=.04;let e=enemy(0,266,2,0,true);e.hp=e.maxHp*.62;e.rise=0;toastTime=0;paint()')
shot('aud1F')
# Place player on Auditorium 2F Balcony looking down at stage & elite
ev('P.x=0;P.y=260;P.z=ground(0,260,1);P.upper=true;P.yaw=0;P.pitch=-.32;toastTime=0;paint()')
# Inspect terminal #6 right at (0,260,1)
page.keyboard.press('e')
ev('paint()')
assert ev('intelFound===1 && loreTime>0'), 'Auditorium terminal interaction failed'
shot('aud2F')

# Test indoor map layer switching (1 -> 1F, 2 -> 2F, Tab -> campus, Esc -> close)
page.keyboard.press('m')
assert ev('pausedMap===true')
page.keyboard.press('1')
assert ev('mapFloor===0')
page.keyboard.press('2')
assert ev('mapFloor===1')
page.keyboard.press('Tab')
assert ev('mapFloor===2')
shot('mapCampus')
page.keyboard.press('Escape')
assert ev('pausedMap===false && state==="run"')
print('auditorium & map switching ok',flush=True)

# 5. Library 2F indoor fog & story relay visual check + 360-degree rotation checks (locked & unlocked edge-turn)
page.keyboard.press('p')
page.wait_for_function('state==="pause"',timeout=5000)
page.click('#quit')
page.click('#start')
page.wait_for_function('state==="run"',timeout=5000)
# 360-degree rotation test (locked relative mouse deltas)
y_start=ev('P.yaw')
ev('for(let i=0;i<40;i++)document.dispatchEvent(new MouseEvent("mousemove",{movementX:100,movementY:0,bubbles:true}))')
rot_locked=ev('P.yaw-'+str(y_start))
print('360 locked rotation rad:',round(rot_locked,2),flush=True)
assert rot_locked>6.3, f'Locked 360 rotation failed: {rot_locked}'
# 360-degree rotation test (unlocked fallback via screen-edge turning)
ev('hasLock=false;if(document.pointerLockElement)document.exitPointerLock();mouseX=W-2;mouseY=H/2;mouseIn=true')
y_edge=ev('P.yaw')
ev('for(let i=0;i<110;i++)update(.02)')
rot_edge=ev('P.yaw-'+str(y_edge))
print('360 unlocked edge rotation rad:',round(rot_edge,2),flush=True)
assert rot_edge>6.3, f'Unlocked 360 edge rotation failed: {rot_edge}'
ev('mouseIn=false;stage=1;let o=goals[1];field(pathMap,o.x,o.y,3000,o.upper);mobs=[];entered=255;spawnTime=9999;P.x=-8;P.y=-76;P.z=ground(-8,-76,1);P.upper=true;P.yaw=1.55;P.pitch=-.04;guide();let e=enemy(4,-76,2,1,false);e.hp=120;e.rise=0;toastTime=0;paint()')
shot('lib2FNew')

assert not errors, f'JS runtime errors occurred: {errors}'
assert ev('gl.getError()===0'), 'WebGL error detected'
print('ALL BROWSER CHECKS PASSED',flush=True)
