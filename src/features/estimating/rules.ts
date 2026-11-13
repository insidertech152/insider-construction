/**
 * rules.ts
 * Calculation and business rules for quotes:
 * - Line item totals & margins
 * - Quote-level totals (subtotal, discount, VAT, grand total)
 * - Exclusion of optional items from totals
 * - Exception-based owner approval triggers
 */

import { QuoteItem, CompanyEstimatingSettings } from './types';
import {
  multiplyPiastres,
  applyPercentPiastres,
  calculateMarginPercent,
  addPiastres,
} from './money';

export const DEFAULT_ESTIMATING_SETTINGS: CompanyEstimatingSettings = {
  maxDiscountPercent: 5,
  minMarginPercent: 15,
  followUpDays: 5,
  defaultValidityDays: 14,
  defaultVatPercent: 14,
  outdatedCostDays: 90,
  optionalAmountThresholdPiastres: undefined,
};

export interface CalculatedLineItem {
  lineTotalPiastres: number;
  estimatedTotalCostPiastres?: number;
  marginPercent?: number;
}

/**
 * Computes individual item totals, cost, and margin
 */
export function calculateLineItem(
  quantity: number,
  unitPricePiastres: number,
  estimatedUnitCostPiastres?: number
): CalculatedLineItem {
  const lineTotalPiastres = multiplyPiastres(unitPricePiastres, quantity);

  let estimatedTotalCostPiastres: number | undefined = undefined;
  let marginPercent: number | undefined = undefined;

  if (typeof estimatedUnitCostPiastres === 'number' && !isNaN(estimatedUnitCostPiastres)) {
    estimatedTotalCostPiastres = multiplyPiastres(estimatedUnitCostPiastres, quantity);
    marginPercent = calculateMarginPercent(lineTotalPiastres, estimatedTotalCostPiastres);
  }

  return {
    lineTotalPiastres,
    estimatedTotalCostPiastres,
    marginPercent,
  };
}

export interface QuoteFinancialSummary {
  subtotalPiastres: number;
  discountPercent: number;
  discountAmountPiastres: number;
  taxableBasePiastres: number;
  isVatIncluded: boolean;
  vatPercent: number;
  vatAmountPiastres: number;
  grandTotalPiastres: number;
  optionalTotalPiastres: number;

  // Internal cost & profit
  estimatedTotalCostPiastres: number;
  expectedProfitPiastres: number;
  marginPercent: number;
  hasUnknownCostItems: boolean;

  // Owner approval exceptions
  needsOwnerApproval: boolean;
  ownerApprovalReasons: string[];
}

/**
 * Calculates complete quote totals and determines whether owner approval is required.
 */
export function calculateQuoteFinancials(params: {
  items: QuoteItem[];
  discountPercent: number;
  isVatIncluded: boolean;
  vatPercent?: number;
  settings?: CompanyEstimatingSettings;
}): QuoteFinancialSummary {
  const {
    items,
    discountPercent = 0,
    isVatIncluded = false,
    vatPercent = 14,
    settings = DEFAULT_ESTIMATING_SETTINGS,
  } = params;

  // Separate active items from optional items
  const activeItems = items.filter((it) => !it.isOptional);
  const optionalItems = items.filter((it) => it.isOptional);

  // 1. Subtotal: strictly sums non-optional items
  const subtotalPiastres = addPiastres(...activeItems.map((it) => it.lineTotalPiastres));

  // 2. Optional total (informational for client, excluded from contract sum)
  const optionalTotalPiastres = addPiastres(...optionalItems.map((it) => it.lineTotalPiastres));

  // 3. Document-level discount %
  const clampedDiscountPercent = Math.max(0, Math.min(100, discountPercent));
  const discountAmountPiastres = applyPercentPiastres(subtotalPiastres, clampedDiscountPercent);

  // 4. Taxable base
  const taxableBasePiastres = Math.max(0, subtotalPiastres - discountAmountPiastres);

  // 5. VAT (14% toggle)
  const actualVatPercent = isVatIncluded ? Math.max(0, vatPercent) : 0;
  const vatAmountPiastres = isVatIncluded
    ? applyPercentPiastres(taxableBasePiastres, actualVatPercent)
    : 0;

  // 6. Grand total
  const grandTotalPiastres = taxableBasePiastres + vatAmountPiastres;

  // 7. Internal costs for non-optional items
  let hasUnknownCostItems = false;
  let estimatedTotalCostPiastres = 0;

  for (const item of activeItems) {
    if (
      typeof item.estimatedUnitCostPiastres === 'number' &&
      !isNaN(item.estimatedUnitCostPiastres) &&
      item.estimatedUnitCostPiastres > 0
    ) {
      const itemCost = item.estimatedTotalCostPiastres ?? multiplyPiastres(item.estimatedUnitCostPiastres, item.quantity);
      estimatedTotalCostPiastres = addPiastres(estimatedTotalCostPiastres, itemCost);
    } else {
      hasUnknownCostItems = true;
    }
  }

  // 8. Expected profit and margin
  const expectedProfitPiastres = taxableBasePiastres - estimatedTotalCostPiastres;
  const marginPercent = calculateMarginPercent(taxableBasePiastres, estimatedTotalCostPiastres);

  // 9. Exception-based approval checks (Owner approval required if):
  const reasons: string[] = [];

  // Rule A: Discount exceeds company threshold (default 5%)
  if (clampedDiscountPercent > settings.maxDiscountPercent) {
    reasons.push(
      `الخصم (${clampedDiscountPercent}%) يتجاوز الحد المسموح به لمدير المشاريع (${settings.maxDiscountPercent}%)`
    );
  }

  // Rule B: Profit margin is below minimum threshold (default 15%)
  if (marginPercent < settings.minMarginPercent && taxableBasePiastres > 0) {
    reasons.push(
      `هامش الربح المتوقع (${marginPercent}%) أقل من الحد الأدنى للشركة (${settings.minMarginPercent}%)`
    );
  }

  // Rule C: At least one active item has an unknown / missing cost
  if (hasUnknownCostItems && activeItems.length > 0) {
    reasons.push('يوجد بند أو أكثر بدون تكلفة تقديرية محددة');
  }

  // Rule D: Optional company amount ceiling
  if (
    settings.optionalAmountThresholdPiastres &&
    grandTotalPiastres > settings.optionalAmountThresholdPiastres
  ) {
    reasons.push('إجمالي قيمة المقايسة يتجاوز سقف الاعتماد المباشر');
  }

  const needsOwnerApproval = reasons.length > 0;

  return {
    subtotalPiastres,
    discountPercent: clampedDiscountPercent,
    discountAmountPiastres,
    taxableBasePiastres,
    isVatIncluded,
    vatPercent: actualVatPercent,
    vatAmountPiastres,
    grandTotalPiastres,
    optionalTotalPiastres,
    estimatedTotalCostPiastres,
    expectedProfitPiastres,
    marginPercent,
    hasUnknownCostItems,
    needsOwnerApproval,
    ownerApprovalReasons: reasons,
  };
}
