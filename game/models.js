// Dynamic geometry uses a local right / forward / up frame, in metres.
const batch=new Float32Array(4500000),X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
let ptr=0,O,A,B,D;
function frame(o,a=X,b=Y,d=Z){O=o;A=a;B=b;D=d}
function local(x,y,z){return [O[0]+A[0]*x+B[0]*y+D[0]*z,O[1]+A[1]*x+B[1]*y+D[1]*z,O[2]+A[2]*x+B[2]*y+D[2]*z]}
function vertex(p,n,c,e){
 batch[ptr++]=p[0];batch[ptr++]=p[1];batch[ptr++]=p[2];batch[ptr++]=n[0];batch[ptr++]=n[1];batch[ptr++]=n[2];batch[ptr++]=c[0];batch[ptr++]=c[1];batch[ptr++]=c[2];batch[ptr++]=e
}
function face(a,b,c,d,col,e=0){
 let n=unit(cross(sub(b,a),sub(c,a)));
 vertex(a,n,col,e);vertex(b,n,col,e);vertex(c,n,col,e);
 if(d){vertex(a,n,col,e);vertex(c,n,col,e);vertex(d,n,col,e)}
}
function prism(l,r,u,v,col,e=0,taper=1){
 let a=sub(u,v),b=add(u,v),p=sub(l,b),q=add(l,a),s=add(l,b),t=sub(l,a);
 a=mul(a,taper);b=mul(b,taper);
 let P=sub(r,b),Q=add(r,a),S=add(r,b),T=sub(r,a);
 face(p,t,s,q,col,e);face(P,Q,S,T,col,e);face(p,q,Q,P,col,e);face(q,s,S,Q,col,e);face(s,t,T,S,col,e);face(t,p,P,T,col,e)
}
function box(x,y,z,w,l,h,col,e=0,k=1){
 prism(local(x,y,z-h/2),local(x,y,z+h/2),mul(A,w/2),mul(B,l/2),col,e,k)
}
function rod(p,q,w,d,col,k=1,e=0){
 let v=unit(sub(q,p)),u=unit(cross(abs(dot(v,unit(A)))>.95?B:A,v));
 prism(p,q,mul(cross(v,u),w/2),mul(u,d/2),col,e,k)
}
function oval(x,y,z,w,l,h,col,e=0,n=8){
 let rings=[];
 for(let [a,r] of [[-.98,.36],[-.44,.94],[.38,1],[.93,.6]]){
  let ring=[];for(let i=0;i<n;i++)ring.push(local(x+w*r*cos(i*TAU/n),y+l*r*sin(i*TAU/n),z+h*a));rings.push(ring)
 }
 for(let i=0;i<n;i++){
  let j=(i+1)%n;for(let k=0;k<3;k++)face(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i],col,e);
  face(rings[0][j],rings[0][i],local(x,y,z-h),null,col,e);
  face(rings[3][i],rings[3][j],local(x,y,z+h),null,col,e)
 }
}
const black=[.065,.079,.096],steel=[.27,.32,.33],slate=[.146,.178,.19],orange=[1,.256,.054],cyan=[.29,1,.88],amber=[1,.69,.18],white=[.93,.936,.84],scar=[.36,.042,.04],red=[1,.055,.01],bone=[.68,.7,.52];
function shadow(x,y,z,r,s){
 let p=[x,y,z],last;
 for(let i=0;i<=12;i++){let a=i*TAU/12,v=[x+cos(a)*r,y+sin(a)*s,z];if(last)face(last,v,p,null,[.004,.009,.012],-.47);last=v}
}
function gun(){
 let shotgun=slot===1,dmr=slot===2,k=shotgun?1.18:dmr?1.08:1,s=sin(phase),c=cos(phase*2);
 let down=reload>0?sin(PI*reload/weapons[slot].load)*(shotgun?.55:1):0;
 let bash=typeof shove==='number'&&shove>0?sin(PI*clamp(shove/.28)):0;
 let a=k*recoil*.132-down*.55-bash*.18,tilt=down*.68+bash*.72;
 let f=[0,cos(a),sin(a)],u=[sin(tilt),-sin(a)*cos(tilt),cos(a)*cos(tilt)],r=cross(f,u);
 frame([lerp(.203,0,zoom)+s*.011*motion*(1-.78*zoom)+down*.08-bash*.15,.486-recoil*.056+bash*.19,lerp(-.229,-.108,zoom)-.007*c*motion*(1-.72*zoom)-.18*down+bash*.04+.0025*sin(t*2.3)],r,f,u);
 let paint=shotgun?[.482,.207,.103]:dmr?[.182,.242,.218]:[.242,.298,.32],glove=[.124,.147,.129];
 rod(local(.19,-.31,-.32),local(.016,-.095,-.159),.155,.146,[.256,.286,.223],.77);
 rod(local(.003,-.065,-.156),local(0,-.086,-.039),.112,.128,glove,.84);
 rod(local(-.29,-.16,-.295),local(-.067,.224,-.111),.143,.152,[.28,.311,.238],.74);
 box(-.065,.207,-.097,.124,.147,.108,glove);
 for(let i=0;i<4;i++)box(-.052,.159+i*.031,-.027,.051,.025,.076,black);
 box(-.089,.202,-.104,.087,.053,.092,slate);box(-.094,.203,-.056,.054,.034,.008,cyan,1);
 box(0,-.166,-.035,.109,.224,.122,black);
 box(0,-.222,-.016,.096,.121,.093,slate,0,.877);
 for(let j=0;j<6;j++)box(0,-.207-j*.012,.033,.075,.006,.008,black);
 box(0,-.06,-.01,.112,.286,.138,paint,0,.88);
 box(0,-.204,-.009,.115,.024,.124,slate,0,.875);
 box(0,-.197,.059,.095,.041,.021,black,0,.94);
 for(let j=0;j<4;j++)box(0,-.191+.022*j,.065,.077,.012,.012,steel);
 box(0,-.218,-.022,.074,.011,.041,black);
 for(let i=-1;i<=1;i++)box(.018*i,-.225,-.022,.012,.005,.016,i+1<3*weapons[slot].ammo/weapons[slot].cap?cyan:scar,1);
 box(0,.052,-.138,.082,.115,.194,black);
 box(0,.212,-.025,.084,.284,.099,slate);
 box(0,.408,.004,.046,.21,.047,black);box(0,.513,.004,.059,.087,.061,steel);
 if(dmr){
  box(0,.59,.004,.042,.25,.043,black);box(0,.735,.004,.052,.11,.052,slate);
  box(0,.02,.108,.056,.26,.056,black);box(0,.155,.108,.066,.042,.066,slate);
  box(0,-.112,.108,.062,.038,.062,slate);box(0,.178,.108,.044,.008,.044,cyan,.88);
  for(let j of [-.045,.075])box(0,j,.076,.038,.024,.048,steel);
 }
 if(shotgun){
  box(0,.405,-.052,.058,.286,.056,steel);box(0,.212-recoil*.077,-.051,.099,.174,.092,paint);
  for(let i=0;i<6;i++)box(0,.144+i*.022-recoil*.077,-.051,.106,.014,.1,black);
  box(0,.008,.056,.088,.21,.023,steel);
 }
 for(let i=0;i<13;i++)box(0,.092+i*.02,.032,.079,.014,.016,black);
 for(let k of [-1,1]){
  box(.054*k,-.054,.004,.012,.174,.049,slate);
  for(let j=0;j<6;j++)box(k*.061,-.119+.023*j,.008,.009,.012,.029,black);
  box(.054*k,.05,.006,.009,.042,.05,orange,.52);
  if(dmr){
   box(k*.036,.24,-.044,.014,.16,.016,steel);
  }else if(!shotgun){
  box(k*.043,-.062,.104,.013,.059,.084,black,0,.76);
  box(k*.04,-.093,.094,.01,.004,.014,amber,.94);
  box(k*.046,-.093,.131,.006,.007,.016,steel);
  }else{box(k*.045,-.05,.078,.018,.04,.047,black);box(k*.045,-.075,.099,.011,.005,.012,cyan,1)}
 }
 box(0,-.061,.068,.109,.091,.03,black);if(!shotgun&&!dmr)box(0,-.06,.146,.088,.054,.012,steel);
 box(0,.322,.061,.012,.022,.052,black);box(0,.311,.083,.009,.006,.009,dmr?cyan:orange,1);
 if(flash>.08){
  let tip=dmr?.78:.551;
  for(let j=0;j<6;j++)rod(local(0,tip,.005),local(rand(-.084,.084),rand(tip+.06,tip+.23),rand(-.08,.08)),.066,.066,j%2?amber:orange,.014,1);
  oval(0,tip+.02,.005,.064,.099,.068,[1,.96,.71],1);
 }
}
function supply(o){
 frame([o.x,o.y,o.z+.23+.054*sin(t*3)]);
 let color=o.med?cyan:amber;
 box(0,0,0,.72,.51,.387,slate);box(0,0,.206,.77,.55,.063,color,.78);
 for(let k of [-1,1]){
  box(k*.26,0,0,.046,.57,.452,black);
  box(0,k*.265,0,.242,.031,.063,color,1);
  box(0,k*.265,0,.073,.031,.211,color,1)
 }
 box(0,0,.72,.04,.04,.83,color,1)
}
function relay(o,final){
 frame([o.x,o.y,o.z]);
 if(!final){
  box(0,0,.5,.92,.87,1,slate);box(0,0,1.23,.767,.81,.52,black);
  box(0,0,1.54,.92,.95,.135,orange,1);
  for(let i of [-1,1]){box(0,i*.411,1.24,.59,.05,.311,cyan,.73);box(i*.394,0,1.2,.048,.66,.225,orange,1)}
  box(-.29,0,2.14,.081,.081,1.29,steel);box(-.29,0,2.84,.132,.132,.191,red,1)
 }
 let radius=final?12:(typeof inside==='function'&&inside(o.x,o.y)?1.55:3.8);
 for(let i=0;i<40;i++){
  let a=i*TAU/40,b=a+.122;
  rod(local(sin(a)*radius,cos(a)*radius,.093),local(sin(b)*radius,cos(b)*radius,.093),.145,.089,i%3?orange:white,1,1)
 }
 for(let i=0;i<4;i++){
  let a=i*PI/2+.78;box(cos(a)*radius,sin(a)*radius,.267,.165,.165,.56,orange,1)
 }
}
function rescue(o){
 let h=clamp((22-stand)/22);
 frame([o.x+6+h*22,o.y+2+h*10,3.8+h*41+sin(t*1.8)*.33],X,Y,Z);
 oval(0,0,0,1.61,3.75,1.41,slate);oval(0,-2.46,.14,1.365,1.52,1.118,[.129,.221,.262]);
 box(0,0,1.49,.28,.29,1.13,black);
 rod(local(0,1,0),local(0,9,1.12),1.67,1.41,steel,.21);
 box(0,8.7,1.68,.153,1.42,2.09,slate);box(0,8.63,2.81,.15,.28,.22,red,1);
 for(let k of [-1,1]){
  box(k*1.47,-.13,.26,.12,2.2,.81,black);
  box(k*1.45,-.04,-.35,.2,3,.28,orange,.51);
  box(k*1.1,0,-1.71,.18,6,.16,black);
  for(let i of [-1,1])box(k*1.1,i*1.32,-1.3,.14,.16,.99,slate);
  box(k*.77,-3.41,-.46,.32,.28,.26,white,1)
 }
 for(let i=0;i<4;i++){let a=t*24+PI*.5*i;rod(local(0,0,2.01),local(cos(a)*8.6,sin(a)*8.6,2.1),.34,.075,black)}
}
function terminal(o){
 frame([o.x,o.y,o.z]);
 let col=o.read?[0.18,0.52,0.48]:cyan;
 box(0,0,.46,.56,.44,.92,slate);box(0,0,.97,.64,.52,.12,black);
 box(0,0,1.28,.54,.09,.44,black);box(0,.05,1.28,.46,.02,.34,col,o.read?.45:1);
 box(0,-.05,1.28,.46,.02,.34,col,o.read?.45:1);
 if(!o.read)box(0,0,1.62+.05*sin(t*4),.04,.04,.38,cyan,1)
}
function tracer(a,b,col,w=.018){frame([0,0,0]);rod(a,b,w,w,col,1,1)}

