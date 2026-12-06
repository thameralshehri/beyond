/* Beyond — Saudi Talent Initiative. All card creation runs locally in the browser. */
{
'use strict';

/* ---------- Config & feature flags ---------- */
const CONFIG = {
  url: 'https://beyond.thameralshehri.sa',
  domain: 'beyond.thameralshehri.sa',
  founderUrl: 'https://thameralshehri.sa',
  email: 'mrthameralshehri@gmail.com',
  // Public features stay OFF until the legal classification and PDPL review are complete.
  features: { directory: false, supporters: false, publicCards: false, directoryDemo: true }
};

/* ---------- Storage (fail-safe) ---------- */
const store = {
  get(k, d, s) { try { const v = (s || localStorage).getItem('beyond:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v, s) { try { (s || localStorage).setItem('beyond:' + k, JSON.stringify(v)); } catch (e) {} },
  wipe() { for (const st of [localStorage, sessionStorage]) { try { Object.keys(st).filter(k => k.startsWith('beyond:')).forEach(k => st.removeItem(k)); } catch (e) {} } }
};
const SS = (() => { try { return sessionStorage; } catch (e) { return undefined; } })();

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isAr = s => /[؀-ۿ]/.test(String(s || ''));
const clean = (s, max) => String(s || '').replace(/[\u0000-\u0008\u000B-\u001F\u007F<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const pick = a => a[Math.floor(Math.random() * a.length)];
function toast(msg) { const t = $('#toast'); t.innerHTML = ''; const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; t.append(d); clearTimeout(toast.t); toast.t = setTimeout(() => d.remove(), 2600); }
async function copy(text, ta) {
  try { await navigator.clipboard.writeText(text); toast(t('copied')); }
  catch (e) { if (ta) { ta.focus(); ta.select(); } toast(t('copyManual')); }
}

/* ---------- Bilingual lists ---------- */
const L = (id, ar, en) => ({ id, ar, en });
const FIELDS = [
  L('it', 'تقنية المعلومات', 'Information Technology'), L('data', 'البيانات والذكاء الاصطناعي', 'Data & AI'),
  L('cyber', 'الأمن السيبراني', 'Cybersecurity'), L('hr', 'الموارد البشرية والاستقطاب', 'HR & Talent Acquisition'),
  L('fin', 'المالية والمحاسبة', 'Finance & Accounting'), L('eng', 'الهندسة', 'Engineering'),
  L('health', 'الصحة', 'Healthcare'), L('edu', 'التعليم والتدريب', 'Education & Training'),
  L('mkt', 'التسويق والاتصال', 'Marketing & Communications'), L('sales', 'المبيعات وتطوير الأعمال', 'Sales & Business Development'),
  L('law', 'القانون', 'Law'), L('scm', 'سلاسل الإمداد والخدمات اللوجستية', 'Supply Chain & Logistics'),
  L('energy', 'الطاقة والصناعة', 'Energy & Industry'), L('tour', 'السياحة والضيافة', 'Tourism & Hospitality'),
  L('design', 'التصميم والإبداع', 'Design & Creative'), L('ops', 'الإدارة والعمليات', 'Management & Operations'),
  L('consult', 'الاستشارات', 'Consulting'), L('ent', 'ريادة الأعمال', 'Entrepreneurship'),
  L('media', 'الإعلام وصناعة المحتوى', 'Media & Content'), L('gov', 'السياسات والقطاع غير الربحي', 'Policy & Non-profit')
];
const STAGES = [
  L('student', 'طالب', 'Student'), L('grad', 'حديث التخرج', 'Recent Graduate'), L('early', 'بداية المسار المهني', 'Early Career'),
  L('mid', 'خبرة متوسطة', 'Mid-level'), L('senior', 'مختص وخبير', 'Senior Specialist'), L('manager', 'مدير', 'Manager'),
  L('exec', 'قيادي تنفيذي', 'Executive Leader'), L('owner', 'صاحب عمل', 'Business Owner')
];
const CITIES = ['الرياض|Riyadh', 'جدة|Jeddah', 'مكة المكرمة|Makkah', 'المدينة المنورة|Madinah', 'الدمام|Dammam', 'الخبر|Khobar', 'الظهران|Dhahran', 'الأحساء|Al-Ahsa', 'الجبيل|Jubail', 'الطائف|Taif', 'أبها|Abha', 'خميس مشيط|Khamis Mushait', 'تبوك|Tabuk', 'بريدة|Buraydah', 'حائل|Hail', 'جازان|Jazan', 'نجران|Najran', 'الباحة|Al-Baha', 'ينبع|Yanbu', 'العلا|AlUla', 'الجوف|Al-Jouf', 'عرعر|Arar', 'عن بُعد|Remote']
  .map((s, i) => { const [ar, en] = s.split('|'); return L('c' + i, ar, en); });
const READY = [L('open', 'منفتح على الفرص', 'Open to opportunities'), L('seeking', 'أبحث عن فرصة', 'Looking for an opportunity'), L('busy', 'غير متاح حاليًا', 'Not available right now')];
const SKILLS = ['تحليل البيانات|Data Analysis', 'إدارة المشاريع|Project Management', 'القيادة|Leadership', 'التواصل|Communication', 'حل المشكلات|Problem Solving', 'التفكير النقدي|Critical Thinking', 'البرمجة|Programming', 'تصميم تجربة المستخدم|UX Design', 'التسويق الرقمي|Digital Marketing', 'المبيعات|Sales', 'التفاوض|Negotiation', 'التخطيط الاستراتيجي|Strategic Planning', 'خدمة العملاء|Customer Service', 'التحليل المالي|Financial Analysis', 'الاستقطاب|Talent Acquisition', 'التدريب|Training', 'كتابة المحتوى|Content Writing', 'الحوسبة السحابية|Cloud Computing', 'الأمن السيبراني|Cybersecurity', 'الذكاء الاصطناعي|AI', 'إدارة الفرق|Team Management', 'العرض والإلقاء|Presenting', 'البحث|Research', 'إدارة التغيير|Change Management']
  .map((s, i) => { const [ar, en] = s.split('|'); return L('s' + i, ar, en); });
const PROBLEMS = [
  L('chaos', 'تحويل الفوضى إلى أنظمة واضحة', 'Turning chaos into clear systems'), L('data', 'فهم البيانات واستخراج المعنى منها', 'Making sense of data'),
  L('new', 'بناء شيء جديد من الصفر', 'Building something new from scratch'), L('people', 'تطوير الناس والفرق', 'Growing people and teams'),
  L('cx', 'تحسين تجربة العملاء', 'Improving customer experience'), L('plan', 'رسم الخطط والرؤية', 'Shaping plans and vision'),
  L('fix', 'حل المشكلات العاجلة', 'Solving urgent problems'), L('quality', 'ضمان الدقة والجودة', 'Ensuring accuracy and quality'),
  L('connect', 'بناء الشراكات والعلاقات', 'Building partnerships'), L('ideas', 'ابتكار الأفكار والمحتوى', 'Creating ideas and content'),
  L('deliver', 'الإنجاز تحت الضغط', 'Delivering under pressure'), L('impact', 'صناعة أثر في المجتمع', 'Creating social impact')
];
const ARCH = {
  chaos: L('optimizer', 'مهندس التحسين', 'The Optimizer'), data: L('analyst', 'العقل التحليلي', 'The Analytical Mind'),
  new: L('pathfinder', 'رائد البدايات', 'The Pathfinder'), people: L('enabler', 'القائد المُمكِّن', 'The Enabling Leader'),
  cx: L('experience', 'صانع التجارب', 'The Experience Maker'), plan: L('strategist', 'المفكر الاستراتيجي', 'The Strategist'),
  fix: L('solver', 'صانع الحلول', 'The Solution Maker'), quality: L('guardian', 'حارس الجودة', 'The Quality Guardian'),
  connect: L('connector', 'باني العلاقات', 'The Connector'), ideas: L('creator', 'المبدع', 'The Creator'),
  deliver: L('achiever', 'صانع الإنجاز', 'The Achiever'), impact: L('impact', 'صانع الأثر', 'The Impact Maker')
};
const ARCH_ALL = Object.values(ARCH).concat([L('explorer', 'مستكشف المجهول', 'The Explorer'), L('storyteller', 'راوي البيانات', 'The Data Storyteller')]);
const WAYS = [
  L('share', 'مشاركة إنجازات الكفاءات', 'Sharing talent achievements'), L('mentor', 'تقديم الإرشاد المهني', 'Professional mentoring'),
  L('know', 'مشاركة المعرفة والخبرات', 'Sharing knowledge'), L('skills', 'دعم تطوير المهارات', 'Supporting skill growth'),
  L('opps', 'التعريف بالفرص المتاحة', 'Highlighting opportunities'), L('network', 'المساهمة في بناء العلاقات المهنية', 'Building professional networks'),
  L('grads', 'دعم حديثي التخرج', 'Supporting new graduates'), L('visible', 'تعزيز ظهور المواهب الوطنية', 'Raising talent visibility')
];
const byId = (list, id) => list.find(x => x.id === id);

/* ---------- i18n ---------- */
const T = {
ar: {
  dir: 'rtl', other: 'English', navStart: 'شارك', navDir: 'الدليل', navSup: 'الداعمون', navAbout: 'عن Beyond', navManage: 'بطاقتي',
  heroTitle: 'الكفاءة السعودية تستحق أن تُكتشف.', heroEn: 'Saudi Talent Deserves to Be Discovered.',
  heroLead: 'بطاقة مهنية تليق بك، تصنعها في دقيقتين وتشاركها على LinkedIn. مجانًا، ودون حساب، وبياناتك لا تغادر جهازك.',
  heroCta: 'أنشئ بطاقتك الآن', heroCta2: 'كيف تعمل؟', samples: 'أمثلة تجريبية بأسماء افتراضية — ليست لأشخاص حقيقيين',
  doorsTitle: 'اختر طريقتك في المشاركة', doorsSub: 'ثلاثة مسارات، وكل مسار يصنع بطاقة مختلفة.',
  tTalent: 'أنا كفاءة سعودية', tTalentD: 'لكل سعودي وسعودية، من الطالب إلى القيادي. عبّر عن قدراتك وطموحك.',
  tSupport: 'أنا أدعم الكفاءات السعودية', tSupportD: 'للقيادات وأصحاب الأعمال وكل من يؤمن بالمواهب الوطنية.',
  tDiscover: 'أنا أبحث عن الكفاءات السعودية', tDiscoverD: 'لمختصي الاستقطاب والموارد البشرية ومديري التوظيف.',
  go: 'ابدأ', howTitle: 'من الفكرة إلى منشورك في دقيقتين',
  how: [['أجب عن أسئلة قصيرة', 'أسئلة بسيطة مع أمثلة تساعدك على وصف ما تجيده.'], ['اكتشف هويتك المهنية', 'نقترح لك هوية مهنية من اختياراتك، وتستطيع تغييرها.'], ['اختر تصميمك', 'ثلاثة اتجاهات بصرية بالعربية أو الإنجليزية أو باللغتين.'], ['حمّل وشارك', 'نزّل الصورة، وانسخ نص المنشور، وافتح LinkedIn.']],
  promiseTitle: 'خصوصيتك قبل كل شيء',
  promise: ['تُصنع بطاقتك داخل جهازك، ولا تُرسل إلى أي خادم.', 'لا حساب، ولا رقم جوال، ولا هوية وطنية.', 'أي ظهور عام لاحقًا يكون بموافقتك فقط.'],
  storyTitle: 'القصة وراء Beyond', storyShort: 'انطلقت Beyond من اهتمام ثامر الشهري بالموارد البشرية والاستقطاب، وبسؤال بسيط: كيف نجعل الكفاءات السعودية أكثر ظهورًا، ونجعل اكتشافها أسهل؟',
  readMore: 'اقرأ القصة', independent: 'مبادرة مستقلة وغير حكومية، ولا تدّعي أي شراكة أو اعتماد من جهة رسمية.',
  byFounder: 'فكرة ثامر الشهري', founderSite: 'موقع المؤسس',
  privacy: 'سياسة الخصوصية', terms: 'شروط الاستخدام', report: 'الإبلاغ عن إساءة', manage: 'إدارة بطاقتي',
  chooseTitle: 'كيف تريد أن تشارك اليوم؟', chooseSub: 'تستطيع إنشاء أكثر من بطاقة. ابدأ بالمسار الأقرب إليك.',
  next: 'التالي', back: 'السابق', finish: 'اعرض بطاقتي', step: 'الخطوة', of: 'من', optional: 'اختياري', required: 'مطلوب',
  livePreview: 'معاينة مباشرة', localOnly: 'تُرسم على جهازك فقط',
  // talent steps
  s1: 'لنبدأ بك', s1q: 'الاسم الذي تريد أن يعرفك به الناس مهنيًا.', name: 'الاسم المهني', namePh: 'مثال: نورة العبدالله',
  photo: 'الصورة الشخصية', photoHint: 'اختيارية. تُعالج داخل جهازك ولا تُرفع إلى أي خادم.', photoBtn: 'اختر صورة', photoRm: 'إزالة الصورة',
  s2: 'أين تصنع أثرك؟', s2q: 'مجالك ومسماك ومرحلتك المهنية.', field: 'المجال', fieldOther: 'مجال آخر', fieldOtherPh: 'اكتب مجالك',
  title: 'المسمى الحالي أو المستهدف', titlePh: 'مثال: محللة بيانات، طالب هندسة برمجيات، مدير موارد بشرية', stage: 'المرحلة المهنية', city: 'المدينة', cityNone: 'لا أريد إظهار المدينة',
  s3: 'ما الذي تجيده؟', s3q: 'اختر حتى خمس مهارات تستخدمها باستمرار، وأضف مهارتك الخاصة.', skills: 'أبرز المهارات', addSkill: 'أضف مهارة', addSkillPh: 'مثال: Power BI',
  problems: 'ما نوع المشكلات التي تستمتع بحلها؟', problemsHint: 'اختر حتى ثلاثة. سنقترح لك هوية مهنية منها.',
  s4: 'ماذا تستطيع أن تقدم لسوق العمل السعودي؟', s4q: 'اكتب جملة صادقة تصف القيمة التي تضيفها. استعن بالاقتراح ثم عدّله بكلماتك.',
  value: 'القيمة التي أقدمها', suggest: 'اقترح صياغة من إجاباتي', valuePh: 'مثال: أحوّل البيانات المعقدة إلى قرارات واضحة تساعد الفرق على التقدم بثقة.',
  helpers: ['ما المهارة التي يطلبك الناس من أجلها؟', 'ما المشكلة التي تحلها أسرع من غيرك؟', 'كيف تصف أسلوبك في العمل بكلمتين؟'],
  ach: 'أبرز إنجاز أو مشروع', achPh: 'مثال: قدت مشروع تخرج لأتمتة جدولة المختبرات', amb: 'الطموح المهني: أين تريد أن تصنع أثرًا؟', ambPh: 'مثال: أن أسهم في بناء منتجات رقمية سعودية عالمية',
  noFab: 'اكتب ما يمثلك فعلًا، ولا تضف أرقامًا أو إنجازات غير دقيقة.',
  s5: 'هويتك المهنية', s5q: 'اقترحنا هوية بناءً على اختياراتك. اختر ما يمثلك أكثر.', archNote: 'هوية تعبيرية للبطاقة فقط، وليست اختبارًا نفسيًا أو تقييمًا للكفاءة، ولا تُستخدم في ترتيب أو تقييم أحد.',
  suggested: 'مقترحة لك', ready: 'حالة الاستعداد للفرص', readyNone: 'لا أريد إظهارها', linkedin: 'رابط LinkedIn', linkedinHint: 'اختياري الآن، ومطلوب عند الانضمام إلى الدليل لاحقًا.',
  declare: 'أقرّ بأنني مواطن سعودي، وأن المعلومات في بطاقتي صحيحة وتمثلني.',
  // support
  sp1: 'من يدعم؟', sp1q: 'اسمك كما تريد أن يظهر في بطاقة الدعم.', titleOpt: 'المسمى المهني', fieldOpt: 'المجال المهني', none: 'بدون',
  sp2: 'كيف ستدعم الكفاءات؟', sp2q: 'اختر طريقة أو أكثر (حتى أربع). بطاقة الدعم لا تعني أي التزام بتوظيف أو تقديم خدمة.',
  sp3: 'رسالتك', sp3q: 'اختر رسالة جاهزة أو اكتب رسالتك الخاصة.', msg: 'رسالة الدعم', own: 'سأكتب رسالتي',
  supportMsgs: ['أؤمن بأن الكفاءات السعودية قادرة على المنافسة عالميًا، ويسعدني أن أسهم في إبرازها.', 'كل كفاءة سعودية تستحق فرصة لتُرى. وسأشارك ما أعرف لنرى المزيد منها.', 'دعم حديثي التخرج استثمار في مستقبلنا المهني، وأنا جزء من هذا الاستثمار.', 'رأيت بنفسي ما تصنعه المواهب الوطنية حين تُمنح الثقة، ولهذا أدعمها.'],
  // discover
  dc1: 'عرّفنا بك', dc1q: 'بطاقة الاكتشاف تُظهر اهتمامك بالمواهب، ولا تعني وجود شواغر فعلية ما لم تذكر ذلك.',
  dc2: 'أين تبحث عن المواهب؟', dc2q: 'اختر المجالات التي تهتم باكتشاف المواهب فيها (حتى خمسة).',
  dc3: 'رسالتك المهنية', discoverMsgs: ['أبحث عن الكفاءات السعودية التي تصنع الفرق، ويسعدني التواصل معها.', 'المواهب الوطنية أولويتي في كل فريق أبنيه.', 'إن كنت كفاءة سعودية في أحد هذه المجالات، أنشئ بطاقتك ودعني أكتشفك.'],
  // result
  resTitle: 'بطاقتك جاهزة', resSub: 'اختر التصميم واللغة والمقاس، ثم حمّل البطاقة وشاركها.',
  design: 'التصميم', cardLang: 'لغة البطاقة', size: 'المقاس', lAr: 'عربية', lEn: 'إنجليزية', lBi: 'ثنائية اللغة', sq: 'مربع 1080×1080', pt: 'عمودي 1080×1350',
  themes: { najd: 'نجدي', ivory: 'عاجي', night: 'ليلي' }, qr: 'أضف رمز QR يقود إلى موقع المبادرة', hd: 'دقة مضاعفة (2160px)',
  download: 'حمّل الصورة', edit: 'عدّل البيانات', shareTitle: 'نص مقترح للمنشور', another: 'نص آخر', copyText: 'انسخ النص', openLi: 'افتح LinkedIn', shareInit: 'شارك رابط المبادرة',
  shareSteps: 'خطوات المشاركة: ١) حمّل الصورة ٢) انسخ النص ٣) افتح LinkedIn وأنشئ منشورًا وأرفق الصورة.',
  publishOff: 'نشر البطاقة في الدليل العام سيتاح بعد استكمال المراجعة النظامية. بطاقتك الآن خاصة بك وحدك.',
  saveHint: 'إن لم يبدأ التنزيل تلقائيًا، اضغط مطولًا على الصورة (أو انقر بالزر الأيمن) واختر «حفظ الصورة».', close: 'إغلاق',
  afterTalent: 'ادعُ من يؤمن بالمواهب الوطنية لدعم ظهورها', afterSupport: 'أنشئ بطاقة كفاءتك، أو اكتشف الكفاءات', afterDiscover: 'تصفّح دليل الكفاءات عند تفعيله',
  nextTitle: 'أكمل الحلقة', copied: 'تم النسخ', copyManual: 'حدد النص وانسخه يدويًا', downloaded: 'جارٍ التنزيل',
  // validation
  eName: 'اكتب اسمك (حرفان على الأقل).', eTitle: 'اكتب مسماك المهني.', eStage: 'اختر مرحلتك المهنية.', eField: 'اختر مجالك.', eSkills: 'اختر مهارة واحدة على الأقل.',
  eValue: 'اكتب جملة القيمة (15 حرفًا على الأقل).', eDeclare: 'الإقرار مطلوب لإنشاء بطاقة كفاءة سعودية.', eLi: 'أدخل رابط ملف LinkedIn صحيحًا يبدأ بـ linkedin.com/in/', eWays: 'اختر طريقة دعم واحدة على الأقل.',
  eMsg: 'اختر رسالة أو اكتب رسالتك.', eInterests: 'اختر مجالًا واحدًا على الأقل.', ePhoto: 'الملف ليس صورة مدعومة أو حجمه أكبر من 15 ميجابايت.', eMax: 'وصلت إلى الحد الأقصى.',
  // directory
  dirTitle: 'دليل الكفاءات السعودية', dirSub: 'دليل مهني اختياري يتيح اكتشاف الكفاءات والوصول إليها مباشرة عبر LinkedIn. لا سير ذاتية، ولا طلبات توظيف، ولا تقييمات.',
  dirOff: 'الدليل جاهز تقنيًا، لكنه غير مفعّل للعامة حتى تكتمل مراجعة التصنيف النظامي ومتطلبات نظام حماية البيانات الشخصية. لن يُنشر أي شخص فيه إلا بموافقته الصريحة.',
  dirDemoBtn: 'اعرض معاينة ببيانات تجريبية', demoBanner: 'معاينة ببيانات تجريبية: هذه الملفات وهمية، وليست لأشخاص حقيقيين.',
  q: 'ابحث بالاسم أو المهارة أو المسمى، بالعربية أو الإنجليزية', all: 'الكل', exp: 'مستوى الخبرة', results: 'نتيجة', noRes: 'لا توجد نتائج مطابقة. جرّب كلمات أخرى أو أزل بعض الفلاتر.',
  liOpen: 'افتح ملف LinkedIn', liDemo: 'رابط LinkedIn (معطّل في المعاينة)', sortNote: 'النتائج مرتبة حسب الصلة بالبحث، مع تدوير عادل للملفات المتقاربة. لا ترتيب حسب الشعبية.',
  supTitle: 'داعمو الكفاءات السعودية', supSub: 'رسائل دعم من أشخاص اختاروا الظهور بموافقة مستقلة. الظهور هنا لا يعني شراكة أو رعاية أو التزامًا بالتوظيف.',
  supOff: 'هذا القسم غير مفعّل بعد. عند تفعيله سيظهر فيه فقط من أنشأ بطاقة دعم ووافق صراحة على النشر.',
  // manage & report
  manTitle: 'إدارة بطاقتي', manBody: 'في النسخة الحالية لا تُحفظ بطاقتك على أي خادم، فلا يوجد ما يُدار أو يُحذف لدينا. مسودتك محفوظة مؤقتًا في هذا المتصفح فقط، وتُمحى عند إغلاق التبويب.',
  manFuture: 'عند تفعيل البطاقات العامة ستتمكن من تعديل بطاقتك وإخفائها وحذفها عبر رابط آمن يصل إلى بريدك، دون كلمة مرور.',
  wipe: 'احذف كل بيانات Beyond من هذا المتصفح', wiped: 'تم حذف بياناتك من هذا المتصفح.',
  offsite: 'تنبيه: حذف البطاقة من Beyond لا يحذف الصور التي سبق نشرها أو مشاركتها خارج الموقع، مثل منشوراتك في LinkedIn.',
  repTitle: 'الإبلاغ عن إساءة أو انتحال', repSub: 'إن رأيت بطاقة تنتحل شخصية أحد، أو تحتوي على محتوى مسيء أو مضلل، أبلغنا وسنراجعها.',
  repType: 'نوع البلاغ', repTypes: ['انتحال شخصية', 'محتوى مسيء', 'معلومات مضللة', 'طلب حذف بياناتي', 'أخرى'], repLink: 'رابط البطاقة أو وصفها', repDetails: 'التفاصيل',
  repSend: 'جهّز رسالة البلاغ', repMail: 'سيُفتح تطبيق البريد برسالة جاهزة إلى:', repNote: 'لا نطلب أي بيانات شخصية غير ضرورية لمعالجة البلاغ.',

  l0: 'بأي لغة تريد بطاقتك؟', l0q: 'اختر لغة البطاقة أولًا ليُصمَّم كل شيء على مقاسها. تستطيع تغييرها لاحقًا.',
  langs: [['ar', 'عربية', 'تصميم عربي كامل من اليمين إلى اليسار'], ['en', 'English', 'تصميم إنجليزي كامل، وتُترجم الخيارات الجاهزة تلقائيًا'], ['bi', 'ثنائية اللغة', 'العربية أولًا، مع اسمك ومسماك بالإنجليزية']],
  nameEn: 'الاسم بالإنجليزية', titleEnL: 'المسمى بالإنجليزية', nameEnPh: 'Noura Alabdullah', titleEnPh: 'Data Analyst',
  shareHead: 'انشر بطاقتك على LinkedIn', shareSub: 'ضغطة واحدة تجهّز كل شيء.', shareGo: 'انشر على LinkedIn',
  flow: ['حفظ صورة البطاقة على جهازك', 'نسخ نص المنشور', 'فتح LinkedIn: الصق النص وأرفق الصورة'], flowDone: 'تم. في LinkedIn الصق النص (Ctrl+V أو ضغطة مطولة)، ثم أرفق الصورة من التنزيلات.',
  editText: 'عدّل نص المنشور', styles: ['قصة', 'هوية', 'همة'], finishBtn: 'أتممت مشاركتي', saveOnly: 'حفظ الصورة فقط',
  doneHi: 'شكرًا', quoteBy: 'صاحب السمو الملكي الأمير محمد بن سلمان، ولي العهد', quoteSrc: 'مبادرة مستقبل الاستثمار، الرياض 2018',
  quote: 'لدى السعوديين همم مثل جبل طويق، لن تنكسر، إلا إذا انهد هذا الجبل وتساوى بالأرض',
  doneMsg: { talent: 'ما صنعته اليوم ليس بطاقة، بل إعلان عن قيمتك. الوطن يبني مستقبله بأبنائه وبناته، وأنت جزء من هذا البناء. امضِ بثقة؛ فالكفاءة السعودية لا تُقاس بما تملكه اليوم، بل بما تستطيع أن تصنعه غدًا.',
    support: 'دعمك اليوم يفتح بابًا لكفاءة تستحق أن تُرى. حين يؤمن القادة بالمواهب الوطنية، تتحول الهمة إلى إنجاز، والإنجاز إلى وطن يسبق الزمن.',
    discover: 'كل كفاءة تكتشفها إضافة لوطن لا يرضى بغير القمة. شكرًا لأنك تبحث عن المواهب الوطنية وتمنحها فرصة الظهور.' },
  doneAgain: 'أنشئ بطاقة أخرى', doneShare: 'ادعُ غيرك إلى المبادرة', doneBack: 'عُد إلى بطاقتي',
  notFound: 'الصفحة غير موجودة', home: 'الرئيسية'
},
en: {
  dir: 'ltr', other: 'العربية', navStart: 'Take part', navDir: 'Directory', navSup: 'Supporters', navAbout: 'About', navManage: 'My card',
  heroTitle: 'Saudi Talent Deserves to Be Discovered.', heroEn: 'الكفاءة السعودية تستحق أن تُكتشف.',
  heroLead: 'A professional card worthy of you — made in two minutes, ready for LinkedIn. Free, no account, and your data never leaves your device.',
  heroCta: 'Create your card', heroCta2: 'How it works', samples: 'Sample cards with fictional names — not real people',
  doorsTitle: 'Choose how you take part', doorsSub: 'Three paths, each with its own card.',
  tTalent: 'I Am Saudi Talent', tTalentD: 'For every Saudi, from student to executive. Show what you bring.',
  tSupport: 'I Support Saudi Talent', tSupportD: 'For leaders, business owners and everyone who believes in national talent.',
  tDiscover: 'I Discover Saudi Talent', tDiscoverD: 'For talent acquisition, HR and hiring managers.',
  go: 'Start', howTitle: 'From idea to post in two minutes',
  how: [['Answer short questions', 'Simple prompts with examples help you describe what you do best.'], ['Find your professional identity', 'We suggest an identity from your choices — change it anytime.'], ['Pick your design', 'Three visual directions in Arabic, English or both.'], ['Download and share', 'Save the image, copy the post text, open LinkedIn.']],
  promiseTitle: 'Your privacy comes first',
  promise: ['Your card is made on your device and never sent to a server.', 'No account, no phone number, no national ID.', 'Any public listing later happens only with your consent.'],
  storyTitle: 'The Story Behind Beyond', storyShort: 'Beyond grew out of Thamer Alshehri’s interest in HR and talent acquisition, and one simple question: how do we make Saudi talent more visible — and easier to discover?',
  readMore: 'Read the story', independent: 'An independent, non-governmental initiative. It claims no partnership with or endorsement by any official body.',
  byFounder: 'Idea by Thamer Alshehri', founderSite: 'Founder’s website',
  privacy: 'Privacy Policy', terms: 'Terms of Use', report: 'Report Abuse', manage: 'Manage my card',
  chooseTitle: 'How would you like to take part today?', chooseSub: 'You can create more than one card. Start with the path closest to you.',
  next: 'Next', back: 'Back', finish: 'Show my card', step: 'Step', of: 'of', optional: 'optional', required: 'required',
  livePreview: 'Live preview', localOnly: 'Rendered on your device only',
  s1: 'Let’s start with you', s1q: 'The name you want to be known by professionally.', name: 'Professional name', namePh: 'e.g. Noura Alabdullah',
  photo: 'Profile photo', photoHint: 'Optional. Processed on your device and never uploaded.', photoBtn: 'Choose photo', photoRm: 'Remove photo',
  s2: 'Where do you make an impact?', s2q: 'Your field, title and career stage.', field: 'Field', fieldOther: 'Other field', fieldOtherPh: 'Type your field',
  title: 'Current or target title', titlePh: 'e.g. Data Analyst, Software Engineering Student, HR Manager', stage: 'Career stage', city: 'City', cityNone: 'Don’t show my city',
  s3: 'What are you good at?', s3q: 'Pick up to five skills you use all the time, or add your own.', skills: 'Top skills', addSkill: 'Add skill', addSkillPh: 'e.g. Power BI',
  problems: 'What kind of problems do you enjoy solving?', problemsHint: 'Pick up to three. We’ll suggest a professional identity from them.',
  s4: 'What can you offer the Saudi job market?', s4q: 'Write one honest sentence about the value you add. Use the suggestion, then make it yours.',
  value: 'The value I bring', suggest: 'Suggest wording from my answers', valuePh: 'e.g. I turn complex data into clear decisions that help teams move with confidence.',
  helpers: ['What skill do people come to you for?', 'Which problem do you solve faster than most?', 'How would you describe your work style in two words?'],
  ach: 'Top achievement or project', achPh: 'e.g. Led a graduation project automating lab scheduling', amb: 'Ambition: where do you want to make an impact?', ambPh: 'e.g. Helping build world-class Saudi digital products',
  noFab: 'Write what truly represents you. Don’t add inaccurate numbers or achievements.',
  s5: 'Your professional identity', s5q: 'We suggested an identity from your choices. Pick the one that fits you best.', archNote: 'An expressive identity for your card only — not a personality test or a competence assessment, and never used to rank anyone.',
  suggested: 'Suggested', ready: 'Openness to opportunities', readyNone: 'Don’t show', linkedin: 'LinkedIn profile URL', linkedinHint: 'Optional now; required if you later join the directory.',
  declare: 'I confirm that I am a Saudi citizen and that the information on my card is accurate and represents me.',
  sp1: 'Who is supporting?', sp1q: 'Your name as it should appear on your support card.', titleOpt: 'Professional title', fieldOpt: 'Professional field', none: 'None',
  sp2: 'How will you support talent?', sp2q: 'Pick one or more (up to four). A support card never implies a commitment to hire or provide a service.',
  sp3: 'Your message', sp3q: 'Choose a ready message or write your own.', msg: 'Support message', own: 'I’ll write my own',
  supportMsgs: ['I believe Saudi talent can compete globally, and I’m glad to help it be seen.', 'Every Saudi talent deserves a chance to be seen. I’ll share what I know so we see more of it.', 'Supporting new graduates is an investment in our professional future — and I’m part of it.', 'I’ve seen what national talent achieves when trusted. That’s why I support it.'],
  dc1: 'Introduce yourself', dc1q: 'A discover card shows your interest in talent. It does not imply open positions unless you say so.',
  dc2: 'Where are you looking for talent?', dc2q: 'Pick the fields you want to discover talent in (up to five).',
  dc3: 'Your professional message', discoverMsgs: ['I’m looking for Saudi talent that makes a difference — and I’d love to connect.', 'National talent is my priority in every team I build.', 'If you are Saudi talent in one of these fields, create your card and let me discover you.'],
  resTitle: 'Your card is ready', resSub: 'Choose design, language and size, then download and share.',
  design: 'Design', cardLang: 'Card language', size: 'Size', lAr: 'Arabic', lEn: 'English', lBi: 'Bilingual', sq: 'Square 1080×1080', pt: 'Portrait 1080×1350',
  themes: { najd: 'Najd', ivory: 'Ivory', night: 'Night' }, qr: 'Add a QR code to the initiative website', hd: 'Double resolution (2160px)',
  download: 'Download image', edit: 'Edit details', shareTitle: 'Suggested post text', another: 'Another text', copyText: 'Copy text', openLi: 'Open LinkedIn', shareInit: 'Share initiative link',
  shareSteps: 'To share: 1) download the image 2) copy the text 3) open LinkedIn, start a post and attach the image.',
  publishOff: 'Publishing to the public directory opens after the legal review is complete. For now your card stays yours alone.',
  saveHint: 'If the download didn’t start, long-press the image (or right-click) and choose “Save image”.', close: 'Close',
  afterTalent: 'Invite people who believe in national talent to support it', afterSupport: 'Create your talent card, or discover talent', afterDiscover: 'Browse the directory once it opens',
  nextTitle: 'Keep the loop going', copied: 'Copied', copyManual: 'Select the text and copy it manually', downloaded: 'Downloading',
  eName: 'Enter your name (at least 2 characters).', eTitle: 'Enter your title.', eStage: 'Choose your career stage.', eField: 'Choose your field.', eSkills: 'Pick at least one skill.',
  eValue: 'Write your value sentence (at least 15 characters).', eDeclare: 'The declaration is required for a Saudi Talent card.', eLi: 'Enter a valid LinkedIn profile URL (linkedin.com/in/…).', eWays: 'Pick at least one way to support.',
  eMsg: 'Choose a message or write your own.', eInterests: 'Pick at least one field.', ePhoto: 'Unsupported image or larger than 15 MB.', eMax: 'Limit reached.',
  dirTitle: 'Saudi Talent Directory', dirSub: 'An optional professional directory for discovering Saudi talent and reaching them directly on LinkedIn. No CVs, no applications, no scores.',
  dirOff: 'The directory is technically ready but not yet open to the public, pending the legal classification review and Saudi PDPL requirements. Nobody will be listed without explicit consent.',
  dirDemoBtn: 'Preview with sample data', demoBanner: 'Sample data preview: these profiles are fictional, not real people.',
  q: 'Search name, skill or title in Arabic or English', all: 'All', exp: 'Experience', results: 'results', noRes: 'No matches. Try other words or remove some filters.',
  liOpen: 'Open LinkedIn profile', liDemo: 'LinkedIn link (disabled in preview)', sortNote: 'Results are ordered by relevance, with fair rotation among similar profiles. Never by popularity.',
  supTitle: 'Saudi Talent Supporters', supSub: 'Messages from people who chose to appear with separate consent. Appearing here implies no partnership, sponsorship or hiring commitment.',
  supOff: 'This section is not active yet. When it opens, it will show only people who created a support card and explicitly agreed to be listed.',
  manTitle: 'Manage my card', manBody: 'In this version your card is never stored on a server, so there is nothing for us to manage or delete. Your draft lives temporarily in this browser only and is cleared when you close the tab.',
  manFuture: 'When public cards open, you’ll be able to edit, hide and delete your card through a secure link sent to your email — no password.',
  wipe: 'Delete all Beyond data from this browser', wiped: 'Your data was deleted from this browser.',
  offsite: 'Note: deleting your card from Beyond does not delete images you already posted or shared elsewhere, such as your LinkedIn posts.',
  repTitle: 'Report abuse or impersonation', repSub: 'If a card impersonates someone or contains offensive or misleading content, let us know and we’ll review it.',
  repType: 'Report type', repTypes: ['Impersonation', 'Offensive content', 'Misleading information', 'Delete my data', 'Other'], repLink: 'Card link or description', repDetails: 'Details',
  repSend: 'Prepare report email', repMail: 'Your email app will open with a ready message to:', repNote: 'We never ask for personal data beyond what is needed to handle the report.',

  l0: 'Which language for your card?', l0q: 'Pick the card language first so everything is designed around it. You can change it later.',
  langs: [['ar', 'العربية', 'Fully Arabic, right-to-left design'], ['en', 'English', 'Fully English design; preset options translate automatically'], ['bi', 'Bilingual', 'Arabic first, with your name and title in English']],
  nameEn: 'Name in English', titleEnL: 'Title in English', nameEnPh: 'Noura Alabdullah', titleEnPh: 'Data Analyst',
  shareHead: 'Share your card on LinkedIn', shareSub: 'One tap gets everything ready.', shareGo: 'Share on LinkedIn',
  flow: ['Save the card image to your device', 'Copy the post text', 'Open LinkedIn: paste the text and attach the image'], flowDone: 'Done. In LinkedIn, paste the text (Ctrl+V or long-press), then attach the image from your downloads.',
  editText: 'Edit post text', styles: ['Story', 'Identity', 'Resolve'], finishBtn: 'I’ve shared my card', saveOnly: 'Save image only',
  doneHi: 'Thank you', quoteBy: 'HRH Crown Prince Mohammed bin Salman', quoteSrc: 'Future Investment Initiative, Riyadh 2018',
  quote: 'Saudis have a determination like Mount Tuwaiq; it will not break unless this mountain is crushed and levelled to the ground',
  doneMsg: { talent: 'What you made today is not just a card — it is a statement of your value. The nation builds its future with its sons and daughters, and you are part of that. Go forward with confidence: Saudi talent is measured not by what it holds today, but by what it can build tomorrow.',
    support: 'Your support opens a door for talent that deserves to be seen. When leaders believe in national talent, resolve becomes achievement — and achievement builds a nation ahead of its time.',
    discover: 'Every talent you discover strengthens a nation that settles for nothing less than the summit. Thank you for seeking out national talent and giving it room to shine.' },
  doneAgain: 'Create another card', doneShare: 'Invite others', doneBack: 'Back to my card',
  notFound: 'Page not found', home: 'Home'
}};
let lang = store.get('lang', null) || ((navigator.language || 'ar').startsWith('ar') ? 'ar' : 'ar');
const t = k => T[lang][k] ?? T.ar[k] ?? k;
const lbl = (item, l = lang) => item ? (l === 'en' ? item.en : item.ar) : '';

/* ---------- Card state ---------- */
const blank = track => ({ track, name: '', nameEn: '', titleEn: '', photo: '', field: '', fieldOther: '', title: '', city: '', stage: '', skills: [], customSkills: [], problems: [], value: '', achievement: '', ambition: '', archetype: '', readiness: '', linkedin: '', ways: [], msgIdx: 0, msgOwn: '', interests: [], declared: false });
let card = store.get('draft', null, SS) || blank('talent');
let view = store.get('view', { theme: 'najd', clang: lang, qr: false, hd: true }, SS);
let stepIdx = 0;
const saveDraft = () => { store.set('draft', card, SS); store.set('view', view, SS); };

/* ---------- Card renderer (canvas, landscape ID-1 ratio) ---------- */
const CW_ = 1712, CH_ = 1080;
const THEMES = {
  najd:  { bg: '#0b3b2e', ink: '#f4efe4', sub: '#b9c8c0', acc: '#c9a86a', line: 'rgba(244,239,228,.14)', chip: 'rgba(244,239,228,.07)', panel: '#072a21', pInk: '#f4efe4', pAcc: '#c9a86a', strata: ['#c9a86a', '#a8874f', '#155a45', '#0f4a39', '#0b3b2e'] },
  ivory: { bg: '#f6f1e7', ink: '#10241d', sub: '#58685f', acc: '#0f5a43', line: 'rgba(16,36,29,.13)', chip: 'rgba(16,36,29,.05)', panel: '#0b3b2e', pInk: '#f4efe4', pAcc: '#c9a86a', strata: ['#c9a86a', '#a8874f', '#1a6650', '#124d3c', '#0e4434'] },
  night: { bg: '#111413', ink: '#efe8da', sub: '#a1a69f', acc: '#d4b06c', line: 'rgba(239,232,218,.12)', chip: 'rgba(239,232,218,.06)', panel: '#1a1f1c', pInk: '#efe8da', pAcc: '#d4b06c', strata: ['#d4b06c', '#9f8352', '#2b3a33', '#232d28', '#1d2521'] }
};
const TRACK_LABEL = {
  talent: ['كفاءة سعودية', 'Saudi Talent'],
  support: ['أنا أدعم الكفاءات السعودية', 'I Support Saudi Talent'],
  discover: ['أنا أبحث عن الكفاءات السعودية', 'I Discover Saudi Talent']
};
const MARK = { body: 'M14 112 L34 66 Q60 52 86 64 L108 112 Z', s1: 'M38 86 Q62 76 94 90', s2: 'M30 100 Q64 90 102 104', cliff: 'M34 66 L14 112' };
const fontsReady = (async () => {
  try { await Promise.all(['700 40px Display', '400 40px Body', '500 40px Body', '700 40px Body'].map(f => document.fonts.load(f, 'ابجد Abc 123'))); } catch (e) {}
})();
function fnt(kind, size) {
  if (kind === 'display') return `700 ${size}px Display, Body, sans-serif`;
  return `${kind} ${size}px Body, "Segoe UI", Tahoma, sans-serif`;
}
function wrapLines(ctx, txt, maxW, maxL) {
  const words = String(txt || '').split(/\s+/).filter(Boolean), out = []; let cur = '';
  for (const w of words) {
    const tt = cur ? cur + ' ' + w : w;
    if (ctx.measureText(tt).width <= maxW) { cur = tt; continue; }
    if (cur) out.push(cur);
    cur = w;
    while (ctx.measureText(cur).width > maxW && cur.length > 1) { let i = cur.length; while (i > 1 && ctx.measureText(cur.slice(0, i)).width > maxW) i--; out.push(cur.slice(0, i)); cur = cur.slice(i); }
  }
  if (cur) out.push(cur);
  if (maxL && out.length > maxL) { const o = out.slice(0, maxL); let l = o[maxL - 1]; while (l.length && ctx.measureText(l + '…').width > maxW) l = l.slice(0, -1); o[maxL - 1] = l.trim() + '…'; return o; }
  return out;
}
function fitDisplay(ctx, txt, maxW, size, minSize, maxL) {
  let s = size; for (; s > minSize; s -= 4) { ctx.font = fnt('display', s); if (wrapLines(ctx, txt, maxW).length <= maxL) break; }
  ctx.font = fnt('display', s); return { size: s, lines: wrapLines(ctx, txt, maxW, maxL) };
}
function drawMark(ctx, x, y, size, ink, acc, cut) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 120, size / 120);
  ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(60, 32, 15, 0, 7); ctx.fill();
  ctx.fillStyle = ink; ctx.fill(new Path2D(MARK.body));
  ctx.strokeStyle = cut; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke(new Path2D(MARK.s1)); ctx.stroke(new Path2D(MARK.s2));
  ctx.strokeStyle = acc; ctx.lineWidth = 6; ctx.stroke(new Path2D(MARK.cliff));
  ctx.restore();
}
function drawTuwaiq(ctx, x0, w, top, H, cols, cliffLeft) {
  // layered escarpment: a sheer cliff on the outer edge, a long gentle slope inward
  for (let i = 0; i < cols.length; i++) {
    const y = top + i * 62, cl = cliffLeft ? x0 : x0 + w, dir = cliffLeft ? 1 : -1;
    ctx.fillStyle = cols[i]; ctx.beginPath();
    ctx.moveTo(cl, H); ctx.lineTo(cl, y + 70);
    ctx.lineTo(cl + dir * w * 0.16, y);
    ctx.quadraticCurveTo(cl + dir * w * 0.55, y + 22, cl + dir * w, y + 110);
    ctx.lineTo(cl + dir * w, H); ctx.closePath(); ctx.fill();
  }
}
function renderCard(canvas, c, v, scale = 1) {
  const end = drawCardAt(canvas, c, v, scale, 0), room = (CH_ - 84 - 70) - end;
  if (room > 30) drawCardAt(canvas, c, v, scale, Math.min(room / 2, 120));
}
function drawCardAt(canvas, c, v, scale, off) {
  const W = CW_, H = CH_, th = THEMES[v.theme] || THEMES.najd, cl = v.clang || 'ar';
  const rtl = cl !== 'en', ctx = canvas.getContext('2d');
  canvas.width = W * scale; canvas.height = H * scale; ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const put = (txt, x, y, font, color, align) => { ctx.font = font; ctx.fillStyle = color; ctx.direction = isAr(txt) ? 'rtl' : 'ltr'; ctx.textAlign = align || (rtl ? 'right' : 'left'); ctx.fillText(txt, x, y); };
  const en = cl === 'en', bi = cl === 'bi';
  ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);
  // brand panel on the end side
  const SP = 500, sx = rtl ? 0 : W - SP, pc = sx + SP / 2;
  ctx.fillStyle = th.panel; ctx.fillRect(sx, 0, SP, H);
  drawTuwaiq(ctx, sx, SP, 690, H, th.strata, rtl);
  drawMark(ctx, pc - 62, 92, 124, th.pInk, th.pAcc, th.panel);
  put('Beyond', pc, 300, fnt('display', 58), th.pInk, 'center');
  const [la, le] = TRACK_LABEL[c.track];
  const laF = fitDisplay(ctx, la, SP - 110, c.track === 'talent' ? 52 : 40, 30, 2);
  let py = 410; for (const ln of laF.lines) { put(ln, pc, py, ctx.font, th.pAcc, 'center'); py += laF.size * 1.2; }
  put(le, pc, py + 4, fnt('500', 28), th.pInk, 'center');
  ctx.fillStyle = th.pAcc; ctx.fillRect(pc - 28, py + 34, 56, 3);
  // main area
  const P = 96, X0 = rtl ? W - P : P, CW = W - SP - 2 * P;
  let y = 128 + off;
  const PH = 220, phx = rtl ? W - P - PH : P;
  drawAvatar(ctx, c, phx, y, PH, th);
  const nx = rtl ? phx - 48 : phx + PH + 48, nW = CW - PH - 48;
  const nm = clean(en && c.nameEn ? c.nameEn : c.name, 48) || (en ? 'Your Name' : 'اسمك');
  const fd = fitDisplay(ctx, nm, nW, 86, 52, 2);
  let ny = y + (fd.lines.length > 1 ? fd.size * .9 : 92);
  for (const ln of fd.lines) { put(ln, nx, ny, ctx.font, th.ink); ny += fd.size * 1.12; }
  if (bi && clean(c.nameEn, 48)) { put(clean(c.nameEn, 48), nx, ny - 8, fnt('500', 32), th.sub); ny += 42; }
  const ttl = clean(en && c.titleEn ? c.titleEn : c.title, 70);
  if (ttl) { ctx.font = fnt('500', 36); for (const ln of wrapLines(ctx, ttl, nW, 2)) { put(ln, nx, ny + 6, fnt('500', 36), th.acc); ny += 46; } }
  if (bi && clean(c.titleEn, 70)) { put(clean(c.titleEn, 70), nx, ny + 2, fnt('400', 28), th.sub); ny += 38; }
  const fieldItem = byId(FIELDS, c.field), L = en ? 'en' : 'ar';
  const meta = [fieldItem ? lbl(fieldItem, L) : clean(c.fieldOther, 40), lbl(byId(STAGES, c.stage), L), lbl(byId(CITIES, c.city), L)].filter(Boolean).join('  ·  ');
  if (meta) { ctx.font = fnt('400', 27); put(wrapLines(ctx, meta, nW, 1)[0], nx, ny + 12, ctx.font, th.sub); ny += 40; }
  y = Math.max(y + PH, ny) + 46;
  ctx.fillStyle = th.line; ctx.fillRect(rtl ? W - P - CW : P, y, CW, 2);
  ctx.fillStyle = th.acc; ctx.fillRect(rtl ? W - P - 64 : P, y - 1, 64, 4);
  y += 74;
  const footY = H - 84;
  if (c.track === 'talent') {
    const ar = ARCH_ALL.find(a => a.id === c.archetype);
    if (ar) {
      const main = en ? ar.en : ar.ar; put(main, X0, y, fnt('display', 48), th.acc);
      if (bi) { ctx.font = fnt('display', 48); const w = ctx.measureText(main).width; put(ar.en, rtl ? X0 - w - 26 : X0 + w + 26, y - 4, fnt('500', 28), th.sub); }
      y += 62;
    }
    const val = clean(c.value, 200);
    if (val) { ctx.font = fnt('400', 34); for (const ln of wrapLines(ctx, val, CW, 2)) { put(ln, X0, y, ctx.font, th.ink); y += 50; } y += 6; }
    const sk = c.skills.map(id => byId(SKILLS, id)).filter(Boolean).map(s => lbl(s, L)).concat(c.customSkills).slice(0, 5);
    y = chipsRow(ctx, sk, X0, y, CW, rtl, th, footY - 70) - 30;
  } else {
    const msgs = T[en ? 'en' : 'ar'][c.track === 'support' ? 'supportMsgs' : 'discoverMsgs'];
    const msg = c.msgIdx === -1 ? clean(c.msgOwn, 220) : msgs[c.msgIdx] || msgs[0];
    ctx.font = fnt('500', 40); const ml = wrapLines(ctx, msg, CW, 3);
    for (const ln of ml) { put(ln, X0, y, ctx.font, th.ink); y += 60; }
    y += 12;
    const items = (c.track === 'support' ? c.ways.map(id => byId(WAYS, id)) : c.interests.map(id => byId(FIELDS, id))).filter(Boolean).map(x => lbl(x, L)).slice(0, 4);
    y = items.length ? chipsRow(ctx, items, X0, y, CW, rtl, th, footY - 50) - 30 : y - 60;
  }
  const contentEnd = y;
  // footer
  put(CONFIG.domain, X0, footY, fnt('500', 28), th.ink);
  const tag = en ? '#IAmSaudiTalent' : '#أنا_كفاءة_سعودية';
  const endX = rtl ? SP + P : W - SP - P;
  if (v.qr && window.qrcode) drawQR(ctx, CONFIG.url, rtl ? endX : endX - 116, footY - 92, 116);
  else put(tag, endX, footY, fnt('500', 28), th.acc, rtl ? 'left' : 'right');
  const rd = c.track === 'talent' && byId(READY, c.readiness);
  if (rd) { const r = lbl(rd, L); ctx.font = fnt('500', 26); const tw = ctx.measureText(CONFIG.domain).width; const rx = rtl ? X0 - tw - 48 : X0 + tw + 48; ctx.fillStyle = th.acc; ctx.beginPath(); ctx.arc(rx + (rtl ? -6 : 6), footY - 9, 7, 0, 7); ctx.fill(); put(r, rtl ? rx - 24 : rx + 24, footY, fnt('500', 26), th.sub); }
  return contentEnd;
}
function drawAvatar(ctx, c, x, y, d, th) {
  ctx.save(); ctx.beginPath(); ctx.arc(x + d / 2, y + d / 2, d / 2, 0, 7); ctx.closePath();
  if (c.photo && drawAvatar.img && drawAvatar.src === c.photo && drawAvatar.img.complete) { ctx.clip(); ctx.drawImage(drawAvatar.img, x, y, d, d); }
  else { ctx.fillStyle = th.chip; ctx.fill(); ctx.clip(); drawMark(ctx, x + d * .2, y + d * .22, d * .6, th.line.replace(/[\d.]+\)$/, '.35)'), th.acc, th.bg); }
  ctx.restore();
  ctx.strokeStyle = th.acc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + d / 2, y + d / 2, d / 2 + 10, 0, 7); ctx.stroke();
}
function chipsRow(ctx, items, X0, y, CW, rtl, th, yMax) {
  if (!items.length) return y;
  let x = X0; const h = 58, gap = 14; ctx.textBaseline = 'middle';
  for (const it of items) {
    ctx.font = fnt('500', 27); const w = Math.min(ctx.measureText(it).width + 52, CW);
    if (Math.abs(x - X0) + w > CW) { x = X0; y += h + gap; }
    if (y + h > yMax) break;
    const left = rtl ? x - w : x;
    ctx.fillStyle = th.chip; ctx.strokeStyle = th.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(left, y, w, h, 29) : ctx.rect(left, y, w, h); ctx.fill(); ctx.stroke();
    ctx.fillStyle = th.ink; ctx.direction = isAr(it) ? 'rtl' : 'ltr'; ctx.textAlign = 'center'; ctx.fillText(it, left + w / 2, y + h / 2 + 2, w - 30);
    x += rtl ? -(w + gap) : w + gap;
  }
  ctx.textBaseline = 'alphabetic';
  return y + h + 30;
}
function drawQR(ctx, url, x, y, size) {
  try {
    const q = window.qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(), pad = 9, cell = (size - pad * 2) / n;
    ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, size, size, 10) : ctx.rect(x, y, size, size); ctx.fill();
    ctx.fillStyle = '#0b3b2e';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(x + pad + c * cell, y + pad + r * cell, Math.ceil(cell), Math.ceil(cell));
  } catch (e) {}
}
function loadPhoto(src) { return new Promise(res => { if (!src) return res(); if (drawAvatar.src === src && drawAvatar.img) return res(); const i = new Image(); i.onload = () => { drawAvatar.img = i; drawAvatar.src = src; res(); }; i.onerror = () => res(); i.src = src; }); }
async function paint(canvas, c = card, v = view, scale = 1) { await fontsReady; await loadPhoto(c.photo); renderCard(canvas, c, v, scale); }
async function processPhoto(file) {
  if (!file || !/^image\/(png|jpe?g|webp|gif|heic|heif)$/i.test(file.type) || file.size > 15 * 1024 * 1024) throw new Error('photo');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(img.naturalWidth, img.naturalHeight), cv = document.createElement('canvas'); cv.width = cv.height = 512;
    cv.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 512, 512);
    return cv.toDataURL('image/jpeg', .86); // re-encoding strips EXIF metadata (incl. location)
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- Layout chrome ---------- */
function chrome() {
  document.documentElement.lang = lang; document.documentElement.dir = t('dir');
  const r = location.hash.slice(1) || 'home';
  const links = [['start', t('navStart')], ['directory', t('navDir'), 'opt'], ['supporters', t('navSup'), 'opt'], ['about', t('navAbout'), 'opt']];
  $('#nav').innerHTML = links.map(([h, s, c]) => `<a href="#${h}" class="${c || ''}" ${r === h ? 'aria-current="page"' : ''}>${esc(s)}</a>`).join('') + `<button class="lang" id="langBtn" lang="${lang === 'ar' ? 'en' : 'ar'}">${esc(t('other'))}</button>`;
  $('#langBtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; store.set('lang', lang); route(); };
  $('#foot').innerHTML = `<div class="wrap"><div><div class="brand" style="font-size:24px">Beyond</div><p class="small" style="max-width:34em;opacity:.8;margin:.4em 0">${esc(t('independent'))}</p><p class="small" style="opacity:.65;margin:0">${esc(t('byFounder'))} · <a href="${CONFIG.founderUrl}" rel="noopener" target="_blank">thameralshehri.sa</a></p></div>
  <nav aria-label="footer"><a href="#about">${esc(t('navAbout'))}</a><a href="#privacy">${esc(t('privacy'))}</a><a href="#terms">${esc(t('terms'))}</a><a href="#manage">${esc(t('manage'))}</a><a href="#report">${esc(t('report'))}</a></nav></div>`;
}
const markSvg = track => {
  const s = { talent: '<path d="M27 4 50 27 27 50 4 27Z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M27 17 37 27 27 37 17 27Z" fill="#c9a86a"/>',
    support: '<path d="M6 44 27 18 48 44" fill="none" stroke="currentColor" stroke-width="3"/><path d="M14 30 27 12 40 30" fill="none" stroke="#c9a86a" stroke-width="3"/>',
    discover: '<circle cx="27" cy="27" r="21" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="27" cy="27" r="8" fill="#c9a86a"/>' }[track];
  return `<svg class="mark" viewBox="0 0 54 54" aria-hidden="true" style="color:var(--accent)">${s}</svg>`;
};
const doors = () => `<div class="doors">${['talent', 'support', 'discover'].map(k => { const n = k[0].toUpperCase() + k.slice(1); return `<a class="door" href="#${k}" data-new="${k}">${markSvg(k)}<h3>${esc(t('t' + n))}</h3><span class="en" lang="${lang === 'ar' ? 'en' : 'ar'}">${esc(T[lang === 'ar' ? 'en' : 'ar']['t' + n])}</span><p class="muted">${esc(t('t' + n + 'D'))}</p><span class="go">${esc(t('go'))} ${lang === 'ar' ? '←' : '→'}</span></a>`; }).join('')}</div>`;

/* ---------- Pages ---------- */
const SAMPLES = [
  { c: Object.assign(blank('talent'), { name: 'ريم الحربي', title: 'محللة بيانات', field: 'data', stage: 'early', city: 'c0', skills: ['s0', 's21', 's5'], archetype: 'analyst', value: 'أحوّل البيانات المعقدة إلى قرارات واضحة تساعد الفرق على التقدم بثقة.', declared: true }), v: { theme: 'najd', clang: 'ar' } },
  { c: Object.assign(blank('support'), { name: 'Faisal Alqahtani', title: 'Chief Operating Officer', ways: ['mentor', 'grads', 'visible'], msgIdx: 0 }), v: { theme: 'ivory', clang: 'en' } },
  { c: Object.assign(blank('discover'), { name: 'سلمان الدوسري', nameEn: 'Salman Aldossari', title: 'رئيس الاستقطاب', titleEn: 'Talent Acquisition Lead', interests: ['it', 'cyber', 'data'], msgIdx: 2 }), v: { theme: 'night', clang: 'bi' } }
];
async function pageHome(el) {
  el.innerHTML = `<section class="hero band on-g"><div class="wrap"><div>
    <h1>${esc(t('heroTitle'))}</h1><p class="en-line" lang="${lang === 'ar' ? 'en' : 'ar'}">${esc(t('heroEn'))}</p><p class="lead">${esc(t('heroLead'))}</p>
    <div class="acts"><a class="btn pri" href="#start">${esc(t('heroCta'))}</a><a class="btn" href="#how">${esc(t('heroCta2'))}</a></div></div>
    <div><div class="fan" id="fan" aria-label="${esc(t('samples'))}"></div><p class="sample-note">${esc(t('samples'))}</p></div></div></section>
  <section class="band"><div class="wrap"><div class="sec-h"><div><h2>${esc(t('doorsTitle'))}</h2><p class="muted" style="margin:0">${esc(t('doorsSub'))}</p></div></div>${doors()}</div></section>
  <section class="band" id="how" style="padding-top:0"><div class="wrap"><h2 style="font-size:clamp(26px,3vw,38px)">${esc(t('howTitle'))}</h2><div class="how">${t('how').map(([a, b]) => `<div><b>${esc(a)}</b><span class="muted">${esc(b)}</span></div>`).join('')}</div></div></section>
  <section class="band promise"><div class="wrap"><h2 style="font-size:clamp(24px,2.6vw,32px)">${esc(t('promiseTitle'))}</h2><ul>${t('promise').map(p => `<li>${esc(p)}</li>`).join('')}</ul></div></section>
`;
  const fan = $('#fan', el);
  for (const s of SAMPLES) { const cv = document.createElement('canvas'); await paint(cv, s.c, Object.assign({ qr: false }, s.v), .4); if (!el.isConnected) return; const im = new Image(); im.alt = ''; im.src = cv.toDataURL('image/jpeg', .9); fan.prepend(im); }
}
function pageStart(el) {
  el.innerHTML = `<section class="band"><div class="wrap"><h1 style="font-size:clamp(30px,4vw,48px)">${esc(t('chooseTitle'))}</h1><p class="muted">${esc(t('chooseSub'))}</p>${doors()}</div></section>`;
}

/* ---------- Wizard ---------- */
const chipBtns = (list, sel, name) => list.map(x => `<button type="button" class="chip" data-g="${name}" data-v="${x.id}" aria-pressed="${sel.includes(x.id)}">${esc(lbl(x))}</button>`).join('');
const fieldSelect = (id, val, items, noneLabel) => `<select class="inp" id="${id}">${noneLabel ? `<option value="">${esc(noneLabel)}</option>` : ''}${items.map(x => `<option value="${x.id}" ${val === x.id ? 'selected' : ''}>${esc(lbl(x))}</option>`).join('')}</select>`;
const photoField = () => `<div class="fld"><span class="lbl">${esc(t('photo'))} <span class="muted small">(${esc(t('optional'))})</span></span><div class="photo"><span class="av" id="av" style="${card.photo ? `background-image:url(${card.photo})` : ''}"></span><label class="btn" for="ph">${esc(t('photoBtn'))}</label><input id="ph" type="file" accept="image/png,image/jpeg,image/webp" class="visually-hidden">${card.photo ? `<button type="button" class="btn" id="phx">${esc(t('photoRm'))}</button>` : ''}</div><span class="hint">${esc(t('photoHint'))}</span></div>`;
const txt = (id, label, val, ph, max, opt, area) => `<div class="fld"><label for="${id}">${esc(label)}${opt ? ` <span class="muted small">(${esc(t('optional'))})</span>` : ''}</label>${area ? `<textarea class="inp" id="${id}" maxlength="${max}" placeholder="${esc(ph)}">${esc(val)}</textarea>` : `<input class="inp" id="${id}" maxlength="${max}" value="${esc(val)}" placeholder="${esc(ph)}" autocomplete="off">`}</div>`;
const msgPicker = list => `<div class="fld"><span class="lbl">${esc(t('msg'))}</span><div class="chips" style="flex-direction:column;align-items:stretch">${list.map((m, i) => `<button type="button" class="chip" style="text-align:start;border-radius:12px;padding:10px 14px" data-g="msg" data-v="${i}" aria-pressed="${card.msgIdx === i}">${esc(m)}</button>`).join('')}<button type="button" class="chip" style="border-radius:12px" data-g="msg" data-v="-1" aria-pressed="${card.msgIdx === -1}">${esc(t('own'))}</button></div></div><div id="ownBox" ${card.msgIdx === -1 ? '' : 'hidden'}>${txt('msgOwn', t('msg'), card.msgOwn, '', 220, false, true)}</div>`;

const enName = () => view.clang === 'bi' ? txt('nameEn', t('nameEn'), card.nameEn, t('nameEnPh'), 48, true) : '';
const enTitle = () => view.clang === 'bi' ? txt('titleEn', t('titleEnL'), card.titleEn, t('titleEnPh'), 70, true) : '';
const LANG_STEP = { h: 'l0', q: 'l0q', body: () => `<div class="langs">${t('langs').map(([k, a, d]) => `<button type="button" class="lang-opt" data-g="clang" data-v="${k}" aria-pressed="${view.clang === k}"><b>${esc(a)}</b><span>${esc(d)}</span></button>`).join('')}</div>`, ok: () => true };
const STEPS = {
  talent: [
    LANG_STEP,
    { h: 's1', q: 's1q', body: () => txt('name', t('name'), card.name, view.clang === 'en' ? t('nameEnPh') : t('namePh'), 48) + enName() + photoField(), ok: () => clean(card.name, 48).length >= 2 || 'eName' },
    { h: 's2', q: 's2q', body: () => `<div class="row2"><div class="fld"><label for="field">${esc(t('field'))}</label>${fieldSelect('field', card.field, FIELDS.concat([L('other', t('fieldOther'), t('fieldOther'))]), '—')}</div><div class="fld"><label for="city">${esc(t('city'))} <span class="muted small">(${esc(t('optional'))})</span></label>${fieldSelect('city', card.city, CITIES, t('cityNone'))}</div></div><div id="otherBox" ${card.field === 'other' ? '' : 'hidden'}>${txt('fieldOther', t('fieldOther'), card.fieldOther, t('fieldOtherPh'), 40)}</div>` + txt('title', t('title'), card.title, t('titlePh'), 70) + enTitle() + `<div class="fld"><span class="lbl">${esc(t('stage'))}</span><div class="chips">${chipBtns(STAGES, [card.stage], 'stage')}</div></div>`,
      ok: () => (!card.field || (card.field === 'other' && !clean(card.fieldOther, 40))) ? 'eField' : clean(card.title, 70).length < 2 ? 'eTitle' : !card.stage ? 'eStage' : true },
    { h: 's3', q: 's3q', body: () => `<div class="fld"><span class="lbl">${esc(t('skills'))}</span><div class="chips">${chipBtns(SKILLS, card.skills, 'skills')}${card.customSkills.map((s, i) => `<button type="button" class="chip" aria-pressed="true" data-g="cskill" data-v="${i}">${esc(s)} ×</button>`).join('')}</div></div><div class="fld"><label for="cs">${esc(t('addSkill'))}</label><div style="display:flex;gap:8px"><input class="inp" id="cs" maxlength="30" placeholder="${esc(t('addSkillPh'))}"><button type="button" class="btn" id="csb">+</button></div></div><div class="fld"><span class="lbl">${esc(t('problems'))}</span><span class="hint">${esc(t('problemsHint'))}</span><div class="chips">${chipBtns(PROBLEMS, card.problems, 'problems')}</div></div>`,
      ok: () => card.skills.length + card.customSkills.length > 0 || 'eSkills' },
    { h: 's4', q: 's4q', body: () => `<ul class="muted small" style="margin:0 0 8px;padding-inline-start:20px">${t('helpers').map(h => `<li>${esc(h)}</li>`).join('')}</ul>${txt('value', t('value'), card.value, t('valuePh'), 200, false, true)}<button type="button" class="btn" id="sug">${esc(t('suggest'))}</button>${txt('achievement', t('ach'), card.achievement, t('achPh'), 120, true)}${txt('ambition', t('amb'), card.ambition, t('ambPh'), 100, true)}<p class="note small">${esc(t('noFab'))}</p>`,
      ok: () => clean(card.value, 200).length >= 15 || 'eValue' },
    { h: 's5', q: 's5q', body: () => { const sug = card.problems.map(p => ARCH[p]?.id).filter(Boolean); if (!card.archetype) card.archetype = sug[0] || 'achiever'; return `<div class="arch">${ARCH_ALL.map(a => `<button type="button" data-g="arch" data-v="${a.id}" aria-pressed="${card.archetype === a.id}"><b>${esc(a.ar)}</b><small lang="en">${esc(a.en)}</small>${sug.includes(a.id) ? `<span class="small" style="color:var(--accent)">◆ ${esc(t('suggested'))}</span>` : ''}</button>`).join('')}</div><p class="muted small">${esc(t('archNote'))}</p><div class="row2"><div class="fld"><label for="readiness">${esc(t('ready'))} <span class="muted small">(${esc(t('optional'))})</span></label>${fieldSelect('readiness', card.readiness, READY, t('readyNone'))}</div><div class="fld"><label for="linkedin">${esc(t('linkedin'))} <span class="muted small">(${esc(t('optional'))})</span></label><input class="inp" id="linkedin" type="url" inputmode="url" dir="ltr" maxlength="120" value="${esc(card.linkedin)}" placeholder="https://www.linkedin.com/in/..."></div></div><p class="hint small muted" style="margin-top:-8px">${esc(t('linkedinHint'))}</p><label class="check"><input type="checkbox" id="declared" ${card.declared ? 'checked' : ''}><span>${esc(t('declare'))}</span></label>`; },
      ok: () => (card.linkedin && !validLi(card.linkedin)) ? 'eLi' : card.declared || 'eDeclare' }
  ],
  support: [
    LANG_STEP,
    { h: 'sp1', q: 'sp1q', body: () => txt('name', t('name'), card.name, t('namePh'), 48) + enName() + txt('title', t('titleOpt'), card.title, t('titlePh'), 70, true) + enTitle() + `<div class="fld"><label for="field">${esc(t('fieldOpt'))} <span class="muted small">(${esc(t('optional'))})</span></label>${fieldSelect('field', card.field, FIELDS, t('none'))}</div>` + photoField(), ok: () => clean(card.name, 48).length >= 2 || 'eName' },
    { h: 'sp2', q: 'sp2q', body: () => `<div class="chips">${chipBtns(WAYS, card.ways, 'ways')}</div>`, ok: () => card.ways.length > 0 || 'eWays' },
    { h: 'sp3', q: 'sp3q', body: () => msgPicker(t('supportMsgs')), ok: () => (card.msgIdx !== -1 || clean(card.msgOwn, 220).length >= 10) || 'eMsg' }
  ],
  discover: [
    LANG_STEP,
    { h: 'dc1', q: 'dc1q', body: () => txt('name', t('name'), card.name, t('namePh'), 48) + enName() + txt('title', t('title'), card.title, 'Talent Acquisition Specialist', 70) + enTitle() + `<div class="fld"><label for="linkedin">${esc(t('linkedin'))} <span class="muted small">(${esc(t('optional'))})</span></label><input class="inp" id="linkedin" type="url" dir="ltr" maxlength="120" value="${esc(card.linkedin)}" placeholder="https://www.linkedin.com/in/..."></div>` + photoField(),
      ok: () => clean(card.name, 48).length < 2 ? 'eName' : clean(card.title, 70).length < 2 ? 'eTitle' : (card.linkedin && !validLi(card.linkedin)) ? 'eLi' : true },
    { h: 'dc2', q: 'dc2q', body: () => `<div class="chips">${chipBtns(FIELDS, card.interests, 'interests')}</div>`, ok: () => card.interests.length > 0 || 'eInterests' },
    { h: 'dc3', q: 'sp3q', body: () => msgPicker(t('discoverMsgs')), ok: () => (card.msgIdx !== -1 || clean(card.msgOwn, 220).length >= 10) || 'eMsg' }
  ]
};
const LIMITS = { skills: 5, problems: 3, ways: 4, interests: 5 };
const validLi = u => /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%.]{2,100}\/?$/i.test(String(u).trim());
function suggestValue() {
  const ar = lang === 'ar', P = card.problems.map(p => byId(PROBLEMS, p)).filter(Boolean), S = card.skills.map(s => byId(SKILLS, s)).filter(Boolean).map(s => lbl(s)).concat(card.customSkills).slice(0, 2);
  const f = byId(FIELDS, card.field), fl = f ? lbl(f) : clean(card.fieldOther, 40);
  const p = P[0] ? lbl(P[0]) : '';
  if (ar) return [p ? `أستمتع ب${p}` : 'أعمل بشغف', S.length ? `وأوظّف ${S.join(' و')}` : '', fl ? `لصناعة أثر في ${fl}.` : 'لصناعة أثر حقيقي.'].filter(Boolean).join('، ').replace('، لصناعة', ' لصناعة');
  return [p ? `I enjoy ${p.charAt(0).toLowerCase() + p.slice(1)}` : 'I work with passion', S.length ? `using ${S.join(' and ')}` : '', fl ? `to make an impact in ${fl}.` : 'to make a real impact.'].filter(Boolean).join(', ').replace(', to make', ' to make');
}
async function pageWizard(el, track) {
  if (card.track !== track) { const keep = { name: card.name, nameEn: card.nameEn, photo: card.photo, title: card.title, titleEn: card.titleEn, linkedin: card.linkedin }; card = Object.assign(blank(track), keep); stepIdx = 0; }
  const steps = STEPS[track];
  if (stepIdx >= steps.length) stepIdx = steps.length - 1;
  const s = steps[stepIdx];
  el.innerHTML = `<section class="band"><div class="wrap studio"><div class="step"><div class="prog" aria-label="${esc(t('step'))} ${stepIdx + 1} ${esc(t('of'))} ${steps.length}">${steps.map((_, i) => `<i class="${i <= stepIdx ? 'on' : ''}"></i>`).join('')}</div>
    <p class="muted small" style="margin:0 0 6px">${esc(TRACK_LABEL[track][lang === 'en' ? 1 : 0])} · ${esc(t('step'))} ${stepIdx + 1} ${esc(t('of'))} ${steps.length}</p>
    <h2 id="sh" tabindex="-1">${esc(t(s.h))}</h2><p class="q">${esc(t(s.q))}</p><form id="wf" novalidate>${s.body()}<p class="err" id="err" role="alert"></p>
    <div class="nav-step">${stepIdx > 0 ? `<button type="button" class="btn" id="bk">${esc(t('back'))}</button>` : `<a class="btn" href="#start">${esc(t('back'))}</a>`}<button class="btn pri" type="submit">${esc(stepIdx === steps.length - 1 ? t('finish') : t('next'))}</button></div></form></div>
    <aside class="stage" aria-label="${esc(t('livePreview'))}"><canvas id="cv" width="719" height="454" role="img" aria-label="${esc(t('livePreview'))}"></canvas><div class="meta"><span>${esc(t('livePreview'))}</span><span>${esc(t('localOnly'))}</span></div></aside></div></section>`;
  const cv = $('#cv', el); let pt; const refresh = () => { clearTimeout(pt); pt = setTimeout(() => { paint(cv, card, view, .42); saveDraft(); }, 60); };
  refresh();
  const bindTxt = (id, key, max) => { const i = $('#' + id, el); if (i) i.addEventListener('input', () => { card[key] = i.value.slice(0, max); refresh(); }); };
  bindTxt('name', 'name', 48); bindTxt('nameEn', 'nameEn', 48); bindTxt('titleEn', 'titleEn', 70); bindTxt('title', 'title', 70); bindTxt('fieldOther', 'fieldOther', 40); bindTxt('value', 'value', 200); bindTxt('achievement', 'achievement', 120); bindTxt('ambition', 'ambition', 100); bindTxt('linkedin', 'linkedin', 120); bindTxt('msgOwn', 'msgOwn', 220);
  for (const id of ['field', 'city', 'readiness']) { const i = $('#' + id, el); if (i) i.addEventListener('change', () => { card[id] = i.value; if (id === 'field') { const ob = $('#otherBox', el); if (ob) ob.hidden = i.value !== 'other'; } refresh(); }); }
  const dc = $('#declared', el); if (dc) dc.onchange = () => { card.declared = dc.checked; saveDraft(); };
  el.onclick = e => {
    const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g, v = b.dataset.v;
    if (g === 'stage') { card.stage = v; el.querySelectorAll('[data-g=stage]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (g === 'clang') { view.clang = v; el.querySelectorAll('[data-g=clang]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (g === 'arch') { card.archetype = v; el.querySelectorAll('[data-g=arch]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (g === 'msg') { card.msgIdx = +v; el.querySelectorAll('[data-g=msg]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#ownBox', el).hidden = card.msgIdx !== -1; if (card.msgIdx === -1) $('#msgOwn', el).focus(); }
    else if (g === 'cskill') { card.customSkills.splice(+v, 1); return pageWizard(el, track); }
    else { const arr = card[g], i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else if (arr.length + (g === 'skills' ? card.customSkills.length : 0) >= LIMITS[g]) { toast(t('eMax')); return; } else arr.push(v); b.setAttribute('aria-pressed', i < 0); }
    refresh();
  };
  const csb = $('#csb', el); if (csb) { const add = () => { const v = clean($('#cs', el).value, 30); if (!v) return; if (card.skills.length + card.customSkills.length >= 5) return toast(t('eMax')); card.customSkills.push(v); saveDraft(); pageWizard(el, track); }; csb.onclick = add; $('#cs', el).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }; }
  const sug = $('#sug', el); if (sug) sug.onclick = () => { const v = suggestValue(); $('#value', el).value = v; card.value = v; refresh(); };
  const ph = $('#ph', el); if (ph) ph.onchange = async () => { try { card.photo = await processPhoto(ph.files[0]); saveDraft(); pageWizard(el, track); } catch (e) { $('#err', el).textContent = t('ePhoto'); } };
  const phx = $('#phx', el); if (phx) phx.onclick = () => { card.photo = ''; saveDraft(); pageWizard(el, track); };
  const bk = $('#bk', el); if (bk) bk.onclick = () => { stepIdx--; pageWizard(el, track); };
  $('#wf', el).onsubmit = e => {
    e.preventDefault(); const r = s.ok(); if (r !== true) { $('#err', el).textContent = t(r); return; }
    saveDraft();
    if (stepIdx < steps.length - 1) { stepIdx++; pageWizard(el, track); $('#sh').focus({ preventScroll: true }); scrollTo({ top: 0 }); }
    else { location.hash = 'result'; }
  };
}

/* ---------- Result & sharing ---------- */
function shareTexts() {
  const en = view.clang === 'en', L = en ? 'en' : 'ar';
  const name = clean(en && card.nameEn ? card.nameEn : card.name, 48), title = clean(en && card.titleEn ? card.titleEn : card.title, 70);
  const arch = ARCH_ALL.find(a => a.id === card.archetype), archL = arch ? lbl(arch, L) : '';
  const value = clean(card.value, 200), list = ids => ids.map(x => lbl(x, L)).filter(Boolean);
  const ways = list(card.ways.map(i => byId(WAYS, i))), ints = list(card.interests.map(i => byId(FIELDS, i)));
  const join = a => a.length < 2 ? a.join('') : en ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a.slice(0, -1).join('، ') + ' و' + a[a.length - 1];
  const tags = '#أنا_كفاءة_سعودية #IAmSaudiTalent', link = CONFIG.url;
  const me = title ? (en ? `I’m ${name}, ${title}.` : `أنا ${name}، ${title}.`) : (en ? `I’m ${name}.` : `أنا ${name}.`);
  const own = card.msgIdx === -1 ? clean(card.msgOwn, 220) : (T[L][card.track === 'support' ? 'supportMsgs' : 'discoverMsgs'] || [])[card.msgIdx] || '';
  const P = {
    talent: en ? [
      `I didn’t wait to be discovered. I decided to introduce myself.\n\n${me}\n${value}\n\nToday I joined Beyond, an initiative that puts Saudi talent in the spotlight. This is my professional card.\n\nIf you are Saudi talent, consider this my invitation: create your card in two minutes, share it, and let the market see what we bring.\n\n${link}\n\n${tags}`,
      `My professional identity: ${archL}.\n\n${value}\n\n${me} I believe Saudi talent deserves to be discovered, so I made my card through Beyond.\n\nWhat’s yours? Create your card and share it. I’d love to see it.\n\n${link}\n\n${tags}`,
      `“Saudis have a determination like Mount Tuwaiq.” This is mine.\n\n${me}\n${value}\n\nSaudi talent deserves to be discovered. Create your card, share it, and tag someone who should make theirs.\n\n${link}\n\n${tags}`]
    : [
      `لم أنتظر أن يكتشفني أحد… قررت أن أعرّف بنفسي.\n\n${me}\n${value}\n\nشاركت اليوم في مبادرة Beyond لإبراز الكفاءات السعودية، وهذه بطاقتي المهنية.\n\nإن كنت كفاءة سعودية، فهذه دعوتي لك: أنشئ بطاقتك في دقيقتين، وشاركها، ودع سوق العمل يرى ما نستطيع تقديمه.\n\n${link}\n\n${tags}`,
      `هويتي المهنية: ${archL}.\n\n${value}\n\n${me} وأؤمن أن الكفاءة السعودية تستحق أن تُكتشف، فصنعت بطاقتي عبر Beyond.\n\nوأنت، ما هويتك المهنية؟ أنشئ بطاقتك وشاركها، ويسعدني أن أراها.\n\n${link}\n\n${tags}`,
      `«لدى السعوديين همم مثل جبل طويق»… وهذه همتي.\n\n${me}\n${value}\n\nالكفاءة السعودية تستحق أن تُكتشف. أنشئ بطاقتك، وشاركها، وأشر إلى من يستحق أن تكون له بطاقة.\n\n${link}\n\n${tags}`],
    support: en ? [
      `Saudi talent lacks nothing — except to be seen.\n\nThat’s why today I declared my support through Beyond${ways.length ? `, and I’ll contribute by ${join(ways).toLowerCase()}` : ''}.\n\nIf you are Saudi talent, create your card, share it, and tag me. I’d be glad to see it.\n\n${link}\n\n${tags}`,
      `${own}\n\nI support Saudi talent. Do you?\nCreate your support card or your talent card here:\n\n${link}\n\n${tags}`,
      `Behind every achievement is a talent someone believed in.\n\nToday I’m saying it publicly: I support Saudi talent.\n\nLeaders, managers, business owners: make your support card and invite your teams to create theirs.\n\n${link}\n\n${tags}`]
    : [
      `الكفاءات السعودية لا ينقصها شيء… إلا أن تُرى.\n\nلهذا أعلنتُ اليوم دعمي لها عبر مبادرة Beyond${ways.length ? `، وسأسهم في ذلك عبر ${join(ways)}` : ''}.\n\nإن كنت كفاءة سعودية، أنشئ بطاقتك وشاركها، وأشر إليّ فيها؛ يسعدني أن أطّلع عليها.\n\n${link}\n\n${tags}`,
      `${own}\n\nأنا أدعم الكفاءات السعودية. وأنت؟\nأنشئ بطاقة دعمك أو بطاقة كفاءتك من هنا:\n\n${link}\n\n${tags}`,
      `خلف كل إنجاز كفاءة آمن بها أحد.\n\nواليوم أقولها علنًا: أنا أدعم الكفاءات السعودية.\n\nأيها القادة والمديرون وأصحاب الأعمال: أنشئوا بطاقات دعمكم، وادعوا فرقكم لإنشاء بطاقاتهم.\n\n${link}\n\n${tags}`],
    discover: en ? [
      `I’m looking for Saudi talent${ints.length ? ` in ${join(ints)}` : ''}.\n\nIf that’s you, this is your moment to be seen: create your professional card on Beyond in two minutes, then share it in the comments here. I’ll look at every card.\n\n${link}\n\n${tags}`,
      `${own}\n\nSaudi talent deserves to be discovered, and I’m looking.\nCreate your card and drop it in the comments:\n\n${link}\n\n${tags}`,
      `Great teams start with discovering great people.\n\nI’m discovering Saudi talent${ints.length ? ` in ${join(ints)}` : ''}. Show me what you bring: create your card, share it, and tag me.\n\n${link}\n\n${tags}`]
    : [
      `أبحث عن الكفاءات السعودية${ints.length ? ` في ${join(ints)}` : ''}.\n\nإن كنت منهم، فهذه فرصتك لتُرى: أنشئ بطاقتك المهنية عبر Beyond في دقيقتين، ثم شاركها في التعليقات هنا. سأطّلع على كل بطاقة.\n\n${link}\n\n${tags}`,
      `${own}\n\nالكفاءة السعودية تستحق أن تُكتشف، وأنا أبحث عنها.\nأنشئ بطاقتك وضعها في التعليقات:\n\n${link}\n\n${tags}`,
      `الفرق العظيمة تبدأ باكتشاف أشخاص عظماء.\n\nأبحث عن الكفاءات السعودية${ints.length ? ` في ${join(ints)}` : ''}. أرني ما تستطيع تقديمه: أنشئ بطاقتك، وشاركها، وأشر إليّ.\n\n${link}\n\n${tags}`]
  };
  return P[card.track].map(x => x.replace(/\n{3,}/g, '\n\n').trim());
}
let shareIdx = 0;
const liIcon = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect width="24" height="24" rx="4" fill="currentColor"/><path d="M6.5 9.5h2.6V18H6.5zM7.8 5.6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM10.8 9.5h2.5v1.2c.4-.7 1.3-1.4 2.6-1.4 2.7 0 3.2 1.8 3.2 4.1V18h-2.6v-4c0-1 0-2.2-1.4-2.2s-1.6 1.1-1.6 2.1V18h-2.6z" fill="#0a66c2"/></svg>';
async function cardBlob() { const out = document.createElement('canvas'); await paint(out, card, view, view.hd ? 2 : 1); return new Promise(r => out.toBlob(r, 'image/png')); }
function saveBlob(blob, showModal) {
  const url = URL.createObjectURL(blob), fn = `beyond-${card.track}-card${view.hd ? '@2x' : ''}.png`;
  try { const a = document.createElement('a'); a.href = url; a.download = fn; document.body.append(a); a.click(); a.remove(); } catch (e) {}
  if (!showModal) return;
  const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = `<div class="box"><img alt=""><p class="small">${esc(t('saveHint'))}</p><button class="btn pri" style="width:100%">${esc(t('close'))}</button></div>`;
  $('img', m).src = url; const close = () => { m.remove(); URL.revokeObjectURL(url); };
  $('button', m).onclick = close; m.onclick = e => { if (e.target === m) close(); };
  document.body.append(m); $('button', m).focus();
}
function pageResult(el) {
  const ok = card.track && STEPS[card.track].every(s => s.ok() === true);
  if (!ok) { location.hash = card.track || 'start'; return; }
  if (!view.clang) view.clang = lang;
  const seg = (k, opts) => `<div class="seg" role="group">${opts.map(([v, l, sw]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(view[k]) === String(v)}">${sw ? `<span class="sw" style="background:${sw}"></span>` : ''}${esc(l)}</button>`).join('')}</div>`;
  const nxt = { talent: [['support', 'tSupport', 'afterTalent'], ['discover', 'tDiscover', 'tDiscoverD']], support: [['talent', 'tTalent', 'afterSupport'], ['directory', 'dirTitle', 'afterDiscover']], discover: [['directory', 'dirTitle', 'afterDiscover'], ['support', 'tSupport', 'tSupportD']] }[card.track];
  const liUrl = () => 'https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent($('#st', el).value);
  el.innerHTML = `<section class="band"><div class="wrap result">
    <div class="r-card"><canvas id="cv" role="img" aria-label="${esc(t('resTitle'))}"></canvas>
      <div class="opts"><div><b>${esc(t('design'))}</b>${seg('theme', Object.entries(t('themes')).map(([k, l]) => [k, l, THEMES[k].panel === '#0b3b2e' ? '#f6f1e7' : THEMES[k].bg]))}</div>
      <div><b>${esc(t('cardLang'))}</b>${seg('clang', [['ar', t('lAr')], ['en', t('lEn')], ['bi', t('lBi')]])}</div>
      <div class="row2"><label class="check"><input type="checkbox" id="qr" ${view.qr ? 'checked' : ''}><span>${esc(t('qr'))}</span></label><label class="check"><input type="checkbox" id="hd" ${view.hd ? 'checked' : ''}><span>${esc(t('hd'))}</span></label></div>
      <div class="acts"><a class="btn" href="#${card.track}" id="ed">${esc(t('edit'))}</a><button class="btn" id="dl">${esc(t('saveOnly'))}</button></div></div></div>
    <aside class="share"><h1>${esc(t('resTitle'))}</h1>
      <div class="share-card"><div class="sh-h"><span class="li-b">${liIcon}</span><div><b>${esc(t('shareHead'))}</b><span>${esc(t('shareSub'))}</span></div></div>
      <ol class="flow">${t('flow').map((f, i) => `<li data-i="${i}">${esc(f)}</li>`).join('')}</ol>
      <a class="btn li" id="go" href="#" target="_blank" rel="noopener">${liIcon}${esc(t('shareGo'))}</a>
      <p class="small muted" id="fd" hidden>${esc(t('flowDone'))}</p>
      <details><summary>${esc(t('editText'))}</summary><div class="seg" role="group" style="margin:10px 0">${t('styles').map((x, i) => `<button type="button" data-s="${i}" aria-pressed="${shareIdx % 3 === i}">${esc(x)}</button>`).join('')}</div>
      <textarea class="inp" id="st" aria-label="${esc(t('editText'))}"></textarea><button class="btn" id="cp" style="margin-top:8px">${esc(t('copyText'))}</button></details></div>
      <a class="btn pri finish" href="#done">${esc(t('finishBtn'))}</a>
      <p class="small muted">${esc(t('publishOff'))}</p>
      <div class="next">${nxt.map(([h, a, b]) => `<a href="#${h}"><b>${esc(t(a))}</b><span class="muted small">${esc(t(b))}</span></a>`).join('')}</div>
    </aside></div></section>`;
  const cv = $('#cv', el), st = $('#st', el), go = $('#go', el);
  const setText = () => { st.value = shareTexts()[shareIdx % 3]; go.href = liUrl(); };
  const redraw = () => { paint(cv, card, view, .5); saveDraft(); };
  setText(); redraw();
  st.oninput = () => { go.href = liUrl(); };
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { view[b.dataset.k] = b.dataset.v; el.querySelectorAll(`[data-k=${b.dataset.k}]`).forEach(x => x.setAttribute('aria-pressed', x === b)); if (b.dataset.k === 'clang') setText(); redraw(); });
  el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { shareIdx = +b.dataset.s; el.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); setText(); });
  $('#qr', el).onchange = e => { view.qr = e.target.checked; redraw(); };
  $('#hd', el).onchange = e => { view.hd = e.target.checked; saveDraft(); };
  $('#ed', el).onclick = () => { stepIdx = 1; };
  $('#cp', el).onclick = () => copy(st.value, st);
  $('#dl', el).onclick = async () => { const b = await cardBlob(); if (b) saveBlob(b, true); };
  go.onclick = () => {
    // navigation to LinkedIn happens natively via the link (user gesture); we copy + save alongside it
    const mark = i => el.querySelector(`.flow li[data-i="${i}"]`).classList.add('ok');
    navigator.clipboard?.writeText(st.value).then(() => mark(1), () => {});
    cardBlob().then(b => { if (b) { saveBlob(b, false); mark(0); } });
    mark(2); $('#fd', el).hidden = false; $('.finish', el).classList.add('pulse');
  };
}
function pageDone(el) {
  const name = clean(lang === 'en' && card.nameEn ? card.nameEn : card.name, 48);
  const msg = t('doneMsg')[card.track || 'talent'];
  el.innerHTML = `<section class="done"><svg class="tw" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">${['#c9a86a', '#a8874f', '#155a45', '#0f4a39', '#0b3b2e'].map((c, i) => `<path d="M0 ${300} L0 ${70 + i * 46} L120 ${20 + i * 46} Q520 ${50 + i * 46} 1200 ${160 + i * 40} L1200 300Z" fill="${c}"/>`).join('')}</svg>
    <div class="done-in"><svg class="mk" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="32" r="15" fill="#c9a86a"/><path d="${MARK.body}" fill="#f4efe4"/><path d="${MARK.s1}" stroke="#0b3b2e" stroke-width="4" fill="none" stroke-linecap="round"/><path d="${MARK.s2}" stroke="#0b3b2e" stroke-width="4" fill="none" stroke-linecap="round"/><path d="${MARK.cliff}" stroke="#c9a86a" stroke-width="6"/></svg>
    <blockquote><p>«${esc(t('quote'))}»</p><footer>${esc(t('quoteBy'))}<span>${esc(t('quoteSrc'))}</span></footer></blockquote>
    <div class="msg"><h2>${esc(t('doneHi'))}${name ? (lang === 'en' ? ', ' : ' ') + esc(name) : ''}</h2><p>${esc(msg)}</p></div>
    <div class="acts"><a class="btn sand" href="#start">${esc(t('doneAgain'))}</a><a class="btn" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(CONFIG.url)}">${esc(t('doneShare'))}</a>${card.track ? `<a class="btn" href="#result">${esc(t('doneBack'))}</a>` : ''}</div>
    <p class="tag">#أنا_كفاءة_سعودية · #IAmSaudiTalent</p></div></section>`;
}

