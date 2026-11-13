import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Calculator,
  Plus,
  ClipboardText,
  FileText,
  PaperPlaneTilt,
  CheckCircle,
  Clock,
  Warning,
  Gear,
  SlidersHorizontal,
  FolderSimple,
  PencilSimple,
  Eye,
  DotsThreeVertical,
  Trash,
  Copy,
} from '@phosphor-icons/react';
import { useTranslation } from '@/src/i18n/context';
import { useRole } from '@/src/context/RoleContext';
import { ListPageTemplate, ListPageTab } from '@/src/components/patterns/ListPageTemplate';
import { StatCard } from '@/src/components/patterns/StatCard';
import { DataTable, ExtendedColumnDef } from '@/src/components/patterns/DataTable';
import { PermissionGate } from '@/src/components/patterns/PermissionGate';
import { BidiNumber } from '@/src/components/ui/bidi-number';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/src/components/ui/dropdown-menu';

import { estimatingRepo } from '../repository/localStorageRepository';
import { EstimatingService, formatMoney } from '../service/estimatingService';
import { QuoteDocument, EstimatingSettings } from '../types';
import { PasteExcelModal } from '../components/PasteExcelModal';
import { EstimatingSettingsDialog } from '../components/EstimatingSettingsDialog';
import { FollowUpNotificationBanner } from '../components/FollowUpNotificationBanner';

const service = new EstimatingService(estimatingRepo);

