export type AestheticCategory =
  | 'botulinum'
  | 'fillers'
  | 'boosters'
  | 'biostimulators'
  | 'regenerative'
  | 'emergency';

export interface AestheticProduct {
  id: string;
  category: AestheticCategory;
  name: string;
  commercialBrands: string[];
  manufacturer: string;
  activeIngredient: string;
  concentrationOrSpec: string;
  gPrimePa?: number;
  cohesivity?: 'Low' | 'Moderate' | 'High' | 'N/A';
  anatomicalPlane: string;
  deliveryTool: string;
  techniqueSummaryFa: string;
  indicationsFa: string[];
  contraindicationsFa: string[];
  adverseEffectsFa: string[];
  safetyAndIfuNoteFa: string;
  procedureSteps: Array<{
    stepTitle: string;
    detail: string;
    safetyCue: string;
  }>;
  educationalVideoTitle: string;
  educationalVideoUrl: string;
  educationalSourceName: string;
}

export interface FacialLayerInfo {
  id: string;
  layerOrder: number;
  nameFa: string;
  nameEn: string;
  depthMm: string;
  keyStructures: string;
  suitableProducts: string;
  vascularRisk: 'Low' | 'Moderate' | 'High';
  dangerNoteFa: string;
}

export const FACIAL_ANATOMY_LAYERS: FacialLayerInfo[] = [
  {
    id: 'layer-1',
    layerOrder: 1,
    nameFa: 'لایه ۱: اپیدرم و درم (Skin / Intradermal)',
    nameEn: 'Layer 1 — Epidermis & Dermis',
    depthMm: '0.5 – 2.0 mm',
    keyStructures: 'کلاژن نوع I/III، الاستین، شبکه مویرگی سطحی، فیبروبلاست‌ها',
    suitableProducts: 'مزوتراپی سطحی، اسکین بوسترهای رقیق، Redensity 1، میکرونیدلینگ، لیزر غیرتهاجمی',
    vascularRisk: 'Low',
    dangerNoteFa: 'در تزریق داخل درمی یا ساب‌درمال بسیار سطحی احتمال انسداد شریان‌های بزرگ کم است، اما در چین نازولبیال سطحی یا گلابلار سطحی احتیاط شاخه‌های انتهایی ضروری است.',
  },
  {
    id: 'layer-2',
    layerOrder: 2,
    nameFa: 'لایه ۲: چربی سطحی (Subdermal / Superficial Fat)',
    nameEn: 'Layer 2 — Subcutaneous / Superficial Fat',
    depthMm: '2.0 – 4.5 mm',
    keyStructures: 'مخازن چربی سطحی (NLF، جکول، مالات)، رتیناکولا، شاخه‌های شریانی در مناطق خاص',
    suitableProducts: 'Profhilo (BAP)، فیلرهای نرم-متوسط با انعطاف‌پذیری بالا (RHA 2/3, Volbella, Refyne)، CaHA رقیق‌شده، PLLA در لایه ساب‌درمال',
    vascularRisk: 'High',
    dangerNoteFa: 'شریان فاسیال/انگولار در بخش بالایی چین نازولبیال و شریان سوپراتروکلئار در پیشانی در این لایه یا گذر به لایه ۳ بسیار نزدیک‌اند.',
  },
  {
    id: 'layer-3',
    layerOrder: 3,
    nameFa: 'لایه ۳: SMAS / عضلات تقلیدی صورت',
    nameEn: 'Layer 3 — Musculoaponeurotic (SMAS)',
    depthMm: '3.5 – 6.0 mm',
    keyStructures: 'Frontalis، Corrugator، Procerus، Orbicularis oculi/oris، شاخه‌های عصب فاسیال',
    suitableProducts: 'تزریق هدفمند بوتولینوم توکسین (انتراموسکولار/اینترادرمال بسته به عضله طبق آموزش معتبر)',
    vascularRisk: 'Moderate',
    dangerNoteFa: 'انتشار ناخواسته توکسین به Levator palpebrae (پتوز پلک) یا Depressor labii inferioris نیازمند شناخت دقیق عمق عضله هدف است.',
  },
  {
    id: 'layer-4',
    layerOrder: 4,
    nameFa: 'لایه ۴: فضاها و چربی عمقی + لیگامان‌های نگهدارنده',
    nameEn: 'Layer 4 — Deep Fat Compartments & Retaining Ligaments',
    depthMm: '5.0 – 9.0 mm',
    keyStructures: 'SOOF، DMCF، شاخه‌های عصب و شریان اینفرااوربیتال، رباط زیگوماتیک',
    suitableProducts: 'فیلرهای حجم‌دهنده با G\' متوسط-بالا جهت لیفت ساختاری (Restylane Defyne/Lyft, Voluma)',
    vascularRisk: 'High',
    dangerNoteFa: 'نزدیک به سوراخ اینفرااوربیتال (Infraorbital foramen)؛ آشنایی با نقاط خروج اعصاب و عروق عمقی الزامی است.',
  },
  {
    id: 'layer-5',
    layerOrder: 5,
    nameFa: 'لایه ۵: سوپراپریوستئال (روی استخوان)',
    nameEn: 'Layer 5 — Periosteum / Deep Structural Plane',
    depthMm: 'روی استخوان (Bone contact)',
    keyStructures: 'استخوان ماگزیلا، زیگوما، چانه، لبه اوربیت، شریان‌های تغذیه‌کننده عمیق در نقاط خاص (شقیقه)',
    suitableProducts: 'فیلرهای با G\' بالا برای پشتیبانی اسکلتال (Voluma, Volux, Restylane Lyft, Radiesse)',
    vascularRisk: 'Moderate',
    dangerNoteFa: 'در قوس زیگوماتیک و چانه معمولاً ایمن‌تر است، اما در شقیقه عمقی (Deep Temporal) و شیار اشکی خطر عروق عمقی (Deep temporal arteries / Angular) جدی است.',
  },
];

