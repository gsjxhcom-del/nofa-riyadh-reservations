from pathlib import Path
import base64, json, mimetypes, re
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
assets={}
for file in sorted(dist.rglob('*')):
    if not file.is_file() or 'server' in file.relative_to(dist).parts or '.openai' in file.relative_to(dist).parts:
        continue
    path='/'+file.relative_to(dist).as_posix()
    mime=mimetypes.guess_type(path)[0] or 'application/octet-stream'
    if path.endswith('.mjs'): mime='text/javascript'
    if path.endswith('.webmanifest'): mime='application/manifest+json'
    assets[path]={'data':base64.b64encode(file.read_bytes()).decode(),'type':mime}
def inline(file):
    text=file.read_text()
    text=re.sub(r'^import .*?;\n','',text,flags=re.M)
    return re.sub(r'\bexport (?=const |function )','',text)
source='const ASSETS = '+json.dumps(assets,separators=(',',':'))+';\n'
source+=inline(dist/'nofa-services.mjs')+'\n'+inline(dist/'nofa-units.mjs')+'\n'+inline(dist/'nofa-pricing.mjs')+'\n'
source+=(root/'worker/api.mjs').read_text()
(dist/'server').mkdir(exist_ok=True)
(dist/'server/index.js').write_text(source)