export function EstimatingListPage() {
  const { language, isRTL } = useTranslation();
  const { activeRole, hasPermission } = useRole();
  const canViewCost = hasPermission('view_cost');
  const navigate = useNavigate();
  const location = useLocation();

  const [quotes, setQuotes] = useState<QuoteDocument[]>([]);
  const [settings, setSettings] = useState<EstimatingSettings>({
    maxDiscountPercent: 5,
    minMarginPercent: 15,
    optionalAmountThresholdPiastres: 50000000,
    followUpDays: 5,
    vatPercent: 14,
    defaultValidityDays: 30,
    libraryCostWarningDays: 90,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Sync route tab presets
  useEffect(() => {
    if (location.pathname.includes('/estimating/boq')) {
      setActiveTab('drafts');
    } else if (location.pathname.includes('/estimating/quotes')) {
      setActiveTab('sent');
    }
  }, [location.pathname]);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const qList = await estimatingRepo.getQuotes();
      const st = await estimatingRepo.getSettings();
      if (!isMountedRef.current) return;
      setQuotes(qList);
      setSettings(st);
    } catch (e) {
      console.error('Failed to load quotes:', e);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute stat metrics
  const stats = useMemo(() => {
    const openDrafts = quotes.filter((q) => q.status === 'draft' || q.status === 'in_review');

    const sentQuotes = quotes.filter((q) => q.status === 'sent');
    const sentCount = sentQuotes.length;
    const sentTotalValuePiastres = sentQuotes.reduce((acc, q) => {
      const totals = service.calculateTotals(q.items, q.discountPercent, q.applyVat, settings);
      return acc + totals.grandTotalPiastres;
    }, 0);

    const acceptedCount = quotes.filter((q) => q.status === 'accepted').length;
    const totalFinished = acceptedCount + quotes.filter((q) => q.status === 'rejected' || q.status === 'expired').length;
    const acceptanceRate = totalFinished > 0 ? Math.round((acceptedCount / totalFinished) * 100) : 100;

    // Expiring within 7 days
    const now = new Date();
    const expiringSoonCount = sentQuotes.filter((q) => {
      const validUntil = new Date(q.validUntil);
      const diffMs = validUntil.getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= 7;
    }).length;

    return {
      openDraftsCount: openDrafts.length,
      sentCount,
      sentTotalValuePiastres,
      acceptanceRate,
      expiringSoonCount,
    };
  }, [quotes, settings]);

  // Follow-up quotes (sent > N days without reply)
  const pendingFollowUp = useMemo(() => {
    return service.getQuotesNeedingFollowUp(quotes, settings.followUpDays);
  }, [quotes, settings]);

  // Tab Filtering
  const filteredQuotes = useMemo(() => {
    if (activeTab === 'drafts') {
      return quotes.filter((q) => q.status === 'draft');
    }
    if (activeTab === 'in_review') {
      return quotes.filter((q) => q.status === 'in_review' || q.status === 'approved_internal');
    }
    if (activeTab === 'sent') {
      return quotes.filter((q) => q.status === 'sent');
    }
    if (activeTab === 'accepted') {
      return quotes.filter((q) => q.status === 'accepted');
    }
    if (activeTab === 'rejected_expired') {
      return quotes.filter((q) => q.status === 'rejected' || q.status === 'expired' || q.status === 'superseded');
    }
    return quotes; // 'all'
  }, [quotes, activeTab]);

  // Tabs config with counts
  const tabs: ListPageTab[] = [
    { id: 'all', labelAr: 'الكل', labelEn: 'All', count: quotes.length },
    {
      id: 'drafts',
      labelAr: 'المسودات (المقايسات)',
      labelEn: 'Drafts (BOQs)',
      count: quotes.filter((q) => q.status === 'draft').length,
    },
    {
      id: 'in_review',
      labelAr: 'قيد الاعتماد الداخلي',
      labelEn: 'In Review',
      count: quotes.filter((q) => q.status === 'in_review' || q.status === 'approved_internal').length,
    },
    {
      id: 'sent',
      labelAr: 'عروض الأسعار المرسلة',
      labelEn: 'Sent Quotes',
      count: quotes.filter((q) => q.status === 'sent').length,
    },
    {
      id: 'accepted',
      labelAr: 'المقبولة / التعاقدات',
      labelEn: 'Accepted',
      count: quotes.filter((q) => q.status === 'accepted').length,
    },
    {
      id: 'rejected_expired',
      labelAr: 'المرفوضة والمنتهية',
      labelEn: 'Rejected / Expired',
      count: quotes.filter((q) => q.status === 'rejected' || q.status === 'expired' || q.status === 'superseded').length,
    },
  ];

  const handleDuplicate = async (q: QuoteDocument) => {
    try {
      const newQuote: QuoteDocument = {
        ...q,
        id: `qt-${Date.now()}`,
        number: `${q.number}-COPY`,
        version: 1,
        status: 'draft',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await estimatingRepo.saveQuote(newQuote);
      loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (q: QuoteDocument) => {
    if (confirm(language === 'ar' ? `هل أنت تأكد من حذف المسودة ${q.number}؟` : `Delete draft ${q.number}?`)) {
      await estimatingRepo.deleteQuote(q.id);
      loadData();
    }
  };

  const handleImportExcel = (items: any[]) => {
    // Navigate to new quote with prefilled items
    navigate('/estimating/new', { state: { prefilledItems: items } });
  };

  // DataTable columns
  const columns: ExtendedColumnDef<QuoteDocument>[] = [
    {
      id: 'number',
      header: language === 'ar' ? 'رقم العرض والإصدار' : 'Quote # & Version',
      cell: ({ row }: { row: any }) => {
        const q: QuoteDocument = row.original;
        return (
          <div className="flex items-center gap-1.5 font-numeric">
            <span className="font-bold text-text-primary hover:text-primary-action cursor-pointer" onClick={() => navigate(`/estimating/${q.id}`)}>
              {q.number}
            </span>
            <span className="px-1.5 py-0.2 rounded text-[10px] bg-page-bg border border-border text-text-muted font-bold">
              v{q.version}
            </span>
          </div>
        );
      },
    },
    {
      id: 'client_project',
      header: language === 'ar' ? 'العميل والمشروع' : 'Client & Project',
      cell: ({ row }: { row: any }) => {
        const q: QuoteDocument = row.original;
        return (
          <div>
            <p className="font-bold text-text-primary truncate max-w-[200px]">{q.clientName}</p>
            <p className="text-[11px] text-text-muted truncate max-w-[200px]">{q.projectName}</p>
          </div>
        );
      },
    },
    {
      id: 'dates',
      header: language === 'ar' ? 'الإصدار / الصلاحية' : 'Issue / Valid Until',
      cell: ({ row }: { row: any }) => {
        const q: QuoteDocument = row.original;
        const validUntil = new Date(q.validUntil);
        const now = new Date();
        const diffMs = validUntil.getTime() - now.getTime();
        const isExpiringSoon = diffMs > 0 && diffMs <= 7 * 24 * 60 * 60 * 1000 && q.status === 'sent';

        return (
          <div className="font-numeric text-xs">
            <p className="text-text-secondary">{q.issueDate}</p>
            <p className={isExpiringSoon ? 'text-danger-action font-bold flex items-center gap-1' : 'text-text-muted'}>
              {isExpiringSoon && <Clock className="w-3.5 h-3.5" />}
              <span>{q.validUntil}</span>
            </p>
          </div>
        );
      },
    },
    {
      id: 'value',
      header: language === 'ar' ? 'قيمة العرض للعميل' : 'Client Value',
      isNumeric: true,
      cell: ({ row }: { row: any }) => {
        const q: QuoteDocument = row.original;
        const totals = service.calculateTotals(q.items, q.discountPercent, q.applyVat, settings);
        return (
          <span className="font-numeric font-bold text-text-primary">
            {formatMoney(totals.grandTotalPiastres)}
          </span>
        );
      },
    },
    {
      id: 'margin',
      header: language === 'ar' ? 'الهامش % (خاص للإدارة)' : 'Margin %',
      permission: 'view_cost',
      cell: ({ row }: { row: any }) => {
        const q: QuoteDocument = row.original;
        const totals = service.calculateTotals(q.items, q.discountPercent, q.applyVat, settings);

        if (totals.marginPercent === null) {
          return <span className="text-text-muted text-[11px] italic">غير محدد</span>;
        }

        const isLow = totals.marginPercent < settings.minMarginPercent;
        return (
          <span
            className={`inline-block px-2 py-0.5 rounded text-[11px] font-numeric font-bold ${
              isLow ? 'bg-danger-soft text-danger-action' : 'bg-success-soft text-success-700'
            }`}
          >
            <BidiNumber value={totals.marginPercent} unit="%" />
          </span>
        );
      },
    },
    {
      id: 'status',
      header: language === 'ar' ? 'الحالة' : 'Status',
      cell: ({ row }: { row: any }) => {
        const q: QuoteDocument = row.original;
        const totals = service.calculateTotals(q.items, q.discountPercent, q.applyVat, settings);

        let badgeClass = 'bg-slate-100 text-slate-700 border-slate-300';
        let label: string = q.status;

        switch (q.status) {
          case 'draft':
            badgeClass = 'bg-secondary-soft text-text-secondary border-border-subtle';
            label = language === 'ar' ? 'مسودة مقايسة' : 'Draft';
            break;
          case 'in_review':
            badgeClass = totals.needsOwnerApproval
              ? 'bg-amber-100 text-amber-800 border-amber-300'
              : 'bg-info-soft text-info-action border-info-200';
            label = totals.needsOwnerApproval
              ? language === 'ar'
                ? 'يتطلب موافقة المالك'
                : 'Needs Owner Approval'
              : language === 'ar'
              ? 'قيد مراجعة المباشر'
              : 'In Review';
            break;
          case 'approved_internal':
            badgeClass = 'bg-primary-soft text-primary-action border-primary-200';
            label = language === 'ar' ? 'معتمد داخلياً' : 'Approved Internal';
            break;
          case 'sent':
            badgeClass = 'bg-blue-50 text-blue-700 border-blue-200';
            label = language === 'ar' ? 'مرسل للعميل' : 'Sent to Client';
            break;
          case 'accepted':
            badgeClass = 'bg-success-soft text-success-700 border-success-200';
            label = language === 'ar' ? 'مقبول / متعاقد' : 'Accepted';
            break;
          case 'rejected':
            badgeClass = 'bg-danger-soft text-danger-action border-danger-200';
            label = language === 'ar' ? 'مرفوض' : 'Rejected';
            break;
          case 'expired':
            badgeClass = 'bg-gray-100 text-gray-500 border-gray-300';
            label = language === 'ar' ? 'منتهي الصلاحية' : 'Expired';
            break;
          case 'superseded':
            badgeClass = 'bg-gray-100 text-gray-400 border-gray-200 italic';
            label = language === 'ar' ? 'مستبدل (إصدار سابق)' : 'Superseded';
            break;
        }

        return (
          <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${badgeClass}`}>
            {label}
          </span>
        );
      },
    },
    {
      id: 'owner',
      header: language === 'ar' ? 'مسؤول العرض' : 'Owner',
      cell: ({ row }: { row: any }) => (
        <span className="text-text-secondary text-xs">{row.original.ownerName}</span>
      ),
    },
  ];

  // Site engineer has NO access to estimating section per core specification!
  if (activeRole === 'site_engineer') {
    return (
      <PermissionGate permission="estimating_access" showNotice>
        <div className="p-8 text-center space-y-3 font-sans">
          <Calculator className="w-12 h-12 text-text-muted mx-auto" />
          <h2 className="text-base font-bold text-text-primary">
            {language === 'ar' ? 'قسم المقايسات وعروض الأسعار غير متاح لمهندس الموقع' : 'Estimating section restricted for Site Engineer'}
          </h2>
          <p className="text-xs text-text-muted max-w-md mx-auto">
            {language === 'ar'
              ? 'تتطلب هذه الشاشة صلاحيات المالك، مدير المشاريع، أو مسؤول المبيعات. يرجى التبديل من شريط التحكم العلوي للمعاينة.'
              : 'This module requires Owner, Project Manager, or Sales role.'}
          </p>
        </div>
      </PermissionGate>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      <ListPageTemplate
        title={language === 'ar' ? 'المقايسات وعروض الأسعار' : 'Estimating & Pricing'}
        description={
          language === 'ar'
            ? 'إدارة المقايسات التقديرية وعروض الأسعار، مراجعة هامش الربح، والتحكم بدورة الاعتماد والتعاقدات'
            : 'Manage BOQs, quotations, margin analysis, and approval lifecycle'
        }
        breadcrumbItems={[
          { label: language === 'ar' ? 'المبيعات والتعاقد' : 'Sales & Contracts' },
          { label: language === 'ar' ? 'المقايسات وعروض الأسعار' : 'Estimating & Pricing' },
        ]}
        primaryAction={{
          label: language === 'ar' ? 'مقايسة جديدة' : 'New Quote',
          icon: <Plus className="w-4 h-4" weight="bold" />,
          onClick: () => navigate('/estimating/new'),
        }}
        onExport={() => alert(language === 'ar' ? 'تم تصدير كشف المقايسات وعروض الأسعار كملف Excel بنجاح' : 'Exported quotes list')}
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        statCards={
          <>
            <StatCard
              label={language === 'ar' ? 'المسودات وقيد المراجعة' : 'Open Drafts'}
              value={stats.openDraftsCount}
              subtitle={language === 'ar' ? 'مقايسات جاري إعدادها' : 'In preparation'}
              icon={Calculator}
              variant="primary"
            />
            <StatCard
              label={language === 'ar' ? 'عروض أسعار بانتظار الرد' : 'Sent Awaiting Reply'}
              value={stats.sentCount}
              subtitle={formatMoney(stats.sentTotalValuePiastres)}
              icon={PaperPlaneTilt}
              variant="info"
            />
            <StatCard
              label={language === 'ar' ? 'نسبة القبول هذا الشهر' : 'Acceptance Rate'}
              value={`${stats.acceptanceRate}%`}
              subtitle={language === 'ar' ? 'من إجمالي العروض المقدمة' : 'Of total quotes'}
              icon={CheckCircle}
              variant="success"
            />
            <StatCard
              label={language === 'ar' ? 'تنتهي خلال 7 أيام' : 'Expiring in 7 days'}
              value={stats.expiringSoonCount}
              subtitle={language === 'ar' ? 'تتطلب متابعة سريعة' : 'Requires quick action'}
              icon={Clock}
              variant={stats.expiringSoonCount > 0 ? 'warning' : 'primary'}
            />
          </>
        }
      >
        <div className="space-y-4">
          {/* Header Action Toolbar with Split Menu & Settings */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-card-bg border border-border rounded-[8px] p-3 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-text-primary">
                {language === 'ar' ? 'خيارات الإنشاء السريع:' : 'Quick Actions:'}
              </span>
              <button
                type="button"
                onClick={() => navigate('/estimating/new')}
                className="h-8 px-3 rounded-[4px] bg-primary-soft text-primary-action hover:bg-primary-100 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" weight="bold" />
                <span>{language === 'ar' ? 'من الصفر' : 'From Scratch'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsExcelModalOpen(true)}
                className="h-8 px-3 rounded-[4px] border border-border bg-card-bg text-text-secondary hover:text-text-primary hover:bg-page-bg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ClipboardText className="w-3.5 h-3.5 text-info-action" />
                <span>{language === 'ar' ? 'استيراد من Excel' : 'Import Excel'}</span>
              </button>

              <div className="relative group">
                <button
                  type="button"
                  disabled
                  className="h-8 px-3 rounded-[4px] border border-border bg-page-bg text-text-muted text-xs font-semibold flex items-center gap-1 opacity-60 cursor-not-allowed"
                  title={language === 'ar' ? 'قريباً في التحديث القادم' : 'Coming soon'}
                >
                  <FolderSimple className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'من قالب جاهز (غير مفعّل)' : 'From Template (disabled)'}</span>
                </button>
              </div>
            </div>

            {/* Owner Settings Trigger */}
            {activeRole === 'owner' && (
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="h-8 px-3 rounded-[4px] border border-border bg-card-bg text-text-secondary hover:text-text-primary hover:bg-page-bg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Gear className="w-3.5 h-3.5 text-primary-action" />
                <span>{language === 'ar' ? 'إعدادات المقايسات' : 'Settings'}</span>
              </button>
            )}
          </div>

          {/* Follow Up Card */}
          <FollowUpNotificationBanner
            pendingQuotes={pendingFollowUp}
            onSelectQuote={(id) => navigate(`/estimating/${id}`)}
          />

          {/* Data Table */}
          <DataTable
            data={filteredQuotes}
            columns={columns}
            isLoading={isLoading}
            onRowView={(q) => navigate(`/estimating/${q.id}`)}
            onRowEdit={(q) => navigate(`/estimating/${q.id}`)}
            onRowDelete={(q) => handleDelete(q)}
            emptyTitleAr="لا توجد مقايسات أو عروض أسعار"
            emptyTitleEn="No quotes found"
            searchPlaceholderAr="البحث برقم العرض أو اسم العميل أو المشروع..."
          />
        </div>
      </ListPageTemplate>

      {/* Modals */}
      <PasteExcelModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        onImportItems={handleImportExcel}
      />

      <EstimatingSettingsDialog
        isOpen={isSettingsOpen}
        settings={settings}
        onClose={() => setIsSettingsOpen(false)}
        onSave={async (st) => {
          await estimatingRepo.saveSettings(st);
          setSettings(st);
        }}
      />
    </div>
  );
}
