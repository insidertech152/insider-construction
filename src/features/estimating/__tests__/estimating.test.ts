/**
 * estimating.test.ts
 * Comprehensive test suite for Estimating & Pricing domain layer.
 * Run with: npx tsx src/features/estimating/__tests__/estimating.test.ts
 */

import {
  toPiastres,
  toEGP,
  addPiastres,
  multiplyPiastres,
  applyPercentPiastres,
  calculateMarginPercent,
  formatPiastres,
} from '../money';
import {
  calculateQuoteFinancials,
  calculateLineItem,
  DEFAULT_ESTIMATING_SETTINGS,
} from '../rules';
import {
  hasViewCost,
  canTransitionQuote,
  generateClientSnapshot,
  isQuoteExpired,
  isQuoteNeedingFollowUp,
} from '../workflow';
import { parseExcelPaste } from '../excelPaste';
import { EstimatingService } from '../service';
import { EstimatingRepository } from '../repository';
import { QuoteItem, Quote } from '../types';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${message}`);
    throw new Error(message);
  }
}

console.log('🧪 Starting Estimating & Pricing test suite...\n');

// -------------------------------------------------------------
// 1. Money Math Tests
// -------------------------------------------------------------
console.log('1️⃣ Running Money Math & Piastres tests...');

assert(toPiastres(120) === 12000, 'toPiastres(120) should be 12000');
assert(toPiastres(145.5) === 14550, 'toPiastres(145.5) should be 14550');
assert(toEGP(14550) === 145.5, 'toEGP(14550) should be 145.5');
assert(addPiastres(1000, 2500, 3500) === 7000, 'addPiastres should sum correctly');
assert(multiplyPiastres(14500, 10.5) === 152250, 'multiplyPiastres should handle decimal quantities correctly');
assert(applyPercentPiastres(100000, 14) === 14000, 'applyPercentPiastres(100000, 14) should be 14000 (VAT 14%)');
assert(applyPercentPiastres(100000, 5) === 5000, 'applyPercentPiastres(100000, 5) should be 5000 (Discount 5%)');

// Margin calculation
// Revenue = 100000, Cost = 70000 -> Profit = 30000 -> Margin = 30.0%
const marginA = calculateMarginPercent(100000, 70000);
assert(marginA === 30, `Expected margin 30%, got ${marginA}`);

// Revenue = 100000, Cost = 88000 -> Profit = 12000 -> Margin = 12.0%
const marginB = calculateMarginPercent(100000, 88000);
assert(marginB === 12, `Expected margin 12%, got ${marginB}`);

// Formatting with thousands separators
const formattedMoney = formatPiastres(52000000); // 520,000 EGP
assert(formattedMoney === '520,000.00', `Expected "520,000.00", got "${formattedMoney}"`);

const formattedWithCurrency = formatPiastres(52000000, { includeCurrency: true });
assert(formattedWithCurrency === '520,000.00 ج.م', `Expected "520,000.00 ج.م", got "${formattedWithCurrency}"`);

console.log('   ✅ Money math tests passed.\n');

// -------------------------------------------------------------
// 2. Rules & Calculations Tests
// -------------------------------------------------------------
console.log('2️⃣ Running Financial Rules & Exclusion of Optional Items tests...');

const testItems: QuoteItem[] = [
  {
    id: 'it-1',
    quoteId: 'q-test',
    name: 'دهان بلاستيك كابارول',
    workType: 'دهانات',
    unit: 'م²',
    quantity: 100,
    unitPricePiastres: 14500, // 145 EGP -> 14,500 EGP (1,450,000 piastres)
    lineTotalPiastres: 1450000,
    estimatedUnitCostPiastres: 9500, // 95 EGP -> 9,500 EGP (950,000 piastres)
    estimatedTotalCostPiastres: 950000,
    isOptional: false,
    order: 1,
  },
  {
    id: 'it-2',
    quoteId: 'q-test',
    name: 'توريد وتركيب بورسلين أرضيات',
    workType: 'بلاط',
    unit: 'م²',
    quantity: 50,
    unitPricePiastres: 38000, // 380 EGP -> 19,000 EGP (1,900,000 piastres)
    lineTotalPiastres: 1900000,
    estimatedUnitCostPiastres: 27000, // 270 EGP -> 13,500 EGP (1,350,000 piastres)
    estimatedTotalCostPiastres: 1350000,
    isOptional: false,
    order: 2,
  },
  {
    id: 'it-3',
    quoteId: 'q-test',
    name: 'سقف معلق ديكوري بالمدخل (بند اختياري)',
    workType: 'جبس بورد',
    unit: 'م²',
    quantity: 20,
    unitPricePiastres: 26000, // 260 EGP -> 5,200 EGP (520,000 piastres)
    lineTotalPiastres: 520000,
    estimatedUnitCostPiastres: 18000,
    estimatedTotalCostPiastres: 360000,
    isOptional: true, // MUST BE EXCLUDED FROM SUB-TOTAL AND GRAND TOTAL!
    order: 3,
  },
];

// Subtotal should be it-1 (14,500) + it-2 (19,000) = 33,500 EGP = 3,350,000 piastres
// it-3 (5,200 EGP) is optional, so it must be in optionalTotalPiastres
const financials = calculateQuoteFinancials({
  items: testItems,
  discountPercent: 5,
  isVatIncluded: true,
  vatPercent: 14,
});

assert(
  financials.subtotalPiastres === 3350000,
  `Subtotal must exclude optional item. Expected 3350000, got ${financials.subtotalPiastres}`
);
assert(
  financials.optionalTotalPiastres === 520000,
  `Optional total must be 520000, got ${financials.optionalTotalPiastres}`
);

// Discount 5% of 33,500 = 1,675 EGP = 167,500 piastres
assert(financials.discountAmountPiastres === 167500, `Discount amount expected 167500, got ${financials.discountAmountPiastres}`);

// Taxable base = 33,500 - 1,675 = 31,825 EGP = 3,182,500 piastres
assert(financials.taxableBasePiastres === 3182500, `Taxable base expected 3182500, got ${financials.taxableBasePiastres}`);

// VAT 14% of 31,825 = 4,455.50 EGP = 445,550 piastres
assert(financials.vatAmountPiastres === 445550, `VAT amount expected 445550, got ${financials.vatAmountPiastres}`);

// Grand total = 31,825 + 4,455.50 = 36,280.50 EGP = 3,628,050 piastres
assert(financials.grandTotalPiastres === 3628050, `Grand total expected 3628050, got ${financials.grandTotalPiastres}`);

// Total cost of non-optional items = 9,500 + 13,500 = 23,000 EGP = 2,300,000 piastres
assert(
  financials.estimatedTotalCostPiastres === 2300000,
  `Total cost expected 2300000, got ${financials.estimatedTotalCostPiastres}`
);

// Expected profit = 31,825 - 23,000 = 8,825 EGP = 882,500 piastres
assert(
  financials.expectedProfitPiastres === 882500,
  `Expected profit expected 882500, got ${financials.expectedProfitPiastres}`
);

// Margin = (8,825 / 31,825) * 100 = 27.7%
assert(financials.marginPercent === 27.7, `Expected margin 27.7%, got ${financials.marginPercent}`);

// No owner approval needed for normal discount (5%) and healthy margin (27.7%)
assert(financials.needsOwnerApproval === false, 'Owner approval should be false for healthy quote');

console.log('   ✅ Financial rules and optional exclusion tests passed.\n');

// -------------------------------------------------------------
// 3. Exception-Based Approval Triggers
// -------------------------------------------------------------
console.log('3️⃣ Running Owner Approval Trigger tests...');

// Test 3A: Discount > 5% triggers owner approval
const highDiscountFin = calculateQuoteFinancials({
  items: testItems,
  discountPercent: 7, // Exceeds default maxDiscountPercent 5%
  isVatIncluded: false,
});
assert(highDiscountFin.needsOwnerApproval === true, 'Discount > 5% must trigger owner approval');
assert(
  highDiscountFin.ownerApprovalReasons.some((r) => r.includes('الخصم')),
  'Approval reason must mention discount'
);

// Test 3B: Margin < 15% triggers owner approval
const lowMarginItems: QuoteItem[] = [
  {
    ...testItems[0],
    unitPricePiastres: 10000, // 100 EGP
    lineTotalPiastres: 1000000,
    estimatedUnitCostPiastres: 9200, // 92 EGP -> Margin only 8%
    estimatedTotalCostPiastres: 920000,
  },
];
const lowMarginFin = calculateQuoteFinancials({
  items: lowMarginItems,
  discountPercent: 0,
  isVatIncluded: false,
});
assert(lowMarginFin.needsOwnerApproval === true, 'Margin < 15% must trigger owner approval');
assert(
  lowMarginFin.ownerApprovalReasons.some((r) => r.includes('هامش')),
  'Approval reason must mention profit margin'
);

// Test 3C: Unknown cost on item triggers owner approval
const unknownCostItems: QuoteItem[] = [
  {
    ...testItems[0],
    estimatedUnitCostPiastres: undefined,
    estimatedTotalCostPiastres: undefined,
  },
];
const unknownCostFin = calculateQuoteFinancials({
  items: unknownCostItems,
  discountPercent: 0,
  isVatIncluded: false,
});
assert(unknownCostFin.needsOwnerApproval === true, 'Unknown cost must trigger owner approval');
assert(
  unknownCostFin.ownerApprovalReasons.some((r) => r.includes('بدون تكلفة')),
  'Approval reason must mention missing cost'
);

console.log('   ✅ Exception-based approval triggers tests passed.\n');

// -------------------------------------------------------------
// 4. Role Permissions & Service-level Stripping
// -------------------------------------------------------------
console.log('4️⃣ Running Role Capabilities and Service-Level Cost Stripping tests...');

assert(hasViewCost('owner') === true, 'owner must have view_cost');
assert(hasViewCost('project_manager') === true, 'project_manager must have view_cost');
assert(hasViewCost('sales') === false, 'sales must NOT have view_cost');
assert(hasViewCost('site_engineer') === false, 'site_engineer must NOT have view_cost');
assert(hasViewCost('accountant') === false, 'accountant must NOT have view_cost');

const testRepo = new EstimatingRepository();
testRepo.resetToDefaults();
const service = new EstimatingService(testRepo);

// Query quote as OWNER: cost and margin MUST be present
const ownerQuote = service.getQuoteById('quote-2', 'owner');
assert(ownerQuote !== undefined, 'Quote must exist');
assert(typeof ownerQuote?.estimatedTotalCostPiastres === 'number', 'Owner MUST see estimatedTotalCostPiastres');
assert(typeof ownerQuote?.marginPercent === 'number', 'Owner MUST see marginPercent');
assert(typeof ownerQuote?.items[0].estimatedUnitCostPiastres === 'number', 'Owner MUST see item cost');

// Query quote as SALES: cost and margin MUST be completely deleted from DTO!
const salesQuote = service.getQuoteById('quote-2', 'sales');
assert(salesQuote !== undefined, 'Quote must exist');
assert(
  salesQuote?.estimatedTotalCostPiastres === undefined,
  'Sales DTO MUST NOT have estimatedTotalCostPiastres'
);
assert(salesQuote?.marginPercent === undefined, 'Sales DTO MUST NOT have marginPercent');
assert(salesQuote?.expectedProfitPiastres === undefined, 'Sales DTO MUST NOT have expectedProfitPiastres');
assert(salesQuote?.items[0].estimatedUnitCostPiastres === undefined, 'Sales DTO MUST NOT have item unit cost');
assert(salesQuote?.items[0].marginPercent === undefined, 'Sales DTO MUST NOT have item margin');
assert(salesQuote?.internalNotes === undefined, 'Sales DTO MUST NOT have internalNotes');

// But Sales CAN still see the needsOwnerApproval boolean flag:
assert(salesQuote?.needsOwnerApproval === true, 'Sales CAN see needsOwnerApproval flag');
// But NOT the internal profit reasons:
assert(salesQuote?.ownerApprovalReasons === undefined, 'Sales DTO MUST NOT have ownerApprovalReasons');

console.log('   ✅ Role capabilities & Service-level cost stripping tests passed.\n');

// -------------------------------------------------------------
// 5. Workflow Transitions & Versioning (v1 -> v2)
// -------------------------------------------------------------
console.log('5️⃣ Running Workflow Transitions & v2 Versioning tests...');

// Quote 2 needs owner approval: PM cannot approve it, only Owner can!
const q2 = testRepo.getQuoteById('quote-2')!;
const pmApproveAttempt = canTransitionQuote(q2, 'approved_internal', 'project_manager');
assert(pmApproveAttempt.allowed === false, 'PM must NOT be allowed to approve quote that needs owner approval');

const ownerApproveAttempt = canTransitionQuote(q2, 'approved_internal', 'owner');
assert(ownerApproveAttempt.allowed === true, 'Owner MUST be allowed to approve quote that needs owner approval');

// Sending quote freezes it with snapshot
const sendResult = service.sendQuote('quote-3', 'sales');
assert(sendResult.success === true, 'Approved quote can be sent');
const sentQuote = testRepo.getQuoteById('quote-3')!;
assert(sentQuote.status === 'sent', 'Status must be sent');
assert(sentQuote.frozenSnapshot !== undefined, 'Frozen snapshot MUST be generated upon sending');
assert(sentQuote.frozenSnapshot?.code === 'QT-2025-0842 · v1', 'Snapshot code matches');

// Editing a sent quote directly must fail:
const updateSentResult = service.saveDraft({ id: 'quote-3', clientPartyId: 'party-2', clientName: 'طارق', projectName: 'مشروع' }, 'sales');
assert(updateSentResult.success === false, 'Direct edit on non-draft quote must fail');

// Creating v2 from sent quote:
const v2Result = service.createNewVersion('quote-3', 'sales', 'أحمد المبيعات');
assert(v2Result.success === true, 'Creating v2 must succeed');
const newDraft = v2Result.newQuote!;
assert(newDraft.version === 2, 'New quote version must be 2');
assert(newDraft.status === 'draft', 'New version must start as draft');
assert(newDraft.parentQuoteId === 'quote-3', 'New draft must reference parentQuoteId');

// Previous quote must now be superseded:
const supersededV1 = testRepo.getQuoteById('quote-3')!;
assert(supersededV1.status === 'superseded', 'Previous quote must be superseded');
assert(supersededV1.supersededByQuoteId === newDraft.id, 'Previous quote must link to v2');

console.log('   ✅ Workflow transitions & v2 versioning tests passed.\n');

// -------------------------------------------------------------
// 6. Excel TSV Paste Parser Tests
// -------------------------------------------------------------
console.log('6️⃣ Running Excel Paste Parser tests...');

const sampleExcelText = `
دهان بلاستيك ناعم جوتن\tغرف النوم والصالة\tدهانات\tم²\t250\t135\t90
تأسيس كهرباء\tالشقة بالكامل\tكهرباء\tنقطة\t60\t200\t140
بند غير مكتمل بدون كمية وسعر\tوصف\tسباكة\tمقطوعية\t\t
`;

const pasteResult = parseExcelPaste(sampleExcelText);
assert(pasteResult.validItems.length === 2, `Expected 2 valid items, got ${pasteResult.validItems.length}`);
assert(pasteResult.invalidRows.length === 1, `Expected 1 invalid row, got ${pasteResult.invalidRows.length}`);

const itemA = pasteResult.validItems[0];
assert(itemA.name === 'دهان بلاستيك ناعم جوتن', 'Name parsed correctly');
assert(itemA.workType === 'دهانات', 'WorkType parsed correctly');
assert(itemA.unit === 'م²', 'Unit parsed correctly');
assert(itemA.quantity === 250, 'Quantity parsed correctly');
assert(itemA.unitPricePiastres === 13500, 'Unit price parsed to 13500 piastres');
assert(itemA.estimatedUnitCostPiastres === 9000, 'Estimated cost parsed to 9000 piastres');

const invalidRow = pasteResult.invalidRows[0];
assert(invalidRow.rowNumber === 3, 'Invalid row number is 3');
assert(invalidRow.errors.length > 0, 'Invalid row has descriptive errors');

console.log('   ✅ Excel paste parser tests passed.\n');

console.log('🎉 ALL ESTIMATING & PRICING TESTS PASSED PERFECTLY!\n');
