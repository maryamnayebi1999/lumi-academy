import cardiologyImg from '../assets/images/lesson_cardiology_ecg_1798272482446.jpg';
import facialAnatomyImg from '../assets/images/lesson_facial_anatomy_1798272482844.jpg';
import neuralNetworkImg from '../assets/images/lesson_neural_network_1798272481683.jpg';
import reactArchImg from '../assets/images/lesson_react_architecture_1798272482666.jpg';
import researchPicoImg from '../assets/images/lesson_research_pico_1798272483665.jpg';
import biomedicalStemImg from '../assets/images/lesson_biomedical_stemcells_1798274952665.jpg';
import clinicalEmergencyImg from '../assets/images/lesson_clinical_emergency_1798274951749.jpg';
import labTechniquesImg from '../assets/images/lesson_lab_techniques_1798274954025.jpg';
import englishAcademicImg from '../assets/images/lesson_english_academic_1798274954109.jpg';
import spanishMedicalImg from '../assets/images/lesson_spanish_medical_1798274953790.jpg';
import eduFacialVascularImg from '../assets/images/edu_facial_vascular_atlas_1798284464658.jpg';
import eduDiabetesCardiorenalImg from '../assets/images/edu_diabetes_cardiorenal_1798284466410.jpg';
import eduSepticShockImg from '../assets/images/edu_septic_shock_microcirculation_1798284467626.jpg';
import eduHyaluronicSkinImg from '../assets/images/edu_hyaluronic_rheology_skin_1798284467197.jpg';
import eduMedicalAiImg from '../assets/images/edu_medical_ai_pipeline_1798284468121.jpg';
import eduCtScanImg from '../assets/images/edu_ct_scan_clinical_1798358646065.jpg';
import eduEcgArrhythmiaImg from '../assets/images/edu_ecg_arrhythmia_panel_1798358647845.jpg';
import eduFacialLayersImg from '../assets/images/edu_facial_injection_layers_1798358648328.jpg';
import eduBurnsImg from '../assets/images/edu_burns_parkland_dermatology_1798358648232.jpg';

export interface EducationalImagePlate {
  id: string;
  system: string;
  sub: string;
  categoryFa: string;
  categoryEn: string;
  titleFa: string;
  titleEn: string;
  captionFa: string;
  captionEn: string;
  takeawaysFa: string[];
  takeawaysEn: string[];
  imageUrl: string;
  isNewAtlas?: boolean;
}

