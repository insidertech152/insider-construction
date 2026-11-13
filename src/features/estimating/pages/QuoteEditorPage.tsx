import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  FloppyDisk,
  PaperPlaneTilt,
  CheckCircle,
  XCircle,
  DotsThreeVertical,
  Plus,
  ClipboardText,
  Printer,
  ShieldWarning,
  Calculator,
  Lock,
  Clock,
  PencilSimple,
  Trash,
  Copy,
  Info,
  WarningCircle,
  FileText,
} from '@phosphor-icons/react';
import { useTranslation } from '@/src/i18n/context';
import { useRole } from '@/src/context/RoleContext';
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
import {
  QuoteDocument,
  QuoteItem,
  ClientParty,
  EstimatingSettings,
  WorkUnit,
} from '../types';
import { PasteExcelModal } from '../components/PasteExcelModal';
import { AcceptanceDialog } from '../components/AcceptanceDialog';
import { RejectionDialog } from '../components/RejectionDialog';

const service = new EstimatingService(estimatingRepo);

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

export function QuoteEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { language, isRTL } = useTranslation();
  const { activeRole, hasPermission } = useRole();
  const canViewCost = hasPermission('view_cost');

  const [doc, setDoc] = useState<QuoteDocument | null>(null);
  const [clients, setClients] = useState<ClientParty[]>([]);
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
  const [lastSavedSecs, setLastSavedSecs] = useState<number>(0);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [isAcceptModalOpen, setIsAcceptModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectDialogTitle, setRejectDialogTitle] = useState('');
  const [validationErrors, setValidationErrors] = useState<
    { rowIndex: number; itemId: string; field: string; message: string }[]
  >([]);

  // Timer for autosave ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setLastSavedSecs((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const clientList = await estimatingRepo.getClients();
      const st = await estimatingRepo.getSettings();
      setClients(clientList);
      setSettings(st);

      if (id && id !== 'new') {
        const found = await estimatingRepo.getQuoteById(id);
        if (found) {
          setDoc(found);
        } else {
          createNewQuote(clientList, st);
        }
      } else {
        createNewQuote(clientList, st);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const createNewQuote = (clientList: ClientParty[], st: EstimatingSettings) => {
    const initialClient = clientList[0];
    const prefilledItems = (location.state as any)?.prefilledItems as QuoteItem[] | undefined;

    const today = new Date();
    const validUntilDate = new Date();
    validUntilDate.setDate(today.getDate() + (st.defaultValidityDays || 30));

    const newDoc: QuoteDocument = {
      id: `qt-${Date.now()}`,
      number: `QT-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      version: 1,
      status: 'draft',
      clientId: initialClient?.id || '',
      clientName: initialClient?.name || '',
      clientAddress: initialClient?.address || '',
      clientPhone: initialClient?.phone || '',
      projectName: 'مشروع تشطيب وديكور فاخر جديد',
      site: 'التجمع الخامس - القاهرة الجديدة',
      issueDate: today.toISOString().split('T')[0],
      validUntil: validUntilDate.toISOString().split('T')[0],
      executionDays: 45,
      paymentTerms: '40% مقدم عند التعاقد، 40% مستخلصات إنجاز، 20% تسليم نهائي',
      currency: 'EGP',
      clientNotes: 'الأسعار تشمل كافة الأعمال والنقل والتوزيع داخل الموقع.',
      internalNotes: '',
      items: prefilledItems || [
        {
          id: `item-${Date.now()}-1`,
          name: 'دهان بلاستيك نصف لامع جوتن فينومستك',
          description: 'وشين سيلر + 3 سكينات معجون دايتون + 2 وش تشطيب ناعم',
          workType: 'دهانات وديكورات',
          section: 'الأعمال الداخلية',
          unit: 'م²',
          quantity: 120,
          unitPricePiastres: 13500, // 135.00 EGP
          estimatedUnitCostPiastres: 8500, // 85.00 EGP
        },
        {
          id: `item-${Date.now()}-2`,
          name: 'تأسيس وتشطيب نقطة كهرباء فينوس',
          description: 'مواسير مصطفى محمود مع أسلاك السويدي أصلية وشاسيه ومفاتيح',
          workType: 'أعمال كهرباء وإنارة',
          section: 'الأعمال الداخلية',
          unit: 'نقطة',
          quantity: 35,
          unitPricePiastres: 26000, // 260.00 EGP
          estimatedUnitCostPiastres: 18000, // 180.00 EGP
        },
      ],
      discountPercent: 0,
      applyVat: true,
      ownerRole: activeRole,
      ownerName: activeRole === 'owner' ? 'المالك / المدير التنفيذي' : 'مسؤول المبيعات',
      approvalHistory: [
        {
          id: `act-${Date.now()}`,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
          action: 'إنشاء المقايسة الجديدة',
          role: activeRole,
          user: activeRole === 'owner' ? 'المالك' : 'مسؤول المبيعات',
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setDoc(newDoc);
  };

  useEffect(() => {
    loadData();
  }, [id]);

  // Auto-save mutation
  const handleSaveDoc = async (updated: QuoteDocument) => {
    setDoc(updated);
    await estimatingRepo.saveQuote(updated);
    setLastSavedSecs(0);
  };

  // Re-calculate totals live
  const totals = useMemo(() => {
    if (!doc) return null;
    return service.calculateTotals(doc.items, doc.discountPercent, doc.applyVat, settings);
  }, [doc, settings]);

  const isReadOnly =
    doc?.status === 'sent' ||
    doc?.status === 'accepted' ||
    doc?.status === 'rejected' ||
    doc?.status === 'superseded';

  // Group items by sections if present (must be called unconditionally before early returns)
  const sectionedGroups = useMemo(() => {
    const map = new Map<string, { items: { item: QuoteItem; originalIndex: number }[]; totalPiastres: number }>();
    if (!doc) return [];

    doc.items.forEach((item, originalIndex) => {
      const secName = item.section || 'بنود عامة بدون قسم';
      if (!map.has(secName)) {
        map.set(secName, { items: [], totalPiastres: 0 });
      }
      const group = map.get(secName)!;
      group.items.push({ item, originalIndex });
      if (!item.isOptional) {
        group.totalPiastres += item.quantity * item.unitPricePiastres;
      }
    });

    return Array.from(map.entries());
  }, [doc]);

  // Handle Item Row edit
  const handleItemChange = (index: number, field: keyof QuoteItem, val: any) => {
    if (!doc || isReadOnly) return;
    const nextItems = [...doc.items];
    nextItems[index] = { ...nextItems[index], [field]: val };
    const updated = { ...doc, items: nextItems };
    handleSaveDoc(updated);
  };

  const handleAddItem = (sectionName?: string) => {
    if (!doc || isReadOnly) return;
    const newItem: QuoteItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: '',
      description: '',
      workType: WORK_TYPES[0],
      section: sectionName || doc.items[doc.items.length - 1]?.section || undefined,
      unit: 'م²',
      quantity: 1,
      unitPricePiastres: 0,
      estimatedUnitCostPiastres: undefined,
    };
    const updated = { ...doc, items: [...doc.items, newItem] };
    handleSaveDoc(updated);
  };

  const handleAddSection = () => {
    if (!doc || isReadOnly) return;
    const newSectionName = `قسم ${doc.items.length + 1}`;
    handleAddItem(newSectionName);
  };

  const handleDeleteItem = (index: number) => {
    if (!doc || isReadOnly || doc.items.length <= 1) return;
    const nextItems = doc.items.filter((_, i) => i !== index);
    handleSaveDoc({ ...doc, items: nextItems });
  };

  // Status transitions
  const handlePrimaryAction = async () => {
    if (!doc) return;

    try {
      if (doc.status === 'draft') {
        // Request approval
        const val = service.validateQuoteItems(doc.items);
        if (!val.isValid) {
          setValidationErrors(val.errors);
          return;
        }
        setValidationErrors([]);
        const updated = await service.requestApproval(doc.id, activeRole, 'مستخدم النظام');
        setDoc(updated);
      } else if (doc.status === 'in_review') {
        // Approve internal
        const updated = await service.approveInternal(doc.id, activeRole, 'معتمد النظام');
        setDoc(updated);
      } else if (doc.status === 'approved_internal') {
        // Send to client
        const updated = await service.sendToClient(doc.id, activeRole, 'مسؤول المبيعات');
        setDoc(updated);
      } else if (doc.status === 'sent') {
        // Mark as accepted dialog
        setIsAcceptModalOpen(true);
      }
    } catch (e: any) {
      alert(e.message || 'حدث خطأ في تنفيذ العملية');
    }
  };

  const handleRejectAction = () => {
    setRejectDialogTitle(language === 'ar' ? 'سبب رفض المقايسة وإعادتها للمسودة' : 'Rejection Reason');
    setIsRejectModalOpen(true);
  };

  const handleConfirmReject = async (reason: string) => {
    if (!doc) return;
    try {
      const updated = await service.rejectInternal(doc.id, activeRole, 'مراجعة الإدارة', reason);
      setDoc(updated);
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleConfirmAccept = async (proofNote: string, attachment?: string) => {
    if (!doc) return;
    try {
      const updated = await service.acceptQuote(doc.id, activeRole, 'مسؤول المبيعات', proofNote, attachment);
      setDoc(updated);
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleCreateNewVersion = async () => {
    if (!doc) return;
    try {
      const newV = await service.createNewVersion(doc.id, activeRole, 'مسؤول التعاقد');
      navigate(`/estimating/${newV.id}`);
    } catch (e: any) {
      alert(e.message);
    }
  };

  if (isLoading || !doc || !totals) {
    return (
      <div className="p-12 text-center font-sans">
        <Clock className="w-8 h-8 animate-spin text-primary-action mx-auto" />
        <p className="text-xs text-text-muted mt-2">جاري تحميل بيانات المقايسة...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans pb-12">
      {/* 1. Editor Header */}
      <div className="bg-card-bg border border-border rounded-[8px] p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/estimating')}
            className="p-1.5 rounded-sm border border-border text-text-secondary hover:bg-page-bg transition-colors cursor-pointer"
          >
            {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-text-primary font-numeric">
                {doc.number} · v{doc.version}
              </h2>
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-primary-soft text-primary-action border border-primary-200">
                {doc.status}
              </span>
            </div>
            <p className="text-xs text-text-muted mt-0.5">
              {doc.clientName} | {doc.projectName}
            </p>
          </div>
        </div>

        {/* Dynamic Primary Action + Autosave status */}
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-[11px] text-text-muted font-numeric flex items-center gap-1">
            <FloppyDisk className="w-3.5 h-3.5 text-success-600" />
            <span>
              {language === 'ar' ? `تم الحفظ منذ ${lastSavedSecs} ثانية` : `Saved ${lastSavedSecs}s ago`}
            </span>
          </span>

          {/* Primary Action Button */}
          {doc.status === 'draft' && (
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="h-9 px-4 rounded bg-primary-action text-white hover:bg-primary-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <PaperPlaneTilt className="w-4 h-4" />
              <span>{language === 'ar' ? 'طلب الاعتماد الداخلي' : 'Request Approval'}</span>
            </button>
          )}

          {doc.status === 'in_review' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRejectAction}
                className="h-9 px-3 rounded border border-danger-action text-danger-action hover:bg-danger-soft text-xs font-semibold transition-colors cursor-pointer"
              >
                {language === 'ar' ? 'رفض وإعادة لمسودة' : 'Reject'}
              </button>
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="h-9 px-4 rounded bg-primary-action text-white hover:bg-primary-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{language === 'ar' ? 'اعتماد المقايسة' : 'Approve Quote'}</span>
              </button>
            </div>
          )}

          {doc.status === 'approved_internal' && (
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="h-9 px-4 rounded bg-primary-action text-white hover:bg-primary-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <PaperPlaneTilt className="w-4 h-4" />
              <span>{language === 'ar' ? 'إرسال العرض للعميل' : 'Send to Client'}</span>
            </button>
          )}

          {doc.status === 'sent' && (
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="h-9 px-4 rounded bg-success-600 text-white hover:bg-success-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <CheckCircle className="w-4 h-4" />
              <span>{language === 'ar' ? 'تسجيل قبول العرض' : 'Record Acceptance'}</span>
            </button>
          )}

          {doc.status === 'accepted' && (
            <div className="relative group">
              <button
                type="button"
                disabled
                className="h-9 px-4 rounded bg-gray-200 text-gray-500 text-xs font-semibold flex items-center gap-1.5 cursor-not-allowed opacity-70"
                title={language === 'ar' ? 'متاح في المرحلة القادمة' : 'Available in the next phase'}
              >
                <FileText className="w-4 h-4" />
                <span>{language === 'ar' ? 'إنشاء عقد مبسط (غير مفعّل)' : 'Create simplified contract (disabled)'}</span>
              </button>
            </div>
          )}

          {/* Client View Link */}
          <button
            type="button"
            onClick={() => navigate(`/estimating/${doc.id}/client-view`)}
            className="h-9 px-3 rounded border border-border bg-card-bg text-text-secondary hover:text-text-primary hover:bg-page-bg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 text-primary-action" />
            <span>{language === 'ar' ? 'عرض العميل / طباعة' : 'Client View / Print'}</span>
          </button>

          {/* Overflow Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="p-2 rounded border border-border text-text-secondary hover:bg-page-bg transition-colors cursor-pointer"
              >
                <DotsThreeVertical className="w-5 h-5" weight="bold" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={isRTL ? 'start' : 'end'} className="w-48">
              <DropdownMenuItem onClick={handleCreateNewVersion}>
                <Copy className="w-4 h-4 me-2 text-info-action" />
                <span>{language === 'ar' ? 'إصدار نسخة جديدة (v2)' : 'New version (v2)'}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/estimating/new', { state: { prefilledItems: doc.items } })}>
                <Copy className="w-4 h-4 me-2 text-primary-action" />
                <span>{language === 'ar' ? 'نسخ المقايسة' : 'Duplicate'}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-danger-action focus:text-danger-action"
                onClick={() => {
                  estimatingRepo.deleteQuote(doc.id);
                  navigate('/estimating');
                }}
              >
                <Trash className="w-4 h-4 me-2" />
                <span>{language === 'ar' ? 'حذف المسودة' : 'Delete draft'}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Validation Errors Alert Box */}
      {validationErrors.length > 0 && (
        <div className="p-3 bg-danger-soft/60 border border-danger-action/30 rounded-[8px] text-xs text-danger-action space-y-1">
          <p className="font-bold flex items-center gap-1.5">
            <WarningCircle className="w-4 h-4" weight="bold" />
            <span>{language === 'ar' ? 'توجد أخطاء في الجدول تمنع طلب الاعتماد:' : 'Incomplete items in table block approval:'}</span>
          </p>
          <ul className="list-disc list-inside space-y-0.5 ps-2 font-numeric text-[11px]">
            {validationErrors.map((e, idx) => (
              <li key={idx}>
                {language === 'ar' ? `الصف ${e.rowIndex + 1}: ${e.message}` : `Row ${e.rowIndex + 1}: ${e.message}`}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 2. Document Meta Data Card */}
      <div className="bg-card-bg border border-border rounded-[8px] p-4 shadow-sm space-y-3 text-xs">
        <h3 className="font-bold text-text-primary pb-2 border-b border-border flex items-center justify-between">
          <span>{language === 'ar' ? 'بيانات العرض والمشروع الأساسية' : 'Document & Project Meta'}</span>
          <span className="text-text-muted font-normal text-[11px]">
            {language === 'ar' ? 'معرّف النظام:' : 'System ID:'} <span className="font-numeric">{doc.id}</span>
          </span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Client select */}
          <div>
            <label className="block font-semibold text-text-secondary mb-1">
              {language === 'ar' ? 'العميل الكريم:' : 'Client:'}
            </label>
            <select
              disabled={isReadOnly}
              value={doc.clientId}
              onChange={(e) => {
                const c = clients.find((x) => x.id === e.target.value);
                if (c) {
                  handleSaveDoc({
                    ...doc,
                    clientId: c.id,
                    clientName: c.name,
                    clientAddress: c.address,
                    clientPhone: c.phone,
                  });
                }
              }}
              className="w-full h-8 px-2 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none cursor-pointer"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Project Name */}
          <div>
            <label className="block font-semibold text-text-secondary mb-1">
              {language === 'ar' ? 'اسم المشروع:' : 'Project Name:'}
            </label>
            <input
              type="text"
              disabled={isReadOnly}
              value={doc.projectName}
              onChange={(e) => handleSaveDoc({ ...doc, projectName: e.target.value })}
              className="w-full h-8 px-2 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
            />
          </div>

          {/* Site */}
          <div>
            <label className="block font-semibold text-text-secondary mb-1">
              {language === 'ar' ? 'موقع التنفيذ:' : 'Site:'}
            </label>
            <input
              type="text"
              disabled={isReadOnly}
              value={doc.site}
              onChange={(e) => handleSaveDoc({ ...doc, site: e.target.value })}
              className="w-full h-8 px-2 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
            />
          </div>

          {/* Execution Days */}
          <div>
            <label className="block font-semibold text-text-secondary mb-1">
              {language === 'ar' ? 'مدة التنفيذ (أيام عمل):' : 'Execution (Days):'}
            </label>
            <input
              type="number"
              disabled={isReadOnly}
              min="1"
              value={doc.executionDays}
              onChange={(e) => handleSaveDoc({ ...doc, executionDays: parseInt(e.target.value, 10) || 1 })}
              className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
            />
          </div>

          {/* Issue Date */}
          <div>
            <label className="block font-semibold text-text-secondary mb-1">
              {language === 'ar' ? 'تاريخ الإصدار:' : 'Issue Date:'}
            </label>
            <input
              type="date"
              disabled={isReadOnly}
              value={doc.issueDate}
              onChange={(e) => handleSaveDoc({ ...doc, issueDate: e.target.value })}
              className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
            />
          </div>

          {/* Valid Until */}
          <div>
            <label className="block font-semibold text-text-secondary mb-1">
              {language === 'ar' ? 'صالح حتى تاريخ:' : 'Valid Until:'}
            </label>
            <input
              type="date"
              disabled={isReadOnly}
              value={doc.validUntil}
              onChange={(e) => handleSaveDoc({ ...doc, validUntil: e.target.value })}
              className="w-full h-8 px-2 font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
            />
          </div>

          {/* Payment terms */}
          <div className="sm:col-span-2">
            <label className="block font-semibold text-text-secondary mb-1">
              {language === 'ar' ? 'شروط وقواعد الدفع:' : 'Payment Terms:'}
            </label>
            <input
              type="text"
              disabled={isReadOnly}
              value={doc.paymentTerms}
              onChange={(e) => handleSaveDoc({ ...doc, paymentTerms: e.target.value })}
              className="w-full h-8 px-2 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
            />
          </div>
        </div>
      </div>

      {/* 3. Items Table Pattern Section */}
      <div className="bg-card-bg border border-border rounded-[8px] p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-primary-action" />
            <h3 className="font-bold text-text-primary text-xs">
              {language === 'ar' ? 'جدول كميات وبنود الأعمال (BOQ Table)' : 'BOQ Items Table'}
            </h3>
          </div>

          {!isReadOnly && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsExcelModalOpen(true)}
                className="h-7 px-2.5 rounded border border-border bg-page-bg text-text-secondary hover:text-text-primary text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ClipboardText className="w-3.5 h-3.5 text-info-action" />
                <span>{language === 'ar' ? 'لصق من Excel' : 'Paste Excel'}</span>
              </button>
              <button
                type="button"
                onClick={handleAddSection}
                className="h-7 px-2.5 rounded border border-border bg-page-bg text-text-secondary hover:text-text-primary text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'إضافة قسم جديد' : 'Add Section'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Sectioned Items Rendering */}
        <div className="space-y-6">
          {sectionedGroups.map(([secName, { items: secItems, totalPiastres }], gIdx) => (
            <div key={secName} className="border border-border/70 rounded-[6px] overflow-hidden">
              {/* Section Subtotal Header Row */}
              <div className="bg-[#FAFBFD] px-3 py-2 border-b border-border flex items-center justify-between font-bold text-xs text-text-primary">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary-action"></span>
                  <span>{secName}</span>
                </span>
                <span className="font-numeric text-primary-action">
                  {language === 'ar' ? 'فرعي القسم: ' : 'Subtotal: '}
                  {formatMoney(totalPiastres)}
                </span>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto min-w-[800px]">
                <table className="w-full text-start border-collapse text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-border text-text-secondary select-none font-semibold text-[11px]">
                    <tr>
                      <th className="py-2 px-2 text-center w-8">#</th>
                      <th className="py-2 px-2 text-start min-w-[180px]">
                        <span>{language === 'ar' ? 'البند والمواصفات' : 'Item & Specs'}</span>
                        <span className="text-danger-action ms-0.5">*</span>
                      </th>
                      <th className="py-2 px-2 text-start w-32">
                        <span>{language === 'ar' ? 'نوع العمل' : 'Work Type'}</span>
                        <span className="text-danger-action ms-0.5">*</span>
                      </th>
                      <th className="py-2 px-2 text-center w-20">
                        <span>{language === 'ar' ? 'الكمية' : 'Qty'}</span>
                        <span className="text-danger-action ms-0.5">*</span>
                      </th>
                      <th className="py-2 px-2 text-start w-20">
                        <span>{language === 'ar' ? 'الوحدة' : 'Unit'}</span>
                        <span className="text-danger-action ms-0.5">*</span>
                      </th>
                      {canViewCost && (
                        <th className="py-2 px-2 text-end w-28 text-text-secondary bg-[#FAFBFD]">
                          <div className="flex items-center justify-end gap-1">
                            <Lock className="w-3 h-3 text-text-muted" />
                            <span>{language === 'ar' ? 'التكلفة (ج.م)' : 'Cost'}</span>
                          </div>
                        </th>
                      )}
                      <th className="py-2 px-2 text-end w-28">
                        <span>{language === 'ar' ? 'سعر الوحدة' : 'Unit Price'}</span>
                        <span className="text-danger-action ms-0.5">*</span>
                      </th>
                      <th className="py-2 px-2 text-end w-28">{language === 'ar' ? 'الإجمالي' : 'Total'}</th>
                      {canViewCost && (
                        <th className="py-2 px-2 text-center w-20 text-text-secondary bg-[#FAFBFD]">
                          <div className="flex items-center justify-center gap-1">
                            <Lock className="w-3 h-3 text-text-muted" />
                            <span>{language === 'ar' ? 'الهامش' : 'Margin'}</span>
                          </div>
                        </th>
                      )}
                      <th className="py-2 px-2 text-center w-16">{language === 'ar' ? 'اختياري' : 'Opt?'}</th>
                      {!isReadOnly && <th className="py-2 px-1 text-center w-8"></th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle bg-card-bg">
                    {secItems.map(({ item, originalIndex }) => {
                      const lineTotal = item.quantity * item.unitPricePiastres;
                      let marginPercent: number | null = null;
                      if (item.estimatedUnitCostPiastres !== undefined && item.unitPricePiastres > 0) {
                        marginPercent = Math.round(
                          ((item.unitPricePiastres - item.estimatedUnitCostPiastres) / item.unitPricePiastres) * 100
                        );
                      }

                      const hasErr = validationErrors.some((e) => e.itemId === item.id);

                      return (
                        <tr
                          key={item.id}
                          className={`hover:bg-page-bg/40 transition-colors ${
                            hasErr ? 'bg-danger-soft/30 border-l-4 border-l-danger-action' : ''
                          }`}
                        >
                          {/* Index */}
                          <td className="py-2 px-2 text-center text-text-muted font-numeric">
                            {originalIndex + 1}
                          </td>

                          {/* Name & Desc */}
                          <td className="py-2 px-2 min-w-[200px]">
                            {isReadOnly ? (
                              <div>
                                <p className="font-bold text-text-primary">{item.name}</p>
                                <p className="text-[11px] text-text-muted">{item.description}</p>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <input
                                  type="text"
                                  value={item.name}
                                  onChange={(e) => handleItemChange(originalIndex, 'name', e.target.value)}
                                  placeholder={language === 'ar' ? 'اسم البند...' : 'Item name...'}
                                  className="w-full h-7 px-2 bg-page-bg/70 border border-border rounded text-xs font-bold text-text-primary focus:bg-card-bg focus:border-primary-action outline-none"
                                />
                                <input
                                  type="text"
                                  value={item.description}
                                  onChange={(e) => handleItemChange(originalIndex, 'description', e.target.value)}
                                  placeholder={language === 'ar' ? 'مواصفات الفنية...' : 'Specs...'}
                                  className="w-full h-6 px-2 bg-page-bg/50 border border-border-subtle rounded text-[11px] text-text-secondary focus:bg-card-bg focus:border-primary-action outline-none"
                                />
                              </div>
                            )}
                          </td>

                          {/* Work Type */}
                          <td className="py-2 px-2">
                            {isReadOnly ? (
                              <span className="px-1.5 py-0.5 rounded bg-secondary-soft text-text-secondary text-[11px]">
                                {item.workType}
                              </span>
                            ) : (
                              <select
                                value={item.workType}
                                onChange={(e) => handleItemChange(originalIndex, 'workType', e.target.value)}
                                className="w-full h-7 px-1 bg-page-bg border border-border rounded text-[11px] text-text-primary focus:border-primary-action outline-none cursor-pointer"
                              >
                                {WORK_TYPES.map((w) => (
                                  <option key={w} value={w}>
                                    {w}
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>

                          {/* Qty */}
                          <td className="py-2 px-2">
                            {isReadOnly ? (
                              <span className="font-numeric font-semibold text-center block">
                                {item.quantity}
                              </span>
                            ) : (
                              <input
                                type="number"
                                min="0.01"
                                step="any"
                                value={item.quantity || ''}
                                onChange={(e) =>
                                  handleItemChange(
                                    originalIndex,
                                    'quantity',
                                    parseFloat(e.target.value) || 0
                                  )
                                }
                                className="w-full h-7 px-1 text-center font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:bg-card-bg focus:border-primary-action outline-none"
                              />
                            )}
                          </td>

                          {/* Unit */}
                          <td className="py-2 px-2">
                            {isReadOnly ? (
                              <span className="text-text-secondary">{item.unit}</span>
                            ) : (
                              <select
                                value={item.unit}
                                onChange={(e) => handleItemChange(originalIndex, 'unit', e.target.value)}
                                className="w-full h-7 px-1 bg-page-bg border border-border rounded text-[11px] text-text-primary focus:border-primary-action outline-none cursor-pointer"
                              >
                                {UNITS.map((u) => (
                                  <option key={u} value={u}>
                                    {u}
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>

                          {/* Cost (view_cost only) */}
                          {canViewCost && (
                            <td className="py-2 px-2">
                              {isReadOnly ? (
                                <span className="font-numeric tabular-nums text-end block text-text-secondary">
                                  {formatMoney(item.estimatedUnitCostPiastres)}
                                </span>
                              ) : (
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  placeholder="0.00"
                                  value={
                                    item.estimatedUnitCostPiastres !== undefined
                                      ? item.estimatedUnitCostPiastres / 100
                                      : ''
                                  }
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    const num = parseFloat(val);
                                    handleItemChange(
                                      originalIndex,
                                      'estimatedUnitCostPiastres',
                                      isNaN(num) ? undefined : Math.round(num * 100)
                                    );
                                  }}
                                  className="w-full h-7 px-1 text-end font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:bg-card-bg focus:border-primary-action outline-none"
                                />
                              )}
                            </td>
                          )}

                          {/* Unit Price */}
                          <td className="py-2 px-2">
                            {isReadOnly ? (
                              <span className="font-numeric tabular-nums font-semibold text-end block text-text-primary">
                                {formatMoney(item.unitPricePiastres)}
                              </span>
                            ) : (
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={item.unitPricePiastres ? item.unitPricePiastres / 100 : ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const num = parseFloat(val);
                                  handleItemChange(
                                    originalIndex,
                                    'unitPricePiastres',
                                    isNaN(num) ? 0 : Math.round(num * 100)
                                  );
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && originalIndex === doc.items.length - 1) {
                                    e.preventDefault();
                                    handleAddItem();
                                  }
                                }}
                                className="w-full h-7 px-1 text-end font-numeric bg-page-bg border border-border rounded text-xs text-text-primary focus:bg-card-bg focus:border-primary-action outline-none"
                              />
                            )}
                          </td>

                          {/* Line Total */}
                          <td className="py-2 px-2 text-end font-numeric font-bold text-text-primary">
                            {item.isOptional ? (
                              <span className="text-text-muted line-through opacity-60">
                                {formatMoney(lineTotal)}
                              </span>
                            ) : (
                              formatMoney(lineTotal)
                            )}
                          </td>

                          {/* Margin % (view_cost only) */}
                          {canViewCost && (
                            <td className="py-2 px-2 text-center">
                              {marginPercent !== null ? (
                                <span className="inline-block px-1.5 py-0.2 rounded text-[10px] font-numeric font-bold bg-slate-100 text-slate-700">
                                  <BidiNumber value={marginPercent} unit="%" />
                                </span>
                              ) : (
                                <span className="text-[10px] text-text-muted italic">غير محدد</span>
                              )}
                            </td>
                          )}

                          {/* Optional flag switch */}
                          <td className="py-2 px-2 text-center">
                            <input
                              type="checkbox"
                              disabled={isReadOnly}
                              checked={Boolean(item.isOptional)}
                              onChange={(e) =>
                                handleItemChange(originalIndex, 'isOptional', e.target.checked)
                              }
                              className="w-4 h-4 text-primary-action accent-primary-action rounded cursor-pointer"
                              title={language === 'ar' ? 'بند اختياري مستبعد من الإجمالي' : 'Optional item'}
                            />
                          </td>

                          {/* Delete row */}
                          {!isReadOnly && (
                            <td className="py-2 px-1 text-center">
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(originalIndex)}
                                disabled={doc.items.length <= 1}
                                className="p-1 rounded text-text-muted hover:text-danger-action transition-colors cursor-pointer disabled:opacity-30"
                              >
                                <Trash className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>

        {/* Action bar for adding items */}
        {!isReadOnly && (
          <div className="pt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => handleAddItem()}
              className="px-3 py-1.5 rounded-[4px] bg-primary-soft text-primary-action hover:bg-primary-100 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" weight="bold" />
              <span>{language === 'ar' ? 'إضافة بند آخر' : 'Add Item'}</span>
            </button>
            <span className="text-[11px] text-text-muted">
              {language === 'ar'
                ? 'اضغط Enter في آخر خلية سعر لإضافة صف تلقائياً'
                : 'Press Enter in last cell to add row'}
            </span>
          </div>
        )}
      </div>

      {/* 4. Totals & Internal Financial Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Internal Cost Card (Permission view_cost ONLY!) */}
        {canViewCost ? (
          <div className="bg-card-bg border border-border rounded-[8px] p-4 shadow-sm space-y-3 font-sans text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-1.5 font-bold text-text-primary">
                <Lock className="w-4 h-4 text-primary-action" />
                <span>{language === 'ar' ? 'تحليل التكلفة والهامش (خاص بالإدارة)' : 'Internal Cost & Margin Analysis'}</span>
              </div>
              {totals.needsOwnerApproval && (
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px] flex items-center gap-1">
                  <ShieldWarning className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'يتطلب موافقة المالك' : 'Needs Owner Approval'}</span>
                </span>
              )}
            </div>

            {/* Internal Calculations */}
            <div className="space-y-2 text-text-secondary">
              <div className="flex justify-between items-center">
                <span>{language === 'ar' ? 'إجمالي التكلفة التقديرية:' : 'Total Estimated Cost:'}</span>
                <span className="font-numeric font-bold text-text-primary">
                  {formatMoney(totals.totalCostPiastres)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span>{language === 'ar' ? 'صافي الربح المتوقع:' : 'Expected Net Profit:'}</span>
                <span className="font-numeric font-extrabold text-success-700">
                  {formatMoney(totals.expectedProfitPiastres)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span>{language === 'ar' ? 'نسبة هامش الربح الإجمالية:' : 'Margin %:'}</span>
                {totals.marginPercent !== null ? (
                  <span
                    className={`font-numeric font-bold px-2 py-0.5 rounded text-xs ${
                      totals.marginPercent < settings.minMarginPercent
                        ? 'bg-danger-soft text-danger-action'
                        : 'bg-success-soft text-success-700'
                    }`}
                  >
                    <BidiNumber value={totals.marginPercent} unit="%" />
                  </span>
                ) : (
                  <span className="text-text-muted italic">غير محدد (توجد تكاليف مجهولة)</span>
                )}
              </div>
            </div>

            {/* Trigger Warnings List if needs owner approval */}
            {totals.needsOwnerApproval && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-[6px] space-y-1 text-[11px] text-amber-900">
                <p className="font-bold flex items-center gap-1">
                  <WarningCircle className="w-4 h-4 text-amber-800" />
                  <span>{language === 'ar' ? 'دواعي اشتراط موافقة المالك:' : 'Approval Triggers:'}</span>
                </p>
                <ul className="list-disc list-inside space-y-0.5 ps-1 text-[10px]">
                  {totals.approvalTriggers.map((trig, idx) => (
                    <li key={idx}>{trig}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          /* Sales Role sees the status "needs owner approval" WITHOUT any cost or margin numbers! */
          <div className="bg-card-bg border border-border rounded-[8px] p-4 shadow-sm flex items-center justify-between font-sans text-xs">
            <div className="flex items-center gap-2">
              <Info className="w-5 h-5 text-info-action" />
              <div>
                <p className="font-bold text-text-primary">
                  {language === 'ar' ? 'حالة الاعتماد المباشر للمقايسة' : 'Direct Approval Status'}
                </p>

                <p className="text-text-muted text-[11px]">
                  {totals.needsOwnerApproval
                    ? language === 'ar'
                      ? 'هذه المقايسة تتطلب موافقة المالك قبل الإرسال للعميل.'
                      : 'This quote requires owner approval before sending.'
                    : language === 'ar'
                    ? 'المقايسة ضمن حدود الصلاحية المباشرة المسموحة.'
                    : 'Within direct approval limits.'}
                </p>
              </div>
            </div>
            {totals.needsOwnerApproval && (
              <span className="px-2.5 py-1 rounded bg-amber-100 text-amber-900 font-bold text-xs border border-amber-300">
                {language === 'ar' ? 'يتطلب موافقة المالك' : 'Needs Owner Approval'}
              </span>
            )}
          </div>
        )}

        {/* Client-Facing Official Totals Card */}
        <div className="bg-card-bg border border-border rounded-[8px] p-4 shadow-sm space-y-2.5 font-sans text-xs">
          <h3 className="font-bold text-text-primary pb-2 border-b border-border">
            {language === 'ar' ? 'إجمالي المقايسة لعرض السعر الرسمى' : 'Official Quotation Totals'}
          </h3>

          <div className="flex justify-between items-center text-text-secondary">
            <span>{language === 'ar' ? 'مجموع البنود الأساسية (قبل الخصم):' : 'Subtotal:'}</span>
            <span className="font-numeric font-semibold text-text-primary">
              {formatMoney(totals.subtotalPiastres)}
            </span>
          </div>

          <div className="flex justify-between items-center text-text-secondary">
            <div className="flex items-center gap-2">
              <span>{language === 'ar' ? 'خصم العرض (%):' : 'Discount (%):'}</span>
              {!isReadOnly && (
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={doc.discountPercent || ''}
                  onChange={(e) =>
                    handleSaveDoc({
                      ...doc,
                      discountPercent: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-14 h-6 px-1 text-center font-numeric border border-border rounded text-xs bg-page-bg text-text-primary"
                />
              )}
            </div>
            <span className="font-numeric font-semibold text-danger-action">
              - {formatMoney(totals.discountPiastres)}
            </span>
          </div>

          <div className="flex justify-between items-center text-text-secondary">
            <div className="flex items-center gap-2">
              <span>
                {language === 'ar'
                  ? `ضريبة القيمة المضافة (${settings.vatPercent}%):`
                  : `VAT (${settings.vatPercent}%):`}
              </span>
              {!isReadOnly && (
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={doc.applyVat}
                    onChange={(e) => handleSaveDoc({ ...doc, applyVat: e.target.checked })}
                    className="w-3.5 h-3.5 text-primary-action rounded"
                  />
                  <span className="text-[10px] text-text-muted">
                    {language === 'ar' ? 'تطبيق الضريبة' : 'Apply VAT'}
                  </span>
                </label>
              )}
            </div>
            <span className="font-numeric font-semibold text-text-primary">
              + {formatMoney(totals.vatPiastres)}
            </span>
          </div>

          <div className="pt-2 border-t-2 border-border flex justify-between items-center text-sm font-bold bg-primary-soft/40 -mx-4 -mb-4 p-4 rounded-b-[8px]">
            <span className="text-primary-action">{language === 'ar' ? 'الإجمالي المطلوب من العميل:' : 'Grand Total:'}</span>
            <span className="font-numeric text-base text-primary-action font-extrabold">
              {formatMoney(totals.grandTotalPiastres)}
            </span>
          </div>
        </div>
      </div>

      {/* 5. Notes & Approval Timeline Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Notes */}
        <div className="bg-card-bg border border-border rounded-[8px] p-4 shadow-sm space-y-3 font-sans text-xs">
          <h3 className="font-bold text-text-primary pb-2 border-b border-border">
            {language === 'ar' ? 'ملاحظات العقد والتعليمات الداخلية' : 'Notes & Instructions'}
          </h3>

          <div>
            <label className="block font-semibold text-text-secondary mb-1">
              {language === 'ar' ? 'ملاحظات تظهر للعميل في كشف الأسعار:' : 'Client Notes (Appears on print):'}
            </label>
            <textarea
              rows={2}
              disabled={isReadOnly}
              value={doc.clientNotes || ''}
              onChange={(e) => handleSaveDoc({ ...doc, clientNotes: e.target.value })}
              className="w-full p-2 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
            />
          </div>

          {canViewCost && (
            <div>
              <label className="block font-semibold text-text-secondary mb-1 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-text-muted" />
                <span>{language === 'ar' ? 'ملاحظات سريّة داخلية (لا تظهر للعميل نهائياً):' : 'Internal Secret Notes:'}</span>
              </label>
              <textarea
                rows={2}
                disabled={isReadOnly}
                value={doc.internalNotes || ''}
                onChange={(e) => handleSaveDoc({ ...doc, internalNotes: e.target.value })}
                className="w-full p-2 bg-page-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none"
              />
            </div>
          )}
        </div>

        {/* Timeline */}
        <div className="bg-card-bg border border-border rounded-[8px] p-4 shadow-sm space-y-3 font-sans text-xs">
          <h3 className="font-bold text-text-primary pb-2 border-b border-border">
            {language === 'ar' ? 'سجل الاعتمادات والحركات' : 'Approval History Log'}
          </h3>

          <div className="space-y-2 max-h-48 overflow-y-auto">
            {doc.approvalHistory.map((h) => (
              <div key={h.id} className="p-2 bg-page-bg/60 border border-border-subtle rounded text-[11px] space-y-0.5">
                <div className="flex items-center justify-between font-bold text-text-primary">
                  <span>{h.action}</span>
                  <span className="font-numeric text-text-muted">{h.timestamp}</span>
                </div>
                <p className="text-text-muted">
                  {h.user} ({h.role})
                </p>
                {h.comment && <p className="text-text-secondary italic">"{h.comment}"</p>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dialog Modals */}
      <PasteExcelModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        onImportItems={(pastedItems) => {
          handleSaveDoc({ ...doc, items: [...doc.items, ...pastedItems] });
        }}
      />

      <AcceptanceDialog
        isOpen={isAcceptModalOpen}
        onClose={() => setIsAcceptModalOpen(false)}
        onConfirm={handleConfirmAccept}
      />

      <RejectionDialog
        isOpen={isRejectModalOpen}
        title={rejectDialogTitle}
        onClose={() => setIsRejectModalOpen(false)}
        onConfirm={handleConfirmReject}
      />
    </div>
  );
}
