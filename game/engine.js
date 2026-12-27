'use strict';
const $=id=>document.getElementById(id),screen3=$('scene'),hud=$('hud'),g=hud.getContext('2d');
const {sin,cos,sqrt,hypot,min,max,abs,PI,atan2,floor,round,pow,exp,random}=Math,TAU=PI*2;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>lerp(a,b,random()),angle=a=>atan2(sin(a),cos(a));
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>mul(a,1/(hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
let gl,land,heightmap,shader,vao,skyP,verts,instances,dynamic,aspect,W,H,scaleF,eye,right,up,front,lens,seconds=0,t=0;
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in float id;
layout(location=3) in vec3 offset;
layout(location=4) in vec3 size;
layout(location=5) in vec3 tint;
uniform vec3 eye,right,front,up,colors[95];
uniform mat4 bones[16];
out vec3 localP;
uniform float lens,aspect;
uniform highp int mode;
out vec3 P,N,C;
flat out float mat;
void main(){
 P=pos;N=norm;mat=id;localP=pos;
 if(mode==5){
  mat4 joint=bones[int(offset.x)];
  P=(joint*vec4(pos,1.)).xyz;
  N=mat3(joint)*norm;
 }
 if(mode==0)P=P/vec3(80.,50.,800.)-vec3(380.,600.,20.);
 if(mode==1){
  P=P/8000.-3.;
  mat2 r=mat2(cos(size.z),sin(size.z),-sin(size.z),cos(size.z));
  P.xy=r*P.xy*size.x;P.z*=size.y;
  if(id==25.)P.z+=1.34*smoothstep(.02,1.4,P.z);
  else P.z=1.34+max(.32,P.z);
  P+=offset;N.xy=r*N.xy;
 }
 C=mode<2?colors[int(clamp(id,0.,94.))]:tint;
 vec3 v=P-eye;
 vec3 a=mode==3?P:vec3(dot(v,right),dot(v,front),dot(v,up));
 float f=mode==3?1.58:lens;
 gl_Position=vec4(a.x*f/aspect,a.z*f,a.y*1.00046-.112,a.y);
}`;
const common=`
precision highp float;
uniform vec3 eye,right,front,up,beacon;
uniform float lens,aspect,tm,lamp,burst,alarm;
uniform sampler2D rnd;
float noise(vec2 p){return texture(rnd,p/256.).r;}
float sat(float x){return clamp(x,0.,1.);}
const vec3 sun=vec3(.383,.88,.279);
vec3 air(vec3 d){
 float q=max(dot(d,sun),0.);
 return vec3(.475,.62,.625)+vec3(.47,.135,.045)*pow(q,8.)+vec3(.26,.16,.07)*pow(q,55.);
}
float grain(){return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}
`;
const FS=`#version 300 es
`+common+`
in vec3 P,N,C,localP;
uniform float wound,inRoom;
flat in float mat;
uniform highp int mode;
uniform sampler2D shadow,prints;
out vec4 frag;
void main(){
 vec3 delta=mode==3?P:P-eye;
 float d=length(delta);
 vec3 dir=delta/max(d,.01), n=normalize(N);
 float z=max(n.z,0.), face=max(0.,dot(n,-dir));
 float lit=max(dot(n,vec3(.57,-.48,.67)),0.);
 vec3 col=C;
 float dark=0.;
 if(mode==0){
  // Cut only the enclosed space and door openings from the original exterior.
  if(P.z>.25 && P.z<10.65){
   float x=abs(P.x-1.);
   if(x<35.08&&abs(P.y+88.)<15.08)discard;
   if(x<17.09&&P.y> -134.09&&P.y< -102.95&&P.z<6.)discard;
   if(x<3.61&&P.z<5.31&&((P.y< -69.3&&P.y> -73.25)||(P.y< -133.9&&P.y> -143.86)))discard;
   if(abs(P.x)<27.06&&abs(P.y-231.)<9.05&&P.z<9.53)discard;
   if(abs(P.x)<3.64&&abs(P.y-231.)<11.74&&P.z<4.44)discard;
   if(abs(P.x)<23.08&&abs(P.y-263.)<8.08&&P.z<9.15)discard;
   if(abs(P.x)<3.64&&P.y>253.2&&P.y<255.4&&P.z<4.15)discard;
   if(abs(P.x)>22.75&&abs(P.x)<24.5&&abs(P.y-263.)<3.64&&P.z<4.15)discard;
  }
  vec2 coords=P.xy+P.z*vec2(.81,.63);
  float grit=noise(coords*9.23)*.14+noise(coords*1.43)*.21+noise(coords*.21)*.22;
  float sh=texture(shadow,(P.xy+vec2(380.5,600.5))/vec2(800.,1300.)).r;
  dark=sh*(1.-smoothstep(.6,4.,P.z));
  col*=.68+grit;
  if(mat==69.||mat==70.||mat==3.||mat==2.||mat==72.)col*=vec3(.51,.67,.78);
  if(mat==71.||mat==20.||mat==38.||mat==48.){
   col*=vec3(.73,.79,.8)*(.8+grit*.51);
   if(z>.8&&mat!=71.){
    vec2 grid=abs(fract(P.xy*vec2(.65,.91))-.5)/max(fwidth(P.xy),vec2(.002));
    col*=.78+.22*smoothstep(.01,.77,min(grid.x,grid.y));
   }
  }
 }
 if(mode==1)col*=vec3(.6,.69,.72);
 vec3 tint=vec3(.29,.447,.52)*(.7+.3*z)+vec3(.43,.28,.185)*lit;
 vec3 c=col*tint*(1.-dark*.65);
 if(mode==0){
  if(mat==1.||mat==59.||mat==61.||mat==63.||mat==41.){
   float seed=noise(floor(vec2((P.x+P.y)*.32,P.z*.233))+.5);
   c=col*vec3(.23,.46,.58)+vec3(.035,.095,.128)*(.4+seed);
   if(seed>.833)c+=vec3(.99,.48,.18)*(.47+.39*seed);
   else c+=vec3(.096,.164,.18)*(1.-face);
  }
  if(mat==73.)c+=vec3(1.,.49,.105)*.8;
  if(mat==68.)c+=vec3(.75,.06,.015);
  if(mat==82.){
   vec2 p=P.xy*vec2(1.4,6.2);
   float w=noise(p+tm*.35)*.46+noise(p*.37-tm*.24)*.54;
   c=mix(vec3(.018,.115,.17),vec3(.38,.56,.57),pow(w,2.));
   c+=vec3(.95,.38,.074)*pow(sat(dot(dir.xy,sun.xy)),22.)*smoothstep(.47,.85,w);
  }
  if(P.z<2.&&z>.6&&mat!=69.&&mat!=70.){
   float spec=pow(max(dot(reflect(dir,n),sun),0.),14.);
   c+=vec3(.46,.185,.082)*spec*(.73+noise(P.xy*2.)*.57)*(1.-dark);
  }
 }
 if(mode==5){
  vec2 uv=localP.xy*vec2(1.,.77)+localP.z*vec2(.419,.91);
  float broad=noise(uv*19.+8.);
  float fleck=noise(uv*104.+broad*.67);
  float fine=noise(uv*289.);
  float wear=broad*.48+fleck*.37+fine*.15;
  float ratio=.69+.53*wear;
  vec3 lightDir=normalize(vec3(.42,-.3,.92));
  float key=max(0.,dot(n,lightDir));
  float edge=pow(1.-sat(face),3.);
  float sheen=pow(sat(dot(n,normalize(lightDir-dir))),26.);
  vec3 fill=vec3(.296,.378,.453)+vec3(.44,.359,.225)*key;
  if(mat==3.){
   col*=ratio;
   col=mix(col,col*vec3(.56,.29,.31),smoothstep(.56,.785,wear));
   col=mix(col,vec3(.22,.066,.052),smoothstep(.72,.83,fleck)*smoothstep(.49,.71,broad));
   fill+=vec3(.064,.038,.024);
   sheen*=.14;
  }else if(mat==4.||mat==5.){
   col*=.48+.91*wear;
   col=mix(col,vec3(.177,.041,.023),smoothstep(.636,.758,wear)*.91);
   col+=vec3(.12,.104,.083)*smoothstep(.81,.96,fine);
   sheen*=mat==5.?.15:.025;
  }else if(mat==6.){
   col*=ratio;col+=vec3(.131,.128,.117)*smoothstep(.733,.91,wear);sheen*=.39;
  }else{sheen*=.052;}
  c=col*fill+vec3(.27,.354,.438)*edge*.47+sheen;
  if(mat==8.)c+=col*.18;
  if(mat==9.)c*=vec3(1.08,.55,.56);
  if(mat==7.)c=C*(.57+.61*face);
  if(mat==9.&&abs(localP.x)<.12&&localP.y>.092){
   float halo=length((vec2(abs(localP.x),localP.z)-vec2(.052,.022))*vec2(29.,43.));
   c+=vec3(.395,.037,.003)*exp(-halo*halo)*(.91+.09*sin(tm*5.));
  }
  c+=wound*vec3(.53,.214,.122);
 }
 if(mode==4){
  bool lib=P.y<0.;
  bool aud=P.y>248.;
  if(mat>=10.)col=texture(prints,C.xy).rgb;
  vec3 work=lib?vec3(1.,.735,.494):aud?vec3(.96,.79,.57):vec3(.59,.878,.955);
  vec3 pos=P-vec3(lib?1.:0.,lib?-88.:aud?263.:231.,lib?1.8:aud?.45:.9);
  float lz=mod(pos.z+.07,4.35);
  vec2 q=mod(pos.xy+vec2(3.,2.65),vec2(6.,5.3))-vec2(3.,2.65);
  float pool=.88*exp(-dot(q,q)*.133);
  float grit=noise((P.xy+P.z*vec2(.86,.2))*16.);
  float border=smoothstep(.0,.45,lz);
  float lampPool=.29+pool*.27+.13*abs(n.z)+.09*face;
  if(mat==2.){
   vec2 grid=abs(fract(P.xy*.85)-.5)/max(fwidth(P.xy),vec2(.002));
   col*=.77+.23*smoothstep(.03,1.,min(grid.x,grid.y));
   col*=.89+.12*noise(P.xy*2.)+.08*grit;
  }else{
   col*=.91+.14*grit;
   if(col.r>col.g*1.22)col*=.86+.19*noise(vec2(P.x+P.y,P.z*14.));
   col*=.73+.27*max(border,abs(n.z));
  }
  c=col*(vec3(.103,.157,.183)+lampPool*work);
  float glow=exp(-pow(abs(mod(pos.x+6.,12.)-6.),2.)*.29);
  c+=vec3(.08,.029,.009)*glow*(.71+.29*sin(tm*3.3));
  if(mat==10.)c=col;
  else if(mat<2.)c=mix(c,col,mat);
 }
 if(mode==3){
  c=col*(vec3(.48,.62,.71)*(.69+.43*n.z)+vec3(.51,.31,.18)*max(dot(n,vec3(.68,.23,.68)),0.));
  vec2 metalUv=(P.xy+P.z*vec2(1.37,.517));
  c*=.88+.14*noise(metalUv*210.)+.11*noise(metalUv*34.);
  c+=.05*smoothstep(.84,.985,noise(metalUv*vec2(282.,28.)));
  c+=vec3(.08,.13,.15)*pow(1.-face,4.)+vec3(1.,.49,.18)*burst*max(0.,P.y-.22)*1.74;
 }
 if(mode!=3){
  float beam=smoothstep(.887,.989,dot(dir,front));
  float l=(lamp*(.046+.92*beam)*(.56+.44*face)+.036)/(1.+.022*d*d);
  if(mode==4)l*=.54;
  if(mode==5)l*=mat==7.?.08:.72;
  c+=col*(l*vec3(1.12,1.,.78)+burst*vec3(2.5,1.3,.39)/(1.+.09*d*d));
  float b=distance(P,beacon);
  c+=vec3(1.,.26,.046)*(.86+.2*sin(tm*5.))/(1.+.4*b*b);
  if(alarm>0.){
   vec3 r=P-vec3(4.,-246.,1.);
   c+=vec3(.72,.076,.022)*(mode==5?.28:1.)*alarm/(1.+dot(r,r)*.22);
  }
 }
 if(mode==2||mode==3){
  if(mat>=0.)c=mix(c,C,min(1.,mat));
  else {frag=vec4(C,-mat);return;}
 }
 if(mode!=3){
  float fog=1.-exp(-.006*d-.000038*d*d);
  float indoorMix=mode==4?1.:inRoom;
  vec3 indoorFog=P.y<0.?vec3(.048,.058,.064):P.y>248.?vec3(.052,.048,.058):vec3(.036,.064,.076);
  if(indoorMix>.01&&d<78.)fog*=mix(1.,.26+.74*smoothstep(24.,78.,d),indoorMix);
  c=mix(c,mix(air(dir),indoorFog,indoorMix),fog);
 }
 frag=vec4(max(vec3(.008,.018,.025),c)+(grain()-.5)*.025,1.);
}`;
const skyVS=`#version 300 es
out vec2 uv;
void main(){uv=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(uv,1.,1.);}`;
const skyFS=`#version 300 es
`+common+`
in vec2 uv;out vec4 frag;
void main(){
 vec3 d=normalize(front+(uv.x*aspect*right+uv.y*up)/lens);
 float h=max(d.z,.001),q=sat(dot(d,sun));
 vec2 p=d.xy/(h+.084)*3.+vec2(tm*.021,0.);
 float cloud=noise(p)*.54+noise(p*2.34)*.26+noise(p*5.2)*.13+noise(p*13.6)*.07;
 vec3 c=mix(air(d),vec3(.028,.077,.124),1.-exp(-3.9*h));
 c=mix(c,vec3(.09,.151,.192)+.16*cloud,smoothstep(.36,.78,cloud)*smoothstep(.0,.23,h)*.92);
 c+=vec3(1.,.41,.135)*pow(q,24.)*.59+vec3(1.,.77,.44)*(1.-smoothstep(.058,.062,length(d-sun)))*(.92-cloud*.62);
 frag=vec4(c+(grain()-.5)*.034,1.);
}`;
function program(v,f){
 const prog=gl.createProgram();
 for(let [type,source] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
  let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(prog,s)
 }
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 let o={prog};for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i++){let name=gl.getActiveUniform(prog,i).name;o[name.split('[')[0]]=gl.getUniformLocation(prog,name)}
 gl.useProgram(prog);gl.uniform1i(o.rnd,0);return o
}
function texture(i,w,h,a){
 gl.activeTexture(gl.TEXTURE0+i);let kind=gl.TEXTURE_2D;gl.bindTexture(kind,gl.createTexture());
 gl.texImage2D(kind,0,gl.R8,w,h,0,gl.RED,gl.UNSIGNED_BYTE,a);
 gl.texParameteri(kind,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(kind,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 if(i)for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(kind,p,gl.CLAMP_TO_EDGE)
}
function attr(i,n,type,norm,stride,off){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,type,norm,stride,off)}
function buffer(data){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b}
let treeTemp=new Float32Array(12000),treeVA,dynVA;
async function initGPU(){
 gl=screen3.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
 if(!gl)throw Error('需要 WebGL 2，请开启浏览器硬件加速后重试');
 const raw=atob($('geo').textContent.trim()),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 $('geo').remove();
 let ab=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const cells=1040000;
 land=new Uint8Array(ab,0,cells);heightmap=new Uint8Array(ab,cells,cells);
 texture(0,256,256,Uint8Array.from({length:65536},()=>floor(random()*256)));
 texture(1,800,1300,new Uint8Array(ab,cells*2,cells));
 skyP=program(skyVS,skyFS);shader=program(VS,FS);gl.uniform1i(shader.shadow,1);
 gl.uniform3fv(shader.colors,meta.palette.flat().map(x=>pow(x,.48)));
 verts=buffer(new Uint8Array(ab,3*cells));
 for(let i=0;i<2;i++){
  let v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,verts);
  attr(0,3,gl.UNSIGNED_SHORT,false,10,0);attr(1,3,gl.BYTE,true,10,6);attr(2,1,gl.UNSIGNED_BYTE,false,10,9);
  if(!i){vao=v;continue}
  treeVA=v;instances=buffer(treeTemp.byteLength);
  attr(3,3,gl.FLOAT,false,24,0);attr(4,3,gl.FLOAT,false,24,12);gl.vertexAttribDivisor(3,1);gl.vertexAttribDivisor(4,1)
 }
 dynVA=gl.createVertexArray();gl.bindVertexArray(dynVA);
 dynamic=buffer(batch.byteLength);
 attr(0,3,gl.FLOAT,false,40,0);attr(1,3,gl.FLOAT,false,40,12);attr(2,1,gl.FLOAT,false,40,36);attr(5,3,gl.FLOAT,false,40,24);
 gl.clearColor(.09,.15,.19,1);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 resize()
}
function resize(){
 W=innerWidth;H=innerHeight;aspect=W/H;let r=min(devicePixelRatio,1.5);
 hud.width=round(W*r);hud.height=round(H*r);g.setTransform(r,0,0,r,0,0);
 scaleF=clamp(min(W/1300,H/760),.72,1.55);
 let q=Number($('quality').value);
 let maxW=q>1?2560:1920,maxH=q>1?1440:1080;
 let k=min(r,maxW/W,maxH/H)*min(q,1);
 screen3.width=round(W*k);screen3.height=round(H*k);
 gl.viewport(0,0,screen3.width,screen3.height)
}
function view(p,yaw,pitch,f){
 eye=p;front=[sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),sin(pitch)];right=[cos(yaw),-sin(yaw),0];up=cross(right,front);lens=f
}
function project(p){
 let v=sub(p,eye),d=dot(front,v);
 return [W*.5+H*.5*lens*dot(right,v)/d,H*.5-H*.5*lens*dot(up,v)/d,d]
}
function visible(x,y,z,r,range){
 let a=x-eye[0],b=y-eye[1],c=z-eye[2],d=a*front[0]+b*front[1]+c*front[2];
 return d>-r&&d<range+r&&abs(a*right[0]+b*right[1])<(d*aspect/lens+r*sqrt(1+(aspect/lens)**2))&&abs(a*up[0]+b*up[1]+c*up[2])<(d/lens+r*1.55)
}
function uniform(p){
 gl.useProgram(p.prog);
 gl.uniform3fv(p.eye,eye);gl.uniform3fv(p.front,front);gl.uniform3fv(p.right,right);gl.uniform3fv(p.up,up);
 gl.uniform1f(p.lens,lens);gl.uniform1f(p.aspect,aspect);gl.uniform1f(p.tm,seconds)
}
function drawWorld(light,target){
 gl.bindVertexArray(null);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);uniform(skyP);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);uniform(shader);
 gl.uniform1f(shader.lamp,light);gl.uniform1f(shader.burst,flash);gl.uniform3fv(shader.beacon,target);
 gl.uniform1f(shader.inRoom,typeof inside==='function'&&inside(eye[0],eye[1])?1:0);
 gl.uniform1f(shader.alarm,state==='menu'?.78+.28*sin(seconds*4):0);
 gl.uniform1i(shader.mode,0);gl.bindVertexArray(vao);
 for(let [start,n,x,y,z,r] of meta.chunks)if(visible(x,y,z,r,224))gl.drawArrays(gl.TRIANGLES,start,n);
 gl.uniform1i(shader.mode,1);gl.bindVertexArray(treeVA);gl.bindBuffer(gl.ARRAY_BUFFER,instances);
 for(let [lod,inst] of meta.trees)for(let l=0;l<2;l++){
  let count=0;
  for(let j=0;j<inst.length;j+=6){
   let x=inst[j],y=inst[j+1],h=inst[j+4];
   if(((x-eye[0])**2+(y-eye[1])**2<34*34)!==(l===0)||!visible(x,y,h*1.7,h*2,190))continue;
   for(let k=0;k<6;k++)treeTemp[count++]=inst[j+k]
  }
  if(count){gl.bufferSubData(gl.ARRAY_BUFFER,0,treeTemp,0,count);gl.drawArraysInstanced(gl.TRIANGLES,...lod[l],count/6)}
 }
 gl.bindVertexArray(dynVA);gl.bindBuffer(gl.ARRAY_BUFFER,dynamic)
}
function flush(mode,alpha=false){
 if(!ptr)return;
 gl.uniform1i(shader.mode,mode);gl.bufferSubData(gl.ARRAY_BUFFER,0,batch,0,ptr);
 if(alpha){gl.enable(gl.BLEND);gl.depthMask(false)}
 gl.drawArrays(gl.TRIANGLES,0,ptr/10);ptr=0;
 if(alpha){gl.disable(gl.BLEND);gl.depthMask(true)}
}

