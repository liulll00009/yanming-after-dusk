"""Convert the original HNIT Blender film export to spatial batches for the WebGL game."""
from pathlib import Path
import json, numpy as np, cv2, gzip, base64
root=Path(__file__).resolve().parent
src=root.parent
w=json.loads((src/'film/world.json').read_text('utf8'))
d=json.loads((src/'site.json').read_text('utf8'))
z=np.load(src/'film/geo.npz')
# North runs along positive Y. Cells are centred on integer metres.
O=np.array([380,600]); W,H=800,1300
land=np.zeros((H,W),np.uint8)
def px(p):return np.rint(np.array(p)+O).astype(np.int32)
def polygon(p,c,a=land):cv2.fillPoly(a,[px(p)],c)
def box(x,y,rx,ry,c=5):cv2.rectangle(land,px((x-rx,y-ry)),px((x+rx,y+ry)),c,-1)
def circ(x,y,r,c=5):cv2.circle(land,px((x,y)),r,c,-1)
for k,c in [('site',1),('paving',2),('street',3),('green',1),('water',4)]:
 for tri in d[k]['tri']:polygon(tri,c)
for i,q in enumerate(d['bridges']):cv2.line(land,*px(q),2,6 if i in(0,2) else 2)
for k,n,b,p in d['build']:
 if k!=133:polygon(p,5)
box(1,-88,41,18);circ(1,-103,40);box(1,-68,9,4)
for x,y,s in [(0,-411,1),(-4,630,-1)]:
 box(x,y,16,1)
 for sign in (-1,1):
  box(x+sign*19,y+2*s,5,1)
  box(x+sign*(35 if s>0 else 37),y+s,4,4);box(x+sign*43,y,4,1)
box(-41,-414,3,2);circ(-1,47,8)
circ(0,-245,13,2);circ(-1,151,23,2);circ(0,-37,21,2)
for a in np.linspace(1.32*np.pi,1.68*np.pi,40):circ(20*np.cos(a),-245+20*np.sin(a),1)
# Cover missing building edges and barriers using the low section of the mesh.
mesh=z['campus'].reshape(-1,3,7)
def area(g):return np.linalg.norm(np.cross(g[:,1,:3]-g[:,0,:3],g[:,2,:3]-g[:,0,:3]),axis=1)*.5
p=mesh[:,:,:3];mat=mesh[:,0,6];s=area(mesh)
top=p[:,:,2].max(axis=1);bot=p[:,:,2].min(axis=1)
ob=(bot<1.35)&(top>1.78)&(s>.7)&(~np.isin(mat,[2,64,72,73,68,5,0]))
for t in px(p[ob,:,:2]):cv2.fillConvexPoly(land,t,5)
level=np.zeros_like(land)
for k in np.where((top<1.82)&(bot>.01)&(top-bot<.03)&(s>.15)&(~np.isin(mat,[2,64,72,73,68,0])))[0]:
 cv2.fillConvexPoly(level,px(p[k,:,:2]),int(top[k]*100))
for x,y,r in [(0,-245,13),(-1,151,23),(0,-37,21)]:cv2.circle(level,px([x,y]),r,43,-1)
# Soft ground shadows and contact occlusion.
walls=(land==5).astype('uint8')*255
shade=np.zeros_like(land)
for i in range(19):shade[i:,:W-i]=np.maximum(shade[i:,:W-i],walls[:H-i,i:])
# directional light comes from +X -Y
for name,matrices in w['trees'].items():
 for m in matrices:
  m=np.array(m);x,y=m[:2,3];r=np.linalg.norm(m[:3,0])
  if r>1.2:
   if 1<=land[tuple(px((x,y))[::-1])]<=3:circ(x,y,0,6)
   cv2.ellipse(shade,px((x-r*1.25,y+r*1.25)),(round(r*1.45),round(r)),135,0,360,210,-1)
shade=cv2.addWeighted(cv2.GaussianBlur(shade,(5,5),1),.65,cv2.GaussianBlur(walls,(11,11),2.8),.5,0)
data=bytearray(land.tobytes()+level.tobytes()+shade.tobytes())
preview=np.array([[10,12,15],[70,99,82],[149,152,145],[101,120,123],[25,60,93],[177,99,68],[36,75,54]],np.uint8)[land]
cv2.imwrite(str(root/'nav.png'),preview[::-1,:,::-1])
_,labels=cv2.connectedComponents(np.isin(land,[1,2,3]).astype('uint8'),connectivity=4)
for x,y in [(0,-441),(0,-245),(0,-46),(0,30),(-15,420),(0,-252),(0,-428)]:
 print(x,y,land[y+600,x+380],labels[y+600,x+380],level[y+600,x+380])