/* ---------- Directory (feature-flagged) ---------- */
const norm = s => String(s || '').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean).map(w => w.length > 4 && w.startsWith('ال') ? w.slice(2) : w).join(' ');
const SYN = [['hr', 'human resources', 'موارد بشريه', 'اتش ار', 'شؤون موظفين'], ['استقطاب', 'توظيف', 'recruiter', 'recruitment', 'talent acquisition', 'ta'], ['developer', 'مطور', 'مبرمج', 'programmer', 'software', 'برمجيات', 'برمجه', 'programming'], ['data', 'بيانات', 'داتا', 'analytics', 'تحليل'], ['ai', 'ذكاء اصطناعي', 'machine learning', 'تعلم اله'], ['ux', 'تجربه مستخدم', 'user experience', 'ui', 'واجهات'], ['project', 'مشروع', 'مشاريع', 'pm', 'projects'], ['marketing', 'تسويق'], ['finance', 'ماليه', 'محاسبه', 'accounting', 'مالي'], ['cyber', 'سيبراني', 'security', 'امن', 'cybersecurity'], ['engineer', 'مهندس', 'هندسه', 'engineering'], ['manager', 'مدير', 'اداره', 'management']].map(g => g.map(norm));
const expand = term => { const out = new Set([term]); for (const g of SYN) if (g.some(x => x === term || (term.length > 2 && (x.includes(term) || term.includes(x))))) g.forEach(x => out.add(x)); return [...out]; };
const DEMO = [
  ['ريم الحربي', 'Reem Alharbi', 'محللة بيانات', 'Data Analyst', 'data', 'early', 'c0', ['s0', 's21', 's5'], 'open', 'أحوّل البيانات إلى قرارات واضحة.'],
  ['عبدالله القحطاني', 'Abdullah Alqahtani', 'مهندس برمجيات', 'Software Engineer', 'it', 'mid', 'c1', ['s6', 's17', 's4'], 'seeking', 'أبني أنظمة موثوقة تخدم ملايين المستخدمين.'],
  ['نوف الشمري', 'Nouf Alshammari', 'أخصائية استقطاب', 'Talent Acquisition Specialist', 'hr', 'mid', 'c4', ['s14', 's3', 's10'], 'open', 'أربط المواهب بالفرص المناسبة لها.'],
  ['ماجد العتيبي', 'Majed Alotaibi', 'مدير مشاريع', 'Project Manager', 'ops', 'manager', 'c0', ['s1', 's20', 's22'], '', 'أقود الفرق لتسليم المشاريع في وقتها.'],
  ['لمى الزهراني', 'Lama Alzahrani', 'مصممة تجربة مستخدم', 'UX Designer', 'design', 'early', 'c1', ['s7', 's22', 's3'], 'seeking', 'أصمم تجارب رقمية واضحة وإنسانية.'],
  ['فهد المطيري', 'Fahad Almutairi', 'محلل أمن سيبراني', 'Cybersecurity Analyst', 'cyber', 'senior', 'c6', ['s18', 's5', 's4'], 'busy', 'أحمي الأنظمة قبل أن تُستهدف.'],
  ['سارة الغامدي', 'Sarah Alghamdi', 'طالبة هندسة صناعية', 'Industrial Engineering Student', 'eng', 'student', 'c10', ['s4', 's0', 's22'], 'open', 'أبحث عن طرق أذكى لتشغيل المصانع.'],
  ['تركي الدوسري', 'Turki Aldossari', 'مسؤول تسويق رقمي', 'Digital Marketing Lead', 'mkt', 'mid', 'c4', ['s8', 's16', 's0'], '', 'أحوّل القصص إلى حملات تصل للناس.'],
  ['هيفاء السبيعي', 'Haifa Alsubaie', 'محاسبة', 'Accountant', 'fin', 'grad', 'c13', ['s13', 's5', 's2'], 'seeking', 'أهتم بدقة الأرقام ووضوح التقارير.'],
  ['خالد العنزي', 'Khalid Alanazi', 'مدرب تقني', 'Technical Trainer', 'edu', 'senior', 'c12', ['s15', 's21', 's3'], 'open', 'أبسّط التقنية لمن يتعلمها أول مرة.']
].map((r, i) => ({ id: 'demo' + i, demo: true, nameAr: r[0], nameEn: r[1], titleAr: r[2], titleEn: r[3], field: r[4], stage: r[5], city: r[6], skills: r[7], readiness: r[8], value: r[9] }));
const daySeed = () => { const d = new Date(); return d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate(); };
const hash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function searchDir(list, f) {
  const terms = norm(f.q).split(' ').filter(Boolean);
  return list.filter(p => (!f.field || p.field === f.field) && (!f.city || p.city === f.city) && (!f.stage || p.stage === f.stage) && (!f.ready || p.readiness === f.ready) && (!f.skill || p.skills.includes(f.skill)))
    .map(p => {
      const sk = p.skills.map(s => byId(SKILLS, s)).filter(Boolean), fi = byId(FIELDS, p.field);
      const title = norm([p.titleAr, p.titleEn].join(' ')), hay = norm([p.nameAr, p.nameEn, p.value, fi?.ar, fi?.en, ...sk.flatMap(s => [s.ar, s.en])].join(' '));
      let score = 0;
      for (const tm of terms) { const ex = expand(tm); if (ex.some(x => title.includes(x))) score += 3; else if (ex.some(x => hay.includes(x))) score += 1; else return null; }
      return { p, score, tie: hash(p.id + daySeed()) };
    }).filter(Boolean).sort((a, b) => b.score - a.score || a.tie - b.tie).map(x => x.p);
}
function pageDirectory(el) {
  const demo = CONFIG.features.directoryDemo && sessionDemo;
  if (!CONFIG.features.directory && !demo) {
    el.innerHTML = `<section class="band"><div class="wrap prose"><h1>${esc(t('dirTitle'))}</h1><p>${esc(t('dirSub'))}</p><p class="note">${esc(t('dirOff'))}</p><div class="acts"><a class="btn pri" href="#talent">${esc(t('tTalent'))}</a>${CONFIG.features.directoryDemo ? `<button class="btn" id="dm">${esc(t('dirDemoBtn'))}</button>` : ''}</div></div></section>`;
    const dm = $('#dm', el); if (dm) dm.onclick = () => { sessionDemo = true; pageDirectory(el); };
    return;
  }
  const f = { q: '', field: '', city: '', stage: '', ready: '', skill: '' };
  el.innerHTML = `<section class="band"><div class="wrap"><h1 style="font-size:clamp(30px,4vw,46px)">${esc(t('dirTitle'))}</h1><p class="muted">${esc(t('dirSub'))}</p>${demo ? `<p class="demo">${esc(t('demoBanner'))}</p>` : ''}
    <div class="dbar"><input class="inp q" id="dq" type="search" placeholder="${esc(t('q'))}" aria-label="${esc(t('q'))}">${fieldSelect('dfield', '', FIELDS, t('field') + ': ' + t('all'))}${fieldSelect('dcity', '', CITIES, t('city') + ': ' + t('all'))}${fieldSelect('dstage', '', STAGES, t('exp') + ': ' + t('all'))}${fieldSelect('dready', '', READY, t('ready') + ': ' + t('all'))}${fieldSelect('dskill', '', SKILLS, t('skills') + ': ' + t('all'))}</div>
    <p class="small muted" id="dcount" aria-live="polite"></p><div class="grid" id="dg"></div><p class="small muted">${esc(t('sortNote'))}</p></div></section>`;
  const draw = () => {
    const res = searchDir(DEMO, f); $('#dcount', el).textContent = `${res.length} ${t('results')}`;
    $('#dg', el).innerHTML = res.length ? res.map(p => { const sk = p.skills.map(s => lbl(byId(SKILLS, s))); const r = byId(READY, p.readiness); return `<article class="pc"><h3>${esc(lang === 'en' ? p.nameEn : p.nameAr)}</h3><span class="t">${esc(lang === 'en' ? p.titleEn : p.titleAr)}</span><span class="small muted">${esc([lbl(byId(FIELDS, p.field)), lbl(byId(STAGES, p.stage)), lbl(byId(CITIES, p.city))].filter(Boolean).join(' · '))}</span><p style="margin:4px 0">${esc(p.value)}</p><div class="tags">${sk.map(s => `<span>${esc(s)}</span>`).join('')}</div>${r ? `<span class="small">◆ ${esc(lbl(r))}</span>` : ''}<span class="li">${p.demo ? `<button class="btn" disabled>${esc(t('liDemo'))}</button>` : `<a class="btn pri" target="_blank" rel="noopener nofollow" href="${esc(p.linkedin)}">${esc(t('liOpen'))}</a>`}</span></article>`; }).join('') : `<div class="empty" style="grid-column:1/-1">${esc(t('noRes'))}</div>`;
  };
  $('#dq', el).addEventListener('input', e => { f.q = e.target.value.slice(0, 80); draw(); });
  for (const [id, k] of [['dfield', 'field'], ['dcity', 'city'], ['dstage', 'stage'], ['dready', 'ready'], ['dskill', 'skill']]) $('#' + id, el).onchange = e => { f[k] = e.target.value; draw(); };
  draw();
}
let sessionDemo = false;
function pageSupporters(el) {
  el.innerHTML = `<section class="band"><div class="wrap prose"><h1>${esc(t('supTitle'))}</h1><p>${esc(t('supSub'))}</p>${CONFIG.features.supporters ? '' : `<p class="note">${esc(t('supOff'))}</p>`}<div class="acts"><a class="btn pri" href="#support">${esc(t('tSupport'))}</a></div></div></section>`;
}

