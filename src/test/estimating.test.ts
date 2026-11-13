import { describe, it, expect, beforeEach } from 'vitest';
import {
  EstimatingService,
  formatMoney,
  egpToPiastres,
  piastresToEgp,
} from '../features/estimating/service/estimatingService';
import { LocalStorageEstimatingRepository } from '../features/estimating/repository/localStorageRepository';
import { parseExcelPasteText } from '../features/estimating/utils/excelParser';
import {
  QuoteItem,
  QuoteDocument,
  EstimatingSettings,
} from '../features/estimating/types';

describe('Estimating & Pricing Core Logic Tests', () => {
  let repo: LocalStorageEstimatingRepository;
  let service: EstimatingService;
  let defaultSettings: EstimatingSettings;

  beforeEach(() => {
    localStorage.clear();
    repo = new LocalStorageEstimatingRepository();
    service = new EstimatingService(repo);
    defaultSettings = {
      maxDiscountPercent: 5,
      minMarginPercent: 15,
      optionalAmountThresholdPiastres: 50000000, // 500,000 EGP
      followUpDays: 5,
      vatPercent: 14,
      defaultValidityDays: 30,
      libraryCostWarningDays: 90,
    };
  });

  // 1. Money Math in Piastres Test
  it('correctly calculates money math in piastres with discount and 14% VAT', () => {
    const items: QuoteItem[] = [
      {
        id: '1',
        name: 'دهان بلاستيك',
        description: 'وصف',
        workType: 'دهانات وديكورات',
        unit: 'م²',
        quantity: 100,
        unitPricePiastres: 10000, // 100 EGP per unit -> 10,000 EGP line total = 1,000,000 piastres
        estimatedUnitCostPiastres: 7000, // 70 EGP cost -> 7,000 EGP total cost = 700,000 piastres
      },
    ];

    const totals = service.calculateTotals(items, 5, true, defaultSettings);

    expect(totals.subtotalPiastres).toBe(1000000); // 10,000.00 EGP
    expect(totals.discountPiastres).toBe(50000); // 500.00 EGP (5% discount)
    expect(totals.afterDiscountPiastres).toBe(950000); // 9,500.00 EGP
    expect(totals.vatPiastres).toBe(133000); // 1,330.00 EGP (14% VAT on 9,500 EGP)
    expect(totals.grandTotalPiastres).toBe(1083000); // 10,830.00 EGP

    expect(formatMoney(1083000)).toContain('10,830.00');
    expect(egpToPiastres(100)).toBe(10000);
    expect(piastresToEgp(10000)).toBe(100);
  });

  // 2. Optional Items Excluded from Totals Test
  it('excludes optional items ("بند اختياري") from document totals', () => {
    const items: QuoteItem[] = [
      {
        id: '1',
        name: 'بند أساسي',
        description: 'أساسي',
        workType: 'دهانات',
        unit: 'م²',
        quantity: 10,
        unitPricePiastres: 10000, // 1,000 EGP = 100,000 piastres
      },
      {
        id: '2',
        name: 'بند اختياري',
        description: 'اختياري',
        workType: 'كهرباء',
        unit: 'عدد',
        quantity: 5,
        unitPricePiastres: 50000, // 2,500 EGP optional
        isOptional: true, // Should be EXCLUDED!
      },
    ];

    const totals = service.calculateTotals(items, 0, false, defaultSettings);

    expect(totals.subtotalPiastres).toBe(100000); // Only basic item (1,000 EGP)
    expect(totals.grandTotalPiastres).toBe(100000);
  });

  // 3. Margin & Threshold Logic Test
  it('triggers needsOwnerApproval when discount > maxDiscount or margin < minMargin or unknown costs', () => {
    // Case A: Discount 10% > maxDiscount 5%
    const itemsA: QuoteItem[] = [
      {
        id: '1',
        name: 'بند1',
        description: 'وصف',
        workType: 'دهانات',
        unit: 'م²',
        quantity: 10,
        unitPricePiastres: 10000,
        estimatedUnitCostPiastres: 5000, // Margin = 50%
      },
    ];
    const totalsA = service.calculateTotals(itemsA, 10, true, defaultSettings);
    expect(totalsA.needsOwnerApproval).toBe(true);
    expect(totalsA.approvalTriggers.some((t) => t.includes('خصم'))).toBe(true);

    // Case B: Margin low (10% margin < minMargin 15%)
    const itemsB: QuoteItem[] = [
      {
        id: '2',
        name: 'بند2',
        description: 'وصف',
        workType: 'سيراميك',
        unit: 'م²',
        quantity: 10,
        unitPricePiastres: 10000, // Price 100 EGP
        estimatedUnitCostPiastres: 9200, // Cost 92 EGP -> Margin ~8%
      },
    ];
    const totalsB = service.calculateTotals(itemsB, 0, false, defaultSettings);
    expect(totalsB.needsOwnerApproval).toBe(true);

    // Case C: Unknown cost on item
    const itemsC: QuoteItem[] = [
      {
        id: '3',
        name: 'بند3',
        description: 'وصف',
        workType: 'جبس',
        unit: 'م²',
        quantity: 10,
        unitPricePiastres: 10000,
        estimatedUnitCostPiastres: undefined, // Unknown cost!
      },
    ];
    const totalsC = service.calculateTotals(itemsC, 0, false, defaultSettings);
    expect(totalsC.hasUnknownCosts).toBe(true);
    expect(totalsC.needsOwnerApproval).toBe(true);
  });

  // 4. Status Transition Permissions Test
  it('enforces role permissions during status transitions', async () => {
    const quoteList = await repo.getQuotes();
    const reviewQuote = quoteList.find((q) => q.status === 'in_review');
    expect(reviewQuote).toBeDefined();

    if (!reviewQuote) return;

    // A project manager trying to approve a quote that needs owner approval should fail!
    if (reviewQuote.id === 'qt-2') {
      await expect(
        service.approveInternal(reviewQuote.id, 'project_manager', 'مدير المشاريع')
      ).rejects.toThrow('تتطلب اعتماد المالك');

      // Owner approving it should succeed
      const approved = await service.approveInternal(
        reviewQuote.id,
        'owner',
        'المالك'
      );
      expect(approved.status).toBe('approved_internal');
    }
  });

  // 5. Cost Stripping for Roles without view_cost
  it('strips internal costs and notes when sending quote data to sales/client roles', async () => {
    const rawQuote: QuoteDocument = {
      id: 'test-1',
      number: 'QT-TEST-001',
      version: 1,
      status: 'draft',
      clientId: 'client-1',
      clientName: 'عميل اختباري',
      projectName: 'مشروع اختبار',
      site: 'موقع',
      issueDate: '2026-11-04',
      validUntil: '2026-12-04',
      executionDays: 30,
      paymentTerms: 'كاش',
      currency: 'EGP',
      clientNotes: 'ملاحظات عميل',
      internalNotes: 'سر هام للغاية - تكلفة خفية 50,000 ج.م',
      items: [
        {
          id: 'item-1',
          name: 'بند اختبار',
          description: 'تفاصيل',
          workType: 'عام',
          unit: 'م²',
          quantity: 10,
          unitPricePiastres: 10000,
          estimatedUnitCostPiastres: 6000,
          internalNote: 'سعر التوريد من المورد أ',
        },
      ],
      discountPercent: 0,
      applyVat: true,
      ownerRole: 'sales',
      ownerName: 'سامح',
      approvalHistory: [],
      createdAt: '2026-11-04T00:00:00Z',
      updatedAt: '2026-11-04T00:00:00Z',
    };

    const clientDTO = service.toClientDTO(rawQuote, defaultSettings);

    // Verify stripped fields:
    expect((clientDTO as any).internalNotes).toBeUndefined();
    expect(clientDTO.items[0]).not.toHaveProperty('estimatedUnitCostPiastres');
    expect(clientDTO.items[0]).not.toHaveProperty('internalNote');
    // Verify totals remain available:
    expect(clientDTO.totals.grandTotalPiastres).toBeGreaterThan(0);
    expect(clientDTO.needsOwnerApproval).toBe(false);
  });

  // 6. Excel Paste Parser Test (Valid & Invalid Rows)
  it('parses valid and invalid tab-separated Excel text correctly', () => {
    // Valid text
    const validRaw =
      'دهان جوتن\tوشين سيلر\tدهانات وديكورات\tم²\t120\t135\t85\nتركيب سباكة\tتغذية وصرف\tسباكة وصحي\tمقطوعية\t1\t18500\t12500';
    const parsedValid = parseExcelPasteText(validRaw);

    expect(parsedValid.hasErrors).toBe(false);
    expect(parsedValid.validItems.length).toBe(2);
    expect(parsedValid.validItems[0].name).toBe('دهان جوتن');
    expect(parsedValid.validItems[0].unitPricePiastres).toBe(13500); // 135 EGP in piastres

    // Invalid text
    const invalidRaw =
      '\tوصف فقط بدون اسم\tدهانات\tم²\t0\t-50\nبند صالح\tوصف\tكهرباء\tنقطة\t10\t200';
    const parsedInvalid = parseExcelPasteText(invalidRaw);

    expect(parsedInvalid.hasErrors).toBe(true);
    expect(parsedInvalid.parsedRows[0].errors.length).toBeGreaterThan(0); // Name missing, qty 0, price negative
    expect(parsedInvalid.validItems.length).toBe(1); // Row 2 is valid
  });
});
