import React, { useState } from 'react';
import { X, CheckCircle, Paperclip } from '@phosphor-icons/react';
import { useTranslation } from '@/src/i18n/context';

export interface AcceptanceDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (proofNote: string, attachment?: string) => void;
}

export function AcceptanceDialog({
  isOpen,
  onClose,
  onConfirm,
}: AcceptanceDialogProps) {
  const { language } = useTranslation();
  const [proofNote, setProofNote] = useState('');
  const [attachment, setAttachment] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofNote.trim()) return;
    onConfirm(proofNote.trim(), attachment.trim() || undefined);
    setProofNote('');
    setAttachment('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 font-sans animate-in fade-in duration-200">
      <div className="bg-card-bg border border-border rounded-[8px] shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between bg-success-soft/30">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-success-700" weight="bold" />
            <h3 className="text-sm font-bold text-text-primary">
              {language === 'ar' ? 'قبول عرض السعر وإثبات التعاقد' : 'Accept Quote & Contract Proof'}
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
              <span>{language === 'ar' ? 'ملاحظات إثبات موافقة العميل' : 'Acceptance Proof Note'}</span>
              <span className="text-danger-action ms-0.5">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={proofNote}
              onChange={(e) => setProofNote(e.target.value)}
              placeholder={
                language === 'ar'
                  ? 'أدخل تفاصيل إثبات موافقة العميل (مثل: رقم أمر الشراء PO-8891 أو رقم تحويل الدفعة المقدمة)...'
                  : 'Enter PO number or payment details...'
              }
              className="w-full p-2 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-text-secondary mb-1">
              {language === 'ar' ? 'اسم الملف المرفق أو رابط المستند (اختياري)' : 'Attachment file/link (Optional)'}
            </label>
            <div className="relative">
              <Paperclip className="w-4 h-4 text-text-muted absolute start-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={attachment}
                onChange={(e) => setAttachment(e.target.value)}
                placeholder={
                  language === 'ar' ? 'مثال: PO_Client_Approved.pdf' : 'e.g. PO_Client_Approved.pdf'
                }
                className="w-full h-8 ps-8 pe-2.5 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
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
              disabled={!proofNote.trim()}
              className="h-8 px-4 rounded bg-success-600 text-white hover:bg-success-700 disabled:opacity-40 disabled:pointer-events-none font-semibold transition-colors cursor-pointer shadow-xs"
            >
              {language === 'ar' ? 'تأكيد القبول' : 'Confirm Acceptance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
