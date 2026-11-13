import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowRight,
  FloppyDisk,
  PaperPlaneTilt,
  CheckCircle,
  XCircle,
  Clock,
  WarningCircle,
  Eye,
  Plus,
  Trash,
  FileXls,
  BookOpen,
  FolderPlus,
  Lock,
  CaretDown,
  DotsThreeVertical,
  ArrowsClockwise,
  User,
  MapPin,
  CalendarBlank,
  CreditCard,
  Building,
  Info,
  ShieldCheck,
  NotePencil,
  FileText,
} from '@phosphor-icons/react';
import { AppShell } from '@/src/components/shell/AppShell';
import { PageHeader } from '@/src/components/ui/page-header';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { Select } from '@/src/components/ui/select';
import { Switch } from '@/src/components/ui/switch';
import { Card, CardHeader, CardBody } from '@/src/components/ui/card';
import { BidiNumber } from '@/src/components/ui/bidi-number';
import { ModalDialog, ConfirmDialog } from '@/src/components/patterns/Dialogs';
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
  QuoteItem,
  QuoteSection,
  WorkType,
  WORK_TYPES,
  QuoteUnit,
  QUOTE_UNITS,
  Party,
  LibraryItem,
  formatPiastres,
  toPiastres,
  toEGP,
  hasViewCost,
  estimatingService,
  calculateQuoteFinancials,
  calculateLineItem,
  parseExcelPaste,
  PasteParseResult,
} from '@/src/features/estimating';
import { cn } from '@/src/lib/utils';

