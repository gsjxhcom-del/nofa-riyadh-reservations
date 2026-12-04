from html import escape
import json, re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
pages = root / "pages"
dist = root / "dist"
layout = (pages / "layout.html").read_text()
site = "منتجع نوفا راديسون كوليكشن"
services_text = (dist / "nofa-services.mjs").read_text().strip()
services = {item["id"]: item for item in json.loads(services_text.removeprefix("export const services = ").removesuffix(";"))}

def with_service_prices(body):
    def price_label(match):
        service = services[match.group(1)]
        if service.get("priceUnit") == "per_person_hour":
            label = f'{service["price"]:,} ر.س للشخص / ساعة · 3:00 م – 10:00 م'
        elif service.get("freeAge") == 5:
            label = "الطفل بعمر خمس سنوات مجانًا · بقية الأسعار عند الطلب"
        else:
            label = "السعر عند الطلب"
        return f'<span class="service-rate">{escape(label)}</span> ' + match.group(0)
    return re.sub(r'<a\b[^>]*href="/booking/\?service=([a-z0-9-]+)"[^>]*>', price_label, body)

routes = {
    "home": ("", ""),
    "destination": ("الوجهة", "destination"),
    "units": ("الوحدات والأسعار", "units"),
    "activities": ("الأنشطة والترفيه", "activities"),
    "sports": ("الرياضات والألعاب", "sports"),
    "spa": ("السبا والعناية", "spa"),
    "events": ("المناسبات والأعمال", "events"),
    "safari": ("السفاري", "safari"),
    "offers": ("العروض الموسمية", "offers"),
    "booking": ("طلب الحجز", "booking"),
    "terms": ("شروط الحجز", "terms"),
    "cancellation": ("سياسة التعديل والإلغاء", "cancellation"),
}

for page, (label, directory) in routes.items():
    title = f"{label} | {site}" if label else f"{site} — طلبات الإقامة والفعاليات"
    links = []
    for key, (section, path) in routes.items():
        if not path or key in ('terms', 'cancellation'):
            continue
        current = ' aria-current="page"' if key == page else ""
        links.append(f'<li><a href="/{path}/"{current}>{escape(section)}</a></li>')
    body = with_service_prices((pages / f"{page}.html").read_text())
    html = layout.replace("{{title}}", escape(title)).replace("{{navigation}}", "\n        ".join(links))
    html = html.replace("{{content}}", body.rstrip())
    target = dist / directory / "index.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html)

admin_html = layout.replace("{{title}}", "إدارة الحجوزات | " + site).replace("{{navigation}}", "")
admin_html = admin_html.replace("{{content}}", (pages / "admin.html").read_text())
(dist / "admin").mkdir(exist_ok=True)
(dist / "admin" / "index.html").write_text(admin_html)
