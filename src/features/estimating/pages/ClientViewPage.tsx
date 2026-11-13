import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Printer,
  PaperPlaneTilt,
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
  CheckCircle,
  DownloadSimple,
} from '@phosphor-icons/react';
import { useTranslation } from '@/src/i18n/context';
import { estimatingRepo } from '../repository/localStorageRepository';
import { EstimatingService, formatMoney } from '../service/estimatingService';
import { QuoteDocument, EstimatingSettings } from '../types';
import { DocumentView } from '@/src/components/patterns/DocumentView';

const service = new EstimatingService(estimatingRepo);

export function ClientViewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { language, isRTL } = useTranslation();

  const [quote, setQuote] = useState<QuoteDocument | null>(null);
  const [settings, setSettings] = useState<EstimatingSettings>({
    maxDiscountPercent: 5,
    minMarginPercent: 15,
    optionalAmountThresholdPiastres: 50000000,
    followUpDays: 5,
    vatPercent: 14,
    defaultValidityDays: 30,
    libraryCostWarningDays: 90,
  });

  const [viewBy, setViewBy] = useState<'sections' | 'workType'>('sections');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setIsLoading(true);
      if (id) {
        const found = await estimatingRepo.getQuoteById(id);
        const st = await estimatingRepo.getSettings();
        if (!isMounted) return;
        if (found) setQuote(found);
        if (st) setSettings(st);
      }
      if (isMounted) setIsLoading(false);
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [id]);

  if (isLoading || !quote) {
    return (
      <div className="p-12 text-center font-sans">
        <p className="text-xs text-text-muted">جاري تحميل وثيقة عرض السعر...</p>
      </div>
    );
  }

  // Calculate totals
  const totals = service.calculateTotals(
    quote.items,
    quote.discountPercent,
    quote.applyVat,
    settings
  );

  // Strip internal fields for client face
  const clientFacingItems = quote.items.map((item) => {
    const { estimatedUnitCostPiastres, internalNote, ...rest } = item;
    return rest;
  });

  const handleMarkAsSent = async () => {
    try {
      const updated = await service.sendToClient(quote.id, 'sales', 'مسؤول المبيعات');
      setQuote(updated);
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="space-y-6 font-sans pb-12">
      {/* Top Toolbar (No-print) */}
      <div className="no-print bg-card-bg border border-border rounded-[8px] p-4 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/estimating/${quote.id}`)}
            className="p-1.5 rounded border border-border text-text-secondary hover:bg-page-bg transition-colors cursor-pointer"
          >
            {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          </button>
          <div>
            <h2 className="text-sm font-bold text-text-primary font-numeric">
              {quote.number} · {quote.clientName}
            </h2>
            <p className="text-[11px] text-text-muted">
              {language === 'ar' ? 'معاينة وثيقة العميل الرسمية وجاهزة للطباعة A4' : 'Official Client Face Preview'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Switch: Show by Sections vs Work Type */}
          <div className="flex items-center gap-1 bg-page-bg p-1 border border-border rounded text-xs">
            <span className="text-text-muted pe-1">{language === 'ar' ? 'عرض حسب:' : 'Group by:'}</span>
            <button
              type="button"
              onClick={() => setViewBy('sections')}
              className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                viewBy === 'sections'
                  ? 'bg-card-bg font-bold text-primary-action shadow-xs'
                  : 'text-text-secondary'
              }`}
            >
              {language === 'ar' ? 'الأقسام' : 'Sections'}
            </button>
            <button
              type="button"
              onClick={() => setViewBy('workType')}
              className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                viewBy === 'workType'
                  ? 'bg-card-bg font-bold text-primary-action shadow-xs'
                  : 'text-text-secondary'
              }`}
            >
              {language === 'ar' ? 'نوع الأعمال' : 'Work Type'}
            </button>
          </div>

          {/* Mark as sent button if approved_internal */}
          {quote.status === 'approved_internal' && (
            <button
              type="button"
              onClick={handleMarkAsSent}
              className="h-8 px-3 rounded bg-primary-action text-white hover:bg-primary-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <PaperPlaneTilt className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'اعتماد وإرسال للعميل' : 'Mark as Sent'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="h-8 px-3 rounded border border-border bg-card-bg text-text-primary hover:bg-page-bg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 text-primary-action" />
            <span>{language === 'ar' ? 'طباعة الوثيقة (A4)' : 'Print (A4)'}</span>
          </button>
        </div>
      </div>

      {/* Main DocumentView Pattern Component */}
      <DocumentView
        documentNumber={quote.number}
        documentDate={quote.issueDate}
        validUntil={quote.validUntil}
        status={quote.status}
        fromParty={{
          name: 'شركة الأفق للمقاولات والتشطيبات الفاخرة',
          taxNumber: '492-310-884',
          commercialRecord: '109283-القاهرة',
          address: 'القاهرة الجديدة - التجمع الخامس - مبنى كابيتال برايم',
          phone: '+20 100 234 5678',
          email: 'info@alofok-decor.eg',
        }}
        toParty={{
          name: quote.clientName,
          address: quote.clientAddress || quote.site,
          phone: quote.clientPhone || '+20 100 000 0000',
        }}
        items={clientFacingItems}
        subtotalPiastres={totals.subtotalPiastres}
        discountPiastres={totals.discountPiastres}
        taxPiastres={totals.vatPiastres}
        grandTotalPiastres={totals.grandTotalPiastres}
        termsAndConditions={[
          `مدة تنفيذ الأعمال المتفق عليها: ${quote.executionDays} يوماً عمل من تاريخ تسليم الموقع خالي من العوائق.`,
          `شروط الدفع والتسديد: ${quote.paymentTerms}`,
          'ضمان لمدة 12 شهراً على كافة الأعمال المنفذة ضد عيوب الصناعة والتركيب.',
          'الأسعار تشمل التشوين والنقل وإزالة المخلفات أولاً بأول حتى المقالب العمومية.',
          quote.clientNotes || '',
        ].filter(Boolean)}
        onCancel={() => navigate(`/estimating/${quote.id}`)}
      />
    </div>
  );
}
