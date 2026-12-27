from pathlib import Path
p=Path(__file__).resolve().parent
out=p.parent/'outputs'/'雁鸣尸潮'
out.mkdir(exist_ok=True,parents=True)
read=lambda name:(p/name).read_text('utf8')
code='\n'.join(read(n+'.js') for n in ('engine','models','indoors','infected','game','ui'))
html=read('index.html').replace('%%META%%',read('meta.json')).replace('%%DATA%%',read('data.b64')).replace('%%CODE%%',code)
(out/'雁鸣尸潮.html').write_text(html,encoding='utf8')
print('Built',len(html))

