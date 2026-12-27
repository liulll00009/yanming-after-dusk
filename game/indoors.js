// Indoor extension. A second navigation layer shares world XY coordinates with the campus.
const LAYER=1040000,STOREY=4.35,stairsUp=new Set(),stairsDown=new Set(),stairBase=new Set(),rooms=[],solids=[],doorways=[];
const library={id:1,n:'图书馆',x:1,y:-88,w:35,h:15,z:1.80,stairs:13};
const tower={id:2,n:'教学大楼',x:0,y:231,w:27,h:9,z:.90,stairs:23};
const auditorium={id:3,n:'学术报告厅',x:0,y:263,w:23,h:8,z:.45,stairs:17};
const halls=[library,tower,auditorium];
let venue=0,entered=0,indoorsReady=false,signTex,signs=new Map(),labels,ink,mapFloor=-1;
const terminals=[
 {id:1,x:6,y:-424,upper:0,title:'南门值班室终端',body:'18:30 南门门禁自动落锁，校内广播突发中断。留守人员已撤往雁鸣湖与图书馆方向。'},
 {id:2,x:-5,y:-242,upper:0,title:'雁鸣湖监测盒',body:'黄昏前湖面黑天鹅群异常离巢。湖畔中继站仍保留备用蓄电池，可接通图书馆广播链路。'},
 {id:3,x:4,y:-88,upper:0,title:'图书馆借阅服务台',body:'一楼阅览区出现大量感染者，校园应急广播主机已转移至图书馆二层北廊中央。'},
 {id:4,x:-10,y:-76,upper:1,title:'图书馆二层值守日志',body:'已启用应急频段，但需前往教学大楼 204 计算机房同步校内光纤节点，才能锁定救援航线。'},
 {id:5,x:-13,y:225,upper:1,title:'203 计算机房通信日志',body:'救援直升机接应区定于北区田径场。穿过北侧学术报告厅可由东西安全门直通北环路。'},
 {id:6,x:0,y:260,upper:1,title:'学术报告厅控制室',body:'报告厅应急供电尚在运转，一楼东西两侧及南门疏散通道均已解锁，二层观礼台视野开阔。'}
];
function resetTerminals(){
 for(let o of terminals){o.z=levelAt(o.x,o.y,o.upper);o.read=false}
}
function inside(x,y){
 if(abs(x-1)<35.5&&y>=-103.5&&y<=-72.5||abs(x-1)<17.5&&y>=-134.5&&y<-103.5||abs(x-1)<3.5&&y>=-143.5&&y<-134.5)return library;
 if(abs(x)<=27.5&&abs(y-231)<=9.5)return tower;
 if(abs(x)<=23.5&&abs(y-263)<=8.5)return auditorium;
 return null
}
const layerOf=m=>m.upper?1:0,idxOf=m=>cell(m.x,m.y,layerOf(m));
function levelAt(x,y,u=0){
 const id=cell(x,y),b=inside(x,y);
 if(b){
  if(u)return b.z+STOREY;
  if(stairBase.has(id))return b.z+clamp((y-b.y+4.5)/9)*STOREY;
  return b.z
 }
 if(abs(x-1)<9.4&&y>-73.6&&y<-59.2)return 1.8*clamp((-y-59.2)/4.35);
 if(abs(x-1)<4.1&&y>-148.1&&y<-143.3)return .06+1.74*clamp((y+147.9)/4.4);
 if(abs(x)<10.9&&abs(y-231)>8.5&&abs(y-231)<15.5)return .9*clamp((15.36-abs(y-231))/2.75);
 if(abs(x)<4.4&&y>251.8&&y<254.6)return .03+.42*clamp((y-252)/2.3);
 if(abs(x)>23.2&&abs(x)<26&&abs(y-263)<4.4)return .03+.42*clamp((25.7-abs(x))/2.2);
 return (heightmap[id]||0)*.01
}
function neighbor(p,d){
 if(d===800&&stairsUp.has(p))return p+d+LAYER;
 if(d===-800&&stairsDown.has(p))return p+d-LAYER;
 return p+d
}
function changeCell(p,q){
 let d=q-(p%LAYER);
 return neighbor(p,d)
}
function moveAxis(m,v,axis,r){
 if(!v)return;
 let x=m.x,y=m.y,j=idxOf(m),s=Math.sign(v)*r;
 let a=axis?cell(x,y+v):cell(x+v,y),b=axis?cell(x,y+v+s):cell(x+v+s,y);
 let u=changeCell(j,a),k=changeCell(j,b);
 if(!free(u)||!free(k))return;
 if(axis)m.y+=v;else m.x+=v;
 m.upper=u>=LAYER;
 if(m===P&&((u>=LAYER)!==(j>=LAYER))){nextAI=0;notify(inside(m.x,m.y).n+'    /    '+(m.upper?'二层':'一层'),1.6)}
}
function lineWalk(x,y,u,v,f1=0,f2=0){
 if(f1!==f2)return false;
 let n=Math.ceil(hypot(u-x,v-y)*3),prev=cell(x,y,f1);
 for(let i=1;i<=n;i++){
  let j=cell(lerp(x,u,i/n),lerp(y,v,i/n),f1);
  if(!free(j)||neighbor(prev,j-prev)!==j)return false;
  if(abs(j-prev)>1&&abs(j-prev)!==800&&(!free(cell(cx(prev),cy(j),f1))||!free(cell(cx(j),cy(prev),f1))))return false;
  prev=j
 }
 return true
}
// Ray/box intersections keep walls, floors, bookshelves and desks solid to projectiles.
function impact(start,dir,range){
 let [x,y,z]=start,ix=1/(dir[0]||1e-8),iy=1/(dir[1]||1e-8),iz=1/(dir[2]||1e-8);
 for(let r of rooms){
  if(abs(r.hall.y-y)>range+60||abs(r.hall.x-x)>range+40)continue;
  for(let b of r.solid){
   let t1=(b[0]-x)*ix,t2=(b[3]-x)*ix,lo=min(t1,t2),hi=max(t1,t2);
   if(hi<=0||lo>=range)continue;
   t1=(b[1]-y)*iy;t2=(b[4]-y)*iy;lo=max(lo,min(t1,t2));hi=min(hi,max(t1,t2));
   if(hi<lo||hi<=0||lo>=range)continue;
   t1=(b[2]-z)*iz;t2=(b[5]-z)*iz;lo=max(lo,min(t1,t2));hi=min(hi,max(t1,t2));
   if(hi>=lo&&hi>.001&&lo<range)range=max(.001,lo)
  }
 }
 for(let i=.22;i<range;i+=.32){
  let a=x+dir[0]*i,b=y+dir[1]*i,h=z+dir[2]*i;
  if(inside(a,b))continue;
  let c=land[cell(a,b)];
  if(c===5||c===6||h<levelAt(a,b)-.03&&c!==4)return i
 }
 return range
}
function reach(m){
 if(abs(P.z-m.z)>1.13||m.dist>1.97)return false;
 let v=[P.x-m.x,P.y-m.y,P.z-m.z],d=hypot(...v);
 return impact([m.x,m.y,m.z+1.12],unit(v),d)>=d-.045
}
function initAtlas(){
 labels=document.createElement('canvas');labels.width=2048;labels.height=2048;
 ink=labels.getContext('2d');ink.textAlign='center';ink.textBaseline='middle'
}
function tile(key,style){
 const id=style+'|'+key;
 if(signs.has(id))return signs.get(id);
 let i=signs.size;if(i>=64)throw Error('Sign atlas full');
 let x=i%4*512,y=floor(i/4)*128,c=ink;
 c.save();c.translate(x,y);c.beginPath();c.rect(0,0,512,128);c.clip();
 c.fillStyle=style==='exit'?'#075443':style==='chalk'?'#143e3c':style==='gold'?'#432d1c':style==='rust'?'#ae3a19':'#122934';c.fillRect(0,0,512,128);
 if(style==='books'){
  const colors=['#d68a46','#74362f','#e4d4aa','#918777','#376275','#788a63','#ae4835','#507c81','#c88266','#d3aa64','#303f49'];
  c.fillStyle='#211912';c.fillRect(0,0,512,128);
  let seed=Number(key)+21,R=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let a=0;a<512;){
   let w=9+floor(R()*16),h=83+floor(R()*44);
   c.fillStyle=colors[floor(R()*colors.length)];c.fillRect(a,128-h,w-1,h);
   c.fillStyle='#ffffff35';c.fillRect(a+2,128-h,2,h);c.fillRect(a,141-h,w-1,3);
   c.fillStyle='#f9f4d8c9';c.fillRect(a+2,106,w-5,13);
   c.fillStyle='#141311b5';c.fillRect(a+3,110,w-7,2);
   for(let j=0;j<4;j++)c.fillRect(a+w/2-1.8,155-h+j*7,4,4);
   a+=w
  }
 }else if(style==='chalk'){
  c.strokeStyle='#def1dc99';c.lineWidth=2;
  c.font='bold 19px Microsoft YaHei';c.fillStyle='#d8ebd9';c.textAlign='left';
  c.fillText(key,18,23);c.fillRect(18,40,171,1);
  c.font='italic 17px Georgia';c.fillText('y = A sin (ωt + φ)',24,67);c.fillText('T = 2π / ω       f = 1 / T',24,96);
  c.beginPath();c.moveTo(280,13);c.lineTo(280,112);c.moveTo(249,65);c.lineTo(488,65);c.stroke();
  c.strokeStyle='#eae7ae';c.beginPath();for(let j=0;j<200;j++)c.lineTo(280+j,65-36*sin(j*.068));c.stroke()
 }else{
  c.fillStyle=style==='gold'?'#ffc878':style==='exit'?'#afffe1':'#edf5e9';
  let parts=key.split('|');
  c.font='bold '+(parts.length>1?55:64)+'px Microsoft YaHei';c.fillText(parts[0],256,parts.length>1?47:64,476);
  if(parts[1]){c.font='bold 24px Consolas';c.fillText(parts[1],256,101,460)}
  c.fillRect(5,6,3,116);c.fillRect(504,6,3,116)
 }
 c.restore();
 let v=[(x+2)/2048,(y+2)/2048,(x+510)/2048,(y+126)/2048];signs.set(id,v);return v
}
function placard(x,y,z,w,h,text,style='nav',dir=-1){
 let [u0,v0,u1,v1]=tile(text,style),e=style==='books'?11:style==='chalk'?12:10;
 let a=local(x+dir*w*.5,y,z-h*.5),b=local(x-dir*w*.5,y,z-h*.5),c=add(b,[0,0,h]),d=add(a,[0,0,h]),n=[0,dir,0];
 for(let [p,u,v] of [[a,u0,v1],[b,u1,v1],[c,u1,v0],[a,u0,v1],[c,u1,v0],[d,u0,v0]])vertex(p,n,[u,v,0],e)
}
let room,current,floorNo;
const plaster=[.74,.77,.73],warm=[.91,.78,.61],oak=[.57,.321,.174],birch=[.8,.554,.34],night=[.075,.129,.16],trim=[.13,.32,.327],panelBlue=[.157,.285,.372],ice=[.66,.96,1],goldLight=[1,.776,.435],matte=[.226,.224,.192];
function mask(x,y,w,h,v,k=floorNo){
 for(let j=ceilCell(y-h/2);j<=floor(y+h/2);j++)for(let i=ceilCell(x-w/2);i<=floor(x+w/2);i++)land[cell(current.x+i,current.y+j,k)]=v
}
const ceilCell=x=>Math.ceil(x);
function solid(x,y,z,w,d,h){
 let [a,b,c]=local(x,y,z);
 room.solid.push([a-w/2,b-d/2,c-h/2,a+w/2,b+d/2,c+h/2])
}
function block(x,y,z,w,d,h,col,contact=true){
 box(x,y,z,w,d,h,col);solid(x,y,z,w,d,h);
 mask(x,y,w+.18,d+.18,5);
 if(contact)box(x,y,.009,w+.26,d+.26,.012,[.12,.133,.14])
}
function storey(n){floorNo=n;frame([current.x,current.y,current.z+n*STOREY])}
function slab(x1,x2,y1,y2,z,c){
 if(x2<=x1||y2<=y1)return;
 let a=[(x1+x2)*.5,(y1+y2)*.5,z-.126,x2-x1,y2-y1,.25];
 box(...a,c,2);solid(...a)
}
function light(x,y,h=3.92,w=2.8,bulb=ice){
 box(x,y,h+.071,w+.14,.39,.135,slate);
 box(x,y,h,w,.26,.039,bulb,1);
 box(x,y,h+.005,w+.07,.35,.026,mul(bulb,.75),.8)
}
function fence(x,y,x2,y2,h=1.08){
 let a=local(x,y,h),b=local(x2,y2,h),n=Math.ceil(hypot(x2-x,y2-y)/1.65);
 rod(a,b,.086,.075,birch);rod(local(x,y,.25),local(x2,y2,.25),.052,.045,steel);
 rod(local(x,y,.69),local(x2,y2,.69),.034,.04,steel);
 for(let i=0;i<=n;i++)box(lerp(x,x2,i/n),lerp(y,y2,i/n),h/2,.062,.062,h,slate)
}
function staircase(x){
 storey(0);let steps=24;
 for(let j=0;j<steps;j++){
  let y=-4.5+(j+.5)*9/steps,h=(j+1)*STOREY/steps;
  box(x,y,h/2,3.72,9/steps+.003,h,plaster);
  solid(x,y,h/2,3.72,9/steps,h);
  box(x,y-.158,h+.008,3.73,.054,.017,j%4?slate:orange,j%4?0:.73)
 }
 for(let s of [-1,1]){
  let a=x+s*1.91;
  block(a,0,1.93,.15,9,3.86,panelBlue,false);
  let sideColor=current===library?oak:trim;
  box(a+s*.092,0,1.89,.047,8.99,3.75,sideColor);
  for(let t of [-4,-3.7,-3.4,3.4,3.7,4])box(a+s*.139,t,1.95,.082,.119,3.76,current===library?birch:panelBlue);
  for(let height of [.3,3.45])box(a+s*.136,0,height,.037,8.88,.047,current===library?goldLight:ice,.82);
  box(a+s*.139,0,2.05,.094,4.42,1.18,night);
  sideLabel(a+s*.2,0,2.05,4.23,1.06,s===1?'←   二层楼梯|STAIRS    /    2F':'二层楼梯   →|STAIRS    /    2F','exit',s);
  box(a-s*.081,0,2.05,.037,8.97,.063,ice,.6);
  rod(local(a,-4.5,1),local(a,4.5,STOREY+1),.099,.084,birch);
  rod(local(a,-4.5,.885),local(a,4.5,STOREY+.885),.044,.044,goldLight,1,1);
  for(let i=0;i<=12;i++)box(a,-4.5+i*.75,STOREY*i/12+.49,.055,.055,1,steel);
  box(a,-4.6,1.98,.08,.15,3.9,trim)
 }
 mask(x,0,2.4,8.2,2);mask(x,5,2.5,.5,5);
 box(x,4.88,2.045,3.92,.26,4.09,trim);solid(x,4.88,2.045,3.92,.26,4.09);
 placard(x,5.03,2.2,3,.74,'楼梯在另一侧|STAIRS   /   OTHER SIDE','nav',1);
 for(let u=-1;u<=1;u++){
  let j=cell(current.x+x+u,current.y+4);
  stairsUp.add(j);stairsDown.add(j+800+LAYER);
  for(let k=0;k<9;k++)stairBase.add(j-k*800)
 }
 storey(1);mask(x,0,4.1,8.45,5);
 for(let s of [-1,1])fence(x+1.93*s,-4.6,x+1.93*s,4.56);
 fence(x-1.93,-4.6,x+1.93,-4.6);
 box(x,-4.64,-.56,4.15,.28,.62,trim);
 placard(x,-4.8,-.56,2.93,.49,'↑  二层   2F','exit');
 box(x,-4.628,.65,2.72,.092,.68,night);
 placard(x,-4.56,.65,2.6,.62,'↓  一层   1F','exit',1);
 light(x,0,3.9,2.4)
}
function portal(side,y,outer,caption){
 let k=side,l=abs(outer-y),m=(outer+y)/2;
 box(0,m,-.125,7.6,l+.2,.249,plaster,2);
 box(0,m,3.53,7.82,l+.22,.24,night);
 for(let s of [-1,1]){
  box(s*3.57,m,1.76,.32,l+.3,3.53,trim);solid(s*3.57,m,1.76,.32,l+.3,3.53);
  box(s*3.52,outer,1.66,.35,.44,3.44,night);
  box(s*3.52,outer+k*.235,1.62,.124,.037,3.25,cyan,1);
  box(s*3.37,m,1.31,.081,l+.22,.11,cyan,.86);
  box(s*3.54,y,1.6,.13,.24,3.16,steel);
 }
 box(0,outer,3.3,7.65,.51,.72,night);
 placard(0,outer+k*.27,3.3,4.18,.695,caption,'exit',k);
 placard(0,y-k*.26,3.24,2.85,.62,'安全出口   EXIT','exit',-k);
 box(0,y-k*.205,3.24,2.94,.086,.68,night);
 for(let j=0;j<l;j+=2.4)light(0,y+k*j,3.22,2.85);
 mask(0,m,6.6,l+1.3,2);
 doorways.push({b:current,x:current.x,y:current.y+outer,s:k})
}
function sidePortal(side,x,outer,caption){
 let k=side,l=abs(outer-x),m=(outer+x)/2;
 box(m,0,-.125,l+.2,7.6,.249,plaster,2);
 box(m,0,3.53,l+.22,7.82,.24,night);
 for(let s of [-1,1]){
  box(m,s*3.57,1.76,l+.3,.32,3.53,trim);solid(m,s*3.57,1.76,l+.3,.32,3.53);
  box(outer,s*3.52,1.66,.44,.35,3.44,night);
  box(outer+k*.235,s*3.52,1.62,.037,.124,3.25,cyan,1);
  box(m,s*3.37,1.31,l+.22,.081,.11,cyan,.86);
  box(x,s*3.54,1.6,.24,.13,3.16,steel)
 }
 box(outer,0,3.3,.51,7.65,.72,night);
 sideLabel(outer+k*.27,0,3.3,4.18,.695,caption,'exit',k);
 sideLabel(x-k*.26,0,3.24,2.85,.62,'安全出口   EXIT','exit',-k);
 box(x-k*.205,0,3.24,.086,2.94,.68,night);
 light(m,0,3.22,2.4);
 mask(m,0,l+1.9,6.4,2);
 doorways.push({b:current,x:current.x+outer,y:current.y,s:k,horiz:true})
}
function structure(b){
 let {w,h}=b,isLib=b===library,isAud=b===auditorium;
 for(let k=0;k<2;k++){
  storey(k);mask(0,0,w*2,h*2,5);mask(0,0,w*2-1,h*2-1,2);
  if(!k)slab(-w,w,-h,h,0,isLib?[.56,.552,.48]:isAud?[.46,.42,.39]:[.51,.6,.59]);
  else{
   let floorC=isLib?[.49,.406,.323]:isAud?[.43,.35,.29]:[.49,.55,.57];
   let cuts=isAud?[-w,-b.stairs-2,-b.stairs+2,-11,11,b.stairs-2,b.stairs+2,w]:[-w,-b.stairs-2,-b.stairs+2,-8.5,8.5,b.stairs-2,b.stairs+2,w];
   for(let i=0;i<7;i++){
    let a=cuts[i],c=cuts[i+1],gap=i===1||i===5?4.5:i===3&&isLib?8.5:0;
    if(isAud&&i===3)slab(a,c,-h,-2,0,floorC);
    else if(gap){slab(a,c,-h,-gap,0,floorC);slab(a,c,gap,h,0,floorC)}else slab(a,c,-h,h,0,floorC)
   }
   if(isLib){
    mask(0,0,16.95,16.95,5);
    for(let s of [-1,1]){fence(s*8.5,-8.5,s*8.5,8.5);fence(-8.5,s*8.5,8.5,s*8.5)}
   }else if(isAud){
    mask(0,3,21.8,9.8,5);
    fence(-11,-2,11,-2);fence(-11,-2,-11,7.8);fence(11,-2,11,7.8)
   }
   box(0,0,4.19,w*2,h*2,.24,isLib||isAud?matte:[.44,.52,.55]);solid(0,0,4.19,w*2,h*2,.24)
  }
  for(let s of [-1,1]){
   if(isAud&&!k){
    let sg=3.5,sl=h-sg;
    for(let j of [-1,1])block(s*w,j*(h+sg)/2,2.17,.29,sl,4.38,warm,false);
    box(s*w,0,3.71,.34,2*sg,1.3,slate);solid(s*w,0,3.71,.34,2*sg,1.3)
   }else block(s*w,0,2.17,.29,2*h,4.38,isLib||isAud?warm:plaster,false);
   let gap=k?0:(isLib&&s<0?5.5:isAud&&s>0?0:3.5);
   for(let j of [-1,1]){
    let l=w-gap,mid=j*(w+gap)/2;
    block(mid,s*h,2.17,l,.315,4.38,isLib||isAud?warm:plaster,false);
    box(mid,s*(h-.197),.62,l,.08,1.24,isLib||isAud?oak:trim);
    box(mid,s*(h-.25),1.28,l,.05,.047,isLib||isAud?birch:goldLight,.24)
   }
   if(gap){box(0,s*h,3.71,2*gap,.34,1.3,slate);solid(0,s*h,3.71,2*gap,.34,1.3)}
   if(isAud&&s>0)continue;
   for(let i=0;i<(isLib?12:isAud?8:9);i++){
    let x=(i-(isLib?5.5:isAud?3.5:4))*5.5;
    if(abs(x)<5.6)continue;
    box(x,s*(h-.2),2.38,3.94,.095,1.98,night);
    for(let m of [-1,1])box(x+m*.93,s*(h-.256),2.38,1.78,.047,1.79,((i+k)%4===0)?[.98,.583,.291]:[.236,.462,.546],.63);
    box(x,s*(h-.34),1.36,4,.32,.087,steel);
    for(let m of [-1,1])box(x+m*1.92,s*(h-.35),2.46,.24,.23,2.14,trim)
   }
  }
 }
 for(let s of [-1,1])staircase(s*b.stairs);
 storey(0);
 if(isLib){
  portal(1,15,18.5,'图书馆   LIBRARY');
  mask(0,21.9,15,7.6,2);
  for(let s of [-1,1])mask(s*8.6,21,.91,7.5,5)
 }else if(isAud){
  portal(-1,-8,-9.8,'学术报告厅   HALL');
  mask(0,-10.5,7.8,3.6,2);
  for(let s of [-1,1]){
   sidePortal(s,23*s,24.6*s,s>0?'东侧出口   EXIT':'西侧出口   EXIT');
   mask(25.4*s,0,3.2,7.2,2)
  }
 }else for(let s of [-1,1]){
  portal(s,9*s,11.46*s,'教学大楼   HALL');
  box(0,s*11.64,-.452,21.94,3.76,.9,slate);
  mask(0,13.14*s,20.4,3.6,2);
  mask(0,11*s,6.5,5.4,2);
  for(let k of [-1,1])mask(k*9,13*s,.6,.6,5)
 }
}
function shelf(x,y,w,index){
 block(x,y,1.255,w,.81,2.51,oak);
 for(let s of [-1,1]){
  box(x+s*(w/2-.047),y,1.29,.115,.96,2.58,birch);
  box(x,y+s*.45,.108,w,.05,.2,night);
  for(let i=0;i<5;i++){
   let z=.41+i*.451;
   placard(x,y+.414*s,z,w-.142,.416,''+((index*5+i+(s>0?3:0))%7),'books',s);
   box(x,y+.433*s,z+.21,w,.09,.049,birch)
  }
  box(x,y+s*.46,2.529,w,.054,.071,goldLight,.67)
 }
 box(x,y,2.564,w+.06,.96,.1,birch)
}
function table(x,y,w,pc=false){
 block(x,y,.728,w,1.14,.105,birch);
 for(let k of [-1,1])box(x+k*(w*.5-.13),y,.354,.09,.93,.697,night);
 let count=round(w/1.65);
 for(let j=0;j<count;j++){
  let a=x+w*((j+.5)/count-.5);
  if(pc){
   box(a,y,.98,.061,.06,.36,slate);box(a,y,1.26,.86,.104,.54,night);
   box(a,y-.058,1.26,.793,.012,.476,(j%2)?[.066,.45,.5]:[.076,.123,.16],.75);
   box(a,y-.335,.797,.48,.183,.033,steel)
  }else{
   box(a+.18,y-.193,.819,.341,.26,.065,j%2?trim:scar);
   box(a+.18,y-.193,.855,.31,.25,.012,warm);
   box(a-.37,y,1.028,.032,.032,.51,slate);
   box(a-.37,y,1.283,.51,.139,.082,trim);box(a-.37,y,1.24,.47,.14,.028,goldLight,1)
  }
  box(a,y-.75,.433,.53,.51,.076,trim);
  box(a,y-.95,.695,.52,.084,.51,trim);
  for(let k of [-1,1])box(a+.207*k,y-.75,.217,.051,.34,.42,steel)
 }
 mask(x,y-.7,w,.66,5);
}
function island(x,y,s,caption){
 block(x,y,.532,6.8,1.63,1.06,oak);
 box(x,y,1.074,7,1.81,.097,birch);
 for(let i=-14;i<=14;i++)box(x+i*.23,y+s*.84,.51,.064,.054,.91,birch);
 box(x,y+s*.881,.925,6.81,.058,.046,goldLight,1);
 box(x,y+s*.882,.54,3.45,.066,.724,night);
 placard(x,y+s*.923,.545,3.42,.686,caption,'gold',s);
 for(let j of [-1,1]){
  box(x+2.25*j,y,1.332,.063,.11,.36,night);
  box(x+2.25*j,y,1.568,.95,.116,.532,slate);
  box(x+2.25*j,y-.066*s,1.568,.876,.024,.46,[.08,.48,.57],.81)
 }
}
function hanging(x,y,z,text,dir=1,style='gold',w=4.2,top=4.1){
 for(let j of [-1,1])box(x+j*w*.361,y,(z+top)/2,.029,.035,top-z,night);
 box(x,y,z,w+.11,.14,.92,night);
 placard(x,y+.078*dir,z,w,.846,text,style,dir)
}
function shelvesInLibrary(){
 for(let k=0;k<2;k++){
  storey(k);
  for(let s of [-1,1]){
   for(let y of [-11,-7,-3,2,6,10]){
    shelf(20*s,y,5.18,y+18+k);shelf(30*s,y,5.18,y+19+k);
    light(s*20,y+1.69,3.847,3.84,goldLight);light(s*30,y+1.69,3.847,3.83,goldLight);
    box(25*s,y,3.981,.21,4.93,.207,oak)
   }
   for(let y of [-7,7]){
    block(10*s,y,2.04,.73,.73,4.1,birch);
    box(10*s,y,1.42,.76,.76,.109,night);
    box(10*s,y,1.59,.79,.79,.056,goldLight,1)
   }
   for(let x of [6,14,25]){
    light(x*s,11,3.78,3.38,goldLight);light(x*s,-11,3.78,3.38,goldLight)
   }
   let name=s>0?'东区 · 自然科学|SCIENCE    /    EAST':'西区 · 人文社科|HUMANITIES    /    WEST';
   hanging(s*24.95,8.93,3,name,1,'gold',4.06);
   hanging(s*24.95,-9.13,3,name,-1,'gold',4.06);
   for(let y of [-4,0,4]){
    box(16*s,y,3.87,.118,4,.391,birch)
   }
   box(s*25,0,.008,3.05,28,.012,[.173,.246,.242]);
   for(let j of [-1,1])box(s*25+j*1.44,0,.019,.036,28,.016,birch);
   if(k)table(s*5.8,11.86,4.76,true);
   else {table(s*5.8,-10.99,4.48);table(s*5.8,10.1,4.48)}
  }
 }
 storey(0);
 for(let s of [-1,1]){
  for(let j=0;j<6;j++)box(s*(8.37+j*.048),0,4.162,.038,16.97,.35,birch);
  box(0,s*8.485,4.135,17.19,.26,.391,oak);
  box(0,s*8.41,3.943,17.26,.21,.058,goldLight,1);
  box(s*8.39,0,3.943,.21,16.94,.058,goldLight,1);
  hanging(s*12.9,-5.97,3.14,'↑  二层阅览区|READING ROOM   /   2F',-1,'exit',3.62);
  hanging(s*12.9,7.72,3.14,'二层楼梯   ↷|STAIRS   /   2F',1,'exit',3.62);
  for(let i=-5;i<=5;i++){
   box(s*5.7+i*.43,0,8.238,.21,16.5,.38,oak)
  }
 }
 island(0,-.61,1,'借阅服务台   /   1F');
 placard(0,-1.44,.58,3.31,.693,'图书借还   /   1F','gold',-1);
 box(0,0,.009,10.3,10.9,.01,[.17,.236,.235]);
 for(let i=0;i<2;i++){
  let rad=3.32-i*1.16,z=6.314-i*.695;
  for(let j=0;j<32;j++){
   let a=j*TAU/32,b=(j+1)*TAU/32;
   rod(local(cos(a)*rad,sin(a)*rad,z),local(cos(b)*rad,sin(b)*rad,z),.183,.154,goldLight,1,1);
   if(j%8===0)box(cos(a)*rad,sin(a)*rad,(z+8.44)/2,.036,.036,8.44-z,steel)
  }
 }
 for(let j=0;j<7;j++){
  let x=sin(j*2.399)*2.89,y=cos(j*2.399)*2.62,z=4.56+.61*sin(j*2.941);
  box(x,y,(8.42+z)/2,.016,.016,8.42-z,steel);
  for(let s of [-1,1]){
   face(local(x,y-.4,z),local(x+.72*s,y+.03,z+.27),local(x,y+.34,z+.09),null,warm,.79);
   face(local(x,y-.4,z),local(x+.31*s,y+.31,z-.08),local(x+.72*s,y+.03,z+.27),null,birch,.68)
  }
 }
 // Lake-side reading room, south vestibule and the exterior steps.
 mask(0,-31,34.6,31.35,2);
 mask(0,-15,10.1,.91,2);
 slab(-17,17,-46,-15,0,[.48,.424,.346]);box(0,-30.5,4.14,34,31,.224,matte);solid(0,-30.5,4.14,34,31,.224);
 for(let s of [-1,1]){
  block(17*s,-30.5,2.01,.31,31,4.12,oak,false);
  block(10.25*s,-46,2.014,13.5,.33,4.17,oak,false);
  for(let y of [-18,-23,-28,-33,-38,-43]){
   box(s*16.78,y,2.16,.17,4.66,2.61,panelBlue,.5);
   box(s*16.653,y,2.36,.067,.061,2.72,steel);
   light(13*s,y,3.824,3.67,goldLight);light(5*s,y,3.824,3.66,goldLight)
  }
  for(let y of [-20,-24,-28,-32,-36,-40]){
   table(11.51*s,y,5.66,y%8===0);
   if(y!==-28)shelf(5.27*s,y,3.63,-y+3)
  }
  for(let j=0;j<8;j++)box(s*(3.6+j*1.8),-30.6,3.967,.117,30.58,.179,oak)
 }
 for(let j of [-1,1]){
  hanging(0,-16.13,3.35,j===1?'雁鸣阅览厅|YANMING READING ROOM':'借阅大厅   ↑|MAIN LOBBY   /   NORTH',j,'gold',5.05);
 }
 hanging(0,-37.82,3.175,'湖畔阅览厅   1F|HUNAN INSTITUTE OF TECHNOLOGY',-1,'gold',4.88);
 box(0,-30.54,.016,5.32,30.8,.025,[.175,.255,.247]);
 for(let s of [-1,1])box(2.46*s,-30.54,.033,.046,30.8,.014,goldLight,.52);
 portal(-1,-46,-55.69,'图书馆南门   1F');
 for(let i=0;i<12;i++){
  let y=-59.9+(i+.5)*4.41/12,h=(i+1)*.145;
  box(0,y,-1.74+h/2,8.3,.371,h,plaster);
  box(0,y-.146,-1.735+h,8.29,.043,.02,steel)
 }
 mask(0,-57.67,7.94,4.87,2)
}
function sideLabel(x,y,z,w,h,text,style,dir){
 let old=O;
 frame(add(old,[x,y,0]),[0,dir,0],[-dir,0,0],Z);placard(0,0,z,w,h,text,style,-1);frame(old)
}
function classroom(s,j,k){
 let num=100*(k+1)+(s>0?1:3)+(j>0?1:0),lab=k&&s<0;
 let chalk=lab?'信号采集实验':k?'机械振动':'大学物理   /   波动';
 block(19*s,6*j,2.036,.24,6.22,4.11,plaster,false);
 block(6*s,6*j,2.036,.23,6.21,4.11,plaster,false);
 box(s*18.83,6*j,1.961,.15,5.12,1.64,slate);
 sideLabel(s*18.737,6*j,1.96,4.97,1.473,chalk,'chalk',-s);
 box(18.67*s,6*j,1.085,.342,5.13,.079,birch);
 for(let a of [-1,1])box(18.67*s,6*j+a*2.55,1.963,.061,.073,1.68,steel);
 box(18.31*s,6*j,3.024,.18,4.94,.105,ice,1);
 block(17*s,6*j,.541,.81,1.61,1.07,oak);
 box(17*s,6*j,1.129,.94,1.81,.102,birch);
 box(16.83*s,6*j,1.325,.101,.531,.32,night);
 block(12.5*s,j*3,.68,6.98,.197,1.36,trim,false);
 for(let a of [9,11.5,13.5,16])box(s*a,j*3,2.1,.103,.194,1.64,night);
 box(12.5*s,j*3,1.38,7.2,.29,.103,birch);
 box(12.5*s,j*3,2.95,7.21,.28,.093,steel);
 box(12.5*s,j*3,3.539,13.12,.223,1.212,plaster);
 solid(12.5*s,j*3,3.539,13.12,.223,1.212);
 for(let i of [7.5,17.5]){
  box(i*s,3*j,3.21,2.753,.291,.487,panelBlue);
  placard(i*s,2.83*j,3.21,2.66,.49,num+(lab?'   计算机房':'   教室'),'nav',-j);
  for(let a of [-1,1])box((i+1.41*a)*s,3*j,1.47,.086,.285,2.94,trim)
 }
 for(let i of [9,12,15]){
  light(i*s,6*j,3.76,2.28,ice);
  for(let y of [4.86,7.96]){
   let x=i*s,b=y*j;
   block(x,b,.775,.871,1.38,.085,birch);
   for(let m of [-1,1]){
    box(x,b+.589*m,.365,.73,.072,.73,slate);
    box(x-.73*s,b+.246*m,.205,.362,.048,.402,steel)
   }
   box(x-.73*s,b,.433,.53,.63,.073,trim);
   box(x-.957*s,b,.715,.072,.65,.57,trim);mask(x-s,b,.57,1.45,5);
   if(lab){
    box(x+.23*s,b,1.17,.092,.883,.528,night);
    box(x+.172*s,b,1.17,.021,.821,.463,(i%2)?[.05,.135,.213]:[.098,.518,.658],.7);
    box(x+.23*s,b,.91,.063,.073,.21,slate);box(x-.127*s,b,.84,.26,.55,.046,slate)
   }else{
    box(x,b,.862,.31,.45,.079,(i%2)?panelBlue:scar);
    box(x,b,.906,.28,.42,.016,warm)
   }
  }
 }
 sideLabel(s*5.856,6*j,2.13,3.34,1.023,num+(lab?'   计算机房':'   教室')+'|ROOM   /   '+num,'rust',-s)
}
function classrooms(){
 for(let k=0;k<2;k++){
  storey(k);
  for(let x of [-18,-12,-6,0,6,12,18]){
   light(x,0,3.827,3.79);box(x,0,3.988,6,.72,.207,slate)
  }
  for(let s of [-1,1]){
   for(let j of [-1,1]){
    classroom(s,j,k);
    box(5.87*s,3.12*j,1.942,.54,.636,3.97,trim);
    mask(6*s,3*j,.68,.7,5);
    box(5.56*s,3.12*j,2.15,.115,.067,3.243,ice,1);
    light(3*s,6*j,3.76,2.91);
    light(22.91*s,7*j,3.796,3.1)
   }
   for(let y of [-1,1]){
    box(12.56*s,y*1.65,.009,14.94,.061,.012,[.99,.58,.178],.54);
    box(12.56*s,y*1.84,.009,14.94,.042,.012,plaster,.47)
   }
   box(s*19.25,0,3.24,.11,3.21,.74,night);
   sideLabel(s*19.18,0,3.24,3.19,.695,k?(s>0?'← 下楼   1F':'下楼 →   1F'):(s>0?'上楼 →   2F':'← 上楼   2F'),'exit',-s);
   hanging(0,s*2.78,3.42,k?'二层   2F|LABS  /  CLASSROOMS':'一层   1F|TEACHING BUILDING',s,'nav',4.32)
  }
  if(k){
   for(let s of [-1,1]){
    box(0,s*8.76,2.051,7.12,.27,2.91,panelBlue);
    placard(0,s*8.596,2.051,6.74,1.753,'勤学  务实  圆融  卓越|HUNAN INSTITUTE OF TECHNOLOGY','gold',-s)
   }
  }
 }
}
function auditoriumHall(){
 storey(0);
 // North stage, podium and widescreen auditorium display.
 block(0,6.4,.21,13.2,2.2,.42,oak);
 box(0,5.28,.02,13.4,.08,.04,goldLight,1);
 block(0,5.6,.86,.95,.68,.88,birch);
 box(0,5.6,1.35,1.08,.76,.08,oak);
 box(0,7.7,4.15,12.2,.24,3.7,night);
 placard(0,7.55,4.15,11.6,3.2,'湖南工学院 · 学术报告厅|HNIT AUDITORIUM  /  BROADCAST','gold',-1);
 for(let s of [-1,1]){
  for(let i=0;i<5;i++)box(s*(7.5+i*1.4),7.72,3.8,.32,.18,7.4,oak);
  box(s*11.6,7.6,3.8,.12,.14,7.2,goldLight,.7);
  // Theatre seating blocks (low enough to shoot over).
  for(let y of [-2.8,-.3,2.2]){
   block(s*7.4,y,.44,6.6,.86,.88,[.46,.14,.13]);
   box(s*7.4,y-.4,.65,6.65,.12,.42,oak);
   box(s*7.4,y+.39,.18,6.7,.06,.1,goldLight,.55)
  }
  light(s*7.4,-5.4,3.82,3.2,goldLight);
  light(s*13,0,3.82,2.8,goldLight);
  light(s*21,0,3.82,2.4,ice);
  hanging(s*12.8,-5.3,3.15,'二层观礼台   ↑|BALCONY   /   2F',-1,'exit',3.6)
 }
 box(0,-.4,.012,5.6,12,.016,[.48,.16,.14]);
 for(let s of [-1,1])box(s*2.72,-.4,.022,.06,12,.014,goldLight,.65);
 // Overhead theatre rig and 2F balcony control desk.
 storey(1);
 for(let x of [-7,0,7]){light(x,-5.2,3.82,3.2,goldLight);light(x,2.6,3.92,3.6,goldLight)}
 for(let s of [-1,1]){light(s*13,0,3.82,2.8,goldLight);light(s*21,0,3.82,2.4,ice)}
 island(0,-5.4,1,'导播控制室   /   2F');
 box(0,-2.06,-.12,22,.16,.22,oak);
 box(0,-2.16,-.18,22,.06,.06,goldLight,1)
}
function createInteriors(){
 let extended=new Uint8Array(LAYER*2);extended.set(land);land=extended;
 initAtlas();
 for(let b of halls){
  current=b;room={hall:b,solid:[]};rooms.push(room);ptr=0;
  structure(b);if(b===library)shelvesInLibrary();else if(b===auditorium)auditoriumHall();else classrooms();
  if(ptr>=batch.length)throw Error('Indoor mesh overflow '+ptr);
  room.count=ptr/10;room.va=gl.createVertexArray();gl.bindVertexArray(room.va);room.buffer=buffer(batch.slice(0,ptr));
  attr(0,3,gl.FLOAT,false,40,0);attr(1,3,gl.FLOAT,false,40,12);attr(2,1,gl.FLOAT,false,40,36);attr(5,3,gl.FLOAT,false,40,24);
  ptr=0
 }
 signTex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,signTex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,labels);
 gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.useProgram(shader.prog);gl.uniform1i(shader.prints,2);gl.bindVertexArray(null);indoorsReady=true
}
function drawInteriors(){
 gl.uniform1i(shader.mode,4);
 for(let r of rooms)if(visible(r.hall.x,r.hall.y-10,4,64,142)){
  gl.bindVertexArray(r.va);gl.drawArrays(gl.TRIANGLES,0,r.count)
 }
 gl.bindVertexArray(dynVA);gl.bindBuffer(gl.ARRAY_BUFFER,dynamic)
}
function roomWave(){
 const b=inside(P.x,P.y);
 if(!b)return;
 let bit=1<<(b.id*2+layerOf(P));
 if(entered&bit)return;
 entered|=bit;
 let n=endless?min(left,3):4;
 let candidates=[];
 for(let y=-b.h+1;y<b.h;y++)for(let x=-b.w+1;x<b.w;x++){
  let p=cell(b.x+x,b.y+y,layerOf(P));
  if(pursuit[p]>=11&&pursuit[p]<29&&hypot(b.x+x-P.x,b.y+y-P.y)>8)candidates.push(p)
 }
 for(let j=0;j<n&&candidates.length;j++){
  let pick=candidates.filter(p=>dot(unit([cx(p)-P.x,cy(p)-P.y,0]),front)<.35||hypot(cx(p)-P.x,cy(p)-P.y)>16);
  let pool=pick.length?pick:candidates;
  let p=pool[floor(random()*pool.length)];
  if(mobs.some(m=>hypot(cx(p)-m.x,cy(p)-m.y)<2))continue;
  let m=enemy(cx(p),cy(p),j===1?1:0,layerOf(P));m.rise=0;
  if(endless)left--
 }
 notify(b.n+'   /   '+(P.upper?'二层':'一层')+'     M  查看楼层图',2.4)
}
function roomMap(b,x,y,r,large=false,layer=layerOf(P)){
 g.save();g.translate(x,y);
 let topY=b.h+5,bottom=b===library&&!layer?-60:-b.h-5,center=(topY+bottom)/2;
 let k=large?min(r*1.87/(topY-bottom),r*3.1/(2*b.w+6)):4.28;
 let tx=q=>(q-(large?b.x:P.x))*k,ty=q=>((large?b.y+center:P.y)-q)*k;
 if(!large){circle(0,0,r+5,panel);circle(0,0,r+1,'#cfdbcb7a',1);circle(0,0,r,'#0c1a1e');g.clip()}
 for(let i=-b.w-2;i<=b.w+2;i++)for(let j=bottom;j<=topY;j++){
  let a=b.x+i,c=b.y+j,p=cell(a,c,layer);
  if(large&&!inside(a,c)&&!(abs(i)<4&&!layer)&&!(b===auditorium&&!layer&&abs(j)<4))continue;
  if(!large&&(abs(P.x-a)>21||abs(P.y-c)>21))continue;
  let l=land[p];
  if(!l)continue;
  let stair=stairBase.has(cell(a,c));
  rect(tx(a-.5),ty(c+.5),k+.38,k+.38,stair?'#d78a44':!free(p)?'#233338':'#617879')
 }
 for(let s of [-1,1]){
  let u=tx(b.x+b.stairs*s),v=ty(b.y);
  txt(layer?'↓':'↑',u,v,large?22:14,paper,'center')
 }
 if(!layer)for(let o of doorways)if(o.b===b){
  let u=tx(o.x),v=ty(o.y);
  if(o.horiz){rect(u-k/2,v-3*k,k,6*k,teal);if(large)txt('出口',u+18*o.s,v,13,teal,'center')}
  else{rect(u-3*k,v-k/2,6*k,k,teal);if(large)txt('出口',u,v-15*o.s,13,teal,'center')}
 }
 if(!endless){
  g.beginPath();let started=false;
  for(let [a,c,l] of route){
   if(l!==layer||inside(a,c)!==b){if(started)break;continue}
   if(!started){g.moveTo(tx(a),ty(c));started=true}else g.lineTo(tx(a),ty(c))
  }
  if(started){g.strokeStyle=hot;g.lineWidth=3;g.stroke()}
  let go=goals[stage];
  if(go&&inside(go.x,go.y)===b&&(go.upper?1:0)===layer){
   circle(tx(go.x),ty(go.y),large?8:6,hot);circle(tx(go.x),ty(go.y),3,panel)
  }
 }
 for(let o of terminals)if(!o.read&&(o.upper?1:0)===layer&&inside(o.x,o.y)===b)circle(tx(o.x),ty(o.y),large?5:3.5,'#7efaff');
 for(let o of drops)if(layerOf(o)===layer&&inside(o.x,o.y)===b)rect(tx(o.x)-3,ty(o.y)-3,6,6,o.med?teal:'#ffd270');
 for(let m of mobs)if(!m.dead&&layerOf(m)===layer&&(!large||inside(m.x,m.y)===b)){
  circle(tx(m.x),ty(m.y),m.elite?5.5:4,'#44110b');circle(tx(m.x),ty(m.y),m.elite?4.2:3.2,m.elite?'#ffaa33':'#ff4936')
 }
 if(layer===layerOf(P)){
  g.save();g.translate(tx(P.x),ty(P.y));g.rotate(P.yaw);g.fillStyle='#ecf9e7';
  g.beginPath();g.moveTo(0,-11);g.lineTo(7,8);g.lineTo(0,5);g.lineTo(-7,8);g.fill();g.restore()
 }
 if(!large)txt('N',0,-r+11,12,paper,'center');
 else{
  g.shadowColor='#021012';g.shadowBlur=5;
  let marks=b===library?[[0,0,layer?'中庭挑空':'借阅大厅'],[-24,11,'人文社科'],[24,11,'自然科学'],[0,-31,'雁鸣阅览厅']]:b===auditorium?[[0,5,layer?'报告厅上空':'学术讲台'],[-7,-1,layer?'':'西座席区'],[7,-1,layer?'':'东座席区'],[0,-5.5,layer?'导播控制室 / 观礼台':'南门厅']]:[[-13,6,layer?'机房 204':'教室 104'],[13,6,layer?'教室 202':'教室 102'],[-13,-6,layer?'机房 203':'教室 103'],[13,-6,layer?'教室 201':'教室 101']];
  for(let [u,v,n] of marks)if(n&&v>=bottom)txt(n,tx(b.x+u),ty(b.y+v),15,paper,'center')
 }
 g.restore()
}
function floorMap(b,w,h){
 let layer=mapFloor===0||mapFloor===1?mapFloor:layerOf(P);
 rect(0,0,w,h,'#051014ed');
 txt(b.n+'   /   '+(layer?'2F':'1F')+(layer===layerOf(P)?'  (当前楼层)':'  (预览)'),w*.07,h*.095,26);
 txt('北 ↑',w*.93,h*.095,18,paper,'right');
 roomMap(b,w*.5,h*.493,min(h*.397,w*.253),true,layer);
 txt('橙色  楼梯   ·   绿色  出口   ·   青点  情报终端   ·   红点  同层感染者',w*.5,h*.905,15,dim,'center');
 txt('[ 1 ] 一层    [ 2 ] 二层    [ Tab ] 全校总图    [ M / Esc ] 返回游戏',w*.5,h*.952,16,teal,'center')
}



