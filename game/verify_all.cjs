const fs=require('fs');process.chdir(__dirname);
const arr=require('zlib').gunzipSync(Buffer.from(fs.readFileSync('data.b64','ascii'),'base64'));
const stub=new Proxy({},{get:()=>()=>stub});
global.document={getElementById:()=>stub,createElement:()=>stub};
const code=['engine','models','indoors','infected','game'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n');
eval(code+`
gl=stub;shader={};land=arr.subarray(0,LAYER);heightmap=arr.subarray(LAYER,2*LAYER);createInteriors();resetTerminals();
function play(){state='run'}
function pad(n){return String(floor(n)).padStart(2,'0')}
function end(ok){state=ok?'win':'lose'}
function check(q,s){if(!q)throw Error('FAIL: '+s)}
function at(x,y,u=false){Object.assign(P,{x,y,z:ground(x,y,u),upper:u})}
function travel(dx,dy,count){for(let i=0;i<count;i++)slide(P,dx,dy,.18);P.z=ground(P.x,P.y,P.upper)}

console.log('sign atlas used:',signs.size,'/ 64');
check(signs.size<=64,'sign atlas capacity');

// 1. Check cell() OOB clamping
check(cell(-999,-999)===0,'cell min clamp');
check(cell(999,999)===799+1299*800,'cell max clamp');

// 2. Check all 3 halls: reachability, doors, stairs, cross-floor zombie chase
for(let b of halls){
 enter(true,b.id);
 field(pursuit,b.x,b.y-(b===auditorium?6:6),240,0);
 for(let k=0;k<=1;k++){
  let open=0,lost=[];
  for(let x=b.x-b.w;x<=b.x+b.w;x++)for(let y=b.y-(b.id===1?55:b.h);y<=b.y+b.h;y++){
   let p=cell(x,y,k);if(!free(p)||!inside(x,y))continue;
   open++;if(!pursuit[p])lost.push([x-b.x,y-b.y])
  }
  console.log('hall',b.id,b.n,'floor',k,'open',open,'unreachable',lost.length,lost.slice(0,5));
  check(open>200&&lost.length===0,'reachability '+b.n+' F'+k);
 }
 // Enter & exit front
 let s=b===library?-1:1,py=P.y;
 travel(0,s*.1,b===library?250:b===tower?195:140);
 check(inside(P.x,P.y)===b,'front entrance '+b.n);
 travel(0,-s*.1,b===library?250:b===tower?195:140);
 check(abs(P.y-py)<.05,'front exit '+b.n);
 // Extra exits
 if(b===auditorium){
  for(let side of [-1,1]){
   at(b.x+side*26,b.y);
   travel(-side*.1,0,100);
   check(inside(P.x,P.y)===b,'auditorium side entrance '+side);
   travel(side*.1,0,100);
   check(!inside(P.x,P.y),'auditorium side exit '+side);
  }
 }
 // Stairs up & down
 for(let side of [1,-1]){
  let sx=b.x+b.stairs*side;
  at(sx,b.y-6);travel(0,.1,125);
  check(P.upper&&P.z>b.z+4,'stairs up '+b.n+' '+side);
  travel(0,-.1,125);
  check(!P.upper&&abs(P.y-(b.y-6))<.05,'stairs down '+b.n+' '+side);
 }
 // Cross-floor zombie chase
 for(let k=0;k<2;k++){
  enter(true,b.id);mobs=[];nextAI=0;left=0;entered=255;spawnTime=1e4;
  let A=[b.x+b.stairs,b.y-6],B=[b.x+b.stairs-3,b.y+6];
  if(!k){let tmp=A;A=B;B=tmp}
  at(...A,k===1);let m=enemy(...B,0,k===0);m.speed=3;
  for(let i=0;i<900&&P.hp===100;i++)update(.02);
  check(P.hp<100,'cross-floor chase '+b.n+' dir '+k);
 }
}
console.log('all 3 halls verified');

// 3. Ray-AABB upward shelf occlusion regression test (previously penetrated!)
enter(true,1);mobs=[];at(21,-97);P.yaw=0;P.pitch=.18;cameraPlayer();
let blockerDist=impact(eye,front,92);
console.log('upward shelf ray impact dist:',blockerDist.toFixed(2));
check(blockerDist<3.8,'upward ray must hit shelf, not later ceiling slab');
let mBlocked=enemy(21,-93,0,0);
bullet(front);check(mBlocked.hp===85,'shelf must block upward bullet');

// 4. Verify all 6 terminals are reachable and interactable
enter(false);
for(let term of terminals){
 let ok=false;
 for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)if(free(cell(term.x+dx,term.y+dy,term.upper)))ok=true;
 check(ok,'terminal reachable: '+term.title);
 at(term.x,term.y,!!term.upper);
 if(!free(cell(term.x,term.y,term.upper))){
  for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)if(free(cell(term.x+dx,term.y+dy,term.upper))){at(term.x+dx,term.y+dy,!!term.upper);break}
 }
 interact();
 check(term.read,'terminal read: '+term.title);
}
check(intelFound===terminals.length,'all terminals collected');
console.log('all 6 terminals verified');

// 5. Verify 3rd weapon (DMR), interruptible shotgun reload, melee shove, elite boss
enter(true,1);mobs=[];left=0;spawnTime=1e6;entered=255;
at(1,-85,0);P.yaw=0;P.pitch=0;cameraPlayer();
// DMR headshot 1-shots regular armored zombie
equip(2);check(slot===2&&weapons[2].n==='精准步枪','equip DMR');
let heavy=enemy(1,-77,2,0);heavy.rise=0;
let dmrDir=unit([0,8,(heavy.z+1.52*heavy.scale)-(P.z+1.66)]);
bullet(dmrDir);
console.log('DMR hit heavy hp:',heavy.hp.toFixed(1),'tracers:',tracers.length);
check(heavy.hp<195&&tracers.length>0,'DMR hit & tracer');
// Interruptible shotgun reload
equip(1);weapons[1].ammo=1;doReload();check(reload>0,'shotgun started shell reload');
update(.4);check(weapons[1].ammo===2&&reload>0,'shotgun loaded 1 shell and continued');
fire=true;cool=0;update(.02);fire=false;
check(reload===0&&weapons[1].ammo===1,'shotgun reload interrupted by fire');
// Melee shove knocks back and cancels attack
mobs=[];let close=enemy(1,-83.2,0,0);close.rise=0;close.atk=.6;
let prevY=close.y;P.yaw=0;doShove();
check(close.y>prevY+.5&&close.atk===0&&close.hp<85,'melee shove knockback & cancel');
console.log('combat mechanics verified');

// 6. Full 4-stage story mode auto-walk from South Gate -> Lake -> Library 2F -> Tower 2F 204 Lab -> North Track victory!
enter(false);
keys.clear();keys.add('KeyW');keys.add('ShiftLeft');
let lastStage=0,stall=0,prevIdx=0;
for(let i=0;i<24000&&state==='run';i++){
 P.hp=100;
 let o=goals[stage],d=dist(P,o);
 if(stage!==lastStage){console.log('Reached stage',stage,goals[stage].n,'at t='+t.toFixed(1)+'s');lastStage=stage}
 if(stage<goals.length-1&&d<3.5&&abs(P.z-o.z)<2.1){interact();continue}
 if(stage===goals.length-1&&d<10){keys.clear();mobs=[]}
 else{
  P.yaw=atan2(lead[0]-P.x,lead[1]-P.y);
  if(i%120===0){
   let idx=idxOf(P);
   if(idx===prevIdx&&d>8)stall++;else stall=0;prevIdx=idx;
   if(stall>2)throw Error('STUCK at stage '+stage+' pos='+P.x.toFixed(1)+','+P.y.toFixed(1)+' u='+P.upper+' lead='+JSON.stringify(lead));
  }
 }
 update(.021);
}
console.log('story result:',state,'final stage:',stage,'t:',t.toFixed(1),'stand:',stand.toFixed(1));
check(state==='win','story mode 4-stage full playthrough win');
console.log('ALL NODE CHECKS PASSED');
`);
