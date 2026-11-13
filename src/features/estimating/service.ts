/**
 * service.ts
 * EstimatingService — The single entry point for UI interactions.
 * Enforces role-based access control (RBAC), service-level data stripping for unauthorized roles,
 * freeze snapshots, and versioning.
 *
 * CRITICAL RULE (/docs/agent-context.md section 4.4):
 * Cost and margin fields are STRIPPED IN THE SERVICE LAYER for roles without view_cost.
 * They do not exist in returned DTOs for unauthorized users (not just CSS/UI hidden).
 */

import {
  Quote,
  QuoteItem,
  QuoteStatus,
  UserRole,
  ClientQuoteDTO,
  QuoteQueryParams,
  QuoteMetrics,
  LibraryItem,
  Party,
  CompanyEstimatingSettings,
} from './types';
import {
  estimatingRepository,
  EstimatingRepository,
} from './repository';
import {
  hasViewCost,
  canTransitionQuote,
  generateClientSnapshot,
} from './workflow';
import { calculateQuoteFinancials } from './rules';

export class EstimatingService {
  private repo: EstimatingRepository;

  constructor(repository: EstimatingRepository = estimatingRepository) {
    this.repo = repository;
  }

  /**
   * Sanitizes a quote object by removing cost & margin fields if role lacks view_cost.
   */
  private sanitizeForRole(quote: Quote, role: UserRole): Quote {
    if (hasViewCost(role)) {
      return { ...quote };
    }

    // Role does NOT have view_cost (sales, site_engineer, accountant)
    const sanitizedItems: QuoteItem[] = quote.items.map((it) => {
      const sanitized = { ...it };
      delete sanitized.estimatedUnitCostPiastres;
      delete sanitized.estimatedTotalCostPiastres;
      delete sanitized.marginPercent;
      delete sanitized.internalNote;
      return sanitized;
    });

    const sanitizedQuote: Quote = {
      ...quote,
      items: sanitizedItems,
    };

    delete sanitizedQuote.estimatedTotalCostPiastres;
    delete sanitizedQuote.expectedProfitPiastres;
    delete sanitizedQuote.marginPercent;
    delete sanitizedQuote.internalNotes;

    // For sales: if needsOwnerApproval, show the state flag, but omit internal profit figures & reasons
    if (role === 'sales') {
      delete sanitizedQuote.ownerApprovalReasons;
    }

    return sanitizedQuote;
  }

  // -------------------------------------------------------------
  // Read APIs
  // -------------------------------------------------------------

  getQuotes(params?: QuoteQueryParams, role: UserRole = 'owner'): Quote[] {
    const rawQuotes = this.repo.getAllQuotes(params);
    return rawQuotes.map((q) => this.sanitizeForRole(q, role));
  }

  getQuoteById(id: string, role: UserRole = 'owner'): Quote | undefined {
    const quote = this.repo.getQuoteById(id);
    if (!quote) return undefined;
    return this.sanitizeForRole(quote, role);
  }

  getClientView(id: string): ClientQuoteDTO | undefined {
    const quote = this.repo.getQuoteById(id);
    if (!quote) return undefined;

    // If already frozen upon send, return the exact immutable snapshot
    if (quote.frozenSnapshot) {
      return quote.frozenSnapshot;
    }

    return generateClientSnapshot(quote);
  }

  getMetrics(): QuoteMetrics {
    return this.repo.getMetrics();
  }

  getLibraryItems(): LibraryItem[] {
    return this.repo.getLibraryItems();
  }

  getParties(): Party[] {
    return this.repo.getParties();
  }

  getSettings(): CompanyEstimatingSettings {
    return this.repo.getSettings();
  }

  // -------------------------------------------------------------
  // Mutation APIs
  // -------------------------------------------------------------

