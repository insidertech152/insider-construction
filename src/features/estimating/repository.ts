/**
 * repository.ts
 * In-memory + localStorage repository layer with realistic Egyptian mock data.
 * Zero database dependencies, fully replaceable with API/backend in the future.
 */

import {
  Quote,
  LibraryItem,
  Party,
  CompanyEstimatingSettings,
  QuoteQueryParams,
  QuoteMetrics,
} from './types';
import { calculateQuoteFinancials, DEFAULT_ESTIMATING_SETTINGS } from './rules';
import { generateClientSnapshot, isQuoteExpired, isQuoteExpiringSoon, isQuoteNeedingFollowUp } from './workflow';

const STORAGE_KEYS = {
  QUOTES: 'app_estimating_quotes_v1',
  LIBRARY: 'app_estimating_library_v1',
  PARTIES: 'app_estimating_parties_v1',
  SETTINGS: 'app_estimating_settings_v1',
};

// -------------------------------------------------------------
// Realistic Seed Data
// -------------------------------------------------------------

export const SEED_PARTIES: Party[] = [
  {
    id: 'party-1',
    name: 'شركة المنير للتطوير العقاري',
    phone: '01001234567',
    email: 'info@elmounir.net',
    address: 'التجمع الخامس، القاهرة الجديدة',
    role: 'developer',
    commercialRegistration: 'CR-104928',
    taxNumber: 'TX-492-104',
  },
  {
    id: 'party-2',
    name: 'م. طارق السويدي',
    phone: '01223456789',
    email: 'tarek.elsewedy@gmail.com',
    address: 'فيلا 44، سوديك بيفرلي هيلز، الشيخ زايد',
    role: 'client',
  },
  {
    id: 'party-3',
    name: 'أ. شريف فهمي',
    phone: '01119876543',
    email: 'sherif.fahmy@outlook.com',
    address: 'شقة 12، ماونتن فيو، التجمع الخامس',
    role: 'client',
  },
  {
    id: 'party-4',
    name: 'د. نادية الجوهري',
    phone: '01098765432',
    email: 'nadia.elgohary@mansoura.edu',
    address: 'دوبلكس 3B، الحي التاسع، الشيخ زايد',
    role: 'client',
  },
  {
    id: 'party-5',
    name: 'شركة نكست هوم للمقاولات التخصصية',
    phone: '01200001122',
    email: 'contracts@nexthome-eg.com',
    address: 'المعادي، القاهرة',
    role: 'contractor',
  },
];

export const SEED_LIBRARY_ITEMS: LibraryItem[] = [
  {
    id: 'lib-1',
    name: 'دهان بلاستيك نصف لامع كابارول (وجهين وسيلر ومعجون)',
    workType: 'دهانات',
    unit: 'م²',
    defaultPricePiastres: 14500, // 145 EGP
    estimatedCostPiastres: 9500,  // 95 EGP
    lastCostUpdate: '2026-10-15',
  },
  {
    id: 'lib-2',
    name: 'سلك وتمديدات نقطة كهرباء إنارة وبرايز سويدي أصلي',
    workType: 'كهرباء',
    unit: 'نقطة',
    defaultPricePiastres: 22000, // 220 EGP
    estimatedCostPiastres: 15000, // 150 EGP
    lastCostUpdate: '2026-10-20',
  },
  {
    id: 'lib-3',
    name: 'تأسيس شبكة سباكة حمام مواسير BR ألماني مع العزل والاختبار',
    workType: 'سباكة',
    unit: 'مقطوعية',
    defaultPricePiastres: 850000, // 8,500 EGP
    estimatedCostPiastres: 620000, // 6,200 EGP
    lastCostUpdate: '2026-09-01', // Outdated test
    isOutdated: true,
  },
  {
    id: 'lib-4',
    name: 'توريد وتركيب بورسلين أرضيات كليوباترا فرز أول 60×120',
    workType: 'بلاط',
    unit: 'م²',
    defaultPricePiastres: 38000, // 380 EGP
    estimatedCostPiastres: 27000, // 270 EGP
    lastCostUpdate: '2026-10-28',
  },
  {
    id: 'lib-5',
    name: 'مصنعية لصق وتركيب سيراميك حوائط حمامات ومطابخ',
    workType: 'بلاط',
    unit: 'م²',
    defaultPricePiastres: 16000, // 160 EGP
    estimatedCostPiastres: 11000, // 110 EGP
    lastCostUpdate: '2026-10-25',
  },
  {
    id: 'lib-6',
    name: 'سقف معلق فلات جبس بورد كناوف أخضر مقاوم للرطوبة',
    workType: 'جبس بورد',
    unit: 'م²',
    defaultPricePiastres: 26000, // 260 EGP
    estimatedCostPiastres: 18000, // 180 EGP
    lastCostUpdate: '2026-10-18',
  },
  {
    id: 'lib-7',
    name: 'بيت نور جانبي مع شفة وفيوتك شادو لاين',
    workType: 'جبس بورد',
    unit: 'م.ط',
    defaultPricePiastres: 14000, // 140 EGP
    estimatedCostPiastres: 9000,  // 90 EGP
    lastCostUpdate: '2026-10-18',
  },
  {
    id: 'lib-8',
    name: 'باب غرفة خشب موسكي قشرة أرو طبيعي بالحلق والكالون والدهان',
    workType: 'نجارة',
    unit: 'عدد',
    defaultPricePiastres: 450000, // 4,500 EGP
    estimatedCostPiastres: 320000, // 3,200 EGP
    lastCostUpdate: '2026-10-10',
  },
  {
    id: 'lib-9',
    name: 'شباك ألوميتال قطاع جامبو زجاج دبل كاتم للصوت',
    workType: 'ألوميتال',
    unit: 'م²',
    defaultPricePiastres: 280000, // 2,800 EGP
    estimatedCostPiastres: 210000, // 2,100 EGP
    lastCostUpdate: '2026-10-12',
  },
  {
    id: 'lib-10',
    name: 'عزل كيميائي أسمنتي سيكاتوب 107 وجهين متعامدين للحمامات',
    workType: 'عزل',
    unit: 'م²',
    defaultPricePiastres: 12000, // 120 EGP
    estimatedCostPiastres: 7500,  // 75 EGP
    lastCostUpdate: '2026-10-22',
  },
  {
    id: 'lib-11',
    name: 'تمديدات وتجهيز خطوط مواسير نحاس وكهرباء تكييف كونسيلد',
    workType: 'تكييف',
    unit: 'نقطة',
    defaultPricePiastres: 35000, // 350 EGP
    estimatedCostPiastres: 24000, // 240 EGP
    lastCostUpdate: '2026-10-14',
  },
  {
    id: 'lib-12',
    name: 'تجاليد حوائط بديل خشب وبديل رخام PVC مودرن مع إضاءة ليد',
    workType: 'ديكورات',
    unit: 'م.ط',
    defaultPricePiastres: 32000, // 320 EGP
    estimatedCostPiastres: 21000, // 210 EGP
    lastCostUpdate: '2026-10-30',
  },
];

