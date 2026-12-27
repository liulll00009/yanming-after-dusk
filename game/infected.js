// Original articulated characters. Each silhouette is built once and posed by 16 transforms.
const rigs=new Map(),joints=new Float32Array(16*16);
const bruise=[.227,.115,.113],charcoal=[.064,.074,.079],tissue=[.34,.065,.049],ash=[.383,.427,.372],ivory=[.854,.79,.566],flashGold=[1,.862,.436];
const jacketTones=[[.39,.494,.384],[.235,.373,.51],[.64,.369,.183],[.556,.581,.534],[.274,.27,.345]];
const SKIN=3,CLOTH=4,HIDE=5,PLATE=6,EYE=7,TEETH=8,SCAR=9;
function buildGhoul(kind,color,near){
 const run=kind===1,big=kind===2,side=2*(color%2)-1;
 const skin=big?[.476,.518,.446]:run?[.636,.514,.427]:[[.56,.609,.512],[.603,.591,.498],[.627,.643,.528],[.532,.572,.537],[.571,.642,.587]][color];
 const flesh=mul(skin,.76),pale=mul(skin,1.1),rot=[.279,.213,.176],hair=color===3?[.238,.212,.181]:[.09,.09,.077];
 const jacket=big?[.291,.322,.315]:run?[.609,.168,.095]:jacketTones[color],dark=mul(jacket,.63),trouser=big?[.207,.249,.244]:color%2?[.227,.246,.278]:[.22,.246,.254];
 const bands=big?[.92,.551,.125]:run?[.886,.772,.643]:mul(jacket,1.4);
 const coatWidth=big?1.23:run?.9:1,armWidth=big?1.29:run?.883:1;
 let cuts=[],seed=61+color*57+kind*48;const R=()=>((seed=seed*16807%2147483647)/2147483647);
 if(ptr)throw Error('Finish foreground batch before binding characters');
 frame([0,0,0]);
 function joint(k){cuts.push([ptr/10,k])}
 // Elliptical sections run from chin to crown or proximal to distal joint.
 function sections(rows,col,id,n=near?12:7){
  let strips=[];
  for(let [h,rx,ry,yy=0,xx=0] of rows){
   let ring=[];for(let j=0;j<n;j++){
    let a=j*TAU/n;
    ring.push([xx+rx*sin(a),yy+ry*cos(a),h])
   }
   strips.push(ring)
  }
  let end=strips.length-1;
  for(let j=0;j<n;j++){
   let m=(j+1)%n;
   for(let i=0;i<end;i++){
    let a=strips[i],b=strips[i+1];
    face(a[m],a[j],b[j],b[m],col,id)
   }
   if(j&&j<n-1){face(strips[0][0],strips[0][j],strips[0][m],null,col,id);face(strips[end][0],strips[end][m],strips[end][j],null,col,id)}
  }
 }
 function gem(x,y,z,rx,ry,rz,c,id,n=near?9:5){
  sections([[-.99,.15],[-.52,.854],[.18,1],[.798,.64],[1,.14]].map(([h,r])=>[z+h*rz,r*rx,r*ry,y,x]),c,id,n)
 }
 function taper(a,b,r1,r2,c,id,n=near?6:4){
  let z=unit(sub(b,a)),u=unit(cross(abs(z[2])>.92?Y:Z,z)),v=cross(z,u),prev,past;
  for(let j=0;j<=n;j++){
   let angle=TAU*j/n,o=add(mul(u,cos(angle)),mul(v,sin(angle))),p=add(a,mul(o,r1)),q=add(b,mul(o,r2));
   if(j){face(prev,p,q,past,c,id);face(past,q,b,null,c,id)}
   prev=p;past=q
  }
 }
 function stitch(a,b,w,c,id=HIDE){rod(a,b,w,w*.55,c,.83,id)}
 // Slumped jacket, torn hems, harness and identity tags.
 joint(0);
 const C=coatWidth;
 sections([[-.112,.171*C,.127],[-.04,.197*C,.153],[.082,.181*C,.132],[.191,.172*C,.119],[.32,.225*C,.146],[.442,.242*C,.139],[.493,.18*C,.113],[.515,.091,.102]],jacket,CLOTH);
 sections([[-.013,.204*C,.157],[.039,.193*C,.149]],charcoal,HIDE);
 box(0,.158,.013,.083,.017,.051,steel,PLATE);
 sections([[.46,.153,.133],[.51,.13,.119],[.561,.129,.104,-.019]],dark,CLOTH);
 for(let s of [-1,1]){
  let a=.16*C*s;
  stitch([a,.095,.475],[.119*C*s,.145,.319],.057,charcoal);
  stitch([.119*C*s,.145,.319],[.123*C*s,.10,.047],.044,charcoal);
  stitch([a,-.085,.454],[.132*C*s,-.112,.02],.039,charcoal);
  if(near){
   box(.122*C*s,.14,.298,.058,.019,.053,steel,PLATE);
   box(.122*C*s,.153,.298,.041,.013,.032,charcoal,HIDE);
   box(s*.157*C,.102,.092,.082,.052,.102,dark,CLOTH);
   box(s*.157*C,.134,.112,.089,.017,.043,charcoal,HIDE);
   box(s*.157*C,.146,.101,.014,.011,.015,steel,PLATE);
   for(let i=0;i<5;i++){
    let tx=s*(i*.033+.012)*C,ty=.152-.05*(i/4)**2;
    face([tx-.029,ty,-.063],[tx+.034,ty,-.063],[tx+s*.023,ty+.021,-.111-R()*.106],null,i%2?dark:jacket,CLOTH)
   }
  }
 }
 if(big){
  box(0,.129,.284,.48,.138,.342,slate,PLATE,1.11);
  for(let i=0;i<4;i++)box(0,.201,.149+i*.074,.419,.04,.055,i===3?steel:charcoal,HIDE);
  for(let s of [-1,1])for(let j=0;j<2;j++){
   box(s*(.068+j*.112),.201,.132,.092,.126,.202,dark,HIDE);
   box(s*(.068+j*.112),.272,.196,.093,.023,.067,slate,HIDE);
   box(s*(.068+j*.112),.286,.169,.031,.015,.028,bands,PLATE)
  }
  box(0,.223,.402,.189,.012,.028,bands,PLATE);
  box(0,-.184,.282,.389,.169,.412,slate,HIDE);
 }else{
  for(let s of [-1,1]){
   face([.119*s,.102,.492],[.026*s,.158,.376],[.138*s,.139,.414],null,dark,CLOTH);
   stitch([.07*s,.116,.472],[.008*s,.159,.271],.013,run?ivory:orange,HIDE)
  }
  stitch([.011,.138,.441],[.011,.143,.059],.012,steel,PLATE);
  box(.013,.161,.233,.08,.01,.103,[.75,.782,.68],HIDE);
  box(.013,.169,.269,.078,.007,.024,run?scar:panelBlue,HIDE);
  box(-.006,.169,.224,.023,.007,.032,slate,HIDE);
  if(near)for(let j=0;j<3;j++)box(.029,.17,.238-j*.012,.026,.006,.004,steel,HIDE);
  for(let i=0;i<4;i++){
   let z=.228+i*.041;
   stitch([-.189,.097,z+.041],[-.06+i*.01,.156,z-.024],.013+(i%3)*.005,tissue,SCAR)
  }
  if(!run&&color%2===1){
   box(-.118,.16,.245,.094,.052,.151,slate,HIDE);box(-.15,.168,.354,.011,.01,.12,charcoal,HIDE);
   for(let i=0;i<5;i++)box(-.118,.19,.239+i*.01,.067,.012,.005,steel,PLATE);
   box(-.119,.193,.298,.044,.009,.016,orange,SCAR)
  }
  if(run){
   for(let s of [-1,1]){
    stitch([s*.026,.16,.339],[s*.202,.112,.421],.027,bands,CLOTH);
    for(let i=0;i<5;i++)taper([.17*s,-.079,.32+i*.036],[s*(.23+.17*R()),-.22,.412+i*.056],.043,.001,i%2?rot:ivory,TEETH)
   }
  }else if(color===1||color===3){
   box(0,-.165,.223,.293,.134,.364,dark,CLOTH);
   box(0,-.231,.157,.248,.084,.148,slate,HIDE)
  }
 }
 joint(3);
 sections([[-.028,.092,.087],[.033,.078,.086],[.118,.074,.081],[.177,.092,.097]],flesh,SKIN);
 for(let s of [-1,1])taper([.041*s,.075,0],[.061*s,.048,.14],.014,.008,pale,SKIN);
 // Angular cheek planes, separate recessed orbits and a hinged lower jaw.
 joint(1);
 sections([[-.115,.063,.064,-.011],[-.075,.086,.088,.012],[-.046,.11,.11,.013],[-.014,.13,.118,.005],[.022,.119,.113,-.001],[.056,.132,.134],[.11,.125,.132,-.006],[.151,.093,.111,-.018],[.171,.048,.064,-.016],[.177,.012,.021,-.009]],skin,SKIN,near?18:9);
 for(let s of [-1,1]){
  gem(s*.125,-.002,-.013,.024,.022,.046,flesh,SKIN);
  if(near)gem(s*.134,.015,-.015,.011,.007,.031,bruise,SCAR,6);
  gem(s*.057,.104,.024,.057,.025,.041,[.121,.052,.05],SCAR);
  taper([s*.022,.122,.044],[s*.104,.083,.073],.019,.018,flesh,SKIN);
  taper([s*.102,.087,.061],[s*.116,.039,.038],.016,.008,flesh,SKIN);
  gem(s*.053,.126,.023,.029,.015,.0135,[.69,.046,.005],EYE,near?11:5);
  gem(s*.052,.141,.022,.0114,.0065,.0101,[1,.549,.077],EYE,near?9:5);
  if(near){
   gem(s*.052,.148,.022,.0035,.002,.0065,charcoal,HIDE,5);
   gem(s*.048,.151,.026,.0027,.002,.0027,white,EYE,5);
   taper([s*.017,.129,.037],[s*.083,.115,.054],.01,.015,rot,SKIN);
   taper([s*.014,.129,.025],[s*.075,.131,.046],.006,.012,flesh,SKIN);
   taper([s*.04,.123,.011],[s*.087,.12,.003],.005,.005,rot,SCAR);
   for(let j=0;j<4;j++){
    let x=s*(.088+j*.007);
    taper([x,.097-j*.007,.017],[x+s*.013,.081-j*.007,.02+j*.005],.0022,.0008,rot,SCAR,4)
   }
   taper([s*.036,.121,.001],[s*.101,.087,.007],.006,.012,bruise,SCAR);
   gem(s*.086,.081,-.017,.039,.034,.025,pale,SKIN,7);
   taper([s*.113,.072,-.024],[s*.076,.091,-.078],.015,.007,rot,SKIN);
   taper([s*.07,.106,-.035],[s*.081,.091,-.062],.008,.007,bruise,SCAR);
   taper([s*.024,.132,-.027],[s*.057,.117,-.063],.007,.004,rot,SKIN)
  }
 }
 sections([[-.038,.024,.014,.142],[-.023,.031,.035,.142],[.004,.018,.024,.132],[.064,.021,.016,.12]],pale,SKIN,8);
 for(let s of [-1,1]){
  gem(.018*s,.155,-.031,.008,.009,.006,[.11,.07,.06],SCAR,5);
  taper([.051*s,.115,-.052],[.079*s,.09,-.09],.01,.006,tissue,SCAR);
 }
 gem(0,.093,-.095,.078,.026,.051,[.087,.025,.021],SCAR);
 taper([-.061,.118,-.059],[.058,.118,-.057],.013,.014,bruise,SCAR);
 for(let j=-4;j<=4;j++){
  if(!run&&j===side*3)continue;
  let x=.0138*j,y=.138-.014*(j/4)**2;
  taper([x,y,-.058],[x*.945,y+.004,-.071-.009*R()-(abs(j)===3?.009:0)],.008,.0055,ivory,TEETH,5)
 }
 if(near){
  let s=side;
  for(let [p,q] of [
   [[s*.013,.128,.113],[s*.044,.131,.089]],[[s*.044,.131,.089],[s*.038,.134,.073]],[[s*.038,.134,.073],[s*.055,.126,.055]],
   [[s*.044,.131,.089],[s*.073,.112,.092]],[[s*.073,.112,.092],[s*.084,.103,.077]],
   [[-s*.077,.11,.002],[-s*.069,.122,-.019]],[[-s*.069,.122,-.019],[-s*.077,.111,-.036]],
   [[s*.117,.062,.031],[s*.085,.097,.018]],[[s*.106,.078,.011],[s*.119,.063,-.02]]
  ])taper(p,q,.0035,.0017,tissue,SCAR,4);
  for(let j=0;j<7;j++){
   let x=(.051+R()*.042)*-side,y=.124-abs(x)*.29;
   gem(x,y,-.029-R()*.021,.007+R()*.006,.009,.009,bruise,SCAR,5)
  }
 }
 if(near){
  for(let s of [-1,1]){
   taper([s*.073,.098,-.066],[s*.05,.121,-.05],.005,.005,tissue,SCAR);
   taper([s*.06,.115,-.063],[s*.062,.106,-.111],.003,.002,rot,SCAR)
  }
 }
 if(big){
  sections([[.068,.16,.164,-.012],[.103,.164,.165,-.012],[.16,.144,.158,-.012],[.203,.091,.101,-.021],[.215,.03,.051]],slate,PLATE,14);
  sections([[.065,.163,.173,-.014],[.083,.169,.176,-.014]],charcoal,HIDE,14);
  box(0,.115,.067,.275,.136,.028,steel,PLATE);
  box(0,.159,.126,.087,.036,.065,charcoal,HIDE);box(0,.182,.126,.062,.024,.036,bands,EYE);
  if(near){
   for(let j=-2;j<=2;j++)box(j*.012,.196,.126,.003,.007,.036,charcoal,PLATE);
   for(let j=-4;j<=4;j++)gem(j*.027,.179,.068,.004,.008,.005,steel,PLATE,5)
  }
  for(let s of [-1,1]){box(s*.137,-.02,.024,.056,.135,.11,slate,HIDE);stitch([s*.133,.012,.02],[s*.065,.069,-.132],.023,charcoal)}
 }else if(color===2||run){
  for(let i=0;i<(near?21:8);i++){
   let x=randSigned(R)*.078,y=randSigned(R)*.08-.042,h=.17-.48*(x*x+y*y);
   taper([x,y,h-.026],[x+.025*side,y-.033,h+.039+R()*(run?.132:.044)],.018+.016*R(),.001,run&&i%3===0?tissue:hair,run?SCAR:HIDE,5)
  }
  for(let s of [-1,1])for(let i=0;i<3;i++)
   taper([s*.122,.02-i*.024,.077],[s*(.146+.014*i),-.002-i*.026,.104+i*.025],.013,.001,rot,SKIN)
 }else{
  sections([[.008,.126,.084,-.068],[.076,.144,.115,-.04],[.139,.134,.136,-.016],[.18,.092,.096,-.02],[.19,.028,.03,-.02]],hair,HIDE);
  for(let i=0;i<(near?24:8);i++){
   let a=i*2.399,c=cos(a),r=sin(a),h=.145-.046*max(0,c);
   taper([.107*r,.094*c-.028,h],[.135*r+.031*side,.127*c-.021,h+.018+R()*.074],.026,.001,hair,HIDE,5)
  }
  for(let j=-3;j<=3;j++)taper([j*.031,.083,.149],[j*.028+.032*side,.129-abs(j)*.009,.072+R()*.061],.024,.002,hair,HIDE)
 }
 joint(2);
 sections([[-.039,.031,.034,.055],[-.033,.061,.065,.045],[-.011,.078,.079,.035],[.014,.077,.08,.037]],flesh,SKIN);
 gem(0,.087,.01,.067,.039,.014,bruise,SCAR);
 for(let j=-3;j<=3;j++){
  let x=.015*j,y=.125-.012*(j/3)**2;
  taper([x,y,.007],[x,y+.005,.022+R()*.012],.008,.004,ivory,TEETH,5)
 }
 for(let s of [-1,1])taper([s*.067,.06,-.013],[s*.101,.007,.066],.018,.009,s===side?tissue:flesh,s===side?SCAR:SKIN);
 if(near)for(let j=0;j<4;j++)taper([-.053+j*.012,.113,.006],[-.046+j*.013,.108,-R()*.04],.004,.001,tissue,SCAR);
 for(let s of [-1,1]){
  let k=s<0?4:10,sw=armWidth;
  // Arms, torn sleeves and articulated claw silhouettes.
  joint(k);
  let sleeve=s===side?.195:.291;
  sections([[-.056,.052*sw,.054*sw],[.005,.105*sw,.108*sw],[.084,.101*sw,.102*sw],[sleeve,.073*sw,.076*sw]],jacket,CLOTH);
  sections([[.091,.105*sw,.105*sw],[.126,.103*sw,.102*sw]],bands,CLOTH);
  sections([[sleeve-.032,.066*sw,.067*sw],[.264,.073*sw,.071*sw],[.346,.054*sw,.054*sw]],skin,SKIN);
  if(big){
   gem(0,0,.036,.164,.161,.137,slate,PLATE);
   sections([[.054,.166,.163],[.076,.167,.159]],bands,PLATE)
  }
  if(near)for(let j=0;j<8;j++){
   let a=j*.785;
   face([.078*sw*cos(a),.078*sw*sin(a),sleeve-.012],[.078*sw*cos(a+.78),.078*sw*sin(a+.78),sleeve-.012],[.084*sw*cos(a+.44),.084*sw*sin(a+.44),sleeve+.08*R()],null,j%3?dark:jacket,CLOTH)
  }
  joint(k+1);
  sections([[-.038,.049*sw,.049*sw],[.036,.073*sw,.071*sw],[.112,.063*sw,.061*sw],[.259,.042*sw,.041*sw],[.303,.04*sw,.038*sw]],skin,SKIN);
  if(big||s!==side){
   sections([[.065,.074*sw,.073*sw],[.194,.062*sw,.059*sw],[.217,.061*sw,.057*sw]],big?slate:dark,big?PLATE:CLOTH);
   sections([[.195,.064*sw,.062*sw],[.221,.061*sw,.059*sw]],bands,CLOTH)
  }
  if(near&&s===side&&!big){
   for(let i=0;i<6;i++){
    let v=i*.014;
    taper([-.021,.062,.089+v],[.036,.058,.112+v],.004,.003,i%2?tissue:rot,SCAR,4)
   }
  }
  if(near)for(let i=0;i<4;i++){
   let a=i*1.57;
   taper([.067*sin(a),.067*cos(a),.059],[.041*sin(a+.52),.041*cos(a+.52),.252],.009,.003,(i===0)?tissue:flesh,i===0?SCAR:SKIN)
  }
  joint(k+2);
  sections([[-.032,.037,.04],[.025,.054,.037],[.084,.06,.026],[.106,.049,.02]],big?charcoal:flesh,big?HIDE:SKIN,8);
  for(let i=0;i<4;i++){
   let x=(i-1.5)*.028,z=.16-abs(i-1)*.008;
   let p=[x,.001,.084],q=[x*1.31,.019,z],u=[x*1.39,-.015,z+.042],v=[x*1.32,-.054,z+.042];
   taper(p,q,.016,.012,skin,SKIN,6);taper(q,u,.012,.009,flesh,SKIN,5);
   taper(u,v,.009,.002,rot,SCAR,5);
   if(near){gem(...q,.013,.013,.015,pale,SKIN,5);taper([u[0],u[1],u[2]+.006],[v[0],v[1]-.009,v[2]+.006],.006,.001,ivory,TEETH,4)}
  }
  taper([s*.032,0,.024],[s*.086,-.019,.071],.024,.016,skin,SKIN);
  taper([s*.086,-.019,.071],[s*.075,-.058,.111],.016,.009,flesh,SKIN);
  joint(k+3);
  sections([[-.049,.092,.094],[.061,.115,.112],[.258,.094,.098],[.416,.074,.086],[.454,.069,.064]],trouser,CLOTH);
  if(near||big){
   box(.093*s,0,.209,.051,.142,.169,dark,CLOTH);
   box(.117*s,0,.162,.014,.157,.068,trouser,CLOTH);
   sections([[.323,.092,.096],[.349,.092,.094]],charcoal,HIDE)
  }
  joint(k+4);
  sections([[-.052,.068,.071],[.044,.078,.081],[.128,.083,.093],[.285,.059,.061],[.407,.051,.056]],s===side&&!big?flesh:trouser,s===side&&!big?SKIN:CLOTH);
  if(big||s!==side)gem(0,-.055,.019,.089,.053,.102,slate,PLATE);
  else for(let j=0;j<3;j++)sections([[.083+j*.04,.089,.098],[.112+j*.04,.086,.095]],j===1?tissue:dark,j===1?SCAR:CLOTH,8);
  joint(k+5);
  sections([[-.103,.084,.156,.057],[-.068,.082,.155,.059],[-.016,.076,.128,.049],[.054,.068,.077],[.11,.068,.073]],charcoal,HIDE);
  sections([[-.108,.087,.161,.057],[-.081,.087,.16,.057]],steel,HIDE);
  if(near)for(let j=0;j<4;j++)stitch([-.045,.137-j*.021,.013+j*.014],[.046,.136-j*.021,.02+j*.014],.009,steel)
 }
 if(ptr>=batch.length)throw Error('Character mesh exceeded its allocation');
 const count=ptr/10,packed=new Float32Array(count*11);
 let cursor=0;
 for(let j=0;j<count;j++){
  if(cursor+1<cuts.length&&j>=cuts[cursor+1][0])cursor++;
  for(let a=0;a<10;a++)packed[j*11+a]=batch[j*10+a];
  packed[j*11+10]=cuts[cursor][1]
 }
 ptr=0;let va=gl.createVertexArray();gl.bindVertexArray(va);let vb=buffer(packed);
 attr(0,3,gl.FLOAT,false,44,0);attr(1,3,gl.FLOAT,false,44,12);attr(2,1,gl.FLOAT,false,44,36);
 attr(5,3,gl.FLOAT,false,44,24);attr(3,1,gl.FLOAT,false,44,40);
 return {va,vb,count}
}
function randSigned(f){return 2*f()-1}
function placeJoint(k,p,x,y,z){
 joints.set([x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,p[0],p[1],p[2],1],k*16)
}
function limb(k,p,q,axis,s,h){
 let delta=sub(q,p),z=unit(delta),y=unit(cross(z,axis)),x=cross(y,z);
 placeJoint(k,p,mul(x,s),mul(y,s),mul(delta,1/h))
}
const blend3=(a,b,u)=>add(a,mul(sub(b,a),u));
function poseGhoul(m,poster=false,forHit=false){
 let {kind,color,a,scale:s}=m,run=kind===1,big=kind===2;
 let now=poster?seconds:t,seed=color*1.79+(m.tick||0),w=m.walk;
 let move=poster?.25:clamp((m.dist-1.05)*2.8,.08,1),freq=run?3.44:2.27;
 let breathe=sin(now*freq+seed),f=sin(w),u=cos(w),sw=sin(w+.8);
 let fall=clamp((m.dead||0)*1.75),dead=fall*fall*(3-2*fall);
 let attack=m.atk>0?1-m.atk/.74:0,strike=attack?sin(PI*attack)**3:0;
 let recoil=clamp((m.hit||0)*9.5),side=(color%2?1:-1),ready=poster?.24:0;
 let wobble=(.035*sw*move+.014*breathe)*(big?.6:1),kick=recoil*(m.critical?.095:.041);
 let yaw=a+.056*f*move+dead*.28*side;
 let ax=mul([cos(yaw),-sin(yaw),0],s),by=mul([sin(yaw),cos(yaw),0],s);
 let ang=dead*1.592;
 let ay=add(mul(by,cos(ang)),mul(Z,s*sin(ang))),az=add(mul(by,-sin(ang)),mul(Z,s*cos(ang)));
 let o=[m.x,m.y,m.z+.011+dead*.168*s-(m.rise||0)*1.77*s];
 let pos=(x,y,z)=>add(o,add(mul(ax,x),add(mul(ay,y),mul(az,z))));
 let hip=.862-(run?.052:0)-(.044*abs(f)+.021*sin(w*2+1.7))*move-.026*strike-.067*sin(fall*PI);
 let crouch=(run?.239:big?.125:.119)+.011*breathe+.136*strike-.041*ready-kick;
 let h=hip+.456+.019*u*move-.061*strike-.036*(run?1:0)+.008*breathe;
 let pelvis=pos(wobble*.6,-.039,hip),shoulder=pos(wobble*1.3+side*kick,crouch,h);
 let head=pos(wobble*1.65+.012*side+side*kick,crouch+.104-.058*recoil,h+.201-.028*run+.019*breathe);
 let scale=big?1.09:run?.97:1,hitScale=scale*s;
 let chest=blend3(pelvis,shoulder,.68);
 if(!forHit){
  limb(0,pelvis,shoulder,ax,s,.455);
  limb(3,shoulder,head,ax,s,.183);
  let roll=wobble*3+(color-2)*.073+.067*sin(now*1.31+seed)+.28*side*kick*8;
  let pitch=(poster?-.029:.064)+.052*breathe-.154*strike+kick*4;
  let rx=add(mul(ax,cos(roll)),mul(az,sin(roll))),rz=add(mul(az,cos(roll)),mul(ax,-sin(roll)));
  let ry=add(mul(ay,cos(pitch)),mul(rz,sin(pitch)));rz=add(mul(rz,cos(pitch)),mul(ay,-sin(pitch)));
  rx=mul(rx,scale);ry=mul(ry,scale);rz=mul(rz,scale);
  placeJoint(1,head,rx,ry,rz);
  let jaw=.121+.009*sin(now*4+seed)+.026*strike+.01*run+.028*ready;
  let chin=add(head,add(mul(ry,.005),mul(rz,-jaw)));
  placeJoint(2,chin,rx,add(ry,mul(rz,-.075*strike)),rz)
 }
 let hits=forHit?[[head,.183*hitScale,true],[chest,(big?.291:.23)*s],[pelvis,.204*s]]:null;
 for(let d of [-1,1]){
  let k=d<0?4:10,pace=run?.45:big?.282:.319;
  let swing=d*f*move,step=poster?.103*d:swing*pace;
  let lift=max(0,d*u)*move*(run?.224:.141),drop=dead*d*.22;
  let heel=pos(d*(.141+.092*dead),step-.033+drop,.112+lift);
  let thigh=pos(wobble*.6+.104*d,-.044,hip-.014);
  let knee=pos(d*(.129+.028*sw+.107*dead),step*.51+.096+.62*lift,.43+.57*lift);
  let attackSide=poster?d===1:(d===side),raise=attackSide?.076:-.14;
  let deltoid=add(shoulder,add(mul(ax,d*(big?.26:run?.179:.207)),mul(az,.024*d*sw)));
  let thrust=strike*(attackSide?1:.65);
  let range=poster?(attackSide?.525:.23):run?.37-swing*.235:.394+.121*d*sw+.056*sin(now*2.1+d+seed);
  let elbow=pos(d*(big?.393:.324)+wobble,crouch+range*.41+.097*thrust,h-.232+raise*.7+.123*thrust+.062*swing+.022*breathe);
  let hand=pos(d*(.252+.078*sw+.08*move)+wobble,crouch+range+(.62-range)*thrust,h+(poster?-.123:-.106)+raise+.242*thrust+.114*swing+.039*sin(now*2.67+d));
  if(poster&&!attackSide){elbow=pos(d*.32,crouch+.052,h-.28);hand=pos(d*.37,crouch+.17,h-.54)}
  if(dead){elbow=blend3(elbow,pos(d*.384,.012,h-.174),dead);hand=blend3(hand,pos(d*.526,-.066,h-.41),dead)}
  if(forHit){
   hits.push([knee,.141*s],[blend3(knee,heel,.59),.132*s],[blend3(thigh,knee,.42),.132*s],[deltoid,(big?.157:.126)*s],[elbow,.099*s]);continue
  }
  limb(k,deltoid,elbow,ax,s,.325);limb(k+1,elbow,hand,ax,s,.29);
  let fingers=add(hand,add(mul(ay,.101+.037*strike),add(mul(ax,d*.016),mul(az,(-.101+.054*thrust+.025*breathe)))));
  limb(k+2,hand,fingers,ax,s,.142);
  limb(k+3,thigh,knee,ax,s,.426);limb(k+4,knee,heel,ax,s,.406);
  let toe=lift*1.23;
  placeJoint(k+5,heel,ax,add(mul(ay,cos(toe)),mul(az,-sin(toe))),add(mul(az,cos(toe)),mul(ay,sin(toe))))
 }
 return hits
}
function ghoul(m,poster=false){
 let near=poster||m.dist<16,variant=m.kind===2?0:m.kind===1?1:m.color;
 let key=m.kind*20+variant*2+Number(near);
 if(!rigs.has(key))rigs.set(key,buildGhoul(m.kind,variant,near));
 const r=rigs.get(key);
 poseGhoul(m,poster);
 gl.uniform1i(shader.mode,5);
 let wFlash=clamp((m.hit||0)*9.52);
 if(m.elite)wFlash=max(wFlash,.14+.09*sin(seconds*6));
 gl.uniform1f(shader.wound,wFlash);
 gl.uniformMatrix4fv(shader.bones,false,joints);
 gl.bindVertexArray(r.va);gl.drawArrays(gl.TRIANGLES,0,r.count);
 gl.bindVertexArray(dynVA);gl.bindBuffer(gl.ARRAY_BUFFER,dynamic)
}
function prewarmRigs(){
 for(let near of [false,true]){
  for(let c=0;c<5;c++){let k=c*2+Number(near);if(!rigs.has(k))rigs.set(k,buildGhoul(0,c,near))}
  let kr=20+2+Number(near);if(!rigs.has(kr))rigs.set(kr,buildGhoul(1,1,near));
  let kb=40+Number(near);if(!rigs.has(kb))rigs.set(kb,buildGhoul(2,0,near));
 }
 gl.bindVertexArray(dynVA);gl.bindBuffer(gl.ARRAY_BUFFER,dynamic)
}