  saveDraft(
    data: Partial<Quote> & { clientPartyId: string; clientName: string; projectName: string },
    role: UserRole,
    userName: string = 'المستخدم'
  ): { success: boolean; quote?: Quote; error?: string } {
    if (role === 'site_engineer') {
      return { success: false, error: 'مهندس الموقع ليس لديه صلاحية على المقايسات' };
    }

    const settings = this.repo.getSettings();
    const existing = data.id ? this.repo.getQuoteById(data.id) : undefined;

    if (existing && existing.status !== 'draft') {
      return { success: false, error: 'لا يمكن تعديل مستند غير مسودة؛ أنشئ نسخة جديدة (v2)' };
    }

    const items: QuoteItem[] = (data.items || []).map((it, idx) => ({
      id: it.id || `item-${Date.now()}-${idx}`,
      quoteId: data.id || `quote-${Date.now()}`,
      sectionId: it.sectionId,
      name: it.name || '',
      description: it.description,
      workType: it.workType || 'دهانات',
      unit: it.unit || 'م²',
      quantity: it.quantity || 1,
      unitPricePiastres: it.unitPricePiastres || 0,
      lineTotalPiastres: Math.round((it.quantity || 1) * (it.unitPricePiastres || 0)),
      estimatedUnitCostPiastres: it.estimatedUnitCostPiastres,
      estimatedTotalCostPiastres:
        it.estimatedUnitCostPiastres !== undefined
          ? Math.round((it.quantity || 1) * it.estimatedUnitCostPiastres)
          : undefined,
      marginPercent: it.marginPercent,
      internalNote: it.internalNote,
      attachmentUrl: it.attachmentUrl,
      isOptional: Boolean(it.isOptional),
      order: idx + 1,
    }));

    const financials = calculateQuoteFinancials({
      items,
      discountPercent: data.discountPercent ?? existing?.discountPercent ?? 0,
      isVatIncluded: data.isVatIncluded ?? existing?.isVatIncluded ?? false,
      vatPercent: data.vatPercent ?? settings.defaultVatPercent ?? 14,
      settings,
    });

    const quoteId = data.id || `quote-${Date.now()}`;
    const quoteNumber = data.number || existing?.number || `QT-2025-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const version = existing?.version || 1;

    const quoteToSave: Quote = {
      id: quoteId,
      number: quoteNumber,
      version,
      status: 'draft',
      clientPartyId: data.clientPartyId,
      clientName: data.clientName,
      projectName: data.projectName,
      siteLocation: data.siteLocation || existing?.siteLocation || '',
      issueDate: data.issueDate || existing?.issueDate || new Date().toISOString().split('T')[0],
      validUntil:
        data.validUntil ||
        existing?.validUntil ||
        new Date(Date.now() + (settings.defaultValidityDays || 14) * 86400000).toISOString().split('T')[0],
      executionDays: data.executionDays ?? existing?.executionDays ?? 30,
      paymentTerms:
        data.paymentTerms ||
        existing?.paymentTerms ||
        '40% دفعة مقدمة، 40% بعد منتصف الأعمال، 20% عند التسليم',
      currency: 'ج.م',

      sections: data.sections || existing?.sections || [],
      items,

      discountPercent: financials.discountPercent,
      isVatIncluded: financials.isVatIncluded,
      vatPercent: financials.vatPercent,
      subtotalPiastres: financials.subtotalPiastres,
      discountAmountPiastres: financials.discountAmountPiastres,
      taxableBasePiastres: financials.taxableBasePiastres,
      vatAmountPiastres: financials.vatAmountPiastres,
      grandTotalPiastres: financials.grandTotalPiastres,
      optionalTotalPiastres: financials.optionalTotalPiastres,

      estimatedTotalCostPiastres: financials.estimatedTotalCostPiastres,
      expectedProfitPiastres: financials.expectedProfitPiastres,
      marginPercent: financials.marginPercent,
      hasUnknownCostItems: financials.hasUnknownCostItems,

      needsOwnerApproval: financials.needsOwnerApproval,
      ownerApprovalReasons: financials.ownerApprovalReasons,

      clientNotes: data.clientNotes ?? existing?.clientNotes,
      internalNotes: data.internalNotes ?? existing?.internalNotes,
      parentQuoteId: existing?.parentQuoteId,

      auditLogs: existing?.auditLogs || [
        {
          id: `log-${Date.now()}`,
          quoteId,
          action: 'create',
          performedByRole: role,
          performedByName: userName,
          timestamp: new Date().toISOString(),
        },
      ],
      createdByRole: existing?.createdByRole || role,
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const saved = this.repo.saveQuote(quoteToSave);
    return { success: true, quote: this.sanitizeForRole(saved, role) };
  }

  requestApproval(
    id: string,
    role: UserRole,
    userName: string = 'المستخدم',
    comment?: string
  ): { success: boolean; quote?: Quote; error?: string } {
    const quote = this.repo.getQuoteById(id);
    if (!quote) return { success: false, error: 'المقايسة غير موجودة' };

    const check = canTransitionQuote(quote, 'in_review', role);
    if (!check.allowed) return { success: false, error: check.reason };

    quote.status = 'in_review';
    quote.auditLogs.push({
      id: `log-${Date.now()}`,
      quoteId: quote.id,
      action: 'submit_review',
      performedByRole: role,
      performedByName: userName,
      timestamp: new Date().toISOString(),
      comment,
    });

    const saved = this.repo.saveQuote(quote);
    return { success: true, quote: this.sanitizeForRole(saved, role) };
  }

  approveInternal(
    id: string,
    role: UserRole,
    userName: string = 'المعتمد',
    comment?: string
  ): { success: boolean; quote?: Quote; error?: string } {
    const quote = this.repo.getQuoteById(id);
    if (!quote) return { success: false, error: 'المقايسة غير موجودة' };

    const check = canTransitionQuote(quote, 'approved_internal', role);
    if (!check.allowed) return { success: false, error: check.reason };

    quote.status = 'approved_internal';
    quote.auditLogs.push({
      id: `log-${Date.now()}`,
      quoteId: quote.id,
      action: 'approve_internal',
      performedByRole: role,
      performedByName: userName,
      timestamp: new Date().toISOString(),
      comment: comment || 'تم اعتماد المقايسة داخلياً',
    });

    const saved = this.repo.saveQuote(quote);
    return { success: true, quote: this.sanitizeForRole(saved, role) };
  }

  rejectInternal(
    id: string,
    role: UserRole,
    comment: string,
    userName: string = 'المراجع'
  ): { success: boolean; quote?: Quote; error?: string } {
    if (!comment || comment.trim().length === 0) {
      return { success: false, error: 'الرفض يتطلب تعليقاً إجبارياً يوضح سبب الرفض' };
    }

    const quote = this.repo.getQuoteById(id);
    if (!quote) return { success: false, error: 'المقايسة غير موجودة' };

    const check = canTransitionQuote(quote, 'draft', role);
    if (!check.allowed) return { success: false, error: check.reason };

    quote.status = 'draft';
    quote.rejectionReason = comment;
    quote.auditLogs.push({
      id: `log-${Date.now()}`,
      quoteId: quote.id,
      action: 'reject',
      performedByRole: role,
      performedByName: userName,
      timestamp: new Date().toISOString(),
      comment,
    });

    const saved = this.repo.saveQuote(quote);
    return { success: true, quote: this.sanitizeForRole(saved, role) };
  }

  sendQuote(
    id: string,
    role: UserRole,
    userName: string = 'مسؤول المبيعات'
  ): { success: boolean; quote?: Quote; error?: string } {
    const quote = this.repo.getQuoteById(id);
    if (!quote) return { success: false, error: 'المقايسة غير موجودة' };

    const check = canTransitionQuote(quote, 'sent', role);
    if (!check.allowed) return { success: false, error: check.reason };

    // FREEZE the quote snapshot exactly as sent to client
    quote.status = 'sent';
    quote.frozenSnapshot = generateClientSnapshot(quote);
    quote.auditLogs.push({
      id: `log-${Date.now()}`,
      quoteId: quote.id,
      action: 'send',
      performedByRole: role,
      performedByName: userName,
      timestamp: new Date().toISOString(),
      comment: 'تم إرسال العرض للعميل وتجميد النسخة',
    });

    const saved = this.repo.saveQuote(quote);
    return { success: true, quote: this.sanitizeForRole(saved, role) };
  }

  markAccepted(
    id: string,
    role: UserRole,
    acceptanceProof: string,
    userName: string = 'مسؤول المبيعات'
  ): { success: boolean; quote?: Quote; error?: string } {
    if (!acceptanceProof || acceptanceProof.trim().length === 0) {
      return { success: false, error: 'تسجيل القبول يتطلب إثباتاً (ملاحظة أو إشارة لمرفق)' };
    }

    const quote = this.repo.getQuoteById(id);
    if (!quote) return { success: false, error: 'المقايسة غير موجودة' };

    const check = canTransitionQuote(quote, 'accepted', role);
    if (!check.allowed) return { success: false, error: check.reason };

    quote.status = 'accepted';
    quote.acceptanceProof = acceptanceProof;
    quote.auditLogs.push({
      id: `log-${Date.now()}`,
      quoteId: quote.id,
      action: 'accept',
      performedByRole: role,
      performedByName: userName,
      timestamp: new Date().toISOString(),
      comment: acceptanceProof,
    });

    const saved = this.repo.saveQuote(quote);
    return { success: true, quote: this.sanitizeForRole(saved, role) };
  }

  markRejected(
    id: string,
    role: UserRole,
    rejectionReason: string,
    userName: string = 'مسؤول المبيعات'
  ): { success: boolean; quote?: Quote; error?: string } {
    if (!rejectionReason || rejectionReason.trim().length === 0) {
      return { success: false, error: 'تسجيل الرفض يتطلب كتابة سبب الرفض' };
    }

    const quote = this.repo.getQuoteById(id);
    if (!quote) return { success: false, error: 'المقايسة غير موجودة' };

    const check = canTransitionQuote(quote, 'rejected', role);
    if (!check.allowed) return { success: false, error: check.reason };

    quote.status = 'rejected';
    quote.rejectionReason = rejectionReason;
    quote.auditLogs.push({
      id: `log-${Date.now()}`,
      quoteId: quote.id,
      action: 'reject',
      performedByRole: role,
      performedByName: userName,
      timestamp: new Date().toISOString(),
      comment: rejectionReason,
    });

    const saved = this.repo.saveQuote(quote);
    return { success: true, quote: this.sanitizeForRole(saved, role) };
  }

  /**
   * Creates a new version (v2, v3...) from a frozen sent/accepted/rejected quote.
   * Clones items into a new editable draft, and marks the previous quote as 'superseded'.
   * Ensures only one active draft exists per quote code!
   */
  createNewVersion(
    previousQuoteId: string,
    role: UserRole,
    userName: string = 'المستخدم',
    comment?: string
  ): { success: boolean; newQuote?: Quote; error?: string } {
    if (role === 'site_engineer') {
      return { success: false, error: 'مهندس الموقع ليس لديه صلاحية على المقايسات' };
    }

    const oldQuote = this.repo.getQuoteById(previousQuoteId);
    if (!oldQuote) return { success: false, error: 'المقايسة الأصلية غير موجودة' };

    if (oldQuote.status === 'draft' || oldQuote.status === 'in_review') {
      return {
        success: false,
        error: 'المقايسة ما زالت مسودة أو قيد المراجعة، يمكنك تعديلها مباشرة دون نسخة جديدة',
      };
    }

    // Check if an active draft already exists for this quote number
    const allQuotes = this.repo.getAllQuotes();
    const existingActiveDraft = allQuotes.find(
      (q) => q.number === oldQuote.number && (q.status === 'draft' || q.status === 'in_review')
    );
    if (existingActiveDraft) {
      return {
        success: false,
        error: `يوجد بالفعل مسودة نشطة لهذا العرض (${existingActiveDraft.number} · v${existingActiveDraft.version})؛ يُسمح بمسودة نشطة واحدة فقط لكل عرض`,
      };
    }

    const newQuoteId = `quote-${Date.now()}`;
    const newVersion = oldQuote.version + 1;

    // Clone items with new IDs
    const clonedItems: QuoteItem[] = oldQuote.items.map((it, idx) => ({
      ...it,
      id: `item-${Date.now()}-${idx}`,
      quoteId: newQuoteId,
    }));

    // Clone sections with new IDs
    const clonedSections = oldQuote.sections.map((s, idx) => ({
      ...s,
      id: `sec-${Date.now()}-${idx}`,
      quoteId: newQuoteId,
    }));

    const newDraft: Quote = {
      ...oldQuote,
      id: newQuoteId,
      version: newVersion,
      status: 'draft',
      sections: clonedSections,
      items: clonedItems,
      parentQuoteId: oldQuote.id,
      supersededByQuoteId: undefined,
      rejectionReason: undefined,
      acceptanceProof: undefined,
      frozenSnapshot: undefined,
      auditLogs: [
        {
          id: `log-${Date.now()}`,
          quoteId: newQuoteId,
          action: 'create',
          performedByRole: role,
          performedByName: userName,
          timestamp: new Date().toISOString(),
          comment: comment || `إنشاء نسخة جديدة v${newVersion} مأخوذة من v${oldQuote.version}`,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Mark previous quote as superseded
    oldQuote.status = 'superseded';
    oldQuote.supersededByQuoteId = newQuoteId;
    oldQuote.auditLogs.push({
      id: `log-${Date.now()}-sup`,
      quoteId: oldQuote.id,
      action: 'supersede',
      performedByRole: role,
      performedByName: userName,
      timestamp: new Date().toISOString(),
      comment: `تم استبدال هذه النسخة بـ v${newVersion}`,
    });

    this.repo.saveQuote(oldQuote);
    const savedNew = this.repo.saveQuote(newDraft);

    return {
      success: true,
      newQuote: this.sanitizeForRole(savedNew, role),
    };
  }

  deleteDraft(id: string, role: UserRole): { success: boolean; error?: string } {
    if (role === 'site_engineer') {
      return { success: false, error: 'غير مصرح' };
    }
    const success = this.repo.deleteDraftQuote(id);
    if (!success) {
      return { success: false, error: 'يمكن حذف المسودات فقط' };
    }
    return { success: true };
  }

  saveLibraryItem(
    item: LibraryItem,
    role: UserRole
  ): { success: boolean; item?: LibraryItem; error?: string } {
    if (role === 'site_engineer' || role === 'sales') {
      return { success: false, error: 'غير مصرح لك بتعديل مكتبة بنود الأسعار' };
    }
    const saved = this.repo.saveLibraryItem(item);
    return { success: true, item: saved };
  }

  saveParty(
    party: Party,
    role: UserRole
  ): { success: boolean; party?: Party; error?: string } {
    if (role === 'site_engineer') {
      return { success: false, error: 'غير مصرح لمهندس الموقع بإضافة أو تعديل العملاء' };
    }
    const saved = this.repo.saveParty(party);
    return { success: true, party: saved };
  }

  saveSettings(
    newSettings: Partial<CompanyEstimatingSettings>,
    role: UserRole
  ): { success: boolean; settings?: CompanyEstimatingSettings; error?: string } {
    if (role !== 'owner') {
      return { success: false, error: 'صلاحية تعديل إعدادات التقدير للمالك فقط' };
    }
    const updated = this.repo.saveSettings(newSettings);
    return { success: true, settings: updated };
  }
}

// Singleton service instance
export const estimatingService = new EstimatingService();