export function createSeedQuotes(): Quote[] {
  const quotes: Quote[] = [];

  // Quote 1: Draft - تشطيب شقة التجمع
  const q1Items = [
    {
      id: 'q1-it-1',
      quoteId: 'quote-1',
      name: 'دهان بلاستيك نصف لامع كابارول',
      workType: 'دهانات' as const,
      unit: 'م²' as const,
      quantity: 450,
      unitPricePiastres: 14500,
      lineTotalPiastres: 6525000,
      estimatedUnitCostPiastres: 9500,
      estimatedTotalCostPiastres: 4275000,
      marginPercent: 34.5,
      isOptional: false,
      order: 1,
    },
    {
      id: 'q1-it-2',
      quoteId: 'quote-1',
      name: 'توريد وتركيب بورسلين أرضيات 60×120',
      workType: 'بلاط' as const,
      unit: 'م²' as const,
      quantity: 130,
      unitPricePiastres: 38000,
      lineTotalPiastres: 4940000,
      estimatedUnitCostPiastres: 27000,
      estimatedTotalCostPiastres: 3510000,
      marginPercent: 28.9,
      isOptional: false,
      order: 2,
    },
    {
      id: 'q1-it-3',
      quoteId: 'quote-1',
      name: 'تجاليد بديل خشب ديكورية بالريسبشن',
      workType: 'ديكورات' as const,
      unit: 'م.ط' as const,
      quantity: 25,
      unitPricePiastres: 32000,
      lineTotalPiastres: 800000,
      estimatedUnitCostPiastres: 21000,
      estimatedTotalCostPiastres: 525000,
      marginPercent: 34.4,
      isOptional: true, // Optional item
      order: 3,
    },
  ];

  const q1Totals = calculateQuoteFinancials({
    items: q1Items,
    discountPercent: 0,
    isVatIncluded: false,
  });

  quotes.push({
    id: 'quote-1',
    number: 'QT-2025-0840',
    version: 1,
    status: 'draft',
    clientPartyId: 'party-3',
    clientName: 'أ. شريف فهمي',
    projectName: 'تشطيب شقة ماونتن فيو',
    siteLocation: 'ماونتن فيو، التجمع الخامس',
    issueDate: '2026-11-01',
    validUntil: '2026-11-15',
    executionDays: 60,
    paymentTerms: '40% دفعة مقدمة، 40% بعد انتهاء التأسيس والبلاط، 20% عند التسليم',
    currency: 'ج.م',
    sections: [],
    items: q1Items,
    discountPercent: q1Totals.discountPercent,
    isVatIncluded: q1Totals.isVatIncluded,
    vatPercent: q1Totals.vatPercent,
    subtotalPiastres: q1Totals.subtotalPiastres,
    discountAmountPiastres: q1Totals.discountAmountPiastres,
    taxableBasePiastres: q1Totals.taxableBasePiastres,
    vatAmountPiastres: q1Totals.vatAmountPiastres,
    grandTotalPiastres: q1Totals.grandTotalPiastres,
    optionalTotalPiastres: q1Totals.optionalTotalPiastres,
    estimatedTotalCostPiastres: q1Totals.estimatedTotalCostPiastres,
    expectedProfitPiastres: q1Totals.expectedProfitPiastres,
    marginPercent: q1Totals.marginPercent,
    hasUnknownCostItems: q1Totals.hasUnknownCostItems,
    needsOwnerApproval: q1Totals.needsOwnerApproval,
    ownerApprovalReasons: q1Totals.ownerApprovalReasons,
    clientNotes: 'الأسعار شاملة التشوين والنظافة والتسليم للموقع.',
    internalNotes: 'المقاول متاح للبدء فور التوقيع.',
    auditLogs: [
      {
        id: 'log-1',
        quoteId: 'quote-1',
        action: 'create',
        performedByRole: 'sales',
        performedByName: 'أحمد مندوب المبيعات',
        timestamp: '2026-11-01T10:00:00Z',
      },
    ],
    createdByRole: 'sales',
    createdAt: '2026-11-01T10:00:00Z',
    updatedAt: '2026-11-01T10:00:00Z',
  });

  // Quote 2: In Review - Needs Owner Approval (High discount 8% & low margin 12.8%)
  const q2Items = [
    {
      id: 'q2-it-1',
      quoteId: 'quote-2',
      name: 'توريد وتركيب بورسلين أرضيات كليوباترا',
      workType: 'بلاط' as const,
      unit: 'م²' as const,
      quantity: 300,
      unitPricePiastres: 34000, // discounted price
      lineTotalPiastres: 10200000,
      estimatedUnitCostPiastres: 29000, // high cost
      estimatedTotalCostPiastres: 8700000,
      marginPercent: 14.7,
      isOptional: false,
      order: 1,
    },
    {
      id: 'q2-it-2',
      quoteId: 'quote-2',
      name: 'سقف معلق جبس بورد كناوف',
      workType: 'جبس بورد' as const,
      unit: 'م²' as const,
      quantity: 200,
      unitPricePiastres: 24000,
      lineTotalPiastres: 4800000,
      estimatedUnitCostPiastres: 21500,
      estimatedTotalCostPiastres: 4300000,
      marginPercent: 10.4,
      isOptional: false,
      order: 2,
    },
  ];

  const q2Totals = calculateQuoteFinancials({
    items: q2Items,
    discountPercent: 8, // Exceeds 5% limit -> Triggers owner approval
    isVatIncluded: true,
  });

  quotes.push({
    id: 'quote-2',
    number: 'QT-2025-0841',
    version: 1,
    status: 'in_review',
    clientPartyId: 'party-1',
    clientName: 'شركة المنير للتطوير العقاري',
    projectName: 'تشطيب مقر إداري بالمول',
    siteLocation: 'القطاع الأول، القاهرة الجديدة',
    issueDate: '2026-11-02',
    validUntil: '2026-11-20',
    executionDays: 45,
    paymentTerms: 'مستخلصات دورية شهرية بنسبة الإنجاز المعتمد',
    currency: 'ج.م',
    sections: [],
    items: q2Items,
    discountPercent: q2Totals.discountPercent,
    isVatIncluded: q2Totals.isVatIncluded,
    vatPercent: q2Totals.vatPercent,
    subtotalPiastres: q2Totals.subtotalPiastres,
    discountAmountPiastres: q2Totals.discountAmountPiastres,
    taxableBasePiastres: q2Totals.taxableBasePiastres,
    vatAmountPiastres: q2Totals.vatAmountPiastres,
    grandTotalPiastres: q2Totals.grandTotalPiastres,
    optionalTotalPiastres: q2Totals.optionalTotalPiastres,
    estimatedTotalCostPiastres: q2Totals.estimatedTotalCostPiastres,
    expectedProfitPiastres: q2Totals.expectedProfitPiastres,
    marginPercent: q2Totals.marginPercent,
    hasUnknownCostItems: q2Totals.hasUnknownCostItems,
    needsOwnerApproval: q2Totals.needsOwnerApproval,
    ownerApprovalReasons: q2Totals.ownerApprovalReasons,
    clientNotes: 'الأسعار تشمل ضريبة القيمة المضافة 14% وإصدار فاتورة ضريبية.',
    internalNotes: 'العميل مطوّر ويطلب خصماً كبيراً، لذلك الهامش أقل من 15%.',
    auditLogs: [
      {
        id: 'log-2a',
        quoteId: 'quote-2',
        action: 'create',
        performedByRole: 'sales',
        performedByName: 'أحمد مندوب المبيعات',
        timestamp: '2026-11-02T11:00:00Z',
      },
      {
        id: 'log-2b',
        quoteId: 'quote-2',
        action: 'submit_review',
        performedByRole: 'sales',
        performedByName: 'أحمد مندوب المبيعات',
        timestamp: '2026-11-02T14:30:00Z',
        comment: 'طلب اعتماد استثنائي لخصم 8% لمطوّر عقاري',
      },
    ],
    createdByRole: 'sales',
    createdAt: '2026-11-02T11:00:00Z',
    updatedAt: '2026-11-02T14:30:00Z',
  });

  // Quote 3: Approved Internal - Ready to send
  const q3Items = [
    {
      id: 'q3-it-1',
      quoteId: 'quote-3',
      name: 'تأسيس سباكة حمامات ومطبخ مواسير BR ألماني',
      workType: 'سباكة' as const,
      unit: 'مقطوعية' as const,
      quantity: 3,
      unitPricePiastres: 850000,
      lineTotalPiastres: 2550000,
      estimatedUnitCostPiastres: 620000,
      estimatedTotalCostPiastres: 1860000,
      marginPercent: 27.1,
      isOptional: false,
      order: 1,
    },
    {
      id: 'q3-it-2',
      quoteId: 'quote-3',
      name: 'تمديدات كهرباء إنارة وبرايز وتكييفات',
      workType: 'كهرباء' as const,
      unit: 'نقطة' as const,
      quantity: 120,
      unitPricePiastres: 22000,
      lineTotalPiastres: 2640000,
      estimatedUnitCostPiastres: 15000,
      estimatedTotalCostPiastres: 1800000,
      marginPercent: 31.8,
      isOptional: false,
      order: 2,
    },
  ];

  const q3Totals = calculateQuoteFinancials({
    items: q3Items,
    discountPercent: 3,
    isVatIncluded: false,
  });

  quotes.push({
    id: 'quote-3',
    number: 'QT-2025-0842',
    version: 1,
    status: 'approved_internal',
    clientPartyId: 'party-2',
    clientName: 'م. طارق السويدي',
    projectName: 'تشطيب فيلا سوديك بيفرلي هيلز',
    siteLocation: 'سوديك بيفرلي هيلز، الشيخ زايد',
    issueDate: '2026-11-03',
    validUntil: '2026-11-17',
    executionDays: 90,
    paymentTerms: '30% مقدم، 40% منتصف الأعمال، 30% استلام وتسليم',
    currency: 'ج.م',
    sections: [],
    items: q3Items,
    discountPercent: q3Totals.discountPercent,
    isVatIncluded: q3Totals.isVatIncluded,
    vatPercent: q3Totals.vatPercent,
    subtotalPiastres: q3Totals.subtotalPiastres,
    discountAmountPiastres: q3Totals.discountAmountPiastres,
    taxableBasePiastres: q3Totals.taxableBasePiastres,
    vatAmountPiastres: q3Totals.vatAmountPiastres,
    grandTotalPiastres: q3Totals.grandTotalPiastres,
    optionalTotalPiastres: q3Totals.optionalTotalPiastres,
    estimatedTotalCostPiastres: q3Totals.estimatedTotalCostPiastres,
    expectedProfitPiastres: q3Totals.expectedProfitPiastres,
    marginPercent: q3Totals.marginPercent,
    hasUnknownCostItems: q3Totals.hasUnknownCostItems,
    needsOwnerApproval: q3Totals.needsOwnerApproval,
    ownerApprovalReasons: q3Totals.ownerApprovalReasons,
    clientNotes: 'صلاحية العرض أسبوعين من تاريخ الاعتماد.',
    internalNotes: 'المكتب الفني راجع المقاسات بالموقع مع الرسومات الهندسية.',
    auditLogs: [
      {
        id: 'log-3a',
        quoteId: 'quote-3',
        action: 'create',
        performedByRole: 'project_manager',
        performedByName: 'م. حسام مدير المشاريع',
        timestamp: '2026-11-03T09:00:00Z',
      },
      {
        id: 'log-3b',
        quoteId: 'quote-3',
        action: 'approve_internal',
        performedByRole: 'project_manager',
        performedByName: 'م. حسام مدير المشاريع',
        timestamp: '2026-11-03T16:00:00Z',
        comment: 'تمت مراجعة الكميات والتكلفة والهامش ممتاز (29.4%)',
      },
    ],
    createdByRole: 'project_manager',
    createdAt: '2026-11-03T09:00:00Z',
    updatedAt: '2026-11-03T16:00:00Z',
  });

  // Quote 4: Sent - Expiring soon (within 3 days)
  const q4Items = [
    {
      id: 'q4-it-1',
      quoteId: 'quote-4',
      name: 'أبواب خشب موسكي قشرة أرو طبيعي',
      workType: 'نجارة' as const,
      unit: 'عدد' as const,
      quantity: 8,
      unitPricePiastres: 450000,
      lineTotalPiastres: 3600000,
      estimatedUnitCostPiastres: 320000,
      estimatedTotalCostPiastres: 2560000,
      marginPercent: 28.9,
      isOptional: false,
      order: 1,
    },
  ];
  const q4Totals = calculateQuoteFinancials({ items: q4Items, discountPercent: 0, isVatIncluded: false });
  const q4: Quote = {
    id: 'quote-4',
    number: 'QT-2025-0843',
    version: 1,
    status: 'sent',
    clientPartyId: 'party-4',
    clientName: 'د. نادية الجوهري',
    projectName: 'أبواب نجارة الدوبلكس',
    siteLocation: 'الحي التاسع، الشيخ زايد',
    issueDate: '2026-10-28',
    validUntil: '2026-11-10', // 2 days away from current mock date
    executionDays: 30,
    paymentTerms: '50% تعاقد و50% تركيب',
    currency: 'ج.م',
    sections: [],
    items: q4Items,
    discountPercent: q4Totals.discountPercent,
    isVatIncluded: q4Totals.isVatIncluded,
    vatPercent: q4Totals.vatPercent,
    subtotalPiastres: q4Totals.subtotalPiastres,
    discountAmountPiastres: q4Totals.discountAmountPiastres,
    taxableBasePiastres: q4Totals.taxableBasePiastres,
    vatAmountPiastres: q4Totals.vatAmountPiastres,
    grandTotalPiastres: q4Totals.grandTotalPiastres,
    optionalTotalPiastres: q4Totals.optionalTotalPiastres,
    estimatedTotalCostPiastres: q4Totals.estimatedTotalCostPiastres,
    expectedProfitPiastres: q4Totals.expectedProfitPiastres,
    marginPercent: q4Totals.marginPercent,
    hasUnknownCostItems: q4Totals.hasUnknownCostItems,
    needsOwnerApproval: q4Totals.needsOwnerApproval,
    ownerApprovalReasons: q4Totals.ownerApprovalReasons,
    auditLogs: [
      {
        id: 'log-4a',
        quoteId: 'quote-4',
        action: 'send',
        performedByRole: 'sales',
        performedByName: 'أحمد مندوب المبيعات',
        timestamp: '2026-10-28T12:00:00Z',
      },
    ],
    createdByRole: 'sales',
    createdAt: '2026-10-28T10:00:00Z',
    updatedAt: '2026-10-28T12:00:00Z',
  };
  q4.frozenSnapshot = generateClientSnapshot(q4);
  quotes.push(q4);

  // Quote 5: Sent - Needs follow-up (Sent 6 days ago with no reply)
  const q5Items = [
    {
      id: 'q5-it-1',
      quoteId: 'quote-5',
      name: 'شبابيك ألوميتال دبل جلاس عازل',
      workType: 'ألوميتال' as const,
      unit: 'م²' as const,
      quantity: 45,
      unitPricePiastres: 280000,
      lineTotalPiastres: 12600000,
      estimatedUnitCostPiastres: 210000,
      estimatedTotalCostPiastres: 9450000,
      marginPercent: 25.0,
      isOptional: false,
      order: 1,
    },
  ];
  const q5Totals = calculateQuoteFinancials({ items: q5Items, discountPercent: 0, isVatIncluded: false });
  const q5: Quote = {
    id: 'quote-5',
    number: 'QT-2025-0844',
    version: 1,
    status: 'sent',
    clientPartyId: 'party-2',
    clientName: 'م. طارق السويدي',
    projectName: 'أعمال ألوميتال واجهات الفيلا',
    siteLocation: 'سوديك بيفرلي هيلز',
    issueDate: '2026-10-27',
    validUntil: '2026-11-25',
    executionDays: 35,
    paymentTerms: '50% دفعة أولى و50% بعد التركيب والضبط',
    currency: 'ج.م',
    sections: [],
    items: q5Items,
    discountPercent: q5Totals.discountPercent,
    isVatIncluded: q5Totals.isVatIncluded,
    vatPercent: q5Totals.vatPercent,
    subtotalPiastres: q5Totals.subtotalPiastres,
    discountAmountPiastres: q5Totals.discountAmountPiastres,
    taxableBasePiastres: q5Totals.taxableBasePiastres,
    vatAmountPiastres: q5Totals.vatAmountPiastres,
    grandTotalPiastres: q5Totals.grandTotalPiastres,
    optionalTotalPiastres: q5Totals.optionalTotalPiastres,
    estimatedTotalCostPiastres: q5Totals.estimatedTotalCostPiastres,
    expectedProfitPiastres: q5Totals.expectedProfitPiastres,
    marginPercent: q5Totals.marginPercent,
    hasUnknownCostItems: q5Totals.hasUnknownCostItems,
    needsOwnerApproval: q5Totals.needsOwnerApproval,
    ownerApprovalReasons: q5Totals.ownerApprovalReasons,
    auditLogs: [
      {
        id: 'log-5a',
        quoteId: 'quote-5',
        action: 'send',
        performedByRole: 'sales',
        performedByName: 'أحمد مندوب المبيعات',
        timestamp: '2026-10-27T08:00:00Z', // 6+ days ago
      },
    ],
    createdByRole: 'sales',
    createdAt: '2026-10-27T08:00:00Z',
    updatedAt: '2026-10-27T08:00:00Z',
  };
  q5.frozenSnapshot = generateClientSnapshot(q5);
  quotes.push(q5);

  // Quote 6: Accepted - Ready for contract
  const q6Items = [
    {
      id: 'q6-it-1',
      quoteId: 'quote-6',
      name: 'دهانات داخلية لكامل الدوبلكس جوتن فينوماستيك',
      workType: 'دهانات' as const,
      unit: 'م²' as const,
      quantity: 600,
      unitPricePiastres: 15500,
      lineTotalPiastres: 9300000,
      estimatedUnitCostPiastres: 10500,
      estimatedTotalCostPiastres: 6300000,
      marginPercent: 32.3,
      isOptional: false,
      order: 1,
    },
  ];
  const q6Totals = calculateQuoteFinancials({ items: q6Items, discountPercent: 4, isVatIncluded: false });
  const q6: Quote = {
    id: 'quote-6',
    number: 'QT-2025-0845',
    version: 1,
    status: 'accepted',
    clientPartyId: 'party-4',
    clientName: 'د. نادية الجوهري',
    projectName: 'دهانات دوبلكس الشيخ زايد',
    siteLocation: 'الحي التاسع، الشيخ زايد',
    issueDate: '2026-10-20',
    validUntil: '2026-11-10',
    executionDays: 40,
    paymentTerms: '40% مقدم، 40% بعد البطانات، 20% عند التسليم النهائي',
    currency: 'ج.م',
    sections: [],
    items: q6Items,
    discountPercent: q6Totals.discountPercent,
    isVatIncluded: q6Totals.isVatIncluded,
    vatPercent: q6Totals.vatPercent,
    subtotalPiastres: q6Totals.subtotalPiastres,
    discountAmountPiastres: q6Totals.discountAmountPiastres,
    taxableBasePiastres: q6Totals.taxableBasePiastres,
    vatAmountPiastres: q6Totals.vatAmountPiastres,
    grandTotalPiastres: q6Totals.grandTotalPiastres,
    optionalTotalPiastres: q6Totals.optionalTotalPiastres,
    estimatedTotalCostPiastres: q6Totals.estimatedTotalCostPiastres,
    expectedProfitPiastres: q6Totals.expectedProfitPiastres,
    marginPercent: q6Totals.marginPercent,
    hasUnknownCostItems: q6Totals.hasUnknownCostItems,
    needsOwnerApproval: q6Totals.needsOwnerApproval,
    ownerApprovalReasons: q6Totals.ownerApprovalReasons,
    acceptanceProof: 'موافقة العميل كتابياً عبر رسالة واتساب معتمدة ومرفقة بالمستند',
    auditLogs: [
      {
        id: 'log-6a',
        quoteId: 'quote-6',
        action: 'send',
        performedByRole: 'sales',
        performedByName: 'أحمد مندوب المبيعات',
        timestamp: '2026-10-20T10:00:00Z',
      },
      {
        id: 'log-6b',
        quoteId: 'quote-6',
        action: 'accept',
        performedByRole: 'sales',
        performedByName: 'أحمد مندوب المبيعات',
        timestamp: '2026-10-25T14:00:00Z',
        comment: 'تم اعتماد العرض من العميل وننتظر تجهيز العقد المبسط',
      },
    ],
    createdByRole: 'sales',
    createdAt: '2026-10-20T09:00:00Z',
    updatedAt: '2026-10-25T14:00:00Z',
  };
  q6.frozenSnapshot = generateClientSnapshot(q6);
  quotes.push(q6);

  // Quote 7 & 8: v1 (Superseded) and v2 (Active Draft)
  const q7v1Items = [
    {
      id: 'q7-it-1',
      quoteId: 'quote-7-v1',
      name: 'أعمال عزل مائي وسيراميك أسطح',
      workType: 'عزل' as const,
      unit: 'م²' as const,
      quantity: 180,
      unitPricePiastres: 18000,
      lineTotalPiastres: 3240000,
      estimatedUnitCostPiastres: 12000,
      estimatedTotalCostPiastres: 2160000,
      marginPercent: 33.3,
      isOptional: false,
      order: 1,
    },
  ];
  const q7v1Totals = calculateQuoteFinancials({ items: q7v1Items, discountPercent: 0, isVatIncluded: false });
  const q7v1: Quote = {
    id: 'quote-7-v1',
    number: 'QT-2025-0839',
    version: 1,
    status: 'superseded', // Superseded by v2
    clientPartyId: 'party-3',
    clientName: 'أ. شريف فهمي',
    projectName: 'عزل وبلاط روف ماونتن فيو',
    siteLocation: 'ماونتن فيو، التجمع الخامس',
    issueDate: '2026-10-15',
    validUntil: '2026-10-30',
    executionDays: 20,
    paymentTerms: '50% مقدم و50% بعد الاختبار والتسليم',
    currency: 'ج.م',
    sections: [],
    items: q7v1Items,
    discountPercent: q7v1Totals.discountPercent,
    isVatIncluded: q7v1Totals.isVatIncluded,
    vatPercent: q7v1Totals.vatPercent,
    subtotalPiastres: q7v1Totals.subtotalPiastres,
    discountAmountPiastres: q7v1Totals.discountAmountPiastres,
    taxableBasePiastres: q7v1Totals.taxableBasePiastres,
    vatAmountPiastres: q7v1Totals.vatAmountPiastres,
    grandTotalPiastres: q7v1Totals.grandTotalPiastres,
    optionalTotalPiastres: q7v1Totals.optionalTotalPiastres,
    estimatedTotalCostPiastres: q7v1Totals.estimatedTotalCostPiastres,
    expectedProfitPiastres: q7v1Totals.expectedProfitPiastres,
    marginPercent: q7v1Totals.marginPercent,
    hasUnknownCostItems: q7v1Totals.hasUnknownCostItems,
    needsOwnerApproval: q7v1Totals.needsOwnerApproval,
    ownerApprovalReasons: q7v1Totals.ownerApprovalReasons,
    supersededByQuoteId: 'quote-7-v2',
    auditLogs: [
      {
        id: 'log-7a',
        quoteId: 'quote-7-v1',
        action: 'send',
        performedByRole: 'sales',
        performedByName: 'أحمد مندوب المبيعات',
        timestamp: '2026-10-15T12:00:00Z',
      },
      {
        id: 'log-7b',
        quoteId: 'quote-7-v1',
        action: 'supersede',
        performedByRole: 'sales',
        performedByName: 'أحمد مندوب المبيعات',
        timestamp: '2026-11-04T10:00:00Z',
        comment: 'تم تجميد النسخة وإنشاء v2 بناءً على طلب العميل زيادة المساحة',
      },
    ],
    createdByRole: 'sales',
    createdAt: '2026-10-15T10:00:00Z',
    updatedAt: '2026-11-04T10:00:00Z',
  };
  q7v1.frozenSnapshot = generateClientSnapshot(q7v1);
  quotes.push(q7v1);

  // v2: Active Draft
  const q7v2Items = [
    {
      id: 'q7-it-1-v2',
      quoteId: 'quote-7-v2',
      name: 'أعمال عزل مائي وسيراميك أسطح',
      workType: 'عزل' as const,
      unit: 'م²' as const,
      quantity: 240, // Increased quantity from 180 to 240
      unitPricePiastres: 18000,
      lineTotalPiastres: 4320000,
      estimatedUnitCostPiastres: 12000,
      estimatedTotalCostPiastres: 2880000,
      marginPercent: 33.3,
      isOptional: false,
      order: 1,
    },
  ];
  const q7v2Totals = calculateQuoteFinancials({ items: q7v2Items, discountPercent: 2, isVatIncluded: false });
  quotes.push({
    id: 'quote-7-v2',
    number: 'QT-2025-0839',
    version: 2,
    status: 'draft',
    clientPartyId: 'party-3',
    clientName: 'أ. شريف فهمي',
    projectName: 'عزل وبلاط روف ماونتن فيو',
    siteLocation: 'ماونتن فيو، التجمع الخامس',
    issueDate: '2026-11-04',
    validUntil: '2026-11-18',
    executionDays: 25,
    paymentTerms: '50% مقدم و50% بعد الاختبار والتسليم',
    currency: 'ج.م',
    sections: [],
    items: q7v2Items,
    discountPercent: q7v2Totals.discountPercent,
    isVatIncluded: q7v2Totals.isVatIncluded,
    vatPercent: q7v2Totals.vatPercent,
    subtotalPiastres: q7v2Totals.subtotalPiastres,
    discountAmountPiastres: q7v2Totals.discountAmountPiastres,
    taxableBasePiastres: q7v2Totals.taxableBasePiastres,
    vatAmountPiastres: q7v2Totals.vatAmountPiastres,
    grandTotalPiastres: q7v2Totals.grandTotalPiastres,
    optionalTotalPiastres: q7v2Totals.optionalTotalPiastres,
    estimatedTotalCostPiastres: q7v2Totals.estimatedTotalCostPiastres,
    expectedProfitPiastres: q7v2Totals.expectedProfitPiastres,
    marginPercent: q7v2Totals.marginPercent,
    hasUnknownCostItems: q7v2Totals.hasUnknownCostItems,
    needsOwnerApproval: q7v2Totals.needsOwnerApproval,
    ownerApprovalReasons: q7v2Totals.ownerApprovalReasons,
    parentQuoteId: 'quote-7-v1',
    auditLogs: [
      {
        id: 'log-7c',
        quoteId: 'quote-7-v2',
        action: 'create',
        performedByRole: 'sales',
        performedByName: 'أحمد مندوب المبيعات',
        timestamp: '2026-11-04T10:00:00Z',
        comment: 'نسخة v2 محدثة لزيادة مساحة العزل للروف بالكامل',
      },
    ],
    createdByRole: 'sales',
    createdAt: '2026-11-04T10:00:00Z',
    updatedAt: '2026-11-04T10:00:00Z',
  });

  return quotes;
}

