import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Plus,
  MagnifyingGlass,
  BookOpen,
  Gear,
  Clock,
  WarningCircle,
  PencilSimple,
  Lock,
  CheckCircle,
  FileXls,
  SlidersHorizontal,
  CurrencyCircleDollar,
  ChartLineUp,
  Tag,
  ShieldCheck,
} from '@phosphor-icons/react';
import { AppShell } from '@/src/components/shell/AppShell';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Input } from '@/src/components/ui/input';
import { Select } from '@/src/components/ui/select';
import { Card, CardHeader, CardBody } from '@/src/components/ui/card';
import { StatCard } from '@/src/components/patterns/StatCard';
import { ModalDialog, Drawer } from '@/src/components/patterns/Dialogs';
import { BidiNumber } from '@/src/components/ui/bidi-number';
import { useTranslation } from '@/src/i18n/context';
import { useRole } from '@/src/context/RoleContext';
import { useToast } from '@/src/components/ui/toast';
import {
  LibraryItem,
  WorkType,
  WORK_TYPES,
  QuoteUnit,
  QUOTE_UNITS,
  CompanyEstimatingSettings,
  formatPiastres,
  toPiastres,
  toEGP,
  hasViewCost,
  estimatingService,
} from '@/src/features/estimating';

export function EstimatingLibraryPage() {
  const { isRTL } = useTranslation();
  const { activeRole } = useRole();
  const { addToast } = useToast();

  const canSeeCost = hasViewCost(activeRole);
  const isOwner = activeRole === 'owner';
  const canEditLibrary = activeRole === 'owner' || activeRole === 'project_manager';

  // Data state
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [settings, setSettings] = useState<CompanyEstimatingSettings>(estimatingService.getSettings());

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWorkType, setSelectedWorkType] = useState<string>('all');
  const [onlyOutdated, setOnlyOutdated] = useState(false);

  // Modals state
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LibraryItem | null>(null);
  const [isSettingsDrawerOpen, setIsSettingsDrawerOpen] = useState(false);

  // Form fields for Add/Edit item
  const [formName, setFormName] = useState('');
  const [formWorkType, setFormWorkType] = useState<WorkType>('دهانات');
  const [formUnit, setFormUnit] = useState<QuoteUnit>('م²');
  const [formPriceEGP, setFormPriceEGP] = useState<string>('');
  const [formCostEGP, setFormCostEGP] = useState<string>('');

  // Settings form state
  const [maxDiscount, setMaxDiscount] = useState<number>(5);
  const [minMargin, setMinMargin] = useState<number>(15);
  const [followUpDays, setFollowUpDays] = useState<number>(5);
  const [validityDays, setValidityDays] = useState<number>(14);
  const [vatPercent, setVatPercent] = useState<number>(14);
  const [outdatedCostDays, setOutdatedCostDays] = useState<number>(90);

  // Refresh items from service
  const refreshData = () => {
    try {
      const items = estimatingService.getLibraryItems();
      setLibraryItems(items);
      const currentSettings = estimatingService.getSettings();
      setSettings(currentSettings);
      setMaxDiscount(currentSettings.maxDiscountPercent);
      setMinMargin(currentSettings.minMarginPercent);
      setFollowUpDays(currentSettings.followUpDays);
      setValidityDays(currentSettings.defaultValidityDays);
      setVatPercent(currentSettings.defaultVatPercent);
      setOutdatedCostDays(currentSettings.outdatedCostDays);
    } catch {
      addToast({ title: 'خطأ', description: 'فشل تحميل بيانات المكتبة', color: 'danger' });
    }
  };

  useEffect(() => {
    refreshData();
  }, [activeRole]);

  // Open modal for Create
  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormName('');
    setFormWorkType('دهانات');
    setFormUnit('م²');
    setFormPriceEGP('');
    setFormCostEGP('');
    setIsItemModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEdit = (item: LibraryItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormWorkType(item.workType);
    setFormUnit(item.unit);
    setFormPriceEGP(toEGP(item.defaultPricePiastres).toString());
    setFormCostEGP(
      item.estimatedCostPiastres !== undefined ? toEGP(item.estimatedCostPiastres).toString() : ''
    );
    setIsItemModalOpen(true);
  };

  // Save Item
  const handleSaveItem = () => {
    if (!formName.trim()) {
      addToast({ title: 'خطأ', description: 'اسم البند مطلوب', color: 'danger' });
      return;
    }

    const priceNum = parseFloat(formPriceEGP);
    if (isNaN(priceNum) || priceNum <= 0) {
      addToast({ title: 'خطأ', description: 'سعر البيع الافتراضي غير صحيح', color: 'danger' });
      return;
    }

    const costNum = parseFloat(formCostEGP);
    const itemToSave: LibraryItem = {
      id: editingItem ? editingItem.id : `lib-${Date.now()}`,
      name: formName.trim(),
      workType: formWorkType,
      unit: formUnit,
      defaultPricePiastres: toPiastres(priceNum),
      estimatedCostPiastres: !isNaN(costNum) && costNum > 0 ? toPiastres(costNum) : undefined,
      lastCostUpdate: new Date().toISOString().split('T')[0],
    };

    const res = estimatingService.saveLibraryItem(itemToSave, activeRole);
    if (res.success) {
      addToast({
        title: editingItem ? 'تم تحديث البند' : 'تم إضافة البند للمكتبة',
        description: `تم حفظ (${itemToSave.name}) بنجاح`,
        color: 'success',
      });
      setIsItemModalOpen(false);
      refreshData();
    } else {
      addToast({ title: 'خطأ', description: res.error, color: 'danger' });
    }
  };

  // Save Company Estimating Settings
  const handleSaveSettings = () => {
    if (!isOwner) {
      addToast({ title: 'صلاحية مرفوضة', description: 'تعديل الإعدادات للمالك فقط', color: 'danger' });
      return;
    }

    const res = estimatingService.saveSettings(
      {
        maxDiscountPercent: maxDiscount,
        minMarginPercent: minMargin,
        followUpDays,
        defaultValidityDays: validityDays,
        defaultVatPercent: vatPercent,
        outdatedCostDays,
      },
      activeRole
    );

    if (res.success && res.settings) {
      setSettings(res.settings);
      addToast({
        title: 'تم حفظ إعدادات التسعير',
        description: 'تم تحديث قواعد التسعير وحدود الأمان للشركة بنجاح',
        color: 'success',
      });
      setIsSettingsDrawerOpen(false);
      refreshData();
    } else {
      addToast({ title: 'خطأ', description: res.error, color: 'danger' });
    }
  };

  // Filter items
  const filteredItems = useMemo(() => {
    return libraryItems.filter((item) => {
      // Work type filter
      if (selectedWorkType !== 'all' && item.workType !== selectedWorkType) {
        return false;
      }
      // Outdated filter
      if (onlyOutdated && !item.isOutdated) {
        return false;
      }
      // Search query
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase().trim();
        return item.name.toLowerCase().includes(q) || item.workType.toLowerCase().includes(q);
      }
      return true;
    });
  }, [libraryItems, selectedWorkType, onlyOutdated, searchQuery]);

  // Metrics
  const stats = useMemo(() => {
    const total = libraryItems.length;
    const outdatedCount = libraryItems.filter((i) => i.isOutdated).length;
    const workTypesCount = new Set(libraryItems.map((i) => i.workType)).size;

    // Average margin
    let totalMargin = 0;
    let marginItemsCount = 0;
    libraryItems.forEach((i) => {
      if (i.estimatedCostPiastres && i.defaultPricePiastres > 0) {
        const margin = ((i.defaultPricePiastres - i.estimatedCostPiastres) / i.defaultPricePiastres) * 100;
        totalMargin += margin;
        marginItemsCount++;
      }
    });
    const avgMargin = marginItemsCount > 0 ? Math.round(totalMargin / marginItemsCount) : 0;

    return { total, outdatedCount, workTypesCount, avgMargin };
  }, [libraryItems]);

  return (
    <AppShell>
      <div className="space-y-5 pb-16 font-sans">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-4">
          <div className="flex items-center gap-3">
            <Link
              to="/estimating"
              className="p-1.5 rounded-sm hover:bg-page-bg text-text-muted hover:text-text-primary transition-colors cursor-pointer"
              title="العودة للمقايسات"
            >
              <ArrowRight className="w-5 h-5" weight="bold" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-text-primary">
                  مكتبة البنود والأسعار القياسية
                </h1>
                <Badge variant="soft" color="primary" size="sm">
                  {libraryItems.length} بند مسجل
                </Badge>
              </div>
              <p className="text-xs text-text-muted mt-0.5">
                كتالوج أسعار التكلفة وسعر البيع للبنود المتكررة في السوق المصري
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Owner Settings Button */}
            <Button
              variant="outline"
              color="secondary"
              size="sm"
              startIcon={<Gear className="w-4 h-4 text-primary-action" />}
              onClick={() => setIsSettingsDrawerOpen(true)}
            >
              إعدادات التسعير {isOwner && '(المالك)'}
            </Button>

            {/* Add Item Button */}
            {canEditLibrary && (
              <Button
                variant="solid"
                color="primary"
                size="sm"
                startIcon={<Plus className="w-4 h-4" weight="bold" />}
                onClick={handleOpenCreate}
              >
                إضافة بند جديد
              </Button>
            )}
          </div>
        </div>

        {/* 4 Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <StatCard
            label="إجمالي البنود القياسية"
            value={stats.total}
            icon={BookOpen}
            variant="primary"
            subtitle="محدثة في قاعدة البيانات المحلية"
          />
          <StatCard
            label="متوسط هامش الربح القياسي"
            value={`${stats.avgMargin}%`}
            icon={ChartLineUp}
            variant="success"
            subtitle="للبنود محددة التكلفة"
          />
          <StatCard
            label="تحتاج تحديث التكلفة (> 90 يوم)"
            value={stats.outdatedCount}
            icon={Clock}
            variant="warning"
            subtitle={`أقدم من ${settings.outdatedCostDays} يوماً`}
          />
          <StatCard
            label="أقسام الأعمال المغطاة"
            value={stats.workTypesCount}
            icon={Tag}
            variant="info"
            subtitle="من أصل 11 تخصص تشطيب"
          />
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-card-bg border border-border rounded-sm p-4 shadow-card flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 w-full md:w-auto flex-1 max-w-md">
            <div className="relative flex-1">
              <MagnifyingGlass className="w-4 h-4 text-text-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="ابحث عن بند، خامة، أو مواصفة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 ps-9 pe-3 bg-page-bg border border-border rounded text-xs text-text-primary focus:bg-card-bg focus:border-primary-action outline-none"
              />
            </div>

            <select
              value={selectedWorkType}
              onChange={(e) => setSelectedWorkType(e.target.value)}
              className="h-9 px-3 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none cursor-pointer"
            >
              <option value="all">كافة تخصصات الأعمال</option>
              {WORK_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto justify-end">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyOutdated}
                onChange={(e) => setOnlyOutdated(e.target.checked)}
                className="rounded border-border text-primary-action focus:ring-primary-action cursor-pointer"
              />
              <span className="text-text-secondary">عرض البنود القديمة فقط (&gt; 90 يوم)</span>
            </label>
          </div>
        </div>

        {/* Items Table */}
        <Card>
          <CardHeader
            title="قائمة بنود الأعمال والمصناعيات"
            subtitle={`عرض ${filteredItems.length} من أصل ${libraryItems.length} بند`}
          />
          <CardBody className="p-0">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-start border-collapse text-xs min-w-[750px]">
                <thead className="bg-[#FAFBFD] border-b border-border text-text-secondary select-none font-semibold">
                  <tr>
                    <th className="py-2.5 px-3 text-center w-12">#</th>
                    <th className="py-2.5 px-3 text-start min-w-[220px]">اسم البند والمواصفة</th>
                    <th className="py-2.5 px-3 text-start w-32">نوع العمل</th>
                    <th className="py-2.5 px-3 text-start w-20">الوحدة</th>
                    <th className="py-2.5 px-3 text-end w-32">سعر البيع الافتراضي</th>
                    {canSeeCost && (
                      <th className="py-2.5 px-3 text-end w-32 bg-slate-50/70">
                        <div className="flex items-center justify-end gap-1 text-secondary-800">
                          <Lock className="w-3.5 h-3.5 text-text-muted" weight="bold" />
                          <span>التكلفة التقديرية</span>
                        </div>
                      </th>
                    )}
                    {canSeeCost && (
                      <th className="py-2.5 px-3 text-center w-28 bg-slate-50/70">
                        <div className="flex items-center justify-center gap-1 text-secondary-800">
                          <Lock className="w-3.5 h-3.5 text-text-muted" weight="bold" />
                          <span>الهامش %</span>
                        </div>
                      </th>
                    )}
                    <th className="py-2.5 px-3 text-center w-36">آخر تحديث للتكلفة</th>
                    {canEditLibrary && <th className="py-2.5 px-3 text-center w-20">إجراءات</th>}
                  </tr>
                </thead>

                <tbody className="divide-y divide-border/60 bg-card-bg">
                  {filteredItems.map((item, idx) => {
                    // Compute margin
                    let marginPercent: number | undefined = undefined;
                    if (item.estimatedCostPiastres && item.defaultPricePiastres > 0) {
                      marginPercent = Math.round(
                        ((item.defaultPricePiastres - item.estimatedCostPiastres) /
                          item.defaultPricePiastres) *
                          100
                      );
                    }

                    return (
                      <tr key={item.id} className="hover:bg-page-bg/40 transition-colors">
                        <td className="py-2.5 px-3 text-center text-text-muted font-numeric">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-text-primary">
                          {item.name}
                        </td>
                        <td className="py-2.5 px-3">
                          <Badge variant="soft" color="secondary" size="sm">
                            {item.workType}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3 text-text-secondary">{item.unit}</td>
                        <td className="py-2.5 px-3 text-end font-numeric tabular-nums font-bold text-text-primary">
                          {formatPiastres(item.defaultPricePiastres)} ج.م
                        </td>
                        {canSeeCost && (
                          <td className="py-2.5 px-3 text-end font-numeric tabular-nums bg-slate-50/40 text-text-secondary">
                            {item.estimatedCostPiastres !== undefined
                              ? `${formatPiastres(item.estimatedCostPiastres)} ج.م`
                              : '—'}
                          </td>
                        )}
                        {canSeeCost && (
                          <td className="py-2.5 px-3 text-center bg-slate-50/40">
                            {marginPercent !== undefined ? (
                              <Badge
                                variant="soft"
                                color={
                                  marginPercent >= 20
                                    ? 'success'
                                    : marginPercent >= 15
                                    ? 'warning'
                                    : 'danger'
                                }
                                size="sm"
                              >
                                <BidiNumber value={marginPercent} unit="%" />
                              </Badge>
                            ) : (
                              <span className="text-[11px] text-text-muted">—</span>
                            )}
                          </td>
                        )}
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="font-numeric text-[11px] text-text-muted">
                              {item.lastCostUpdate}
                            </span>
                            {item.isOutdated && (
                              <span className="text-[10px] text-warning-800 font-semibold flex items-center gap-0.5 bg-warning-soft px-1.5 py-0.5 rounded-xs">
                                <Clock className="w-3 h-3 text-warning-700" />
                                <span>قديم (&gt;90يوم)</span>
                              </span>
                            )}
                          </div>
                        </td>
                        {canEditLibrary && (
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(item)}
                              className="p-1 rounded text-primary-action hover:bg-primary-soft transition-colors cursor-pointer"
                              title="تعديل السعر أو البند"
                            >
                              <PencilSimple className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}

                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={canSeeCost ? 9 : 7} className="py-12 text-center text-text-muted text-xs">
                        لا توجد بنود مطابقة لبحثك
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* MODAL: Add / Edit Item */}
      <ModalDialog
        open={isItemModalOpen}
        onOpenChange={setIsItemModalOpen}
        title={editingItem ? 'تعديل بند في المكتبة القياسية' : 'إضافة بند جديد إلى المكتبة'}
        description="تسجيل أسعار التكلفة والبيع الافتراضية للبند لتسهيل إدراجه في المقايسات"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              color="secondary"
              size="sm"
              onClick={() => setIsItemModalOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              variant="solid"
              color="primary"
              size="sm"
              onClick={handleSaveItem}
            >
              حفظ البند
            </Button>
          </div>
        }
      >
        <div className="space-y-3.5 text-xs">
          <Input
            isRequired
            label="اسم البند وتفاصيله"
            placeholder="مثال: توريد وتركيب سيراميك أرضيات فرز أول كليوباترا"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-primary">نوع العمل</label>
              <select
                value={formWorkType}
                onChange={(e) => setFormWorkType(e.target.value as WorkType)}
                className="w-full h-9 px-2 bg-page-bg border border-border rounded text-xs text-text-primary outline-none focus:border-primary-action"
              >
                {WORK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-primary">الوحدة</label>
              <select
                value={formUnit}
                onChange={(e) => setFormUnit(e.target.value as QuoteUnit)}
                className="w-full h-9 px-2 bg-page-bg border border-border rounded text-xs text-text-primary outline-none focus:border-primary-action"
              >
                {QUOTE_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              isRequired
              label="سعر البيع الافتراضي (ج.م)"
              placeholder="0.00"
              type="number"
              min="0"
              step="any"
              value={formPriceEGP}
              onChange={(e) => setFormPriceEGP(e.target.value)}
            />

            {canSeeCost ? (
              <Input
                label="التكلفة التقديرية (ج.م) [خاص بالإدارة]"
                placeholder="0.00"
                type="number"
                min="0"
                step="any"
                value={formCostEGP}
                onChange={(e) => setFormCostEGP(e.target.value)}
              />
            ) : (
              <div />
            )}
          </div>
        </div>
      </ModalDialog>

      {/* DRAWER: Owner Estimating Settings */}
      <Drawer
        open={isSettingsDrawerOpen}
        onOpenChange={setIsSettingsDrawerOpen}
        title="إعدادات التسعير وقواعد الأمان للشركة"
        description="قواعد الاعتماد والاستثناءات للمقايسات وعروض الأسعار"
        footer={
          isOwner ? (
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                color="secondary"
                size="sm"
                onClick={() => setIsSettingsDrawerOpen(false)}
              >
                إلغاء
              </Button>
              <Button
                variant="solid"
                color="primary"
                size="sm"
                onClick={handleSaveSettings}
              >
                حفظ الإعدادات
              </Button>
            </div>
          ) : (
            <div className="text-xs text-text-muted">
              عرض فقط — صلاحية تعديل الإعدادات مقصورة على المالك (Owner).
            </div>
          )
        }
      >
        <div className="space-y-4 text-xs">
          {!isOwner && (
            <div className="p-3 rounded bg-warning-soft border border-warning-200 text-warning-900 text-xs flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-warning-700 shrink-0" weight="bold" />
              <span>أنت تسجل الدخول بصلاحية غير المالك، الإعدادات معروضة للاطلاع فقط.</span>
            </div>
          )}

          {/* Max Discount % */}
          <div className="space-y-1">
            <label className="font-semibold text-text-primary block">
              الحد الأقصى للخصم المسموح به لمدير المشاريع (%):
            </label>
            <p className="text-[11px] text-text-muted">
              أي مقايسة تتجاوز هذه النسبة تتطلب موافقة المالك إجبارياً قبل الإرسال.
            </p>
            <Input
              type="number"
              min="0"
              max="50"
              disabled={!isOwner}
              value={maxDiscount}
              onChange={(e) => setMaxDiscount(parseFloat(e.target.value) || 0)}
            />
          </div>

          {/* Min Margin % */}
          <div className="space-y-1">
            <label className="font-semibold text-text-primary block">
              الحد الأدنى لهامش الربح المقبول (%):
            </label>
            <p className="text-[11px] text-text-muted">
              المقايسات التي يقل هامش ربحها عن هذا الحد تتطلب موافقة المالك.
            </p>
            <Input
              type="number"
              min="5"
              max="50"
              disabled={!isOwner}
              value={minMargin}
              onChange={(e) => setMinMargin(parseFloat(e.target.value) || 0)}
            />
          </div>

          {/* Follow-up reminder days */}
          <div className="space-y-1">
            <label className="font-semibold text-text-primary block">
              أيام المتابعة بعد الإرسال (تنبيه المبيعات):
            </label>
            <p className="text-[11px] text-text-muted">
              عدد الأيام التي يعتبر بعدها العرض المرسل بحاجة لمتابعة فورية مع العميل.
            </p>
            <Input
              type="number"
              min="1"
              max="30"
              disabled={!isOwner}
              value={followUpDays}
              onChange={(e) => setFollowUpDays(parseInt(e.target.value, 10) || 5)}
            />
          </div>

          {/* Validity days */}
          <div className="space-y-1">
            <label className="font-semibold text-text-primary block">
              صلاحية المقايسة الافتراضية (بالأيام):
            </label>
            <p className="text-[11px] text-text-muted">
              المدة الافتراضية لسريان الأسعار قبل اعتبار العرض منتهي الصلاحية.
            </p>
            <Input
              type="number"
              min="1"
              max="90"
              disabled={!isOwner}
              value={validityDays}
              onChange={(e) => setValidityDays(parseInt(e.target.value, 10) || 14)}
            />
          </div>

          {/* VAT % */}
          <div className="space-y-1">
            <label className="font-semibold text-text-primary block">
              نسبة ضريبة القيمة المضافة الافتراضية (%):
            </label>
            <Input
              type="number"
              min="0"
              max="30"
              disabled={!isOwner}
              value={vatPercent}
              onChange={(e) => setVatPercent(parseFloat(e.target.value) || 14)}
            />
          </div>

          {/* Outdated Cost Warning Days */}
          <div className="space-y-1">
            <label className="font-semibold text-text-primary block">
              حد تقادم أسعار التكلفة في المكتبة (بالأيام):
            </label>
            <p className="text-[11px] text-text-muted">
              البنود التي لم يتم تحديث تكلفتها منذ هذه المدة تظهر بوسم تحذيري.
            </p>
            <Input
              type="number"
              min="30"
              max="365"
              disabled={!isOwner}
              value={outdatedCostDays}
              onChange={(e) => setOutdatedCostDays(parseInt(e.target.value, 10) || 90)}
            />
          </div>
        </div>
      </Drawer>
    </AppShell>
  );
}
