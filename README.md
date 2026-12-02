# منصة حجوزات نوفا — الإصدار 17
تشمل النسخة ملفات المصدر والصور والمخرجات المبنية. من مجلد المشروع استخدم Python 3 وNode.js 24:
```sh
python3 scripts/build-pages.py
python3 scripts/build-worker.py
node scripts/test-bookings.mjs
```
نقطة دخول الخادم هي dist/server/index.js. عند إعداد استضافة مستقلة، اربط قاعدة D1 باسم DB وطبّق ملفات SQL في drizzle بالترتيب. اضبط ADMIN_EMAIL لحساب الإدارة و VAPID_PRIVATE_JWK و VAPID_PUBLIC_KEY لإشعارات المتصفح في إعدادات المضيف. تعتمد لوحة الإدارة على هوية موثقة يوفرها مضيف Sites. يتطلب النقل لمضيف آخر إعداد مصادقة موثوقة مكافئة.
