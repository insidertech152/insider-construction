import {
  ClientParty,
  LibraryItem,
  QuoteDocument,
  EstimatingSettings,
} from './types';

export const INITIAL_SETTINGS: EstimatingSettings = {
  maxDiscountPercent: 5,
  minMarginPercent: 15,
  optionalAmountThresholdPiastres: 50000000, // 500,000.00 EGP
  followUpDays: 5,
  vatPercent: 14,
  defaultValidityDays: 30,
  libraryCostWarningDays: 90,
};

export const MOCK_CLIENTS: ClientParty[] = [
  {
    id: 'client-1',
    name: 'شركة الأمل للتطوير العقاري (م. خالد توفيق)',
    phone: '+20 100 123 4567',
    email: 'k.tawfik@alamal-dev.com',
    address: 'القاهرة الجديدة - التجمع الخامس - القطاع الذهبي',
    taxNumber: '492-310-884',
    commercialRecord: '109283-القاهرة',
  },
  {
    id: 'client-2',
    name: 'د. أحمد محمود العريان',
    phone: '+20 122 345 6789',
    email: 'dr.ahmed.arian@gmail.com',
    address: 'الشيخ زايد - كمبوند أليجريا - فيلا 42',
  },
  {
    id: 'client-3',
    name: 'شركة هندسة الديكور الحديث (م. شريف فهمي)',
    phone: '+20 111 888 9900',
    email: 's.fahmy@modern-decor.eg',
    address: 'مصر الجديدة - شارع المرغني - برج الحرية',
    taxNumber: '671-882-104',
  },
  {
    id: 'client-4',
    name: 'م. سارة العتيبي (مجموعة الأفق)',
    phone: '+20 106 555 1212',
    email: 'sara.otaibi@alofoq.sa',
    address: 'العاصمة الإدارية - حي السفارات - مبنى B4',
  },
  {
    id: 'client-5',
    name: 'مجموعة المعمار الدولية للإنشاءات',
    phone: '+20 109 999 4433',
    email: 'contracts@mearmar-intl.com',
    address: '6 أكتوبر - المنطقة الصناعية الثالثة',
    taxNumber: '334-112-901',
    commercialRecord: '88291-الجيزة',
  },
];