export const EDUCATIONAL_IMAGE_PLATES: EducationalImagePlate[] = [
  {
    id: 'plate-ct-scan-radiology',
    system: 'medicine',
    sub: 'radiology',
    categoryFa: 'رادیولوژی و سی‌تی‌اسکن · مغز و ریه',
    categoryEn: 'Radiology · Brain & Chest HRCT',
    titleFa: 'اطلس خوانش سی‌تی‌اسکن مغز (Non-Contrast CT) و ریه (HRCT Lung Window)',
    titleEn: 'Axial Brain Non-Contrast CT & Chest HRCT Lung Window Atlas',
    captionFa: 'برش آگزیال مغز برای رد خونریزی/سکته حاد در کنار برش HRCT قفسه سینه برای ارزیابی برونش‌ها، پارانشیم ریه و الگوی Ground-Glass.',
    captionEn: 'Side-by-side axial brain NCCT (ventricles, symmetry, hemorrhage exclusion) and chest HRCT parenchyma window.',
    takeawaysFa: [
      'در سی‌تی مغز: بررسی سریع Blood Can Be Very Bad (خون، سیسترن‌ها، مغز، بطن‌ها، استخوان)',
      'در سکته ایسکمیک فوق‌حاد: سی‌تی بدون کنتراست ممکن است طبیعی باشد و فقط برای رد خونریزی استفاده می‌شود',
      'در HRCT قفسه سینه: تفکیک Lung Window (پارانشیم/گراند‌گلس) از Mediastinal Window (عروق/لنفادنوپاتی)',
    ],
    takeawaysEn: [
      'Brain NCCT systematic read: Blood, Cisterns, Brain parenchyma, Ventricles, Bone',
      'Early ischemic stroke NCCT primarily excludes intracranial hemorrhage before thrombolysis',
      'Toggle lung vs mediastinal windows on chest CT to assess airways and vasculature',
    ],
    imageUrl: eduCtScanImg,
    isNewAtlas: true,
  },
  {
    id: 'plate-ecg-arrhythmias',
    system: 'medicine',
    sub: 'cardiology',
    categoryFa: 'قلب و اورژانس · تفسیر آریتمی‌های ECG',
    categoryEn: 'Cardiology · ECG Arrhythmia Strips',
    titleFa: 'مقایسه تصویری ۴ الگوی کلیدی نوار قلب (Sinus · AFib · STEMI · Complete AV Block)',
    titleEn: 'High-Yield ECG Rhythm Comparison: Sinus, AFib, STEMI & 3rd-Degree AV Block',
    captionFa: 'تفاوت واضح ریتم سینوسی طبیعی، فیبریلاسیون دهلیزی (عدم وجود موج P)، صعود ST قوس‌دار در STEMI و تفکیک کامل AV.',
    captionEn: 'Four crisp diagnostic strips contrasting normal sinus P-QRS-T, irregularly irregular AFib, acute STEMI elevation, and AV dissociation.',
    takeawaysFa: [
      'AFib: فواصل RR کاملاً نامنظم بدون موج P واضح و نیاز به ارزیابی CHA₂DS₂-VASc و پایداری همودینامیک',
      'STEMI: صعود ST ≥ 1 mm در دو لید مجاور؛ فعال‌سازی فوری کد سکته و PCI اولیه',
      'بلوک کامل AV: امواج P و QRS مستقل از هم و معمولاً نیازمند پیس‌میکر',
    ],
    takeawaysEn: [
      'AFib: irregularly irregular rhythm without discrete P waves',
      'STEMI: ST elevation in ≥2 contiguous leads mandates emergent reperfusion pathway',
      'Complete AV block: independent atrial and ventricular pacing rates',
    ],
    imageUrl: eduEcgArrhythmiaImg,
    isNewAtlas: true,
  },
  {
    id: 'plate-facial-layers-injection',
    system: 'aesthetic',
    sub: 'anatomy',
    categoryFa: 'آناتومی لایه‌ای صورت · بوتاکس و فیلر',
    categoryEn: 'Aesthetics · Layered Facial Dissection',
    titleFa: 'تشریح ۳‌بعدی لایه‌های صورت: پوست، چربی سطحی، SMAS، عضلات و شریان‌های پرخطر',
    titleEn: '3D Facial Plane Dissection: Skin, Fat Pads, Mimetic Muscles & Vascular Arcs',
    captionFa: 'نمای پروفیل سه‌رخ از پوست شفاف تا عضلات میمیک، پکیج‌های چربی و شبکه شریانی/وریدی صورت برای طراحی ایمن تزریق.',
    captionEn: 'Progressive facial depth dissection displaying fat compartments, SMAS, and high-risk arterial trunks.',
    takeawaysFa: [
      'تزریق بوتاکس در نواحی گلابلار و پیشانی نیازمند شناسایی دقیق عمق عضلات Corrugator، Procerus و Frontalis است',
      'شریان فاسیال/انگولار در چین نازولبیال مسیر متغیری دارد؛ حرکت مداوم کانولا و فشار کم ضروری است',
      'از فشار بیش‌ازحد و بولوس‌های حجیم در نواحی نزدیک شریان سوپراتروکلئار و اینفرااوربیتال پرهیز شود',
    ],
    takeawaysEn: [
      'Botulinum dosing relies on precise depth within corrugator, procerus, and frontalis bellies',
      'Facial/angular artery course varies; prioritize slow low-pressure technique',
      'Avoid large high-pressure boluses near supraorbital and supratrochlear trunks',
    ],
    imageUrl: eduFacialLayersImg,
    isNewAtlas: true,
  },
  {
    id: 'plate-burns-depth',
    system: 'medicine',
    sub: 'emergency',
    categoryFa: 'اورژانس و پوست · سوختگی‌ها و پارکلند',
    categoryEn: 'Emergency · Burn Depth Layers',
    titleFa: 'مقایسه بافت‌شناسی عمق سوختگی (درجه ۱ تا ۳) و لایه‌های پوست',
    titleEn: 'Histological Comparison of Burn Depths (Superficial to Full-Thickness)',
    captionFa: 'درگیری پیشرونده اپیدرم، درم سطحی با تاول، درم عمقی کم‌خون و نکروز تمام‌ضخامت برای تصمیم‌گیری احیا و ارجاع به مرکز سوختگی.',
    captionEn: 'Cross-sectional comparison across epidermis, dermis appendages, vasculature, and adipose tissue.',
    takeawaysFa: [
      'درجه ۱ (اپیدرم) در محاسبه درصد TBSA برای فرمول پارکلند لحاظ نمی‌شود',
      'سوختگی تمام‌ضخامت (درجه ۳): بی‌درد، چرمی یا سوخته و نیازمند دبریدمان و پیوند در مرکز سوختگی',
      'محاسبه مایع احیای ۲۴ ساعت اول (۴ یا ۲ mL × kg × %TBSA؛ نیمی در ۸ ساعت اول از زمان سوختگی)',
    ],
    takeawaysEn: [
      'Exclude superficial 1st-degree erythema from TBSA resuscitation calculations',
      'Full-thickness burns are waxy/insensate and require surgical burn center referral',
      'Give half of 24-hour fluid estimate in the first 8 hours from time of injury',
    ],
    imageUrl: eduBurnsImg,
    isNewAtlas: true,
  },
  {
    id: 'plate-facial-vascular',
    system: 'aesthetic',
    sub: 'anatomy',
    categoryFa: 'آناتومی زیبایی · پرخطر عروقی',
    categoryEn: 'Aesthetic Anatomy · High-Risk Vessels',
    titleFa: 'اطلس ۵ لایه صورت و شریان‌های پرخطر (Angular, Infraorbital, Supratrochlear)',
    titleEn: '5-Layer Facial Depth Map & Danger Zone Arteries',
    captionFa: 'نمای لایه‌به‌لایه پوست تا پریوست همراه با مسیر شریان‌های افتالمیک، سوپراتروکلئار، اینفرااوربیتال و فاسیال/انگولار.',
    captionEn: 'Cross-sectional 5 facial planes mapped against Supratrochlear, Infraorbital, Angular, and Facial arteries.',
    takeawaysFa: [
      'لایه ۱: پوست | لایه ۲: چربی سطحی | لایه ۳: SMAS | لایه ۴: چربی عمقی | لایه ۵: پریوست',
      'گلابلار و پشت بینی به دلیل آناستوموز مستقیم با شریان افتالمیک بالاترین ریسک آمبولی شبکیه را دارند',
      'در شک به انسداد عروقی (Blanching + CRT > 3s): توقف فوری تزریق و شروع پروتکل پالسی هیالورونیداز',
    ],
    takeawaysEn: [
      'Five planes from dermis to periosteum dictate safe needle/cannula depth',
      'Glabella & nasal dorsum carry direct ophthalmic arterial anastomosis',
      'With blanching or delayed capillary refill > 3s, stop and start pulsed hyaluronidase immediately',
    ],
    imageUrl: eduFacialVascularImg,
    isNewAtlas: true,
  },
  {
    id: 'plate-ha-rheology',
    system: 'aesthetic',
    sub: 'fillers',
    categoryFa: 'رئولوژی فیلر و اسکین بوستر',
    categoryEn: 'Filler Rheology & Dermal Integration',
    titleFa: 'میکروآناتومی لایه‌های پوست و توزیع ژل هیالورونیک اسید در درم و ساب‌درم',
    titleEn: 'Skin Microanatomy, Fibroblasts & Cross-Linked HA Rheology',
    captionFa: 'نمایش اپیدرم، درم، فیبروبلاست‌های تولیدکننده کلاژن نوع I/III و نحوه توزیع ژل با مدول الاستیک (G′) بالا یا اسکین بوستر.',
    captionEn: 'Epidermis, dermis collagen scaffold, fibroblasts, and tissue integration of cross-linked HA gel vs skin boosters.',
    takeawaysFa: [
      'ژل‌های با G′ بالا برای لیفت عمقی روی استخوان (گونه و چانه) و G′ پایین‌تر برای نواحی سطحی و لب مناسب‌اند',
      'اسکین بوسترها (Profhilo/Redensity) آبرسانی درم و تحریک غیرمستقیم فیبروبلاست را تقویت می‌کنند',
      'تست کشش و کلاژن‌سازی درم طی ۸ تا ۱۲ هفته پس از بیواستیمولاتورها به اوج می‌رسد',
    ],
    takeawaysEn: [
      'High-G′ cohesive gels resist shear and support deep periosteal boluses',
      'Skin boosters diffuse smoothly across superficial dermis to hydrate ECM',
      'Fibroblast neocollagenesis following PLLA/CaHA matures over 8–16 weeks',
    ],
    imageUrl: eduHyaluronicSkinImg,
    isNewAtlas: true,
  },
  {
    id: 'plate-diabetes-cardiorenal',
    system: 'medicine',
    sub: 'endocrinology',
    categoryFa: 'داخلی و غدد · ADA 2025/2026',
    categoryEn: 'Internal Medicine · ADA Cardiorenal Axis',
    titleFa: 'محور محافظت قلبی‌کلیوی در دیابت نوع ۲ (SGLT2i & GLP-1 RA)',
    titleEn: 'Type 2 Diabetes Cardiorenal Protection Axis (Pancreas · Heart · Nephron)',
    captionFa: 'ارتباط پانکراس، قلب و نفرون کلیه در درمان مبتنی بر اندام هدف فراتر از کنترل صرف HbA1c.',
    captionEn: 'Organ-protective signaling bridging glycemic control, reduced glomerular hyperfiltration, and heart failure hospitalization protection.',
    takeawaysFa: [
      'در نارسایی قلبی (HF) یا CKD با UACR ≥ 30: شروع SGLT2i مستقل از HbA1c پایه اولویت دارد',
      'در ASCVD غالب: GLP-1 RA یا SGLT2i با شواهد قلبی-عروقی انتخاب اول است',
      'پیش از شروع انسولین در DKA: سطح پتاسیم (K⁺ ≥ 3.3 mEq/L) را چک و اصلاح کنید',
    ],
    takeawaysEn: [
      'HF or albuminuric CKD prioritizes SGLT2i regardless of baseline HbA1c',
      'Predominant ASCVD benefits from GLP-1 RA or SGLT2i with proven MACE reduction',
      'Check serum potassium (K+ ≥ 3.3) before starting IV insulin in DKA',
    ],
    imageUrl: eduDiabetesCardiorenalImg,
    isNewAtlas: true,
  },
  {
    id: 'plate-septic-shock',
    system: 'medicine',
    sub: 'emergency',
    categoryFa: 'اورژانس و ICU · شوک سپتیک',
    categoryEn: 'Emergency & ICU · Septic Microcirculation',
    titleFa: 'پاتوفیزیولوژی میکروسیرکولاسیون شوک سپتیک و پاسخ به احیای همودینامیک',
    titleEn: 'Septic Shock Microcirculation, Glycocalyx Injury & Vasopressor Restoration',
    captionFa: 'مقایسه نشت مویرگی ناشی از آسیب گلیکوکالیکس در شوک سپتیک با بازگشت پرفیوژن پس از احیای مایع و نوراپی‌نفرین.',
    captionEn: 'Endothelial glycocalyx breakdown and capillary leak vs restored microcirculatory perfusion after Surviving Sepsis bundle.',
    takeawaysFa: [
      'بسته ساعت اول: لاکتات سرم، دو ست کشت خون پیش از آنتی‌بیوتیک و شروع آنتی‌بیوتیک وسیع‌الطیف فوری',
      'در هیپوتانسیون یا لاکتات ≥ 4 mmol/L: ۳۰ mL/kg کریستالوئید متعادل و نوراپی‌نفرین خط اول برای MAP ≥ 65',
      'پایش پاکسازی لاکتات، برون‌ده ادراری و زمان پرشدگی مویرگی (Capillary Refill Time)',
    ],
    takeawaysEn: [
      'Hour-1 Bundle: lactate, blood cultures before broad-spectrum IV antibiotics',
      'Balanced crystalloids + early norepinephrine target MAP ≥ 65 mmHg',
      'Reassess dynamic fluid responsiveness and capillary refill time closely',
    ],
    imageUrl: eduSepticShockImg,
    isNewAtlas: true,
  },
  {
    id: 'plate-medical-ai',
    system: 'ai',
    sub: 'ai-safety',
    categoryFa: 'پژوهش AI پزشکی و Scoping Review',
    categoryEn: 'Medical AI · Clinical Safety Pipeline',
    titleFa: 'خط لوله چندوجهی AI پزشکی و گاردریل‌های ایمنی بالینی',
    titleEn: 'Multimodal Medical AI Pipeline & Clinical Safety Guardrail Architecture',
    captionFa: 'یکپارچه‌سازی تصویر قفسه سینه، درموسکوپی و داده ژنومیک با لایه ممیزی خطای بالینی و پرهیز از توهم استنادی.',
    captionEn: 'Fusing chest imaging, dermoscopy, and genomic tracks through a physician-in-the-loop safety validation shield.',
    takeawaysFa: [
      'خطرناک‌ترین خطاهای LLM در پزشکی: نادیده گرفتن Red Flags اورژانسی و دوز اشتباه در بارداری/کلیه',
      'در داده‌های نامتعادل پزشکی، AUROC، حساسیت (Sensitivity) و Calibration مهم‌تر از Accuracy خام است',
      'استاندارد JBI PCC و چک‌لیست PRISMA-ScR چارچوب اصلی مقاله Scoping Review شماست',
    ],
    takeawaysEn: [
      'Highest-risk LLM medical failures: missed emergency red flags and unsafe renal/pregnancy dosing',
      'Use Sensitivity, AUROC, and calibration rather than raw accuracy on imbalanced cohorts',
      'JBI PCC framework + PRISMA-ScR governs rigorous scoping review reporting',
    ],
    imageUrl: eduMedicalAiImg,
    isNewAtlas: true,
  },
  {
    id: 'plate-cardiology-ecg',
    system: 'medicine',
    sub: 'cardiology',
    categoryFa: 'قلب و عروق · ECG',
    categoryEn: 'Cardiology · ECG Conduction',
    titleFa: 'مسیر هدایت الکتریکی قلب و امواج P-QRS-T',
    titleEn: 'Cardiac Conduction System & ECG P-QRS-T Waveform Alignment',
    captionFa: 'تطبیق گره سینوسی، گره AV و الیاف پورکنژ با فواصل PR، QRS و قطعه ST.',
    captionEn: 'SA node, AV nodal delay, His-Purkinje activation aligned with PR, QRS, and ST segments.',
    takeawaysFa: [
      'PR طبیعی ۱۲۰ تا ۲۰۰ میلی‌ثانیه (۳ تا ۵ مربع کوچک) و QRS طبیعی زیر ۱۲۰ میلی‌ثانیه',
      'در STEMI تحتانی (II, III, aVF) همیشه لید V4R را پیش از نیترات چک کنید',
      'Mobitz II با PR ثابت و افت ناگهانی QRS نیازمند آمادگی پیس‌میکر است',
    ],
    takeawaysEn: [
      'Normal PR 120–200 ms; narrow QRS < 120 ms',
      'Always capture V4R in inferior STEMI before giving nitroglycerin',
      'Fixed PR with sudden dropped beats defines high-risk Mobitz II',
    ],
    imageUrl: cardiologyImg,
  },
  {
    id: 'plate-clinical-emergency',
    system: 'medicine',
    sub: 'internal',
    categoryFa: 'طب بالینی و اورژانس',
    categoryEn: 'Clinical Medicine & Triage',
    titleFa: 'تریاژ بالینی، مانیتورینگ همودینامیک و فشار خون',
    titleEn: 'Clinical Vital Monitoring & Outpatient vs Emergency Triage',
    captionFa: 'ارزیابی هم‌زمان علائم حیاتی، فشار خون (ESH/AHA 2025) و علائم هشدار اندام هدف.',
    captionEn: 'Simultaneous vital signs, blood pressure staging, and end-organ emergency red flag detection.',
    takeawaysFa: [
      'فشار خون بسیار بالا بدون آسیب حاد اندام هدف = Urgency (کاهش تدریجی خوراکی)',
      'فشار بالا + درد قفسه سینه، کاهش هوشیاری، ادم ریه یا AKI = Emergency (کاهش کنترل‌شده وریدی)',
      'پاسخ به درمان سرپایی و عوارض دارویی در بارداری همیشه با گایدلاین رسمی کنترل شود',
    ],
    takeawaysEn: [
      'Severe BP without acute organ injury = urgency; oral titration',
      'End-organ damage (ACS, stroke, pulmonary edema) = hypertensive emergency',
      'Always cross-check pregnancy teratogenicity before prescribing',
    ],
    imageUrl: clinicalEmergencyImg,
  },
  {
    id: 'plate-facial-zones',
    system: 'aesthetic',
    sub: 'md-codes',
    categoryFa: 'زیبایی · MD Codes و آناتومی',
    categoryEn: 'Aesthetics · MD Codes & Vascular Zones',
    titleFa: 'نقشه نقاط آناتومیک صورت و عروق کلیدی تزریق',
    titleEn: 'Facial Topographic Zones & Key Injectables Reference',
    captionFa: 'پراکندگی شریان فاسیال، نازولبیال و نقاط تکیه‌گاه عمقی صورت.',
    captionEn: 'Topographic facial arterial mapping and periosteal lifting vectors.',
    takeawaysFa: [
      'تزریق آهسته، کم‌فشار و پیوسته ایمن‌تر از تکیه صرف بر آسپیراسیون منفی است',
      'شناخت عمق دقیق سوزن یا کانولا (25G vs 27G) از آسیب عروق لایه ۲–۳ جلوگیری می‌کند',
      'هر کلینیک باید کیت اورژانس هیالورونیداز و لیست چک علائم چشمی آماده داشته باشد',
    ],
    takeawaysEn: [
      'Low plunger pressure and continuous motion outweigh negative aspiration alone',
      'Plane awareness between superficial fat, SMAS, and periosteum prevents ischemia',
      'Keep emergency hyaluronidase kits stocked at point of care',
    ],
    imageUrl: facialAnatomyImg,
  },
  {
    id: 'plate-biomedical-msc',
    system: 'biomedical',
    sub: 'stem-cells',
    categoryFa: 'زیست‌پزشکی · سلول بنیادی و پوست',
    categoryEn: 'Biomedical · MSCs & Skin ECM',
    titleFa: 'سلول‌های بنیادی مزانشیمی و ماتریکس کلاژن در ترمیم پوست',
    titleEn: 'Mesenchymal Stem Cells & Dermal Extracellular Matrix Remodeling',
    captionFa: 'اثر پاراکرین MSCs و وزیکول‌های خارج‌سلولی بر فیبروبلاست‌ها، رگ‌زایی VEGF و کلاژن I/III.',
    captionEn: 'MSC paracrine signaling shifting macrophages M1→M2 and stimulating Type I/III collagen deposition.',
    takeawaysFa: [
      'معیار ISCT: مثبت ≥ ۹۵٪ برای CD73, CD90, CD105 و منفی ≤ ۲٪ برای CD34, CD45',
      'تغییر فنوتیپ ماکروفاژ از M1 التهابی به M2 ترمیمی اسکار فیبروتیک را کاهش می‌دهد',
      'استاندارد MISEV2023 برای توصیف وزیکول‌های خارج‌سلولی و اگزوزوم‌ها الزامی است',
    ],
    takeawaysEn: [
      'ISCT minimal criteria require CD73+/CD90+/CD105+ (≥95%) and CD34-/CD45- (≤2%)',
      'Paracrine secretome drives angiogenesis and balanced ECM remodeling',
      'Follow MISEV2023 guidelines for extracellular vesicle characterization',
    ],
    imageUrl: biomedicalStemImg,
  },
  {
    id: 'plate-lab-bench',
    system: 'biomedical',
    sub: 'lab-assays',
    categoryFa: 'آزمایشگاه از صفر · PCR و فلو',
    categoryEn: 'Wet Lab From Zero · Molecular Assays',
    titleFa: 'کار عملی در هود استریل، کشت سلول، PCR، ELISA و فلوسیتومتری',
    titleEn: 'Sterile Biosafety Hood, Cell Culture, qPCR, ELISA & Flow Cytometry',
    captionFa: 'مقایسه سطح سنجش (DNA/mRNA/پروتئین/مارکر سطحی) و کنترل‌های ضروری مثبت، منفی و Isotype.',
    captionEn: 'Benchtop workflow comparing sterile culture, qPCR transcripts, ELISA cytokines, and single-cell flow cytometry.',
    takeawaysFa: [
      'همیشه در qRT-PCR کنترل NTC (بدون الگو) و ژن مرجع (GAPDH/ACTB) قرار دهید',
      'در فلوسیتومتری، Isotype و FMO control برای تعیین مرز مثبت‌بودن حیاتی است',
      'ضدعفونی هود BSL-2 با اتانول ۷۰٪ پیش از شروع و تست دوره‌ای مایکوپلاسما را فراموش نکنید',
    ],
    takeawaysEn: [
      'Include NTC and housekeeping normalization controls in every qPCR run',
      'Use Isotype and FMO controls to gate surface markers accurately in Flow Cytometry',
      'Strict BSL-2 aseptic workflow prevents mycoplasma and fungal contamination',
    ],
    imageUrl: labTechniquesImg,
  },
  {
    id: 'plate-prisma-pico',
    system: 'biomedical',
    sub: 'exp-design',
    categoryFa: 'روش پژوهش · PICO و PRISMA',
    categoryEn: 'Research Design · PICO & PRISMA-ScR',
    titleFa: 'طراحی سؤال پژوهشی PICO/PCC و انتخاب طرح مطالعه بالینی',
    titleEn: 'Evidence Pyramid, PICO/PCC Question Architecture & PRISMA Flow',
    captionFa: 'تبدیل ابهام بالینی به رشته جستجوی Boolean در PubMed و انتخاب طرح مطالعه متناسب.',
    captionEn: 'Translating clinical hypotheses into PubMed Boolean search queries and reproducible evidence synthesis.',
    takeawaysFa: [
      'برای Scoping Review از PCC (جمعیت، مفهوم، بستر) و برای کارآزمایی از PICO استفاده کنید',
      'عملگر OR برای مترادف‌ها و AND برای اتصال مفاهیم مستقل است',
      'هرگز DOI یا سال انتشار را بدون چک مستقیم در PubMed/Crossref در مقاله نیاورید',
    ],
    takeawaysEn: [
      'Use PCC for Scoping Reviews (JBI) and PICO for interventional systematic questions',
      'Group synonyms with OR and intersect distinct concepts with AND',
      'Verify every DOI and PMID manually in PubMed or Crossref',
    ],
    imageUrl: researchPicoImg,
  },
  {
    id: 'plate-neural-net',
    system: 'ai',
    sub: 'nn',
    categoryFa: 'یادگیری عمیق و شبکه‌های عصبی',
    categoryEn: 'Deep Learning · Backprop & Transformers',
    titleFa: 'معماری شبکه‌های عصبی عمیق، توابع فعال‌سازی و کنترل Overfitting',
    titleEn: 'Deep Neural Network Layers, Forward Pass & Backpropagation',
    captionFa: 'چرخه Forward Pass، محاسبه Loss، قاعده زنجیره‌ای Backprop و تنظیم Dropout و Early Stopping.',
    captionEn: 'From matrix projection and non-linear activations (ReLU/GELU) to gradient descent weight updates.',
    takeawaysFa: [
      'بدون تابع غیرخطی (ReLU/GELU)، شبکه ۱۰۰‌لایه معادل یک مدل خطی ساده است',
      'بالا رفتن Validation Loss هم‌زمان با کاهش Training Loss نشانه کلاسیک Overfitting است',
      'تنظیم Learning Rate و Dropout پایداری مدل را در دیتاست‌های پزشکی کوچک حفظ می‌کند',
    ],
    takeawaysEn: [
      'Non-linear activations unlock hierarchical pattern representation',
      'Diverging train vs validation loss signals memorization (overfitting)',
      'Regularize small biomedical cohorts using dropout and cross-validation',
    ],
    imageUrl: neuralNetworkImg,
  },
  {
    id: 'plate-python-arch',
    system: 'programming',
    sub: 'react',
    categoryFa: 'برنامه‌نویسی · پایتون و معماری نرم‌افزار',
    categoryEn: 'Programming · Architecture & Data Flow',
    titleFa: 'ساختار ماژولار کدنویسی، جریان یک‌طرفه داده و ابزارهای علم داده',
    titleEn: 'Clean Component Architecture & Systematic Programming Foundations',
    captionFa: 'درک State، توابع خالص، تفکیک منطق از رابط کاربری و آماده‌سازی پایپلاین تحلیل Pandas.',
    captionEn: 'Unidirectional data flow, clean type safety, and modular engineering foundations from zero.',
    takeawaysFa: [
      'داده قابل محاسبه از State فعلی را در State جدید کپی نکنید (Derived State)',
      'تابع خالص بدون عارضه جانبی به سادگی قابل تست خودکار است',
      'پاکسازی داده و حذف تکراری‌های DOI با Pandas اولین پروژه کاربردی پژوهشگر است',
    ],
    takeawaysEn: [
      'Compute derived values directly during render instead of duplicating state',
      'Pure functions make automated unit testing fast and deterministic',
      'Start medical coding with Pandas cohort cleaning and DOI deduplication',
    ],
    imageUrl: reactArchImg,
  },
  {
    id: 'plate-english-oet',
    system: 'english',
    sub: 'oet',
    categoryFa: 'انگلیسی پزشکی · OET و دکترای ۲۰۲۸',
    categoryEn: 'Medical English · OET & 2028 PhD Track',
    titleFa: 'ارتباط همدلانه با بیمار (ICE) و نگارش آکادمیک B1–B2 تا C1',
    titleEn: 'Clinical Communication (ICE), OET Referral Letters & PhD Writing',
    captionFa: 'تبدیل اصطلاحات تخصصی به زبان قابل فهم بیمار و چیدمان ۵‌پاراگرافی نامه ارجاع بالینی.',
    captionEn: 'Translating clinical jargon into clear patient-friendly phrasing and structured OET referral prose.',
    takeawaysFa: [
      'قانون ICE در Speaking: اول Ideas، Concerns و Expectations بیمار را بپرسید',
      'در نامه ارجاع فقط نکات مرتبط با تخصص مقصد را انتخاب کنید (Relevance)',
      'تمرین هم‌زمان واژگان مقاله Scoping Review دایره لغات آکادمیک را به سطح C1 می‌رساند',
    ],
    takeawaysEn: [
      'Elicit patient Ideas, Concerns, and Expectations early in OET Speaking',
      'Filter case notes for recipient relevance rather than copying raw histories',
      'Pair medical plain language with academic paper synthesis daily',
    ],
    imageUrl: englishAcademicImg,
  },
  {
    id: 'plate-spanish-med',
    system: 'spanish',
    sub: 'es-medical',
    categoryFa: 'زبان اسپانیایی و ویزیت بیمار',
    categoryEn: 'Medical Spanish · Ser vs Estar',
    titleFa: 'اسپانیایی از صفر تا مطب: Ser / Estar و پرسش علائم بالینی',
    titleEn: 'Spanish Foundations: Ser vs Estar & Outpatient Clinical Phrases',
    captionFa: 'کاربرد صحیح Ser برای هویت و بیماری مزمن در برابر Estar برای وضعیت حاد و درد بیمار.',
    captionEn: 'Mastering verb distinctions and essential patient intake questions from zero.',
    takeawaysFa: [
      'Soy médica (پزشک هستم - هویت) در برابر ¿Cómo está hoy? (امروز چطورید - حالت)',
      'سؤال کلیدی مطب: ¿Dónde le duele? (کجا درد دارد؟) و ¿Es alérgico/a? (آلرژی دارید؟)',
      'حرف h در اسپانیایی صامت است: hospital = اوسپیتال',
    ],
    takeawaysEn: [
      'Use Ser for permanent traits/diagnoses and Estar for acute state/location',
      'Core clinical intake: ¿Dónde le duele? and ¿Desde cuándo?',
      'Spanish pronunciation is phonetic and silent on initial h (hospital)',
    ],
    imageUrl: spanishMedicalImg,
  },
];

export function filterEducationalPlates(
  plates: EducationalImagePlate[],
  systemFilter: string,
  query: string
): EducationalImagePlate[] {
  const q = (query || '').trim().toLowerCase();
  return plates.filter((p) => {
    const sysOk = !systemFilter || p.system === systemFilter;
    if (!sysOk) return false;
    if (!q) return true;
    const hay = `${p.titleFa} ${p.titleEn} ${p.captionFa} ${p.captionEn} ${p.categoryFa} ${p.categoryEn} ${p.takeawaysFa.join(' ')}`.toLowerCase();
    return hay.includes(q);
  });
}

export {
  eduFacialVascularImg,
  eduDiabetesCardiorenalImg,
  eduSepticShockImg,
  eduHyaluronicSkinImg,
  eduMedicalAiImg,
  eduCtScanImg,
  eduEcgArrhythmiaImg,
  eduFacialLayersImg,
  eduBurnsImg,
};
