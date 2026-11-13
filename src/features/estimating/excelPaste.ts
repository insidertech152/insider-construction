/**
 * excelPaste.ts
 * Parser for pasting tab-separated rows from Excel or Google Sheets.
 * Parses rows into quote items, flags incomplete rows with errors for red-border highlighting.
 */

import { QuoteItem, WorkType, QuoteUnit, WORK_TYPES, QUOTE_UNITS } from './types';
import { toPiastres } from './money';

export interface InvalidPasteRow {
  rowNumber: number;
  rawData: string[];
  errors: string[];
}

export interface PasteParseResult {
  validItems: Array<Omit<QuoteItem, 'id' | 'quoteId'>>;
  invalidRows: InvalidPasteRow[];
  totalRowsParsed: number;
}

/**
 * Normalizes an Arabic or English work type string against allowed WORK_TYPES.
 */
export function normalizeWorkType(input?: string): WorkType | undefined {
  if (!input) return undefined;
  const clean = input.trim();
  const found = WORK_TYPES.find((w) => w.toLowerCase() === clean.toLowerCase() || clean.includes(w));
  return found;
}

/**
 * Normalizes unit string against allowed QUOTE_UNITS.
 */
export function normalizeUnit(input?: string): QuoteUnit | undefined {
  if (!input) return undefined;
  const clean = input.trim();
  if (clean === 'م2' || clean === 'متر مربع' || clean === 'م²' || clean.toLowerCase() === 'm2') return 'م²';
  if (clean === 'م ط' || clean === 'متر طولي' || clean === 'م.ط' || clean.toLowerCase() === 'lm') return 'م.ط';
  if (clean === 'نقطه' || clean === 'نقطة') return 'نقطة';
  if (clean === 'عدد' || clean === 'حبة' || clean === 'قطعة' || clean.toLowerCase() === 'pcs') return 'عدد';
  if (clean === 'مقطوعيه' || clean === 'مقطوعية' || clean.toLowerCase() === 'ls') return 'مقطوعية';
  if (clean === 'كيلو' || clean === 'كجم' || clean.toLowerCase() === 'kg') return 'كجم';
  if (clean === 'طن' || clean.toLowerCase() === 'ton') return 'طن';
  if (clean === 'يوم' || clean === 'يوم عمل' || clean.toLowerCase() === 'man-day') return 'يوم عمل';

  return QUOTE_UNITS.find((u) => u === clean);
}

/**
 * Cleans numerical strings (removes commas, EGP, ج.م, extra spaces)
 */
export function cleanNumber(input?: string): number | undefined {
  if (!input) return undefined;
  const sanitized = input
    .replace(/[,\sج\.مEGPegp]/g, '')
    .trim();
  const num = parseFloat(sanitized);
  return isNaN(num) ? undefined : num;
}

/**
 * Parses raw text from the clipboard into structured items.
 */
export function parseExcelPaste(
  rawText: string,
  options?: {
    defaultWorkType?: WorkType;
    startingOrder?: number;
  }
): PasteParseResult {
  if (!rawText || rawText.trim().length === 0) {
    return { validItems: [], invalidRows: [], totalRowsParsed: 0 };
  }

  const lines = rawText.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const validItems: Array<Omit<QuoteItem, 'id' | 'quoteId'>> = [];
  const invalidRows: InvalidPasteRow[] = [];

  let currentOrder = options?.startingOrder ?? 1;

  lines.forEach((line, index) => {
    const rowNumber = index + 1;
    const cols = line.split('\t').map((c) => c.trim());

    // Skip potential header rows if first row looks like column names
    if (
      index === 0 &&
      (cols[0]?.includes('بند') ||
        cols[0]?.includes('اسم') ||
        cols[0]?.toLowerCase().includes('item') ||
        cols[0]?.toLowerCase().includes('name'))
    ) {
      return;
    }

    const rowErrors: string[] = [];

    // Columns mapping strategy:
    // Format A (7 columns): Name, Description, WorkType, Unit, Quantity, UnitPrice, EstimatedCost
    // Format B (6 columns): Name, Description, WorkType, Unit, Quantity, UnitPrice
    // Format C (5 columns): Name, WorkType, Unit, Quantity, UnitPrice
    // Format D (4 columns): Name, Unit, Quantity, UnitPrice

    let name = '';
    let description: string | undefined = undefined;
    let workType: WorkType | undefined = undefined;
    let unit: QuoteUnit | undefined = undefined;
    let quantity: number | undefined = undefined;
    let unitPriceEGP: number | undefined = undefined;
    let estimatedCostEGP: number | undefined = undefined;

    if (cols.length >= 6) {
      name = cols[0] || '';
      description = cols[1] || undefined;
      workType = normalizeWorkType(cols[2]) || options?.defaultWorkType;
      unit = normalizeUnit(cols[3]);
      quantity = cleanNumber(cols[4]);
      unitPriceEGP = cleanNumber(cols[5]);
      if (cols.length >= 7) {
        estimatedCostEGP = cleanNumber(cols[6]);
      }
    } else if (cols.length === 5) {
      name = cols[0] || '';
      workType = normalizeWorkType(cols[1]) || options?.defaultWorkType;
      unit = normalizeUnit(cols[2]);
      quantity = cleanNumber(cols[3]);
      unitPriceEGP = cleanNumber(cols[4]);
    } else if (cols.length === 4) {
      name = cols[0] || '';
      workType = options?.defaultWorkType || 'دهانات';
      unit = normalizeUnit(cols[1]);
      quantity = cleanNumber(cols[2]);
      unitPriceEGP = cleanNumber(cols[3]);
    } else {
      name = cols[0] || '';
      rowErrors.push('عدد الأعمدة غير كافٍ لقراءة بيانات البند (مطلوب على الأقل 4 أعمدة)');
    }

    // Validation
    if (!name || name.trim().length === 0) {
      rowErrors.push('اسم البند مفقود');
    }

    if (!workType) {
      rowErrors.push('نوع العمل غير محدد أو غير مطابق');
    }

    if (!unit) {
      rowErrors.push('وحدة القياس غير محددة أو غير مطابقة');
    }

    if (quantity === undefined || quantity <= 0) {
      rowErrors.push('الكمية يجب أن تكون رقماً موجباً أكبر من صفر');
    }

    if (unitPriceEGP === undefined || unitPriceEGP < 0) {
      rowErrors.push('سعر الوحدة غير صحيح أو مفقود');
    }

    if (rowErrors.length > 0) {
      invalidRows.push({
        rowNumber,
        rawData: cols,
        errors: rowErrors,
      });
    } else {
      const unitPricePiastres = toPiastres(unitPriceEGP!);
      const estimatedUnitCostPiastres =
        estimatedCostEGP !== undefined ? toPiastres(estimatedCostEGP) : undefined;
      const lineTotalPiastres = Math.round(unitPricePiastres * quantity!);
      const estimatedTotalCostPiastres =
        estimatedUnitCostPiastres !== undefined
          ? Math.round(estimatedUnitCostPiastres * quantity!)
          : undefined;

      validItems.push({
        name,
        description,
        workType: workType!,
        unit: unit!,
        quantity: quantity!,
        unitPricePiastres,
        lineTotalPiastres,
        estimatedUnitCostPiastres,
        estimatedTotalCostPiastres,
        isOptional: false,
        order: currentOrder++,
      });
    }
  });

  return {
    validItems,
    invalidRows,
    totalRowsParsed: lines.length,
  };
}