export function EstimatingEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isRTL } = useTranslation();
  const { activeRole } = useRole();
  const { addToast } = useToast();

  const canSeeCost = hasViewCost(activeRole);
  const isSiteEngineer = activeRole === 'site_engineer';
  const isNew = !id || id === 'new';

  // Parties & Library items
  const [parties, setParties] = useState<Party[]>([]);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);

  // Document metadata state
  const [quoteId, setQuoteId] = useState<string>('');
  const [quoteNumber, setQuoteNumber] = useState<string>('');
  const [version, setVersion] = useState<number>(1);
  const [status, setStatus] = useState<Quote['status']>('draft');
  const [clientPartyId, setClientPartyId] = useState<string>('');
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [isCustomClientInput, setIsCustomClientInput] = useState<boolean>(false);
  const [projectName, setProjectName] = useState<string>('');
  const [siteLocation, setSiteLocation] = useState<string>('');
  const [issueDate, setIssueDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [validUntil, setValidUntil] = useState<string>(
    new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
  );
  const [executionDays, setExecutionDays] = useState<number>(30);
  const [paymentTerms, setPaymentTerms] = useState<string>(
    '40% دفعة مقدمة عند التعاقد، 40% مستخلصات مرحلية، 20% عند التسليم النهائي'
  );
  const [clientNotes, setClientNotes] = useState<string>(
    'الأسعار تشمل التشوين والنقل والمصناعيات وتنظيف الموقع أولاً بأول. ضمان 12 شهراً على جودة الأعمال.'
  );
  const [internalNotes, setInternalNotes] = useState<string>('');
  const [rejectionReason, setRejectionReason] = useState<string | undefined>();
  const [acceptanceProof, setAcceptanceProof] = useState<string | undefined>();
  const [parentQuoteId, setParentQuoteId] = useState<string | undefined>();
  const [supersededByQuoteId, setSupersededByQuoteId] = useState<string | undefined>();
  const [auditLogs, setAuditLogs] = useState<Quote['auditLogs']>([]);

  // Structure: Sections & Items
  const [sections, setSections] = useState<QuoteSection[]>([]);
  const [items, setItems] = useState<QuoteItem[]>([]);

  // Document-level Financials
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [isVatIncluded, setIsVatIncluded] = useState<boolean>(false);
  const [vatPercent, setVatPercent] = useState<number>(14);

  // Dialog states
  const [isLibraryModalOpen, setIsLibraryModalOpen] = useState(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [excelRawText, setExcelRawText] = useState('');
  const [parsedExcelResult, setParsedExcelResult] = useState<PasteParseResult | null>(null);

  // Section targeting for Library and Excel imports
  const [targetSectionId, setTargetSectionId] = useState<string>('');

  // Quick New Client Modal
  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientAddress, setNewClientAddress] = useState('');
  const [newClientTaxNumber, setNewClientTaxNumber] = useState('');

  // Workflow Dialog states
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
  const [approveComment, setApproveComment] = useState('');
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [rejectComment, setRejectComment] = useState('');
  const [isSendDialogOpen, setIsSendDialogOpen] = useState(false);
  const [isAcceptDialogOpen, setIsAcceptDialogOpen] = useState(false);
  const [acceptComment, setAcceptComment] = useState('');
  const [isClientRejectDialogOpen, setIsClientRejectDialogOpen] = useState(false);
  const [clientRejectComment, setClientRejectComment] = useState('');
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isVersionConfirmOpen, setIsVersionConfirmOpen] = useState(false);

  // Is editing allowed? (Draft mode & not site engineer)
  const isEditable = status === 'draft' && !isSiteEngineer;

  // Load parties and library
  useEffect(() => {
    try {
      setParties(estimatingService.getParties());
      setLibraryItems(estimatingService.getLibraryItems());
    } catch {
      // ignore
    }
  }, []);

  // Load quote data if editing existing
  useEffect(() => {
    if (isNew) {
      // New quote initialization
      setQuoteId(`quote-${Date.now()}`);
      setQuoteNumber(`QT-2025-${String(Math.floor(Math.random() * 9000) + 1000)}`);
      setVersion(1);
      setStatus('draft');
      setSections([
        { id: `sec-1`, quoteId: `quote-${Date.now()}`, title: 'أعمال التأسيس والتجهيزات', order: 1 },
      ]);
      setItems([
        {
          id: `item-1`,
          quoteId: `quote-${Date.now()}`,
          sectionId: `sec-1`,
          name: 'تأسيس وتشطيب نقطة كهرباء فينوس أصلية',
          description: 'مواسير مصطفى محمود مع أسلاك السويدي أصلية وشاسيه ومفاتيح',
          workType: 'كهرباء',
          unit: 'نقطة',
          quantity: 25,
          unitPricePiastres: 28000,
          lineTotalPiastres: 700000,
          estimatedUnitCostPiastres: canSeeCost ? 19000 : undefined,
          estimatedTotalCostPiastres: canSeeCost ? 475000 : undefined,
          marginPercent: canSeeCost ? 32.1 : undefined,
          isOptional: false,
          order: 1,
        },
        {
          id: `item-2`,
          quoteId: `quote-${Date.now()}`,
          sectionId: `sec-1`,
          name: 'دهان بلاستيك نصف لامع جوتن فينومستك',
          description: 'وشين سيلر + 3 سكينات معجون دايتون + 2 وش تشطيب ناعم ألوان معتمدة',
          workType: 'دهانات',
          unit: 'م²',
          quantity: 120,
          unitPricePiastres: 14000,
          lineTotalPiastres: 1680000,
          estimatedUnitCostPiastres: canSeeCost ? 9000 : undefined,
          estimatedTotalCostPiastres: canSeeCost ? 1080000 : undefined,
          marginPercent: canSeeCost ? 35.7 : undefined,
          isOptional: false,
          order: 2,
        },
      ]);
    } else {
      const existing = estimatingService.getQuoteById(id, activeRole);
      if (!existing) {
        addToast({ title: 'خطأ', description: 'المقايسة غير موجودة', color: 'danger' });
        navigate('/estimating');
        return;
      }
      setQuoteId(existing.id);
      setQuoteNumber(existing.number);
      setVersion(existing.version);
      setStatus(existing.status);
      setClientPartyId(existing.clientPartyId);
      setClientName(existing.clientName);
      setProjectName(existing.projectName);
      setSiteLocation(existing.siteLocation);
      setIssueDate(existing.issueDate);
      setValidUntil(existing.validUntil);
      setExecutionDays(existing.executionDays);
      setPaymentTerms(existing.paymentTerms);
      setClientNotes(existing.clientNotes || '');
      setInternalNotes(existing.internalNotes || '');
      setSections(existing.sections || []);
      setItems(existing.items || []);
      setDiscountPercent(existing.discountPercent || 0);
      setIsVatIncluded(existing.isVatIncluded || false);
      setVatPercent(existing.vatPercent || 14);
      setRejectionReason(existing.rejectionReason);
      setAcceptanceProof(existing.acceptanceProof);
      setParentQuoteId(existing.parentQuoteId);
      setSupersededByQuoteId(existing.supersededByQuoteId);
      setAuditLogs(existing.auditLogs || []);
    }
  }, [id, activeRole]);

  // Sync client name when selecting party
  const handleClientPartyChange = (partyId: string) => {
    setClientPartyId(partyId);
    const found = parties.find((p) => p.id === partyId);
    if (found) {
      setClientName(found.name);
      if (found.address && !siteLocation) {
        setSiteLocation(found.address);
      }
    }
  };

  // Live financials calculation
  const financials = useMemo(() => {
    const settings = estimatingService.getSettings();
    return calculateQuoteFinancials({
      items,
      discountPercent,
      isVatIncluded,
      vatPercent,
      settings,
    });
  }, [items, discountPercent, isVatIncluded, vatPercent]);

  // Handle line item updates
  const handleUpdateItem = (itemId: string, patch: Partial<QuoteItem>) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const updated = { ...item, ...patch };

        // Recalculate line total & margin if quantity or price changed
        const qty = updated.quantity;
        const price = updated.unitPricePiastres;
        const cost = updated.estimatedUnitCostPiastres;

        const calculated = calculateLineItem(qty, price, cost);
        updated.lineTotalPiastres = calculated.lineTotalPiastres;
        if (canSeeCost) {
          updated.estimatedTotalCostPiastres = calculated.estimatedTotalCostPiastres;
          updated.marginPercent = calculated.marginPercent;
        }

        return updated;
      })
    );
  };

  // Add Item
  const handleAddItem = (sectionId?: string) => {
    const defaultSection = sectionId || (sections.length > 0 ? sections[0].id : undefined);
    const newItem: QuoteItem = {
      id: `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      quoteId,
      sectionId: defaultSection,
      name: '',
      description: '',
      workType: 'دهانات',
      unit: 'م²',
      quantity: 1,
      unitPricePiastres: 0,
      lineTotalPiastres: 0,
      estimatedUnitCostPiastres: canSeeCost ? 0 : undefined,
      estimatedTotalCostPiastres: canSeeCost ? 0 : undefined,
      marginPercent: undefined,
      isOptional: false,
      order: items.length + 1,
    };
    setItems((prev) => [...prev, newItem]);
  };

  // Delete Item
  const handleDeleteItem = (itemId: string) => {
    setItems((prev) => prev.filter((it) => it.id !== itemId));
  };

  // Add Section
  const handleAddSection = () => {
    const newSection: QuoteSection = {
      id: `sec-${Date.now()}`,
      quoteId,
      title: `قسم أعمال جديد ${sections.length + 1}`,
      order: sections.length + 1,
    };
    setSections((prev) => [...prev, newSection]);
  };

  // Delete Section
  const handleDeleteSection = (sectionId: string) => {
    setSections((prev) => prev.filter((s) => s.id !== sectionId));
    // Move items to unsectioned
    setItems((prev) =>
      prev.map((it) => (it.sectionId === sectionId ? { ...it, sectionId: undefined } : it))
    );
  };

  // Add from Library with explicit section targeting
  const handleSelectLibraryItem = (libItem: LibraryItem, sectionIdOverride?: string) => {
    // Determine section: override > targetSectionId > first section > undefined
    const chosenSectionId =
      sectionIdOverride !== undefined
        ? sectionIdOverride
        : targetSectionId || (sections.length > 0 ? sections[0].id : undefined);

    const newItem: QuoteItem = {
      id: `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      quoteId,
      sectionId: chosenSectionId || undefined,
      name: libItem.name,
      description: `توريد وتنفيذ طبقا لأصول الصناعة والمواصفات القياسية`,
      workType: libItem.workType,
      unit: libItem.unit,
      quantity: 1,
      unitPricePiastres: libItem.defaultPricePiastres,
      lineTotalPiastres: libItem.defaultPricePiastres,
      estimatedUnitCostPiastres: canSeeCost ? libItem.estimatedCostPiastres : undefined,
      estimatedTotalCostPiastres: canSeeCost ? libItem.estimatedCostPiastres : undefined,
      marginPercent:
        canSeeCost && libItem.estimatedCostPiastres
          ? Math.round(
              ((libItem.defaultPricePiastres - libItem.estimatedCostPiastres) /
                libItem.defaultPricePiastres) *
                100
            )
          : undefined,
      isOptional: false,
      order: items.length + 1,
    };
    setItems((prev) => [...prev, newItem]);
    setIsLibraryModalOpen(false);
    addToast({ title: 'تمت الإضافة', description: `تمت إضافة بند (${libItem.name}) بنجاح`, color: 'success' });
  };

  // Handle Excel paste append with section targeting
  const handleAppendExcelItems = () => {
    if (!parsedExcelResult || parsedExcelResult.validItems.length === 0) return;
    const chosenSectionId = targetSectionId || (sections.length > 0 ? sections[0].id : undefined);

    const importedItems: QuoteItem[] = parsedExcelResult.validItems.map((row, idx) => ({
      id: `item-${Date.now()}-${idx}`,
      quoteId,
      sectionId: chosenSectionId || undefined,
      name: row.name,
      description: row.description || '',
      workType: row.workType,
      unit: row.unit,
      quantity: row.quantity,
      unitPricePiastres: row.unitPricePiastres,
      lineTotalPiastres: row.lineTotalPiastres,
      estimatedUnitCostPiastres: canSeeCost ? row.estimatedUnitCostPiastres : undefined,
      estimatedTotalCostPiastres: canSeeCost ? row.estimatedTotalCostPiastres : undefined,
      marginPercent: canSeeCost ? row.marginPercent : undefined,
      isOptional: false,
      order: items.length + idx + 1,
    }));

    setItems((prev) => [...prev, ...importedItems]);
    setIsExcelModalOpen(false);
    setExcelRawText('');
    setParsedExcelResult(null);
    addToast({
      title: 'تم استيراد البنود',
      description: `تم إلحاق ${importedItems.length} بنود بنجاح إلى المقايسة`,
      color: 'success',
    });
  };

  // Handle Quick Client Creation
  const handleSaveNewClient = () => {
    if (!newClientName.trim()) {
      addToast({ title: 'خطأ', description: 'اسم العميل مطلوب', color: 'danger' });
      return;
    }

    const newParty: Party = {
      id: `party-client-${Date.now()}`,
      name: newClientName.trim(),
      phone: newClientPhone.trim() || '—',
      address: newClientAddress.trim(),
      taxNumber: newClientTaxNumber.trim() || undefined,
      role: 'client',
    };

    const res = estimatingService.saveParty(newParty, activeRole);
    if (res.success && res.party) {
      setParties((prev) => [res.party!, ...prev]);
      setClientPartyId(res.party.id);
      setClientName(res.party.name);
      if (res.party.address && !siteLocation) {
        setSiteLocation(res.party.address);
      }
      addToast({
        title: 'تم تسجيل العميل بنجاح',
        description: `تم حفظ (${res.party.name}) واختياره للمقايسة الحالية`,
        color: 'success',
      });
      setIsNewClientModalOpen(false);
      setNewClientName('');
      setNewClientPhone('');
      setNewClientAddress('');
      setNewClientTaxNumber('');
    } else {
      addToast({ title: 'خطأ', description: res.error || 'تعذر حفظ العميل', color: 'danger' });
    }
  };

  // Save Draft API call
  const handleSaveDraft = (silent = false) => {
    if (!clientName.trim() || !projectName.trim()) {
      addToast({
        title: 'بيانات ناقصة',
        description: 'يرجى إدخال اسم العميل واسم المشروع قبل الحفظ',
        color: 'danger',
      });
      return false;
    }

    const payload: Partial<Quote> & { clientPartyId: string; clientName: string; projectName: string } = {
      id: quoteId,
      number: quoteNumber,
      version,
      clientPartyId: clientPartyId || 'party-client-1',
      clientName,
      projectName,
      siteLocation,
      issueDate,
      validUntil,
      executionDays,
      paymentTerms,
      clientNotes,
      internalNotes: canSeeCost ? internalNotes : undefined,
      sections,
      items,
      discountPercent,
      isVatIncluded,
      vatPercent,
    };

    const res = estimatingService.saveDraft(payload, activeRole, 'المستخدم');
    if (res.success && res.quote) {
      if (!silent) {
        addToast({
          title: 'تم حفظ المسودة',
          description: `تم حفظ (${res.quote.number} · v${res.quote.version}) بنجاح`,
          color: 'success',
        });
      }
      if (isNew) {
        navigate(`/estimating/${res.quote.id}`, { replace: true });
      }
      return true;
    } else {
      addToast({
        title: 'خطأ أثناء الحفظ',
        description: res.error || 'تعذر حفظ المسودة',
        color: 'danger',
      });
      return false;
    }
  };

  // Workflow Handlers
  const handleRequestApproval = () => {
    const saved = handleSaveDraft(true);
    if (!saved) return;

    const res = estimatingService.requestApproval(quoteId, activeRole, 'المستخدم');
    if (res.success && res.quote) {
      addToast({
        title: 'تم إرسال المقايسة للمراجعة',
        description: 'تم تحويل حالة المقايسة إلى قيد المراجعة بنجاح',
        color: 'info',
      });
      setStatus('in_review');
      setAuditLogs(res.quote.auditLogs);
    } else {
      addToast({ title: 'تعذر الإرسال', description: res.error, color: 'danger' });
    }
  };

  const handleApproveInternal = () => {
    const res = estimatingService.approveInternal(quoteId, activeRole, 'المهندس المعتمد', approveComment);
    if (res.success && res.quote) {
      addToast({
        title: 'تم الاعتماد بنجاح',
        description: 'تم اعتماد المقايسة داخلياً وجاهزة للإرسال للعميل',
        color: 'success',
      });
      setStatus('approved_internal');
      setAuditLogs(res.quote.auditLogs);
      setIsApproveDialogOpen(false);
      setApproveComment('');
    } else {
      addToast({ title: 'خطأ', description: res.error, color: 'danger' });
    }
  };

  const handleRejectInternal = () => {
    if (!rejectComment.trim()) {
      addToast({ title: 'حقل إجباري', description: 'سبب الرفض مطلوب لإعادة المقايسة', color: 'danger' });
      return;
    }
    const res = estimatingService.rejectInternal(quoteId, activeRole, rejectComment, 'المدير المراجع');
    if (res.success && res.quote) {
      addToast({
        title: 'تمت إعادة المقايسة',
        description: 'تمت إعادة المقايسة إلى مسودة مع تسجيل سبب الرفض',
        color: 'warning',
      });
      setStatus('draft');
      setRejectionReason(rejectComment);
      setAuditLogs(res.quote.auditLogs);
      setIsRejectDialogOpen(false);
      setRejectComment('');
    } else {
      addToast({ title: 'خطأ', description: res.error, color: 'danger' });
    }
  };

  const handleSendToClient = () => {
    const res = estimatingService.sendQuote(quoteId, activeRole, 'مسؤول المبيعات');
    if (res.success && res.quote) {
      addToast({
        title: 'تم إرسال العرض وتجميد النسخة',
        description: 'أصبحت النسخة مجمدة ورسمية ولا يمكن تعديلها مباشرة إلا بنسخة v2',
        color: 'success',
      });
      setStatus('sent');
      setAuditLogs(res.quote.auditLogs);
      setIsSendDialogOpen(false);
    } else {
      addToast({ title: 'خطأ', description: res.error, color: 'danger' });
    }
  };

  const handleMarkAccepted = () => {
    if (!acceptComment.trim()) {
      addToast({ title: 'مطلوب إثبات', description: 'يرجى كتابة ملاحظة أو رقم محضر القبول', color: 'danger' });
      return;
    }
    const res = estimatingService.markAccepted(quoteId, activeRole, acceptComment, 'مسؤول المبيعات');
    if (res.success && res.quote) {
      addToast({
        title: 'تم تسجيل القبول',
        description: 'تم تحويل حالة المقايسة إلى مقبولة بنجاح',
        color: 'success',
      });
      setStatus('accepted');
      setAcceptanceProof(acceptComment);
      setAuditLogs(res.quote.auditLogs);
      setIsAcceptDialogOpen(false);
      setAcceptComment('');
    } else {
      addToast({ title: 'خطأ', description: res.error, color: 'danger' });
    }
  };

  const handleMarkRejected = () => {
    if (!clientRejectComment.trim()) {
      addToast({ title: 'مطلوب سبب الرفض', description: 'يرجى تدوين سبب رفض العميل', color: 'danger' });
      return;
    }
    const res = estimatingService.markRejected(quoteId, activeRole, clientRejectComment, 'مسؤول المبيعات');
    if (res.success && res.quote) {
      addToast({
        title: 'تم تسجيل رفض العميل',
        description: 'تم تسجيل رفض العرض وحفظ أسباب العميل',
        color: 'warning',
      });
      setStatus('rejected');
      setRejectionReason(clientRejectComment);
      setAuditLogs(res.quote.auditLogs);
      setIsClientRejectDialogOpen(false);
      setClientRejectComment('');
    } else {
      addToast({ title: 'خطأ', description: res.error, color: 'danger' });
    }
  };

  const handleCreateNewVersion = () => {
    const res = estimatingService.createNewVersion(quoteId, activeRole, 'المستخدم');
    if (res.success && res.newQuote) {
      addToast({
        title: 'تم إنشاء نسخة جديدة',
        description: `تم توليد النسخة (${res.newQuote.number} · v${res.newQuote.version}) كمسودة جديدة قابلة للتعديل`,
        color: 'success',
      });
      setIsVersionConfirmOpen(false);
      navigate(`/estimating/${res.newQuote.id}`);
    } else {
      addToast({ title: 'خطأ', description: res.error, color: 'danger' });
      setIsVersionConfirmOpen(false);
    }
  };

  const handleDeleteDraft = () => {
    const res = estimatingService.deleteDraft(quoteId, activeRole);
    if (res.success) {
      addToast({ title: 'تم الحذف', description: 'تم حذف المسودة بنجاح', color: 'success' });
      setIsDeleteConfirmOpen(false);
      navigate('/estimating');
    } else {
      addToast({ title: 'خطأ', description: res.error, color: 'danger' });
      setIsDeleteConfirmOpen(false);
    }
  };

  // Status badge styling helper
  const renderStatusBadge = () => {
    switch (status) {
      case 'draft':
        return <Badge variant="soft" color="secondary" size="md">مسودة</Badge>;
      case 'in_review':
        return <Badge variant="soft" color="info" size="md">قيد المراجعة</Badge>;
      case 'approved_internal':
        return <Badge variant="soft" color="primary" size="md">معتمدة داخلياً</Badge>;
      case 'sent':
        return <Badge variant="soft" color="warning" size="md">مُرسلة للعميل (مجمدة)</Badge>;
      case 'accepted':
        return <Badge variant="soft" color="success" size="md">مقبولة من العميل</Badge>;
      case 'rejected':
        return <Badge variant="soft" color="danger" size="md">مرفوضة</Badge>;
      case 'superseded':
        return <Badge variant="soft" color="secondary" size="md">مستبدلة بنسخة أحدث</Badge>;
      default:
        return <Badge variant="soft" color="secondary" size="md">{status}</Badge>;
    }
  };

  return (
    <AppShell>
      <div className="space-y-5 pb-16 font-sans">
        {/* Top Header & Breadcrumb */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-4">
          <div className="flex items-center gap-3">
            <Link
              to="/estimating"
              className="p-1.5 rounded-sm hover:bg-page-bg text-text-muted hover:text-text-primary transition-colors cursor-pointer"
              title="العودة لقائمة المقايسات"
            >
              <ArrowRight className="w-5 h-5" weight="bold" />
            </Link>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-bold text-text-primary">
                  {quoteNumber ? `${quoteNumber} · v${version}` : 'مقايسة أعمال جديدة'}
                </h1>
                {renderStatusBadge()}
                {status === 'draft' && financials.needsOwnerApproval && (
                  <Badge variant="soft" color="warning" size="sm">
                    تتطلب موافقة المالك
                  </Badge>
                )}
              </div>
              <p className="text-xs text-text-muted mt-0.5">
                {clientName ? `${clientName} — ${projectName || 'مشروع جديد'}` : 'إنشاء وتعديل المقايسة وعرض السعر'}
              </p>
            </div>
          </div>

          {/* Action Toolbar (Secondary actions only) */}
          <div className="flex items-center gap-2">
            {!isNew && (
              <Button
                variant="outline"
                color="secondary"
                size="sm"
                startIcon={<Eye className="w-4 h-4 text-info-action" />}
                onClick={() => navigate(`/estimating/${quoteId}/client-view`)}
              >
                معاينة العميل (PDF)
              </Button>
            )}

            {/* Print / Download (Icons only as in Admindek details view) */}
            {!isNew && (
              <div className="flex items-center gap-1 border-s border-border/60 ms-2 ps-2">
                <button 
                  title="تحديث البيانات"
                  className="p-2 text-text-muted hover:text-primary-action transition-colors cursor-pointer"
                >
                  <ArrowsClockwise className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Informational Status Banners */}
        {status === 'superseded' && (
          <div className="p-3.5 rounded-sm bg-secondary-soft border border-secondary-200 flex items-center justify-between text-xs text-secondary-800">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-secondary-600 shrink-0" weight="bold" />
              <span>هذه النسخة مستبدلة بنسخة أحدث وتم تجميدها كسجل تاريخي.</span>
            </div>
            {supersededByQuoteId && (
              <Button
                variant="outline"
                color="secondary"
                size="sm"
                onClick={() => navigate(`/estimating/${supersededByQuoteId}`)}
              >
                الانتقال للنسخة الأحدث
              </Button>
            )}
          </div>
        )}

        {parentQuoteId && status === 'draft' && (
          <div className="p-3 rounded-sm bg-primary-soft/40 border border-primary-200/50 flex items-center gap-2 text-xs text-primary-800">
            <ArrowsClockwise className="w-4 h-4 text-primary-600 shrink-0" weight="bold" />
            <span>هذه المسودة منسوخة ومحدثة من نسخة سابقة ومستقلة عنها مالياً.</span>
          </div>
        )}

        {rejectionReason && (status === 'draft' || status === 'rejected') && (
          <div className="p-3.5 rounded-sm bg-danger-soft border border-danger-200 text-xs text-danger-900 flex items-start gap-2.5">
            <XCircle className="w-5 h-5 text-danger-action shrink-0 mt-0.5" weight="fill" />
            <div>
              <p className="font-bold">ملاحظات الرفض / سبب الإعادة:</p>
              <p className="mt-0.5 leading-relaxed">{rejectionReason}</p>
            </div>
          </div>
        )}

        {acceptanceProof && status === 'accepted' && (
          <div className="p-3.5 rounded-sm bg-success-soft border border-success-200 text-xs text-success-900 flex items-start gap-2.5">
            <CheckCircle className="w-5 h-5 text-success-action shrink-0 mt-0.5" weight="fill" />
            <div>
              <p className="font-bold">إثبات قبول العميل:</p>
              <p className="mt-0.5 leading-relaxed">{acceptanceProof}</p>
            </div>
          </div>
        )}

        {financials.needsOwnerApproval && (
          <div className="p-3.5 rounded-sm bg-warning-soft border border-warning-200 text-xs text-warning-900 flex items-start gap-2.5">
            <WarningCircle className="w-5 h-5 text-warning-700 shrink-0 mt-0.5" weight="fill" />
            <div className="flex-1">
              <p className="font-bold">استثناء يتطلب اعتماد المالك مباشرة:</p>
              {canSeeCost ? (
                <ul className="list-disc list-inside mt-1 space-y-0.5 text-warning-800">
                  {financials.ownerApprovalReasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1">
                  تحتوي المقايسة على شروط خاصة (خصم أو تسعير) تتطلب موافقة المالك قبل الإرسال.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Section 1: Main Metadata & Client/Company (Admindek Reference Style) */}
        <Card className="overflow-visible">
          <CardBody className="space-y-6">
            {/* Top Row: General Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5 items-end border-b border-border/40 pb-5">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">رقم المقايسة</label>
                <div className="font-numeric font-bold text-sm bg-slate-50 px-3 py-2 rounded-[3px] border border-border/60">
                  {quoteNumber || '—'}
                </div>
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">حالة العرض</label>
                <div className="w-full">
                   {isEditable ? (
                    <Select
                      className="h-9"
                      value={status}
                      onValueChange={(val) => setStatus(val as any)}
                      options={[
                        { value: 'draft', label: 'مسودة (Draft)' },
                        { value: 'in_review', label: 'قيد المراجعة' },
                        { value: 'approved_internal', label: 'معتمد داخلياً' },
                      ]}
                    />
                   ) : (
                    <div className="h-9 flex items-center px-3 bg-slate-50 rounded-[3px] border border-border/60">
                      {renderStatusBadge()}
                    </div>
                   )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-1">
                  <CalendarBlank className="w-3.5 h-3.5" />
                  <span>تاريخ الإصدار</span>
                </label>
                <Input
                  type="date"
                  className="h-9"
                  value={issueDate}
                  disabled={!isEditable}
                  onChange={(e) => setIssueDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-1">
                  <CalendarBlank className="w-3.5 h-3.5" />
                  <span>صالح حتى</span>
                </label>
                <Input
                  type="date"
                  className="h-9"
                  value={validUntil}
                  disabled={!isEditable}
                  onChange={(e) => setValidUntil(e.target.value)}
                />
              </div>
            </div>

            {/* Second Row: From / To (Client) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {/* FROM (Our Company) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">من الطرف:</label>
                  {isEditable && (
                    <button className="text-[11px] font-bold text-primary-action hover:underline flex items-center gap-1 cursor-pointer uppercase">
                      <ArrowsClockwise className="w-3 h-3" weight="bold" />
                      <span>تغيير</span>
                    </button>
                  )}
                </div>
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-[4px] bg-primary-action/10 flex items-center justify-center text-primary-action shrink-0">
                    <Building className="w-6 h-6" weight="light" />
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="font-bold text-text-primary text-base">شركة التشطيبات الحديثة</h4>
                    <p className="text-xs text-text-secondary">القاهرة، التجمع الخامس</p>
                    <p className="text-xs text-text-secondary">+20 123 456 7890</p>
                  </div>
                </div>
              </div>

              {/* TO (Client) */}
              <div className="space-y-3 border-s border-border/40 ps-0 md:ps-10">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">إلى العميل:</label>
                  {isEditable && (
                    <button 
                      onClick={() => setIsNewClientModalOpen(true)}
                      className="text-[11px] font-bold text-primary-action hover:underline flex items-center gap-1 cursor-pointer uppercase"
                    >
                      <Plus className="w-3 h-3" weight="bold" />
                      <span>{clientName ? 'تغيير' : 'إضافة'}</span>
                    </button>
                  )}
                </div>
                {clientName ? (
                  <div className="flex gap-4">
                    <div className="w-12 h-12 rounded-[4px] bg-secondary-100 flex items-center justify-center text-secondary-600 shrink-0">
                      <User className="w-6 h-6" weight="light" />
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="font-bold text-text-primary text-base">{clientName}</h4>
                      <p className="text-xs text-text-secondary">{siteLocation || 'عنوان العميل غير محدد'}</p>
                      <p className="text-xs text-text-secondary">{clientPhone !== '—' ? clientPhone : 'بدون هاتف'}</p>
                    </div>
                  </div>
                ) : (
                  <div 
                    onClick={() => isEditable && setIsNewClientModalOpen(true)}
                    className="h-12 border border-dashed border-border rounded-[4px] flex items-center justify-center text-text-muted text-xs hover:border-primary-action hover:text-primary-action cursor-pointer transition-all"
                  >
                    + اضغط لإضافة أو اختيار عميل
                  </div>
                )}
              </div>
            </div>
            
            {/* Third Row: Project & Additional Fields */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-border/40">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">اسم المشروع</label>
                <Input
                  className="h-9"
                  placeholder="مثال: تشطيب فيلا 4B"
                  value={projectName}
                  disabled={!isEditable}
                  onChange={(e) => setProjectName(e.target.value)}
                  startIcon={<Building className="w-4 h-4" />}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">موقع التنفيذ</label>
                <Input
                  className="h-9"
                  placeholder="مثال: مدينتي، المجموعة 12"
                  value={siteLocation}
                  disabled={!isEditable}
                  onChange={(e) => setSiteLocation(e.target.value)}
                  startIcon={<MapPin className="w-4 h-4" />}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">شروط الدفع</label>
                <Input
                  className="h-9"
                  placeholder="مثال: 40% مقدم..."
                  value={paymentTerms}
                  disabled={!isEditable}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  startIcon={<CreditCard className="w-4 h-4" />}
                />
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Section 2: Items & Sections Table */}
        <Card>
          <CardHeader
            className="pb-3"
            title={
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary-action" weight="light" />
                <span>جدول بنود الأعمال والمقايسة</span>
              </div>
            }
            subtitle={`إجمالي البنود: ${items.length} بند ${sections.length > 0 ? `موزعة على ${sections.length} أقسام` : ''}`}
            action={
              isEditable && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    variant="soft"
                    color="primary"
                    size="sm"
                    startIcon={<BookOpen className="w-3.5 h-3.5" weight="bold" />}
                    onClick={() => setIsLibraryModalOpen(true)}
                  >
                    من المكتبة
                  </Button>
                  <Button
                    variant="soft"
                    color="secondary"
                    size="sm"
                    startIcon={<FileXls className="w-3.5 h-3.5" weight="bold" />}
                    onClick={() => setIsExcelModalOpen(true)}
                  >
                    لصق من Excel
                  </Button>
                  <Button
                    variant="soft"
                    color="secondary"
                    size="sm"
                    startIcon={<FolderPlus className="w-3.5 h-3.5" weight="bold" />}
                    onClick={handleAddSection}
                  >
                    إضافة قسم
                  </Button>
                  <Button
                    variant="solid"
                    color="primary"
                    size="sm"
                    startIcon={<Plus className="w-3.5 h-3.5" weight="bold" />}
                    onClick={() => handleAddItem()}
                  >
                    إضافة بند
                  </Button>
                </div>
              )
            }
          />
          <CardBody className="p-0">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-start border-collapse text-xs min-w-[850px]">
                <thead className="bg-[#f8f9fa] border-b border-border text-text-secondary select-none font-semibold">
                  <tr>
                    <th className="py-2 px-3 text-center w-12 border-e border-border/40">#</th>
                    <th className="py-2 px-3 text-start min-w-[200px] border-e border-border/40">
                      <span>بيان البند والمواصفات</span>
                      {isEditable && <span className="text-danger-500 ms-0.5">*</span>}
                    </th>
                    <th className="py-2 px-3 text-start w-32 border-e border-border/40">
                      <span>نوع العمل</span>
                      {isEditable && <span className="text-danger-500 ms-0.5">*</span>}
                    </th>
                    <th className="py-2 px-3 text-center w-24 border-e border-border/40">الكمية</th>
                    <th className="py-2 px-3 text-start w-24 border-e border-border/40">الوحدة</th>
                    {canSeeCost && (
                      <th className="py-2 px-3 text-end min-w-[110px] whitespace-nowrap bg-slate-100/50 border-e border-border/40">
                        <div className="flex items-center justify-end gap-1 text-secondary-800 whitespace-nowrap">
                          <Lock className="w-3.5 h-3.5 text-text-muted shrink-0" weight="bold" />
                          <span>التكلفة</span>
                        </div>
                      </th>
                    )}
                    <th className="py-2 px-3 text-end min-w-[110px] whitespace-nowrap border-e border-border/40">
                      <span>سعر البيع</span>
                      {isEditable && <span className="text-danger-500 ms-0.5">*</span>}
                    </th>
                    <th className="py-2 px-3 text-end w-32 whitespace-nowrap border-e border-border/40 bg-slate-100/30 text-text-primary">إجمالي البند</th>
                    {canSeeCost && (
                      <th className="py-2 px-3 text-center min-w-[110px] whitespace-nowrap bg-slate-100/50 border-e border-border/40">
                        <div className="flex items-center justify-center gap-1 text-secondary-800 whitespace-nowrap">
                          <Lock className="w-3.5 h-3.5 text-text-muted shrink-0" weight="bold" />
                          <span className="whitespace-nowrap">الهامش&nbsp;%</span>
                        </div>
                      </th>
                    )}
                    <th className="py-2 px-3 text-center w-20 border-e border-border/40">اختياري</th>
                    {isEditable && <th className="py-2 px-2 text-center w-12"></th>}
                  </tr>
                </thead>

                <tbody className="divide-y divide-border/60 bg-card-bg">
                  {/* Group items by section or render flat */}
                  {sections.length > 0 ? (
                    sections.map((section, sIdx) => {
                      const sectionItems = items.filter((it) => it.sectionId === section.id);
                      const sectionTotal = sectionItems
                        .filter((it) => !it.isOptional)
                        .reduce((sum, it) => sum + it.lineTotalPiastres, 0);

                      return (
                        <React.Fragment key={section.id}>
                          {/* Section Header Row */}
                          <tr className="bg-slate-100/70 border-y border-border/80">
                            <td colSpan={canSeeCost ? 10 : 8} className="py-2 px-3">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 flex-1 max-w-md">
                                  <span className="font-bold text-text-primary text-xs shrink-0">
                                    {sIdx + 1}.
                                  </span>
                                  {isEditable ? (
                                    <input
                                      type="text"
                                      value={section.title}
                                      onChange={(e) => {
                                        const newTitle = e.target.value;
                                        setSections((prev) =>
                                          prev.map((s) =>
                                            s.id === section.id ? { ...s, title: newTitle } : s
                                          )
                                        );
                                      }}
                                      className="font-bold text-text-primary bg-transparent border-b border-dashed border-border hover:border-primary-action focus:border-primary-action outline-none px-1 text-xs w-full"
                                    />
                                  ) : (
                                    <span className="font-bold text-text-primary text-xs">
                                      {section.title}
                                    </span>
                                  )}
                                  <span className="text-[11px] text-text-muted">
                                    ({sectionItems.length} بنود)
                                  </span>
                                </div>

                                <div className="flex items-center gap-3">
                                  <span className="text-xs text-text-secondary font-numeric">
                                    مجموع القسم: <strong className="text-text-primary font-bold">{formatPiastres(sectionTotal)} ج.م</strong>
                                  </span>
                                  {isEditable && (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleAddItem(section.id)}
                                        className="p-1 rounded text-primary-action hover:bg-primary-soft text-xs flex items-center gap-0.5 cursor-pointer font-medium"
                                        title="إضافة بند لهذا القسم"
                                      >
                                        <Plus className="w-3.5 h-3.5" weight="bold" />
                                        <span>بند</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setTargetSectionId(section.id);
                                          setIsLibraryModalOpen(true);
                                        }}
                                        className="p-1 rounded text-secondary-800 hover:bg-secondary-soft text-xs flex items-center gap-0.5 cursor-pointer font-medium"
                                        title="إضافة بند من المكتبة لهذا القسم"
                                      >
                                        <BookOpen className="w-3.5 h-3.5" weight="bold" />
                                        <span>من المكتبة</span>
                                      </button>
                                      {sections.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteSection(section.id)}
                                          className="p-1 rounded text-text-muted hover:text-danger-action hover:bg-danger-soft cursor-pointer"
                                          title="حذف هذا القسم"
                                        >
                                          <Trash className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>

                          {/* Section Item Rows */}
                          {sectionItems.map((item, itemIdx) => (
                            <ItemRow
                              key={item.id}
                              index={`${sIdx + 1}.${itemIdx + 1}`}
                              item={item}
                              isEditable={isEditable}
                              canSeeCost={canSeeCost}
                              onUpdate={(patch) => handleUpdateItem(item.id, patch)}
                              onDelete={() => handleDeleteItem(item.id)}
                            />
                          ))}
                        </React.Fragment>
                      );
                    })
                  ) : (
                    items.map((item, idx) => (
                      <ItemRow
                        key={item.id}
                        index={String(idx + 1)}
                        item={item}
                        isEditable={isEditable}
                        canSeeCost={canSeeCost}
                        onUpdate={(patch) => handleUpdateItem(item.id, patch)}
                        onDelete={() => handleDeleteItem(item.id)}
                      />
                    ))
                  )}

                  {/* Empty state in table */}
                  {items.length === 0 && (
                    <tr>
                      <td
                        colSpan={canSeeCost ? 10 : 8}
                        className="py-12 text-center text-text-muted text-xs"
                      >
                        <FileText className="w-8 h-8 text-text-muted/50 mx-auto mb-2" />
                        <p className="font-semibold text-text-secondary">لا توجد بنود أعمال في المقايسة بعد</p>
                        {isEditable && (
                          <div className="mt-3 flex items-center justify-center gap-2">
                            <Button
                              variant="soft"
                              color="primary"
                              size="sm"
                              onClick={() => handleAddItem()}
                            >
                              إضافة بند يدوي
                            </Button>
                            <Button
                              variant="outline"
                              color="secondary"
                              size="sm"
                              onClick={() => setIsLibraryModalOpen(true)}
                            >
                              اختيار من المكتبة
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Bottom Add Item quick bar */}
            {isEditable && items.length > 0 && (
              <div className="p-3 bg-page-bg/30 border-t border-border flex items-center justify-between flex-wrap gap-2">
                <Button
                  variant="soft"
                  color="primary"
                  size="sm"
                  startIcon={<Plus className="w-3.5 h-3.5" weight="bold" />}
                  onClick={() => handleAddItem()}
                >
                  إضافة بند جديد
                </Button>
                <span className="text-[11px] text-text-muted">
                  ملاحظة: البنود المعلمة كـ "اختياري" لا تضاف إلى الإجمالي العام إلا بموافقة العميل.
                </span>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Section 3: Totals & Internal Financials Block */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Internal Financials Card (ONLY VISIBLE IF canSeeCost) */}
          {canSeeCost ? (
            <Card className="border border-border/80">
              <CardHeader
                title={
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-primary-action" weight="bold" />
                    <span>التحليل المالي الداخلي (خاص بالإدارة والمالك)</span>
                  </div>
                }
                subtitle="لا تظهر هذه الأرقام في أي مستند أو نسخة موجهة للعميل"
              />
              <CardBody className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between text-text-secondary pb-2 border-b border-border/40">
                  <span>إجمالي التكلفة المقدرة للمشروع:</span>
                  <span className="font-numeric font-bold text-sm text-text-primary tabular-nums">
                    {formatPiastres(financials.estimatedTotalCostPiastres)} ج.م
                  </span>
                </div>

                <div className="flex items-center justify-between text-text-secondary pb-2 border-b border-border/40">
                  <span>صافي الربح المتوقع:</span>
                  <span
                    className={`font-numeric font-bold text-sm tabular-nums ${
                      financials.expectedProfitPiastres >= 0 ? 'text-success-700' : 'text-danger-action'
                    }`}
                  >
                    {formatPiastres(financials.expectedProfitPiastres)} ج.م
                  </span>
                </div>

                <div className="flex items-center justify-between text-text-secondary pb-2 border-b border-border/40">
                  <span>نسبة هامش الربح الإجمالي:</span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded font-numeric font-bold text-xs ${
                        financials.marginPercent >= 20
                          ? 'bg-success-soft text-success-800'
                          : financials.marginPercent >= 15
                          ? 'bg-warning-soft text-warning-900'
                          : 'bg-danger-soft text-danger-800'
                      }`}
                    >
                      <BidiNumber value={financials.marginPercent} unit="%" />
                    </span>
                    {financials.marginPercent < 15 && (
                      <span className="text-[11px] text-danger-action font-semibold">
                        (أقل من حد الأمان 15%)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-text-secondary">
                  <span>حالة تدقيق التكاليف:</span>
                  {financials.hasUnknownCostItems ? (
                    <Badge variant="soft" color="warning" size="sm">
                      يوجد بنود بدون تكلفة محددة
                    </Badge>
                  ) : (
                    <Badge variant="soft" color="success" size="sm">
                      جميع التكاليف محددة بدقة
                    </Badge>
                  )}
                </div>
              </CardBody>
            </Card>
          ) : (
            <Card>
              <CardHeader
                title="ملاحظات وتوجيهات البيع"
                subtitle="تعليمات خاصة بمسؤولي المبيعات والتعاقدات"
              />
              <CardBody className="text-xs text-text-secondary space-y-2">
                <p>• الخصم التجاري المسموح به مباشرة هو بحد أقصى 5%.</p>
                <p>• في حال طلب العميل خصماً أكبر من 5%، تتطلب المقايسة موافقة المالك قبل الإرسال.</p>
                <p>• البنود الاختيارية تتيح للعميل خيارات إضافية دون زيادة مبلغ التعاقد المبدئي.</p>
              </CardBody>
            </Card>
          )}

          {/* Quotation Official Totals Card (Client Face Math) */}
          <Card className="border border-border/80">
            <CardHeader
              title="إجمالي المقايسة وعرض السعر"
              subtitle="القيم المالية الرسمية المعتمدة"
            />
            <CardBody className="space-y-3 text-xs">
              {/* Subtotal */}
              <div className="flex items-center justify-between text-text-secondary">
                <span>مجموع بنود الأعمال (قبل الخصم):</span>
                <span className="font-numeric font-semibold text-text-primary tabular-nums">
                  {formatPiastres(financials.subtotalPiastres)} ج.م
                </span>
              </div>

              {/* Optional items total (informational) */}
              {financials.optionalTotalPiastres > 0 && (
                <div className="flex items-center justify-between text-text-muted bg-slate-50 p-2 rounded">
                  <span>مجموع البنود الاختيارية (مقترحة):</span>
                  <span className="font-numeric font-medium tabular-nums">
                    {formatPiastres(financials.optionalTotalPiastres)} ج.م
                  </span>
                </div>
              )}

              {/* Discount % */}
              <div className="flex items-center justify-between text-text-secondary">
                <div className="flex items-center gap-2">
                  <span>الخصم التجاري:</span>
                  {isEditable ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={discountPercent || ''}
                        onChange={(e) => setDiscountPercent(parseFloat(e.target.value) || 0)}
                        className="w-16 h-7 px-1.5 text-center font-numeric bg-page-bg border border-border rounded text-xs text-text-primary outline-none focus:border-primary-action"
                      />
                      <span>%</span>
                    </div>
                  ) : (
                    <span className="font-numeric font-semibold">{discountPercent}%</span>
                  )}
                </div>
                <span className="font-numeric font-semibold text-danger-action tabular-nums">
                  - {formatPiastres(financials.discountAmountPiastres)} ج.م
                </span>
              </div>

              {/* VAT 14% Toggle */}
              <div className="flex items-center justify-between text-text-secondary">
                <div className="flex items-center gap-2">
                  <span>ضريبة القيمة المضافة ({vatPercent}%):</span>
                  {isEditable && (
                    <Switch
                      size="sm"
                      checked={isVatIncluded}
                      onCheckedChange={setIsVatIncluded}
                    />
                  )}
                </div>
                <span className="font-numeric font-semibold text-text-primary tabular-nums">
                  + {formatPiastres(financials.vatAmountPiastres)} ج.م
                </span>
              </div>

              {/* Grand Total */}
              <div className="pt-3 border-t-2 border-border/80 flex items-center justify-between font-bold text-sm bg-primary-soft/20 -mx-6 -mb-6 p-6 rounded-b-sm">
                <div>
                  <span className="text-primary-action font-extrabold text-base block">
                    الإجمالي النهائي المطلوب:
                  </span>
                  <span className="text-[11px] text-text-muted font-normal">
                    {isVatIncluded ? 'شامل ضريبة القيمة المضافة' : 'غير شامل ضريبة القيمة المضافة'}
                  </span>
                </div>
                <span className="font-numeric text-xl text-primary-action font-extrabold tabular-nums">
                  {formatPiastres(financials.grandTotalPiastres)} ج.م
                </span>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Section 4: Notes (Client Notes & Internal Notes) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Client Notes */}
          <Card>
            <CardHeader
              title="ملاحظات وشروط العميل (تظهر في الطباعة)"
              subtitle="البنود التعاقدية العامة التي ستطبع أسفل عرض السعر"
            />
            <CardBody>
              {isEditable ? (
                <Textarea
                  rows={4}
                  value={clientNotes}
                  onChange={(e) => setClientNotes(e.target.value)}
                  placeholder="اكتب الشروط العامة والمواصفات التنفيذية للعميل..."
                />
              ) : (
                <p className="text-xs text-text-secondary leading-relaxed whitespace-pre-wrap">
                  {clientNotes || 'لا توجد ملاحظات مطبوعة'}
                </p>
              )}
            </CardBody>
          </Card>

          {/* Internal Notes (Gated by view_cost) */}
          {canSeeCost && (
            <Card className="border border-border/80">
              <CardHeader
                title={
                  <div className="flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-text-muted" weight="bold" />
                    <span>ملاحظات الإدارة الداخلية (مخفية عن العميل)</span>
                  </div>
                }
                subtitle="ملاحظات سرية تخص التكاليف، المفاوضات، وأوامر التوريد"
              />
              <CardBody>
                {isEditable ? (
                  <Textarea
                    rows={4}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    placeholder="ملاحظات التكلفة، أسماء الموردين المعتمدين، أو شروط الدفع مع المقاولين..."
                  />
                ) : (
                  <p className="text-xs text-text-secondary leading-relaxed whitespace-pre-wrap">
                    {internalNotes || 'لا توجد ملاحظات سرية داخلية'}
                  </p>
                )}
              </CardBody>
            </Card>
          )}
        </div>

        {/* Section 5: Audit Log Timeline */}
        {auditLogs.length > 0 && (
          <Card>
            <CardHeader
              title="سجل العمليات والاعتمادات (Audit Trail)"
              subtitle="تسجيل زمني لكافة التحركات والاعتمادات التي تمت على هذه المقايسة"
            />
            <CardBody>
              <div className="space-y-3 text-xs">
                {auditLogs.map((log) => {
                  const dateStr = new Date(log.timestamp).toLocaleString('ar-EG', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  });

                  return (
                    <div
                      key={log.id}
                      className="p-3 rounded bg-page-bg/50 border border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="w-6 h-6 rounded-full bg-primary-soft text-primary-action flex items-center justify-center shrink-0 mt-0.5">
                          <CheckCircle className="w-4 h-4" weight="bold" />
                        </div>
                        <div>
                          <p className="font-bold text-text-primary">
                            {getActionLabel(log.action)}
                            <span className="text-text-muted font-normal ms-2 text-[11px]">
                              بواسطة: {log.performedByName} ({getRoleLabel(log.performedByRole)})
                            </span>
                          </p>
                          {log.comment && (
                            <p className="text-text-secondary mt-0.5 text-[11px] leading-relaxed">
                              "{log.comment}"
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="text-[11px] text-text-muted font-numeric shrink-0">
                        {dateStr}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>
        )}
      </div>

      {/* MODAL 1: Library Item Picker */}
      <ModalDialog
        open={isLibraryModalOpen}
        onOpenChange={setIsLibraryModalOpen}
        title="اختيار بند من مكتبة الأعمال القياسية"
        description="اختر بنداً مسجلاً في المكتبة المصرية بأسعاره ومواصفاته القياسية"
        size="lg"
      >
        <div className="space-y-3">
          {sections.length > 0 && (
            <div className="flex items-center gap-2 bg-page-bg/80 p-2.5 rounded border border-border text-xs">
              <span className="font-semibold text-text-primary shrink-0">إضافة البند إلى قسم:</span>
              <select
                value={targetSectionId || (sections[0]?.id || '')}
                onChange={(e) => setTargetSectionId(e.target.value)}
                className="h-8 px-2 bg-card-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none cursor-pointer flex-1"
              >
                {sections.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    {idx + 1}. {s.title}
                  </option>
                ))}
                <option value="">بدون قسم (عام)</option>
              </select>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto p-1">
            {libraryItems.map((lib) => (
              <div
                key={lib.id}
                onClick={() => handleSelectLibraryItem(lib)}
                className="p-3 rounded border border-border hover:border-primary-action hover:bg-primary-soft/20 transition-all cursor-pointer space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-text-primary text-xs">{lib.name}</p>
                  <Badge variant="soft" color="secondary" size="sm">
                    {lib.workType}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs text-text-secondary pt-1">
                  <span>الوحدة: {lib.unit}</span>
                  <span className="font-numeric font-bold text-primary-action">
                    {formatPiastres(lib.defaultPricePiastres)} ج.م
                  </span>
                </div>
                {canSeeCost && lib.estimatedCostPiastres && (
                  <div className="text-[11px] text-text-muted flex items-center justify-between pt-1 border-t border-border/40">
                    <span>التكلفة التقديرية:</span>
                    <span className="font-numeric">{formatPiastres(lib.estimatedCostPiastres)} ج.م</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </ModalDialog>

      {/* MODAL 2: Excel / Sheets Paste Import */}
      <ModalDialog
        open={isExcelModalOpen}
        onOpenChange={setIsExcelModalOpen}
        title="لصق بنود من Excel / Google Sheets"
        description="انسخ الأعمدة من الإكسيل والصقها هنا، وسيتم إلحاقها فوراً إلى المقايسة"
        size="xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-text-muted">
              {parsedExcelResult ? `تم استخراج ${parsedExcelResult.validItems.length} بنود صالحة` : ''}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                color="secondary"
                size="sm"
                onClick={() => setIsExcelModalOpen(false)}
              >
                إلغاء
              </Button>
              <Button
                variant="solid"
                color="primary"
                size="sm"
                disabled={!parsedExcelResult || parsedExcelResult.validItems.length === 0}
                onClick={handleAppendExcelItems}
              >
                إلحاق البنود بالجدول
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {sections.length > 0 && (
            <div className="flex items-center gap-2 bg-page-bg/80 p-2.5 rounded border border-border text-xs">
              <span className="font-semibold text-text-primary shrink-0">إلحاق الصفوف إلى قسم:</span>
              <select
                value={targetSectionId || (sections[0]?.id || '')}
                onChange={(e) => setTargetSectionId(e.target.value)}
                className="h-8 px-2 bg-card-bg border border-border rounded text-xs text-text-primary focus:border-primary-action outline-none cursor-pointer flex-1"
              >
                {sections.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    {idx + 1}. {s.title}
                  </option>
                ))}
                <option value="">بدون قسم (عام)</option>
              </select>
            </div>
          )}
          <Textarea
            rows={6}
            placeholder="انسخ صفوف جدول الإكسيل (Ctrl+C) والصقها هنا مباشرة (Ctrl+V)..."
            value={excelRawText}
            onChange={(e) => {
              const text = e.target.value;
              setExcelRawText(text);
              if (text.trim()) {
                setParsedExcelResult(parseExcelPaste(text));
              } else {
                setParsedExcelResult(null);
              }
            }}
          />

          {parsedExcelResult && (
            <div className="space-y-2">
              <p className="font-bold text-xs text-text-primary">
                معاينة البنود المقروءة ({parsedExcelResult.validItems.length}):
              </p>
              <div className="border border-border rounded max-h-48 overflow-y-auto">
                <table className="w-full text-start text-xs border-collapse">
                  <thead className="bg-[#FAFBFD] border-b border-border text-text-muted font-semibold">
                    <tr>
                      <th className="py-1.5 px-2">#</th>
                      <th className="py-1.5 px-2 text-start">اسم البند</th>
                      <th className="py-1.5 px-2 text-start">نوع العمل</th>
                      <th className="py-1.5 px-2 text-center">الكمية</th>
                      <th className="py-1.5 px-2 text-start">الوحدة</th>
                      <th className="py-1.5 px-2 text-end">سعر الوحدة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {parsedExcelResult.validItems.map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 px-2 text-center text-text-muted font-numeric">
                          {idx + 1}
                        </td>
                        <td className="py-1.5 px-2 font-medium">{row.name}</td>
                        <td className="py-1.5 px-2">{row.workType}</td>
                        <td className="py-1.5 px-2 text-center font-numeric">{row.quantity}</td>
                        <td className="py-1.5 px-2">{row.unit}</td>
                        <td className="py-1.5 px-2 text-end font-numeric">
                          {formatPiastres(row.unitPricePiastres)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </ModalDialog>

      {/* DIALOG: Approve Internal */}
      <ModalDialog
        open={isApproveDialogOpen}
        onOpenChange={setIsApproveDialogOpen}
        title="اعتماد المقايسة داخلياً"
        description="بتأكيد الاعتماد، تصبح المقايسة جاهزة رسمياً للإرسال إلى العميل."
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              color="secondary"
              size="sm"
              onClick={() => setIsApproveDialogOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              variant="solid"
              color="success"
              size="sm"
              onClick={handleApproveInternal}
            >
              تأكيد الاعتماد
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Input
            label="ملاحظات الاعتماد (اختياري)"
            placeholder="مثال: تمت مراجعة نسب الهامش وموافقة المكتب الفني"
            value={approveComment}
            onChange={(e) => setApproveComment(e.target.value)}
          />
        </div>
      </ModalDialog>

      {/* DIALOG: Reject Internal */}
      <ModalDialog
        open={isRejectDialogOpen}
        onOpenChange={setIsRejectDialogOpen}
        title="رفض المقايسة وإعادتها للتعديل"
        description="يرجى كتابة سبب الرفض أو الملاحظات المطلوب تعديلها لإعادتها كمسودة."
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              color="secondary"
              size="sm"
              onClick={() => setIsRejectDialogOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              variant="solid"
              color="danger"
              size="sm"
              onClick={handleRejectInternal}
            >
              تأكيد الرفض والإعادة
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Textarea
            isRequired
            label="سبب الرفض والملاحظات الإلزامية"
            placeholder="اكتب أسباب الرفض بوضوح (مثال: الهامش منخفض جداً في بند السباكة، يرجى إعادة التفاوض مع المورد)..."
            value={rejectComment}
            onChange={(e) => setRejectComment(e.target.value)}
          />
        </div>
      </ModalDialog>

      {/* DIALOG: Send Quote to Client */}
      <ConfirmDialog
        open={isSendDialogOpen}
        onOpenChange={setIsSendDialogOpen}
        title="إرسال العرض للعميل وتجميد النسخة؟"
        description="تنبيه: بمجرد إرسال العرض للعميل، سيتم تجميد هذا المستند بالكامل (Freeze Snapshot) ولن يمكن التعديل عليه مباشرة. أي تعديل مستقبلي سيتطلب إصدار نسخة جديدة (v2)."
        confirmLabel="إرسال وتجميد النسخة"
        cancelLabel="إلغاء"
        isDestructive={false}
        onConfirm={handleSendToClient}
      />

      {/* DIALOG: Accept by Client */}
      <ModalDialog
        open={isAcceptDialogOpen}
        onOpenChange={setIsAcceptDialogOpen}
        title="تسجيل قبول العميل للمقايسة"
        description="تسجيل موافقة العميل الرسمية للبدء في إجراءات التعاقد والتنفيذ."
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              color="secondary"
              size="sm"
              onClick={() => setIsAcceptDialogOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              variant="solid"
              color="success"
              size="sm"
              onClick={handleMarkAccepted}
            >
              تأكيد القبول
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Input
            isRequired
            label="إثبات القبول أو رقم أمر التكليف"
            placeholder="مثال: تم التوقيع حضورياً في مقر الشركة / إيميل موافقة بتاريخ..."
            value={acceptComment}
            onChange={(e) => setAcceptComment(e.target.value)}
          />
        </div>
      </ModalDialog>

      {/* DIALOG: Client Rejection */}
      <ModalDialog
        open={isClientRejectDialogOpen}
        onOpenChange={setIsClientRejectDialogOpen}
        title="تسجيل رفض العميل للعرض"
        description="تدوين أسباب الرفض للرجوع إليها في تحليلات التسعير والمبيعات."
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              color="secondary"
              size="sm"
              onClick={() => setIsClientRejectDialogOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              variant="solid"
              color="danger"
              size="sm"
              onClick={handleMarkRejected}
            >
              تسجيل الرفض
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Textarea
            isRequired
            label="سبب رفض العميل"
            placeholder="مثال: اعتراض على الأسعار الإجمالية / اختيار مقاول آخر / تأجيل المشروع..."
            value={clientRejectComment}
            onChange={(e) => setClientRejectComment(e.target.value)}
          />
        </div>
      </ModalDialog>

      {/* DIALOG: Create New Version */}
      <ConfirmDialog
        open={isVersionConfirmOpen}
        onOpenChange={setIsVersionConfirmOpen}
        title={`إنشاء نسخة جديدة (v${version + 1})؟`}
        description={`سيتم استنساخ كافة بنود وشروط النسخة الحالية إلى مسودة جديدة قابلة للتعديل (${quoteNumber} · v${version + 1}) مع وسم النسخة الحالية كـ "مستبدلة".`}
        confirmLabel="إنشاء النسخة الجديدة"
        cancelLabel="إلغاء"
        isDestructive={false}
        onConfirm={handleCreateNewVersion}
      />

      {/* DIALOG: Delete Draft */}
      <ConfirmDialog
        open={isDeleteConfirmOpen}
        onOpenChange={setIsDeleteConfirmOpen}
        title="حذف هذه المسودة نهائياً؟"
        description="هل أنت متأكد من رغبتك في حذف هذه المسودة؟ لن يمكن استرجاع البيانات المحذوفة."
        confirmLabel="تأكيد الحذف"
        cancelLabel="إلغاء"
        isDestructive={true}
        onConfirm={handleDeleteDraft}
      />

      {/* MODAL: Add New Client */}
      {/* MODAL 3: Client Selection & Registration Modal (Admindek Select Address Style) */}
      <ModalDialog
        open={isNewClientModalOpen}
        onOpenChange={setIsNewClientModalOpen}
        title="اختيار أو إضافة عميل للمقايسة"
        description="اختر عميلاً مسجلاً في السجل، أو سجل بيانات عميل جديد للاستخدام المباشر"
        size="lg"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-text-muted">
              {parties.length} عملاء مسجلين في النظام
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                color="secondary"
                size="sm"
                onClick={() => setIsNewClientModalOpen(false)}
              >
                إلغاء
              </Button>
              <Button
                variant="solid"
                color="primary"
                size="sm"
                onClick={handleSaveNewClient}
              >
                حفظ واختيار العميل
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          {/* Registered Clients Options (Admindek Radio Card List Style) */}
          {parties.length > 0 && (
            <div className="space-y-2">
              <p className="font-bold text-text-primary text-xs flex items-center justify-between">
                <span>العملاء المسجلون سابقاً:</span>
                <span className="text-[11px] text-text-muted font-normal">اضغط لاختيار العميل فوراً</span>
              </p>
              <div className="space-y-2 max-h-52 overflow-y-auto p-0.5">
                {parties.map((client: Party) => {
                  const isSelected = clientName === client.name;
                  return (
                    <div
                      key={client.id}
                      onClick={() => {
                        setClientName(client.name);
                        setClientPhone(client.phone || '');
                        setSiteLocation(client.address || '');
                        setIsNewClientModalOpen(false);
                        addToast({ title: 'تم اختيار العميل', description: `تم اختيار ${client.name}`, color: 'success' });
                      }}
                      className={cn(
                        'p-3 rounded-[4px] border transition-all cursor-pointer flex items-center justify-between gap-3',
                        isSelected
                          ? 'border-primary-action bg-primary-soft/30 shadow-xs'
                          : 'border-border bg-card-bg hover:border-primary-action/60 hover:bg-slate-50/70'
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="client_choice"
                          checked={isSelected}
                          onChange={() => {}}
                          className="mt-0.5 accent-primary-action cursor-pointer"
                        />
                        <div className="space-y-0.5">
                          <p className="font-bold text-text-primary text-xs flex items-center gap-2">
                            <span>{client.name}</span>
                            {client.taxNumber && (
                              <span className="text-[10px] bg-slate-100 text-text-muted px-1.5 py-0.5 rounded font-numeric">
                                س.ت: {client.taxNumber}
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-text-secondary">
                            📍 {client.address || 'عنوان غير محدد'} {client.phone !== '—' && `• 📞 ${client.phone}`}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-primary-action hover:underline shrink-0">
                        اختيار هذا العميل
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add New Client Form Header */}
          <div className="pt-2 border-t border-border/80">
            <p className="font-bold text-xs text-text-primary mb-2.5">
              أو سجل بيانات عميل جديد:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                isRequired
                label="اسم العميل الكامل / الشركة"
                placeholder="مثال: أ. محمد محمود عبد الهادي"
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
              />
              <Input
                label="رقم الهاتف والتواصل"
                placeholder="مثال: +20 100 123 4567"
                value={newClientPhone}
                onChange={(e) => setNewClientPhone(e.target.value)}
              />
              <Input
                label="العنوان / موقع العميل"
                placeholder="مثال: التجمع الخامس، القاهرة الجديدة"
                value={newClientAddress}
                onChange={(e) => setNewClientAddress(e.target.value)}
              />
              <Input
                label="الرقم الضريبي (اختياري)"
                placeholder="مثال: 541-230-990"
                value={newClientTaxNumber}
                onChange={(e) => setNewClientTaxNumber(e.target.value)}
              />
            </div>
          </div>
        </div>
      </ModalDialog>
      {/* FIXED BOTTOM ACTION BAR (Admindek Reference Style) */}
      {isEditable && (
        <div className="fixed bottom-0 inset-x-0 bg-white border-t border-border shadow-[0_-4px_12px_rgba(0,0,0,0.05)] z-40 py-3 px-6 flex items-center justify-end gap-3 translate-x-0">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              color="secondary"
              size="md"
              startIcon={<Trash className="w-4 h-4" />}
              onClick={() => setIsDeleteConfirmOpen(true)}
            >
              حذف المسودة
            </Button>
            <Button
              variant="outline"
              color="primary"
              size="md"
              startIcon={<FloppyDisk className="w-4 h-4" />}
              onClick={() => handleSaveDraft(false)}
            >
              حفظ المسودة
            </Button>

            {/* Submit for review or direct approval */}
            {activeRole === 'owner' ? (
              <Button
                variant="solid"
                color="success"
                size="md"
                className="px-8"
                startIcon={<CheckCircle className="w-4 h-4" weight="bold" />}
                onClick={() => {
                  const saved = handleSaveDraft(true);
                  if (saved) setIsApproveDialogOpen(true);
                }}
              >
                اعتماد فوري (المالك)
              </Button>
            ) : activeRole === 'project_manager' && !financials.needsOwnerApproval ? (
              <Button
                variant="solid"
                color="success"
                size="md"
                className="px-8"
                startIcon={<CheckCircle className="w-4 h-4" weight="bold" />}
                onClick={() => {
                  const saved = handleSaveDraft(true);
                  if (saved) setIsApproveDialogOpen(true);
                }}
              >
                اعتماد وحفظ المقايسة
              </Button>
            ) : (
              <Button
                variant="solid"
                color="primary"
                size="md"
                className="px-8 font-bold"
                startIcon={<PaperPlaneTilt className="w-4 h-4" weight="bold" />}
                onClick={() => {
                  const saved = handleSaveDraft(true);
                  if (saved) handleRequestApproval();
                }}
              >
                حفظ وطلب الاعتماد
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Non-editable state Bottom bar (for Workflow actions) */}
      {!isEditable && status !== 'superseded' && status !== 'accepted' && (
        <div className="fixed bottom-0 inset-x-0 bg-white border-t border-border shadow-[0_-4px_12px_rgba(0,0,0,0.05)] z-40 py-3 px-6 flex items-center justify-end gap-3 translate-x-0">
          <div className="flex items-center gap-2">
            {status === 'in_review' && hasViewCost(activeRole) && (
              <>
                <Button
                  variant="solid"
                  color="danger"
                  size="md"
                  startIcon={<XCircle className="w-4 h-4" weight="bold" />}
                  onClick={() => setIsRejectDialogOpen(true)}
                >
                  رفض وإعادة للتعديل
                </Button>
                <Button
                  variant="solid"
                  color="success"
                  size="md"
                  className="px-8"
                  startIcon={<CheckCircle className="w-4 h-4" weight="bold" />}
                  onClick={() => setIsApproveDialogOpen(true)}
                >
                  اعتماد المقايسة
                </Button>
              </>
            )}

            {status === 'approved_internal' && (
              <Button
                variant="solid"
                color="primary"
                size="md"
                className="px-8"
                startIcon={<PaperPlaneTilt className="w-4 h-4" weight="bold" />}
                onClick={() => setIsSendDialogOpen(true)}
              >
                إرسال للعميل الآن
              </Button>
            )}

            {status === 'sent' && (
              <>
                <Button
                  variant="solid"
                  color="danger"
                  size="md"
                  startIcon={<XCircle className="w-4 h-4" weight="bold" />}
                  onClick={() => setIsClientRejectDialogOpen(true)}
                >
                  رفض العميل
                </Button>
                <Button
                  variant="solid"
                  color="success"
                  size="md"
                  className="px-8"
                  startIcon={<CheckCircle className="w-4 h-4" weight="bold" />}
                  onClick={() => setIsAcceptDialogOpen(true)}
                >
                  قبول العميل (بدء التعاقد)
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Version creation for archived/old quotes */}
      {(status === 'sent' || status === 'accepted' || status === 'rejected') && (
        <div className="fixed bottom-0 inset-x-0 bg-slate-50 border-t border-border shadow-[0_-4px_12px_rgba(0,0,0,0.05)] z-40 py-3 px-6 flex items-center justify-center gap-3 translate-x-0">
           <Button
            variant="soft"
            color="primary"
            size="md"
            startIcon={<ArrowsClockwise className="w-4 h-4" weight="bold" />}
            onClick={() => setIsVersionConfirmOpen(true)}
          >
            إنشاء نسخة جديدة (v{version + 1}) للتعديل
          </Button>
        </div>
      )}
    </AppShell>
  );
}

// -------------------------------------------------------------
// Sub-Component: ItemRow
// -------------------------------------------------------------
interface ItemRowProps {
  index: string;
  item: QuoteItem;
  isEditable: boolean;
  canSeeCost: boolean;
  onUpdate: (patch: Partial<QuoteItem>) => void;
  onDelete: () => void;
}

function ItemRow({
  index,
  item,
  isEditable,
  canSeeCost,
  onUpdate,
  onDelete,
}: ItemRowProps) {
  // Margin badge color
  let marginBadgeColor: 'success' | 'warning' | 'danger' | 'secondary' = 'secondary';
  if (item.marginPercent !== undefined) {
    if (item.marginPercent >= 20) marginBadgeColor = 'success';
    else if (item.marginPercent >= 15) marginBadgeColor = 'warning';
    else marginBadgeColor = 'danger';
  }

  return (
    <tr className={`group hover:bg-slate-50 transition-colors border-b border-border/40 ${item.isOptional ? 'bg-amber-50/20' : ''}`}>
      {/* Index */}
      <td className="py-1.5 px-3 text-center text-text-muted font-numeric border-e border-border/30">
        {index}
      </td>

      {/* Name & Description */}
      <td className="py-1.5 px-3 min-w-[200px] border-e border-border/30">
        {isEditable ? (
          <div className="flex flex-col gap-0.5">
            <input
              type="text"
              value={item.name}
              onChange={(e) => onUpdate({ name: e.target.value })}
              placeholder="اسم البند..."
              className="w-full h-8 px-2 bg-white border border-border/60 rounded-[3px] text-xs text-text-primary focus:border-primary-action focus:ring-2 focus:ring-primary-action/10 outline-none font-medium transition-all"
            />
            <input
              type="text"
              value={item.description || ''}
              onChange={(e) => onUpdate({ description: e.target.value })}
              placeholder="المواصفات..."
              className="w-full h-7 px-2 bg-slate-50/50 border border-border/40 rounded-[3px] text-[11px] text-text-secondary focus:bg-white focus:border-primary-action outline-none transition-all"
            />
          </div>
        ) : (
          <div>
            <p className="font-bold text-text-primary">{item.name}</p>
            {item.description && (
              <p className="text-[11px] text-text-muted mt-0.5">{item.description}</p>
            )}
          </div>
        )}
      </td>

      {/* Work Type */}
      <td className="py-1.5 px-2 border-e border-border/30">
        {isEditable ? (
          <select
            value={item.workType}
            onChange={(e) => onUpdate({ workType: e.target.value as WorkType })}
            className="w-full h-8 px-1.5 bg-white border border-border/60 rounded-[3px] text-xs text-text-primary focus:border-primary-action outline-none cursor-pointer"
          >
            {WORK_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        ) : (
          <Badge variant="soft" color="secondary" size="sm">
            {item.workType}
          </Badge>
        )}
      </td>

      {/* Quantity */}
      <td className="py-1.5 px-2 border-e border-border/30">
        {isEditable ? (
          <input
            type="number"
            min="0.01"
            step="any"
            value={item.quantity || ''}
            onChange={(e) => onUpdate({ quantity: parseFloat(e.target.value) || 0 })}
            className="w-full h-8 px-1.5 text-center font-numeric bg-white border border-border/60 rounded-[3px] text-xs text-text-primary focus:border-primary-action outline-none tabular-nums"
          />
        ) : (
          <span className="font-numeric font-medium block text-center tabular-nums">
            {item.quantity}
          </span>
        )}
      </td>

      {/* Unit */}
      <td className="py-1.5 px-2 border-e border-border/30">
        {isEditable ? (
          <select
            value={item.unit}
            onChange={(e) => onUpdate({ unit: e.target.value as QuoteUnit })}
            className="w-full h-8 px-1 bg-white border border-border/60 rounded-[3px] text-xs text-text-primary focus:border-primary-action outline-none cursor-pointer"
          >
            {QUOTE_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-text-secondary">{item.unit}</span>
        )}
      </td>

      {/* Cost (Guarded by view_cost) */}
      {canSeeCost && (
        <td className="py-1.5 px-2 border-e border-border/30 bg-slate-50/30">
          {isEditable ? (
            <input
              type="number"
              min="0"
              step="any"
              placeholder="0.00"
              value={
                item.estimatedUnitCostPiastres !== undefined
                  ? toEGP(item.estimatedUnitCostPiastres)
                  : ''
              }
              onChange={(e) => {
                const val = e.target.value;
                const num = parseFloat(val);
                onUpdate({
                  estimatedUnitCostPiastres: isNaN(num) ? undefined : toPiastres(num),
                });
              }}
              className="w-full h-8 px-2 text-end font-numeric bg-white border border-border/60 rounded-[3px] text-xs text-text-primary focus:border-primary-action outline-none tabular-nums"
            />
          ) : (
            <span className="font-numeric tabular-nums text-end block text-text-secondary">
              {item.estimatedUnitCostPiastres !== undefined
                ? formatPiastres(item.estimatedUnitCostPiastres)
                : '—'}
            </span>
          )}
        </td>
      )}

      {/* Unit Price */}
      <td className="py-1.5 px-2 border-e border-border/30">
        {isEditable ? (
          <input
            type="number"
            min="0"
            step="any"
            value={item.unitPricePiastres ? toEGP(item.unitPricePiastres) : ''}
            onChange={(e) => {
              const val = e.target.value;
              const num = parseFloat(val);
              onUpdate({
                unitPricePiastres: isNaN(num) ? 0 : toPiastres(num),
              });
            }}
            className="w-full h-8 px-2 text-end font-numeric bg-white border border-border/60 rounded-[3px] text-xs text-text-primary focus:border-primary-action outline-none tabular-nums font-semibold"
          />
        ) : (
          <span className="font-numeric tabular-nums font-semibold text-end block text-text-primary">
            {formatPiastres(item.unitPricePiastres)}
          </span>
        )}
      </td>

      {/* Line Total */}
      <td className="py-1.5 px-3 text-end font-numeric tabular-nums font-bold text-text-primary whitespace-nowrap border-e border-border/30 bg-slate-50/20">
        {formatPiastres(item.lineTotalPiastres)}
      </td>

      {/* Margin % (Guarded by view_cost) */}
      {canSeeCost && (
        <td className="py-2.5 px-3 text-center whitespace-nowrap bg-slate-50/50">
          {item.marginPercent !== undefined ? (
            <Badge variant="soft" color={marginBadgeColor} size="sm" className="font-numeric whitespace-nowrap inline-flex">
              <BidiNumber value={item.marginPercent} unit="%" />
            </Badge>
          ) : (
            <span className="text-[11px] text-text-muted italic whitespace-nowrap">غير محدد</span>
          )}
        </td>
      )}

      {/* Optional Checkbox */}
      <td className="py-2.5 px-3 text-center">
        {isEditable ? (
          <input
            type="checkbox"
            checked={item.isOptional}
            onChange={(e) => onUpdate({ isOptional: e.target.checked })}
            className="rounded border-border text-primary-action focus:ring-primary-action cursor-pointer"
            title="تعليم كبند اختياري (مستبعد من إجمالي المقايسة)"
          />
        ) : item.isOptional ? (
          <Badge variant="soft" color="warning" size="sm">اختياري</Badge>
        ) : (
          <span className="text-text-muted text-xs">—</span>
        )}
      </td>

      {/* Delete Row */}
      {isEditable && (
        <td className="py-2.5 px-2 text-center">
          <button
            type="button"
            onClick={onDelete}
            className="p-1 rounded text-text-muted hover:text-danger-action hover:bg-danger-soft transition-colors cursor-pointer"
            title="حذف البند"
          >
            <Trash className="w-3.5 h-3.5" />
          </button>
        </td>
      )}
    </tr>
  );
}

// Helpers for timeline display
function getActionLabel(action: string): string {
  switch (action) {
    case 'create':
      return 'إنشاء المسودة';
    case 'submit_review':
      return 'إرسال للمراجعة والتدقيق';
    case 'approve_internal':
      return 'اعتماد داخلي';
    case 'reject':
      return 'رفض وإعادة للتعديل';
    case 'send':
      return 'إرسال العرض للعميل وتجميد النسخة';
    case 'accept':
      return 'قبول العميل وتأكيد التعاقد';
    case 'supersede':
      return 'استبدال بنسخة أحدث';
    default:
      return action;
  }
}

function getRoleLabel(role: string): string {
  switch (role) {
    case 'owner':
      return 'المالك';
    case 'project_manager':
      return 'مدير المشاريع';
    case 'sales':
      return 'مسؤول المبيعات';
    case 'accountant':
      return 'المحاسب';
    case 'site_engineer':
      return 'مهندس الموقع';
    default:
      return role;
  }
}