/* ---------- Static pages ---------- */
const PAGES = {
  about: {
    ar: `<h1>القصة وراء Beyond</h1><p>انطلقت Beyond من اهتمام ثامر الشهري بالموارد البشرية والاستقطاب، وبتطوير ظهور الكفاءات السعودية. الفكرة بسيطة: كثير من الكفاءات تملك قدرات حقيقية لا تظهر بالقدر الذي تستحقه، وكثير ممن يبحثون عن المواهب لا يعرفون أين يجدونها.</p><p>لذلك صُممت Beyond لتكون مساحة إيجابية يعبّر فيها كل سعودي عن قدراته بثقة، ويعلن فيها الداعمون دعمهم، ويُظهر فيها مختصو الاستقطاب اهتمامهم باكتشاف المواهب. المشاركون هم أبطال المبادرة.</p><h2>ما الذي ليست عليه Beyond</h2><ul><li>ليست منصة توظيف، ولا بديلًا عن LinkedIn، ولا نظام تتبع متقدمين.</li><li>لا تستقبل السير الذاتية، ولا تنشر وظائف، ولا تقيّم الأشخاص أو ترتبهم.</li><li>مبادرة مستقلة وغير حكومية، ولا تدّعي أي شراكة أو اعتماد من جهة رسمية.</li></ul><h2>رسالتنا</h2><p>الكفاءة السعودية تستحق أن تُكتشف، دون الانتقاص من أي جنسية أو فئة أخرى.</p><h2>المؤسس</h2><p>ثامر الشهري — صاحب فكرة المبادرة. <a href="${CONFIG.founderUrl}" target="_blank" rel="noopener">thameralshehri.sa</a></p>`,
    en: `<h1>The Story Behind Beyond</h1><p>Beyond grew out of Thamer Alshehri’s interest in human resources, talent acquisition and raising the visibility of Saudi talent. The idea is simple: many talented people have real abilities that aren’t as visible as they deserve, and many people looking for talent don’t know where to find it.</p><p>Beyond is a positive space where every Saudi can express their abilities with confidence, supporters can declare their support, and talent professionals can show their interest in discovering talent. Participants are the heroes of this initiative.</p><h2>What Beyond is not</h2><ul><li>Not a job board, not a LinkedIn replacement, not an applicant tracking system.</li><li>It does not collect CVs, post jobs, or score or rank people.</li><li>An independent, non-governmental initiative that claims no partnership with or endorsement by any official body.</li></ul><h2>Our message</h2><p>Saudi talent deserves to be discovered — without diminishing any other nationality or group.</p><h2>Founder</h2><p>Thamer Alshehri — the person behind the idea. <a href="${CONFIG.founderUrl}" target="_blank" rel="noopener">thameralshehri.sa</a></p>`
  },
  privacy: {
    ar: `<h1>سياسة الخصوصية</h1><p class="muted small">آخر تحديث: ديسمبر 2026 · نسخة أولى قيد المراجعة النظامية</p><p class="note">صُممت Beyond وفق مبدأي الخصوصية بالتصميم والخصوصية الافتراضية. هذه السياسة لا تدّعي امتثالًا نظاميًا كاملًا، وهي قيد المراجعة وفق نظام حماية البيانات الشخصية السعودي ولائحته التنفيذية.</p><h2>ما الذي نجمعه</h2><p>في النسخة الحالية لا نجمع أي بيانات شخصية. تُنشأ البطاقة وتُرسم وتُنزّل بالكامل داخل متصفحك، ولا تُرسل بياناتك أو صورتك إلى أي خادم.</p><h2>ما الذي يُحفظ على جهازك</h2><ul><li>تفضيل اللغة، في التخزين المحلي للمتصفح.</li><li>مسودة بطاقتك، في تخزين الجلسة المؤقت، وتُمحى عند إغلاق التبويب.</li></ul><p>تستطيع حذفها في أي وقت من صفحة <a href="#manage">إدارة بطاقتي</a>.</p><h2>الصورة الشخصية</h2><p>تُقص الصورة وتُعاد معالجتها داخل جهازك، وتُزال منها البيانات الوصفية مثل الموقع الجغرافي، ولا تُرفع إلى أي خادم.</p><h2>ما لا نجمعه أبدًا</h2><p>الهوية الوطنية، رقم الجوال، تاريخ الميلاد، الراتب، العنوان، البيانات الصحية، كلمات مرور LinkedIn، والسير الذاتية الكاملة. ولا نجمع بيانات LinkedIn آليًا.</p><h2>الدليل العام (غير مفعّل)</h2><p>عند تفعيله مستقبلًا: الانضمام اختياري بموافقة مستقلة وواضحة، مع معاينة دقيقة لما سيظهر للعامة قبل النشر. نطلب البريد الإلكتروني فقط للتحقق وإدارة البطاقة، ولا يظهر للعامة أبدًا. ستُحدد مدة الاحتفاظ ومكان استضافة البيانات وأي نقل لها خارج المملكة في تحديث لهذه السياسة قبل التفعيل.</p><h2>الإقرار بالجنسية</h2><p>عبارة «كفاءة سعودية» تعتمد على إقرار المشارك، ولا تتحقق Beyond من الجنسية أو المؤهلات أو الخبرات.</p><h2>المحتوى المنشور خارج الموقع</h2><p>الصور التي تنزّلها وتنشرها في LinkedIn أو غيره تخضع لسياسات تلك المنصات، وحذفها من Beyond لا يحذفها من هناك.</p><h2>التواصل وطلبات البيانات</h2><p>${esc(CONFIG.email)}</p>`,
    en: `<h1>Privacy Policy</h1><p class="muted small">Last updated: December 2026 · First version, pending legal review</p><p class="note">Beyond follows privacy by design and privacy by default. This policy does not claim full regulatory compliance; it is under review against the Saudi Personal Data Protection Law (PDPL) and its implementing regulations.</p><h2>What we collect</h2><p>In the current version we collect no personal data. Your card is created, drawn and downloaded entirely inside your browser; your data and photo are never sent to a server.</p><h2>What is stored on your device</h2><ul><li>Your language preference, in the browser’s local storage.</li><li>Your card draft, in temporary session storage, cleared when you close the tab.</li></ul><p>You can delete both anytime from <a href="#manage">Manage my card</a>.</p><h2>Your photo</h2><p>Your photo is cropped and re-encoded on your device, which strips metadata such as location, and is never uploaded.</p><h2>What we never collect</h2><p>National ID, phone number, date of birth, salary, address, health data, LinkedIn passwords or full CVs. We never scrape LinkedIn.</p><h2>Public directory (not active)</h2><p>When activated: joining is optional with separate, explicit consent and an exact preview of what will be public. Email is requested only for verification and card management and is never public. Retention periods, hosting location and any transfer outside the Kingdom will be set out in an update to this policy before launch.</p><h2>Nationality declaration</h2><p>“Saudi Talent” relies on the participant’s own declaration. Beyond does not verify nationality, qualifications or experience.</p><h2>Content shared elsewhere</h2><p>Images you download and post on LinkedIn or elsewhere are governed by those platforms. Deleting them from Beyond does not remove them there.</p><h2>Contact and data requests</h2><p>${esc(CONFIG.email)}</p>`
  },
  terms: {
    ar: `<h1>شروط الاستخدام</h1><p class="muted small">آخر تحديث: ديسمبر 2026</p><ul><li>Beyond خدمة مجانية ومستقلة وغير حكومية، ولا تمثل أي جهة رسمية.</li><li>أنت مسؤول عن صحة ما تكتبه في بطاقتك. لا تنتحل شخصية غيرك، ولا تختلق مؤهلات أو إنجازات أو أرقامًا.</li><li>بطاقة «كفاءة سعودية» مخصصة للمواطنين السعوديين وتعتمد على إقرارك.</li><li>لا تعني بطاقة الدعم أي التزام بالتوظيف أو تقديم خدمة، ولا تعني بطاقة الاكتشاف وجود شواغر فعلية أو صفة توظيف معتمدة.</li><li>الهوية المهنية في البطاقة تعبيرية فقط، وليست تقييمًا علميًا أو نفسيًا، ولا تُستخدم في قرارات التوظيف.</li><li>يُمنع استخدام الموقع لنشر محتوى مسيء أو تمييزي أو مضلل، أو للإساءة لأي جنسية أو فئة.</li><li>يُمنع جمع بيانات الموقع آليًا أو إساءة استخدام الدليل عند تفعيله.</li><li>نحتفظ بحق إخفاء أي محتوى مخالف عند تفعيل الخصائص العامة.</li><li>تُقدَّم الخدمة «كما هي» دون ضمانات بنتائج مهنية أو وظيفية.</li></ul><p>للتواصل: ${esc(CONFIG.email)}</p>`,
    en: `<h1>Terms of Use</h1><p class="muted small">Last updated: December 2026</p><ul><li>Beyond is a free, independent, non-governmental service and does not represent any official body.</li><li>You are responsible for the accuracy of your card. Do not impersonate others or invent qualifications, achievements or numbers.</li><li>“Saudi Talent” cards are for Saudi citizens and rely on your declaration.</li><li>A support card implies no commitment to hire or provide services. A discover card implies no open positions or certified recruiter status.</li><li>The professional identity on a card is expressive only — not a scientific or psychological assessment — and is never used for hiring decisions.</li><li>Do not use the site for offensive, discriminatory or misleading content, or to disparage any nationality or group.</li><li>Automated scraping and misuse of the directory are prohibited.</li><li>We may hide violating content once public features are active.</li><li>The service is provided “as is”, with no guarantee of career or job outcomes.</li></ul><p>Contact: ${esc(CONFIG.email)}</p>`
  }
};
function pageStatic(el, key) { el.innerHTML = `<section class="band"><article class="prose">${PAGES[key][lang]}</article></section>`; }
function pageManage(el) {
  el.innerHTML = `<section class="band"><div class="prose"><h1>${esc(t('manTitle'))}</h1><p>${esc(t('manBody'))}</p><p class="note">${esc(t('manFuture'))}</p><p>${esc(t('offsite'))}</p><button class="btn pri" id="wp">${esc(t('wipe'))}</button></div></section>`;
  $('#wp', el).onclick = () => { store.wipe(); card = blank('talent'); view = { theme: 'najd', clang: lang, qr: false, hd: true }; stepIdx = 0; toast(t('wiped')); };
}
function pageReport(el) {
  el.innerHTML = `<section class="band"><div class="prose"><h1>${esc(t('repTitle'))}</h1><p>${esc(t('repSub'))}</p><form id="rf"><div class="fld"><label for="rt">${esc(t('repType'))}</label><select class="inp" id="rt">${t('repTypes').map(x => `<option>${esc(x)}</option>`).join('')}</select></div>${txt('rl', t('repLink'), '', '', 300)}${txt('rd', t('repDetails'), '', '', 1000, false, true)}<button class="btn pri">${esc(t('repSend'))}</button></form><p class="note small">${esc(t('repMail'))} <b dir="ltr">${esc(CONFIG.email)}</b><br>${esc(t('repNote'))}</p></div></section>`;
  $('#rf', el).onsubmit = e => { e.preventDefault(); const body = `${$('#rt').value}\n\n${clean($('#rl').value, 300)}\n\n${String($('#rd').value).slice(0, 1000)}`; location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Beyond report: ' + $('#rt').value)}&body=${encodeURIComponent(body)}`; };
}

/* ---------- Router ---------- */
const ROUTES = { home: pageHome, start: pageStart, talent: el => pageWizard(el, 'talent'), support: el => pageWizard(el, 'support'), discover: el => pageWizard(el, 'discover'), result: pageResult, done: pageDone, directory: pageDirectory, supporters: pageSupporters, about: el => pageStatic(el, 'about'), privacy: el => pageStatic(el, 'privacy'), terms: el => pageStatic(el, 'terms'), manage: pageManage, report: pageReport };
let lastRoute = '';
function route() {
  document.querySelectorAll('.modal').forEach(m => m.remove());
  const r = location.hash.slice(1) || 'home';
  if (r === 'how') { if (lastRoute !== 'home') { lastRoute = 'home'; chrome(); renderInto('home').then(() => $('#how')?.scrollIntoView()); } else $('#how')?.scrollIntoView({ behavior: 'smooth' }); return; }
  if (['talent', 'support', 'discover'].includes(r) && card.track !== r) stepIdx = 0;
  chrome(); lastRoute = r; renderInto(r);
  if (r !== 'home') scrollTo({ top: 0 });
  const titles = { talent: t('tTalent'), support: t('tSupport'), discover: t('tDiscover'), directory: t('dirTitle'), supporters: t('supTitle'), privacy: t('privacy'), terms: t('terms'), about: t('storyTitle'), result: t('resTitle'), done: t('doneHi') };
  document.title = (titles[r] ? titles[r] + ' — ' : '') + 'Beyond · ' + (lang === 'en' ? 'I Am Saudi Talent' : 'أنا كفاءة سعودية');
}
async function renderInto(r) {
  const old = $('#app'), el = old.cloneNode(false); old.replaceWith(el);
  const fn = ROUTES[r]; if (!fn) { el.innerHTML = `<section class="band"><div class="prose"><h1>${esc(t('notFound'))}</h1><a class="btn pri" href="#home">${esc(t('home'))}</a></div></section>`; return; }
  await fn(el);
}
addEventListener('hashchange', route);
route();
}