export const MOCK_LIBRARY_ITEMS: LibraryItem[] = [
  {
    id: 'lib-1',
    name: 'دهان بلاستيك نصف لامع جوتن فينومستك',
    workType: 'دهانات وديكورات',
    unit: 'م²',
    defaultUnitPricePiastres: 13500, // 135 EGP
    defaultEstimatedCostPiastres: 8500, // 85 EGP
    lastCostUpdateDate: '2026-10-15',
  },
  {
    id: 'lib-2',
    name: 'تأسيس وتشطيب نقطة كهرباء فينوس',
    workType: 'أعمال كهرباء وإنارة',
    unit: 'نقطة',
    defaultUnitPricePiastres: 26000, // 260 EGP
    defaultEstimatedCostPiastres: 18000, // 180 EGP
    lastCostUpdateDate: '2026-09-01',
  },
  {
    id: 'lib-3',
    name: 'توريد وتركيب سيراميك أرضيات فرز أول كليوباترا',
    workType: 'سيراميك وبورسلين',
    unit: 'م²',
    defaultUnitPricePiastres: 28500, // 285 EGP
    defaultEstimatedCostPiastres: 19500, // 195 EGP
    lastCostUpdateDate: '2026-08-20', // > 90 days ago relative to 2026-11-04!
  },
  {
    id: 'lib-4',
    name: 'أسقف جبسوم بورد كناوف مع شاسيه صاج',
    workType: 'أسقف معلقة وجبس',
    unit: 'م²',
    defaultUnitPricePiastres: 24000, // 240 EGP
    defaultEstimatedCostPiastres: 16500, // 165 EGP
    lastCostUpdateDate: '2026-10-28',
  },
  {
    id: 'lib-5',
    name: 'تأسيس تغذية وصرف الحمام والمطبخ بي بي آر ألماني',
    workType: 'سباكة وصحي',
    unit: 'مقطوعية',
    defaultUnitPricePiastres: 1850000, // 18,500 EGP
    defaultEstimatedCostPiastres: 1250000, // 12,500 EGP
    lastCostUpdateDate: '2026-10-10',
  },
  {
    id: 'lib-6',
    name: 'توريد وتركيب ألواح رخام إمبرادور إسباني',
    workType: 'سيراميك وبورسلين',
    unit: 'م²',
    defaultUnitPricePiastres: 145000, // 1,450 EGP
    defaultEstimatedCostPiastres: 105000, // 1,050 EGP
    lastCostUpdateDate: '2026-06-12', // Warning (> 90 days)
  },
  {
    id: 'lib-7',
    name: 'تركيب أبواب خشب قشرة أرو مع المجرى والمقابض',
    workType: 'نجارة وأبواب',
    unit: 'عدد',
    defaultUnitPricePiastres: 420000, // 4,200 EGP
    defaultEstimatedCostPiastres: 310000, // 3,100 EGP
    lastCostUpdateDate: '2026-10-01',
  },
  {
    id: 'lib-8',
    name: 'تأسيس خطوط تكييف كونسيلد نحاس جنوب إفريقي',
    workType: 'أعمال تكييف وتبريد',
    unit: 'م.ط',
    defaultUnitPricePiastres: 55000, // 550 EGP
    defaultEstimatedCostPiastres: 39000, // 390 EGP
    lastCostUpdateDate: '2026-09-15',
  },
  {
    id: 'lib-9',
    name: 'عزل مائي كيميائي للمسطحات الرطبة سيكا',
    workType: 'عزل مائي وحراري',
    unit: 'م²',
    defaultUnitPricePiastres: 11000, // 110 EGP
    defaultEstimatedCostPiastres: 7200, // 72 EGP
    lastCostUpdateDate: '2026-10-20',
  },
  {
    id: 'lib-10',
    name: 'تركيب أرضيات باركيه ألماني HDF فرز أول',
    workType: 'تشطيبات أرضيات',
    unit: 'م²',
    defaultUnitPricePiastres: 38000, // 380 EGP
    defaultEstimatedCostPiastres: 27500, // 275 EGP
    lastCostUpdateDate: '2026-07-01', // Warning (> 90 days)
  },
  {
    id: 'lib-11',
    name: 'تركيب واجهات جلاس وألوميتال قطاع جامبو',
    workType: 'ألوميتال وواجهات',
    unit: 'م²',
    defaultUnitPricePiastres: 220000, // 2,200 EGP
    defaultEstimatedCostPiastres: 160000, // 1,600 EGP
    lastCostUpdateDate: '2026-10-05',
  },
  {
    id: 'lib-12',
    name: 'يومية عمل فني تشطيبات وديكور خبير',
    workType: 'عمالة وإشراف',
    unit: 'يوم عمل',
    defaultUnitPricePiastres: 65000, // 650 EGP
    defaultEstimatedCostPiastres: 50000, // 500 EGP
    lastCostUpdateDate: '2026-10-30',
  },
];

