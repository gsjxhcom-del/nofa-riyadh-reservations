from pathlib import Path
import shutil, subprocess, sys
from html import escape
root = Path(__file__).resolve().parents[1]
# Build public pages in a separate output, retaining legacy sources.
out = root / 'public-v18'
license_files = {p.relative_to(out):p.read_bytes() for p in out.glob('**/licenses/index.html')}
if out.exists():
    shutil.rmtree(out)
shutil.copytree(root / 'dist', out, ignore=shutil.ignore_patterns('admin','admin.mjs','server','sw.js','.openai'))
layout = (root/'pages/layout.html').read_text(encoding='utf-8')
routes = {'home':('', ''),'destination':('الوجهة','destination'),'units':('الوحدات والأسعار','units'),'activities':('الأنشطة','activities'),'sports':('الرياضة','sports'),'spa':('السبا','spa'),'events':('المناسبات','events'),'safari':('السفاري','safari'),'offers':('العروض','offers'),'booking':('طلب الحجز','booking'),'terms':('الشروط','terms'),'cancellation':('الإلغاء','cancellation'),'privacy':('الخصوصية','privacy')}
for page,(label,path) in routes.items():
    nav = ''.join(f'<li><a href="/{p}/">{escape(l)}</a></li>' for l,p in routes.values() if p and p not in ('terms','cancellation','privacy'))
    body = (root/'pages'/f'{page}.html').read_text(encoding='utf-8')
    html = layout.replace('{{title}}',escape((label+' | ' if label else '')+'منتجع نوفا راديسون كوليكشن — منصة مستقلة')).replace('{{navigation}}',nav).replace('{{content}}',body).replace('{{alternate}}','/en/'+(path+'/' if path else ''))
    target = out/path/'index.html'
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(html,encoding='utf-8')
(out/'_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n',encoding='utf-8')
for path, content in license_files.items():
    target=out/path
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_bytes(content)
print('Public static build:',out)

english = {'home':'Home','destination':'Destination','units':'Accommodation','activities':'Activities','sports':'Sports','spa':'Spa','events':'Events','safari':'Safari','offers':'Offers','booking':'Booking','terms':'Terms','cancellation':'Cancellation','privacy':'Privacy'}
enlayout=(root/'pages/en/layout.html').read_text(encoding='utf-8')
for page,(label,path) in routes.items():
    nav=''.join(f'<li><a href="/en/{p}/">{english[k]}</a></li>' for k,(l,p) in routes.items() if p and k not in ('terms','cancellation','privacy'))
    body=(root/'pages/en'/f'{page}.html').read_text(encoding='utf-8')
    target=out/'en'/path/'index.html'
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(enlayout.replace('{{title}}',english[page]+' | Nofa Riyadh, A Radisson Collection Resort').replace('{{navigation}}',nav).replace('{{content}}',body).replace('{{alternate}}','/'+(path+'/' if path else '')),encoding='utf-8')