# Keep signs, structural elements and ground markings. Discard tiny bevels.
keep=(top>=-.8)&((s>.018)|((s>.00016)&np.isin(mat,[73,68]))|((s>.001)&(p[:,0,1]<-401)&(np.abs(p[:,0,0])<46))|np.isin(mat,[23,74,5,81]))
g=np.concatenate([mesh[keep]]+[z[k].reshape(-1,3,7) for k in ['water','swan0','swan1','swan2']])
q=g[:,:,:3]
cell=np.floor(q[:,:,:2].mean(axis=1)/40).astype(int)
ids=cell[:,0]+cell[:,1]*100+((np.ptp(q[:,:,:2],axis=1).max(axis=1)>54)*10000)
perm=np.argsort(ids,kind='stable')
_,first,counts=np.unique(ids[perm],return_index=True,return_counts=True)
meta={'chunks':[],'palette':[m[1] for m in w['mat']],'trees':[],'count':len(g)*3}
for i,n in zip(first,counts):
 pos=q[perm[i:i+n]].reshape(-1,3);a=pos.min(axis=0);b=pos.max(axis=0)
 meta['chunks'].append([int(i*3),int(n*3),*np.round((a+b)*.5,1).astype(float).tolist(),round(float(np.linalg.norm((b-a)*.5)),1)+.1])
def pack(g,offset,mul):
 v=g.reshape(-1,7)
 out=np.zeros((len(v),10),np.uint8)
 xyz=np.rint((v[:,:3]+offset)*mul)
 assert xyz.max()<65536 and xyz.min()>=0,(xyz.max(0),xyz.min(0))
 out[:,:6]=xyz.astype('<u2').view('u1')
 out[:,6:9]=np.rint(v[:,3:6]*127).astype('i1').view('u1')
 out[:,9]=v[:,6].astype('u1')
 data.extend(out.tobytes())
pack(g[perm],[380,600,20],[80,50,800])
start=len(g)*3
for name,matrices in w['trees'].items():
 inst=[]
 for m in matrices:
  m=np.array(m)
  inst.extend(np.round([*m[:3,3],np.linalg.norm(m[:3,0]),np.linalg.norm(m[:3,2]),np.arctan2(m[1,0],m[0,0])],3).tolist())
 model=z[name].reshape(-1,3,7)
 trunk=model[model[:,0,6]==25]
 model=model[model[:,0,6]!=25]
 lods=[]
 for step in [.17,.455]:
  v=model.copy()
  pos=v[:,:,:3].reshape(-1,3)
  _,ind=np.unique(np.rint(pos/step).astype('i2'),axis=0,return_inverse=True)
  ind=ind.ravel()
  new=np.array([np.bincount(ind,weights=col)/np.bincount(ind) for col in pos.T]).T
  v[:,:,:3]=new[ind].reshape(-1,3,3)
  face=ind.reshape(-1,3)
  _,ix=np.unique(np.sort(face,axis=1),axis=0,return_index=True)
  v=v[ix];v=v[area(v)>.00008]
  n=np.cross(v[:,1,:3]-v[:,0,:3],v[:,2,:3]-v[:,0,:3]);n/=np.linalg.norm(n,axis=1)[:,None]
  v[:,:,3:6]=n[:,None,:]
  v=np.concatenate((v,trunk if step<.3 else trunk[:36]))
  pack(v,[3,3,3],[8000]*3)
  lods.append([start,len(v)*3]);start+=len(v)*3
 meta['trees'].append([lods,inst])
print('faces',len(g),len(meta['chunks']),'tree lods',[(a[0][1]//3,a[1][1]//3) for a,b in meta['trees']])
(root/'meta.json').write_text(json.dumps(meta,separators=(',',':')),'utf8')
(root/'data.b64').write_bytes(base64.b64encode(gzip.compress(data,compresslevel=5)))
print('binary',len(data),'encoded',(root/'data.b64').stat().st_size)