export const MOCK_QUOTES: QuoteDocument[] = [
  // 1. Draft (From scratch, simple)
  {
    id: 'qt-1',
    number: 'QT-2026-0101',
    version: 1,
    status: 'draft',
    clientId: 'client-1',
    clientName: 'شركة الأمل للتطوير العقاري (م. خالد توفيق)',
    clientAddress: 'القاهرة الجديدة - التجمع الخامس - القطاع الذهبي',
    clientPhone: '+20 100 123 4567',
    projectName: 'تشطيب مقر إدارة المبيعات الرئيسي',
    site: 'التجمع الخامس - مول كابيتال',
    issueDate: '2026-11-01',
    validUntil: '2026-12-01',
    executionDays: 30,
    paymentTerms: '50% دفعة مقدمة، 40% عند الاستلام الابتدائي، 10% عند التسليم النهائي',
    currency: 'EGP',
    clientNotes: 'الأسعار شاملة التشوين والنقل للموقع.',
    internalNotes: 'الموقع مجهز بمصعد بضائع. تكلفة العمالة منخفضة.',
    items: [
      {
        id: 'item-101',
        name: 'دهان بلاستيك نصف لامع جوتن فينومستك',
        description: 'وشين سيلر + 3 سكينات معجون دايتون + 2 وش تشطيب',
        workType: 'دهانات وديكورات',
        section: 'الأعمال الداخلية',
        unit: 'م²',
        quantity: 250,
        unitPricePiastres: 13500, // 135 EGP
        estimatedUnitCostPiastres: 8500, // 85 EGP
      },
      {
        id: 'item-102',
        name: 'تأسيس وتشطيب نقطة كهرباء فينوس',
        description: 'أسلاك السويدي مع شاسيه ومفاتيح',
        workType: 'أعمال كهرباء وإنارة',
        section: 'الأعمال الداخلية',
        unit: 'نقطة',
        quantity: 40,
        unitPricePiastres: 26000, // 260 EGP
        estimatedUnitCostPiastres: 18000, // 180 EGP
      },
      {
        id: 'item-103',
        name: 'إضاءة مخفية ليد بروفايل إضافية',
        description: 'بند اختياري بناء على طلب العميل للمدخل الرئيسي',
        workType: 'أعمال كهرباء وإنارة',
        section: 'الإضاءة الديكورية',
        unit: 'م.ط',
        quantity: 30,
        unitPricePiastres: 18000, // 180 EGP
        estimatedUnitCostPiastres: 12000, // 120 EGP
        isOptional: true, // EXCLUDED from totals!
      },
    ],
    discountPercent: 0,
    applyVat: true,
    ownerRole: 'sales',
    ownerName: 'سامح فريد (مسؤول المبيعات)',
    approvalHistory: [
      {
        id: 'h-1',
        timestamp: '2026-11-01 10:00',
        action: 'إنشاء المسودة',
        role: 'sales',
        user: 'سامح فريد',
        comment: 'تم إنشاء مقايسة مبدئية لمقر المبيعات',
      },
    ],
    createdAt: '2026-11-01T10:00:00Z',
    updatedAt: '2026-11-01T10:00:00Z',
  },

  // 2. In Review - Needing Owner Approval (discount % = 8% > 5% max discount threshold)
  {
    id: 'qt-2',
    number: 'QT-2026-0102',
    version: 1,
    status: 'in_review',
    clientId: 'client-2',
    clientName: 'د. أحمد محمود العريان',
    clientAddress: 'الشيخ زايد - كمبوند أليجريا - فيلا 42',
    clientPhone: '+20 122 345 6789',
    projectName: 'تشطيب وتأثيث فيلا أليجريا بالكامل',
    site: 'الشيخ زايد - القطعة 42',
    issueDate: '2026-11-02',
    validUntil: '2026-12-02',
    executionDays: 60,
    paymentTerms: '40% مقدم، 40% دفعة ثانية، 20% عند التسليم',
    currency: 'EGP',
    clientNotes: 'طلب العميل خصم خاص 8% نظراً لحجم المشروع الكبير.',
    internalNotes: 'الخصم 8% يتجاوز الحد المسموح (5%) ويتطلب موافقة المالك شخصياً.',
    items: [
      {
        id: 'item-201',
        name: 'توريد وتركيب سيراميك أرضيات فرز أول كليوباترا',
        description: 'أرضيات الاستقبال والممرات بأسمنت ممتاز',
        workType: 'سيراميك وبورسلين',
        section: 'الأرضيات',
        unit: 'م²',
        quantity: 300,
        unitPricePiastres: 28500, // 285 EGP
        estimatedUnitCostPiastres: 19500, // 195 EGP
      },
      {
        id: 'item-202',
        name: 'توريد وتركيب ألواح رخام إمبرادور إسباني',
        description: 'للمدخل الرئيسي ودرج السلم',
        workType: 'سيراميك وبورسلين',
        section: 'الأرضيات',
        unit: 'م²',
        quantity: 80,
        unitPricePiastres: 145000, // 1,450 EGP
        estimatedUnitCostPiastres: 105000, // 1,050 EGP
      },
      {
        id: 'item-203',
        name: 'أسقف جبسوم بورد كناوف مع شاسيه صاج',
        description: 'أسقف فلات وبيوت نور بالكامل',
        workType: 'أسقف معلقة وجبس',
        section: 'الأسقف والجبس',
        unit: 'م²',
        quantity: 220,
        unitPricePiastres: 24000, // 240 EGP
        estimatedUnitCostPiastres: 16500, // 165 EGP
      },
    ],
    discountPercent: 8, // Exceeds default 5% max discount threshold!
    applyVat: true,
    ownerRole: 'sales',
    ownerName: 'سامح فريد (مسؤول المبيعات)',
    approvalHistory: [
      {
        id: 'h-201',
        timestamp: '2026-11-02 11:30',
        action: 'طلب اعتماد المقايسة',
        role: 'sales',
        user: 'سامح فريد',
        comment: 'تم رفع المقايسة للمراجعة والاعتماد (تتضمن خصم 8%)',
      },
    ],
    createdAt: '2026-11-02T11:30:00Z',
    updatedAt: '2026-11-02T11:30:00Z',
  },

  // 3. Approved Internal (Ready to send by sales)
  {
    id: 'qt-3',
    number: 'QT-2026-0103',
    version: 1,
    status: 'approved_internal',
    clientId: 'client-3',
    clientName: 'شركة هندسة الديكور الحديث (م. شريف فهمي)',
    clientAddress: 'مصر الجديدة - شارع المرغني - برج الحرية',
    clientPhone: '+20 111 888 9900',
    projectName: 'تأسيس وتشطيب عيادات الطبية الشاملة',
    site: 'مصر الجديدة - شارع المرغني',
    issueDate: '2026-10-28',
    validUntil: '2026-11-28',
    executionDays: 40,
    paymentTerms: '30% مقدم، 50% دفعات إنجاز، 20% استلام نهائي',
    currency: 'EGP',
    clientNotes: 'الالتزام بالمواصفات الطبية الخاصة بالعزل المائي والكهرباء.',
    internalNotes: 'تمت المراجعة بواسطة مدير المشاريع والاعتماد ممتاز.',
    items: [
      {
        id: 'item-301',
        name: 'تأسيس تغذية وصرف الحمام والمطبخ بي بي آر ألماني',
        description: 'شامل الضغط والاختبار بشهادة الشركة الضامنة',
        workType: 'سباكة وصحي',
        section: 'التأسيسات',
        unit: 'مقطوعية',
        quantity: 3,
        unitPricePiastres: 1850000, // 18,500 EGP
        estimatedUnitCostPiastres: 1250000, // 12,500 EGP
      },
      {
        id: 'item-302',
        name: 'عزل مائي كيميائي للمسطحات الرطبة سيكا',
        description: '3 طبقات سيكا جروت مع اختبار الغمر 48 ساعة',
        workType: 'عزل مائي وحراري',
        section: 'التأسيسات',
        unit: 'م²',
        quantity: 120,
        unitPricePiastres: 11000, // 110 EGP
        estimatedUnitCostPiastres: 7200, // 72 EGP
      },
    ],
    discountPercent: 3,
    applyVat: true,
    ownerRole: 'project_manager',
    ownerName: 'م. طارق العفيفي (مدير المشاريع)',
    approvalHistory: [
      {
        id: 'h-301',
        timestamp: '2026-10-28 09:00',
        action: 'إنشاء المقايسة',
        role: 'project_manager',
        user: 'م. طارق العفيفي',
      },
      {
        id: 'h-302',
        timestamp: '2026-10-28 14:00',
        action: 'اعتماد داخلي',
        role: 'project_manager',
        user: 'م. طارق العفيفي',
        comment: 'تمت المراجعة الفنية والمالية والاعتماد بنجاح.',
      },
    ],
    createdAt: '2026-10-28T09:00:00Z',
    updatedAt: '2026-10-28T14:00:00Z',
  },

  // 4. Sent - Awaiting reply (Sent 6 days ago - NEEDS FOLLOW UP since 6 > 5 days!)
  {
    id: 'qt-4',
    number: 'QT-2026-0104',
    version: 1,
    status: 'sent',
    clientId: 'client-4',
    clientName: 'م. سارة العتيبي (مجموعة الأفق)',
    clientAddress: 'العاصمة الإدارية - حي السفارات - مبنى B4',
    clientPhone: '+20 106 555 1212',
    projectName: 'تشطيب دور إداري كامل بالعاصمة الإدارية',
    site: 'العاصمة الإدارية - الحي الحكومي',
    issueDate: '2026-10-29', // 6 days ago relative to 2026-11-04 ->Needs follow up!
    validUntil: '2026-11-29',
    executionDays: 50,
    paymentTerms: '40% مقدم، 40% مستخلصات، 20% تسليم',
    currency: 'EGP',
    clientNotes: 'عرض سعر رسمي موجه لمجموعة الأفق.',
    internalNotes: 'تم الإرسال عبر البريد الرسمي والواتساب للعميل.',
    items: [
      {
        id: 'item-401',
        name: 'تركيب واجهات جلاس وألوميتال قطاع جامبو',
        description: 'زجاج دبل معزول صوتياً وحرارياً 6+12+6 مم',
        workType: 'ألوميتال وواجهات',
        unit: 'م²',
        quantity: 150,
        unitPricePiastres: 220000, // 2,200 EGP
        estimatedUnitCostPiastres: 160000, // 1,600 EGP
      },
      {
        id: 'item-402',
        name: 'تركيب أرضيات باركيه ألماني HDF فرز أول',
        description: 'شامل اللباد والفوم والوزرات الخشبية',
        workType: 'تشطيبات أرضيات',
        unit: 'م²',
        quantity: 200,
        unitPricePiastres: 38000, // 380 EGP
        estimatedUnitCostPiastres: 27500, // 275 EGP
      },
    ],
    discountPercent: 4,
    applyVat: true,
    ownerRole: 'owner',
    ownerName: 'م. إبراهيم حسن (المالك)',
    approvalHistory: [
      {
        id: 'h-401',
        timestamp: '2026-10-29 10:00',
        action: 'إرسال للعميل',
        role: 'sales',
        user: 'سامح فريد',
        comment: 'تم إرسال عرض السعر للعميلة بالبريد الإلكتروني',
      },
    ],
    createdAt: '2026-10-29T10:00:00Z',
    updatedAt: '2026-10-29T10:00:00Z',
  },

  // 5. Sent - Expiring soon (valid until 2026-11-06, within 7 days from 2026-11-04)
  {
    id: 'qt-5',
    number: 'QT-2026-0105',
    version: 1,
    status: 'sent',
    clientId: 'client-5',
    clientName: 'مجموعة المعمار الدولية للإنشاءات',
    clientAddress: '6 أكتوبر - المنطقة الصناعية الثالثة',
    clientPhone: '+20 109 999 4433',
    projectName: 'أعمال النجارة والأبواب لمشروع عمارة الروضة',
    site: '6 أكتوبر - الحي المتميز',
    issueDate: '2026-10-08',
    validUntil: '2026-11-06', // Expiring in 2 days!
    executionDays: 25,
    paymentTerms: '50% دفعة مقدمة، 50% عند التسليم',
    currency: 'EGP',
    clientNotes: 'صالح لمدة 30 يوماً من تاريخه.',
    items: [
      {
        id: 'item-501',
        name: 'تركيب أبواب خشب قشرة أرو مع المجرى والمقابض',
        description: 'أبواب غرف رئيسية وثانوية بشاسيه خشب سويد مكبوس',
        workType: 'نجارة وأبواب',
        unit: 'عدد',
        quantity: 24,
        unitPricePiastres: 420000, // 4,200 EGP
        estimatedUnitCostPiastres: 310000, // 3,100 EGP
      },
    ],
    discountPercent: 2,
    applyVat: true,
    ownerRole: 'sales',
    ownerName: 'سامح فريد (مسؤول المبيعات)',
    approvalHistory: [
      {
        id: 'h-501',
        timestamp: '2026-10-08 12:00',
        action: 'إرسال للعميل',
        role: 'sales',
        user: 'سامح فريد',
      },
    ],
    createdAt: '2026-10-08T12:00:00Z',
    updatedAt: '2026-10-08T12:00:00Z',
  },

  // 6. Accepted (Has "Create simplified contract" button, disabled with tooltip)
  {
    id: 'qt-6',
    number: 'QT-2026-0106',
    version: 1,
    status: 'accepted',
    clientId: 'client-1',
    clientName: 'شركة الأمل للتطوير العقاري (م. خالد توفيق)',
    clientAddress: 'القاهرة الجديدة - التجمع الخامس - القطاع الذهبي',
    clientPhone: '+20 100 123 4567',
    projectName: 'تشطيب الواجهات الخارجية لمبنى كمبوند النرجس',
    site: 'التجمع الخامس - النرجس عمارات',
    issueDate: '2026-10-01',
    validUntil: '2026-11-01',
    executionDays: 45,
    paymentTerms: '35% مقدم، 45% مستخلصات، 20% استلام نهائي',
    currency: 'EGP',
    clientNotes: 'تم قبول العرض رسمياً وتوقيع أمر الشروع.',
    internalNotes: 'أمر الشراء رقم PO-8891 مرفق.',
    acceptanceProofNote: 'تمت موافقة مجلس إدارتهم كتابياً بتاريخ 2026-10-15 وتحويل الدفعة المقدمة.',
    acceptanceProofAttachment: 'PO-8891-AlAmal.pdf',
    items: [
      {
        id: 'item-601',
        name: 'تركيب واجهات جلاس وألوميتال قطاع جامبو',
        description: 'قطاعات ثقيلة مقاومة للرياح والأمطار',
        workType: 'ألوميتال وواجهات',
        unit: 'م²',
        quantity: 320,
        unitPricePiastres: 220000, // 2,200 EGP
        estimatedUnitCostPiastres: 160000, // 1,600 EGP
      },
    ],
    discountPercent: 5,
    applyVat: true,
    ownerRole: 'owner',
    ownerName: 'م. إبراهيم حسن (المالك)',
    approvalHistory: [
      {
        id: 'h-601',
        timestamp: '2026-10-15 16:30',
        action: 'قبول العرض وتسجيل الموافقة',
        role: 'sales',
        user: 'سامح فريد',
        comment: 'تم استلام أمر الشراء الرسمى وتأكيد الدفعة المقدمة',
      },
    ],
    createdAt: '2026-10-01T09:00:00Z',
    updatedAt: '2026-10-15T16:30:00Z',
  },

  // 7 & 8: Quote v1 (superseded) and Quote v2 (draft / active version)
  {
    id: 'qt-7-v1',
    number: 'QT-2026-0080',
    version: 1,
    status: 'superseded', // Read-only old version!
    clientId: 'client-3',
    clientName: 'شركة هندسة الديكور الحديث (م. شريف فهمي)',
    clientAddress: 'مصر الجديدة - شارع المرغني - برج الحرية',
    clientPhone: '+20 111 888 9900',
    projectName: 'تشطيب شقة سكنية بالزمالك',
    site: 'الزمالك - شارع أبو الفدا',
    issueDate: '2026-09-15',
    validUntil: '2026-10-15',
    executionDays: 30,
    paymentTerms: '50% مقدم، 50% عند التسليم',
    currency: 'EGP',
    clientNotes: 'النسخة الأولى (تم استبدالها بالإصدار الثاني بناء على تعديل الكميات)',
    internalNotes: 'نسخة ملغاة ومستبدلة بـ v2.',
    items: [
      {
        id: 'item-701',
        name: 'دهان بلاستيك نصف لامع جوتن فينومستك',
        description: 'للشقة بالكامل',
        workType: 'دهانات وديكورات',
        unit: 'م²',
        quantity: 180,
        unitPricePiastres: 13500, // 135 EGP
        estimatedUnitCostPiastres: 8500,
      },
    ],
    discountPercent: 0,
    applyVat: true,
    ownerRole: 'sales',
    ownerName: 'سامح فريد (مسؤول المبيعات)',
    approvalHistory: [
      {
        id: 'h-701',
        timestamp: '2026-09-15 11:00',
        action: 'إصدار قديم تم استبداله',
        role: 'sales',
        user: 'سامح فريد',
      },
    ],
    createdAt: '2026-09-15T11:00:00Z',
    updatedAt: '2026-10-20T10:00:00Z',
  },
  {
    id: 'qt-7-v2',
    number: 'QT-2026-0080',
    version: 2, // Version 2 active draft!
    status: 'draft',
    clientId: 'client-3',
    clientName: 'شركة هندسة الديكور الحديث (م. شريف فهمي)',
    clientAddress: 'مصر الجديدة - شارع المرغني - برج الحرية',
    clientPhone: '+20 111 888 9900',
    projectName: 'تشطيب شقة سكنية بالزمالك (المعدلة)',
    site: 'الزمالك - شارع أبو الفدا',
    issueDate: '2026-10-20',
    validUntil: '2026-11-20',
    executionDays: 35,
    paymentTerms: '40% مقدم، 40% عند الانتهاء من التأسيس، 20% عند التسليم',
    currency: 'EGP',
    clientNotes: 'تمت زيادة مساحات الدهانات وإضافة التكييف الكونسيلد بناء على طلب العميل.',
    internalNotes: 'نسخة v2 محدثة.',
    items: [
      {
        id: 'item-702-1',
        name: 'دهان بلاستيك نصف لامع جوتن فينومستك',
        description: 'للشقة والممرات بعد تعديل المساحة',
        workType: 'دهانات وديكورات',
        section: 'الدهانات',
        unit: 'م²',
        quantity: 240,
        unitPricePiastres: 13500,
        estimatedUnitCostPiastres: 8500,
      },
      {
        id: 'item-702-2',
        name: 'تأسيس خطوط تكييف كونسيلد نحاس جنوب إفريقي',
        description: 'إضافة جديدة لإصدار v2',
        workType: 'أعمال تكييف وتبريد',
        section: 'التكييف',
        unit: 'م.ط',
        quantity: 45,
        unitPricePiastres: 55000,
        estimatedUnitCostPiastres: 39000,
      },
    ],
    discountPercent: 3,
    applyVat: true,
    ownerRole: 'sales',
    ownerName: 'سامح فريد (مسؤول المبيعات)',
    approvalHistory: [
      {
        id: 'h-702',
        timestamp: '2026-10-20 10:05',
        action: 'إنشاء الإصدار الثاني (v2)',
        role: 'sales',
        user: 'سامح فريد',
        comment: 'تم نسخ المقايسة وتعديل الكميات وإضافة بنود التكييف',
      },
    ],
    createdAt: '2026-10-20T10:05:00Z',
    updatedAt: '2026-10-20T10:05:00Z',
  },
];
