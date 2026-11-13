import React, { useState, useEffect } from 'react';
import { X, Gear, Check } from '@phosphor-icons/react';
import { useTranslation } from '@/src/i18n/context';
import { EstimatingSettings } from '../types';
import { egpToPiastres, piastresToEgp } from '../service/estimatingService';

export interface EstimatingSettingsDialogProps {
  isOpen: boolean;
  settings: EstimatingSettings;
  onClose: () => void;
  onSave: (settings: EstimatingSettings) => void;
}

export function EstimatingSettingsDialog({
  isOpen,
  settings,
  onClose,
  onSave,
}: EstimatingSettingsDialogProps) {
  const { language } = useTranslation();
  const [form, setForm] = useState<EstimatingSettings>(settings);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 font-sans animate-in fade-in duration-200">
      <div className="bg-card-bg border border-border rounded-[8px] shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between bg-[#FAFBFD]">
          <div className="flex items-center gap-2">
            <Gear className="w-5 h-5 text-primary-action" />
            <h3 className="text-sm font-bold text-text-primary">
              {language === 'ar' ? 'إعدادات المقايسات وعروض الأسعار' : 'Estimating & Pricing Settings'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-text-muted hover:text-text-primary rounded hover:bg-page-bg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Max Discount % */}
            <div>
              <label className="block font-bold text-text-primary mb-1">
                {language === 'ar' ? 'الحد الأقصى للخصم المباشر (%)' : 'Max Direct Discount (%)'}
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.maxDiscountPercent}
                onChange={(e) =>
                  setForm({
                    ...form,
                    maxDiscountPercent: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
              />
              <p className="text-[10px] text-text-muted mt-0.5">
                {language === 'ar'
                  ? 'أي خصم يتجاوز هذه النسبة يتطلب موافقة المالك'
                  : 'Requires owner approval if exceeded'}
              </p>
            </div>

            {/* Min Margin % */}
            <div>
              <label className="block font-bold text-text-primary mb-1">
                {language === 'ar' ? 'الحد الأدنى لنسبة الهامش (%)' : 'Min Profit Margin (%)'}
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.minMarginPercent}
                onChange={(e) =>
                  setForm({
                    ...form,
                    minMarginPercent: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
              />
              <p className="text-[10px] text-text-muted mt-0.5">
                {language === 'ar'
                  ? 'أي هامش ربح أقل من هذه النسبة يتطلب موافقة المالك'
                  : 'Requires owner approval if below'}
              </p>
            </div>

            {/* Optional Amount Threshold */}
            <div>
              <label className="block font-bold text-text-primary mb-1">
                {language === 'ar' ? 'حد المبلغ للموافقة المباشرة (ج.م)' : 'Amount Approval Threshold (EGP)'}
              </label>
              <input
                type="number"
                min="0"
                step="10000"
                value={piastresToEgp(form.optionalAmountThresholdPiastres)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    optionalAmountThresholdPiastres: egpToPiastres(
                      parseFloat(e.target.value) || 0
                    ),
                  })
                }
                className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
              />
              <p className="text-[10px] text-text-muted mt-0.5">
                {language === 'ar'
                  ? 'المقايسات التي تتجاوز هذا المبلغ تتطلب موافقة المالك'
                  : 'Quotes above this require owner approval'}
              </p>
            </div>

            {/* Follow up days */}
            <div>
              <label className="block font-bold text-text-primary mb-1">
                {language === 'ar' ? 'أيام المتابعة التلقائية (أيام)' : 'Follow-up Period (Days)'}
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={form.followUpDays}
                onChange={(e) =>
                  setForm({
                    ...form,
                    followUpDays: parseInt(e.target.value, 10) || 5,
                  })
                }
                className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
              />
              <p className="text-[10px] text-text-muted mt-0.5">
                {language === 'ar'
                  ? 'إظهار التنبيه للعروض المرسلة بدون رد بعد هذه المدة'
                  : 'Shows warning for sent quotes without response'}
              </p>
            </div>

            {/* VAT % */}
            <div>
              <label className="block font-bold text-text-primary mb-1">
                {language === 'ar' ? 'نسبة ضريبة القيمة المضافة (%)' : 'VAT Rate (%)'}
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.vatPercent}
                onChange={(e) =>
                  setForm({
                    ...form,
                    vatPercent: parseFloat(e.target.value) || 14,
                  })
                }
                className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
              />
            </div>

            {/* Default validity days */}
            <div>
              <label className="block font-bold text-text-primary mb-1">
                {language === 'ar' ? 'صلاحية العرض الافتراضية (أيام)' : 'Default Quote Validity (Days)'}
              </label>
              <input
                type="number"
                min="1"
                max="365"
                value={form.defaultValidityDays}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultValidityDays: parseInt(e.target.value, 10) || 30,
                  })
                }
                className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-3 rounded border border-border bg-card-bg text-text-secondary hover:bg-page-bg transition-colors cursor-pointer"
            >
              {language === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="h-8 px-4 rounded bg-primary-action text-white hover:bg-primary-700 font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Check className="w-4 h-4" weight="bold" />
              <span>{language === 'ar' ? 'حفظ الإعدادات' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
