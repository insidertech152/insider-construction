import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  FileText,
  PaperPlaneTilt,
  CheckCircle,
  Clock,
  WarningCircle,
  Eye,
  PencilSimple,
  Copy,
  Trash,
  FileXls,
  DownloadSimple,
  MagnifyingGlass,
  ArrowsClockwise,
  Lock,
  CaretDown,
  ShieldWarning,
  BookOpen,
} from '@phosphor-icons/react';
import { AppShell } from '@/src/components/shell/AppShell';
import { PageHeader } from '@/src/components/ui/page-header';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Input } from '@/src/components/ui/input';
import { Select } from '@/src/components/ui/select';
import { BidiNumber } from '@/src/components/ui/bidi-number';
import { ModalDialog, ConfirmDialog } from '@/src/components/patterns/Dialogs';
import { StatCard } from '@/src/components/patterns/StatCard';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/src/components/ui/dropdown-menu';
import { useTranslation } from '@/src/i18n/context';
import { useRole } from '@/src/context/RoleContext';
import { useToast } from '@/src/components/ui/toast';
import {
  Quote,
  QuoteMetrics,
  Party,
  formatPiastres,
  hasViewCost,
  estimatingService,
  parseExcelPaste,
  PasteParseResult,
  isQuoteExpired,
  isQuoteExpiringSoon,
} from '@/src/features/estimating';

