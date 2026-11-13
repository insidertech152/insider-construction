import React, { useState } from 'react';
import { X, WarningCircle } from '@phosphor-icons/react';
import { useTranslation } from '@/src/i18n/context';

export interface RejectionDialogProps {
  isOpen: boolean;
  title?: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export function RejectionDialog({
  isOpen,
  title,
  onClose,
  onConfirm,
}: RejectionDialogProps) {
  const { language } = useTranslation();
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onConfirm(reason.trim());
    setReason('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 font-sans animate-in fade-in duration-200">
      <div className="bg-card-bg border border-border rounded-[8px] shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between bg-danger-soft/40">
          <div className="flex items-center gap-2">
            <WarningCircle className="w-5 h-5 text-danger-action" weight="bold" />
            <h3 className="text-sm font-bold text-text-primary">
              {title || (language === 'ar' ? 'سبب الرفض والرد' : 'Rejection Reason')}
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

        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
          <div>
            <label className="block font-bold text-text-primary mb-1">
              <span>{language === 'ar' ? 'سبب الرفض والملاحظات المطلوبة للتعديل' : 'Reason for rejection'}</span>
              <span className="text-danger-action ms-0.5">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                language === 'ar'
                  ? 'يرجى توضيح سبب الرفض بالتفصيل لمشئ المقايسة ليعيد تعديلها...'
                  : 'Specify why this quote is rejected...'
              }
              className="w-full p-2.5 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-danger-action outline-none"
            />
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
              disabled={!reason.trim()}
              className="h-8 px-4 rounded bg-danger-action text-white hover:bg-danger-700 disabled:opacity-40 disabled:pointer-events-none font-semibold transition-colors cursor-pointer shadow-xs"
            >
              {language === 'ar' ? 'تأكيد الرفض' : 'Confirm Rejection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
