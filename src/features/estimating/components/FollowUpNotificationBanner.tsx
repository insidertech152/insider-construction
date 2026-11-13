import React from 'react';
import { BellRinging, ArrowLeft, ArrowRight, UserCheck } from '@phosphor-icons/react';
import { useTranslation } from '@/src/i18n/context';
import { QuoteDocument } from '../types';
import { formatMoney } from '../service/estimatingService';

export interface FollowUpNotificationBannerProps {
  pendingQuotes: { quote: QuoteDocument; daysPending: number }[];
  onSelectQuote?: (quoteId: string) => void;
}

export function FollowUpNotificationBanner({
  pendingQuotes,
  onSelectQuote,
}: FollowUpNotificationBannerProps) {
  const { language, isRTL } = useTranslation();

  if (!pendingQuotes || pendingQuotes.length === 0) return null;

  return (
    <div className="bg-amber-50/80 border border-amber-200 rounded-[8px] p-4 shadow-sm space-y-3 font-sans">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <BellRinging className="w-4 h-4 animate-bounce" weight="bold" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-amber-900">
              {language === 'ar'
                ? `عروض أسعار تتطلب المتابعة والاتصال (${pendingQuotes.length} عروض)`
                : `Quotes requiring follow-up (${pendingQuotes.length})`}
            </h4>
            <p className="text-[11px] text-amber-700">
              {language === 'ar'
                ? 'مرت فترة المتابعة المحددة دون تلقي رد من العميل. (تنبيه داخلي للمالك/المبيعات فقط - لا يتم إرسال أي رسالة تلقائية للعميل)'
                : 'Follow-up threshold exceeded without response. (Internal notification only - no auto message sent to client)'}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-900 shrink-0">
          {language === 'ar' ? 'تنبيه داخلي' : 'Internal Alert'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
        {pendingQuotes.map(({ quote, daysPending }) => (
          <div
            key={quote.id}
            onClick={() => onSelectQuote?.(quote.id)}
            className="p-2.5 bg-white border border-amber-200 rounded-[6px] hover:border-amber-400 hover:shadow-xs transition-all cursor-pointer flex items-center justify-between text-xs"
          >
            <div>
              <div className="flex items-center gap-1.5 font-bold text-text-primary">
                <span>{quote.number}</span>
                <span className="text-[10px] text-amber-800 font-numeric bg-amber-100 px-1.5 py-0.2 rounded">
                  {language === 'ar' ? `منذ ${daysPending} أيام` : `${daysPending} days ago`}
                </span>
              </div>
              <p className="text-[11px] text-text-muted truncate max-w-[180px]">
                {quote.clientName}
              </p>
            </div>
            <div className="text-end">
              <span className="font-numeric font-bold text-primary-action text-xs block">
                {quote.snapshot
                  ? formatMoney(quote.snapshot.grandTotalPiastres)
                  : '-'}
              </span>
              <span className="text-[10px] text-text-secondary flex items-center justify-end gap-0.5">
                <span>{language === 'ar' ? 'متابعة' : 'Open'}</span>
                {isRTL ? (
                  <ArrowLeft className="w-3 h-3 text-amber-700" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5 text-amber-700" />
                )}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
