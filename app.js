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
  features: { directory: true, supporters: true, publicCards: true }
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
  L('jobseeker', 'باحث عن عمل', 'Job Seeker'), L('it', 'تقنية المعلومات', 'Information Technology'), L('data', 'البيانات والذكاء الاصطناعي', 'Data & AI'),
  L('cyber', 'الأمن السيبراني', 'Cybersecurity'), L('hr', 'الموارد البشرية والاستقطاب', 'HR & Talent Acquisition'),
  L('fin', 'المالية والمحاسبة', 'Finance & Accounting'), L('eng', 'الهندسة', 'Engineering'),
  L('health', 'الصحة', 'Healthcare'), L('edu', 'التعليم والتدريب', 'Education & Training'),
  L('mkt', 'التسويق والاتصال', 'Marketing & Communications'), L('sales', 'المبيعات وتطوير الأعمال', 'Sales & Business Development'),
  L('law', 'القانون', 'Law'), L('scm', 'سلاسل الإمداد والخدمات اللوجستية', 'Supply Chain & Logistics'),
  L('energy', 'الطاقة والصناعة', 'Energy & Industry'), L('tour', 'السياحة والضيافة', 'Tourism & Hospitality'),
  L('design', 'التصميم والإبداع', 'Design & Creative'), L('ops', 'الإدارة والعمليات', 'Management & Operations'),
  L('consult', 'الاستشارات', 'Consulting'), L('ent', 'ريادة الأعمال', 'Entrepreneurship'),
  L('media', 'الإعلام وصناعة المحتوى', 'Media & Content'), L('gov', 'السياسات والقطاع غير الربحي', 'Policy & Non-profit'),
  L('pr', 'العلاقات العامة', 'Public Relations'), L('proc', 'المشتريات والعقود', 'Procurement & Contracts'), L('qa', 'الجودة والتميز المؤسسي', 'Quality & Excellence'), L('nurse', 'التمريض', 'Nursing'), L('pharma', 'الصيدلة', 'Pharmacy'),
  L('arch', 'العمارة والتصميم الداخلي', 'Architecture & Interiors'), L('realestate', 'العقار والإنشاءات', 'Real Estate & Construction'), L('aviation', 'الطيران', 'Aviation'), L('sport', 'الرياضة', 'Sports'), L('agri', 'الزراعة والبيئة', 'Agriculture & Environment'),
  L('gaming', 'الألعاب والرياضات الإلكترونية', 'Gaming & Esports'), L('cs', 'خدمة العملاء', 'Customer Service'), L('lang', 'الترجمة واللغات', 'Translation & Languages'), L('research', 'البحث العلمي', 'Scientific Research'), L('admin', 'الإدارة المكتبية', 'Office Administration'),
  L('security', 'الأمن والسلامة', 'Safety & Security'), L('arts', 'الفنون والثقافة', 'Arts & Culture')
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
  tTalent: 'أنا كفاءة سعودية', tTalentD: 'لكل سعودي وسعودية، من الطالب إلى القيادي. اعتزاز بما تقدمه في مكانك اليوم، ومشاركتك لا تعني أنك تبحث عن وظيفة.',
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
  s2: 'أين تصنع أثرك؟', s2q: 'مجالك ومسماك ومرحلتك المهنية.', field: 'المجال', fieldOther: 'مجالك', fieldOtherPh: 'اكتب مجالك', fieldOtherOpt: '✎ مجالي غير موجود، سأكتبه', fieldPick: 'اختر مجالك',
  title: 'المسمى الحالي أو المستهدف', titlePh: 'مثال: محللة بيانات، طالب هندسة برمجيات، مدير موارد بشرية', stage: 'المرحلة المهنية', city: 'المدينة', cityNone: 'لا أريد إظهار المدينة',
  s3: 'ما الذي تجيده؟', s3q: 'اختر حتى خمس مهارات تستخدمها باستمرار، وأضف مهارتك الخاصة.', skills: 'أبرز المهارات', addSkill: 'أضف مهارة', addSkillPh: 'مثال: Power BI',
  problems: 'ما نوع المشكلات التي تستمتع بحلها؟', problemsHint: 'اختر حتى ثلاثة. سنقترح لك هوية مهنية منها.',
  s4: 'ماذا تستطيع أن تقدم لسوق العمل السعودي؟', s4q: 'اكتب جملة صادقة تصف القيمة التي تضيفها. استعن بالاقتراح ثم عدّله بكلماتك.',
  value: 'القيمة التي أقدمها', suggest: 'اقترح صياغة من إجاباتي', valuePh: 'مثال: أحوّل البيانات المعقدة إلى قرارات واضحة تساعد الفرق على التقدم بثقة.',
  helpers: ['ما المهارة التي يطلبك الناس من أجلها؟', 'ما المشكلة التي تحلها أسرع من غيرك؟', 'كيف تصف أسلوبك في العمل بكلمتين؟'],
  ach: 'أبرز إنجاز أو مشروع', achPh: 'مثال: قدت مشروع تخرج لأتمتة جدولة المختبرات', amb: 'الطموح المهني: أين تريد أن تصنع أثرًا؟', ambPh: 'مثال: أن أسهم في بناء منتجات رقمية سعودية عالمية',
  noFab: 'اكتب ما يمثلك فعلًا، ولا تضف أرقامًا أو إنجازات غير دقيقة.',
  s5: 'هويتك المهنية', s5q: 'اقترحنا هوية بناءً على اختياراتك. اختر ما يمثلك أكثر.', archNote: 'هوية تعبيرية للبطاقة فقط، وليست اختبارًا نفسيًا أو تقييمًا للكفاءة، ولا تُستخدم في ترتيب أو تقييم أحد.',
  suggested: 'مقترحة لك', ready: 'حالة الاستعداد للفرص', readyNone: 'لا أريد إظهارها', readyHint: 'اختيارية ومخفية افتراضيًا. البطاقة إعلان اعتزاز بقدراتك، لا إعلان بحث عن عمل.', linkedin: 'رابط LinkedIn', linkedinHint: 'اختياري الآن، ومطلوب عند الانضمام إلى الدليل لاحقًا.',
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
  saveHint: 'إن لم يبدأ التنزيل تلقائيًا، اضغط مطولًا على الصورة (أو انقر بالزر الأيمن) واختر «حفظ الصورة».', close: 'إغلاق',
  afterTalent: 'ادعُ من يؤمن بالمواهب الوطنية لدعم ظهورها', afterSupport: 'أنشئ بطاقة كفاءتك، أو اكتشف الكفاءات', afterDiscover: 'تصفّح دليل الكفاءات عند تفعيله',
  nextTitle: 'أكمل الحلقة', copied: 'تم النسخ', copyManual: 'حدد النص وانسخه يدويًا', downloaded: 'جارٍ التنزيل',
  // validation
  eName: 'اكتب اسمك (حرفان على الأقل).', eTitle: 'اكتب مسماك المهني.', eStage: 'اختر مرحلتك المهنية.', eField: 'اختر مجالك.', eSkills: 'اختر مهارة واحدة على الأقل.',
  eValue: 'اكتب جملة القيمة (15 حرفًا على الأقل).', eDeclare: 'الإقرار مطلوب لإنشاء بطاقة كفاءة سعودية.', eLi: 'أدخل رابط ملف LinkedIn صحيحًا يبدأ بـ linkedin.com/in/', eWays: 'اختر طريقة دعم واحدة على الأقل.',
  eMsg: 'اختر رسالة أو اكتب رسالتك.', eInterests: 'اختر مجالًا واحدًا على الأقل.', ePhoto: 'الملف ليس صورة مدعومة أو حجمه أكبر من 15 ميجابايت.', eMax: 'وصلت إلى الحد الأقصى.',
  // directory
  dirTitle: 'دليل الكفاءات السعودية', dirSub: 'دليل مهني اختياري يتيح اكتشاف الكفاءات والوصول إليها مباشرة عبر LinkedIn. لا سير ذاتية، ولا طلبات توظيف، ولا تقييمات.',
  q: 'ابحث بالاسم أو المهارة أو المسمى، بالعربية أو الإنجليزية', all: 'الكل', exp: 'مستوى الخبرة', results: 'نتيجة', noRes: 'لا توجد نتائج مطابقة. جرّب كلمات أخرى أو أزل بعض الفلاتر.',
  liOpen: 'افتح ملف LinkedIn', sortNote: 'النتائج مرتبة حسب الصلة بالبحث، مع تدوير عادل للملفات المتقاربة. لا ترتيب حسب الشعبية.',
  supTitle: 'داعمو الكفاءات السعودية', supSub: 'رسائل دعم من أشخاص اختاروا الظهور بموافقتهم. الظهور هنا لا يعني شراكة أو رعاية أو التزامًا بالتوظيف.',
  // manage & report
  manTitle: 'إدارة بطاقتي',
  wipe: 'احذف كل بيانات Beyond من هذا المتصفح', wiped: 'تم حذف بياناتك من هذا المتصفح.',
  offsite: 'تنبيه: حذف البطاقة من Beyond لا يحذف الصور التي سبق نشرها أو مشاركتها خارج الموقع، مثل منشوراتك في LinkedIn.',
  repTitle: 'الإبلاغ عن إساءة أو انتحال', repSub: 'إن رأيت بطاقة تنتحل شخصية أحد، أو تحتوي على محتوى مسيء أو مضلل، أبلغنا وسنراجعها.',
  repType: 'نوع البلاغ', repTypes: ['انتحال شخصية', 'محتوى مسيء', 'معلومات مضللة', 'طلب حذف بياناتي', 'أخرى'], repLink: 'رابط البطاقة أو وصفها', repDetails: 'التفاصيل',
  repSend: 'جهّز رسالة البلاغ', repMail: 'سيُفتح تطبيق البريد برسالة جاهزة إلى:', repNote: 'لا نطلب أي بيانات شخصية غير ضرورية لمعالجة البلاغ.',

  l0: 'بأي لغة تريد بطاقتك؟', l0q: 'اختر لغة البطاقة أولًا ليُصمَّم كل شيء على مقاسها. تستطيع تغييرها لاحقًا.',
  langs: [['ar', 'عربية', 'تصميم عربي كامل من اليمين إلى اليسار'], ['en', 'English', 'تصميم إنجليزي كامل، وتُترجم الخيارات الجاهزة تلقائيًا'], ['bi', 'ثنائية اللغة', 'العربية أولًا، مع اسمك ومسماك بالإنجليزية']],
  nameEn: 'الاسم بالإنجليزية', titleEnL: 'المسمى بالإنجليزية', nameEnPh: 'Noura Alabdullah', titleEnPh: 'Data Analyst',
  shareHead: 'انشر بطاقتك على LinkedIn', shareSub: 'ضغطة واحدة تجهّز كل شيء.', shareGo: 'انشر على LinkedIn',
  flow: ['احفظ بطاقتك أولًا من زر «حفظ الصورة فقط» (في الآيفون: اضغط مطولًا عليها ثم «إضافة إلى الصور»)', 'اضغط «انشر على LinkedIn»: يفتح المنشور والنص مكتوب فيه', 'أضف صورة البطاقة من أيقونة الصور، ثم «نشر»'], flowDone: 'فتحنا لك LinkedIn والنص جاهز فيه ومنسوخ أيضًا. أضف صورة البطاقة اللي حمّلتها، واضغط «نشر».', saveStep: '١ احفظ البطاقة في الصور', pasteToast: 'النص منسوخ، الصقه في LinkedIn', postTitle: 'نص منشورك', postSub: 'اختر الأسلوب اللي يناسبك، وعدّل عليه إن حبيت.', dlTitle: 'حمّل بطاقتك', dlSub: 'بدقة عالية، جاهزة للنشر والطباعة.', dlBtn: 'احفظ البطاقة',
  joined: '{n} بطاقة صُنعت حتى الآن', introGo: 'ادخل إلى المبادرة', introKick: 'من كلمات سمو ولي العهد',
  cntTalent: 'في الدليل الآن: {n} من الكفاءات السعودية', cntSupport: 'انضم حتى الآن: {n} من داعمي الكفاءات السعودية',
  liSupHint: 'اختياري، ويظهر زر «افتح ملف LinkedIn» في بطاقتك ليتواصل معك الشباب والخريجون.',
  gainTitle: 'ماذا تضيف لك بطاقتك؟',
  gains: [['حضور مهني في ثوانٍ', 'بطاقة بتصميم احترافي تلخّص من أنت وما تقدمه، جاهزة للنشر على LinkedIn والطباعة، وبرمز QR يوصل لصفحتك.'],
    ['فرصة أن تُكتشف', 'بموافقتك تظهر في دليل الكفاءات السعودية، حيث يبحث مختصو الاستقطاب بالمجال والمدينة ويتواصلون معك مباشرة عبر LinkedIn.'],
    ['أثر يتجاوزك', 'كل بطاقة تُنشر تدعو كفاءة أخرى لتعرّف بنفسها. رشّح زميلًا باسمه وكن سببًا في ظهوره.']],
  endTitle: 'همّتك تستحق أن تُرى.', endSub: 'دقيقتان، بلا حساب ولا تكلفة، وبياناتك لا تغادر جهازك.', endAlt: 'أو اختر مسار الداعم أو الباحث عن الكفاءات',
  nomD: 'اكتب اسم زميل أو صديق يستحق أن يُرى، ونجهّز لك رسالة باسمه.', nomPh: 'اسمه، مثال: عبدالله', nomBtn: 'أرسلها لـ{n} عبر واتساب',
  nomText: 'يا {n}، صنعت بطاقتي المهنية في مبادرة #أنا_كفاءة_سعودية، وأشوفك من الكفاءات اللي تستحق تنعرض. سوّ بطاقتك في دقيقتين:', nomAgain: 'وصلت؟ رشّح شخصًا آخر 👏',
  moreOpts: 'المزيد', allArch: 'عرض كل الهويات', declareBy: 'بالضغط على «{b}» تقرّ بأنك مواطن سعودي، وأن المعلومات في بطاقتك صحيحة وتمثّلك.',
  liveTitle: 'كفاءات وداعمون انضموا بالفعل', liveAll: 'تصفّح الدليل', faqTitle: 'أسئلة قبل أن تبدأ',
  faq: [['هل مشاركتي تعني أني أبحث عن وظيفة؟', 'لا. البطاقة إعلان اعتزاز بقدراتك وبما تقدمه في مكانك اليوم. حالة «الاستعداد للفرص» اختيارية ومخفية افتراضيًا، ولا تظهر إلا إذا اخترتها بنفسك.'],
    ['من يرى بياناتي؟', 'لا أحد. البطاقة تُصنع داخل جهازك ولا تُرسل لأي خادم. لا تظهر في الدليل العام إلا إذا ضغطت «انشر بطاقتي» ووافقت صراحة، وتقدر تخفيها أو تحذفها متى شئت.'],
    ['هل هي مجانية؟ وهل أحتاج حسابًا؟', 'مجانية بالكامل، بلا حساب ولا رقم جوال ولا هوية وطنية. دقيقتان وتكون بطاقتك جاهزة.'],
    ['هل Beyond جهة حكومية أو منصة توظيف؟', 'لا هذه ولا تلك. هي مبادرة مستقلة لإبراز الكفاءات السعودية، ولا تستقبل سيرًا ذاتية ولا تنشر وظائف. التواصل يتم مباشرة عبر LinkedIn.'],
    ['أنا مدير أو صاحب عمل، كيف أشارك؟', 'اصنع بطاقة «أنا أدعم الكفاءات السعودية» وانشرها، وادعُ فريقك لصنع بطاقاتهم. وإن كنت تستقطب، فبطاقة «أنا أبحث» تجمع الكفاءات في تعليقات منشورك.']],
  cardHook: 'بطاقة صُنعت في دقيقتين ضمن مبادرة #أنا_كفاءة_سعودية. والدور الآن عليك.', cardHookBtn: 'اصنع بطاقتك الآن',
  resSteps: 'ثلاث خطوات وتكون بطاقتك على LinkedIn.', changeLook: 'غيّر التصميم أو اللغة', st1: 'احفظ بطاقتك', st2: 'اختر نص منشورك', st3: 'انشر على LinkedIn', st3d: 'يفتح LinkedIn والنص جاهز. أرفق صورة البطاقة اللي حفظتها، واضغط «نشر».', st4: 'ادعُ من يستحق', st4d: 'أرسل المبادرة لزميل أو صديق، فكل كفاءة تستحق أن تُرى.', waBtn: 'أرسلها عبر واتساب', waText: 'سويت بطاقتي المهنية ضمن مبادرة #أنا_كفاءة_سعودية. جرّبها، تاخذ دقيقتين ومجانية:', flowDoneDesk: 'فتحنا LinkedIn والنص جاهز في المنشور (وإن لم يظهر فهو منسوخ، الصقه بـ Ctrl+V). أرفق صورة البطاقة اللي حمّلتها، واضغط «نشر».', firstBtn: 'انسخ التعليق الأول', firstText: 'اصنع بطاقتك المهنية في دقيقتين، مجانًا: https://beyond.thameralshehri.sa',
  editText: 'عدّل نص المنشور', styles: ['قصة', 'هوية', 'همة'], finishBtn: 'أتممت مشاركتي', saveOnly: 'حفظ الصورة فقط', phoneBtn: 'احفظ بطاقة الجوال مع QR', phoneScanMe: 'امسح الرمز لتتعرّف عليّ', phoneScanJoin: 'امسح الرمز واصنع بطاقتك', phoneHint: 'في الآيفون: اضغط مطولًا على الصورة ثم «إضافة إلى الصور». في أندرويد: تحفظ تلقائيًا في التنزيلات. أظهرها في أي لقاء ليمسح الرمز من أمامك.',
  doneHi: 'شكرًا', quoteBy: 'صاحب السمو الملكي الأمير محمد بن سلمان بن عبدالعزيز آل سعود، ولي العهد رئيس مجلس الوزراء', quoteSrc: 'مبادرة مستقبل الاستثمار، الرياض 2018',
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
  tTalent: 'I Am Saudi Talent', tTalentD: 'For every Saudi, from student to executive. Pride in what you bring where you are today; taking part does not mean you are job hunting.',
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
  s2: 'Where do you make an impact?', s2q: 'Your field, title and career stage.', field: 'Field', fieldOther: 'Your field', fieldOtherPh: 'Type your field', fieldOtherOpt: '✎ My field isn’t listed, I’ll type it', fieldPick: 'Choose your field',
  title: 'Current or target title', titlePh: 'e.g. Data Analyst, Software Engineering Student, HR Manager', stage: 'Career stage', city: 'City', cityNone: 'Don’t show my city',
  s3: 'What are you good at?', s3q: 'Pick up to five skills you use all the time, or add your own.', skills: 'Top skills', addSkill: 'Add skill', addSkillPh: 'e.g. Power BI',
  problems: 'What kind of problems do you enjoy solving?', problemsHint: 'Pick up to three. We’ll suggest a professional identity from them.',
  s4: 'What can you offer the Saudi job market?', s4q: 'Write one honest sentence about the value you add. Use the suggestion, then make it yours.',
  value: 'The value I bring', suggest: 'Suggest wording from my answers', valuePh: 'e.g. I turn complex data into clear decisions that help teams move with confidence.',
  helpers: ['What skill do people come to you for?', 'Which problem do you solve faster than most?', 'How would you describe your work style in two words?'],
  ach: 'Top achievement or project', achPh: 'e.g. Led a graduation project automating lab scheduling', amb: 'Ambition: where do you want to make an impact?', ambPh: 'e.g. Helping build world-class Saudi digital products',
  noFab: 'Write what truly represents you. Don’t add inaccurate numbers or achievements.',
  s5: 'Your professional identity', s5q: 'We suggested an identity from your choices. Pick the one that fits you best.', archNote: 'An expressive identity for your card only — not a personality test or a competence assessment, and never used to rank anyone.',
  suggested: 'Suggested', ready: 'Openness to opportunities', readyNone: 'Don’t show', readyHint: 'Optional and hidden by default. Your card shows pride in your abilities, not a job search.', linkedin: 'LinkedIn profile URL', linkedinHint: 'Optional now; required if you later join the directory.',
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
  saveHint: 'If the download didn’t start, long-press the image (or right-click) and choose “Save image”.', close: 'Close',
  afterTalent: 'Invite people who believe in national talent to support it', afterSupport: 'Create your talent card, or discover talent', afterDiscover: 'Browse the directory once it opens',
  nextTitle: 'Keep the loop going', copied: 'Copied', copyManual: 'Select the text and copy it manually', downloaded: 'Downloading',
  eName: 'Enter your name (at least 2 characters).', eTitle: 'Enter your title.', eStage: 'Choose your career stage.', eField: 'Choose your field.', eSkills: 'Pick at least one skill.',
  eValue: 'Write your value sentence (at least 15 characters).', eDeclare: 'The declaration is required for a Saudi Talent card.', eLi: 'Enter a valid LinkedIn profile URL (linkedin.com/in/…).', eWays: 'Pick at least one way to support.',
  eMsg: 'Choose a message or write your own.', eInterests: 'Pick at least one field.', ePhoto: 'Unsupported image or larger than 15 MB.', eMax: 'Limit reached.',
  dirTitle: 'Saudi Talent Directory', dirSub: 'An optional professional directory for discovering Saudi talent and reaching them directly on LinkedIn. No CVs, no applications, no scores.',
  q: 'Search name, skill or title in Arabic or English', all: 'All', exp: 'Experience', results: 'results', noRes: 'No matches. Try other words or remove some filters.',
  liOpen: 'Open LinkedIn profile', sortNote: 'Results are ordered by relevance, with fair rotation among similar profiles. Never by popularity.',
  supTitle: 'Saudi Talent Supporters', supSub: 'Messages from people who chose to appear with separate consent. Appearing here implies no partnership, sponsorship or hiring commitment.',
  manTitle: 'Manage my card',
  wipe: 'Delete all Beyond data from this browser', wiped: 'Your data was deleted from this browser.',
  offsite: 'Note: deleting your card from Beyond does not delete images you already posted or shared elsewhere, such as your LinkedIn posts.',
  repTitle: 'Report abuse or impersonation', repSub: 'If a card impersonates someone or contains offensive or misleading content, let us know and we’ll review it.',
  repType: 'Report type', repTypes: ['Impersonation', 'Offensive content', 'Misleading information', 'Delete my data', 'Other'], repLink: 'Card link or description', repDetails: 'Details',
  repSend: 'Prepare report email', repMail: 'Your email app will open with a ready message to:', repNote: 'We never ask for personal data beyond what is needed to handle the report.',

  l0: 'Which language for your card?', l0q: 'Pick the card language first so everything is designed around it. You can change it later.',
  langs: [['ar', 'العربية', 'Fully Arabic, right-to-left design'], ['en', 'English', 'Fully English design; preset options translate automatically'], ['bi', 'Bilingual', 'Arabic first, with your name and title in English']],
  nameEn: 'Name in English', titleEnL: 'Title in English', nameEnPh: 'Noura Alabdullah', titleEnPh: 'Data Analyst',
  shareHead: 'Share your card on LinkedIn', shareSub: 'One tap gets everything ready.', shareGo: 'Share on LinkedIn',
  flow: ['Tap “Share on LinkedIn” and pick LinkedIn', 'A new post opens with your card attached', 'Long-press, “Paste”, then “Post”'], saveStep: '1 Save card to Photos', pasteToast: 'Text copied — paste it in LinkedIn', postTitle: 'Your post text', postSub: 'Pick the style that fits you, and edit it if you like.', dlTitle: 'Download your card', dlSub: 'High resolution, ready to post or print.', dlBtn: 'Save the card',
  joined: '{n} cards created so far', introGo: 'Enter the initiative', introKick: 'In the words of HRH the Crown Prince',
  cntTalent: '{n} Saudi talents in the directory now', cntSupport: '{n} supporters of Saudi talent so far',
  liSupHint: 'Optional. Adds an “Open LinkedIn profile” button to your card so young talent and graduates can reach you.',
  gainTitle: 'What does your card give you?',
  gains: [['A professional presence in seconds', 'A beautifully designed card that sums up who you are and what you bring, ready for LinkedIn and print, with a QR code to your page.'],
    ['A chance to be discovered', 'With your consent you appear in the Saudi talent directory, where recruiters search by field and city and reach you directly on LinkedIn.'],
    ['Impact beyond you', 'Every card shared invites another talent to step forward. Nominate a colleague by name and help them be seen.']],
  endTitle: 'Your ambition deserves to be seen.', endSub: 'Two minutes, no account, no cost, and your data never leaves your device.', endAlt: 'Or choose the supporter or recruiter track',
  nomD: 'Type the name of a colleague or friend who deserves to be seen, and we’ll prepare a message for them.', nomPh: 'Their name, e.g. Abdullah', nomBtn: 'Send to {n} on WhatsApp',
  nomText: '{n}, I just made my professional card with #IAmSaudiTalent, and you’re exactly the kind of talent people should see. Make yours in two minutes:', nomAgain: 'Sent? Nominate someone else 👏',
  moreOpts: 'More', allArch: 'Show all identities', declareBy: 'By tapping “{b}” you confirm you are a Saudi citizen and that the information on your card is accurate and represents you.',
  liveTitle: 'Talents and supporters who already joined', liveAll: 'Browse the directory', faqTitle: 'Questions before you start',
  faq: [['Does taking part mean I’m job hunting?', 'No. Your card shows pride in your abilities and what you bring where you are today. “Openness to opportunities” is optional and hidden by default.'],
    ['Who sees my data?', 'Nobody. The card is made on your device and never sent to a server. It appears in the public directory only if you tap “Publish my card” and explicitly agree — and you can hide or delete it anytime.'],
    ['Is it free? Do I need an account?', 'Completely free, no account, no phone number, no national ID. Two minutes and your card is ready.'],
    ['Is Beyond a government body or a job board?', 'Neither. It is an independent initiative to spotlight Saudi talent. It takes no CVs and posts no jobs; contact happens directly on LinkedIn.'],
    ['I’m a manager or business owner — how do I take part?', 'Create an “I Support Saudi Talent” card, share it, and invite your team to make theirs. If you recruit, an “I Discover” card gathers talent in your post’s comments.']],
  cardHook: 'a card made in two minutes with #IAmSaudiTalent. Now it’s your turn.', cardHookBtn: 'Create your card now',
  resSteps: 'Three steps and your card is on LinkedIn.', changeLook: 'Change design or language', st1: 'Save your card', st2: 'Pick your post text', st3: 'Share on LinkedIn', st3d: 'LinkedIn opens with the text ready. Attach the card you saved and tap “Post”.', st4: 'Invite someone who deserves it', st4d: 'Send the initiative to a colleague or friend — every talent deserves to be seen.', waBtn: 'Send via WhatsApp', waText: 'I made my professional card with the #IAmSaudiTalent initiative. Try it — two minutes, free:', flowDone: 'We copied the post text with the link. If the text doesn’t appear in LinkedIn, long-press the text box and choose “Paste”.', flowDoneDesk: 'We opened LinkedIn and downloaded your card. Attach it from your downloads; the text is in the post (or copied — paste with Ctrl+V).', firstBtn: 'Copy first comment', firstText: 'Create your professional card in two minutes, free: https://beyond.thameralshehri.sa',
  editText: 'Edit post text', styles: ['Story', 'Identity', 'Resolve'], finishBtn: 'I’ve shared my card', saveOnly: 'Save image only', phoneBtn: 'Save phone card with QR', phoneScanMe: 'Scan to meet me', phoneScanJoin: 'Scan to create your card', phoneHint: 'On iPhone: long-press the image, then “Add to Photos”. On Android it saves to Downloads. Show it at any meeting so people can scan it.',
  doneHi: 'Thank you', quoteBy: 'HRH Prince Mohammed bin Salman bin Abdulaziz Al Saud, Crown Prince and Prime Minister', quoteSrc: 'Future Investment Initiative, Riyadh 2018',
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
  if (v.qr && window.qrcode) drawQR(ctx, v.qrUrl || CONFIG.url, rtl ? endX : endX - 116, footY - 92, 116);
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
  const links = [['directory', t('navDir'), 'opt'], ['supporters', t('navSup'), 'opt'], ['about', t('navAbout'), 'opt'], ['start', t('navStart'), 'cta']];
  $('#nav').innerHTML = links.map(([h, s, c]) => `<a href="#${h}" class="${c || ''}" ${r === h ? 'aria-current="page"' : ''}>${esc(s)}</a>`).join('') + `<button class="lang" id="langBtn" lang="${lang === 'ar' ? 'en' : 'ar'}">${esc(t('other'))}</button>`;
  $('#langBtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; store.set('lang', lang); route(); };
  const dark = r === 'done' || r === 'result' || r === 'talent' || r === 'support' || r === 'discover' || /^c-/.test(r);
  const f = $('#foot'); f.className = 'foot' + (dark ? ' dark' : '');
  f.innerHTML = `<div class="foot-in"><div><p class="fb">Beyond</p><p style="max-width:34em">${esc(t('independent'))}</p><p class="small" style="opacity:.7;margin-top:6px">${esc(t('byFounder'))}، <a href="${CONFIG.founderUrl}" rel="noopener" target="_blank">thameralshehri.sa</a></p></div>
  <nav aria-label="footer"><a href="#about">${esc(t('navAbout'))}</a><a href="#privacy">${esc(t('privacy'))}</a><a href="#terms">${esc(t('terms'))}</a><a href="#manage">${esc(t('manage'))}</a><a href="#report">${esc(t('report'))}</a></nav></div>`;
}
const STRATA_COLS = ['#C8A46A', '#A8874F', '#1B6A52', '#135441', '#0E4536'];
const strataSvg = (cls, vb = 360) => `<svg class="strata" viewBox="0 0 1440 ${vb}" preserveAspectRatio="none" aria-hidden="true">${STRATA_COLS.map((c, i) => { const a = vb * .42 + i * vb * .11; return `<path class="layer" fill="${c}" d="M1440 ${vb} L1440 ${a + 40} Q 900 ${a - 10} 300 ${a - vb * .3} L 210 ${a + 18} L 0 ${a + 60} L0 ${vb}Z"/>`; }).join('')}</svg>`;
const SAMPLES = [
  { c: Object.assign(blank('talent'), { name: 'ريم الحربي', title: 'محللة بيانات', field: 'data', stage: 'early', city: 'c0', skills: ['s0', 's21', 's5'], archetype: 'analyst', value: 'أحوّل البيانات المعقدة إلى قرارات واضحة تساعد الفرق على التقدم بثقة.', readiness: 'open', declared: true }), v: { theme: 'najd', clang: 'ar' } },
  { c: Object.assign(blank('support'), { name: 'فيصل القحطاني', title: 'الرئيس التنفيذي للعمليات', ways: ['mentor', 'grads', 'visible'], msgIdx: 0 }), v: { theme: 'ivory', clang: 'ar' } },
  { c: Object.assign(blank('discover'), { name: 'سلمان الدوسري', nameEn: 'Salman Aldossari', title: 'رئيس الاستقطاب', titleEn: 'Talent Acquisition Lead', interests: ['it', 'cyber', 'data'], msgIdx: 2 }), v: { theme: 'night', clang: 'bi' } }
];
const sampleImgs = {};
async function sampleImg(i) { const k = i + lang; if (sampleImgs[k]) return sampleImgs[k]; const s = SAMPLES[i], cv = document.createElement('canvas'); const v = Object.assign({ qr: false }, s.v); if (lang === 'en' && i !== 2) v.clang = 'en'; const c = Object.assign({}, s.c); if (lang === 'en') { c.name = ['Reem Alharbi', 'Faisal Alqahtani', c.name][i]; c.title = ['Data Analyst', 'Chief Operating Officer', c.title][i]; if (i === 0) c.value = 'I turn complex data into clear decisions that help teams move forward with confidence.'; } await paint(cv, c, v, .4); return (sampleImgs[k] = cv.toDataURL('image/jpeg', .9)); }
const paths = () => `<div class="paths">${['talent', 'support', 'discover'].map((k, i) => { const n = k[0].toUpperCase() + k.slice(1); return `<a class="path" href="#${k}"><div><h3>${esc(t('t' + n))}</h3><span class="en" lang="${lang === 'ar' ? 'en' : 'ar'}">${esc(T[lang === 'ar' ? 'en' : 'ar']['t' + n])}</span><p>${esc(t('t' + n + 'D'))}</p><span class="go">${esc(t('go'))}</span></div><img data-s="${i}" alt="${esc(t('samples'))}"></a>`; }).join('')}</div>`;
async function fillPaths(el) { for (const im of el.querySelectorAll('img[data-s]')) { const src = await sampleImg(+im.dataset.s); if (!el.isConnected) return; im.src = src; } }
async function pageHome(el) {
  el.innerHTML = `<section class="hero"><div class="hero-copy"><p class="joined" id="joined" hidden></p><h1>${esc(t('heroTitle'))}</h1><p class="en-line" lang="${lang === 'ar' ? 'en' : 'ar'}">${esc(t('heroEn'))}</p><p class="lead">${esc(t('heroLead'))}</p>
    <div class="acts"><a class="btn sand" href="#talent">${esc(t('heroCta'))}</a><a class="btn ghost" href="#directory">${esc(t('dirTitle'))}</a></div></div>
    <div class="ridge">${strataSvg()}<figure class="summit"><img id="hero-card" alt="${esc(t('samples'))}"><figcaption>${esc(t('samples'))}</figcaption></figure></div></section>
  ${paths()}
  <section class="band live" id="live" hidden><div class="wrap"><div class="live-h"><h2 class="sec-title">${esc(t('liveTitle'))}</h2><a class="btn" href="#directory">${esc(t('liveAll'))}</a></div><div class="live-row" id="liveRow"></div></div></section>
  <section class="band" id="how"><div class="wrap"><h2 class="sec-title">${esc(t('howTitle'))}</h2><div class="steps">${t('how').map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div></div></section>
  <section class="band gains"><div class="wrap"><h2 class="sec-title">${esc(t('gainTitle'))}</h2><div class="gain-grid">${t('gains').map(([a, b]) => `<div><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join('')}</div></div></section>
  <section class="band faq"><div class="wrap"><h2 class="sec-title">${esc(t('faqTitle'))}</h2><div class="faq-list">${t('faq').map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></div></section>
  <section class="band pledge"><div class="wrap"><p>${esc(t('promise')[0])}</p><small>${esc(t('promise').slice(1).join(' '))} <a href="#privacy">${esc(t('privacy'))}</a></small></div></section>
  <section class="endcta"><div class="wrap"><h2>${esc(t('endTitle'))}</h2><p>${esc(t('endSub'))}</p><a class="btn sand big" href="#talent">${esc(t('heroCta'))}</a><a class="end-alt" href="#start">${esc(t('endAlt'))}</a></div></section>`;
  const hc = $('#hero-card', el); hc.src = await sampleImg(0); if (!el.isConnected) return;
  fillPaths(el); loadLive(el);
}
async function loadLive(el) {
  // real counter, shown only once it is meaningful (no inflated or placeholder numbers)
  api('public_stats', {}).then(s => { const n = +(s && s.created) || 0, j = $('#joined', el); if (n < 50 || !j) return; j.textContent = t('joined').replace('{n}', n.toLocaleString('en-US')); j.hidden = false; }).catch(() => {});
  // real people only: latest published talent cards and support messages; hidden when there are none
  try {
    const [tal, sup] = await Promise.all([api('search_cards', { p_track: 'talent', p_groups: [] }).catch(() => []), api('search_cards', { p_track: 'support', p_groups: [] }).catch(() => [])]);
    const items = tal.slice(0, 6).concat(sup.slice(0, 3)); if (!items.length || !el.isConnected) return;
    $('#liveRow', el).innerHTML = pubGrid(items); $('#live', el).hidden = false;
  } catch (e) {}
}
function pageStart(el) {
  el.innerHTML = `<section class="band" style="padding-bottom:20px"><div class="wrap"><h1 class="sec-title">${esc(t('chooseTitle'))}</h1><p class="muted">${esc(t('chooseSub'))}</p></div></section>${paths()}`;
  fillPaths(el);
}

/* ---------- Wizard ---------- */
const chipBtns = (list, sel, name, show) => { const html = list.map((x, i) => `<button type="button" class="chip" data-g="${name}" data-v="${x.id}" aria-pressed="${sel.includes(x.id)}" ${show && i >= show && !sel.includes(x.id) ? 'hidden' : ''}>${esc(lbl(x))}</button>`).join('');
  const hid = show ? list.filter((x, i) => i >= show && !sel.includes(x.id)).length : 0; return html + (hid ? `<button type="button" class="chip more" data-more>${esc(t('moreOpts'))} (${hid})</button>` : ''); };
const cnt = (n, max) => `<span class="cnt" data-cnt="${max}">${n} ${esc(t('of'))} ${max}</span>`;
const fieldSelect = (id, val, items, noneLabel) => `<select class="inp" id="${id}">${noneLabel ? `<option value="">${esc(noneLabel)}</option>` : ''}${items.map(x => `<option value="${x.id}" ${val === x.id ? 'selected' : ''}>${esc(lbl(x))}</option>`).join('')}</select>`;
const photoField = () => `<div class="fld"><span class="lbl">${esc(t('photo'))} <span class="muted small">(${esc(t('optional'))})</span></span><div class="photo"><span class="av" id="av" style="${card.photo ? `background-image:url(${card.photo})` : ''}"></span><label class="btn" for="ph">${esc(t('photoBtn'))}</label><input id="ph" type="file" accept="image/png,image/jpeg,image/webp" class="visually-hidden">${card.photo ? `<button type="button" class="btn" id="phx">${esc(t('photoRm'))}</button>` : ''}</div><span class="hint">${esc(t('photoHint'))}</span></div>`;
const txt = (id, label, val, ph, max, opt, area) => `<div class="fld"><label for="${id}">${esc(label)}${opt ? ` <span class="muted small">(${esc(t('optional'))})</span>` : ''}</label>${area ? `<textarea class="inp" id="${id}" maxlength="${max}" placeholder="${esc(ph)}">${esc(val)}</textarea>` : `<input class="inp" id="${id}" maxlength="${max}" value="${esc(val)}" placeholder="${esc(ph)}" autocomplete="${id === 'name' ? 'name' : id === 'title' ? 'organization-title' : 'off'}" enterkeyhint="next">`}</div>`;
const msgPicker = list => `<div class="fld"><span class="lbl">${esc(t('msg'))}</span><div class="chips" style="flex-direction:column;align-items:stretch">${list.map((m, i) => `<button type="button" class="chip" style="text-align:start;border-radius:12px;padding:10px 14px" data-g="msg" data-v="${i}" aria-pressed="${card.msgIdx === i}">${esc(m)}</button>`).join('')}<button type="button" class="chip" style="border-radius:12px" data-g="msg" data-v="-1" aria-pressed="${card.msgIdx === -1}">${esc(t('own'))}</button></div></div><div id="ownBox" ${card.msgIdx === -1 ? '' : 'hidden'}>${txt('msgOwn', t('msg'), card.msgOwn, '', 220, false, true)}</div>`;

const enName = () => view.clang === 'bi' ? txt('nameEn', t('nameEn'), card.nameEn, t('nameEnPh'), 48, true) : '';
const enTitle = () => view.clang === 'bi' ? txt('titleEn', t('titleEnL'), card.titleEn, t('titleEnPh'), 70, true) : '';
const LANG_STEP = { h: 'l0', q: 'l0q', body: () => `<div class="langs">${t('langs').map(([k, a, d]) => `<button type="button" class="lang-opt" data-g="clang" data-v="${k}" aria-pressed="${view.clang === k}"><b>${esc(a)}</b><span>${esc(d)}</span></button>`).join('')}</div>`, ok: () => true };
const STEPS = {
  talent: [
    LANG_STEP,
    { h: 's1', q: 's1q', body: () => txt('name', t('name'), card.name, view.clang === 'en' ? t('nameEnPh') : t('namePh'), 48) + enName() + photoField(), ok: () => clean(card.name, 48).length >= 2 || 'eName' },
    { h: 's2', q: 's2q', body: () => `<div class="row2"><div class="fld"><label for="field">${esc(t('field'))}</label>${fieldSelect('field', card.field, [L('other', t('fieldOtherOpt'), t('fieldOtherOpt'))].concat(FIELDS), t('fieldPick'))}</div><div class="fld"><label for="city">${esc(t('city'))} <span class="muted small">(${esc(t('optional'))})</span></label>${fieldSelect('city', card.city, CITIES, t('cityNone'))}</div></div><div id="otherBox" ${card.field === 'other' ? '' : 'hidden'}>${txt('fieldOther', t('fieldOther'), card.fieldOther, t('fieldOtherPh'), 40)}</div>` + txt('title', t('title'), card.title, t('titlePh'), 70) + enTitle() + `<div class="fld"><span class="lbl">${esc(t('stage'))}</span><div class="chips">${chipBtns(STAGES, [card.stage], 'stage')}</div></div>`,
      ok: () => (!card.field || (card.field === 'other' && !clean(card.fieldOther, 40))) ? 'eField' : clean(card.title, 70).length < 2 ? 'eTitle' : !card.stage ? 'eStage' : true },
    { h: 's3', q: 's3q', body: () => `<div class="fld"><span class="lbl">${esc(t('skills'))} <span id="c-skills">${cnt(card.skills.length + card.customSkills.length, 5)}</span></span><div class="chips">${card.customSkills.map((s, i) => `<button type="button" class="chip" aria-pressed="true" data-g="cskill" data-v="${i}">${esc(s)} ×</button>`).join('')}${chipBtns(SKILLS, card.skills, 'skills', 10)}</div></div><div class="fld"><label for="cs">${esc(t('addSkill'))}</label><div style="display:flex;gap:8px"><input class="inp" id="cs" maxlength="30" enterkeyhint="done" placeholder="${esc(t('addSkillPh'))}"><button type="button" class="btn" id="csb" aria-label="${esc(t('addSkill'))}">+</button></div></div><div class="fld"><span class="lbl">${esc(t('problems'))} <span class="muted small">(${esc(t('optional'))})</span> <span id="c-problems">${cnt(card.problems.length, 3)}</span></span><span class="hint">${esc(t('problemsHint'))}</span><div class="chips">${chipBtns(PROBLEMS, card.problems, 'problems', 6)}</div></div>`,
      ok: () => card.skills.length + card.customSkills.length > 0 || 'eSkills' },
    { h: 's4', q: 's4q', body: () => `<ul class="muted small" style="margin:0 0 8px;padding-inline-start:20px">${t('helpers').map(h => `<li>${esc(h)}</li>`).join('')}</ul>${txt('value', t('value'), card.value, t('valuePh'), 200, false, true)}<button type="button" class="btn" id="sug">${esc(t('suggest'))}</button>${txt('achievement', t('ach'), card.achievement, t('achPh'), 120, true)}${txt('ambition', t('amb'), card.ambition, t('ambPh'), 100, true)}<p class="note small">${esc(t('noFab'))}</p>`,
      ok: () => clean(card.value, 200).length >= 15 || 'eValue' },
    { h: 's5', q: 's5q', body: () => { const sug = card.problems.map(p => ARCH[p]?.id).filter(Boolean); if (!card.archetype) card.archetype = sug[0] || 'achiever';
        const ord = ARCH_ALL.slice().sort((a, b) => (b.id === card.archetype) - (a.id === card.archetype) || sug.includes(b.id) - sug.includes(a.id)), top = Math.max(4, sug.length + 1);
        return `<div class="arch">${ord.map((a, i) => `<button type="button" data-g="arch" data-v="${a.id}" aria-pressed="${card.archetype === a.id}" ${i >= top ? 'hidden' : ''}><b>${esc(a.ar)}</b><small lang="en">${esc(a.en)}</small>${sug.includes(a.id) ? `<span class="sg">${esc(t('suggested'))}</span>` : ''}</button>`).join('')}<button type="button" class="chip more" data-more>${esc(t('allArch'))} (${ord.length - top})</button></div><p class="muted small">${esc(t('archNote'))}</p><div class="row2"><div class="fld"><label for="readiness">${esc(t('ready'))} <span class="muted small">(${esc(t('optional'))})</span></label>${fieldSelect('readiness', card.readiness, READY, t('readyNone'))}<span class="hint">${esc(t('readyHint'))}</span></div><div class="fld"><label for="linkedin">${esc(t('linkedin'))} <span class="muted small">(${esc(t('optional'))})</span></label><input class="inp" id="linkedin" type="url" inputmode="url" dir="ltr" maxlength="400" value="${esc(card.linkedin)}" placeholder="https://www.linkedin.com/in/..."></div></div><p class="hint small muted" style="margin-top:-8px">${esc(t('linkedinHint'))}</p><p class="declare-by">${esc(t('declareBy').replace('{b}', t('finish')))}</p>`; },
      ok: () => { if (card.linkedin && !validLi(card.linkedin)) return 'eLi'; card.declared = true; return true; } }
  ],
  support: [
    LANG_STEP,
    { h: 'sp1', q: 'sp1q', body: () => txt('name', t('name'), card.name, t('namePh'), 48) + enName() + txt('title', t('titleOpt'), card.title, t('titlePh'), 70, true) + enTitle() + `<div class="fld"><label for="field">${esc(t('fieldOpt'))} <span class="muted small">(${esc(t('optional'))})</span></label>${fieldSelect('field', card.field, FIELDS, t('none'))}</div>` + `<div class="fld"><label for="linkedin">${esc(t('linkedin'))} <span class="muted small">(${esc(t('optional'))})</span></label><input class="inp" id="linkedin" type="url" inputmode="url" dir="ltr" maxlength="400" value="${esc(card.linkedin)}" placeholder="https://www.linkedin.com/in/..."><span class="hint">${esc(t('liSupHint'))}</span></div>` + photoField(),
      ok: () => clean(card.name, 48).length < 2 ? 'eName' : (card.linkedin && !validLi(card.linkedin)) ? 'eLi' : true },
    { h: 'sp2', q: 'sp2q', body: () => `<div class="chips">${chipBtns(WAYS, card.ways, 'ways')}</div>`, ok: () => card.ways.length > 0 || 'eWays' },
    { h: 'sp3', q: 'sp3q', body: () => msgPicker(t('supportMsgs')), ok: () => (card.msgIdx !== -1 || clean(card.msgOwn, 220).length >= 10) || 'eMsg' }
  ],
  discover: [
    LANG_STEP,
    { h: 'dc1', q: 'dc1q', body: () => txt('name', t('name'), card.name, t('namePh'), 48) + enName() + txt('title', t('title'), card.title, 'Talent Acquisition Specialist', 70) + enTitle() + `<div class="fld"><label for="linkedin">${esc(t('linkedin'))} <span class="muted small">(${esc(t('optional'))})</span></label><input class="inp" id="linkedin" type="url" dir="ltr" maxlength="400" value="${esc(card.linkedin)}" placeholder="https://www.linkedin.com/in/..."></div>` + photoField(),
      ok: () => clean(card.name, 48).length < 2 ? 'eName' : clean(card.title, 70).length < 2 ? 'eTitle' : (card.linkedin && !validLi(card.linkedin)) ? 'eLi' : true },
    { h: 'dc2', q: 'dc2q', body: () => `<div class="chips">${chipBtns(FIELDS, card.interests, 'interests')}</div>`, ok: () => card.interests.length > 0 || 'eInterests' },
    { h: 'dc3', q: 'sp3q', body: () => msgPicker(t('discoverMsgs')), ok: () => (card.msgIdx !== -1 || clean(card.msgOwn, 220).length >= 10) || 'eMsg' }
  ]
};
const LIMITS = { skills: 5, problems: 3, ways: 4, interests: 5 };
const normLi = u => { let v = String(u || '').trim().replace(/\s+/g, ''); if (!v) return ''; if (!/^https?:\/\//i.test(v)) v = 'https://' + v; v = v.replace(/^http:/i, 'https:').split(/[?#]/)[0];
  const m = v.match(/^https:\/\/(?:[a-z]{2,3}\.|www\.)?linkedin\.com\/in\/([^\/]+)\/?/i); if (!m) return v; let slug = m[1]; try { slug = encodeURIComponent(decodeURIComponent(slug)); } catch (e) {} return 'https://www.linkedin.com/in/' + slug; };
const validLi = u => /^https:\/\/www\.linkedin\.com\/in\/[A-Za-z0-9\-_%.]{2,300}$/.test(normLi(u));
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
  el.innerHTML = `<section class="studio-wrap"><div class="studio-form step"><div class="prog" aria-label="${esc(t('step'))} ${stepIdx + 1} ${esc(t('of'))} ${steps.length}">${steps.map((_, i) => `<i class="${i <= stepIdx ? 'on' : ''}"></i>`).join('')}</div>
    <p class="step-of">${esc(TRACK_LABEL[track][lang === 'en' ? 1 : 0])}، ${esc(t('step'))} ${stepIdx + 1} ${esc(t('of'))} ${steps.length}</p>
    <h2 id="sh" tabindex="-1">${esc(t(s.h))}</h2><p class="q">${esc(t(s.q))}</p><form id="wf" novalidate>${s.body()}<p class="err" id="err" role="alert"></p>
    <div class="nav-step">${stepIdx > 0 ? `<button type="button" class="btn" id="bk">${esc(t('back'))}</button>` : `<a class="btn" href="#start">${esc(t('back'))}</a>`}<button class="btn pri" type="submit">${esc(stepIdx === steps.length - 1 ? t('finish') : t('next'))}</button></div></form></div>
    <aside class="stage" aria-label="${esc(t('livePreview'))}">${strataSvg('', 200)}<canvas id="cv" width="719" height="454" role="img" aria-label="${esc(t('livePreview'))}"></canvas><div class="meta"><span>${esc(t('livePreview'))}</span><span>${esc(t('localOnly'))}</span></div></aside></section>`;
  const cv = $('#cv', el); let pt; const refresh = () => { clearTimeout(pt); pt = setTimeout(() => { paint(cv, card, view, .42); saveDraft(); }, 60); };
  refresh();
  const bindTxt = (id, key, max) => { const i = $('#' + id, el); if (i) i.addEventListener('input', () => { card[key] = i.value.slice(0, max); refresh(); }); };
  bindTxt('name', 'name', 48); bindTxt('nameEn', 'nameEn', 48); bindTxt('titleEn', 'titleEn', 70); bindTxt('title', 'title', 70); bindTxt('fieldOther', 'fieldOther', 40); bindTxt('value', 'value', 200); bindTxt('achievement', 'achievement', 120); bindTxt('ambition', 'ambition', 100); bindTxt('linkedin', 'linkedin', 400); { const li = $('#linkedin', el); if (li) li.addEventListener('blur', () => { if (li.value.trim()) { li.value = normLi(li.value); card.linkedin = li.value; saveDraft(); } }); } bindTxt('msgOwn', 'msgOwn', 220);
  for (const id of ['field', 'city', 'readiness']) { const i = $('#' + id, el); if (i) i.addEventListener('change', () => { card[id] = i.value; if (id === 'field') { const ob = $('#otherBox', el); if (ob) ob.hidden = i.value !== 'other'; } refresh(); }); }
  const dc = $('#declared', el); if (dc) dc.onchange = () => { card.declared = dc.checked; saveDraft(); };
  el.onclick = e => {
    const mo = e.target.closest('[data-more]'); if (mo) { mo.parentElement.querySelectorAll('[hidden]').forEach(x => { x.hidden = false; }); mo.remove(); return; }
    const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g, v = b.dataset.v;
    if (g === 'stage') { card.stage = v; el.querySelectorAll('[data-g=stage]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#err', el).textContent = ''; }
    else if (g === 'clang') { view.clang = v; el.querySelectorAll('[data-g=clang]').forEach(x => x.setAttribute('aria-pressed', x === b)); refresh(); setTimeout(() => $('#wf [type=submit]', el)?.click(), 200); return; }
    else if (g === 'arch') { card.archetype = v; el.querySelectorAll('[data-g=arch]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (g === 'msg') { card.msgIdx = +v; el.querySelectorAll('[data-g=msg]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#ownBox', el).hidden = card.msgIdx !== -1; if (card.msgIdx === -1) $('#msgOwn', el).focus(); }
    else if (g === 'cskill') { card.customSkills.splice(+v, 1); return pageWizard(el, track); }
    else { const arr = card[g], i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else if (arr.length + (g === 'skills' ? card.customSkills.length : 0) >= LIMITS[g]) { toast(t('eMax')); return; } else arr.push(v); b.setAttribute('aria-pressed', i < 0);
      const c = $('#c-' + g, el); if (c) c.innerHTML = cnt(arr.length + (g === 'skills' ? card.customSkills.length : 0), LIMITS[g]); $('#err', el).textContent = ''; }
    refresh();
  };
  const csb = $('#csb', el); if (csb) { const add = () => { const v = clean($('#cs', el).value, 30); if (!v) return; if (card.skills.length + card.customSkills.length >= 5) return toast(t('eMax')); card.customSkills.push(v); saveDraft(); pageWizard(el, track); }; csb.onclick = add; $('#cs', el).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }; }
  const sug = $('#sug', el); if (sug) sug.onclick = () => { const v = suggestValue(); $('#value', el).value = v; card.value = v; refresh(); };
  const ph = $('#ph', el); if (ph) ph.onchange = async () => { try { card.photo = await processPhoto(ph.files[0]); saveDraft(); pageWizard(el, track); } catch (e) { $('#err', el).textContent = t('ePhoto'); } };
  const phx = $('#phx', el); if (phx) phx.onclick = () => { card.photo = ''; saveDraft(); pageWizard(el, track); };
  const bk = $('#bk', el); if (bk) bk.onclick = () => { stepIdx--; pageWizard(el, track); };
  $('#wf', el).onsubmit = e => {
    e.preventDefault(); const r = s.ok();
    if (r !== true) { // say what's missing and take the person straight to it
      $('#err', el).textContent = t(r);
      const tgt = { eName: '#name', eField: card.field === 'other' ? '#fieldOther' : '#field', eTitle: '#title', eStage: '[data-g=stage]', eSkills: '[data-g=skills]', eValue: '#value', eLi: '#linkedin', eWays: '[data-g=ways]', eInterests: '[data-g=interests]', eMsg: '#msgOwn' }[r];
      const f = tgt && $(tgt, el); if (f) { const box = f.closest('.fld') || f; box.classList.remove('need'); void box.offsetWidth; box.classList.add('need'); box.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (/^#/.test(tgt)) f.focus({ preventScroll: true }); }
      return; }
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
  const tags = '#أنا_كفاءة_سعودية #IAmSaudiTalent', firstC = (en ? 'Create yours: ' : 'اصنع بطاقتك: ') + CONFIG.url;
  const me = title ? (en ? `I’m ${name}, ${title}.` : `أنا ${name}، ${title}.`) : (en ? `I’m ${name}.` : `أنا ${name}.`);
  const own = card.msgIdx === -1 ? clean(card.msgOwn, 220) : (T[L][card.track === 'support' ? 'supportMsgs' : 'discoverMsgs'] || [])[card.msgIdx] || '';
  const P = {
    talent: en ? [
      `I didn’t wait to be discovered. I decided to introduce myself.\n\n${me}\n${value}\n\nToday I joined Beyond, an initiative that puts Saudi talent in the spotlight. This is my professional card.\n\nIf you are Saudi talent, consider this my invitation: create your card in two minutes, share it, and let the market see what we bring.\n\n${firstC}\n\n${tags}`,
      `My professional identity: ${archL}.\n\n${value}\n\n${me} I believe Saudi talent deserves to be discovered, so I made my card through Beyond.\n\nWhat’s yours? Create your card and share it. I’d love to see it.\n\n${firstC}\n\n${tags}`,
      `“Saudis have a determination like Mount Tuwaiq.” This is mine.\n\n${me}\n${value}\n\nSaudi talent deserves to be discovered. Create your card, share it, and tag someone who should make theirs.\n\n${firstC}\n\n${tags}`]
    : [
      `لم أنتظر أن يكتشفني أحد… قررت أن أعرّف بنفسي.\n\n${me}\n${value}\n\nشاركت اليوم في مبادرة Beyond لإبراز الكفاءات السعودية، وهذه بطاقتي المهنية.\n\nإن كنت كفاءة سعودية، فهذه دعوتي لك: أنشئ بطاقتك في دقيقتين، وشاركها، ودع سوق العمل يرى ما نستطيع تقديمه.\n\n${firstC}\n\n${tags}`,
      `هويتي المهنية: ${archL}.\n\n${value}\n\n${me} وأؤمن أن الكفاءة السعودية تستحق أن تُكتشف، فصنعت بطاقتي عبر Beyond.\n\nوأنت، ما هويتك المهنية؟ أنشئ بطاقتك وشاركها، ويسعدني أن أراها.\n\n${firstC}\n\n${tags}`,
      `«لدى السعوديين همم مثل جبل طويق»… وهذه همتي.\n\n${me}\n${value}\n\nالكفاءة السعودية تستحق أن تُكتشف. أنشئ بطاقتك، وشاركها، وأشر إلى من يستحق أن تكون له بطاقة.\n\n${firstC}\n\n${tags}`],
    support: en ? [
      `Saudi talent lacks nothing — except to be seen.\n\nThat’s why today I declared my support through Beyond${ways.length ? `, and I’ll contribute by ${join(ways).toLowerCase()}` : ''}.\n\nIf you are Saudi talent, create your card, share it, and tag me. I’d be glad to see it.\n\n${firstC}\n\n${tags}`,
      `${own}\n\nI support Saudi talent. Do you?\nCreate your support card or your talent card.\n\n${firstC}\n\n${tags}`,
      `Behind every achievement is a talent someone believed in.\n\nToday I’m saying it publicly: I support Saudi talent.\n\nLeaders, managers, business owners: make your support card and invite your teams to create theirs.\n\n${firstC}\n\n${tags}`]
    : [
      `الكفاءات السعودية لا ينقصها شيء… إلا أن تُرى.\n\nلهذا أعلنتُ اليوم دعمي لها عبر مبادرة Beyond${ways.length ? `، وسأسهم في ذلك عبر ${join(ways)}` : ''}.\n\nإن كنت كفاءة سعودية، أنشئ بطاقتك وشاركها، وأشر إليّ فيها؛ يسعدني أن أطّلع عليها.\n\n${firstC}\n\n${tags}`,
      `${own}\n\nأنا أدعم الكفاءات السعودية. وأنت؟\nأنشئ بطاقة دعمك أو بطاقة كفاءتك.\n\n${firstC}\n\n${tags}`,
      `خلف كل إنجاز كفاءة آمن بها أحد.\n\nواليوم أقولها علنًا: أنا أدعم الكفاءات السعودية.\n\nأيها القادة والمديرون وأصحاب الأعمال: أنشئوا بطاقات دعمكم، وادعوا فرقكم لإنشاء بطاقاتهم.\n\n${firstC}\n\n${tags}`],
    discover: en ? [
      `I’m looking for Saudi talent${ints.length ? ` in ${join(ints)}` : ''}.\n\nIf that’s you, this is your moment to be seen: create your professional card on Beyond in two minutes, then share it in the comments here. I’ll look at every card.\n\n${firstC}\n\n${tags}`,
      `${own}\n\nSaudi talent deserves to be discovered, and I’m looking.\nCreate your card and drop it in the comments.\n\n${firstC}\n\n${tags}`,
      `Great teams start with discovering great people.\n\nI’m discovering Saudi talent${ints.length ? ` in ${join(ints)}` : ''}. Show me what you bring: create your card, share it, and tag me.\n\n${firstC}\n\n${tags}`]
    : [
      `أبحث عن الكفاءات السعودية${ints.length ? ` في ${join(ints)}` : ''}.\n\nإن كنت منهم، فهذه فرصتك لتُرى: أنشئ بطاقتك المهنية عبر Beyond في دقيقتين، ثم شاركها في التعليقات هنا. سأطّلع على كل بطاقة.\n\n${firstC}\n\n${tags}`,
      `${own}\n\nالكفاءة السعودية تستحق أن تُكتشف، وأنا أبحث عنها.\nأنشئ بطاقتك وضعها في التعليقات.\n\n${firstC}\n\n${tags}`,
      `الفرق العظيمة تبدأ باكتشاف أشخاص عظماء.\n\nأبحث عن الكفاءات السعودية${ints.length ? ` في ${join(ints)}` : ''}. أرني ما تستطيع تقديمه: أنشئ بطاقتك، وشاركها، وأشر إليّ.\n\n${firstC}\n\n${tags}`]
  };
  return P[card.track].map(x => x.replace(/\n{3,}/g, '\n\n').trim());
}

/* ---------- Phone card (save to photos, with QR) ---------- */
async function phoneCardBlob(qrUrl, label) {
  await fontsReady; await loadPhoto(card.photo);
  const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
  ctx.fillStyle = '#0A2E24'; ctx.fillRect(0, 0, W, H);
  ['#C8A46A', '#A8874F', '#1B6A52', '#135441', '#0E4536'].forEach((c, i) => { const y = 1680 + i * 50; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, y + 70); ctx.lineTo(170, y); ctx.quadraticCurveTo(600, y + 26, W, y + 120); ctx.lineTo(W, H); ctx.closePath(); ctx.fill(); });
  drawMark(ctx, W / 2 - 46, 120, 92, '#FFFFFF', '#C8A46A', '#0A2E24');
  ctx.textAlign = 'center'; ctx.fillStyle = '#FFFFFF'; ctx.font = fnt('display', 46); ctx.fillText('Beyond', W / 2, 270);
  const cc = document.createElement('canvas'); renderCard(cc, card, Object.assign({}, view, { qr: false }), .56);
  const cw = cc.width, ch = cc.height, cx = (W - cw) / 2, cy = 340;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 24; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx, cy, cw, ch, 26) : ctx.rect(cx, cy, cw, ch); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx, cy, cw, ch, 26) : ctx.rect(cx, cy, cw, ch); ctx.clip(); ctx.drawImage(cc, cx, cy); ctx.restore();
  const qs = 440, qx = (W - qs) / 2, qy = cy + ch + 80;
  drawQR(ctx, qrUrl, qx, qy, qs);
  ctx.textAlign = 'center'; ctx.direction = lang === 'en' ? 'ltr' : 'rtl'; ctx.fillStyle = '#C8A46A'; ctx.font = fnt('display', 40); ctx.fillText(label, W / 2, qy + qs + 78);
  ctx.fillStyle = '#B9C8C0'; ctx.font = fnt('500', 30); ctx.direction = 'ltr'; ctx.fillText(CONFIG.domain, W / 2, qy + qs + 128);
  return new Promise(r => cv.toBlob(r, 'image/png'));
}
let shareIdx = 0;
const liIcon = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect width="24" height="24" rx="4" fill="currentColor"/><path d="M6.5 9.5h2.6V18H6.5zM7.8 5.6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM10.8 9.5h2.5v1.2c.4-.7 1.3-1.4 2.6-1.4 2.7 0 3.2 1.8 3.2 4.1V18h-2.6v-4c0-1 0-2.2-1.4-2.2s-1.6 1.1-1.6 2.1V18h-2.6z" fill="#0a66c2"/></svg>';
async function cardBlob() { const out = document.createElement('canvas'); await paint(out, card, view, view.hd ? 2 : 1); return new Promise(r => out.toBlob(r, 'image/png')); }
async function cardPdf() {
  // one-page PDF at the card's own size, embedding the 2x render as a high-quality JPEG
  const cv = document.createElement('canvas'); await paint(cv, card, view, 2);
  const bin = atob(cv.toDataURL('image/jpeg', .96).split(',')[1]), img = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) img[i] = bin.charCodeAt(i);
  const W = cv.width, H = cv.height, pw = (W / 2 * .75).toFixed(2), ph = (H / 2 * .75).toFixed(2);
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, s) => { offs[n] = len; push(`${n} 0 obj\n${s}\nendobj\n`); };
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  offs[4] = len; push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`); push(img); push('\nendstream\nendobj\n');
  const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`; obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = len; push(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(n => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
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
  el.innerHTML = `<section class="result-wrap">
    <div class="stage">${strataSvg('', 200)}<canvas id="cv" role="img" aria-label="${esc(t('resTitle'))}"></canvas>
      <details class="opts"><summary>${esc(t('changeLook'))}</summary><div><b>${esc(t('design'))}</b>${seg('theme', Object.entries(t('themes')).map(([k, l]) => [k, l, THEMES[k].panel === '#0b3b2e' ? '#f6f1e7' : THEMES[k].bg]))}</div>
      <div><b>${esc(t('cardLang'))}</b>${seg('clang', [['ar', t('lAr')], ['en', t('lEn')], ['bi', t('lBi')]])}</div>
      <label class="check"><input type="checkbox" id="qr" ${view.qr ? 'checked' : ''}><span>${esc(t('qr'))}</span></label>
      <div class="acts"><a class="btn" href="#${card.track}" id="ed">${esc(t('edit'))}</a></div></details></div>
    <aside class="result-side"><h1>${esc(t('resTitle'))}</h1><p class="muted" style="margin-top:-4px">${esc(t('resSteps'))}</p>
      <ol class="rsteps">
        <li><h3>${esc(t('st1'))}</h3><p>${esc(t('dlSub'))}</p>
          <div class="seg fmt" role="group"><button type="button" data-f="png" aria-pressed="true">PNG</button><button type="button" data-f="pdf" aria-pressed="false">PDF</button></div>
          <button class="btn sand big" id="dl" type="button">${esc(t('dlBtn'))}</button>
          <button class="btn linkish" id="ph2" type="button">${esc(t('phoneBtn'))}</button></li>
        <li><h3>${esc(t('st2'))}</h3><p>${esc(t('postSub'))}</p>
          <div class="seg st-tabs" role="group" aria-label="${esc(t('st2'))}">${t('styles').map((x, i) => `<button type="button" data-s="${i}" aria-pressed="${shareIdx % 3 === i}">${esc(x)}</button>`).join('')}</div>
          <textarea class="inp" id="st" aria-label="${esc(t('st2'))}"></textarea>
          <button class="btn" id="cp" type="button">${esc(t('copyText'))}</button></li>
        <li><h3>${esc(t('st3'))}</h3><p>${esc(t('st3d'))}</p>
          <a class="btn li big" id="go" href="#" target="_blank" rel="noopener">${liIcon}${esc(t('shareGo'))}</a>
          <p class="small muted" id="fd" hidden style="margin:0"></p></li>
        <li><h3>${esc(t('st4'))}</h3><p>${esc(t('nomD'))}</p>
          <input class="inp" id="nom" maxlength="30" autocomplete="off" enterkeyhint="send" placeholder="${esc(t('nomPh'))}" aria-label="${esc(t('nomPh'))}">
          <a class="btn wa big" id="wa" href="#" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.3Z"/></svg>${esc(t('waBtn'))}</a></li>
      </ol>
      <div class="pub-card" id="pub"></div>
      <a class="btn pri finish" href="#done">${esc(t('finishBtn'))}</a>
            <div class="next">${nxt.map(([h, a, b]) => `<a href="#${h}"><b>${esc(t(a))}</b><span class="muted small">${esc(t(b))}</span></a>`).join('')}</div>
    </aside></section>`;
  const cv = $('#cv', el), st = $('#st', el), go = $('#go', el);
  const setText = () => { st.value = shareTexts()[shareIdx % 3]; go.href = liUrl(); };
  let shareFile = null, prepT; const prep = () => { clearTimeout(prepT); prepT = setTimeout(() => cardBlob().then(b => { if (b) shareFile = new File([b], 'beyond-card.png', { type: 'image/png' }); }), 300); };
  const redraw = () => { paint(cv, card, view, .5); saveDraft(); prep(); };
  setText(); redraw(); renderPub($('#pub', el)); if (!card.counted) { card.counted = true; saveDraft(); trackEv('card_created', card.track); }
  st.oninput = () => { go.href = liUrl(); };
  // personal nomination: a message addressed to one named colleague spreads far better than a generic link
  const wa = $('#wa', el), nom = $('#nom', el), waLbl = wa.lastChild.textContent;
  const setWa = () => { const n = clean(nom.value, 30); wa.href = 'https://wa.me/?text=' + encodeURIComponent((n ? t('nomText').replace('{n}', n) : t('waText')) + ' ' + CONFIG.url); wa.lastChild.textContent = n ? t('nomBtn').replace('{n}', n) : waLbl; };
  setWa(); nom.oninput = setWa; nom.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); wa.click(); } };
  wa.onclick = () => { trackEv(nom.value.trim() ? 'nominate' : 'share_link', card.track); setTimeout(() => { if (nom.value) { nom.value = ''; setWa(); toast(t('nomAgain')); } }, 600); };
  let fmt = 'png'; view.hd = true;
  el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { fmt = b.dataset.f; el.querySelectorAll('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { view[b.dataset.k] = b.dataset.v; el.querySelectorAll(`[data-k=${b.dataset.k}]`).forEach(x => x.setAttribute('aria-pressed', x === b)); if (b.dataset.k === 'clang') setText(); redraw(); });
  el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { shareIdx = +b.dataset.s; el.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); setText(); });
  $('#qr', el).onchange = e => { view.qr = e.target.checked; redraw(); };
  $('#ed', el).onclick = () => { stepIdx = 1; };
  $('#cp', el).onclick = () => copy(st.value, st);
  $('#ph2', el).onclick = async () => {
    const pub = card.pubId && mine.get().find(m => m.id === card.pubId);
    const url = pub ? cardUrl(pub.id) : validLi(card.linkedin) ? normLi(card.linkedin) : CONFIG.url;
    const label = pub || validLi(card.linkedin) ? t('phoneScanMe') : t('phoneScanJoin');
    trackEv('download', card.track); const b = await phoneCardBlob(url, label); if (!b) return;
    const u = URL.createObjectURL(b); try { const a = document.createElement('a'); a.href = u; a.download = 'beyond-phone-card.png'; document.body.append(a); a.click(); a.remove(); } catch (e) {}
    const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = `<div class="box" style="max-width:380px"><img alt=""><p class="small">${esc(t('phoneHint'))}</p><button class="btn pri" style="width:100%">${esc(t('close'))}</button></div>`;
    $('img', m).src = u; const close = () => { m.remove(); URL.revokeObjectURL(u); }; $('button', m).onclick = close; m.onclick = e => { if (e.target === m) close(); };
    document.body.append(m); $('button', m).focus();
  };
  $('#dl', el).onclick = async () => {
    trackEv('download', card.track); view.hd = true;
    if (fmt === 'pdf') { const p = await cardPdf(); const u = URL.createObjectURL(p); const a = document.createElement('a'); a.href = u; a.download = `beyond-${card.track}-card.pdf`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast(t('downloaded')); return; }
    const b = await cardBlob(); if (b) saveBlob(b, true);
  };
  const mobile = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  const mark = i => el.querySelector(`.flow li[data-i="${i}"]`)?.classList.add('ok');
  const done = msg => { const fd = $('#fd', el); fd.textContent = msg; fd.hidden = false; $('.finish', el).classList.add('pulse'); };
  go.onclick = e => {
    trackEv('linkedin_click', card.track); trackEv('download', card.track);
    const text = st.value; navigator.clipboard?.writeText(text).catch(() => {});
    if (mobile) {
      // direct: open the LinkedIn app (universal link) with the text copied; Android also saves the card to the gallery first
      e.preventDefault(); toast(t('pasteToast')); done(t('flowDone'));
      // a fresh tab each time (a reused LinkedIn tab leaves the composer stuck loading); falls back to this tab if blocked
      const liHref = 'https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(text);
      const w = window.open(liHref, '_blank'); if (!w) location.href = liHref;
      return;
    }
    // desktop (or no share sheet): the link opens LinkedIn with the text; we download the image alongside
    done(t('flowDoneDesk'));
  };
  const saveCard = () => {
    trackEv('download', card.track); mark(0);
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (ios && shareFile && navigator.canShare && navigator.canShare({ files: [shareFile] })) { navigator.share({ files: [shareFile] }).catch(() => {}); return; }
    cardBlob().then(b => { if (b) saveBlob(b, !mobile); });
  };
  el.querySelectorAll('.sv').forEach(b => b.onclick = saveCard);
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

/* ---------- Public layer (Supabase RPCs; tables are never read directly) ---------- */
const SB = { url: 'https://ycfkiapnyrgthltsewgi.supabase.co', key: 'sb_publishable_om9tKH207q-_wNfxmLtMyQ_vnv1xDpU' };
async function api(fn, args = {}) {
  const r = await fetch(`${SB.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SB.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
  if (!r.ok) throw new Error((j && j.message) || 'network');
  return j;
}
const trackEv = (n, tr) => { api('track_event', { p_name: n, p_track: tr || '' }).catch(() => {}); };
api('get_settings').then(s => { CONFIG.features.directory = !!s.directory_enabled; CONFIG.features.supporters = !!s.supporters_enabled; }).catch(() => {});
const PT = {
  ar: { pubTalent: 'انضم إلى دليل الكفاءات السعودية', pubSupport: 'اظهر في قسم داعمي الكفاءات', pubDiscover: 'انشر رابطًا لبطاقتك', pubWhat: 'هذا بالضبط ما سيظهر للعامة:', pubNoPhoto: 'صورتك الشخصية لا تُنشر أبدًا.', showCity: 'أظهر مدينتي', showReady: 'أظهر حالة استعدادي للفرص',
    consent: 'أوافق على نشر البيانات أعلاه للعامة في Beyond، وأعلم أنني أستطيع إخفاءها أو حذفها في أي وقت.', pubBtn: 'انشر بطاقتي', pubDone: 'بطاقتك منشورة', cardLink: 'رابط بطاقتك', manageCode: 'رمز إدارة بطاقتك (احفظه، فهو الطريقة الوحيدة لتعديلها أو حذفها من جهاز آخر)',
    eConsent: 'الموافقة مطلوبة للنشر.', eLiReq: 'رابط LinkedIn مطلوب للانضمام إلى الدليل.', eRate: 'محاولات كثيرة. حاول بعد قليل.', eNet: 'تعذّر الاتصال. حاول مرة أخرى.', loading: 'جارٍ التحميل…', more: 'عرض المزيد',
    emptyDir: 'لا توجد بطاقات منشورة بعد. كن من أوائل الكفاءات في الدليل.', emptySup: 'لا توجد رسائل دعم منشورة بعد. كن أول الداعمين.', off: 'هذا القسم متوقف مؤقتًا.', notCard: 'البطاقة غير موجودة أو أخفاها صاحبها.',
    makeYours: 'أنشئ بطاقتك', reportIt: 'إبلاغ', copyLink: 'انسخ الرابط', myCards: 'بطاقاتي المنشورة', noMine: 'لا توجد بطاقات منشورة من هذا المتصفح.', addCode: 'أضف بطاقة برمز الإدارة', add: 'أضف',
    hide: 'إخفاء', show: 'إظهار', del: 'حذف نهائي', delSure: 'اضغط مرة أخرى للتأكيد', updateBtn: 'حدّث ببيانات بطاقتي الحالية', done: 'تم', badCode: 'رمز غير صحيح.',
    repSent: 'وصل بلاغك، وسنراجعه. شكرًا لك.', repFor: 'البلاغ عن البطاقة:', adminTitle: 'لوحة الإدارة', adminKey: 'مفتاح الإدارة', enter: 'دخول', forbidden: 'المفتاح غير صحيح.',
    stats: 'الأرقام', reports: 'البلاغات المفتوحة', latest: 'أحدث البطاقات', settingsT: 'التحكم', dirOn: 'الدليل العام مفعّل', supOn: 'قسم الداعمين مفعّل', dismiss: 'تجاهل', hideCard: 'أخفِ البطاقة', restore: 'أعد نشرها', none: 'لا شيء' },
  en: { pubTalent: 'Join the Saudi Talent Directory', pubSupport: 'Appear among Saudi Talent Supporters', pubDiscover: 'Publish a link to your card', pubWhat: 'Exactly this will be public:', pubNoPhoto: 'Your photo is never published.', showCity: 'Show my city', showReady: 'Show my openness to opportunities',
    consent: 'I agree to publish the data above publicly on Beyond, and I know I can hide or delete it at any time.', pubBtn: 'Publish my card', pubDone: 'Your card is published', cardLink: 'Your card link', manageCode: 'Your card management code (keep it — it is the only way to edit or delete your card from another device)',
    eConsent: 'Consent is required to publish.', eLiReq: 'A LinkedIn URL is required to join the directory.', eRate: 'Too many attempts. Try again shortly.', eNet: 'Connection failed. Please try again.', loading: 'Loading…', more: 'Show more',
    emptyDir: 'No published cards yet. Be among the first talents in the directory.', emptySup: 'No published support messages yet. Be the first supporter.', off: 'This section is temporarily paused.', notCard: 'This card does not exist or its owner hid it.',
    makeYours: 'Create your card', reportIt: 'Report', copyLink: 'Copy link', myCards: 'My published cards', noMine: 'No cards published from this browser.', addCode: 'Add a card with its management code', add: 'Add',
    hide: 'Hide', show: 'Show', del: 'Delete permanently', delSure: 'Tap again to confirm', updateBtn: 'Update with my current card', done: 'Done', badCode: 'Invalid code.',
    repSent: 'Your report was received and will be reviewed. Thank you.', repFor: 'Reporting card:', adminTitle: 'Admin', adminKey: 'Admin key', enter: 'Enter', forbidden: 'Wrong key.',
    stats: 'Numbers', reports: 'Open reports', latest: 'Latest cards', settingsT: 'Controls', dirOn: 'Public directory on', supOn: 'Supporters section on', dismiss: 'Dismiss', hideCard: 'Hide card', restore: 'Restore', none: 'None' }
};
const p = k => PT[lang][k];
const errMsg = e => /rate_limited/.test(e.message) ? p('eRate') : /consent/.test(e.message) ? p('eConsent') : p('eNet');
const cardUrl = id => `${CONFIG.url}/#c-${id}`;
const mine = { get: () => store.get('mine', []), set: v => store.set('mine', v) };
const fromPub = x => Object.assign(blank(x.track), { name: x.name, nameEn: x.name_en || '', title: x.title || '', titleEn: x.title_en || '', field: x.field || '', fieldOther: x.field_other || '', stage: x.stage || '', city: x.city || '', skills: x.skills || [], customSkills: x.custom_skills || [], archetype: x.archetype || '', value: x.value || '', achievement: x.achievement || '', readiness: x.readiness || '', ways: x.ways || [], interests: x.interests || [], msgIdx: x.msg_idx ?? 0, msgOwn: x.msg_own || '', linkedin: x.linkedin || '' });
function payload(consent, showCity, showReady) {
  const sk = card.skills.map(i => byId(SKILLS, i)).filter(Boolean), fi = byId(FIELDS, card.field), ci = byId(CITIES, card.city);
  const hay = [card.name, card.nameEn, card.title, card.titleEn, card.value, card.fieldOther, fi?.ar, fi?.en, ...sk.flatMap(s => [s.ar, s.en]), ...card.customSkills, showCity && ci ? ci.ar + ' ' + ci.en : '', ...card.ways.map(i => byId(WAYS, i)).flatMap(x => x ? [x.ar, x.en] : [])].join(' ');
  return { track: card.track, consent, declared: card.declared, clang: view.clang, theme: view.theme, name: card.name, name_en: card.nameEn, title: card.title, title_en: card.titleEn, field: card.field === 'other' ? '' : card.field, field_other: card.fieldOther,
    stage: card.stage, city: showCity ? card.city : '', skills: card.skills, custom_skills: card.customSkills, archetype: card.archetype, value: card.value, achievement: card.achievement, readiness: showReady ? card.readiness : '',
    ways: card.ways, interests: card.interests, msg_idx: card.msgIdx, msg_own: card.msgOwn, linkedin: normLi(card.linkedin), search_text: norm(hay).slice(0, 2000), title_norm: norm([card.title, card.titleEn].join(' ')).slice(0, 300) };
}
function renderPub(box) {
  const pub = card.pubId && mine.get().find(m => m.id === card.pubId);
  if (pub) {
    box.innerHTML = `<b class="ph">✓ ${esc(p('pubDone'))}</b><label class="small">${esc(p('cardLink'))}</label><div class="cp"><input class="inp" readonly dir="ltr" value="${esc(cardUrl(pub.id))}"><button class="btn" data-c="0">${esc(p('copyLink'))}</button></div>
      <label class="small">${esc(p('manageCode'))}</label><div class="cp"><input class="inp" readonly dir="ltr" value="${esc(pub.id + '.' + pub.token)}"><button class="btn" data-c="1">${esc(t('copyText'))}</button></div><a class="btn" href="#manage">${esc(t('manage'))}</a>`;
    box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const i = box.querySelectorAll('.cp input')[+b.dataset.c]; copy(i.value, i); });
    return;
  }
  const L = lang === 'en' ? 'en' : 'ar', fi = byId(FIELDS, card.field);
  const rows = [card.name, card.title, card.track === 'talent' ? [fi ? lbl(fi) : card.fieldOther, lbl(byId(STAGES, card.stage))].filter(Boolean).join(' · ') : '',
    card.track === 'talent' ? card.skills.map(i => lbl(byId(SKILLS, i))).concat(card.customSkills).join('، ') : '', card.track === 'talent' ? card.value : '', card.linkedin].filter(Boolean);
  box.innerHTML = `<b class="ph">${esc(p(card.track === 'talent' ? 'pubTalent' : card.track === 'support' ? 'pubSupport' : 'pubDiscover'))}</b>
    <p class="small muted" style="margin:0">${esc(p('pubWhat'))}</p><ul class="publ">${rows.map(r => `<li>${esc(r)}</li>`).join('')}</ul><p class="small muted" style="margin:0">${esc(p('pubNoPhoto'))}</p>
    ${!card.linkedin ? `<input class="inp" id="pli" dir="ltr" type="url" inputmode="url" placeholder="https://www.linkedin.com/in/..." aria-label="${esc(t('linkedin'))}">${card.track !== 'talent' ? `<span class="small muted">${esc(t('liSupHint'))}</span>` : ''}` : ''}
    ${card.track === 'talent' && card.city ? `<label class="check"><input type="checkbox" id="pcity"><span>${esc(p('showCity'))}</span></label>` : ''}
    ${card.track === 'talent' && card.readiness ? `<label class="check"><input type="checkbox" id="pready" checked><span>${esc(p('showReady'))}</span></label>` : ''}
    <label class="check"><input type="checkbox" id="pcons"><span>${esc(p('consent'))}</span></label><p class="err" id="perr" role="alert"></p><button class="btn pri" id="pgo">${esc(p('pubBtn'))}</button>`;
  $('#pgo', box).onclick = async () => {
    const err = $('#perr', box), li = $('#pli', box);
    if (li) card.linkedin = normLi(li.value);
    if (card.track === 'talent' && !validLi(card.linkedin)) { err.textContent = p('eLiReq'); return; }
    if (card.linkedin && !validLi(card.linkedin)) { err.textContent = t('eLi'); return; }
    if (!$('#pcons', box).checked) { err.textContent = p('eConsent'); return; }
    const b = $('#pgo', box); b.disabled = true; err.textContent = '';
    try {
      const r = await api('publish_card', { p: payload(true, !!$('#pcity', box)?.checked, !!$('#pready', box)?.checked) });
      mine.set(mine.get().concat([{ id: r.id, token: r.token, track: card.track, name: card.name }])); card.pubId = r.id; view.qrUrl = cardUrl(r.id); saveDraft();
      renderPub(box); toast(p('pubDone'));
    } catch (e) { err.textContent = errMsg(e); b.disabled = false; }
  };
}
const pubGrid = list => list.map(x => {
  const c = fromPub(x), L = lang === 'en' ? 'en' : 'ar', nm = L === 'en' && c.nameEn ? c.nameEn : c.name, tt = L === 'en' && c.titleEn ? c.titleEn : c.title;
  if (x.track === 'support') { const msgs = T[x.clang === 'en' ? 'en' : 'ar'].supportMsgs, m = c.msgIdx === -1 ? c.msgOwn : msgs[c.msgIdx] || msgs[0];
    return `<article class="pc"><p class="q">«${esc(m)}»</p><h3>${esc(nm)}</h3>${tt ? `<span class="t">${esc(tt)}</span>` : ''}<div class="tags">${c.ways.map(i => `<span>${esc(lbl(byId(WAYS, i)))}</span>`).join('')}</div>${validLi(c.linkedin) ? `<span class="li"><a class="btn li-s" target="_blank" rel="noopener nofollow" href="${esc(c.linkedin)}">${liIcon} ${esc(t('liOpen'))}</a></span>` : ''}</article>`; }
  const sk = c.skills.map(i => lbl(byId(SKILLS, i))).concat(c.customSkills), r = byId(READY, c.readiness), ar = ARCH_ALL.find(a => a.id === c.archetype);
  return `<article class="pc"><h3><a href="#c-${esc(x.id)}">${esc(nm)}</a></h3><span class="t">${esc(tt)}</span><span class="small muted">${esc([lbl(byId(FIELDS, c.field)) || c.fieldOther, lbl(byId(STAGES, c.stage)), lbl(byId(CITIES, c.city))].filter(Boolean).join(lang === 'en' ? ', ' : '، '))}</span>
    ${ar ? `<b class="small" style="color:var(--sand);font-family:Display">${esc(lbl(ar))}</b>` : ''}<p style="margin:4px 0">${esc(c.value)}</p><div class="tags">${sk.map(s => `<span>${esc(s)}</span>`).join('')}</div>${r ? `<span class="small" style="color:var(--accent)">${esc(lbl(r))}</span>` : ''}
    <span class="li"><a class="btn li-s" target="_blank" rel="noopener nofollow" href="${esc(validLi(c.linkedin) ? c.linkedin : '#')}">${liIcon} ${esc(t('liOpen'))}</a></span></article>`;
}).join('');

