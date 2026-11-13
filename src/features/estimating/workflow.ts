/**
 * workflow.ts
 * Lifecycle state transitions, role permissions, and versioning engine.
 * Adheres strictly to /docs/agent-context.md section 4.12.
 */

import { Quote, QuoteStatus, UserRole, ClientQuoteDTO } from './types';

/**
 * Checks whether a role has permission to see cost and margin.
 * Strictly OWNER and PROJECT_MANAGER only.
 */
export function hasViewCost(role: UserRole): boolean {
  return role === 'owner' || role === 'project_manager';
}

/**
 * Validates whether quote items are complete and ready for review/sending.
 * Returns array of validation error messages.
 */
export function validateQuoteCompleteness(quote: Quote): string[] {
  const errors: string[] = [];

  if (!quote.items || quote.items.length === 0) {
    errors.push('المقايسة يجب أن تحتوي على بند واحد على الأقل');
    return errors;
  }

  quote.items.forEach((item, idx) => {
    const rowNum = idx + 1;
    if (!item.name || item.name.trim().length === 0) {
      errors.push(`البند رقم ${rowNum}: اسم البند إجباري`);
    }
    if (!item.workType) {
      errors.push(`البند رقم ${rowNum}: نوع العمل إجباري`);
    }
    if (!item.unit) {
      errors.push(`البند رقم ${rowNum}: وحدة القياس إجبارية`);
    }
    if (typeof item.quantity !== 'number' || isNaN(item.quantity) || item.quantity <= 0) {
      errors.push(`البند رقم ${rowNum}: الكمية يجب أن تكون أكبر من صفر`);
    }
    if (typeof item.unitPricePiastres !== 'number' || isNaN(item.unitPricePiastres) || item.unitPricePiastres < 0) {
      errors.push(`البند رقم ${rowNum}: سعر الوحدة يجب أن يكون رقماً صحيحاً موجباً`);
    }
  });

  return errors;
}

/**
 * Determines whether a user in a given role can transition the quote to the target status.
 */
export function canTransitionQuote(
  quote: Quote,
  targetStatus: QuoteStatus,
  role: UserRole
): { allowed: boolean; reason?: string } {
  // 1. Site Engineer has zero access to estimating workflow
  if (role === 'site_engineer') {
    return { allowed: false, reason: 'مهندس الموقع ليس لديه صلاحية على قسم المقايسات' };
  }

  // 2. Draft -> In Review
  if (targetStatus === 'in_review') {
    if (quote.status !== 'draft') {
      return { allowed: false, reason: 'طلب المراجعة متاح للمسودات فقط' };
    }
    if (role !== 'sales' && role !== 'project_manager' && role !== 'owner') {
      return { allowed: false, reason: 'ليس لديك صلاحية طلب مراجعة المقايسة' };
    }
    const validationErrors = validateQuoteCompleteness(quote);
    if (validationErrors.length > 0) {
      return { allowed: false, reason: validationErrors[0] };
    }
    return { allowed: true };
  }

  // 3. In Review -> Approved Internal
  if (targetStatus === 'approved_internal') {
    if (quote.status !== 'in_review') {
      return { allowed: false, reason: 'الاعتماد متاح فقط للمقايسات التي قيد المراجعة' };
    }
    // Exception-based approval rule:
    if (quote.needsOwnerApproval) {
      if (role !== 'owner') {
        return {
          allowed: false,
          reason: 'هذه المقايسة تحتاج موافقة المالك حصراً بسبب تجاوز الحدود المعتمدة',
        };
      }
    } else {
      if (role !== 'project_manager' && role !== 'owner') {
        return { allowed: false, reason: 'صلاحية الاعتماد لمدير المشاريع أو المالك فقط' };
      }
    }
    return { allowed: true };
  }

  // 4. In Review -> Draft (Rejection during internal review)
  if (targetStatus === 'draft' && quote.status === 'in_review') {
    if (role !== 'project_manager' && role !== 'owner') {
      return { allowed: false, reason: 'صلاحية الرفض لمدير المشاريع أو المالك فقط' };
    }
    return { allowed: true };
  }

  // 5. Approved Internal -> Sent
  if (targetStatus === 'sent') {
    if (quote.status !== 'approved_internal') {
      return { allowed: false, reason: 'لا يمكن إرسال المقايسة إلا بعد اعتمادها داخلياً' };
    }
    if (role !== 'sales' && role !== 'project_manager' && role !== 'owner') {
      return { allowed: false, reason: 'ليس لديك صلاحية إرسال المقايسة' };
    }
    return { allowed: true };
  }

  // 6. Sent -> Accepted
  if (targetStatus === 'accepted') {
    if (quote.status !== 'sent') {
      return { allowed: false, reason: 'تسجيل القبول متاح فقط للعروض المرسلة للعميل' };
    }
    if (role !== 'sales' && role !== 'project_manager' && role !== 'owner') {
      return { allowed: false, reason: 'ليس لديك صلاحية تسجيل قبول العرض' };
    }
    return { allowed: true };
  }

  // 7. Sent -> Rejected
  if (targetStatus === 'rejected') {
    if (quote.status !== 'sent') {
      return { allowed: false, reason: 'تسجيل الرفض متاح فقط للعروض المرسلة' };
    }
    if (role !== 'sales' && role !== 'project_manager' && role !== 'owner') {
      return { allowed: false, reason: 'ليس لديك صلاحية تسجيل رفض العرض' };
    }
    return { allowed: true };
  }

  return { allowed: false, reason: 'عملية التحويل غير مدعومة' };
}

