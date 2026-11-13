import { IEstimatingRepository } from '../repository/interface';
import {
  QuoteDocument,
  QuoteItem,
  QuoteStatus,
  EstimatingSettings,
  QuoteTotalsSummary,
  ClientQuoteDTO,
  ApprovalHistoryEntry,
} from '../types';
import { UserRole } from '@/src/config/navigation';

export function piastresToEgp(p: number): number {
  return p / 100;
}

export function egpToPiastres(egp: number): number {
  return Math.round(egp * 100);
}

export function formatMoney(
  piastres: number | undefined,
  currency: string = 'ج.م'
): string {
  if (piastres === undefined || isNaN(piastres)) return `0.00 ${currency}`;
  const egp = piastres / 100;
  return `${egp.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

export class EstimatingService {
  constructor(private repo: IEstimatingRepository) {}

  // 1. Calculations logic
  calculateTotals(
    items: QuoteItem[],
    discountPercent: number = 0,
    applyVat: boolean = true,
    settings: EstimatingSettings
  ): QuoteTotalsSummary {
    // Exclude optional items from monetary calculations!
    const activeItems = items.filter((item) => !item.isOptional);

    const subtotalPiastres = activeItems.reduce((acc, item) => {
      const line = (item.quantity || 0) * (item.unitPricePiastres || 0);
      return acc + (isNaN(line) ? 0 : line);
    }, 0);

    const validDiscountPercent = Math.max(0, Math.min(100, discountPercent || 0));
    const discountPiastres = Math.round((subtotalPiastres * validDiscountPercent) / 100);
    const afterDiscountPiastres = Math.max(0, subtotalPiastres - discountPiastres);

    const vatPercent = settings.vatPercent ?? 14;
    const vatPiastres = applyVat
      ? Math.round((afterDiscountPiastres * vatPercent) / 100)
      : 0;
    const grandTotalPiastres = afterDiscountPiastres + vatPiastres;

    let hasUnknownCosts = false;
    let totalCostPiastres = 0;

    activeItems.forEach((item) => {
      if (
        item.estimatedUnitCostPiastres === undefined ||
        item.estimatedUnitCostPiastres === null
      ) {
        hasUnknownCosts = true;
      } else {
        totalCostPiastres += (item.quantity || 0) * item.estimatedUnitCostPiastres;
      }
    });

    const expectedProfitPiastres = Math.max(0, afterDiscountPiastres - totalCostPiastres);

    let marginPercent: number | null = null;
    if (afterDiscountPiastres > 0 && !hasUnknownCosts) {
      marginPercent = Math.round(
        ((afterDiscountPiastres - totalCostPiastres) / afterDiscountPiastres) * 100
      );
    }

    // Threshold triggers check
    const approvalTriggers: string[] = [];
    if (validDiscountPercent > settings.maxDiscountPercent) {
      approvalTriggers.push(
        `نسبة الخصم (${validDiscountPercent}%) تتجاوز الحد الأقصى المسموح (${settings.maxDiscountPercent}%)`
      );
    }
    if (marginPercent !== null && marginPercent < settings.minMarginPercent) {
      approvalTriggers.push(
        `نسبة الهامش المتوقعة (${marginPercent}%) أقل من الحد الأدنى (${settings.minMarginPercent}%)`
      );
    }
    if (hasUnknownCosts) {
      approvalTriggers.push('توجد بنود في المقايسة بتكلفة تقديرية غير محددة');
    }
    if (grandTotalPiastres > settings.optionalAmountThresholdPiastres) {
      approvalTriggers.push(
        `إجمالي المقايسة (${formatMoney(grandTotalPiastres)}) يتجاوز حد الصلاحية المباشرة (${formatMoney(settings.optionalAmountThresholdPiastres)})`
      );
    }

    const needsOwnerApproval = approvalTriggers.length > 0;

    return {
      subtotalPiastres,
      discountPercent: validDiscountPercent,
      discountPiastres,
      afterDiscountPiastres,
      applyVat,
      vatPercent,
      vatPiastres,
      grandTotalPiastres,
      totalCostPiastres,
      expectedProfitPiastres,
      marginPercent,
      hasUnknownCosts,
      needsOwnerApproval,
      approvalTriggers,
    };
  }

  // 2. Validate Items for incomplete rows
  validateQuoteItems(items: QuoteItem[]): {
    isValid: boolean;
    errors: { rowIndex: number; itemId: string; field: string; message: string }[];
  } {
    const errors: { rowIndex: number; itemId: string; field: string; message: string }[] = [];

    items.forEach((item, index) => {
      if (!item.name || !item.name.trim()) {
        errors.push({
          rowIndex: index,
          itemId: item.id,
          field: 'name',
          message: 'اسم البند مطلوب',
        });
      }
      if (!item.workType || !item.workType.trim()) {
        errors.push({
          rowIndex: index,
          itemId: item.id,
          field: 'workType',
          message: 'نوع العمل مطلوب',
        });
      }
      if (!item.unit || !item.unit.trim()) {
        errors.push({
          rowIndex: index,
          itemId: item.id,
          field: 'unit',
          message: 'الوحدة مطلوبة',
        });
      }
      if (item.quantity === undefined || item.quantity === null || item.quantity <= 0) {
        errors.push({
          rowIndex: index,
          itemId: item.id,
          field: 'quantity',
          message: 'الكمية يجب أن تكون أكبر من صفر',
        });
      }
      if (item.unitPricePiastres === undefined || item.unitPricePiastres < 0) {
        errors.push({
          rowIndex: index,
          itemId: item.id,
          field: 'unitPricePiastres',
          message: 'سعر الوحدة غير صحيح',
        });
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // 3. Cost Stripping for Roles without view_cost
  toClientDTO(quote: QuoteDocument, settings: EstimatingSettings): ClientQuoteDTO {
    const totals = this.calculateTotals(
      quote.items,
      quote.discountPercent,
      quote.applyVat,
      settings
    );

    const strippedItems = quote.items.map((item) => {
      const { estimatedUnitCostPiastres, internalNote, ...rest } = item;
      return rest;
    });

    return {
      id: quote.id,
      number: quote.number,
      version: quote.version,
      status: quote.status,
      clientId: quote.clientId,
      clientName: quote.clientName,
      clientAddress: quote.clientAddress,
      clientPhone: quote.clientPhone,
      projectName: quote.projectName,
      site: quote.site,
      issueDate: quote.issueDate,
      validUntil: quote.validUntil,
      executionDays: quote.executionDays,
      paymentTerms: quote.paymentTerms,
      currency: quote.currency,
      clientNotes: quote.clientNotes,
      items: strippedItems,
      discountPercent: quote.discountPercent,
      applyVat: quote.applyVat,
      ownerRole: quote.ownerRole,
      ownerName: quote.ownerName,
      rejectionReason: quote.rejectionReason,
      acceptanceProofNote: quote.acceptanceProofNote,
      acceptanceProofAttachment: quote.acceptanceProofAttachment,
      needsOwnerApproval: totals.needsOwnerApproval,
      totals: {
        subtotalPiastres: totals.subtotalPiastres,
        discountPercent: totals.discountPercent,
        discountPiastres: totals.discountPiastres,
        vatPiastres: totals.vatPiastres,
        grandTotalPiastres: totals.grandTotalPiastres,
      },
      approvalHistory: quote.approvalHistory,
      createdAt: quote.createdAt,
      updatedAt: quote.updatedAt,
    };
  }

  // 4. Status Transition logic
  async requestApproval(
    quoteId: string,
    userRole: UserRole,
    userName: string
  ): Promise<QuoteDocument> {
    const quote = await this.repo.getQuoteById(quoteId);
    if (!quote) throw new Error('المقايسة غير موجودة');

    if (quote.status !== 'draft') {
      throw new Error('يمكن طلب الاعتماد فقط للمسودات');
    }

    const validation = this.validateQuoteItems(quote.items);
    if (!validation.isValid) {
      const firstErr = validation.errors[0]?.message || 'توجد بيانات غير مكتملة في الجدول';
      throw new Error(`تعذر طلب الاعتماد: ${firstErr}`);
    }

    const settings = await this.repo.getSettings();
    const totals = this.calculateTotals(
      quote.items,
      quote.discountPercent,
      quote.applyVat,
      settings
    );

    quote.status = 'in_review';
    quote.approvalHistory.push({
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      action: totals.needsOwnerApproval
        ? 'طلب اعتماد (يتطلب موافقة المالك)'
        : 'طلب اعتماد داخلي',
      role: userRole,
      user: userName,
    });

    return await this.repo.saveQuote(quote);
  }

  async approveInternal(
    quoteId: string,
    userRole: UserRole,
    userName: string,
    comment?: string
  ): Promise<QuoteDocument> {
    const quote = await this.repo.getQuoteById(quoteId);
    if (!quote) throw new Error('المقايسة غير موجودة');

    if (quote.status !== 'in_review') {
      throw new Error('يمكن الاعتماد فقط للمقايسات قيد المراجعة');
    }

    const settings = await this.repo.getSettings();
    const totals = this.calculateTotals(
      quote.items,
      quote.discountPercent,
      quote.applyVat,
      settings
    );

    // Permission check: If needsOwnerApproval is true, ONLY owner can approve!
    if (totals.needsOwnerApproval && userRole !== 'owner') {
      throw new Error(
        'تتجاوز هذه المقايسة الحدود المسموحة وتتطلب اعتماد المالك / المدير التنفيذي حصراً.'
      );
    }

    if (userRole !== 'owner' && userRole !== 'project_manager') {
      throw new Error('لا تملك صلاحية اعتماد المقايسات الداخلي.');
    }

    quote.status = 'approved_internal';
    quote.approvalHistory.push({
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      action: 'اعتماد داخلي',
      role: userRole,
      user: userName,
      comment: comment || 'تمت الموافقة والاعتماد الداخلي بنجاح.',
    });

    return await this.repo.saveQuote(quote);
  }

  async rejectInternal(
    quoteId: string,
    userRole: UserRole,
    userName: string,
    reason: string
  ): Promise<QuoteDocument> {
    const quote = await this.repo.getQuoteById(quoteId);
    if (!quote) throw new Error('المقايسة غير موجودة');

    if (!reason || !reason.trim()) {
      throw new Error('سبب الرفض مطلوب لإعادة المقايسة إلى مسودة');
    }

    quote.status = 'draft';
    quote.rejectionReason = reason;
    quote.approvalHistory.push({
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      action: 'إعادة للمسودة (رفض الاعتماد)',
      role: userRole,
      user: userName,
      comment: reason,
    });

    return await this.repo.saveQuote(quote);
  }

  async sendToClient(
    quoteId: string,
    userRole: UserRole,
    userName: string
  ): Promise<QuoteDocument> {
    const quote = await this.repo.getQuoteById(quoteId);
    if (!quote) throw new Error('المقايسة غير موجودة');

    if (quote.status !== 'approved_internal') {
      throw new Error('يمكن إرسال المقايسات المعتمدة داخلياً فقط');
    }

    const settings = await this.repo.getSettings();
    const totals = this.calculateTotals(
      quote.items,
      quote.discountPercent,
      quote.applyVat,
      settings
    );

    // Freeze snapshot on send
    quote.status = 'sent';
    quote.snapshot = {
      frozenAt: new Date().toISOString(),
      clientName: quote.clientName,
      clientAddress: quote.clientAddress,
      items: quote.items.map((it) => {
        const { estimatedUnitCostPiastres, internalNote, ...rest } = it;
        return rest;
      }),
      subtotalPiastres: totals.subtotalPiastres,
      discountPercent: totals.discountPercent,
      discountPiastres: totals.discountPiastres,
      applyVat: quote.applyVat,
      vatPiastres: totals.vatPiastres,
      grandTotalPiastres: totals.grandTotalPiastres,
      termsAndConditions: [
        `مدّة تنفيذ الأعمال: ${quote.executionDays} يوماً عمل من تاريخ استلام الموقع.`,
        `شروط الدفع: ${quote.paymentTerms}`,
        'ضمان لمدة 12 شهراً على جودة الأعمال والتركيب ضد عيوب الصناعة.',
      ],
    };

    quote.approvalHistory.push({
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      action: 'إرسال رسمي للعميل (تجميد الوثيقة)',
      role: userRole,
      user: userName,
    });

    return await this.repo.saveQuote(quote);
  }

  async acceptQuote(
    quoteId: string,
    userRole: UserRole,
    userName: string,
    proofNote: string,
    attachmentUrl?: string
  ): Promise<QuoteDocument> {
    const quote = await this.repo.getQuoteById(quoteId);
    if (!quote) throw new Error('المقايسة غير موجودة');

    if (quote.status !== 'sent') {
      throw new Error('يمكن قبول المقايسات المفتوحة والمرسلة للعملاء فقط');
    }

    if (!proofNote || !proofNote.trim()) {
      throw new Error('ملاحظات إثبات القبول مطلوبة (مثل رقم أمر الشراء أو تفاصيل تحويل الدفعة)');
    }

    quote.status = 'accepted';
    quote.acceptanceProofNote = proofNote;
    quote.acceptanceProofAttachment = attachmentUrl;
    quote.approvalHistory.push({
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      action: 'قبول عرض السعر وتأكيد التعاقد',
      role: userRole,
      user: userName,
      comment: proofNote,
    });

    return await this.repo.saveQuote(quote);
  }

  async createNewVersion(
    quoteId: string,
    userRole: UserRole,
    userName: string
  ): Promise<QuoteDocument> {
    const quote = await this.repo.getQuoteById(quoteId);
    if (!quote) throw new Error('المقايسة الأصلية غير موجودة');

    // Mark old quote as superseded
    quote.status = 'superseded';
    await this.repo.saveQuote(quote);

    // Create new v(version + 1) draft
    const newVersionNumber = quote.version + 1;
    const newDraft: QuoteDocument = {
      ...quote,
      id: `qt-${Date.now()}`,
      version: newVersionNumber,
      status: 'draft',
      snapshot: undefined,
      rejectionReason: undefined,
      acceptanceProofNote: undefined,
      acceptanceProofAttachment: undefined,
      approvalHistory: [
        {
          id: `act-${Date.now()}`,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
          action: `إنشاء نسخة جديدة (v${newVersionNumber}) مستوردة من (v${quote.version})`,
          role: userRole,
          user: userName,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return await this.repo.saveQuote(newDraft);
  }

  // Check Follow-Up Status (sent quotes > N days without reply)
  getQuotesNeedingFollowUp(
    quotes: QuoteDocument[],
    followUpDays: number = 5,
    nowDate: Date = new Date()
  ): { quote: QuoteDocument; daysPending: number }[] {
    const results: { quote: QuoteDocument; daysPending: number }[] = [];

    quotes.forEach((q) => {
      if (q.status === 'sent') {
        const issue = new Date(q.issueDate);
        const diffMs = nowDate.getTime() - issue.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        if (diffDays >= followUpDays) {
          results.push({ quote: q, daysPending: diffDays });
        }
      }
    });

    return results;
  }
}
