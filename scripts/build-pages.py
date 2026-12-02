from html import escape
from pathlib import Path

root = Path(__file__).resolve().parents[1]
pages = root / "pages"
dist = root / "dist"
layout = (pages / "layout.html").read_text()
site = "منتجع نوفا راديسون كوليكشن"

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
    body = (pages / f"{page}.html").read_text()
    html = layout.replace("{{title}}", escape(title)).replace("{{navigation}}", "\n        ".join(links))
    html = html.replace("{{content}}", body.rstrip())
    target = dist / directory / "index.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html)

admin_html = layout.replace("{{title}}", "إدارة الحجوزات | " + site).replace("{{navigation}}", "")
admin_html = admin_html.replace("{{content}}", (pages / "admin.html").read_text())
(dist / "admin").mkdir(exist_ok=True)
(dist / "admin" / "index.html").write_text(admin_html)
