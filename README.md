# Beyond — أنا كفاءة سعودية

موقع ثابت (HTML + CSS + JavaScript) بلا خادم وبلا قاعدة بيانات في النسخة الأولى. تُنشأ البطاقات وتُصدَّر داخل متصفح المستخدم، ولا تُرسل بياناته إلى أي جهة.

## الملفات
- `site/`: كل ما يُنشر (مجلد جاهز للرفع كما هو).
  - `app.js`: المنطق والترجمة ورسم البطاقات. مفاتيح التفعيل في أعلاه (`CONFIG.features`).
  - `fonts/`: خطوط وزارة الثقافة (المصمك، وعام الحرف اليدوية)، وهي مجانية للأفراد والجهات من منصة الوزارة، إضافة إلى IBM Plex للنص اللاتيني (رخصة OFL). كلها مستضافة داخل الموقع.
  - `vendor/qrcode.js`: مكتبة QR (رخصة MIT).
  - `_headers`: ترويسات الأمان وسياسة CSP لـ Cloudflare Pages.
- `supabase/schema.sql`: مخطط الدليل العام مع سياسات RLS. **غير منشور.**
- `qa/`: سكربت الاختبار الآلي (Playwright).

## النشر على beyond.thameralshehri.sa عبر Cloudflare Pages (مجاني)
لن يتأثر موقعك الأساسي، لأننا نضيف سجلًا جديدًا لنطاق فرعي فقط.

1. Cloudflare Dashboard ← Workers & Pages ← Create ← Pages ← **Upload assets**.
2. اسم المشروع: `beyond`. ارفع **محتوى** مجلد `site` (وليس المجلد نفسه) ← Deploy.
3. افتح المعاينة على `beyond.pages.dev` واختبرها.
4. داخل المشروع: Custom domains ← Set up a custom domain ← اكتب `beyond.thameralshehri.sa`.
5. لأن DNS عندك في Cloudflare، يُنشأ تلقائيًا سجل `CNAME beyond → beyond.pages.dev`. لا تعدّل أي سجل آخر.
6. انتظر حتى تصبح حالة النطاق Active وتصدر شهادة SSL (من دقائق إلى ساعة تقريبًا).
7. تحقق: افتح https://beyond.thameralshehri.sa، وأنشئ بطاقة، وفعّل QR، وامسحه بالجوال.
8. اختبر معاينة الرابط في [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/).

بديل اختياري: ربط مستودع GitHub بـ Pages للنشر التلقائي عند كل تعديل.

## تفعيل الدليل لاحقًا
بعد المراجعة النظامية فقط: أنشئ مشروع Supabase (يتوفر مستوى مجاني)، ثم نفّذ `schema.sql`، ثم اربط الواجهة، ثم غيّر `CONFIG.features.directory` إلى `true`.