export function EstimatingListPage() {
  const { isRTL } = useTranslation();
  const { activeRole } = useRole();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Tab filter from URL or state
  const currentTab = searchParams.get('tab') || 'all';

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [clientFilter, setClientFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [onlyNeedsFollowUp, setOnlyNeedsFollowUp] = useState(false);
  const [onlyExpiringSoon, setOnlyExpiringSoon] = useState(false);

  // Data state
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [metrics, setMetrics] = useState<QuoteMetrics>({
    openDraftsCount: 0,
    sentAwaitingReplyCount: 0,
    sentAwaitingReplyValuePiastres: 0,
    acceptanceRatePercent: 0,
    expiringIn7DaysCount: 0,
    needsFollowUpCount: 0,
  });
  const [parties, setParties] = useState<Party[]>([]);

  // Modals state
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [excelRawText, setExcelRawText] = useState('');
  const [excelClientPartyId, setExcelClientPartyId] = useState('');
  const [excelProjectName, setExcelProjectName] = useState('');
  const [parsedExcelResult, setParsedExcelResult] = useState<PasteParseResult | null>(null);

  // Delete & New Version dialogs
  const [quoteToDelete, setQuoteToDelete] = useState<Quote | null>(null);
  const [quoteToVersion, setQuoteToVersion] = useState<Quote | null>(null);

  const canSeeCost = hasViewCost(activeRole);
  const isSiteEngineer = activeRole === 'site_engineer';

  // Load quotes and metrics
  const refreshData = () => {
    try {
      const allQuotes = estimatingService.getQuotes(undefined, activeRole);
      setQuotes(allQuotes);
      setMetrics(estimatingService.getMetrics());
      setParties(estimatingService.getParties());
    } catch {
      addToast({ title: 'خطأ', description: 'فشل تحميل بيانات المقايسات', color: 'danger' });
    }
  };

  useEffect(() => {
    refreshData();
  }, [activeRole]);

  // Tab Counts
  const tabCounts = useMemo(() => {
    const rawAll = quotes;
    return {
      all: rawAll.length,
      drafts: rawAll.filter((q) => q.status === 'draft').length,
      in_review: rawAll.filter((q) => q.status === 'in_review').length,
      sent: rawAll.filter((q) => q.status === 'sent').length,
      accepted: rawAll.filter((q) => q.status === 'accepted').length,
      rejected_expired: rawAll.filter(
        (q) => q.status === 'rejected' || q.status === 'expired' || q.status === 'superseded'
      ).length,
    };
  }, [quotes]);

  // Filtered Quotes
  const filteredQuotes = useMemo(() => {
    let result = [...quotes];

    // Tab filter
    if (currentTab === 'drafts') {
      result = result.filter((q) => q.status === 'draft');
    } else if (currentTab === 'in_review') {
      result = result.filter((q) => q.status === 'in_review');
    } else if (currentTab === 'sent') {
      result = result.filter((q) => q.status === 'sent');
    } else if (currentTab === 'accepted') {
      result = result.filter((q) => q.status === 'accepted');
    } else if (currentTab === 'rejected_expired') {
      result = result.filter(
        (q) => q.status === 'rejected' || q.status === 'expired' || q.status === 'superseded'
      );
    }

    // Client filter
    if (clientFilter !== 'all') {
      result = result.filter((q) => q.clientPartyId === clientFilter);
    }

    // Status filter dropdown
    if (statusFilter !== 'all') {
      result = result.filter((q) => q.status === statusFilter);
    }

    // Quick filters
    if (onlyNeedsFollowUp) {
      result = result.filter((q) => {
        const sentLog = q.auditLogs.find((l) => l.action === 'send');
        if (q.status !== 'sent') return false;
        const baseDate = sentLog ? new Date(sentLog.timestamp) : new Date(q.issueDate);
        const diffDays = Math.floor((Date.now() - baseDate.getTime()) / (1000 * 60 * 60 * 24));
        return diffDays >= 5;
      });
    }

    if (onlyExpiringSoon) {
      result = result.filter((q) => isQuoteExpiringSoon(q, 7));
    }

    // Search query
    if (searchQuery.trim().length > 0) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.number.toLowerCase().includes(q) ||
          item.clientName.toLowerCase().includes(q) ||
          item.projectName.toLowerCase().includes(q) ||
          item.siteLocation.toLowerCase().includes(q)
      );
    }

    return result;
  }, [quotes, currentTab, clientFilter, statusFilter, onlyNeedsFollowUp, onlyExpiringSoon, searchQuery]);

  // Handle live Excel parsing
  const handleExcelPasteChange = (text: string) => {
    setExcelRawText(text);
    if (!text.trim()) {
      setParsedExcelResult(null);
      return;
    }
    const result = parseExcelPaste(text);
    setParsedExcelResult(result);
  };

  // Submit Excel Import to create new draft
  const handleConfirmExcelImport = () => {
    if (!excelClientPartyId || !excelProjectName.trim()) {
      addToast({ title: 'تنبيه', description: 'يرجى اختيار العميل وكتابة اسم المشروع', color: 'warning' });
      return;
    }
    if (!parsedExcelResult || parsedExcelResult.validItems.length === 0) {
      addToast({ title: 'تنبيه', description: 'لا توجد بنود صالحة للاستيراد', color: 'warning' });
      return;
    }
    if (parsedExcelResult.invalidRows.length > 0) {
      addToast({
        title: 'صفوف ناقصة',
        description: 'يرجى تصحيح الصفوف غير المكتملة أولاً',
        color: 'danger',
      });
      return;
    }

    const selectedParty = parties.find((p) => p.id === excelClientPartyId);

    const createResult = estimatingService.saveDraft(
      {
        clientPartyId: excelClientPartyId,
        clientName: selectedParty?.name || 'عميل',
        projectName: excelProjectName.trim(),
        siteLocation: selectedParty?.address || '',
        items: parsedExcelResult.validItems as any,
      },
      activeRole,
      'المستخدم'
    );

    if (createResult.success && createResult.quote) {
      addToast({
        title: 'تم الاستيراد بنجاح',
        description: `تم إنشاء المسودة (${createResult.quote.number} · v1) بنجاح`,
        color: 'success',
      });
      setIsExcelModalOpen(false);
      setExcelRawText('');
      setExcelProjectName('');
      setParsedExcelResult(null);
      refreshData();
      navigate(`/estimating/${createResult.quote.id}`);
    } else {
      addToast({ title: 'خطأ', description: createResult.error || 'فشل إنشاء المقايسة', color: 'danger' });
    }
  };

  // Handle version creation
  const handleConfirmCreateVersion = () => {
    if (!quoteToVersion) return;
    const res = estimatingService.createNewVersion(quoteToVersion.id, activeRole, 'المستخدم');
    if (res.success && res.newQuote) {
      addToast({
        title: 'تم إنشاء نسخة جديدة',
        description: `تم توليد النسخة (${res.newQuote.number} · v${res.newQuote.version}) كمسودة قابلة للتعديل`,
        color: 'success',
      });
      setQuoteToVersion(null);
      refreshData();
      navigate(`/estimating/${res.newQuote.id}`);
    } else {
      addToast({ title: 'خطأ', description: res.error || 'فشل إنشاء النسخة الجديدة', color: 'danger' });
      setQuoteToVersion(null);
    }
  };

  // Handle draft deletion
  const handleConfirmDelete = () => {
    if (!quoteToDelete) return;
    const res = estimatingService.deleteDraft(quoteToDelete.id, activeRole);
    if (res.success) {
      addToast({ title: 'تم الحذف', description: 'تم حذف المسودة بنجاح', color: 'success' });
      setQuoteToDelete(null);
      refreshData();
    } else {
      addToast({ title: 'تعذر الحذف', description: res.error || 'لا يمكن حذف هذه المقايسة', color: 'danger' });
      setQuoteToDelete(null);
    }
  };

  // Status badge styling helper
  const renderStatusBadge = (quote: Quote) => {
    // If sales role and needs owner approval in review
    if (activeRole === 'sales' && quote.status === 'in_review' && quote.needsOwnerApproval) {
      return (
        <Badge variant="soft" color="warning" size="sm" className="whitespace-nowrap font-medium">
          يحتاج موافقة المالك
        </Badge>
      );
    }

    switch (quote.status) {
      case 'draft':
        return (
          <Badge variant="soft" color="secondary" size="sm" className="whitespace-nowrap font-medium">
            مسودة
          </Badge>
        );
      case 'in_review':
        return (
          <Badge variant="soft" color="info" size="sm" className="whitespace-nowrap font-medium">
            قيد المراجعة
          </Badge>
        );
      case 'approved_internal':
        return (
          <Badge variant="soft" color="primary" size="sm" className="whitespace-nowrap font-medium">
            معتمدة داخلياً
          </Badge>
        );
      case 'sent':
        return (
          <Badge variant="soft" color="warning" size="sm" className="whitespace-nowrap font-medium">
            مُرسلة ومجمدة
          </Badge>
        );
      case 'accepted':
        return (
          <Badge variant="soft" color="success" size="sm" className="whitespace-nowrap font-medium">
            مقبولة
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="soft" color="danger" size="sm" className="whitespace-nowrap font-medium">
            مرفوضة
          </Badge>
        );
      case 'expired':
        return (
          <Badge variant="soft" color="danger" size="sm" className="whitespace-nowrap font-medium opacity-85">
            منتهية الصلاحية
          </Badge>
        );
      case 'superseded':
        return (
          <Badge variant="soft" color="secondary" size="sm" className="whitespace-nowrap font-medium text-text-muted">
            مستبدلة
          </Badge>
        );
      default:
        return null;
    }
  };

  // If role is site_engineer, show restricted permission empty state
  if (isSiteEngineer) {
    return (
      <AppShell currentRoute="/estimating">
        <PageHeader
          title="المقايسات وعروض الأسعار"
          breadcrumbs={[
            { label: 'الرئيسية', href: '/shell-demo' },
            { label: 'المقايسات وعروض الأسعار' },
          ]}
        />
        <div className="bg-card-bg border border-border rounded-lg p-12 text-center max-w-2xl mx-auto mt-8">
          <div className="w-14 h-14 rounded-full bg-warning-soft text-warning-700 flex items-center justify-center mx-auto mb-4">
            <ShieldWarning size={32} />
          </div>
          <h2 className="text-lg font-bold text-text-primary mb-2">لا توجد صلاحية لدور مهندس الموقع</h2>
          <p className="text-sm text-text-secondary leading-relaxed mb-6">
            قسم التقدير والتسعير مخصص للإدارة والمكتب الفني والمبيعات. مهندس الموقع مصرح له بمتابعة شاشات التنفيذ
            الميداني، نسب الإنجاز، والمشاريع، وأوامر التغيير العاجلة من الموبايل.
          </p>
          <div className="text-xs text-text-muted">
            يمكنك استخدام مبدل الأدوار في الركن السفلي للتبديل إلى دور (المالك، مدير المشاريع، أو المبيعات) لمعاينة شاشات التقدير.
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell currentRoute="/estimating">
      {/* 1. Header with Split Create Button & Export */}
      <PageHeader
        title="المقايسات وعروض الأسعار"
        subtitle="المستند الموحد لإدارة المقايسات الداخلية وعروض أسعار العملاء مع التحكم في الهامش والاعتماد"
        breadcrumbs={[
          { label: 'الرئيسية', href: '/shell-demo' },
          { label: 'التقدير والتسعير' },
          { label: 'المقايسات وعروض الأسعار' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            {/* Split Button for New Quote */}
            <div className="inline-flex rounded-md shadow-sm">
              <Button
                variant="solid"
                color="primary"
                onClick={() => navigate('/estimating/new')}
                className="rounded-e-none"
              >
                <Plus size={16} className="me-1.5" />
                مقايسة جديدة
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="solid"
                    color="primary"
                    size="md"
                    className="rounded-s-none px-2 border-s border-white/20"
                    aria-label="خيارات إضافية للمقايسة"
                  >
                    <CaretDown size={14} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem onClick={() => navigate('/estimating/new')}>
                    <FileText size={16} className="me-2 text-primary" />
                    إنشاء من الصفر
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setIsExcelModalOpen(true)}>
                    <FileXls size={16} className="me-2 text-success" />
                    استيراد ولصق من Excel
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled className="opacity-50 cursor-not-allowed">
                    <span className="flex items-center justify-between w-full">
                      <span>من باقة / قالب جاهز</span>
                      <Badge variant="soft" color="secondary" size="sm" className="text-[10px] py-0">
                        قريباً
                      </Badge>
                    </span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <Button
              variant="outline"
              color="secondary"
              onClick={() => navigate('/estimating/library')}
            >
              <BookOpen size={16} className="me-1.5 text-primary" />
              مكتبة البنود
            </Button>

            <Button
              variant="outline"
              color="secondary"
              onClick={() => {
                addToast({
                  title: 'تصدير البيانات',
                  description: `جاري تجهيز وتصدير (${filteredQuotes.length}) مقايسة بصيغة CSV...`,
                  color: 'info',
                });
              }}
            >
              <DownloadSimple size={16} className="me-1.5" />
              تصدير
            </Button>
          </div>
        }
      />

      {/* 2. Top 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatCard
          label="مسودات مفتوحة"
          value={metrics.openDraftsCount}
          icon={FileText}
          variant="info"
          subtitle="مقايسات قيد التجهيز الداخلي"
        />
        <StatCard
          label="مُرسلة بانتظار الرد"
          value={metrics.sentAwaitingReplyCount}
          icon={PaperPlaneTilt}
          variant="primary"
          subtitle={`بقيمة: ${formatPiastres(metrics.sentAwaitingReplyValuePiastres, { includeCurrency: true })}`}
        />
        <StatCard
          label="معدل القبول هذا الشهر"
          value={`${metrics.acceptanceRatePercent}%`}
          icon={CheckCircle}
          variant="success"
          delta={{ value: '4.2%', isPositive: true, period: 'مقارنة بالشهر الماضي' }}
        />
        <StatCard
          label="تنتهي خلال 7 أيام"
          value={metrics.expiringIn7DaysCount}
          icon={Clock}
          variant="warning"
          subtitle="عروض تحتاج تأكيد أو تمديد صلاحية"
        />
      </div>

      {/* 3. Follow-Up Alert Banner (Quotes sent >= 5 days with no reply) */}
      {metrics.needsFollowUpCount > 0 && (
        <div className="bg-warning-soft border border-warning/30 rounded-lg p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-text-primary">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-warning/20 text-warning-700 flex items-center justify-center shrink-0">
              <Clock size={22} />
            </div>
            <div>
              <div className="text-sm font-bold flex items-center gap-2">
                <span>عروض أسعار بانتظار المتابعة</span>
                <Badge variant="soft" color="warning" size="sm">
                  {metrics.needsFollowUpCount} عرض
                </Badge>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                عروض أسعار مُرسلة مر عليها 5 أيام دون رد من العميل. يُنصح بمتابعة العميل هاتفياً وتحديث حالة العرض.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant={onlyNeedsFollowUp ? 'solid' : 'outline'}
              color="warning"
              size="sm"
              onClick={() => {
                setOnlyNeedsFollowUp((prev) => !prev);
                setOnlyExpiringSoon(false);
              }}
            >
              {onlyNeedsFollowUp ? 'إلغاء فلتر المتابعة' : 'عرض عروض المتابعة فقط'}
            </Button>
          </div>
        </div>
      )}

      {/* 4. Tabs with Counter Badges */}
      <div className="border-b border-border mb-6 overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-2 pb-px min-w-max">
          <button
            onClick={() => setSearchParams({ tab: 'all' })}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              currentTab === 'all'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <span>الكل</span>
            <Badge variant="soft" color={currentTab === 'all' ? 'primary' : 'secondary'} size="sm">
              {tabCounts.all}
            </Badge>
          </button>

          <button
            onClick={() => setSearchParams({ tab: 'drafts' })}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              currentTab === 'drafts'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <span>مسودات</span>
            <Badge variant="soft" color={currentTab === 'drafts' ? 'primary' : 'secondary'} size="sm">
              {tabCounts.drafts}
            </Badge>
          </button>

          <button
            onClick={() => setSearchParams({ tab: 'in_review' })}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              currentTab === 'in_review'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <span>قيد المراجعة</span>
            <Badge variant="soft" color={currentTab === 'in_review' ? 'info' : 'secondary'} size="sm">
              {tabCounts.in_review}
            </Badge>
          </button>

          <button
            onClick={() => setSearchParams({ tab: 'sent' })}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              currentTab === 'sent'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <span>مُرسلة (مجمدة)</span>
            <Badge variant="soft" color={currentTab === 'sent' ? 'warning' : 'secondary'} size="sm">
              {tabCounts.sent}
            </Badge>
          </button>

          <button
            onClick={() => setSearchParams({ tab: 'accepted' })}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              currentTab === 'accepted'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <span>مقبولة</span>
            <Badge variant="soft" color={currentTab === 'accepted' ? 'success' : 'secondary'} size="sm">
              {tabCounts.accepted}
            </Badge>
          </button>

          <button
            onClick={() => setSearchParams({ tab: 'rejected_expired' })}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              currentTab === 'rejected_expired'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <span>مرفوضة / منتهية / مستبدلة</span>
            <Badge variant="soft" color="secondary" size="sm">
              {tabCounts.rejected_expired}
            </Badge>
          </button>
        </div>
      </div>

      {/* 5. Toolbar Filters & Search */}
      <div className="bg-card-bg border border-border rounded-lg p-4 mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <MagnifyingGlass size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالرقم (QT-...)، العميل، المشروع، أو الموقع..."
            className="ps-9 h-9 text-xs sm:text-sm"
          />
        </div>

        {/* Filter dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Client Filter */}
          <div className="w-44">
            <Select
              value={clientFilter}
              onValueChange={setClientFilter}
              className="h-9 text-xs"
            >
              <option value="all">كل العملاء</option>
              {parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>

          {/* Quick status filter */}
          <div className="w-36">
            <Select
              value={statusFilter}
              onValueChange={setStatusFilter}
              className="h-9 text-xs"
            >
              <option value="all">كل الحالات</option>
              <option value="draft">مسودة</option>
              <option value="in_review">قيد المراجعة</option>
              <option value="approved_internal">معتمدة</option>
              <option value="sent">مُرسلة</option>
              <option value="accepted">مقبولة</option>
              <option value="rejected">مرفوضة</option>
              <option value="expired">منتهية</option>
              <option value="superseded">مستبدلة</option>
            </Select>
          </div>

          {/* Reset button */}
          {(searchQuery || clientFilter !== 'all' || statusFilter !== 'all' || onlyNeedsFollowUp || onlyExpiringSoon) && (
            <Button
              variant="outline"
              color="secondary"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setClientFilter('all');
                setStatusFilter('all');
                setOnlyNeedsFollowUp(false);
                setOnlyExpiringSoon(false);
              }}
              className="h-9 text-xs text-text-muted hover:text-text-primary"
            >
              <ArrowsClockwise size={14} className="me-1" />
              إعادة ضبط
            </Button>
          )}
        </div>
      </div>

      {/* 6. Quotes DataTable */}
      <div className="bg-card-bg border border-border rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-muted/40 border-b border-border text-text-secondary h-11 font-bold">
                <th className="px-4 py-2 text-start whitespace-nowrap min-w-[150px]">الرقم والنسخة</th>
                <th className="px-4 py-2 text-start whitespace-nowrap min-w-[220px]">العميل والمشروع</th>
                <th className="px-4 py-2 text-start whitespace-nowrap min-w-[160px]">التاريخ والصلاحية</th>
                <th className="px-4 py-2 text-end whitespace-nowrap min-w-[140px]">القيمة الإجمالية</th>
                {canSeeCost && (
                  <th className="px-4 py-2 text-center whitespace-nowrap min-w-[120px] bg-primary/5 text-primary-700">
                    <span className="flex items-center justify-center gap-1">
                      <Lock size={12} />
                      الهامش %
                    </span>
                  </th>
                )}
                <th className="px-4 py-2 text-center whitespace-nowrap min-w-[130px]">الحالة</th>
                <th className="px-4 py-2 text-start whitespace-nowrap min-w-[110px]">المسؤول</th>
                <th className="px-4 py-2 text-center whitespace-nowrap min-w-[130px]">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredQuotes.length === 0 ? (
                <tr>
                  <td colSpan={canSeeCost ? 8 : 7} className="px-4 py-12 text-center text-text-muted">
                    <FileText size={36} className="mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-medium">لا توجد مقايسات مطابقة لمعايير البحث الحالية</p>
                    <p className="text-xs text-text-muted mt-1">
                      يمكنك إنشاء مقايسة جديدة أو تغيير الفلاتر المحددة أعلاه.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredQuotes.map((quote) => {
                  const isExpired = isQuoteExpired(quote);
                  const isExpiring = isQuoteExpiringSoon(quote, 7);

                  return (
                    <tr
                      key={quote.id}
                      className="hover:bg-muted/20 transition-colors h-14"
                    >
                      {/* 1. Code & Version */}
                      <td className="px-4 py-2 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-bold text-text-primary">
                          <BidiNumber value={quote.number} />
                          <span className="text-text-muted font-normal">·</span>
                          <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-text-secondary font-mono">
                            v{quote.version}
                          </span>
                        </div>
                        {quote.parentQuoteId && (
                          <div className="text-[11px] text-text-muted mt-0.5">
                            نسخة معدلة من سابقة
                          </div>
                        )}
                      </td>

                      {/* 2. Client & Project */}
                      <td className="px-4 py-2">
                        <div className="font-medium text-text-primary truncate max-w-[240px]">
                          {quote.clientName}
                        </div>
                        <div className="text-xs text-text-muted truncate max-w-[240px]">
                          {quote.projectName} {quote.siteLocation && `— ${quote.siteLocation}`}
                        </div>
                      </td>

                      {/* 3. Issue Date & Validity */}
                      <td className="px-4 py-2 whitespace-nowrap">
                        <div className="text-text-secondary text-xs">
                          {quote.issueDate}
                        </div>
                        <div className="text-xs mt-0.5 flex items-center gap-1">
                          <span className="text-text-muted">حتى:</span>
                          <span
                            className={
                              isExpired
                                ? 'text-danger font-semibold'
                                : isExpiring
                                ? 'text-warning font-semibold'
                                : 'text-text-secondary'
                            }
                          >
                            {quote.validUntil}
                          </span>
                        </div>
                      </td>

                      {/* 4. Grand Total */}
                      <td className="px-4 py-2 text-end whitespace-nowrap font-bold text-text-primary tabular-nums">
                        {formatPiastres(quote.grandTotalPiastres, { includeCurrency: true })}
                        {quote.optionalTotalPiastres > 0 && (
                          <div className="text-[10px] text-text-muted font-normal">
                            + {formatPiastres(quote.optionalTotalPiastres)} اختياري
                          </div>
                        )}
                      </td>

                      {/* 5. Margin % (ONLY IF VIEW_COST PERMISSION) */}
                      {canSeeCost && (
                        <td className="px-4 py-2 text-center whitespace-nowrap bg-primary/5">
                          {quote.hasUnknownCostItems ? (
                            <span className="text-[11px] text-warning-700 font-medium">غير معروف</span>
                          ) : typeof quote.marginPercent === 'number' ? (
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-xs font-bold tabular-nums ${
                                quote.marginPercent >= 20
                                  ? 'bg-success-soft text-success-800'
                                  : quote.marginPercent >= 15
                                  ? 'bg-info-soft text-info-800'
                                  : 'bg-warning-soft text-warning-800'
                              }`}
                            >
                              <BidiNumber value={`${quote.marginPercent}%`} />
                            </span>
                          ) : (
                            <span className="text-text-muted">—</span>
                          )}
                        </td>
                      )}

                      {/* 6. Status Badge */}
                      <td className="px-4 py-2 text-center whitespace-nowrap">
                        {renderStatusBadge(quote)}
                      </td>

                      {/* 7. Owner / Creator */}
                      <td className="px-4 py-2 whitespace-nowrap text-xs text-text-secondary">
                        {quote.createdByRole === 'sales'
                          ? 'المبيعات'
                          : quote.createdByRole === 'project_manager'
                          ? 'مدير المشاريع'
                          : 'المالك'}
                      </td>

                      {/* 8. Actions */}
                      <td className="px-4 py-2 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1 text-text-muted">
                          {/* View Client Face */}
                          <button
                            onClick={() => navigate(`/estimating/${quote.id}/client-view`)}
                            className="p-1.5 hover:text-primary hover:bg-muted rounded transition-colors"
                            title="معاينة وجه العميل والطباعة"
                          >
                            <Eye size={16} />
                          </button>

                          {/* Edit Quote */}
                          <button
                            onClick={() => navigate(`/estimating/${quote.id}`)}
                            className="p-1.5 hover:text-primary hover:bg-muted rounded transition-colors"
                            title={quote.status === 'draft' ? 'تعديل المقايسة' : 'عرض التفاصيل والاعتمادات'}
                          >
                            <PencilSimple size={16} />
                          </button>

                          {/* New Version (v2) if quote is sent/accepted/rejected */}
                          {['sent', 'accepted', 'rejected', 'expired'].includes(quote.status) && (
                            <button
                              onClick={() => setQuoteToVersion(quote)}
                              className="p-1.5 hover:text-info hover:bg-muted rounded transition-colors"
                              title="إنشاء نسخة جديدة (v2)"
                            >
                              <Copy size={16} />
                            </button>
                          )}

                          {/* Delete if draft */}
                          {quote.status === 'draft' && (
                            <button
                              onClick={() => setQuoteToDelete(quote)}
                              className="p-1.5 hover:text-danger hover:bg-muted rounded transition-colors"
                              title="حذف المسودة"
                            >
                              <Trash size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7. Modal: Excel Import & TSV Paste */}
      <ModalDialog
        open={isExcelModalOpen}
        onOpenChange={setIsExcelModalOpen}
        title="استيراد ولصق بنود من Excel"
        description="انسخ صفوف جدول الكميات من ملف Excel والصقها هنا ليتم توزيعها والتحقق منها فوراً"
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-2.5 w-full">
            <Button variant="outline" color="secondary" onClick={() => setIsExcelModalOpen(false)}>
              إلغاء
            </Button>
            <Button
              variant="solid"
              color="primary"
              onClick={handleConfirmExcelImport}
              disabled={
                !excelClientPartyId ||
                !excelProjectName.trim() ||
                !parsedExcelResult ||
                parsedExcelResult.validItems.length === 0 ||
                parsedExcelResult.invalidRows.length > 0
              }
            >
              إنشاء المقايسة كمسودة ({parsedExcelResult?.validItems.length || 0} بند)
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-text-primary mb-1">
                العميل <span className="text-danger">*</span>
              </label>
              <Select
                value={excelClientPartyId}
                onValueChange={setExcelClientPartyId}
                className="h-9 text-xs"
              >
                <option value="">اختر العميل...</option>
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-bold text-text-primary mb-1">
                اسم المشروع <span className="text-danger">*</span>
              </label>
              <Input
                value={excelProjectName}
                onChange={(e) => setExcelProjectName(e.target.value)}
                placeholder="مثال: تشطيب فيلا الياسمين"
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-text-primary">
                الصق محتوى الأعمدة هنا (Ctrl+V)
              </label>
              <span className="text-[11px] text-text-muted">
                الترتيب: الاسم | الوصف | نوع العمل | الوحدة | الكمية | سعر الوحدة | التكلفة
              </span>
            </div>
            <textarea
              rows={6}
              value={excelRawText}
              onChange={(e) => handleExcelPasteChange(e.target.value)}
              placeholder="مثال:&#10;دهان بلاستيك كابارول&#9;وجهين وسيلر&#9;دهانات&#9;م²&#9;400&#9;145&#9;95&#10;تأسيس كهرباء إنارة&#9;نقط معتمدة&#9;كهرباء&#9;نقطة&#9;80&#9;220&#9;150"
              className="w-full text-xs font-mono p-3 rounded border border-border bg-page-bg focus:outline-none focus:ring-1 focus:ring-primary direction-ltr text-start"
            />
          </div>

          {/* Validation & Error reporting */}
          {parsedExcelResult && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-text-secondary">
                  إجمالي الصفوف المحللة: {parsedExcelResult.totalRowsParsed}
                </span>
                <span className="text-success-700 font-bold">
                  صالحة: {parsedExcelResult.validItems.length} بند
                </span>
              </div>

              {parsedExcelResult.invalidRows.length > 0 && (
                <div className="bg-danger-soft border border-danger/30 rounded p-3 text-xs text-danger-800 space-y-1 max-h-36 overflow-y-auto">
                  <div className="font-bold flex items-center gap-1.5 mb-1">
                    <WarningCircle size={15} />
                    <span>توجد صفوف ناقصة أو بها أخطاء يجب تصحيحها:</span>
                  </div>
                  {parsedExcelResult.invalidRows.map((inv) => (
                    <div key={inv.rowNumber} className="border-s-2 border-danger ps-2 py-0.5">
                      <span className="font-bold">صف رقم {inv.rowNumber}:</span> {inv.errors.join('، ')}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </ModalDialog>

      {/* 8. Confirm Delete Dialog */}
      <ConfirmDialog
        open={Boolean(quoteToDelete)}
        onOpenChange={(open) => !open && setQuoteToDelete(null)}
        title="تأكيد حذف المسودة"
        description={`هل أنت متأكد من حذف المسودة (${quoteToDelete?.number} · v${quoteToDelete?.version})؟ هذا الإجراء لا يمكن التراجع عنه.`}
        confirmLabel="حذف المسودة نهائياً"
        cancelLabel="إلغاء"
        isDestructive={true}
        onConfirm={handleConfirmDelete}
      />

      {/* 9. Confirm New Version Modal */}
      <ModalDialog
        open={Boolean(quoteToVersion)}
        onOpenChange={(open) => !open && setQuoteToVersion(null)}
        title="إنشاء نسخة جديدة معدلة"
        description={`سيتم نسخ هذه المقايسة إلى مسودة جديدة برقم (${quoteToVersion?.number} · v${(quoteToVersion?.version || 1) + 1})، مع تجميد النسخة الحالية كـ «مستبدلة» للرجوع إليها مستقبلاً.`}
        footer={
          <div className="flex items-center justify-end gap-2.5 w-full">
            <Button variant="outline" color="secondary" onClick={() => setQuoteToVersion(null)}>
              إلغاء
            </Button>
            <Button variant="solid" color="primary" onClick={handleConfirmCreateVersion}>
              تأكيد وإنشاء النسخة v{(quoteToVersion?.version || 1) + 1}
            </Button>
          </div>
        }
      >
        <div className="text-xs text-text-secondary leading-relaxed bg-muted/40 p-3 rounded">
          وفقاً لقواعد النظام (/docs/agent-context.md): أي تعديل بعد إرسال العرض للعميل يولد تلقائياً نسخة جديدة
          لتوثيق ما رآه العميل تاريخياً ومنع أي التباس تعاقدي لاحق.
        </div>
      </ModalDialog>
    </AppShell>
  );
}