export const AESTHETIC_PRODUCTS: AestheticProduct[] = [
  {
    id: 'prod-botox-type-a',
    category: 'botulinum',
    name: 'OnabotulinumtoxinA / AbobotulinumtoxinA / IncobotulinumtoxinA',
    commercialBrands: ['Botox® (Allergan)', 'Dysport® (Galderma)', 'Xeomin® (Merz)', 'Masport® / Neuronox®'],
    manufacturer: 'AbbVie-Allergan / Galderma / Merz / Medytox',
    activeIngredient: 'Botulinum Neurotoxin Type A (900 kDa complex / 150 kDa naked neurotoxin in Xeomin)',
    concentrationOrSpec: 'واحد اختصاصی هر برند (غیرقابل تبدیل ۱:۱ — Dysport با Botox متفاوت است)',
    gPrimePa: 0,
    cohesivity: 'N/A',
    anatomicalPlane: 'داخل عضلانی (IM) در عضلات تقلیدی فوقانی/تحتانی صورت؛ یا داخل درمی در هایپرهیدروز',
    deliveryTool: 'سوزن بسیار ظریف 30G–33G کوتاه',
    techniqueSummaryFa: 'پس از ارزیابی دینامیک عضلات در حالت انقباض و استراحت، نقاط آناتومیک بر اساس نقشه عضلانی بیمار تعیین می‌شود. رعایت حاشیه ایمنی ۱ تا ۱.۵ سانتی‌متری بالای لبه استخوانی چشم برای پیشگیری از پتوز پلک حیاتی است.',
    indicationsFa: [
      'چین‌های گلابلار (خط اخم)، پیشانی (Frontalis) و خطوط پنجه کلاغی (Crow’s feet)',
      'درمان غیرجراحی بروکسیسم/هیپرتروفی عضله ماستر و باندهای پلاتیسما (Nefertiti lift)',
      'هایپرهیدروز اولیه زیربغل و کف دست',
    ],
    contraindicationsFa: [
      'حساسیت به اجزای فرمولاسیون یا آلبومین انسانی، عفونت فعال در محل تزریق',
      'بیماری‌های نوروماسکولار (Myasthenia Gravis, Lambert-Eaton, ALS)',
      'بارداری و شیردهی؛ تداخل با آمینوگلیکوزیدها (تشدید بلوک عصبی-عضلانی)',
    ],
    adverseEffectsFa: [
      'پتوز پلک یا ابرو (انتشار به Levator palpebrae یا Frontalis)',
      'عدم تقارن لبخند در تزریق ماستر یا اطراف دهان، سردرد گذرا و کبودی موضعی',
    ],
    safetyAndIfuNoteFa: 'واحدهای Dysport (Speywood Units) و Botox (Allergan Units) هرگز ۱:۱ معادل نیستند. همیشه رقیق‌سازی و نقاط تأییدشده را مطابق بروشور رسمی (IFU) برند و آموزش عملی تحت نظارت پزشک انجام دهید.',
    procedureSteps: [
      { stepTitle: '۱. ارزیابی دینامیک و مستندسازی عکاسی', detail: 'عکاسی استاندارد در حالت استراحت و انقباض کامل (اخم، بالابردن ابرو، لبخند) پیش از علامت‌گذاری.', safetyCue: 'بررسی عدم تقارن پایه یا افتادگی پنهان پلک قبل از تزریق.' },
      { stepTitle: '۲. رقیق‌سازی استریل بدون ایجاد کف', detail: 'افزودن نرمال سالین غیرباکتریواستاتیک استریل طبق IFU با چرخش ملایم ویال (بدون تکان شدید).', safetyCue: 'استفاده مجدد از ویال بازشده طبق استاندارد کنترل عفونت و زمان پایداری.' },
      { stepTitle: '۳. تزریق دقیق با عمق متناسب عضله', detail: 'تزریق با زاویه و عمق متناسب (سطحی‌تر در Orbicularis oculi، عمیق‌تر در Corrugator میانی) و فشار ملایم بدون ماساژ شدید.', safetyCue: 'توصیه به عدم دراز کشیدن و عدم ورزش سنگین تا ۴ ساعت پس از تزریق.' },
    ],
    educationalVideoTitle: 'ISAPS — Facial Anatomy & Safe Botulinum Toxin Clinical Education',
    educationalVideoUrl: 'https://www.isaps.org/education/',
    educationalSourceName: 'ISAPS Education Portal',
  },
  {
    id: 'prod-juvederm-voluma',
    category: 'fillers',
    name: 'HA Structural Lifter (Vycross / High G\' Volumetric Fillers)',
    commercialBrands: ['Juvéderm® Voluma XC', 'Juvéderm® Volux XC', 'Restylane® Lyft', 'Teosyal® Ultra Deep'],
    manufacturer: 'Allergan Aesthetics / Galderma / Teoxane',
    activeIngredient: 'Cross-linked Hyaluronic Acid (Vycross LMW/HMW or NASHA technology) + Lidocaine 0.3%',
    concentrationOrSpec: '20–25 mg/mL HA · ماندگاری ۱۸ تا ۲۴ ماه',
    gPrimePa: 390,
    cohesivity: 'High',
    anatomicalPlane: 'سوپراپریوستئال عمقی (Layer 5) یا چربی عمقی (Layer 4)',
    deliveryTool: 'سوزن 27G برای بولوس سوپراپریوستئال (مانند قوس گونه/چانه) یا کانولا 22G–25G',
    techniqueSummaryFa: 'مناسب بازیابی ساختار اسکلتال و تکیه‌گاه میانی صورت، گونه (CK1–CK3) و خط فک/چانه. تزریق آهسته با فشار کم و حجم‌های کوچک در هر نقطه با حفظ تماس استخوانی.',
    indicationsFa: [
      'بازسازی حجم از دست رفته میانی صورت (Midface & Malar augmentation)',
      'تصحیح رتروگناتیا و کانتور خط فک و چانه (Chin & Jawline)',
    ],
    contraindicationsFa: [
      'حساسیت به HA یا لیدوکائین، عفونت یا آکنه فعال، بیماری‌های خودایمنی کنترل‌نشده',
      'سابقه تشکیل گرانولوم با فیلرهای قبلی یا درمان فوری دندان‌پزشکی در ۲ هفته اخیر',
    ],
    adverseEffectsFa: [
      'انسداد عروقی (نادر اما اورژانسی)، جابه‌جایی فیلر، ندول‌های التهابی تأخیری (Biofilm / Delayed Hypersensitivity)',
    ],
    safetyAndIfuNoteFa: 'در صورت هرگونه نشانه ایسکمی یا بی‌رنگ‌شدگی پوست، فوراً تزریق را متوقف کرده و پروتکل هیالورونیداز با دوز بالا را اجرا کنید.',
    procedureSteps: [
      { stepTitle: '۱. طراحی آناتومیک نقاط MD Codes / تکیه‌گاه استخوانی', detail: 'شناسایی نقاط CK1-CK3 و C1-C6 بر اساس نسبت‌های زیبایی و موقعیت سوراخ‌های عصبی-عروقی.', safetyCue: 'پرهیز از شریان تمپورال سطحی و سوراخ اینفرااوربیتال.' },
      { stepTitle: '۲. ضدعفونی چندمرحله‌ای پوست', detail: 'پاکسازی کامل آرایش و ضدعفونی با کلرهگزیدین / الکل جهت کاهش ریسک بیوفیلم.', safetyCue: 'رعایت آسپسی کامل و تعویض سرنگ یا سوزن در صورت آلودگی.' },
      { stepTitle: '۳. تزریق آهسته بولوس کوچک روی استخوان', detail: 'تزریق آرام و کنترل‌شده با حجم کم در تماس با پریوستئوم و بررسی فوری Capillary Refill.', safetyCue: 'هرگز در برابر مقاومت غیرعادی یا درد تیز تزریق نکنید.' },
    ],
    educationalVideoTitle: 'ASDS — Dermal Filler Safety & Anatomical Plane Principles',
    educationalVideoUrl: 'https://www.asds.net/skin-experts/skin-treatments/injectables',
    educationalSourceName: 'American Society for Dermatologic Surgery (ASDS)',
  },
  {
    id: 'prod-teosyal-rha-redensity2',
    category: 'fillers',
    name: 'Dynamic HA & Tear Trough Specialized Fillers',
    commercialBrands: ['Teosyal® RHA 2 & RHA 3', 'Teosyal® Redensity II', 'Restylane® Refyne / Defyne', 'Juvéderm® Volbella XC'],
    manufacturer: 'Teoxane / Galderma / Allergan',
    activeIngredient: 'Resilient / Dynamic Cross-linked Hyaluronic Acid (کم‌جاذب آب برای نواحی پویا و دور چشم)',
    concentrationOrSpec: '15 mg/mL (Redensity II / Volbella) تا 23 mg/mL (RHA 2/3)',
    gPrimePa: 165,
    cohesivity: 'Moderate',
    anatomicalPlane: 'ساب‌درمال سطحی پویا (RHA) یا سوپراپریوستئال عمقی زیر Orbicularis oculi (زیر چشم)',
    deliveryTool: 'کانولای 25G–27G بلانت (اولویت بالا در Tear trough و لب/خطوط پویا)',
    techniqueSummaryFa: 'فرمولاسیون با هیدروفیلی کمتر برای جلوگیری از ورم (Tyndall effect و Malar edema) در شیار اشکی و حفظ انعطاف طبیعی لب هنگام لبخند و صحبت.',
    indicationsFa: [
      'گودی زیر چشم (Tear trough) در بیماران منتخب با پوست ضخیم و بدون کیسه چربی برجسته',
      'حجم‌دهی طبیعی لب (Kysse / RHA 2 / Volbella) و چین‌های پویا',
    ],
    contraindicationsFa: [
      'ادم مالار مزمن، شلی شدید پلک تحتانی یا بیرون‌زدگی بزرگ پد چربی زیر چشم (کاندید جراحی)',
    ],
    adverseEffectsFa: [
      'اثر تیندال (سایه آبی-خاکستری در تزریق بیش‌ازحد سطحی)، ورم پایدار لنفاتیک زیر چشم، کبودی شریان لبیال',
    ],
    safetyAndIfuNoteFa: 'در شیار اشکی هرگز فیلرهای با جاذبه آب بالا و G\' بسیار سنگین تزریق نکنید و اصل "کمتر، ایمن‌تر است" (Under-correction) را رعایت نمایید.',
    procedureSteps: [
      { stepTitle: '۱. تست انتخاب صحیح بیمار زیر چشم (Snap Test)', detail: 'ارزیابی تون پوست پلک تحتانی و رد Festoon یا ادم لنفاوی پیش از پذیرش تزریق.', safetyCue: 'بیمار با مالار ادم یا کیسه چربی واضح کاندید مناسبی برای فیلر زیر چشم نیست.' },
      { stepTitle: '۲. ورود کانولا و حرکت در صفحه عمقی زیر عضله', detail: 'تزریق میکروآلیگوت‌های بسیار کوچک زیر عضله اربیکولاریس اوکولی روی پریوستئوم.', safetyCue: 'محافظت از شریان و ورید انگولار در بخش داخلی.' },
    ],
    educationalVideoTitle: 'PubMed Central — Periocular Anatomy & Tear Trough Video Atlas References',
    educationalVideoUrl: 'https://pubmed.ncbi.nlm.nih.gov/?term=tear+trough+filler+anatomy+cannula',
    educationalSourceName: 'PubMed Clinical Index',
  },
  {
    id: 'prod-skin-boosters-profhilo',
    category: 'boosters',
    name: 'Bio-Remodeling Hybrid HA & Amino-Acid Skin Boosters',
    commercialBrands: ['Profhilo® (IBSA)', 'Jalupro® Classic / HMW / Super Hydro', 'Teosyal® Redensity 1', 'Fillmed® NCTF 135 HA'],
    manufacturer: 'IBSA / Professional Derma / Teoxane / Fillmed',
    activeIngredient: 'Profhilo: 64mg/2mL Thermal Hybrid H-HA + L-HA (بدون BDDE) | Jalupro: HA + اسیدهای آمینه (Glycine, Proline, Lysine, Leucine)',
    concentrationOrSpec: 'پروفایلو ۲ سی‌سی (تکنیک ۵ نقطه BAP در هر سمت) · دو جلسه به فاصله ۴ هفته',
    gPrimePa: 55,
    cohesivity: 'Low',
    anatomicalPlane: 'ساب‌درمال عمیق / درم رتیکولار (Intradermal-Subdermal junction)',
    deliveryTool: 'سوزن 29G (پروفایلو BAP) یا سوزن 30G–32G / کانولای 25G (جالوپرو و مزوژل‌ها)',
    techniqueSummaryFa: 'تکنیک BAP (Bio Aesthetic Points) برای پروفایلو شامل ۵ نقطه مشخص بیومکانیکی در هر طرف نیمه تحتانی صورت (به دور از عروق اصلی و شاخه‌های عصبی) جهت پخش یکنواخت بدون ایجاد توده.',
    indicationsFa: [
      'بهبود کیفیت، قوام، آبرسانی عمیق و الاستیسیته پوست صورت، گردن، دکلته و پشت دست',
      'کاهش چروک‌های ریز بدون ایجاد حجم مصنوعی (Non-volumizing bio-remodeling)',
    ],
    contraindicationsFa: [
      'عفونت هرپسی یا باکتریال فعال، بارداری/شیردهی، حساسیت شناخته‌شده به HA غیرحیوانی',
    ],
    adverseEffectsFa: [
      'پاپول‌های کوچک موضعی که معمولاً ظرف ۱۲ تا ۲۴ ساعت (در پروفایلو) تا ۴۸ ساعت (در مزوژل‌های کلاسیک) جذب می‌شوند؛ کبودی خفیف',
    ],
    safetyAndIfuNoteFa: 'در تکنیک پاپول داخل درمی دور چشم (Redensity 1 / Jalupro Classic)، اگر خیلی سطحی یا حجیم تزریق شود پاپول‌ها ممکن است بیش از ۳–۵ روز بمانند؛ عمق دقیق درم مهم است.',
    procedureSteps: [
      { stepTitle: '۱. علامت‌گذاری ۵ نقطه BAP در هر سمت صورت', detail: 'زاویه زیگوماتیک، پایه بینی (سمت گونه)، تروگوس، چانه جانبی و زاویه فک پایین مطابق نقشه رسمی IBSA.', safetyCue: 'تزریق آرام بولوس ۰.۲ سی‌سی در صفحه ساب‌درمال بدون ماساژ شدید.' },
      { stepTitle: '۲. پایش جلسه دوم پس از ۴ هفته', detail: 'ارزیابی هیدراتاسیون و قوام پوست پس از ۲۸ روز و تکرار پروتکل دو‌جلسه‌ای.', safetyCue: 'مستندسازی عکس استاندارد پیش و پس از درمان.' },
    ],
    educationalVideoTitle: 'Europe PMC — Hybrid Cooperative Complexes (Profhilo) & Biorevitalization Studies',
    educationalVideoUrl: 'https://europepmc.org/search?query=Profhilo+BAP+technique+bioremodeling',
    educationalSourceName: 'Europe PMC',
  },
  {
    id: 'prod-polynucleotides-pdrn',
    category: 'boosters',
    name: 'Polynucleotides (PN) & PDRN Regenerative Injectables',
    commercialBrands: ['Nucleofill® Strong / Soft Eyes', 'Plinest® / Plinest Eye (Mastelli)', 'Rejuran® Healer / I'],
    manufacturer: 'Promoitalia / Mastelli / PharmaResearch',
    activeIngredient: 'Purified Polymerized Polynucleotides (DNA fractions, usually salmon/trout derived, HPT™)',
    concentrationOrSpec: '7.5 mg/mL (چشم) تا 20–25 mg/mL (صورت/موی سر) · ۲ تا ۴ جلسه هر ۲–۴ هفته',
    gPrimePa: 45,
    cohesivity: 'Low',
    anatomicalPlane: 'داخل درمی سطحی (Micro-papules) یا ساب‌درمال با کانولا در گونه و دور چشم',
    deliveryTool: 'سوزن 30G–32G (۴ تا ۶ میلی‌متری) یا کانولای 25G–27G',
    techniqueSummaryFa: 'برخلاف فیلرهای HA، پلی‌نوکلئوتیدها آب بیش‌ازحد اطراف چشم جمع نمی‌کنند بلکه با تحریک گیرنده‌های آدنوزین A2A، فیبروبلاست‌ها، VEGF و اثر آنتی‌اکسیدانی به ترمیم میکروسیرکولاسیون و ضخامت درم کمک می‌کنند.',
    indicationsFa: [
      'تیرگی، نازکی پوست و خطوط ریز دور چشم (در افرادی که کاندید فیلر نیستند)',
      'اسکار آکنه آتروفیک، پوست آسیب‌دیده از آفتاب (Photoaging) و آلوپسی به عنوان درمان کمکی',
    ],
    contraindicationsFa: [
      'حساسیت شدید به پروتئین ماهی (در برخی برندها به دلیل منشأ ماهی بررسی برچسب آلرژی حیاتی است)، عفونت فعال، بارداری/شیردهی',
    ],
    adverseEffectsFa: [
      'پاپول‌های موضعی تا ۲۴–۷۲ ساعت، قرمزی و سوزش خفیف گذرا هنگام تزریق',
    ],
    safetyAndIfuNoteFa: 'به دلیل ویسکوزیته خاص ژل PN، تزریق با فشار یکنواخت و آهسته انجام شود تا بیمار درد کمتری حس کند.',
    procedureSteps: [
      { stepTitle: '۱. انتخاب بین Micro-droplet یا Linear Threading با کانولا', detail: 'در پوست بسیار نازک زیر چشم استفاده از Plinest Eye / Nucleofill Soft با حجم‌های میکرو ۰.۰۱–۰.۰۲ میلی‌لیتر در هر نقطه یا کانولای ساب‌درمال.', safetyCue: 'پرسش دقیق درباره حساسیت غذایی/ماهی و سابقه حساسیت تزریقی.' },
      { stepTitle: '۲. تکمیل دوره ۳ جلسه‌ای', detail: 'فاصله ۲ تا ۳ هفته بین جلسات برای تحریک پایدار کلاژن و رگ‌زایی.', safetyCue: 'توصیه به استفاده از ضدآفتاب و مراقبت سد پوستی بعد از درمان.' },
    ],
    educationalVideoTitle: 'PubMed — Polynucleotides in Aesthetic Dermatology & Periorbital Rejuvenation',
    educationalVideoUrl: 'https://pubmed.ncbi.nlm.nih.gov/?term=polynucleotides+skin+rejuvenation+periorbital',
    educationalSourceName: 'PubMed Peer-Reviewed Index',
  },
  {
    id: 'prod-biostimulators-plla-caha',
    category: 'biostimulators',
    name: 'Collagen Biostimulators (PLLA, CaHA, PCL)',
    commercialBrands: ['Sculptra® (PLLA - Galderma)', 'Radiesse® (CaHA - Merz)', 'Ellansé® (PCL - Sinclair)'],
    manufacturer: 'Galderma / Merz Aesthetics / Sinclair',
    activeIngredient: 'Poly-L-Lactic Acid (PLLA) | Calcium Hydroxylapatite (CaHA) | Polycaprolactone (PCL)',
    concentrationOrSpec: 'Sculptra: رقیق‌سازی استاندارد با آب مقطر استریل (8–9 mL طبق آپدیت IFU) | Radiesse: رقیق 1:1 تا 1:2 برای بیواستیمولاسیون',
    gPrimePa: 650,
    cohesivity: 'High',
    anatomicalPlane: 'ساب‌درمال عمقی (با کانولا برای بیواستیمولاسیون گسترده) یا سوپراپریوستئال (CaHA غیررقیق در استخوان خط فک)',
    deliveryTool: 'کانولای بلانت 22G–25G (پیشنهاد استاندارد برای توزیع خطی یکنواخت)',
    techniqueSummaryFa: 'رقیق‌سازی دقیق و زمان هیدراتاسیون کافی پیش از تزریق (در PLLA) و پخش خطی بادبزنی (Fanning) با کانولا؛ هرگز در لب، اسفنکترهای عضلانی (Orbicularis oris/oculi) یا زیر چشم سطحی تزریق نشود.',
    indicationsFa: [
      'افتادگی و تحلیل حجم سراسری پوست و بافت نرم صورت (Panfacial laxity & collagen loss)',
      'سفت‌سازی پوست گردن، بازو، شکم و پشت دست (با پروتکل Hyperdiluted CaHA)',
    ],
    contraindicationsFa: [
      'ندول‌سازی یا کلویید قبلی، تزریق در نواحی بسیار پویا (لب و پیشانی میانی و پلک)، بیماری خودایمنی فعال',
    ],
    adverseEffectsFa: [
      'ندول یا گرانولوم غیرمحلول (در صورت رقیق‌سازی ناکافی، تزریق سطحی یا عدم رعایت ماساژ ۵-۵-۵ در Sculptra)',
      'انسداد عروقی (فوق‌العاده خطرناک‌تر چون با هیالورونیداز حل نمی‌شود!)',
    ],
    safetyAndIfuNoteFa: 'بسیار مهم: برخلاف فیلر HA، هیچ آنزیم فوری حل‌کننده برای PLLA، CaHA و PCL وجود ندارد! استفاده از کانولا، عدم تزریق در شریان‌های پرخطر و رقیق‌سازی دقیق طبق IFU غیرقابل چشم‌پوشی است.',
    procedureSteps: [
      { stepTitle: '۱. رقیق‌سازی و هموژنیزاسیون کامل', detail: 'آماده‌سازی Sculptra با آب استریل تزریقی (SWFI) طبق آپدیت زمان رقیق‌سازی IFU؛ مخلوط‌کردن یکنواخت CaHA با لیدوکائین/سالین قبل از تزریق.', safetyCue: 'تجمع ذرات داخل سرنگ را چک کنید تا از انسداد سوزن/کانولا و ایجاد ندول جلوگیری شود.' },
      { stepTitle: '۲. تکنیک بادبزنی (Retrograde Fanning) با کانولا 22G–25G', detail: 'پخش یکنواخت رتروگرید در صفحه ساب‌درمال یا عمقی در نواحی جانبی گونه و خط فک.', safetyCue: 'مطلقاً از لب‌ها و حلقه چشم دوری کنید.' },
      { stepTitle: '۳. قانون مراقبت پس از درمان (قانون 5-5-5 در PLLA)', detail: 'پنج دقیقه ماساژ، پنج بار در روز به مدت پنج روز در PLLA جهت توزیع یکنواخت میکروپارتیکل‌ها.', safetyCue: 'ارزیابی نتیجه بین ۶ تا ۱۲ هفته پیش از جلسه بعدی (پرهیز از over-correction).' },
    ],
    educationalVideoTitle: 'Galderma & PubMed — Hyperdilute CaHA and PLLA Biostimulator Consensus Protocols',
    educationalVideoUrl: 'https://pubmed.ncbi.nlm.nih.gov/?term=consensus+recommendations+hyperdiluted+calcium+hydroxylapatite+PLLA',
    educationalSourceName: 'PubMed Clinical Consensus',
  },
  {
    id: 'prod-prp-lipolytics',
    category: 'regenerative',
    name: 'Autologous PRP & Deoxycholic Acid Lipolytics',
    commercialBrands: ['RegenLab® PRP / Cellular Matrix', 'Arthrex ACP®', 'Kybella® / Belkyra® (Deoxycholic Acid)'],
    manufacturer: 'RegenLab / Arthrex / AbbVie',
    activeIngredient: 'PRP: پلاکت تغلیظ‌شده اتولوگ (۳ تا ۵ برابر پایه) | Kybella: اسید دئوکسی‌کولیک سنتتیک 10 mg/mL',
    concentrationOrSpec: 'PRP بدون فعال‌ساز تهاجمی یا با ژل جداکننده استاندارد · Kybella فقط غبغب (Submental fat)',
    gPrimePa: 20,
    cohesivity: 'N/A',
    anatomicalPlane: 'PRP: داخل درمی / ساب‌درمال و فولیکولی | Deoxycholic Acid: فقط چربی زیرپوستی pre-platysmal ناحیه ساب‌منتال (گرید ۱×۱ سانتی‌متر)',
    deliveryTool: 'PRP: سوزن 30G–32G یا میکرونیدلینگ | Kybella: سوزن 30G با فاصله ۱ سانتی‌متر، عمق میانی چربی زیرپوستی',
    techniqueSummaryFa: 'در لیپولیتیک ساب‌منتال، رعایت مرز ایمنی پایین‌تر از لبه ماندیبل (حداقل ۱ تا ۱.۵ سانتی‌متر پایین‌تر) برای حفاظت از عصب Marginal Mandibular حیاتی است.',
    indicationsFa: [
      'PRP: ریزش موی آندروژنیک، بازسازی کیفیت پوست و هم‌افزایی با لیزر فرکشنال و میکرونیدلینگ',
      'Kybella/Belkyra: کاهش تجمع چربی متوسط تا شدید ناحیه زیر چانه (غبغب)',
    ],
    contraindicationsFa: [
      'PRP: ترومبوسیتوپنی شدید، اختلال پلاکتی، آنتی‌کوآگولاسیون شدید، سپسیس، بدخیمی هماتولوژیک یا فعال در ناحیه',
      'Deoxycholic: عفونت محل، اختلال بلع، جراحی یا شلی شدید گردن',
    ],
    adverseEffectsFa: [
      'در لیپولیتیک: ورم شدید موقت (Bullfrog neck)، بی‌حسی موضعی، و در تزریق غلط پاره شدن شاخه عصب مارژینال ماندیبولار (لبخند نامتقارن)',
    ],
    safetyAndIfuNoteFa: 'در آماده سازی PRP استفاده از تیوب‌های غیر استاندارد آزمایشگاهی (بدون CE/تأییدیه تزریق اتولوگ) خطرناک و غیرقانونی است؛ تنها از کیت‌های مدیکال معتبر استریل استفاده کنید.',
    procedureSteps: [
      { stepTitle: '۱. سانتریفیوژ استاندارد (PRP) یا نقشه‌کشی گرید ۱×۱ سم (Kybella)', detail: 'کالیبراسیون سرعت و زمان سانتریفیوژ طبق کیت؛ یا کشیدن تاتوی موقت گرید ۱ سانتی‌متری در زیر چانه.', safetyCue: 'شناسایی لبه پایینی فک و عضله پلاتیسما قبل از تزریق لیپولیتیک.' },
      { stepTitle: '۲. تزریق یکنواخت در صفحه ایمن و کمپرس خنک', detail: 'تزریق دقیق با فواصل یکنواخت و ارائه دستورالعمل مراقبت پس از تزریق.', safetyCue: 'در اسید دئوکسی‌کولیک از تزریق بیش‌ازحد سطحی داخل درم (خطر نکروز پوستی) پرهیز شود.' },
    ],
    educationalVideoTitle: 'ASDS — Submental Fat Reduction & Autologous PRP Clinical Overview',
    educationalVideoUrl: 'https://www.asds.net/skin-experts/skin-treatments',
    educationalSourceName: 'ASDS Clinical Library',
  },
  {
    id: 'prod-emergency-hyaluronidase',
    category: 'emergency',
    name: 'Vascular Emergency & Hyaluronidase Reversal Kit',
    commercialBrands: ['Hylenex® (Recombinant Human)', 'Hyalase® (1500 IU Ampoule)', 'Liporase®'],
    manufacturer: 'Halozyme / Sanofi / Regional Medical Suppliers',
    activeIngredient: 'Hyaluronidase Enzyme (هیدرولیز آنزیمی پیوندهای گلیکوزیدی هیالورونیک اسید)',
    concentrationOrSpec: '150–1500 IU per vial (بسته به برند، رقیق‌سازی با 1–5 mL نرمال سالین یا لیدوکائین طبق پروتکل)',
    gPrimePa: 0,
    cohesivity: 'N/A',
    anatomicalPlane: 'انفیلتراسیون مستقیم در کل محدوده ایسکمیک (هم درم هم زیرپوست و در صورت لزوم اطراف دیواره شریانی)؛ در اثر تیندال دقیقاً روی ندول HA',
    deliveryTool: 'سوزن 27G–30G یا کانولا در مسیر تجمع فیلر؛ آماده داشتن سرنگ‌های متعدد',
    techniqueSummaryFa: 'در انسداد عروقی (ACE / DeLorenzi High-Dose Pulsed Protocol)، هیالورونیداز دوز بالا نه تنها در نقطه تزریق بلکه در کل وسعت رنگ‌پریدگی/Livedo انفیلتره شده و هر ۶۰ دقیقه تا بازگشت پرشدگی مویرگی تکرار می‌شود.',
    indicationsFa: [
      'اورژانس انسداد عروقی ناشی از فیلر هیالورونیک اسید (آنی یا تأخیری)',
      'اصلاح عدم تقارن، ندول مقاوم غیرعفونی یا اثر تیندال با دوز کم هدفمند',
    ],
    contraindicationsFa: [
      'حساسیت شناخته شده آنافیلاکتیک به هیالورونیداز؛ در موارد غیر اورژانس (اصلاح زیبایی) پچ تست سطحی انجام شود اما در اورژانس ایسکمیک اولویت حفظ بافت است با آمادگی اپی‌نفرین!',
    ],
    adverseEffectsFa: [
      'واکنش آلرژیک موضعی یا سیستمیک (نیاز به وجود اپی‌نفرین/کیت آنافیلاکسی در کلینیک)، تخریب موقت HA طبیعی پوست در محل تزریق (ترمیم ظرف چند روز تا ۲ هفته)',
    ],
    safetyAndIfuNoteFa: 'کلینیک زیبایی بدون ویال‌های کافی هیالورونیداز و کیت اورژانس (آسپرین ۳۰۰ میلی‌گرم، اپی‌نفرین، شماره مرکز ارجاع چشم‌پزشکی) نباید تزریق فیلر انجام دهد.',
    procedureSteps: [
      { stepTitle: '۱. توقف فوری تزریق و ارزیابی CRT و بینایی', detail: 'تأیید تأخیر پرشدگی مویرگی (>۳ ثانیه) یا الگوی شبکه‌ای Livedo و چک حدت بینایی بیمار.', safetyCue: 'در کاهش دید یا درد شدید چشم، تماس فوری با مرکز اورژانس چشم‌پزشکی!' },
      { stepTitle: '۲. انفیلتراسیون پالسی هیالورونیداز در کل ناحیه ایسکمی', detail: 'رقیق‌سازی و تزریق گسترده هیالورونیداز در کل ناحیه بدون جریان، ماساژ گرم ملایم و بررسی مجدد پس از ۶۰ دقیقه.', safetyCue: 'تکرار ساعتی در صورت باقی ماندن سفیدشدگی یا CRT تأخیری.' },
      { stepTitle: '۳. درمان کمکی ضدپلاکتی و مستندسازی ساعتی', detail: 'تجویز آسپرین در صورت نبود منع، پماد/ضدعفونی ملایم و پیگیری ۲۴، ۴۸ و ۷۲ ساعته.', safetyCue: 'استفاده از آنتی‌بیوتیک در صورت ظهور پوستول یا عفونت ثانویه.' },
    ],
    educationalVideoTitle: 'PubMed / ACE Consensus — High-Dose Pulsed Hyaluronidase & Vascular Rescue Protocol',
    educationalVideoUrl: 'https://pubmed.ncbi.nlm.nih.gov/?term=DeLorenzi+high+dose+pulsed+hyaluronidase+protocol',
    educationalSourceName: 'PubMed & ACE Consensus',
  },
];
