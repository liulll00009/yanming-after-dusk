from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import shutil
p=Path(__file__).resolve().parent
out=p.parent/'outputs'/'雁鸣尸潮'
for a,b in [('README.txt','游戏说明.txt'),('newHome.jpg','游戏封面.jpg'),('faceShot.jpg','图书馆遭遇战.jpg'),('armorShot.jpg','书架区重甲感染者.jpg'),('runShot.jpg','教室疾行者.jpg'),('lib2FNew.jpg','图书馆二层.jpg'),('labFight.jpg','教学楼机房.jpg'),('aud1F.jpg','学术报告厅一层.jpg'),('aud2F.jpg','学术报告厅二层.jpg'),('dmrScope.jpg','精准步枪开镜.jpg'),('start.jpg','南门实机画面.jpg'),('run24.jpg','雁鸣湖实机画面.jpg')]:
 shutil.copyfile(p/a,out/b)
with ZipFile(out/'游戏源码.zip','w',ZIP_DEFLATED) as z:
 for n in ['index.html','engine.js','models.js','indoors.js','infected.js','game.js','ui.js','build.py','pack.py','meta.json','data.b64','README.txt']:
  z.write(p/n,'HNIT/game/'+n)
with ZipFile(out/'游戏源码.zip') as z:assert z.testzip() is None
for x in out.iterdir():print(x.name,x.stat().st_size)

