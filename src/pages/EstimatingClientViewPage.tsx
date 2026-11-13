import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Printer,
  DownloadSimple,
  PencilSimple,
  ArrowRight,
  Buildings,
  User,
  CalendarBlank,
  Clock,
  ShieldCheck,
  CheckCircle,
  PaperPlaneTilt,
  Folders,
  Tag,
  CreditCard,
  MapPin,
} from '@phosphor-icons/react';
import { AppShell } from '@/src/components/shell/AppShell';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { ConfirmDialog } from '@/src/components/patterns/Dialogs';
import { useTranslation } from '@/src/i18n/context';
import { useRole } from '@/src/context/RoleContext';
import { useToast } from '@/src/components/ui/toast';
import {
  ClientQuoteDTO,
  ClientQuoteItemDTO,
  formatPiastres,
  estimatingService,
} from '@/src/features/estimating';

export function EstimatingClientViewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isRTL } = useTranslation();
  const { activeRole } = useRole();
  const { addToast } = useToast();

  const [quote, setQuote] = useState<ClientQuoteDTO | null>(null);
  const [groupBy, setGroupBy] = useState<'section' | 'workType'>('section');
  const [isSendDialogOpen, setIsSendDialogOpen] = useState(false);

  // Load client-facing DTO
  useEffect(() => {
    if (!id) {
      navigate('/estimating');
      return;
    }

    try {
      const clientDto = estimatingService.getClientView(id);
      if (!clientDto) {
        addToast({ title: 'خطأ', description: 'المقايسة غير موجودة', color: 'danger' });
        navigate('/estimating');
        return;
      }
      setQuote(clientDto);
    } catch {
      addToast({ title: 'خطأ', description: 'فشل تحميل بيانات العرض', color: 'danger' });
      navigate('/estimating');
    }
  }, [id]);

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleSendToClient = () => {
    if (!id) return;
    const res = estimatingService.sendQuote(id, activeRole, 'مسؤول المبيعات');
    if (res.success && res.quote) {
      addToast({
        title: 'تم إرسال العرض وتجميد النسخة',
        description: 'تم تجميد النسخة الحالية بنجاح وتوثيق تاريخ الإرسال للعميل',
        color: 'success',
      });
      // reload client view
      const updated = estimatingService.getClientView(id);
      if (updated) setQuote(updated);
      setIsSendDialogOpen(false);
    } else {
      addToast({ title: 'خطأ', description: res.error, color: 'danger' });
    }
  };

  if (!quote) {
    return (
      <AppShell>
        <div className="py-20 text-center text-text-muted">
          <p>جاري تحميل عرض السعر...</p>
        </div>
      </AppShell>
    );
  }

  // Separate non-optional items and optional items
  const activeItems = quote.items.filter((it) => !it.isOptional);
  const optionalItems = quote.items.filter((it) => it.isOptional);

  // Status badge styling helper
  const renderStatusBadge = () => {
    switch (quote.status) {
      case 'draft':
        return <Badge variant="soft" color="secondary" size="sm">مسودة داخلية</Badge>;
      case 'in_review':
        return <Badge variant="soft" color="info" size="sm">قيد المراجعة</Badge>;
      case 'approved_internal':
        return <Badge variant="soft" color="primary" size="sm">معتمد رسمياً</Badge>;
      case 'sent':
        return <Badge variant="soft" color="warning" size="sm">مُرسل للعميل</Badge>;
      case 'accepted':
        return <Badge variant="soft" color="success" size="sm">مقبول ومعتمد للتعاقد</Badge>;
      case 'rejected':
        return <Badge variant="soft" color="danger" size="sm">ملغي / مرفوض</Badge>;
      case 'superseded':
        return <Badge variant="soft" color="secondary" size="sm">مستبدل بنسخة أحدث</Badge>;
      default:
        return <Badge variant="soft" color="secondary" size="sm">{quote.status}</Badge>;
    }
  };

  // Group items by Section or WorkType
  const groupedSections: { title: string; items: ClientQuoteItemDTO[] }[] = [];

  if (groupBy === 'section' && quote.sections && quote.sections.length > 0) {
    quote.sections.forEach((sec) => {
      const itemsInSec = activeItems.filter((it) => it.sectionId === sec.id);
      if (itemsInSec.length > 0) {
        groupedSections.push({ title: sec.title, items: itemsInSec });
      }
    });

    const unsectioned = activeItems.filter(
      (it) => !it.sectionId || !quote.sections.some((s) => s.id === it.sectionId)
    );
    if (unsectioned.length > 0) {
      groupedSections.push({ title: 'بنود أعمال عامة', items: unsectioned });
    }
  } else if (groupBy === 'workType') {
    const workTypeMap = new Map<string, ClientQuoteItemDTO[]>();
    activeItems.forEach((it) => {
      const current = workTypeMap.get(it.workType) || [];
      current.push(it);
      workTypeMap.set(it.workType, current);
    });

    workTypeMap.forEach((items, workType) => {
      groupedSections.push({ title: `أعمال ${workType}`, items });
    });
  } else {
    groupedSections.push({ title: 'جدول بنود الأعمال والمواصفات', items: activeItems });
  }

  return (
    <AppShell>
      {/* Print stylesheet to isolate the document cleanly on A4 paper */}
      <style>{`
        @media print {
          /* Hide Shell navigation, header, sidebar, and control buttons */
          header, aside, .no-print, nav {
            display: none !important;
          }
          main {
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
          }
          body {
            background: white !important;
            color: #111827 !important;
          }
          .print-card {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
          }
          @page {
            size: A4 portrait;
            margin: 14mm 12mm 14mm 12mm;
          }
        }
      `}</style>

      <div className="w-full space-y-5 max-w-4xl mx-auto pb-16 font-sans">
        {/* Top Control Action Bar (Hidden during printing via .no-print) */}
        <div className="no-print bg-card-bg border border-border rounded-sm p-3.5 shadow-card flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={`/estimating/${quote.id}`}
              className="p-1.5 rounded-sm hover:bg-page-bg text-text-muted hover:text-text-primary transition-colors cursor-pointer"
              title="العودة لمحرر المقايسة"
            >
              <ArrowRight className="w-5 h-5" weight="bold" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-text-primary">
                  معاينة عرض السعر الرسمي (وجهة العميل)
                </span>
                {renderStatusBadge()}
              </div>
              <p className="text-xs text-text-muted mt-0.5">
                مستند معتمد للطباعة والتصدير كـ PDF خالٍ من أية تكاليف أو هوامش ربح داخلية
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* View Mode Switcher */}
            <div className="flex items-center bg-page-bg rounded-sm p-0.5 border border-border text-xs">
              <button
                type="button"
                onClick={() => setGroupBy('section')}
                className={`px-2.5 py-1 rounded-xs transition-colors cursor-pointer flex items-center gap-1 ${
                  groupBy === 'section'
                    ? 'bg-card-bg text-primary-action font-bold shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Folders className="w-3.5 h-3.5" />
                <span>حسب الأقسام</span>
              </button>
              <button
                type="button"
                onClick={() => setGroupBy('workType')}
                className={`px-2.5 py-1 rounded-xs transition-colors cursor-pointer flex items-center gap-1 ${
                  groupBy === 'workType'
                    ? 'bg-card-bg text-primary-action font-bold shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>حسب نوع العمل</span>
              </button>
            </div>

            {/* Edit Button */}
            {quote.status === 'draft' && (
              <Button
                variant="outline"
                color="secondary"
                size="sm"
                startIcon={<PencilSimple className="w-4 h-4 text-info-action" />}
                onClick={() => navigate(`/estimating/${quote.id}`)}
              >
                تعديل المسودة
              </Button>
            )}

            {/* Send to client button (if approved) */}
            {quote.status === 'approved_internal' && activeRole !== 'site_engineer' && (
              <Button
                variant="solid"
                color="primary"
                size="sm"
                startIcon={<PaperPlaneTilt className="w-4 h-4" weight="bold" />}
                onClick={() => setIsSendDialogOpen(true)}
              >
                إرسال للعميل وتجميد
              </Button>
            )}

            {/* Print Button */}
            <Button
              variant="solid"
              color="primary"
              size="sm"
              startIcon={<Printer className="w-4 h-4" weight="bold" />}
              onClick={handlePrint}
            >
              طباعة / تنزيل PDF
            </Button>
          </div>
        </div>

        {/* ============================================================== */}
        {/* Printable Official Quotation Paper Document (A4 Aspect)       */}
        {/* ============================================================== */}
        <div className="print-card bg-card-bg border border-border/80 rounded-sm p-6 sm:p-10 shadow-card font-sans space-y-6">
          {/* Header: Company & Official Title */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b-2 border-primary-action gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-sm bg-primary-action text-white flex items-center justify-center font-bold text-2xl shadow-xs">
                أ
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-text-primary">
                  شركة الأفق للتصميم الداخلي والمقاولات العامة
                </h1>
                <p className="text-xs text-text-muted mt-0.5">
                  سجل تجاري: 109283 - القاهرة · بطاقة ضريبية: 492-310-884
                </p>
                <p className="text-xs text-primary-action font-semibold mt-1">
                  عرض أسعار ومقايسة أعمال تشطيبات وديكور رسميّة
                </p>
              </div>
            </div>

            <div className="text-start sm:text-end font-numeric text-xs space-y-1">
              <div>
                <span className="text-text-muted">رقم العرض: </span>
                <span className="font-bold text-primary-action text-sm">{quote.code}</span>
              </div>
              <div>
                <span className="text-text-muted">تاريخ الإصدار: </span>
                <span className="font-semibold text-text-primary">{quote.issueDate}</span>
              </div>
              <div>
                <span className="text-text-muted">ساري المفعول حتى: </span>
                <span className="font-semibold text-text-primary">{quote.validUntil}</span>
              </div>
            </div>
          </div>

          {/* Party Details: Client & Project Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* To Client & Project */}
            <div className="p-4 rounded-sm bg-slate-50/70 border border-border/60 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-text-primary pb-1 border-b border-border/40">
                <User className="w-4 h-4 text-primary-action" />
                <span>العميل الكريم والمشروع:</span>
              </div>
              <p className="font-bold text-sm text-text-primary">{quote.clientName}</p>
              <p className="text-text-secondary font-medium">
                <span className="text-text-muted">المشروع: </span>
                <span>{quote.projectName}</span>
              </p>
              {quote.siteLocation && (
                <p className="text-text-secondary flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-text-muted shrink-0" />
                  <span>{quote.siteLocation}</span>
                </p>
              )}
            </div>

            {/* Commercial terms & Execution duration */}
            <div className="p-4 rounded-sm bg-slate-50/70 border border-border/60 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-text-primary pb-1 border-b border-border/40">
                <Clock className="w-4 h-4 text-primary-action" />
                <span>شروط التنفيذ والتعاقد:</span>
              </div>
              <p className="text-text-secondary">
                <span className="text-text-muted">المدة المقدرة للتنفيذ: </span>
                <strong className="text-text-primary font-numeric">{quote.executionDays} يوماً عمل</strong>
              </p>
              <p className="text-text-secondary">
                <span className="text-text-muted">دفعة التعاقد وطريقة السداد: </span>
                <span className="font-medium text-text-primary">{quote.paymentTerms}</span>
              </p>
            </div>
          </div>

          {/* Items Tables (Grouped) */}
          <div className="space-y-6">
            {groupedSections.map((group, gIdx) => {
              const groupTotal = group.items.reduce(
                (sum, it) => sum + it.lineTotalPiastres,
                0
              );

              return (
                <div key={gIdx} className="border border-border/80 rounded-sm overflow-hidden">
                  {/* Group Header */}
                  <div className="bg-slate-100/80 px-3.5 py-2 border-b border-border/80 flex items-center justify-between text-xs">
                    <span className="font-bold text-text-primary">
                      {gIdx + 1}. {group.title}
                    </span>
                    <span className="text-text-secondary font-numeric">
                      إجمالي القسم: <strong className="text-text-primary font-bold">{formatPiastres(groupTotal)} ج.م</strong>
                    </span>
                  </div>

                  {/* Group Table */}
                  <table className="w-full text-start border-collapse text-xs">
                    <thead className="bg-[#FAFBFD] border-b border-border text-text-muted font-semibold">
                      <tr>
                        <th className="py-2 px-3 text-center w-10">#</th>
                        <th className="py-2 px-3 text-start min-w-[220px]">
                          بيان الأعمال والمواصفات الفنية
                        </th>
                        <th className="py-2 px-3 text-center w-20">الكمية</th>
                        <th className="py-2 px-3 text-start w-20">الوحدة</th>
                        <th className="py-2 px-3 text-end w-28">سعر الوحدة</th>
                        <th className="py-2 px-3 text-end w-32 whitespace-nowrap">إجمالي البند</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50 bg-card-bg">
                      {group.items.map((item, itemIdx) => (
                        <tr key={item.id} className="hover:bg-page-bg/30">
                          <td className="py-2.5 px-3 text-center text-text-muted font-numeric">
                            {itemIdx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="font-bold text-text-primary">{item.name}</p>
                            {item.description && (
                              <p className="text-[11px] text-text-muted mt-0.5 leading-relaxed">
                                {item.description}
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center font-numeric font-medium tabular-nums">
                            {item.quantity}
                          </td>
                          <td className="py-2.5 px-3 text-text-secondary">{item.unit}</td>
                          <td className="py-2.5 px-3 text-end font-numeric tabular-nums text-text-primary">
                            {formatPiastres(item.unitPricePiastres)}
                          </td>
                          <td className="py-2.5 px-3 text-end font-numeric tabular-nums font-bold text-text-primary">
                            {formatPiastres(item.lineTotalPiastres)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}

            {/* Optional Items Section (if any exist) */}
            {optionalItems.length > 0 && (
              <div className="border border-warning-200/80 rounded-sm overflow-hidden bg-warning-50/10">
                <div className="bg-warning-100/50 px-3.5 py-2 border-b border-warning-200 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-warning-900">
                      ★ بنود اختيارية مقترحة (غير مشمولة في الإجمالي العام إلا بطلب العميل)
                    </span>
                  </div>
                  <span className="text-warning-800 font-numeric font-semibold">
                    مجموع البنود الاختيارية: {formatPiastres(quote.optionalTotalPiastres)} ج.م
                  </span>
                </div>

                <table className="w-full text-start border-collapse text-xs">
                  <thead className="bg-[#FAFBFD] border-b border-border text-text-muted font-semibold">
                    <tr>
                      <th className="py-2 px-3 text-center w-10">#</th>
                      <th className="py-2 px-3 text-start min-w-[220px]">بيان البند الاختياري</th>
                      <th className="py-2 px-3 text-center w-20">الكمية</th>
                      <th className="py-2 px-3 text-start w-20">الوحدة</th>
                      <th className="py-2 px-3 text-end w-28">سعر الوحدة</th>
                      <th className="py-2 px-3 text-end w-32 whitespace-nowrap">إجمالي البند</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50 bg-card-bg">
                    {optionalItems.map((item, optIdx) => (
                      <tr key={item.id} className="hover:bg-page-bg/30">
                        <td className="py-2 px-3 text-center text-text-muted font-numeric">
                          {optIdx + 1}
                        </td>
                        <td className="py-2 px-3">
                          <p className="font-semibold text-text-primary">{item.name}</p>
                          {item.description && (
                            <p className="text-[11px] text-text-muted mt-0.5">{item.description}</p>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center font-numeric tabular-nums">
                          {item.quantity}
                        </td>
                        <td className="py-2 px-3 text-text-secondary">{item.unit}</td>
                        <td className="py-2 px-3 text-end font-numeric tabular-nums">
                          {formatPiastres(item.unitPricePiastres)}
                        </td>
                        <td className="py-2 px-3 text-end font-numeric tabular-nums font-semibold text-text-secondary">
                          {formatPiastres(item.lineTotalPiastres)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Totals Section Aligned to Inline-End */}
          <div className="flex justify-end pt-2">
            <div className="w-full sm:w-80 space-y-2 text-xs font-sans">
              <div className="flex items-center justify-between text-text-secondary">
                <span>مجموع الأعمال (قبل الخصم):</span>
                <span className="font-numeric tabular-nums font-semibold text-text-primary">
                  {formatPiastres(quote.subtotalPiastres)} ج.م
                </span>
              </div>

              {quote.discountAmountPiastres > 0 && (
                <div className="flex items-center justify-between text-text-secondary">
                  <span>الخصم التجاري الممنوح ({quote.discountPercent}%):</span>
                  <span className="font-numeric tabular-nums font-semibold text-danger-action">
                    - {formatPiastres(quote.discountAmountPiastres)} ج.م
                  </span>
                </div>
              )}

              {quote.isVatIncluded && (
                <div className="flex items-center justify-between text-text-secondary">
                  <span>ضريبة القيمة المضافة ({quote.vatPercent}%):</span>
                  <span className="font-numeric tabular-nums font-semibold text-text-primary">
                    + {formatPiastres(quote.vatAmountPiastres)} ج.م
                  </span>
                </div>
              )}

              <div className="pt-2.5 border-t-2 border-primary-action flex items-center justify-between font-bold text-sm text-text-primary">
                <span className="text-primary-action font-extrabold">الإجمالي العام المطلوب:</span>
                <span className="font-numeric tabular-nums text-lg text-primary-action font-extrabold">
                  {formatPiastres(quote.grandTotalPiastres)} ج.م
                </span>
              </div>
            </div>
          </div>

          {/* Client Notes & Standard Terms */}
          <div className="p-4 rounded-sm bg-slate-50/70 border border-border/60 space-y-2 text-xs leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold text-text-primary pb-1 border-b border-border/40">
              <ShieldCheck className="w-4 h-4 text-primary-action" />
              <span>الشروط والملاحظات العامة:</span>
            </div>
            {quote.clientNotes ? (
              <p className="text-text-secondary whitespace-pre-wrap">{quote.clientNotes}</p>
            ) : (
              <ul className="list-disc list-inside space-y-1 text-text-secondary text-[11px]">
                <li>الأسعار تشمل التوريد والتركيب والتشوين والمصناعيات ونظافة الموقع.</li>
                <li>مدة الضمان 12 شهراً على جودة كافة الأعمال المنفذة ضد عيوب الصناعة والتركيب.</li>
                <li>يتم اعتماد العينات والألوان خطياً من العميل قبل البدء في التنفيذ.</li>
              </ul>
            )}
          </div>

          {/* Signatures & Stamp Row */}
          <div className="pt-8 grid grid-cols-2 gap-10 text-center text-xs">
            <div>
              <p className="font-bold text-text-secondary">توقيع واعتماد العميل الكريم</p>
              <div className="h-16 border-b border-dashed border-border mt-2" />
              <p className="text-[11px] text-text-muted mt-1.5">الاسم / الصفة / التاريخ</p>
            </div>
            <div>
              <p className="font-bold text-text-secondary">ختم وتوقيع شركة الأفق للتصميم والتشطيبات</p>
              <div className="h-16 border-b border-dashed border-border mt-2" />
              <p className="text-[11px] text-text-muted mt-1.5">الإدارة الهندسية والتعاقدات</p>
            </div>
          </div>
        </div>

        {/* DIALOG: Send Confirmation */}
        <ConfirmDialog
          open={isSendDialogOpen}
          onOpenChange={setIsSendDialogOpen}
          title="إرسال العرض للعميل وتجميد النسخة؟"
          description="تنبيه: إرسال العرض للعميل سيقوم بتجميد هذه النسخة رسمياً. أي تعديلات مستقبلية ستتطلب إنشاء نسخة جديدة (v2)."
          confirmLabel="إرسال وتجميد النسخة"
          cancelLabel="إلغاء"
          isDestructive={false}
          onConfirm={handleSendToClient}
        />
      </div>
    </AppShell>
  );
}
