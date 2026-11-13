import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FolderSimple,
  Plus,
  PencilSimple,
  Trash,
  WarningCircle,
  ClipboardText,
  Lock,
  MagnifyingGlass,
  X,
  Check,
} from '@phosphor-icons/react';
import { useTranslation } from '@/src/i18n/context';
import { useRole } from '@/src/context/RoleContext';
import { DataTable, ExtendedColumnDef } from '@/src/components/patterns/DataTable';
import { PermissionGate } from '@/src/components/patterns/PermissionGate';
import { estimatingRepo } from '../repository/localStorageRepository';
import { LibraryItem, WorkUnit } from '../types';
import { formatMoney, egpToPiastres, piastresToEgp } from '../service/estimatingService';

const WORK_TYPES = [
  'دهانات وديكورات',
  'أعمال كهرباء وإنارة',
  'سيراميك وبورسلين',
  'سباكة وصحي',
  'نجارة وأبواب',
  'أسقف معلقة وجبس',
  'عزل مائي وحراري',
  'ألوميتال وواجهات',
  'تشطيبات أرضيات',
  'أعمال تكييف وتبريد',
  'عمالة وإشراف',
];

const UNITS: WorkUnit[] = ['م²', 'م.ط', 'نقطة', 'عدد', 'مقطوعية', 'كجم', 'طن', 'يوم عمل'];

