const pad=n=>String(floor(n)).padStart(2,'0'),clock=n=>pad(n/60)+':'+pad(n%60);
const hot='#ff682f',teal='#61f4cf',paper='#f5f1e5',dim='#acbfbe',panel='#071519d9',CFG_KEY='hnit_after_dusk_cfg';
let map=document.createElement('canvas'),last=0,wheelAt=0;
function loadCfg(){
 try{
  let c=JSON.parse(localStorage.getItem(CFG_KEY)||'{}');
  if(c.sens!=null)$('sens').value=c.sens;
  if(c.volume!=null)$('volume').value=c.volume;
  if(c.quality!=null&&[...$('quality').options].some(o=>o.value===String(c.quality)))$('quality').value=String(c.quality)
 }catch{}
}
function saveCfg(){
 try{localStorage.setItem(CFG_KEY,JSON.stringify({sens:$('sens').value,volume:$('volume').value,quality:$('quality').value}))}catch{}
}
function updateMenuBest(){
 let el=$('bestLine');if(!el)return;
 try{
  let story=+localStorage.getItem('校园撤离')||0;
  let surv=max(+localStorage.getItem('无尽守夜0')||0,+localStorage.getItem('无尽守夜1')||0,+localStorage.getItem('无尽守夜2')||0,+localStorage.getItem('无尽守夜3')||0);
  if(!story&&!surv){el.hidden=true;return}
  let parts=[];
  if(story)parts.push('校园撤离 最高 '+story);
  if(surv)parts.push('无尽守夜 最高 '+surv);
  el.textContent='本机战绩  /  '+parts.join('   ·   ');el.hidden=false
 }catch{el.hidden=true}
}
function buildMap(){
 map.width=800;map.height=1300;let ctx=map.getContext('2d'),pic=ctx.createImageData(800,1300);
 let rgb=[[5,13,17],[31,54,54],[72,92,93],[103,119,115],[19,70,91],[136,145,139],[24,48,46]];
 for(let j=0;j<LAYER;j++){let p=((1299-floor(j/800))*800+j%800)*4,c=rgb[land[j]];pic.data[p]=c[0];pic.data[p+1]=c[1];pic.data[p+2]=c[2];pic.data[p+3]=255}
 ctx.putImageData(pic,0,0)
}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function txt(s,x,y,size=15,c=paper,align='left',bold=700){
 g.textAlign=align;g.textBaseline='middle';g.font=bold+' '+size+'px Consolas,"Microsoft YaHei",sans-serif';g.fillStyle=c;g.fillText(s,x,y)
}
function line(x,y,u,v,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
function circle(x,y,r,c,w=0){
 g.beginPath();g.arc(x,y,r,0,TAU);
 if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}else{g.fillStyle=c;g.fill()}
}
function viewCone(){
 g.save();g.rotate(P.yaw);
 g.fillStyle='#b3f8de36';g.beginPath();g.moveTo(0,0);g.arc(0,0,42,-2.42,-.72);g.fill();
 g.restore()
}
function radar(x,y,r,big=false){
 let b=inside(P.x,P.y);if(b&&!big){roomMap(b,x,y,r);return}
 g.save();g.translate(x,y);
 let zoom=big?r/654:1.56,ox=big?20:P.x,oy=big?50:P.y;
 let tx=x=>(x-ox)*zoom,ty=y=>(oy-y)*zoom;
 if(!big){circle(0,0,r+5,panel);circle(0,0,r+1,'#cfdbcb7a',1);circle(0,0,r,'#07191c');g.clip()}
 g.drawImage(map,tx(-380.5),ty(699.5),800*zoom,1300*zoom);
 if(!big){
  circle(0,0,r*.54,'#ffffff2a',1);line(-r,0,r,0,'#ffffff24');line(0,-r,0,r,'#ffffff24')
 }
 if(!endless){
  g.beginPath();g.moveTo(tx(P.x),ty(P.y));for(let [u,v] of route)g.lineTo(tx(u),ty(v));
  g.lineWidth=big?3:3.3;g.strokeStyle=hot;g.stroke();
  for(let k=0;k<goals.length;k++){
   let o=goals[k],xx=tx(o.x),yy=ty(o.y);
   if(big||k===stage){circle(xx,yy,7,k===stage?hot:k<stage?teal:dim);circle(xx,yy,3,panel)}
  }
 }
 for(let o of doorways){circle(tx(o.x),ty(o.y),4.1,teal);circle(tx(o.x),ty(o.y),2,panel)}
 for(let o of terminals)if(!o.read&&(!o.upper||big))circle(tx(o.x),ty(o.y),big?4:3,'#7efaff');
 for(let o of drops)if(!o.upper)if(big||dist(o,P)<65)rect(tx(o.x)-2,ty(o.y)-2,4,4,o.med?teal:'#ffd969');
 for(let m of mobs)if(!m.dead&&m.dist<52){
  let xx=tx(m.x),yy=ty(m.y);
  if(m.upper&&!P.upper){circle(xx,yy,3.6,'#ff8c69',1.4)}
  else{circle(xx,yy,m.elite?5.4:4,'#44110b');circle(xx,yy,m.elite?4:3.1,m.elite?'#ffaa33':'#ff4833')}
 }
 g.save();g.translate(tx(P.x),ty(P.y));viewCone();g.rotate(P.yaw);
 g.fillStyle=paper;g.beginPath();g.moveTo(0,-10);g.lineTo(7,7);g.lineTo(0,4);g.lineTo(-7,7);g.fill();g.restore();
 if(!big)txt('N',0,-r+10,13,paper,'center');
 else{
  for(let [u,v,name] of [[0,-447,'南大门'],[111,-199,'雁鸣湖'],[1,-102,'图书馆'],[-1,47,'双钥匙'],[-237,80,'顺枫公寓'],[270,68,'润泽公寓'],[0,231,'教学大楼'],[0,267,'学术报告厅'],[-15,490,'北区田径场'],[0,612,'北门']]){
   g.shadowColor='black';g.shadowBlur=4;txt(name,tx(u),ty(v),14,paper,'center')
  }
 }
 g.restore()
}
function mapHud(){
 let w=W/scaleF,h=H/scaleF;
 let b=inside(P.x,P.y);if(b&&mapFloor!==2){floorMap(b,w,h);return}
 rect(0,0,w,h,'#030d12e8');
 radar(w*.48,h*.5,h*.48,true);
 txt('校园地图',w*.08,h*.18,36);txt('酃湖校区    /    北 ↑',w*.08,h*.24,15,dim);
 let i=0;
 for(let [s,c] of [['你的位置',paper],['感染者 (空心为二层)','#ff4936'],['弹药箱','#ffd969'],['医疗包 / 建筑入口',teal],['未读情报终端','#7efaff'],['撤离路线',hot]]){
  if(endless&&i===5)break;
  circle(w*.08+5,h*.34+i*31,4,c);txt(s,w*.08+22,h*.34+i*31,15);i++
 }
 txt((b?'[ Tab ] 切回楼层图   ·   ':'')+'[ M / Esc ] 返回游戏',w*.08,h*.84,15,teal);
 let x=w*.74;txt(endless?'无尽守夜':'撤离顺序',x,h*.24,22);
 if(!endless)goals.forEach((o,idx)=>{txt((idx<stage?'✓ ':'0'+(idx+1)+'  ')+o.n+(o.upper?' (2F)':''),x,h*.33+idx*42,17,idx===stage?hot:idx<stage?teal:dim)});
 else txt('第 '+pad(wave)+' 波',x,h*.33,18,hot)
}
function drawHud(){
 let w=W/scaleF,h=H/scaleF,x=w/2,y=h/2;
 g.save();g.scale(scaleF,scaleF);
 if(pausedMap){mapHud();g.restore();return}
 if(hurt>0){
  let a=g.createRadialGradient(x,y,h*.2,x,y,w*.57);a.addColorStop(0,'#e0280900');a.addColorStop(1,'rgba(199,20,7,'+min(.84,hurt*1.7)+')');rect(0,0,w,h,a);
  g.save();g.translate(x,y);g.rotate(danger-P.yaw);g.lineWidth=6;g.strokeStyle='#ff472b';g.beginPath();g.arc(0,0,94,-1.94,-1.18);g.stroke();g.restore()
 }
 let finalStage=stage===goals.length-1,o=goals[stage],d=dist(P,o),w0=weapons[slot],bearing=0;
 for(let m of mobs){
  if(m.dead||m.rise>.2||m.dist>32||(!m.elite&&m.hp>=m.maxHp))continue;
  let p=project([m.x,m.y,m.z+2.12*m.scale]);
  if(p[2]<=.5||p[0]<40||p[0]>W-40||p[1]<40||p[1]>H-40)continue;
  let u=p[0]/scaleF,v=p[1]/scaleF,bw=m.elite?68:40,bh=m.elite?5.5:3.5;
  rect(u-bw/2-1,v-1,bw+2,bh+2,'#030a0de6');
  rect(u-bw/2,v,bw*clamp(m.hp/m.maxHp),bh,m.elite?'#ff442b':m.kind===2?hot:teal);
  if(m.elite){rect(u-30,v-18,60,15,'#071519e6');txt('变异重甲',u,v-10.5,11,'#ffd87a','center')}
 }
 if(slot===2&&zoom>.68){
  let a=clamp((zoom-.68)/.32),sr=min(w,h)*.36;
  g.save();g.globalAlpha=a;
  g.fillStyle='rgba(2,9,13,.84)';
  g.beginPath();g.rect(0,0,w,h);g.arc(x,y,sr,0,TAU,true);g.fill('evenodd');
  circle(x,y,sr,'#7efaff99',2);circle(x,y,sr-6,'#071519cc',3);
  line(x-sr,y,x-16,y,'#b7ded799',1.2);line(x+16,y,x+sr,y,'#b7ded799',1.2);
  line(x,y-sr,x,y-16,'#b7ded799',1.2);line(x,y+16,x,y+sr,'#b7ded799',1.2);
  for(let j=1;j<=3;j++){
   line(x-j*36,y-5,x-j*36,y+5,'#7efaffaa',1.2);line(x+j*36,y-5,x+j*36,y+5,'#7efaffaa',1.2);
   line(x-4,y+j*34,x+4,y+j*34,'#7efaff88',1.1)
  }
  txt('2.6×  OPTIC',x+sr*.48,y+sr*.56,12,'#7efaffcc','center');
  g.restore()
 }
 if(!endless&&(d>(!finalStage?4.5:12)||abs(P.z-o.z)>2.3)){
  bearing=angle(atan2(lead[0]-P.x,lead[1]-P.y)-P.yaw);
  if(d>5){
   let p=project([o.x,o.y,o.z+2.9]);
   if(p[2]>0&&p[0]>120*scaleF&&p[0]<W-120*scaleF&&p[1]>115*scaleF&&p[1]<H-90*scaleF){
    let los=clearLine(P.x,P.y,o.x,o.y,true)&&abs(P.z-o.z)<2.5;
    let u=p[0]/scaleF,v=p[1]/scaleF-20;
    if(abs(u-x)<50&&abs(v-y)<79)v=y-88;
    g.save();g.globalAlpha=los?1:.58;
    g.save();g.translate(u,v);g.rotate(.7854);rect(-8,-8,16,16,hot);rect(-4,-4,8,8,panel);g.restore();
    let tag=round(d)+' m'+(o.upper&&!P.upper?' · 2F':!o.upper&&P.upper?' · 1F':'');
    g.font='700 13px Consolas,"Microsoft YaHei",sans-serif';
    let tw=max(64,g.measureText(tag).width+16);
    rect(u-tw/2,v-40,tw,22,panel);txt(tag,u,v-29,13,paper,'center');
    g.restore()
   }
  }
  let xx=clamp(bearing*111,-164,164);
  rect(x-185,28,370,34,'#041014a9');
  for(let i=-8;i<=8;i++)rect(x+i*20,34,1,i%4?4:8,'#ccdcd69c');
  txt('◆',x+xx,41,17,hot,'center');
  txt(abs(bearing)>.55?(bearing>0?'向右转  ›':'‹  向左转'):'跟随路线',x,53,11,paper,'center')
 }
 rect(29,29,316,80,panel);rect(29,29,4,80,hot);
 txt(endless?((inside(P.x,P.y)?.n||'无尽守夜')+'   /   第 ')+pad(wave)+' 波':'撤离行动   /   0'+(stage+1)+'    '+o.n,49,51,15,'#f99d73');
 let active=finalStage&&d<12;
 let task=endless?(rest?'下一波还剩 '+Math.ceil(rest-t)+' 秒':'剩余感染者  '+(left+mobs.filter(m=>!m.dead).length)):active?'坚守接应区   '+Math.ceil(22-stand)+' 秒':(stand?'返回接应区':o.task)+'  '+round(d)+' m';
 txt(task,49,83,19);
 if(finalStage)rect(29,107,316*stand/22,3,teal);
 let b=inside(P.x,P.y);
 if(b){rect(29,114,264,28,panel);txt(b.n+'   /   '+(P.upper?'2F':'1F')+'    M  楼层图',42,128,14,teal)}
 else{let near=doorways.find(a=>dist(P,a)<22);if(near){rect(29,114,248,28,panel);txt('可进入    '+near.b.n+'    '+round(dist(near,P))+' m',42,128,14,teal)}}
 radar(w-111,109,78);rect(w-191,201,161,30,panel);
 txt(clock(t),w-178,216,15);txt('击杀 '+pad(kills),w-43,216,15,paper,'right');
 g.shadowColor='#021314';g.shadowBlur=5;
 for(let j=0;j<log.length;j++)if(log[j][1]>t-2.6){
  let s=log[j][0];g.font='700 14px Consolas,"Microsoft YaHei",sans-serif';
  let lw=g.measureText(s).width+18;
  rect(w-31-lw+8,243+j*26,lw,22,'#071519b8');
  txt(s,w-31,254+j*26,14,'#ffd8a7','right')
 }
 if(toastTime>0){
  let l=min(.93,toastTime*2);
  g.font='700 16px Consolas,"Microsoft YaHei",sans-serif';
  let len=max(180,g.measureText(toast).width+52);
  g.globalAlpha=l;rect(x-len/2,h*.208-20,len,40,panel);txt(toast,x,h*.208,16,paper,'center');g.globalAlpha=1
 }
 if(loreTime>0&&lore){
  let l=min(.96,loreTime*1.8),bw=min(560,w-80);
  g.globalAlpha=l;rect(x-bw/2,h*.275,bw,78,panel);rect(x-bw/2,h*.275,4,78,teal);
  txt('校园终端  /  '+lore.title,x-bw/2+18,h*.275+23,14,teal);
  txt(lore.body,x-bw/2+18,h*.275+52,13,paper);g.globalAlpha=1
 }
 let r=(slot===1?15:slot===2?4:6)+motion*3+recoil*8-zoom*3;
 g.shadowBlur=2;circle(x,y,zoom>.7?2.4:1.75,zoom>.7?hot:paper);
 for(let j=0;j<4;j++){
  let a=j*PI/2;
  if(slot===1||zoom<.72)line(x+r*sin(a),y+r*cos(a),x+(r+7)*sin(a),y+(r+7)*cos(a),paper,1.8);
  if(hit>0){a+=.7854;line(x+9*sin(a),y+9*sin(a),x+17*sin(a),y+17*sin(a),crit?hot:teal,2.7)}
 }
 let canAdvance=!endless&&!finalStage&&d<=4.5&&abs(P.z-o.z)<2.3;
 let term=canAdvance?null:nearTerminal();
 if(canAdvance){
  g.font='700 18px Consolas,"Microsoft YaHei",sans-serif';
  let pw=max(248,g.measureText('[ E ]   '+o.task).width+44);
  rect(x-pw/2,y+74,pw,42,panel);txt('[ E ]   '+o.task,x,y+94,18,teal,'center')
 }else if(term){
  let s='[ E ]   查看'+term.title;g.font='700 16px Consolas,"Microsoft YaHei",sans-serif';
  let pw=max(230,g.measureText(s).width+40);
  rect(x-pw/2,y+74,pw,38,panel);txt(s,x,y+93,16,'#7efaff','center')
 }
 if(reload){txt(w0.shell?'装填霰弹中':'装填中',x,y+48,14,paper,'center');rect(x-50,y+64,100,3,panel);rect(x-50,y+64,100*(1-reload/w0.load),3,teal)}
 if(P.hp<31)txt('生命垂危',39,h-122,14,hot);
 g.shadowBlur=0;
 rect(29,h-100,264,70,panel);
 let hp=P.hp>30?teal:hot;
 rect(46,h-75,18,6,hp);rect(52,h-81,6,18,hp);
 txt(String(P.hp),76,h-70,29);txt(P.light?'F   手电开启':'F   手电关闭',274,h-70,13,dim,'right');
 rect(46,h-51,228,6,'#42585b');rect(46,h-51,P.hp*2.28,6,hp);rect(46,h-41,P.energy*2.28,3,P.tired?hot:paper);
 rect(w-274,h-109,245,79,panel);txt('0'+(slot+1)+'  /  '+w0.n,w-256,h-87,15,dim);
 txt(shoveCool>0?'推击冷却':'V 推击',w-44,h-87,13,shoveCool>0?hot:teal,'right');
 txt(pad(w0.ammo),w-258,h-54,37,w0.ammo<max(2,floor(w0.cap*.2))?hot:paper);txt('/ '+w0.res,w-200,h-50,19,dim);
 txt('R 装填',w-44,h-52,13,dim,'right');
 txt('1 步枪  2 霰弹  3 精准    ·    V 推击    ·    M 地图    ·    P 暂停',x,h-37,13,paper,'center');
 if(!hasLock){
  let hint=lockDenied&&location.protocol==='file:'?'本地文件受浏览器限制未能锁鼠标 · 移至屏幕左右边缘可 360° 转向（或用「启动游戏.bat」开启原生锁鼠标）':'未锁定鼠标 · 点击画面或按中键锁定原生 360°（移至屏幕左右边缘也可连续转向）';
  g.font='700 13px Consolas,"Microsoft YaHei",sans-serif';
  let hw=min(w-40,g.measureText(hint).width+32);
  rect(x-hw/2,h-75,hw,26,panel);txt(hint,x,h-62,13,teal,'center');
  if(mouseIn&&W>0){
   let nx=mouseX/W;
   if(nx<.12)txt('‹‹',28,y,28,'#61f4cfcc','left');
   else if(nx>.88)txt('››',w-28,y,28,'#61f4cfcc','right')
  }
 }
 g.restore()
}
const actors=[[.817,2.16,2,1.19],[-.69,6.1,3,1.1],[3.41,5.97,0,1.16],[-2.44,8.38,1,1.05],[7.4,9.2,4,1.32],[1.69,10.4,3,1.24]].map(([x,y,color,scale],j)=>({x,y:y-251,color,scale,kind:j===4?2:j===2?1:0,hit:0,atk:0,dist:y}));
function paint(){
 g.clearRect(0,0,W,H);
 let menu=state==='menu'||state==='options';
 if(menu){
  view([0,-251,1.69],-.234+.019*sin(seconds*.19),.101+.006*cos(seconds*.27),1.83);
  drawWorld(.57,[2.15,-245,1.6]);drawInteriors();
  for(let m of actors){m.z=ground(m.x,m.y);m.a=atan2(-m.x,-251-m.y);m.walk=sin(seconds*.97+m.x)*.46+m.color;ghoul(m,true)}
  flush(2);
  for(let m of actors)shadow(m.x,m.y,m.z+.1,.54,.36);flush(2,true)
 }else{
  cameraPlayer();
  let finalStage=stage===goals.length-1,o=goals[stage],target=endless?[0,0,-100]:[o.x,o.y,o.z+1.2];
  drawWorld(P.light?1:0,target);drawInteriors();
  if(!endless){
   if(dist(P,o)>(!finalStage?5:12)||abs(P.z-o.z)>2.3){
    let m=floor(pathMap[idxOf(P)]/26);
    frame([0,0,0]);
    for(let j=3;j<min(29,route.length-2);j++){
     let [x,y,u]=route[j];
     if(pathMap[cell(x,y,u)]/26>m||!lineWalk(P.x,P.y,x,y,layerOf(P),u))continue;
     m=floor(pathMap[cell(x,y,u)]/26)-1;
     let a=atan2(route[j+2][0]-route[j-2][0],route[j+2][1]-route[j-2][1]),z=ground(x,y,u)+.14;
     for(let k of [-1,1])rod([x+cos(a)*k*.28,y-sin(a)*k*.28,z],[x+sin(a)*.36,y+cos(a)*.36,z],.09,.052,orange,1,.9)
    }
   }
   if(dist(P,o)<170)relay(o,finalStage);
   if(finalStage&&dist(P,o)<130)rescue(o)
  }
  for(let o of terminals)if(visible(o.x,o.y,o.z+.8,1.5,58))terminal(o);
  flush(2);
  for(let m of mobs)if(visible(m.x,m.y,m.z+1,2.9,90))ghoul(m);
  for(let o of drops)if(visible(o.x,o.y,o.z,1.4,55))supply(o);
  for(let tr of tracers)tracer(tr.a,tr.b,tr.col,tr.w);
  frame([0,0,0]);
  for(let b of fx)box(...b.p,.037,.046,.039,b.col,.79);
  flush(2);
  for(let m of mobs)if(!m.dead&&(!m.rise||m.rise<.15)&&visible(m.x,m.y,m.z,1.3,65))shadow(m.x,m.y,m.z+.076,.46,.37);
  flush(2,true);gl.clear(gl.DEPTH_BUFFER_BIT);
  if(!(slot===2&&zoom>.72)){gun();flush(3)}
  if(state==='run')drawHud()
 }
 if(menu||!pausedMap&&state==='run'){
  for(let i=0;i<(menu?86:32);i++){
   let x=(W*(sin(192*i)*.5+.5)+seconds*(6+i%13))%W,y=(H*(cos(i*737)*.5+.5)-seconds*(8+i%21))%H;
   if(y<0)y+=H;
   g.globalAlpha=.25+.19*sin(seconds*1.8+i);
   rect(x+5*cos(seconds+i),y,i%3+1,i%4+1,i%3?'#ffe5bd':'#ff6936')
  }
  g.globalAlpha=1
 }
}
function hostMsg(s){
 try{if(window.__desktopHost&&window.chrome?.webview)window.chrome.webview.postMessage(s)}catch{}
}
function controlsOff(){
 document.documentElement.classList.remove('playing');
 tap=0;fire=aim=pausedMap=mouseIn=false;mapFloor=-1;keys.clear();hasLock=false;setAmbient(false);
 if(window.__desktopHost)hostMsg('unlock');
 if(document.pointerLockElement)document.exitPointerLock()
}
function panelUI(mode){
 state=mode;controlsOff();$('home').hidden=mode!=='menu';$('modal').hidden=mode==='menu';
 if(mode==='menu'){updateMenuBest();return}
 let help=mode==='options'||mode==='pause',opt=mode==='options';
 $('help').hidden=$('settings').hidden=!help;
 $('stats').hidden=help;$('restart').hidden=mode!=='pause';$('quit').hidden=opt;
 $('heading').textContent=({pause:'行动暂停',options:'操作与设置',lose:'通讯中断',win:'成功撤离'})[mode];
 $('resume').textContent=opt?'返回':help?'继续游戏':'再来一局'
}
function play(){
 state='run';$('home').hidden=$('modal').hidden=true;
 document.documentElement.classList.add('playing');
 last=performance.now();lockMouse();audioOn();setAmbient(true)
}
function lockMouse(force=false){
 if(!force&&state!=='run')return;
 if(window.__desktopHost){hostMsg('lock');return}
 if(document.pointerLockElement===document.body)return;
 try{
  let p=document.body.requestPointerLock();
  if(p&&p.catch)p.catch(()=>{lockDenied=true})
 }catch{lockDenied=true}
}
function startMode(mode,site=0){lockMouse(true);enter(mode,site)}
function end(ok){
 let s=endless?'无尽守夜'+venue:'校园撤离',label=endless?'坚持到第 '+wave+' 波':ok?'接应成功，已离开封锁区':'行动终止于'+goals[stage].n+'任务';
 let best=points;try{best=max(+localStorage.getItem(s)||0,points);localStorage.setItem(s,best)}catch{}
 let acc=shotsFired?round(shotsHit*100/shotsFired):0,hr=kills?round(heads*100/kills):0;
 $('stats').textContent=label+'\n\n存活 '+clock(t)+'    击杀 '+kills+'    爆头 '+heads+' ('+hr+'%)\n命中率 '+acc+'%    校园情报 '+intelFound+'/'+terminals.length+'\n得分 '+points+'    最高记录 '+best;
 panelUI(ok?'win':'lose')
}
$('start').onclick=()=>startMode(false);$('survival').onclick=()=>startMode(true);
$('libStart').onclick=()=>startMode(true,1);$('towerStart').onclick=()=>startMode(true,2);$('audStart').onclick=()=>startMode(true,3);
$('options').onclick=()=>panelUI('options');$('quit').onclick=()=>panelUI('menu');
$('restart').onclick=()=>startMode(endless,venue);$('resume').onclick=()=>state==='options'?panelUI('menu'):state==='pause'?play():startMode(endless,venue);
$('fullscreen').onclick=async()=>{
 if(window.__desktopHost){hostMsg('fullscreen');return}
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
};
if($('exitApp'))$('exitApp').onclick=()=>hostMsg('quit');
if(window.__desktopHost){
 if($('exitApp'))$('exitApp').hidden=false;
 if(window.chrome?.webview)window.chrome.webview.addEventListener('message',e=>{
  let s=String(e.data||'');
  if(s.startsWith('m:')){
   if(state!=='run'||pausedMap)return;
   let parts=s.slice(2).split(','),dx=clamp(+parts[0]||0,-240,240),dy=clamp(+parts[1]||0,-240,240);
   let v=.00212*Number($('sens').value)*(1-(slot===2?.68:.45)*zoom);
   turnSight(dx*v,-dy*v)
  }else if(s==='lock:1'){hasLock=true;lockDenied=false}
  else if(s==='lock:0'){hasLock=false}
  else if(s==='blur'){if(state==='run')panelUI('pause')}
  else if(s==='fs:1'){$('fullscreen').textContent='退出全屏'}
  else if(s==='fs:0'){$('fullscreen').textContent='全屏游戏'}
 })
}
document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'退出全屏':'全屏游戏'});
$('quality').onchange=()=>{saveCfg();resize()};
$('sens').oninput=saveCfg;
$('volume').oninput=()=>{saveCfg();if(master)master.gain.value=+$('volume').value};
document.addEventListener('pointerlockchange',()=>{
 let prev=hasLock;hasLock=document.pointerLockElement===document.body;
 if(hasLock){lockDenied=false;if(state!=='run'){document.exitPointerLock();return}}
 if(!hasLock&&prev&&state==='run')panelUI('pause')
});
document.addEventListener('pointerlockerror',()=>{lockDenied=true});
document.documentElement.addEventListener('mouseleave',()=>{mouseIn=false});
window.onblur=()=>{if(state==='run')panelUI('pause')};
window.onresize=()=>{if(gameReady)resize()};
document.onkeydown=e=>{
 if(e.code==='F11'){if(window.__desktopHost){e.preventDefault();hostMsg('fullscreen')}return}
 if(state!=='run'){
  if(e.code==='Escape'&&state==='options')panelUI('menu');
  else if(state==='pause'&&(e.code==='KeyP'||e.code==='Escape')&&!e.repeat)play();
  return
 }
 e.preventDefault();if(e.repeat)return;
 if(pausedMap){
  if(e.code==='KeyM'||e.code==='Escape'){pausedMap=false;mapFloor=-1;setAmbient(true);if(window.__desktopHost)lockMouse();return}
  if(e.code==='KeyP'){panelUI('pause');return}
  if(inside(P.x,P.y)){
   if(e.code==='Digit1')mapFloor=0;
   if(e.code==='Digit2')mapFloor=1;
   if(e.code==='Tab')mapFloor=mapFloor===2?-1:2
  }
  return
 }
 if(e.code==='Escape'||e.code==='KeyP'){panelUI('pause');return}
 if(e.code==='KeyM'){pausedMap=true;mapFloor=-1;keys.clear();tap=0;aim=fire=false;setAmbient(false);if(window.__desktopHost)hostMsg('unlock');return}
 keys.add(e.code);
 if(e.code==='KeyR')doReload();if(e.code==='KeyE')interact();if(e.code==='KeyF')P.light=!P.light;
 if(e.code==='KeyV'||e.code==='KeyQ')doShove();
 if(e.code==='Digit1'||e.code==='Digit2'||e.code==='Digit3')equip(e.code==='Digit1'?0:e.code==='Digit2'?1:2);
 if(e.code==='Space'){tap=.125;fire=true}
};
document.onkeyup=e=>{keys.delete(e.code);if(e.code==='Space')fire=false};
document.oncontextmenu=e=>{if(state==='run')e.preventDefault()};
document.onmousedown=e=>{
 if(state!=='run')return;
 if(e.button===1){
  e.preventDefault();
  if(!pausedMap)lockMouse();
  return
 }
 if(pausedMap)return;
 if(!e.button){if(!hasLock)lockMouse();tap=.125;fire=true}
 if(e.button===2)aim=true
};
document.addEventListener('click',()=>{if(state==='run'&&!pausedMap&&!hasLock)lockMouse()});
document.addEventListener('auxclick',e=>{if(state==='run'&&e.button===1)e.preventDefault()});
document.onmouseup=e=>{if(!e.button)fire=false;if(e.button===2)aim=false};
document.onwheel=e=>{
 if(state!=='run'||pausedMap||abs(e.deltaY)<4)return;
 let now=performance.now();if(now-wheelAt<180)return;
 wheelAt=now;equip((slot+(e.deltaY>0?1:weapons.length-1))%weapons.length)
};
document.onmousemove=e=>{
 if(state!=='run'||pausedMap||(window.__desktopHost&&hasLock))return;
 let rx=e.movementX,ry=e.movementY;
 if(!hasLock&&mouseIn&&!rx&&!ry){rx=e.clientX-mouseX;ry=e.clientY-mouseY}
 mouseX=e.clientX;mouseY=e.clientY;mouseIn=true;
 let mx=clamp(rx,-180,180),my=clamp(ry,-180,180);
 let v=.00212*Number($('sens').value)*(1-(slot===2?.68:.45)*zoom);
 turnSight(mx*v,-my*v)
};
function loop(now){
 let dt=clamp((now-last)*.001,0,.096);last=now;
 seconds+=dt;
 if(state==='run'&&!pausedMap){
  while(dt>0&&state==='run'){let d=min(dt,.022);update(d);dt-=d}
 }
 paint();requestAnimationFrame(loop)
}
(async()=>{
 try{
  loadCfg();
  await initGPU();createInteriors();resetTerminals();
  $('loading').textContent='正在初始化角色与校园光照 …';
  await new Promise(r=>setTimeout(r,0));
  prewarmRigs();buildMap();updateMenuBest();paint();gameReady=true;window.gameReady=true;$('loading').hidden=true;requestAnimationFrame(loop)
 }catch(err){console.error(err);$('loading').textContent='无法启动游戏。请使用最新版 Edge 或 Chrome 打开。 '+err.message}
})();
