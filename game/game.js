const cell=(x,y,u=0)=>clamp(round(x)+380,0,799)+clamp(round(y)+600,0,1299)*800+(u?LAYER:0),cx=i=>i%800-380,cy=i=>floor(i%LAYER/800)-600,ground=levelAt;
const free=i=>land[i]>0&&land[i]<4,walk=(x,y)=>free(cell(x,y)),dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const dirs=[1,-1,800,-800,801,799,-799,-801],queue=new Int32Array(2*LAYER),pathMap=new Int16Array(2*LAYER),pursuit=new Int16Array(2*LAYER);
// Prefer paved walks and roads while leaving the lawns traversable.
function routes(a,x,y,u=0){
 a.fill(0);
 const start=cell(x,y,u),buckets=[null,[start]];
 a[start]=1;
 for(let d=1;d<buckets.length;d++){
  let bucket=buckets[d];if(!bucket)continue;
  for(let p of bucket){
   if(a[p]!==d)continue;
   let w=land[p]===1?5:3;
   if(!free(p-1)||!free(p+1)||!free(p+800)||!free(p-800))w+=3;
   for(let j=0;j<8;j++){
    let i=neighbor(p,dirs[j]);if(!free(i))continue;
    if(j>=4&&(!free(p+(dirs[j]>0?800:-800))||!free(p+(dirs[j]===801||dirs[j]===-799?1:-1))))continue;
    let nd=d+w+(j>=4?(w>3?2:1):0);
    if(a[i]&&a[i]<=nd)continue;
    a[i]=nd;(buckets[nd]??=[]).push(i)
   }
  }
  buckets[d]=null
 }
}
function field(a,x,y,limit=3000,u=0){
 if(a===pathMap){routes(a,x,y,u);return}
 let idx=cell(x,y,u);a.fill(0);queue[0]=idx;a[idx]=1;
 for(let i=0,end=1;i<end;i++){
  let p=queue[i],n=a[p]+1;if(n>limit)break;
  for(let d=0;d<4;d++){let j=neighbor(p,dirs[d]);if(!a[j]&&free(j)){a[j]=n;queue[end++]=j}}
 }
}
function nextCell(a,p,x,y){
 let best=p,s=Infinity;
 for(let j=0;j<8;j++){
  let i=neighbor(p,dirs[j]);
  if(!a[i]||a[i]>=a[p])continue;
  if(j>=4&&(!free(p+(dirs[j]>0?800:-800))||!free(p+(dirs[j]%800===1||dirs[j]===-799?1:-1))))continue;
  let w=a===pathMap?(land[i]===1?5:3):0;
  if(a===pathMap&&(!free(i-1)||!free(i+1)||!free(i+800)||!free(i-800)))w+=3;
  let q=a[i]+w+(j>=4?(a===pathMap?(w>3?2:1):.53):0)+.17*hypot(cx(i)-x,cy(i)-y);
  if(q<s){s=q;best=i}
 }
 return best
}
function clearLine(x,y,u,v,bullet=false){
 let n=Math.ceil(hypot(u-x,v-y)*2.4);
 for(let i=1;i<n;i++){
  let idx=cell(lerp(x,u,i/n),lerp(y,v,i/n));
  if(bullet?land[idx]===5||land[idx]===6:!free(idx))return false
 }return true
}
let route=[],lead,tap=0;
function guide(){
 if(endless)return;
 route=[];let p=idxOf(P),o=goals[stage];
 for(let k=0;k<2500&&pathMap[p]>1;k++){
  let q=nextCell(pathMap,p,o.x,o.y);
  if(q===p)break;p=q;route.push([cx(p),cy(p),+(p>=LAYER)])
 }
 lead=route[0]||[o.x,o.y];
 for(let j=min(19,route.length-1);j>=0;j--){
  if(j>7&&land[cell(P.x,P.y)]!==1){
   let lawn=0;
   for(let k=1;k<j;k++)if(land[cell(lerp(P.x,route[j][0],k/j),lerp(P.y,route[j][1],k/j))]===1)lawn++;
   if(lawn>2)continue
  }
  if(lineWalk(P.x,P.y,route[j][0],route[j][1],layerOf(P),route[j][2])){lead=route[j];break}
 }
}
function slide(m,x,y,r){
 moveAxis(m,x,false,r);moveAxis(m,y,true,r)
}
const goals=[
 {x:0,y:-245,upper:0,n:'雁鸣湖圆台',task:'启动湖畔中继站'},
 {x:1,y:-77,upper:1,n:'图书馆二层',task:'重启图书馆应急广播'},
 {x:-10,y:237,upper:1,n:'教学大楼 204 机房',task:'上传撤离信标坐标'},
 {x:-15,y:420,upper:0,n:'北区田径场',task:'进入直升机接应区'}
];
const keys=new Set(),held=k=>keys.has(k)?1:0;
let state='menu',endless=false,P,mobs=[],drops=[],fx=[],tracers=[],kills,heads,points,stage,stand,wave,left,rest,spawnTime,nextAI,nextStep,phase=0,motion=0,slot=0,reload=0,cool=0,zoom=0,aim=false,fire=false,flash=0,recoil=0,hurt=0,hit=0,crit=false,danger=0,toast='',toastTime=0,log=[],weapons,pausedMap=false,gameReady=false,hasLock=false,shove=0,shoveCool=0,shotsFired=0,shotsHit=0,intelFound=0,streak=0,lore=null,loreTime=0,hbTimer=0,mouseX=0,mouseY=0,mouseIn=false,lockDenied=false;
function turnSight(dx,dy){
 P.yaw+=dx;
 P.pitch=clamp(P.pitch+dy,-1.34,1.34)
}
let audioCtx,noiseBuf,master,ambGain,ambFilter;
function audioOn(){
 try{
  if(!audioCtx){
   audioCtx=new AudioContext();master=audioCtx.createGain();master.connect(audioCtx.destination);
   noiseBuf=audioCtx.createBuffer(1,audioCtx.sampleRate*2,audioCtx.sampleRate);let d=noiseBuf.getChannelData(0);
   for(let i=0;i<d.length;i++)d[i]=random()*2-1;
   let amb=audioCtx.createBufferSource();amb.buffer=noiseBuf;amb.loop=true;
   ambFilter=audioCtx.createBiquadFilter();ambFilter.type='lowpass';ambFilter.frequency.value=380;ambFilter.Q.value=.7;
   ambGain=audioCtx.createGain();ambGain.gain.value=.0001;
   amb.connect(ambFilter);ambFilter.connect(ambGain);ambGain.connect(master);amb.start()
  }
  audioCtx.resume();master.gain.value=+$('volume').value;
  setAmbient(state==='run'&&!pausedMap)
 }catch{}
}
function setAmbient(on){
 try{
  if(!audioCtx||!ambGain)return;
  let now=audioCtx.currentTime;
  ambGain.gain.setTargetAtTime(on?.026:.0001,now,.18);
  if(ambFilter&&P)ambFilter.frequency.setTargetAtTime(inside(P.x,P.y)?175:410,now,.25)
 }catch{}
}
function panOf(x,y){
 if(!P||!right)return 0;
 let dx=x-P.x,dy=y-P.y,l=hypot(dx,dy);
 return l<.2?0:clamp((dx*right[0]+dy*right[1])/l,-1,1)
}
function sound(freq,len,vol,pitch=0,delay=0,pan=0){
 if(!audioCtx||!master.gain.value)return;
 let c=audioCtx,k=c.currentTime+delay,gain=c.createGain(),node;
 if(pitch){
  node=c.createOscillator();node.type='triangle';node.frequency.setValueAtTime(freq,k);node.frequency.exponentialRampToValueAtTime(pitch,k+len);node.connect(gain)
 }else{
  node=c.createBufferSource();node.buffer=noiseBuf;let filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=freq;
  node.connect(filter);filter.connect(gain)
 }
 gain.gain.setValueAtTime(vol,k);gain.gain.exponentialRampToValueAtTime(.0001,k+len);
 if(pan&&c.createStereoPanner){let p=c.createStereoPanner();p.pan.setValueAtTime(clamp(pan,-1,1),k);gain.connect(p);p.connect(master)}
 else gain.connect(master);
 node.start(k);node.stop(k+len)
}
function notify(s,len=2.4){toast=s;toastTime=len}
function scoreLine(s){log.unshift([s,t]);log.length=min(3,log.length)}
function enter(mode,site=0){
 venue=site;entered=0;endless=mode;t=0;stage=stand=kills=heads=points=shotsFired=shotsHit=intelFound=streak=0;wave=1;left=9;rest=0;
 P={x:0,y:mode?-37:-439,yaw:0,pitch:.043,hp:100,energy:100,light:true};
 if(site===1)Object.assign(P,{x:1,y:-55,yaw:PI,pitch:.06});
 if(site===2)Object.assign(P,{x:0,y:211,yaw:0,pitch:.08});
 if(site===3)Object.assign(P,{x:0,y:248,yaw:0,pitch:.06});
 P.upper=false;P.z=ground(P.x,P.y);
 weapons=[
  {n:'突击步枪',cap:30,ammo:30,res:180,load:1.48,rate:.105},
  {n:'霰弹枪',cap:7,ammo:7,res:35,load:.38,rate:.68,shell:true},
  {n:'精准步枪',cap:10,ammo:10,res:50,load:1.72,rate:.46,dmr:true}
 ];
 mobs=[];drops=[];log=[];fx=[];tracers=[];spawnTime=1.55;nextAI=0;nextStep=0;
 tap=phase=motion=slot=reload=cool=zoom=flash=recoil=hurt=hit=shove=shoveCool=loreTime=hbTimer=0;lore=null;
 if(typeof resetTerminals==='function')resetTerminals();
 for(let o of goals)o.z=ground(o.x,o.y,o.upper);
 field(pathMap,goals[0].x,goals[0].y,3000,goals[0].upper);guide();
 field(pursuit,P.x,P.y,100,layerOf(P));
 for(let b of halls)for(let k=0;k<2;k++)for(let s of [-1,1]){
  let x=b.x+s*(b===library?25:b===auditorium?13:16),y=b.y+(k?2:-2);
  if(free(cell(x,y,k)))drop(x,y,s<0,k)
 }
 if(!mode){
  for(let [x,y] of [[-9,-424],[3,-419],[13,-419],[-24,-409],[27,-404]])if(walk(x,y))enemy(x,y,0);
  for(let [x,y] of [[27,-399],[-27,-399],[0,-324],[-66,-246],[-99,-166],[-50,-119],[0,15],[0,151],[-31,212],[30,212],[-15,330]])if(walk(x,y))drop(x,y,false)
 }else if(site){
  let b=halls[site-1];
  let pts=site===1?[[2,8,0],[-8,-4,0],[15,9,0],[-20,-9,1]]:site===2?[[-2,-4,0],[9,0,0],[-13,0,0],[4,1,1]]:[[0,0,0],[-12,-2,0],[12,1,0],[0,-5,1]];
  for(let [x,y,l] of pts)if(free(cell(b.x+x,b.y+y,l))){enemy(b.x+x,b.y+y,0,l);left--}
 }else for(let i=0;i<4;i++)spawn();
 notify(site?'直走进入'+halls[site-1].n+'   /   两侧楼梯通往二层':mode?'第 01 波   /   清除感染者':'沿橙色路线前进，按 E 交互中继站与终端',4);play()
}
function drop(x,y,med,upper=0){drops.push({x,y,z:ground(x,y,upper)+.11,med,upper:!!upper})}
function enemy(x,y,kind,upper=0,elite=false){
 let z=ground(x,y,upper),hp=elite?round(340+(wave||1)*28):[85,59,195][kind];
 let m={x,y,upper:!!upper,z,a:atan2(P.x-x,P.y-y),kind,elite:!!elite,color:floor(rand(0,5)),hp,maxHp:hp,speed:elite?2.18:[rand(1.85,2.8),rand(4.3,5.35),1.72][kind],scale:elite?1.44:[rand(1,1.13),1.01,1.29][kind],walk:random()*6,hit:0,atk:0,dead:0,wait:0,dist:P?hypot(P.x-x,P.y-y,(P.z||0)-z):99,roar:rand(.3,5)};
 m.tick=x*.913+y*.119;mobs.push(m);return m
}
function spawn(forceElite=false){
 let level=endless?wave-1:stage+min(1,floor(t/28));
 for(let i=0;i<55;i++){
  let a=i<27&&!endless&&!stand?P.yaw+rand(-1.07,1.07):rand(-PI,PI),d=rand(16,32);
  let x=round(P.x+sin(a)*d),y=round(P.y+cos(a)*d);
  if(!endless&&i<5&&route.length>29&&random()<.67){
   let v=route[floor(rand(19,28))];x=v[0]+round(rand(-3,3));y=v[1]+round(rand(-3,3))
  }
  let b=inside(P.x,P.y),u=b&&inside(x,y)===b?+(random()<.75?P.upper:!P.upper):0;
  if(b&&i<28&&inside(x,y)!==b)continue;
  let j=cell(x,y,u);
  if(!pursuit[j]||pursuit[j]>48||mobs.some(m=>hypot(m.x-x,m.y-y)<1.8))continue;
  let inB=inside(x,y);
  if(inB&&i<40&&front&&dot(unit([x-P.x,y-P.y,0]),front)>.35&&lineWalk(P.x,P.y,x,y,layerOf(P),u))continue;
  let type=random(),k=forceElite?2:type<min(.23,.058*level)?2:type<min(.65,.13+.139*level)?1:0;
  if(!forceElite&&!level&&t<10)k=0;
  let m=enemy(x,y,k,u,forceElite);m.rise=inB?0:1;
  if(endless){left--;if(!forceElite){m.speed+=min(1.8,level*.135);m.hp+=level*3;m.maxHp=m.hp}}
  return true
 }return false
}
function doReload(){
 let w=weapons[slot];if(reload||w.ammo>=w.cap)return;
 if(w.res<=0){notify('备用弹药用尽，按 1 / 2 / 3 切换武器');return}
 reload=w.load;
 if(w.shell)sound(1150,.11,.36);
 else{sound(1300,.26,.43);sound(880,.24,.52,0,w.load*.75)}
}
function doShove(){
 if(shoveCool>0||P.energy<12)return;
 shove=.28;shoveCool=.62;P.energy=max(0,P.energy-16);
 sound(420,.14,.42,140);
 let fx2=sin(P.yaw),fy2=cos(P.yaw),pushed=0;
 for(let m of mobs){
  if(m.dead||m.rise>.2||abs(m.z-P.z)>1.3)continue;
  let dx=m.x-P.x,dy=m.y-P.y,d=hypot(dx,dy);
  if(d>2.65||d<.01)continue;
  let ux=dx/d,uy=dy/d;
  if(ux*fx2+uy*fy2<.28)continue;
  pushed++;m.atk=0;m.wait=max(m.wait,.95);m.hit=.28;m.critical=false;
  for(let k=0;k<4;k++)slide(m,ux*.38,uy*.38,.1);
  m.hp-=24;puff([m.x,m.y,m.z+1.1],scar,4);
  if(m.hp<=0){
   m.dead=.001;kills++;streak=0;
   let inc=m.elite?350:(100+(m.kind===2?85:0));points+=inc;
   scoreLine('推击击杀  /  '+(m.elite?'变异重甲':(['游荡者','疾行者','重甲感染者'][m.kind]))+'   +'+inc);
   if(m.elite){drop(m.x,m.y,true,m.upper);drop(m.x+.6,m.y,false,m.upper)}
  }
 }
 if(pushed)sound(165,.18,.68,52)
}
function equip(index){
 if(index===slot||index<0||index>=weapons.length)return;
 reload=0;slot=index;cool=.22;sound(970,.22,.28)
}
function puff(pos,col,n){
 for(let i=0;i<n;i++)fx.push({p:pos.slice(),v:[rand(-2.9,2.9),rand(-2.9,2.9),rand(.3,3.3)],life:rand(.12,.52),col})
}
function bullet(v){
 let range=slot===2?155:slot===1?37:96,nearest=impact(eye,v,range),target,head=false;
 for(let m of mobs){
  if(m.dead||m.rise>.23)continue;
  let q=sub([m.x,m.y,m.z+.95*m.scale],eye),f=dot(q,v);
  if(f<-.85||f>nearest+1.5||dot(q,q)-f*f>4.4)continue;
  for(let [point,rad,critical] of poseGhoul(m,false,true)){
   let diff=sub(point,eye),d=dot(diff,v),r2=dot(diff,diff)-d*d;
   if(d<=.015||r2>rad*rad)continue;
   let entry=max(.01,d-sqrt(max(0,rad*rad-r2)));
   if(entry>=nearest)continue;
   nearest=entry;target=m;head=!!critical;
   if(head)break
  }
 }
 let hitPos=add(eye,mul(v,max(.25,nearest-.08)));
 let startPos=add(eye,add(mul(front,.55),add(mul(right,lerp(.13,0,zoom)),mul(up,lerp(-.11,-.04,zoom)))));
 if(nearest>1.1&&tracers.length<28)tracers.push({a:startPos,b:hitPos,life:slot===2?.09:.055,col:slot===2?cyan:amber,w:slot===2?.024:.015});
 if(!target){
  if(nearest<range)puff(hitPos,amber,3);return false
 }
 let m=target;hit=.14;crit=head;m.hit=.105;m.critical=head;
 let armored=m.kind===2&&!head&&slot!==2;
 let damage=slot===2?82:slot===1?34*clamp(1.22-nearest*.033,.4,1):36;
 if(armored)damage*=.85;
 m.hp-=damage*(head?(slot===2?3.2:3.1):1);
 puff(add(eye,mul(v,nearest-.18)),head?orange:armored?amber:scar,head?8:armored?6:4);
 if(armored)sound(2100,.065,.15,1260,0,panOf(m.x,m.y));
 if(m.hp<=0){
  m.dead=.001;kills++;
  if(head){heads++;streak++}else streak=0;
  let inc=(head?160:100)+(m.kind===2?85:0)+(m.elite?240:0);points+=inc;
  scoreLine((head?'爆头':'击杀')+'  /  '+(m.elite?'变异重甲':(['游荡者','疾行者','重甲感染者'][m.kind]))+'   +'+inc);
  if(head&&streak>=3){points+=50;scoreLine('连续爆头 ×'+streak+'   +50')}
  sound(head?1380:590,.11,.22,head?640:258,0,panOf(m.x,m.y));
  if(drops.length>95)drops.shift();
  if(m.elite){drop(m.x,m.y,true,m.upper);drop(m.x+.6,m.y,false,m.upper);notify('变异重甲感染者已清除   /   掉落全套补给',3)}
  else if(random()<.19||kills%7===0)drop(m.x,m.y,random()<(P.hp<62?.66:.25),m.upper)
 }
 return true
}
function shoot(){
 let w=weapons[slot];
 if(!w.ammo){
  if(w.res){doReload();return}
  let alt=weapons.findIndex((x,i)=>i!==slot&&(x.ammo||x.res));
  if(alt>=0)equip(alt);
  else{weapons[0].res=30;equip(0);notify('应急弹匣已送达，按 R 装填')}
  return
 }
 w.ammo--;cool=w.rate;flash=1;recoil=1;shotsFired++;
 if(slot===2){sound(2400,.34,.85);sound(145,.26,.6,42);sound(520,.4,.26,0,.04)}
 else{sound(slot?1800:3300,slot?.68:.246,slot?1.1:.75);sound(slot?126:181,.24,.51,38);sound(420,.52,.34,0,.046)}
 let landed=false;
 for(let i=0;i<(slot===1?10:1);i++){
  let a=random()*TAU,spread=slot===2?.0016*(1-.8*zoom):slot===1?.085-.024*zoom:.007*(1-zoom),r=sqrt(random())*spread;
  if(bullet(unit(add(front,add(mul(right,r*sin(a)),mul(up,r*cos(a)))))))landed=true
 }
 if(landed)shotsHit++;
 turnSight(0,(slot===2?.024:slot===1?.036:.0034)*(1-.45*zoom))
}
function attack(m){
 if(!reach(m))return;
 let dmg=m.elite?28:[11,9,21][m.kind];
 P.hp=max(0,P.hp-dmg);hurt=.58;danger=atan2(m.x-P.x,m.y-P.y);
 let pan=panOf(m.x,m.y);
 sound(274,.33,.76,0,0,pan);sound(97,.27,.36,32,0,pan);
 if(!P.hp)end(false)
}
function nearTerminal(){
 if(typeof terminals==='undefined')return null;
 return terminals.find(o=>abs(P.z-o.z)<2.1&&dist(P,o)<3.4)||null
}
function interact(){
 if(advance())return;
 let o=nearTerminal();
 if(!o)return;
 lore=o;loreTime=5.4;
 sound(760,.16,.18,1320);
 if(!o.read){
  o.read=true;intelFound++;points+=120;
  P.hp=min(100,P.hp+12);
  weapons[0].res=min(300,weapons[0].res+15);weapons[1].res=min(56,weapons[1].res+3);weapons[2].res=min(80,weapons[2].res+5);
  scoreLine('校园情报 '+intelFound+'/'+terminals.length+'   +120')
 }
}
function advance(){
 let lastStage=goals.length-1,o=goals[stage];
 if(endless||stage===lastStage||dist(P,o)>4.5||abs(P.z-o.z)>2.3)return false;
 stage++;stand=0;let next=goals[stage];field(pathMap,next.x,next.y,3000,next.upper);guide();
 points+=500;P.hp=min(100,P.hp+35);
 weapons[0].res=min(300,weapons[0].res+75);weapons[1].res=min(56,weapons[1].res+14);weapons[2].res=min(80,weapons[2].res+16);
 let msgs=[
  '中继站已启动   /   进入图书馆并上二层重启广播',
  '应急广播已恢复   /   前往教学大楼二层 204 机房',
  '撤离坐标已上传   /   穿过北侧报告厅直奔北区田径场'
 ];
 notify(msgs[stage-1]||'继续前往下一目标',4.5);sound(420,.36,.18,1190);
 for(let i=0;i<4;i++)spawn();
 return true
}
function update(dt){
 t+=dt;cool-=dt;hurt=max(0,hurt-dt);hit-=dt;toastTime-=dt;loreTime=max(0,loreTime-dt);
 shove=max(0,shove-dt);shoveCool=max(0,shoveCool-dt);
 flash=max(0,flash-dt*13);recoil*=exp(-dt*14);
 zoom=lerp(zoom,aim&&!reload?1:0,1-exp(-dt*15));
 let w=weapons[slot];
 if(reload>0){
  reload=max(0,reload-dt);
  if(!reload){
   if(w.shell){
    if(w.ammo<w.cap&&w.res>0){w.ammo++;w.res--;sound(980,.09,.38,1450)}
    if(w.ammo<w.cap&&w.res>0)reload=w.load
   }else{let v=min(w.cap-w.ammo,w.res);w.res-=v;w.ammo+=v}
  }
 }
 let speed=dt*(zoom?(slot===2?.65:1):2.05);
 turnSight(speed*(held('ArrowRight')-held('ArrowLeft')),speed*.66*(held('ArrowUp')-held('ArrowDown')));
 if(!hasLock&&mouseIn&&W>0){
  let nx=mouseX/W,raw=nx<.12?-(.12-nx)/.12:nx>.88?(nx-.88)/.12:0;
  if(raw){let edge=Math.sign(raw)*pow(abs(raw),1.25);turnSight(edge*dt*3.2*(zoom?(slot===2?.45:.65):1),0)}
 }
 let dx=held('KeyD')-held('KeyA'),dy=held('KeyW')-held('KeyS'),moving=hypot(dx,dy);
 if(P.energy<=.2)P.tired=true;if(P.energy>24)P.tired=false;
 let sprint=moving&&!aim&&!P.tired&&(held('ShiftLeft')||held('ShiftRight'));
 P.energy=clamp(P.energy+dt*(sprint?-13:10),0,100);
 motion=lerp(motion,moving?1:0,1-exp(-dt*9));
 if(moving){
  let p=dt*(sprint?10.3:aim?3.2:5.65)/moving;phase+=dt*(sprint?13:9);
  slide(P,(cos(P.yaw)*dx+sin(P.yaw)*dy)*p,(cos(P.yaw)*dy-sin(P.yaw)*dx)*p,.17);
  if(nextStep<t){sound(inside(P.x,P.y)?460:335,.14,.17);nextStep=t+(sprint?.23:.36)}
 }
 P.z=lerp(P.z,ground(P.x,P.y,P.upper),1-exp(-dt*21));
 cameraPlayer();
 tap=max(0,tap-dt);
 if((fire||tap>0)&&cool<=0){
  if(reload>0&&w.shell&&w.ammo>0)reload=0;
  if(!reload){shoot();tap=0}
 }else if(!w.ammo&&w.res&&cool<=0&&!reload)doReload();
 if(P.hp>0&&P.hp<=30){
  hbTimer-=dt;
  if(hbTimer<=0){hbTimer=.85;sound(82,.14,.28,46);sound(74,.16,.22,42,.22)}
 }
 if(t>=nextAI){field(pursuit,P.x,P.y,122,layerOf(P));guide();roomWave();setAmbient(true);nextAI=t+.192}
 for(let m of mobs){
  if(m.dead){m.dead+=dt;continue}
  if(m.rise>0){m.rise=max(0,m.rise-dt*1.85);m.dist=dist(m,P);continue}
  let vx=P.x-m.x,vy=P.y-m.y,d=m.dist=hypot(vx,vy,P.z-m.z);
  if(d>85){m.dead=3;if(endless)left++;continue}
  m.wait-=dt;m.hit=max(0,m.hit-dt);m.roar-=dt;
  if(m.roar<0&&d<16){
   m.roar=rand(3.8,8);let pan=panOf(m.x,m.y);
   sound(m.elite?170:248,.73,.48/(1+d*.14),0,0,pan);sound(m.elite?72:107,.56,.12,42,0,pan)
  }
  if(m.atk>0){
   let u=m.atk;m.atk=max(0,u-dt);
   if(m.atk<=.36&&u>.36)attack(m);
   if(state!=='run')return
  }else if(d<1.55&&m.wait<=0){m.atk=.74;m.wait=m.kind===1?1.15:1.52}
  if(d>1.11){
   if(!lineWalk(m.x,m.y,P.x,P.y,layerOf(m),layerOf(P))){
    let j=idxOf(m),q=nextCell(pursuit,j,P.x,P.y);
    if(!pursuit[j]){m.dead=3;if(endless)left++;continue}
    vx=cx(q)-m.x;vy=cy(q)-m.y
   }
   let len=hypot(vx,vy)||1;vx/=len;vy/=len;
   for(let b of mobs){
    if(b===m||b.dead||abs(b.z-m.z)>1.5)continue;
    let q=m.x-b.x,r=m.y-b.y,l=q*q+r*r;
    if(l<.86&&l>.0001){let f=(.86-l)*1.1/sqrt(l);vx+=q*f;vy+=r*f}
   }
   m.a=atan2(vx,vy);
   let v=m.speed*dt*(m.atk?.32:m.hit?.42:1);
   slide(m,v*vx,v*vy,.08);m.walk+=v*3.84
  }else m.a=atan2(vx,vy);
  m.z=lerp(m.z,ground(m.x,m.y,m.upper),1-exp(-dt*17))
 }
 mobs=mobs.filter(m=>m.dead<2.1);
 drops=drops.filter(o=>{
  if(abs(P.z-o.z)>1.1||dist(o,P)>2.25||o.med&&P.hp>=100)return true;
  if(o.med){P.hp=min(100,P.hp+38);scoreLine('医疗包   +38')}
  else{weapons[0].res=min(300,weapons[0].res+30);weapons[1].res=min(56,weapons[1].res+7);weapons[2].res=min(80,weapons[2].res+10);scoreLine('弹药已补充')}
  sound(640,.16,.139,1220);return false
 });
 fx=fx.filter(b=>{b.p=add(b.p,mul(b.v,dt));b.v[2]-=dt*9;b.life-=dt;return b.life>0});
 tracers=tracers.filter(tr=>{tr.life-=dt;return tr.life>0});
 let lastStage=goals.length-1;
 if(!endless&&stage===lastStage){
  if(dist(P,goals[lastStage])<12){
   stand+=dt;if(stand>=22){points+=1800;end(true);return}
   if(floor((t-dt)*7)!==floor(t*7))sound(214,.12,.18+.42*stand/22,0,0,panOf(goals[lastStage].x,goals[lastStage].y))
  }
 }
 let alive=mobs.reduce((a,m)=>a+(!m.dead?1:0),0);
 if(endless&&left<=0&&!alive){
  if(!rest){
   rest=t+5;P.hp=min(100,P.hp+30);
   weapons[0].res=min(300,weapons[0].res+75);weapons[1].res=min(56,weapons[1].res+15);weapons[2].res=min(80,weapons[2].res+18);
   points+=300;notify('区域暂时安全   /   生命和弹药已补充',4)
  }
  if(t>=rest){
   wave++;left=6+wave*3;rest=0;
   if(wave%3===0){spawn(true);notify('第 '+pad(wave)+' 波   /   警告：变异重甲感染者逼近',3.6)}
   else notify('第 '+pad(wave)+' 波   /   感染者正在逼近')
  }
 }
 let siege=!endless&&stage===lastStage&&dist(P,goals[lastStage])<30;
 if(t>spawnTime&&alive<(endless?22:siege?18:13)&&(!endless||left>0)){
  spawnTime=t+(endless?max(.38,1.28-wave*.1):siege?.85:2.32-.28*stage);spawn();
  if(siege&&random()<.46)spawn()
 }
}
function cameraPlayer(){view([P.x,P.y,P.z+1.66+motion*.027*sin(phase*2)],P.yaw,P.pitch+recoil*.011,1.445+zoom*(slot===2?1.85:.815))}