export function ItemLibraryPage() {
  const { language } = useTranslation();
  const { activeRole, hasPermission } = useRole();
  const canViewCost = hasPermission('view_cost');

  const [items, setItems] = useState<LibraryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LibraryItem | null>(null);

  // Form state
  const [form, setForm] = useState<{
    name: string;
    workType: string;
    unit: string;
    priceEgp: number;
    costEgp: number;
    lastCostUpdateDate: string;
  }>({
    name: '',
    workType: WORK_TYPES[0],
    unit: 'م²',
    priceEgp: 0,
    costEgp: 0,
    lastCostUpdateDate: new Date().toISOString().split('T')[0],
  });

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
      const data = await estimatingRepo.getLibraryItems();
      if (!isMountedRef.current) return;
      setItems(data);
    } catch (e) {
      console.error(e);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenModal = (item?: LibraryItem) => {
    if (item) {
      setEditingItem(item);
      setForm({
        name: item.name,
        workType: item.workType,
        unit: item.unit,
        priceEgp: piastresToEgp(item.defaultUnitPricePiastres),
        costEgp: item.defaultEstimatedCostPiastres ? piastresToEgp(item.defaultEstimatedCostPiastres) : 0,
        lastCostUpdateDate: item.lastCostUpdateDate,
      });
    } else {
      setEditingItem(null);
      setForm({
        name: '',
        workType: WORK_TYPES[0],
        unit: 'م²',
        priceEgp: 0,
        costEgp: 0,
        lastCostUpdateDate: new Date().toISOString().split('T')[0],
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const newItem: LibraryItem = {
      id: editingItem ? editingItem.id : `lib-${Date.now()}`,
      name: form.name.trim(),
      workType: form.workType,
      unit: form.unit,
      defaultUnitPricePiastres: egpToPiastres(form.priceEgp),
      defaultEstimatedCostPiastres: form.costEgp > 0 ? egpToPiastres(form.costEgp) : undefined,
      lastCostUpdateDate: form.lastCostUpdateDate,
    };

    await estimatingRepo.saveLibraryItem(newItem);
    setIsModalOpen(false);
    loadData();
  };

  const handleDelete = async (item: LibraryItem) => {
    if (confirm(language === 'ar' ? `حذف البند "${item.name}" من المكتبة؟` : `Delete item ${item.name}?`)) {
      await estimatingRepo.deleteLibraryItem(item.id);
      loadData();
    }
  };

  // Helper check for 90 days warning
  const isOlderThan90Days = (dateStr: string) => {
    const update = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - update.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return diffDays > 90;
  };

  const columns: ExtendedColumnDef<LibraryItem>[] = [
    {
      id: 'name',
      header: language === 'ar' ? 'اسم البند في المكتبة' : 'Item Name',
      cell: ({ row }: { row: any }) => (
        <span className="font-bold text-text-primary">{row.original.name}</span>
      ),
    },
    {
      id: 'workType',
      header: language === 'ar' ? 'نوع العمل' : 'Work Type',
      cell: ({ row }: { row: any }) => (
        <span className="px-2 py-0.5 rounded bg-secondary-soft text-text-secondary text-xs">
          {row.original.workType}
        </span>
      ),
    },
    {
      id: 'unit',
      header: language === 'ar' ? 'الوحدة' : 'Unit',
      cell: ({ row }: { row: any }) => <span className="text-text-secondary">{row.original.unit}</span>,
    },
    {
      id: 'price',
      header: language === 'ar' ? 'سعر البيع المعتمد' : 'Base Price',
      isNumeric: true,
      cell: ({ row }: { row: any }) => (
        <span className="font-numeric font-bold text-text-primary">
          {formatMoney(row.original.defaultUnitPricePiastres)}
        </span>
      ),
    },
    {
      id: 'cost',
      header: language === 'ar' ? 'التكلفة التقديرية (خاص للإدارة)' : 'Est. Cost',
      permission: 'view_cost',
      isNumeric: true,
      cell: ({ row }: { row: any }) => (
        <span className="font-numeric text-text-secondary">
          {formatMoney(row.original.defaultEstimatedCostPiastres)}
        </span>
      ),
    },
    {
      id: 'lastUpdate',
      header: language === 'ar' ? 'آخر تحديث للتكلفة' : 'Last Cost Update',
      cell: ({ row }: { row: any }) => {
        const dateStr = row.original.lastCostUpdateDate;
        const isWarning = isOlderThan90Days(dateStr);

        return (
          <div className="flex items-center gap-1.5 font-numeric text-xs">
            <span className={isWarning ? 'text-amber-800 font-bold' : 'text-text-muted'}>
              {dateStr}
            </span>
            {isWarning && (
              <span
                className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 font-bold text-[10px] flex items-center gap-0.5"
                title={language === 'ar' ? 'مر أكثر من 90 يوماً على آخر تحديث لسعر التكلفة' : 'Updated > 90 days ago'}
              >
                <WarningCircle className="w-3.5 h-3.5 text-amber-800" />
                <span>{language === 'ar' ? 'يتطلب تحديث' : '> 90 days'}</span>
              </span>
            )}
          </div>
        );
      },
    },
  ];

  if (activeRole === 'site_engineer') {
    return (
      <PermissionGate permission="estimating_access" showNotice>
        <div className="p-8 text-center font-sans">
          <FolderSimple className="w-12 h-12 text-text-muted mx-auto" />
          <p className="text-xs text-text-muted mt-2">مكتبة البنود غير متاحة لمهندس الموقع.</p>
        </div>
      </PermissionGate>
    );
  }

  return (
    <div className="space-y-6 font-sans pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-card-bg border border-border rounded-[8px] p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[6px] bg-primary-soft text-primary-action flex items-center justify-center">
            <FolderSimple className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-text-primary">
              {language === 'ar' ? 'مكتبة بنود التسعير الافتراضية' : 'Items Library'}
            </h2>
            <p className="text-xs text-text-muted">
              {language === 'ar'
                ? 'قاعدة بيانات البنود المعتمدة وأسعار التكلفة للشركة'
                : 'Standard price list & unit costs catalog'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => alert(language === 'ar' ? 'شاشة استيراد ملف Excel للمكتبة' : 'Excel Import')}
            className="h-9 px-3 rounded border border-border bg-card-bg text-text-secondary hover:text-text-primary text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ClipboardText className="w-4 h-4 text-info-action" />
            <span>{language === 'ar' ? 'استيراد Excel' : 'Excel Import'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="h-9 px-4 rounded bg-primary-action text-white hover:bg-primary-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" weight="bold" />
            <span>{language === 'ar' ? 'إضافة بند جديد' : 'Add Item'}</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <DataTable
        data={items}
        columns={columns}
        isLoading={isLoading}
        onRowEdit={(item) => handleOpenModal(item)}
        onRowDelete={(item) => handleDelete(item)}
        searchPlaceholderAr="البحث باسم البند أو نوع العمل..."
      />

      {/* Add / Edit Dialog Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 font-sans animate-in fade-in duration-200">
          <div className="bg-card-bg border border-border rounded-[8px] shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="p-4 border-b border-border flex items-center justify-between bg-[#FAFBFD]">
              <h3 className="text-sm font-bold text-text-primary">
                {editingItem
                  ? language === 'ar'
                    ? 'تعديل بند بالمكتبة'
                    : 'Edit Library Item'
                  : language === 'ar'
                  ? 'إضافة بند جديد للمكتبة'
                  : 'Add Library Item'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-text-muted hover:text-text-primary rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-text-primary mb-1">
                  <span>{language === 'ar' ? 'اسم البند:' : 'Item Name:'}</span>
                  <span className="text-danger-action ms-0.5">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full h-8 px-2 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-text-primary mb-1">
                    {language === 'ar' ? 'نوع العمل:' : 'Work Type:'}
                  </label>
                  <select
                    value={form.workType}
                    onChange={(e) => setForm({ ...form, workType: e.target.value })}
                    className="w-full h-8 px-2 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none cursor-pointer"
                  >
                    {WORK_TYPES.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-text-primary mb-1">
                    {language === 'ar' ? 'الوحدة:' : 'Unit:'}
                  </label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full h-8 px-2 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none cursor-pointer"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-text-primary mb-1">
                    {language === 'ar' ? 'سعر البيع المعتمد (ج.م):' : 'Base Price (EGP):'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.priceEgp || ''}
                    onChange={(e) => setForm({ ...form, priceEgp: parseFloat(e.target.value) || 0 })}
                    className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
                  />
                </div>

                {canViewCost && (
                  <div>
                    <label className="block font-bold text-text-primary mb-1 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-text-muted" />
                      <span>{language === 'ar' ? 'التكلفة التقديرية (ج.م):' : 'Est Cost (EGP):'}</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={form.costEgp || ''}
                      onChange={(e) => setForm({ ...form, costEgp: parseFloat(e.target.value) || 0 })}
                      className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
                    />
                  </div>
                )}

                <div className="col-span-2">
                  <label className="block font-bold text-text-primary mb-1">
                    {language === 'ar' ? 'تاريخ آخر تحديث للتكلفة:' : 'Last Cost Update Date:'}
                  </label>
                  <input
                    type="date"
                    value={form.lastCostUpdateDate}
                    onChange={(e) => setForm({ ...form, lastCostUpdateDate: e.target.value })}
                    className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="h-8 px-3 rounded border border-border bg-card-bg text-text-secondary hover:bg-page-bg transition-colors cursor-pointer"
                >
                  {language === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="h-8 px-4 rounded bg-primary-action text-white hover:bg-primary-700 font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                >
                  <Check className="w-4 h-4" weight="bold" />
                  <span>{language === 'ar' ? 'حفظ البند' : 'Save Item'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
