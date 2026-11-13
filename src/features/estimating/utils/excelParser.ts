import { QuoteItem, WorkUnit } from '../types';

export interface ParsedRowResult {
  rowIndex: number;
  rawText: string;
  item?: QuoteItem;
  errors: string[];
}

export function parseExcelPasteText(rawText: string): {
  validItems: QuoteItem[];
  parsedRows: ParsedRowResult[];
  hasErrors: boolean;
} {
  if (!rawText || !rawText.trim()) {
    return { validItems: [], parsedRows: [], hasErrors: false };
  }

  // Split by line breaks (\n or \r\n)
  const lines = rawText.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const parsedRows: ParsedRowResult[] = [];
  const validItems: QuoteItem[] = [];

  lines.forEach((line, index) => {
    // Columns split by tab (\t) or comma if no tabs found
    const cols = line.includes('\t')
      ? line.split('\t').map((c) => c.trim())
      : line.split(',').map((c) => c.trim());

    // Expecting columns:
    // 0: Name (Required)
    // 1: Description
    // 2: Work Type (Required)
    // 3: Unit (Required)
    // 4: Quantity (Required > 0)
    // 5: Unit Price in EGP (Required >= 0)
    // 6: Estimated Cost in EGP (Optional)
    // 7: Section (Optional)

    const name = cols[0] || '';
    const description = cols[1] || '';
    const workType = cols[2] || '';
    const unit = cols[3] || 'م²';
    const rawQty = cols[4] || '';
    const rawPrice = cols[5] || '';
    const rawCost = cols[6] || '';
    const section = cols[7] || undefined;

    const errors: string[] = [];

    if (!name) {
      errors.push('اسم البند مفقود (العمود الأول)');
    }

    if (!workType) {
      errors.push('نوع العمل مفقود (العمود الثالث)');
    }

    if (!unit) {
      errors.push('الوحدة مفقودة (العمود الرابع)');
    }

    const qty = parseFloat(rawQty);
    if (isNaN(qty) || qty <= 0) {
      errors.push('الكمية غير صحيحة أو أقل من 0.01 (العمود الخامس)');
    }

    const priceEgp = parseFloat(rawPrice);
    if (isNaN(priceEgp) || priceEgp < 0) {
      errors.push('سعر الوحدة غير صحيح (العمود السادس)');
    }

    let costPiastres: number | undefined = undefined;
    if (rawCost !== '' && rawCost !== undefined) {
      const parsedCost = parseFloat(rawCost);
      if (!isNaN(parsedCost) && parsedCost >= 0) {
        costPiastres = Math.round(parsedCost * 100);
      }
    }

    const itemId = `pasted-${Date.now()}-${index}`;

    if (errors.length === 0) {
      const item: QuoteItem = {
        id: itemId,
        name,
        description,
        workType,
        section,
        unit: unit as WorkUnit,
        quantity: qty,
        unitPricePiastres: Math.round(priceEgp * 100),
        estimatedUnitCostPiastres: costPiastres,
      };
      validItems.push(item);
      parsedRows.push({
        rowIndex: index + 1,
        rawText: line,
        item,
        errors: [],
      });
    } else {
      parsedRows.push({
        rowIndex: index + 1,
        rawText: line,
        item: {
          id: itemId,
          name,
          description,
          workType: workType || 'عام',
          section,
          unit: unit || 'م²',
          quantity: isNaN(qty) ? 0 : qty,
          unitPricePiastres: isNaN(priceEgp) ? 0 : Math.round(priceEgp * 100),
          estimatedUnitCostPiastres: costPiastres,
        },
        errors,
      });
    }
  });

  const hasErrors = parsedRows.some((r) => r.errors.length > 0);

  return {
    validItems,
    parsedRows,
    hasErrors,
  };
}