/**
 * Creates a clean client-facing snapshot DTO.
 * Excludes all cost, profit, margin, internal notes, and internal triggers.
 */
export function generateClientSnapshot(quote: Quote): ClientQuoteDTO {
  return {
    id: quote.id,
    code: `${quote.number} · v${quote.version}`,
    status: quote.status,
    clientName: quote.clientName,
    projectName: quote.projectName,
    siteLocation: quote.siteLocation,
    issueDate: quote.issueDate,
    validUntil: quote.validUntil,
    executionDays: quote.executionDays,
    paymentTerms: quote.paymentTerms,
    currency: quote.currency,

    sections: [...quote.sections],
    items: quote.items.map((it) => ({
      id: it.id,
      sectionId: it.sectionId,
      name: it.name,
      description: it.description,
      workType: it.workType,
      unit: it.unit,
      quantity: it.quantity,
      unitPricePiastres: it.unitPricePiastres,
      lineTotalPiastres: it.lineTotalPiastres,
      isOptional: it.isOptional,
      attachmentUrl: it.attachmentUrl,
      order: it.order,
    })),

    subtotalPiastres: quote.subtotalPiastres,
    discountPercent: quote.discountPercent,
    discountAmountPiastres: quote.discountAmountPiastres,
    isVatIncluded: quote.isVatIncluded,
    vatPercent: quote.vatPercent,
    vatAmountPiastres: quote.vatAmountPiastres,
    grandTotalPiastres: quote.grandTotalPiastres,
    optionalTotalPiastres: quote.optionalTotalPiastres,

    clientNotes: quote.clientNotes,
    snapshotTimestamp: new Date().toISOString(),
  };
}

/**
 * Checks if a quote has passed its validity date.
 */
export function isQuoteExpired(quote: Quote, referenceDate: Date = new Date()): boolean {
  if (quote.status !== 'sent') return false;
  if (!quote.validUntil) return false;
  const validUntilDate = new Date(quote.validUntil);
  // Expired if current date is strictly past valid until date
  return referenceDate.getTime() > validUntilDate.getTime();
}

/**
 * Checks if a quote is approaching expiry (within N days, e.g. 7 days).
 */
export function isQuoteExpiringSoon(quote: Quote, withinDays: number = 7, referenceDate: Date = new Date()): boolean {
  if (quote.status !== 'sent') return false;
  if (!quote.validUntil) return false;
  const validUntilDate = new Date(quote.validUntil);
  const diffTime = validUntilDate.getTime() - referenceDate.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays >= 0 && diffDays <= withinDays;
}

/**
 * Checks if a quote needs follow-up (sent for N days with no reply, default 5).
 */
export function isQuoteNeedingFollowUp(quote: Quote, followUpDays: number = 5, referenceDate: Date = new Date()): boolean {
  if (quote.status !== 'sent') return false;
  const sentAudit = quote.auditLogs.find((l) => l.action === 'send');
  const baseTime = sentAudit ? new Date(sentAudit.timestamp).getTime() : new Date(quote.issueDate).getTime();
  const diffDays = Math.floor((referenceDate.getTime() - baseTime) / (1000 * 60 * 60 * 24));
  return diffDays >= followUpDays;
}
