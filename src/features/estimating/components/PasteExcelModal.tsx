import React, { useState } from 'react';
import {
  X,
  ClipboardText,
  Table,
  CheckCircle,
  WarningCircle,
  Plus,
} from '@phosphor-icons/react';
import { useTranslation } from '@/src/i18n/context';
import { parseExcelPasteText } from '../utils/excelParser';
import { QuoteItem } from '../types';
import { formatMoney } from '../service/estimatingService';

export interface PasteExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportItems: (items: QuoteItem[]) => void;
}

export function PasteExcelModal({
  isOpen,
  onClose,
  onImportItems,
}: PasteExcelModalProps) {
  const { language } = useTranslation();
  const [pasteText, setPasteText] = useState('');

  if (!isOpen) return null;

  const { validItems, parsedRows, hasErrors } = parseExcelPasteText(pasteText);

  const handleApply = () => {
    if (validItems.length > 0) {
      onImportItems(validItems);
      setPasteText('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 font-sans animate-in fade-in duration-200">
      <div className="bg-card-bg border border-border rounded-[8px] shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between bg-[#FAFBFD]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-sm bg-primary-soft text-primary-action flex items-center justify-center">
              <ClipboardText className="w-5 h-5" weight="bold" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                {language === 'ar' ? 'لصق بنود من إكسيل (Excel / Sheets)' : 'Paste Items from Excel'}
              </h3>
              <p className="text-[11px] text-text-muted">
                {language === 'ar'
                  ? 'انسخ الصفوف من برنامج إكسيل والصقها هنا مباشرة لتوليد بنود المقايسة'
                  : 'Copy rows from Excel and paste here to generate BOQ items'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-text-muted hover:text-text-primary rounded hover:bg-page-bg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1 text-xs">
          {/* Instructions Box */}
          <div className="p-3 bg-page-bg/80 border border-border-subtle rounded-[6px] space-y-1">
            <p className="font-bold text-text-primary">
              {language === 'ar' ? 'ترتيب الأعمدة المتوقع في إكسيل:' : 'Expected Column Order in Excel:'}
            </p>
            <p className="text-text-muted font-numeric text-[11px]">
              {language === 'ar'
                ? '1. اسم البند | 2. الوصف | 3. نوع العمل | 4. الوحدة | 5. الكمية | 6. سعر الوحدة (ج.م) | 7. التكلفة التقديرية (اختياري) | 8. القسم (اختياري)'
                : '1. Name | 2. Description | 3. Work Type | 4. Unit | 5. Quantity | 6. Unit Price (EGP) | 7. Est. Cost | 8. Section'}
            </p>
          </div>

          {/* Text Area */}
          <div>
            <label className="block font-bold text-text-primary mb-1">
              {language === 'ar' ? 'الصق النص هنا (Ctrl + V):' : 'Paste text here (Ctrl + V):'}
            </label>
            <textarea
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={
                language === 'ar'
                  ? 'مثال:\nدهان بلاستيك جوتن\tوشين سيلر + معجون\tدهانات وديكورات\tم²\t120\t135\t85\tالأعمال الداخلية'
                  : 'Paste tabular rows here...'
              }
              className="w-full p-2.5 font-numeric text-xs bg-page-bg border border-border rounded-[4px] text-text-primary focus:border-primary-action outline-none"
            />
          </div>

          {/* Live Preview Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-text-primary flex items-center gap-1.5">
                  <Table className="w-4 h-4 text-primary-action" />
                  <span>
                    {language === 'ar'
                      ? `معاينة الصفوف المستخرجة (${parsedRows.length} صفوف)`
                      : `Extracted Rows Preview (${parsedRows.length} rows)`}
                  </span>
                </span>
                {hasErrors && (
                  <span className="text-danger-action font-semibold flex items-center gap-1">
                    <WarningCircle className="w-4 h-4" weight="bold" />
                    <span>
                      {language === 'ar'
                        ? 'توجد أخطاء في بعض الصفوف المظللة بالأحمر'
                        : 'Validation errors found in highlighted rows'}
                    </span>
                  </span>
                )}
              </div>

              <div className="border border-border rounded-[6px] overflow-x-auto max-h-52 overflow-y-auto">
                <table className="w-full text-start border-collapse text-[11px]">
                  <thead className="bg-[#FAFBFD] border-b border-border text-text-secondary sticky top-0">
                    <tr>
                      <th className="py-2 px-2 text-center w-8">#</th>
                      <th className="py-2 px-2 text-start">{language === 'ar' ? 'اسم البند' : 'Name'}</th>
                      <th className="py-2 px-2 text-start">{language === 'ar' ? 'نوع العمل' : 'Work Type'}</th>
                      <th className="py-2 px-2 text-start">{language === 'ar' ? 'الوحدة' : 'Unit'}</th>
                      <th className="py-2 px-2 text-center">{language === 'ar' ? 'الكمية' : 'Qty'}</th>
                      <th className="py-2 px-2 text-end">{language === 'ar' ? 'السعر' : 'Price'}</th>
                      <th className="py-2 px-2 text-start">{language === 'ar' ? 'الحالة' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle bg-card-bg">
                    {parsedRows.map((r) => {
                      const isErr = r.errors.length > 0;
                      return (
                        <tr
                          key={r.rowIndex}
                          className={isErr ? 'bg-danger-soft/40 border-l-4 border-l-danger-action' : ''}
                        >
                          <td className="py-1.5 px-2 text-center font-numeric text-text-muted">
                            {r.rowIndex}
                          </td>
                          <td className="py-1.5 px-2 font-bold text-text-primary">
                            {r.item?.name || '-'}
                          </td>
                          <td className="py-1.5 px-2 text-text-secondary">
                            {r.item?.workType || '-'}
                          </td>
                          <td className="py-1.5 px-2 text-text-secondary">
                            {r.item?.unit || '-'}
                          </td>
                          <td className="py-1.5 px-2 text-center font-numeric">
                            {r.item?.quantity || 0}
                          </td>
                          <td className="py-1.5 px-2 text-end font-numeric">
                            {formatMoney(r.item?.unitPricePiastres)}
                          </td>
                          <td className="py-1.5 px-2">
                            {isErr ? (
                              <span className="text-danger-action font-semibold text-[10px] block">
                                {r.errors.join(' | ')}
                              </span>
                            ) : (
                              <span className="text-success-700 font-semibold text-[10px] flex items-center gap-1">
                                <CheckCircle className="w-3.5 h-3.5" weight="bold" />
                                <span>صالح</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-border bg-[#FAFBFD] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-[4px] border border-border bg-card-bg text-text-secondary hover:bg-page-bg transition-colors cursor-pointer"
          >
            {language === 'ar' ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={validItems.length === 0}
            className="h-9 px-4 rounded-[4px] bg-primary-action text-white hover:bg-primary-700 disabled:opacity-40 disabled:pointer-events-none font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" weight="bold" />
            <span>
              {language === 'ar'
                ? `إضافة البنود الصالحة (${validItems.length}) إلى المقايسة`
                : `Import Valid Items (${validItems.length})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