/* ---------- Directory, supporters, card page ---------- */
const norm = s => String(s || '').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean).map(w => w.length > 4 && w.startsWith('ال') ? w.slice(2) : w).join(' ');
const SYN = [['hr', 'human resources', 'موارد بشريه', 'اتش ار', 'شؤون موظفين'], ['استقطاب', 'توظيف', 'recruiter', 'recruitment', 'talent acquisition'], ['developer', 'مطور', 'مبرمج', 'programmer', 'software', 'برمجيات', 'برمجه', 'programming'], ['data', 'بيانات', 'داتا', 'analytics', 'تحليل'], ['ai', 'ذكاء اصطناعي', 'machine learning', 'تعلم اله'], ['ux', 'تجربه مستخدم', 'user experience', 'واجهات'], ['project', 'مشروع', 'مشاريع', 'projects'], ['marketing', 'تسويق'], ['finance', 'ماليه', 'محاسبه', 'accounting', 'مالي'], ['cyber', 'سيبراني', 'security', 'cybersecurity'], ['engineer', 'مهندس', 'هندسه', 'engineering'], ['manager', 'مدير', 'اداره', 'management']].map(g => g.map(norm));
const expand = term => { const out = new Set([term]); for (const g of SYN) if (g.some(x => x === term || (term.length > 2 && (x.includes(term) || term.includes(x))))) g.forEach(x => out.add(x)); return [...out].slice(0, 12); };
async function listInto(el, track, f, grid, countEl, moreBtn, reset) {
  if (reset) { f.offset = 0; grid.innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(p('loading'))}</div>`; }
  try {
    const groups = norm(f.q).split(' ').filter(Boolean).slice(0, 6).map(expand);
    const res = await api('search_cards', { p_track: track, p_groups: groups, p_field: f.field || null, p_city: f.city || null, p_stage: f.stage || null, p_ready: f.ready || null, p_skill: f.skill || null, p_offset: f.offset });
    if (reset) grid.innerHTML = '';
    grid.insertAdjacentHTML('beforeend', pubGrid(res));
    if (reset && !res.length) grid.innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(f.q || f.field || f.city || f.stage || f.ready || f.skill ? t('noRes') : p(track === 'talent' ? 'emptyDir' : 'emptySup'))}<br><br><a class="btn pri" href="#${track}">${esc(t(track === 'talent' ? 'tTalent' : 'tSupport'))}</a></div>`;
    if (countEl) countEl.textContent = '';
    moreBtn.hidden = res.length < 24; f.offset += res.length;
  } catch (e) { grid.innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(/disabled/.test(e.message) ? p('off') : errMsg(e))}</div>`; moreBtn.hidden = true; }
}
function pageDirectory(el) {
  const f = { q: '', field: '', city: '', stage: '', ready: '', skill: '', offset: 0 };
  el.innerHTML = `<section class="dir-head"><div class="wrap"><p class="joined" id="dcount" hidden></p><h1>${esc(t('dirTitle'))}</h1><p>${esc(t('dirSub'))}</p></div></section><section class="dir-body"><div class="wrap">
    <div class="dbar"><input class="inp q" id="dq" type="search" placeholder="${esc(t('q'))}" aria-label="${esc(t('q'))}">${fieldSelect('dfield', '', FIELDS, t('field') + ': ' + t('all'))}${fieldSelect('dcity', '', CITIES, t('city') + ': ' + t('all'))}${fieldSelect('dstage', '', STAGES, t('exp') + ': ' + t('all'))}${fieldSelect('dready', '', READY, t('ready') + ': ' + t('all'))}${fieldSelect('dskill', '', SKILLS, t('skills') + ': ' + t('all'))}</div>
    <div class="grid" id="dg"></div><p style="text-align:center"><button class="btn" id="dm" hidden>${esc(p('more'))}</button></p><p class="small muted">${esc(t('sortNote'))}</p></div></section>`;
  const g = $('#dg', el), m = $('#dm', el), go = () => listInto(el, 'talent', f, g, null, m, true);
  let tm; $('#dq', el).addEventListener('input', e => { f.q = e.target.value.slice(0, 80); clearTimeout(tm); tm = setTimeout(go, 350); });
  for (const [id, k] of [['dfield', 'field'], ['dcity', 'city'], ['dstage', 'stage'], ['dready', 'ready'], ['dskill', 'skill']]) $('#' + id, el).onchange = e => { f[k] = e.target.value; go(); };
  m.onclick = () => listInto(el, 'talent', f, g, null, m, false);
  go(); showCount(el, 'talent');
}
// live count of published cards per track (real numbers from the database)
function showCount(el, track) {
  api('public_stats', {}).then(s => { const n = +(s && s[track]) || 0, c = $('#dcount', el); if (!n || !c) return; c.textContent = t(track === 'talent' ? 'cntTalent' : 'cntSupport').replace('{n}', n.toLocaleString('en-US')); c.hidden = false; }).catch(() => {});
}
function pageSupporters(el) {
  const f = { q: '', offset: 0 };
  el.innerHTML = `<section class="dir-head"><div class="wrap"><p class="joined" id="dcount" hidden></p><h1>${esc(t('supTitle'))}</h1><p>${esc(t('supSub'))}</p></div></section><section class="dir-body"><div class="wrap"><div class="grid" id="sg"></div><p style="text-align:center"><button class="btn" id="sm" hidden>${esc(p('more'))}</button></p><p style="text-align:center"><a class="btn pri" href="#support">${esc(t('tSupport'))}</a></p></div></section>`;
  const g = $('#sg', el), m = $('#sm', el); m.onclick = () => listInto(el, 'support', f, g, null, m, false);
  listInto(el, 'support', f, g, null, m, true); showCount(el, 'support');
}
let reportTarget = null;
async function pageCard(el, id) {
  el.innerHTML = `<section class="band"><div class="wrap"><p class="empty">${esc(p('loading'))}</p></div></section>`;
  let x = null; try { x = await api('get_card', { p_id: id }); } catch (e) {}
  if (!el.isConnected) return;
  if (!x) { el.innerHTML = `<section class="band"><div class="prose"><h1>${esc(p('notCard'))}</h1><a class="btn pri" href="#start">${esc(p('makeYours'))}</a></div></section>`; return; }
  const c = fromPub(x), nm = lang === 'en' && c.nameEn ? c.nameEn : c.name;
  el.innerHTML = `<section class="result-wrap"><div class="stage">${strataSvg('', 200)}<canvas id="pc" role="img" aria-label="${esc(nm)}"></canvas></div>
    <aside class="result-side"><h1>${esc(nm)}</h1><p class="muted">${esc(lang === 'en' && c.titleEn ? c.titleEn : c.title)}</p>
    <div class="hook"><p><b>${esc(nm)}</b>: ${esc(t('cardHook'))}</p><a class="btn sand big" href="#start">${esc(t('cardHookBtn'))}</a></div>
    ${validLi(c.linkedin) ? `<a class="btn li" target="_blank" rel="noopener nofollow" href="${esc(c.linkedin)}">${liIcon}${esc(t('liOpen'))}</a>` : ''}
    <div class="acts" style="margin-top:12px"><button class="btn" id="cl">${esc(p('copyLink'))}</button><a class="btn" href="#report" id="rp">${esc(p('reportIt'))}</a></div>
    <p class="small muted">${esc(t('independent'))}</p></aside></section>`;
  paint($('#pc', el), c, { theme: x.theme || 'najd', clang: x.clang || 'ar', qr: true, qrUrl: cardUrl(id) }, .5);
  $('#cl', el).onclick = () => copy(cardUrl(id));
  $('#rp', el).onclick = () => { reportTarget = { id, name: c.name }; };
}
function pageManage(el) {
  const list = mine.get();
  el.innerHTML = `<section class="band"><div class="prose"><h1>${esc(t('manTitle'))}</h1><h2>${esc(p('myCards'))}</h2><div id="ml">${list.length ? '' : `<p class="muted">${esc(p('noMine'))}</p>`}</div>
    <h2>${esc(p('addCode'))}</h2><div class="cp"><input class="inp" id="mc" dir="ltr" placeholder="xxxxxxxx-....xxxx"><button class="btn" id="ma">${esc(p('add'))}</button></div>
    <p class="note">${esc(t('offsite'))}</p><button class="btn" id="wp">${esc(t('wipe'))}</button></div></section>`;
  const ml = $('#ml', el);
  list.forEach((m, i) => {
    const d = document.createElement('div'); d.className = 'mrow';
    d.innerHTML = `<div><b>${esc(m.name)}</b> <span class="small muted">${esc(TRACK_LABEL[m.track][lang === 'en' ? 1 : 0])}</span><br><a class="small" href="#c-${esc(m.id)}" dir="ltr">${esc(cardUrl(m.id))}</a></div>
      <div class="acts"><button class="btn" data-a="h">${esc(p('hide'))}</button><button class="btn" data-a="s">${esc(p('show'))}</button>${card.track === m.track ? `<button class="btn" data-a="u">${esc(p('updateBtn'))}</button>` : ''}<button class="btn" data-a="d">${esc(p('del'))}</button></div><p class="err small"></p>`;
    d.onclick = async e => {
      const b = e.target.closest('[data-a]'); if (!b) return; const out = $('.err', d), a = b.dataset.a;
      if (a === 'd' && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = p('delSure'); return; }
      try {
        if (a === 'h' || a === 's') await api('set_card_visibility', { p_id: m.id, p_token: m.token, p_visible: a === 's' });
        if (a === 'u') await api('update_card', { p_id: m.id, p_token: m.token, p: payload(true, !!card.city, !!card.readiness) });
        if (a === 'd') { await api('delete_card', { p_id: m.id, p_token: m.token }); mine.set(mine.get().filter(x => x.id !== m.id)); if (card.pubId === m.id) { card.pubId = ''; view.qrUrl = ''; saveDraft(); } return pageManage(el); }
        out.style.color = 'var(--accent)'; out.textContent = p('done');
      } catch (er) { out.style.color = ''; out.textContent = /not_found/.test(er.message) ? p('badCode') : errMsg(er); }
    };
    ml.append(d);
  });
  $('#ma', el).onclick = () => { const v = $('#mc', el).value.trim(), mm = v.match(/^([0-9a-f-]{36})\.([0-9a-f]{48})$/i); if (!mm) return toast(p('badCode')); mine.set(mine.get().filter(x => x.id !== mm[1]).concat([{ id: mm[1], token: mm[2], track: 'talent', name: mm[1].slice(0, 8) }])); pageManage(el); };
  $('#wp', el).onclick = () => { store.wipe(); card = blank('talent'); view = { theme: 'najd', clang: lang, qr: false, hd: true }; stepIdx = 0; toast(t('wiped')); pageManage(el); };
}
function pageReport(el) {
  const kinds = ['impersonation', 'offensive', 'misleading', 'deletion', 'other'];
  el.innerHTML = `<section class="band"><div class="prose"><h1>${esc(t('repTitle'))}</h1><p>${esc(t('repSub'))}</p>${reportTarget ? `<p class="note">${esc(p('repFor'))} <b>${esc(reportTarget.name)}</b></p>` : ''}
    <form id="rf"><div class="fld"><label for="rt">${esc(t('repType'))}</label><select class="inp" id="rt">${t('repTypes').map((x, i) => `<option value="${i}">${esc(x)}</option>`).join('')}</select></div>
    ${reportTarget ? '' : txt('rl', t('repLink'), '', CONFIG.url + '/#c-…', 300)}${txt('rd', t('repDetails'), '', '', 1000, false, true)}<p class="err" id="rerr" role="alert"></p><button class="btn pri">${esc(t('repSend'))}</button></form>
    <p class="note small">${esc(t('repNote'))} <b dir="ltr">${esc(CONFIG.email)}</b></p></div></section>`;
  $('#rf', el).onsubmit = async e => {
    e.preventDefault(); const kind = kinds[+$('#rt', el).value] || 'other', details = String($('#rd', el).value).slice(0, 1000);
    const link = reportTarget ? '' : clean($('#rl', el).value, 300), m = link.match(/c-([0-9a-f-]{36})/i), id = reportTarget ? reportTarget.id : m && m[1];
    if (id) { try { await api('report_card', { p_card: id, p_kind: kind, p_details: details }); reportTarget = null; el.innerHTML = `<section class="band"><div class="prose"><h1>${esc(p('repSent'))}</h1><a class="btn pri" href="#home">${esc(t('home'))}</a></div></section>`; return; } catch (er) { $('#rerr', el).textContent = errMsg(er); return; } }
    location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Beyond report: ' + kind)}&body=${encodeURIComponent(link + '\n\n' + details)}`;
  };
}
let adminKey = '';
async function pageAdmin(el) {
  if (!adminKey) {
    el.innerHTML = `<section class="band"><div class="prose"><h1>${esc(p('adminTitle'))}</h1><form id="af" class="cp"><input class="inp" id="ak" type="password" autocomplete="current-password" aria-label="${esc(p('adminKey'))}" placeholder="${esc(p('adminKey'))}"><button class="btn pri">${esc(p('enter'))}</button></form><p class="err" id="aerr"></p></div></section>`;
    $('#af', el).onsubmit = async e => { e.preventDefault(); adminKey = $('#ak', el).value; const r = await api('admin_overview', { p_key: adminKey }).catch(er => ({ error: er.message })); if (!r || r.error) { adminKey = ''; $('#aerr', el).textContent = r && r.error === 'forbidden' ? p('forbidden') : errMsg(new Error(r && r.error || '')); return; } drawAdmin(el, r); };
    return;
  }
  const r = await api('admin_overview', { p_key: adminKey }).catch(() => null); if (r && !r.error) drawAdmin(el, r);
}
// growth dashboard: today + 14-day totals and a daily table (aggregate counts only)
const EVL = [['card_created', 'بطاقات صُنعت'], ['linkedin_click', 'ضغطات «انشر على LinkedIn»'], ['nominate', 'ترشيحات بالاسم'], ['share_link', 'إرسال واتساب'], ['download', 'تحميل البطاقة']];
async function drawDaily(box, r) {
  const d = await api('admin_daily', { p_key: adminKey }).catch(() => null); if (!d || d.error || !box.isConnected) return;
  const sum = k => d.reduce((a, x) => a + (+x.e[k] || 0), 0), today = new Date().toISOString().slice(0, 10), td = d.find(x => x.day === today)?.e || {};
  const pub = Object.entries(r.cards || {}).filter(([k]) => /:published$/.test(k)).reduce((a, [, n]) => a + +n, 0);
  const tile = (n, l, s) => `<div class="tile"><b>${Number(n).toLocaleString('en-US')}</b><span>${esc(l)}</span>${s != null ? `<small>اليوم: ${esc(s)}</small>` : ''}</div>`;
  box.innerHTML = `<h2>الانتشار، آخر 14 يومًا</h2><div class="tiles">${EVL.slice(0, 3).map(([k, l]) => tile(sum(k), l, +td[k] || 0)).join('')}${tile(pub, 'بطاقات منشورة في الدليل')}</div>
    <div style="overflow-x:auto"><table class="daily"><tr><th>اليوم</th>${EVL.map(([, l]) => `<th>${esc(l)}</th>`).join('')}</tr>${d.map(x => `<tr><td dir="ltr">${esc(x.day.slice(5))}</td>${EVL.map(([k]) => `<td>${+x.e[k] || 0}</td>`).join('')}</tr>`).join('')}</table></div>
    <p class="small muted">النسبة الأهم: ضغطات النشر ÷ البطاقات المصنوعة = ${sum('card_created') ? Math.round(100 * sum('linkedin_click') / sum('card_created')) : 0}٪ من صانعي البطاقات ضغطوا «انشر».</p>`;
}
function drawAdmin(el, r) {
  const kv = o => Object.entries(o || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('') || `<tr><td>${esc(p('none'))}</td></tr>`;
  el.innerHTML = `<section class="band"><div class="wrap admin"><h1>${esc(p('adminTitle'))}</h1>
    <div id="daily"></div>
    <h2>${esc(p('settingsT'))}</h2><label class="check"><input type="checkbox" data-s="directory_enabled" ${r.settings.directory_enabled ? 'checked' : ''}><span>${esc(p('dirOn'))}</span></label><label class="check"><input type="checkbox" data-s="supporters_enabled" ${r.settings.supporters_enabled ? 'checked' : ''}><span>${esc(p('supOn'))}</span></label>
    <div class="row2"><div><h2>${esc(p('stats'))}</h2><table>${kv(r.cards)}${kv(r.events)}</table></div><div><h2>${esc(t('field'))}</h2><table>${kv(Object.fromEntries(Object.entries(r.fields).map(([k, v]) => [lbl(byId(FIELDS, k)) || k, v])))}</table></div></div>
    <h2>${esc(p('reports'))}</h2>${r.reports.map(x => `<div class="mrow"><div><b>${esc(x.kind)}</b> · <a href="#c-${esc(x.card)}">${esc(x.name || x.card)}</a> (${esc(x.status_card || '-')})<br><span class="small">${esc(x.details || '')}</span></div><div class="acts"><button class="btn" data-card="${esc(x.card)}" data-st="removed">${esc(p('hideCard'))}</button><button class="btn" data-rep="${esc(x.id)}">${esc(p('dismiss'))}</button></div></div>`).join('') || `<p class="muted">${esc(p('none'))}</p>`}
    <h2>${esc(p('latest'))}</h2>${r.latest.map(x => `<div class="mrow"><div><a href="#c-${esc(x.id)}">${esc(x.name)}</a> <span class="small muted">${esc(x.track)} · ${esc(x.title || '')} · ${esc(x.status)}</span></div><div class="acts">${x.status === 'published' ? `<button class="btn" data-card="${esc(x.id)}" data-st="removed">${esc(p('hideCard'))}</button>` : `<button class="btn" data-card="${esc(x.id)}" data-st="published">${esc(p('restore'))}</button>`}</div></div>`).join('')}</div></section>`;
  el.onclick = async e => {
    const b = e.target.closest('[data-card],[data-rep]'); if (!b) return; b.disabled = true;
    if (b.dataset.card) await api('admin_set_card', { p_key: adminKey, p_id: b.dataset.card, p_status: b.dataset.st }).catch(() => {});
    if (b.dataset.rep) await api('admin_set_report', { p_key: adminKey, p_id: b.dataset.rep, p_status: 'dismissed' }).catch(() => {});
    pageAdmin(el);
  };
  drawDaily($('#daily', el), r);
  el.querySelectorAll('[data-s]').forEach(i => i.onchange = () => api('admin_set_setting', { p_key: adminKey, p_name: i.dataset.s, p_value: i.checked }).then(() => toast(p('done'))).catch(() => {}));
}

/* ---------- Static pages ---------- */
const PAGES = {
  about: {
    ar: `<h1>القصة وراء Beyond</h1><p>انطلقت Beyond من اهتمام ثامر الشهري بالموارد البشرية والاستقطاب، وبتطوير ظهور الكفاءات السعودية. الفكرة بسيطة: كثير من الكفاءات تملك قدرات حقيقية لا تظهر بالقدر الذي تستحقه، وكثير ممن يبحثون عن المواهب لا يعرفون أين يجدونها.</p><p>لذلك صُممت Beyond لتكون مساحة إيجابية يعبّر فيها كل سعودي عن قدراته بثقة، ويعلن فيها الداعمون دعمهم، ويُظهر فيها مختصو الاستقطاب اهتمامهم باكتشاف المواهب. المشاركون هم أبطال المبادرة.</p><h2>ما الذي ليست عليه Beyond</h2><ul><li>ليست منصة توظيف، ولا بديلًا عن LinkedIn، ولا نظام تتبع متقدمين.</li><li>لا تستقبل السير الذاتية، ولا تنشر وظائف، ولا تقيّم الأشخاص أو ترتبهم.</li><li>مبادرة مستقلة وغير حكومية، ولا تدّعي أي شراكة أو اعتماد من جهة رسمية.</li></ul><h2>رسالتنا</h2><p>الكفاءة السعودية تستحق أن تُكتشف، دون الانتقاص من أي جنسية أو فئة أخرى.</p><h2>المؤسس</h2><p>ثامر الشهري — صاحب فكرة المبادرة. <a href="${CONFIG.founderUrl}" target="_blank" rel="noopener">thameralshehri.sa</a></p>`,
    en: `<h1>The Story Behind Beyond</h1><p>Beyond grew out of Thamer Alshehri’s interest in human resources, talent acquisition and raising the visibility of Saudi talent. The idea is simple: many talented people have real abilities that aren’t as visible as they deserve, and many people looking for talent don’t know where to find it.</p><p>Beyond is a positive space where every Saudi can express their abilities with confidence, supporters can declare their support, and talent professionals can show their interest in discovering talent. Participants are the heroes of this initiative.</p><h2>What Beyond is not</h2><ul><li>Not a job board, not a LinkedIn replacement, not an applicant tracking system.</li><li>It does not collect CVs, post jobs, or score or rank people.</li><li>An independent, non-governmental initiative that claims no partnership with or endorsement by any official body.</li></ul><h2>Our message</h2><p>Saudi talent deserves to be discovered — without diminishing any other nationality or group.</p><h2>Founder</h2><p>Thamer Alshehri — the person behind the idea. <a href="${CONFIG.founderUrl}" target="_blank" rel="noopener">thameralshehri.sa</a></p>`
  },
  privacy: {
    ar: `<h1>سياسة الخصوصية</h1><p class="muted small">آخر تحديث: ديسمبر 2026 · نسخة أولى قيد المراجعة النظامية</p><p class="note">صُممت Beyond وفق مبدأي الخصوصية بالتصميم والخصوصية الافتراضية. هذه السياسة لا تدّعي امتثالًا نظاميًا كاملًا، وهي قيد المراجعة وفق نظام حماية البيانات الشخصية السعودي ولائحته التنفيذية.</p><h2>ما الذي نجمعه</h2><p>إنشاء البطاقة وتنزيلها يتمان بالكامل داخل متصفحك، ولا يُرسل منهما شيء إلى أي خادم. لا نحفظ أي بيانات إلا إذا اخترت بنفسك نشر بطاقتك بموافقة صريحة، وعندها نحفظ فقط الحقول التي تُعرض لك قبل النشر (بدون صورتك، وبدون بريد أو جوال). كما نحسب أعدادًا يومية مجمّعة بلا أي بيانات شخصية، مثل عدد البطاقات المنشأة وعدد التنزيلات.</p><h2>ما الذي يُحفظ على جهازك</h2><ul><li>تفضيل اللغة، في التخزين المحلي للمتصفح.</li><li>مسودة بطاقتك، في تخزين الجلسة المؤقت، وتُمحى عند إغلاق التبويب.</li></ul><p>تستطيع حذفها في أي وقت من صفحة <a href="#manage">إدارة بطاقتي</a>.</p><h2>الصورة الشخصية</h2><p>تُقص الصورة وتُعاد معالجتها داخل جهازك، وتُزال منها البيانات الوصفية مثل الموقع الجغرافي، ولا تُرفع إلى أي خادم.</p><h2>ما لا نجمعه أبدًا</h2><p>الهوية الوطنية، رقم الجوال، تاريخ الميلاد، الراتب، العنوان، البيانات الصحية، كلمات مرور LinkedIn، والسير الذاتية الكاملة. ولا نجمع بيانات LinkedIn آليًا.</p><h2>النشر العام والدليل</h2><p>النشر اختياري وبموافقة مستقلة. عند النشر تحصل على رمز إدارة سري يتيح لك إخفاء بطاقتك أو حذفها نهائيًا في أي وقت من صفحة «إدارة بطاقتي»، والحذف فوري. تُستضاف البيانات المنشورة لدى Supabase في منطقة مومباي بالهند، وهذا يعني نقلها خارج المملكة. تُحفظ البلاغات لمراجعتها ثم تُحذف خلال 180 يومًا. هذه الترتيبات قيد المراجعة النظامية.</p><h2>الإقرار بالجنسية</h2><p>عبارة «كفاءة سعودية» تعتمد على إقرار المشارك، ولا تتحقق Beyond من الجنسية أو المؤهلات أو الخبرات.</p><h2>المحتوى المنشور خارج الموقع</h2><p>الصور التي تنزّلها وتنشرها في LinkedIn أو غيره تخضع لسياسات تلك المنصات، وحذفها من Beyond لا يحذفها من هناك.</p><h2>التواصل وطلبات البيانات</h2><p>${esc(CONFIG.email)}</p>`,
    en: `<h1>Privacy Policy</h1><p class="muted small">Last updated: December 2026 · First version, pending legal review</p><p class="note">Beyond follows privacy by design and privacy by default. This policy does not claim full regulatory compliance; it is under review against the Saudi Personal Data Protection Law (PDPL) and its implementing regulations.</p><h2>What we collect</h2><p>Creating and downloading a card happen entirely in your browser; nothing is sent to a server. We store data only if you choose to publish your card with explicit consent — and then only the fields shown to you before publishing (never your photo, email or phone). We also keep anonymous aggregate daily counts, such as cards created and downloads.</p><h2>What is stored on your device</h2><ul><li>Your language preference, in the browser’s local storage.</li><li>Your card draft, in temporary session storage, cleared when you close the tab.</li></ul><p>You can delete both anytime from <a href="#manage">Manage my card</a>.</p><h2>Your photo</h2><p>Your photo is cropped and re-encoded on your device, which strips metadata such as location, and is never uploaded.</p><h2>What we never collect</h2><p>National ID, phone number, date of birth, salary, address, health data, LinkedIn passwords or full CVs. We never scrape LinkedIn.</p><h2>Public listing and directory</h2><p>Publishing is optional, with separate consent. When you publish you receive a secret management code that lets you hide or permanently delete your card at any time from “Manage my card”; deletion is immediate. Published data is hosted by Supabase in Mumbai, India — a transfer outside the Kingdom. Reports are kept for review and deleted within 180 days. These arrangements are under legal review.</p><h2>Nationality declaration</h2><p>“Saudi Talent” relies on the participant’s own declaration. Beyond does not verify nationality, qualifications or experience.</p><h2>Content shared elsewhere</h2><p>Images you download and post on LinkedIn or elsewhere are governed by those platforms. Deleting them from Beyond does not remove them there.</p><h2>Contact and data requests</h2><p>${esc(CONFIG.email)}</p>`
  },
  terms: {
    ar: `<h1>شروط الاستخدام</h1><p class="muted small">آخر تحديث: ديسمبر 2026</p><ul><li>Beyond خدمة مجانية ومستقلة وغير حكومية، ولا تمثل أي جهة رسمية.</li><li>أنت مسؤول عن صحة ما تكتبه في بطاقتك. لا تنتحل شخصية غيرك، ولا تختلق مؤهلات أو إنجازات أو أرقامًا.</li><li>بطاقة «كفاءة سعودية» مخصصة للمواطنين السعوديين وتعتمد على إقرارك.</li><li>لا تعني بطاقة الدعم أي التزام بالتوظيف أو تقديم خدمة، ولا تعني بطاقة الاكتشاف وجود شواغر فعلية أو صفة توظيف معتمدة.</li><li>الهوية المهنية في البطاقة تعبيرية فقط، وليست تقييمًا علميًا أو نفسيًا، ولا تُستخدم في قرارات التوظيف.</li><li>يُمنع استخدام الموقع لنشر محتوى مسيء أو تمييزي أو مضلل، أو للإساءة لأي جنسية أو فئة.</li><li>يُمنع جمع بيانات الموقع آليًا أو إساءة استخدام الدليل عند تفعيله.</li><li>نحتفظ بحق إخفاء أي محتوى مخالف عند تفعيل الخصائص العامة.</li><li>تُقدَّم الخدمة «كما هي» دون ضمانات بنتائج مهنية أو وظيفية.</li></ul><p>للتواصل: ${esc(CONFIG.email)}</p>`,
    en: `<h1>Terms of Use</h1><p class="muted small">Last updated: December 2026</p><ul><li>Beyond is a free, independent, non-governmental service and does not represent any official body.</li><li>You are responsible for the accuracy of your card. Do not impersonate others or invent qualifications, achievements or numbers.</li><li>“Saudi Talent” cards are for Saudi citizens and rely on your declaration.</li><li>A support card implies no commitment to hire or provide services. A discover card implies no open positions or certified recruiter status.</li><li>The professional identity on a card is expressive only — not a scientific or psychological assessment — and is never used for hiring decisions.</li><li>Do not use the site for offensive, discriminatory or misleading content, or to disparage any nationality or group.</li><li>Automated scraping and misuse of the directory are prohibited.</li><li>We may hide violating content once public features are active.</li><li>The service is provided “as is”, with no guarantee of career or job outcomes.</li></ul><p>Contact: ${esc(CONFIG.email)}</p>`
  }
};
function pageStatic(el, key) { el.innerHTML = `<section class="band"><article class="prose">${PAGES[key][lang]}</article></section>`; }
/* ---------- Router ---------- */
const ROUTES = { home: pageHome, start: pageStart, talent: el => pageWizard(el, 'talent'), support: el => pageWizard(el, 'support'), discover: el => pageWizard(el, 'discover'), result: pageResult, done: pageDone, directory: pageDirectory, supporters: pageSupporters, about: el => pageStatic(el, 'about'), privacy: el => pageStatic(el, 'privacy'), terms: el => pageStatic(el, 'terms'), manage: pageManage, report: pageReport, admin: pageAdmin };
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
  const fn = ROUTES[r] || (/^c-[0-9a-f-]{36}$/i.test(r) ? x => pageCard(x, r.slice(2)) : null); if (!fn) { el.innerHTML = `<section class="band"><div class="prose"><h1>${esc(t('notFound'))}</h1><a class="btn pri" href="#home">${esc(t('home'))}</a></div></section>`; return; }
  await fn(el);
}
addEventListener('hashchange', route);
route();
// Opening quote (preview only via ?intro until approved): protocol-style, symmetric, skippable, auto-continues
function showIntro() {
  const o = document.createElement('div'); o.className = 'royal'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', t('quoteBy'));
  const [who, role] = t('quoteBy').split(/\s*[،,]\s*/);
  o.innerHTML = `<figure class="royal-photo"><img src="crown.webp?v=3" decoding="async" fetchpriority="high" alt="${esc(t('quoteBy'))}"><figcaption>${lang === 'en' ? 'Photo: SPA' : 'الصورة: واس'}</figcaption></figure>
    <div class="royal-text"><svg class="mk st" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="32" r="15" fill="#C8A46A"/><path d="${MARK.body}" fill="#f4efe4"/><path d="${MARK.s1}" stroke="#0A2E24" stroke-width="4" fill="none" stroke-linecap="round"/><path d="${MARK.s2}" stroke="#0A2E24" stroke-width="4" fill="none" stroke-linecap="round"/><path d="${MARK.cliff}" stroke="#C8A46A" stroke-width="6"/></svg>
    <p class="kicker st s1">${esc(t('introKick'))}</p><blockquote class="st s2"><p>«${esc(t('quote'))}»</p></blockquote>
    <p class="who st s3"><b>${esc(who)}</b>${role ? `<span>${esc(role)}</span>` : ''}<small>${esc(t('quoteSrc'))}</small></p>
    <button class="go st s4" type="button">${esc(t('introGo'))}</button></div><span class="bar" aria-hidden="true"></span>`;
  const close = () => { if (!o.isConnected) return; o.classList.add('out'); document.documentElement.style.overflow = ''; setTimeout(() => o.remove(), 600); };
  { const im = $('img', o), go = () => im.classList.add('ready'); im.onerror = () => $('.royal-photo', o).remove(); if (im.complete && im.naturalWidth) go(); else im.onload = go; }
  document.documentElement.style.overflow = 'hidden';
  $('.go', o).onclick = close; o.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.body.append(o); $('.go', o).focus({ preventScroll: true }); setTimeout(close, 9000);
}
// shown on every new visit that lands on the home page (once per browser session); never blocks shared card links or the card wizard
{ const h = location.hash.slice(1), home = !h || h === 'home'; let seen = false; try { seen = sessionStorage.getItem('introSeen') === '1'; sessionStorage.setItem('introSeen', '1'); } catch (e) {}
  if (/[?&]intro\b/.test(location.search) || (home && !seen)) showIntro(); }
}