// -------------------------------------------------------------
// Repository Implementation
// -------------------------------------------------------------

export class EstimatingRepository {
  private quotes: Quote[];
  private libraryItems: LibraryItem[];
  private parties: Party[];
  private settings: CompanyEstimatingSettings;

  constructor() {
    this.parties = this.loadFromStorage(STORAGE_KEYS.PARTIES, SEED_PARTIES);
    this.libraryItems = this.loadFromStorage(STORAGE_KEYS.LIBRARY, SEED_LIBRARY_ITEMS);
    this.settings = this.loadFromStorage(STORAGE_KEYS.SETTINGS, DEFAULT_ESTIMATING_SETTINGS);
    this.quotes = this.loadFromStorage(STORAGE_KEYS.QUOTES, createSeedQuotes());
  }

  private loadFromStorage<T>(key: string, defaultData: T): T {
    if (typeof window === 'undefined') return defaultData;
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultData;
    } catch {
      return defaultData;
    }
  }

  private saveToStorage(key: string, data: unknown): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // Ignore quota storage errors in preview
    }
  }

  // --- Quotes ---

  getAllQuotes(params?: QuoteQueryParams): Quote[] {
    let result = [...this.quotes];

    // Compute dynamic expired status for any sent quote past validUntil
    const now = new Date();
    result = result.map((q) => {
      if (isQuoteExpired(q, now) && q.status === 'sent') {
        return { ...q, status: 'expired' as const };
      }
      return q;
    });

    if (params?.status && params.status !== 'all') {
      if (params.status === 'needs_follow_up') {
        result = result.filter((q) => isQuoteNeedingFollowUp(q, this.settings.followUpDays, now));
      } else if (params.status === 'expiring_soon') {
        result = result.filter((q) => isQuoteExpiringSoon(q, 7, now));
      } else {
        result = result.filter((q) => q.status === params.status);
      }
    }

    if (params?.clientId) {
      result = result.filter((q) => q.clientPartyId === params.clientId);
    }

    if (params?.search && params.search.trim().length > 0) {
      const s = params.search.trim().toLowerCase();
      result = result.filter(
        (q) =>
          q.number.toLowerCase().includes(s) ||
          q.clientName.toLowerCase().includes(s) ||
          q.projectName.toLowerCase().includes(s) ||
          q.siteLocation.toLowerCase().includes(s)
      );
    }

    return result.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  getQuoteById(id: string): Quote | undefined {
    const quote = this.quotes.find((q) => q.id === id);
    if (!quote) return undefined;

    const now = new Date();
    if (isQuoteExpired(quote, now) && quote.status === 'sent') {
      return { ...quote, status: 'expired' };
    }
    return quote;
  }

  saveQuote(quote: Quote): Quote {
    const existingIndex = this.quotes.findIndex((q) => q.id === quote.id);
    const updated = {
      ...quote,
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      this.quotes[existingIndex] = updated;
    } else {
      this.quotes.unshift(updated);
    }

    this.saveToStorage(STORAGE_KEYS.QUOTES, this.quotes);
    return updated;
  }

  deleteDraftQuote(id: string): boolean {
    const quote = this.getQuoteById(id);
    if (!quote || quote.status !== 'draft') {
      return false; // Can only delete drafts
    }
    this.quotes = this.quotes.filter((q) => q.id !== id);
    this.saveToStorage(STORAGE_KEYS.QUOTES, this.quotes);
    return true;
  }

  getMetrics(): QuoteMetrics {
    const all = this.getAllQuotes();
    const now = new Date();

    const openDrafts = all.filter((q) => q.status === 'draft');
    const sentAwaiting = all.filter((q) => q.status === 'sent');
    const sentValue = sentAwaiting.reduce((sum, q) => sum + q.grandTotalPiastres, 0);

    const acceptedCount = all.filter((q) => q.status === 'accepted').length;
    const closedCount = all.filter((q) => q.status === 'accepted' || q.status === 'rejected').length;
    const acceptanceRate = closedCount > 0 ? Math.round((acceptedCount / closedCount) * 100) : 0;

    const expiringSoon = all.filter((q) => isQuoteExpiringSoon(q, 7, now)).length;
    const needsFollowUp = all.filter((q) => isQuoteNeedingFollowUp(q, this.settings.followUpDays, now)).length;

    return {
      openDraftsCount: openDrafts.length,
      sentAwaitingReplyCount: sentAwaiting.length,
      sentAwaitingReplyValuePiastres: sentValue,
      acceptanceRatePercent: acceptanceRate,
      expiringIn7DaysCount: expiringSoon,
      needsFollowUpCount: needsFollowUp,
    };
  }

  // --- Library ---

  getLibraryItems(): LibraryItem[] {
    const now = new Date();
    const outdatedDays = this.settings.outdatedCostDays || 90;

    return this.libraryItems.map((item) => {
      const updateDate = new Date(item.lastCostUpdate);
      const diffDays = Math.floor((now.getTime() - updateDate.getTime()) / (1000 * 60 * 60 * 24));
      return {
        ...item,
        isOutdated: diffDays > outdatedDays,
      };
    });
  }

  saveLibraryItem(item: LibraryItem): LibraryItem {
    const idx = this.libraryItems.findIndex((it) => it.id === item.id);
    if (idx >= 0) {
      this.libraryItems[idx] = item;
    } else {
      this.libraryItems.unshift(item);
    }
    this.saveToStorage(STORAGE_KEYS.LIBRARY, this.libraryItems);
    return item;
  }

  // --- Parties ---

  getParties(): Party[] {
    return [...this.parties];
  }

  saveParty(party: Party): Party {
    const idx = this.parties.findIndex((p) => p.id === party.id);
    if (idx >= 0) {
      this.parties[idx] = party;
    } else {
      this.parties.unshift(party);
    }
    this.saveToStorage(STORAGE_KEYS.PARTIES, this.parties);
    return party;
  }

  // --- Settings ---

  getSettings(): CompanyEstimatingSettings {
    return { ...this.settings };
  }

  saveSettings(newSettings: Partial<CompanyEstimatingSettings>): CompanyEstimatingSettings {
    this.settings = { ...this.settings, ...newSettings };
    this.saveToStorage(STORAGE_KEYS.SETTINGS, this.settings);
    return { ...this.settings };
  }

  resetToDefaults(): void {
    this.parties = [...SEED_PARTIES];
    this.libraryItems = [...SEED_LIBRARY_ITEMS];
    this.settings = { ...DEFAULT_ESTIMATING_SETTINGS };
    this.quotes = createSeedQuotes();

    this.saveToStorage(STORAGE_KEYS.PARTIES, this.parties);
    this.saveToStorage(STORAGE_KEYS.LIBRARY, this.libraryItems);
    this.saveToStorage(STORAGE_KEYS.SETTINGS, this.settings);
    this.saveToStorage(STORAGE_KEYS.QUOTES, this.quotes);
  }
}

// Singleton repository instance
export const estimatingRepository = new EstimatingRepository();
