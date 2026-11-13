/**
 * types.ts
 * Estimating & Pricing domain types and contracts.
 * Adheres strictly to /docs/agent-context.md section 4.12.
 */

export type WorkType =
  | 'دهانات'
  | 'كهرباء'
  | 'سباكة'
  | 'بلاط'
  | 'نجارة'
  | 'جبس بورد'
  | 'ألوميتال'
  | 'عزل'
  | 'تكييف'
  | 'ديكورات'
  | 'أخرى';

export const WORK_TYPES: WorkType[] = [
  'دهانات',
  'كهرباء',
  'سباكة',
  'بلاط',
  'نجارة',
  'جبس بورد',
  'ألوميتال',
  'عزل',
  'تكييف',
  'ديكورات',
  'أخرى',
];

export type QuoteUnit =
  | 'م²'
  | 'م.ط'
  | 'نقطة'
  | 'عدد'
  | 'مقطوعية'
  | 'كجم'
  | 'طن'
  | 'يوم عمل';

export const QUOTE_UNITS: QuoteUnit[] = [
  'م²',
  'م.ط',
  'نقطة',
  'عدد',
  'مقطوعية',
  'كجم',
  'طن',
  'يوم عمل',
];

export type QuoteStatus =
  | 'draft'               // مسودة
  | 'in_review'           // قيد المراجعة
  | 'approved_internal'   // معتمدة داخلياً
  | 'sent'                // مُرسلة (مجمدة)
  | 'accepted'            // مقبولة
  | 'rejected'            // مرفوضة
  | 'expired'             // منتهية الصلاحية
  | 'superseded';         // مستبدلة بنسخة أحدث

export type UserRole =
  | 'owner'
  | 'project_manager'
  | 'site_engineer'
  | 'accountant'
  | 'sales';

export interface QuoteSection {
  id: string;
  quoteId: string;
  title: string;
  order: number;
}

export interface QuoteItem {
  id: string;
  quoteId: string;
  sectionId?: string; // Optional single-level section
  name: string; // Required
  description?: string;
  workType: WorkType; // REQUIRED on every item
  unit: QuoteUnit; // Required
  quantity: number; // Required, supports decimals
  unitPricePiastres: number; // Stored in integer piastres
  lineTotalPiastres: number; // quantity * unitPricePiastres (computed)
  // Internal costing fields (guarded by view_cost permission)
  estimatedUnitCostPiastres?: number; // Optional unit cost
  estimatedTotalCostPiastres?: number; // quantity * estimatedUnitCostPiastres
  marginPercent?: number; // Computed margin %
  internalNote?: string; // Never shown to client
  attachmentUrl?: string; // Material photo or spec
  isOptional: boolean; // Optional item: EXCLUDED from totals until accepted
  order: number;
}

export interface Party {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  role: 'client' | 'supplier' | 'contractor' | 'developer';
  commercialRegistration?: string;
  taxNumber?: string;
}

export interface LibraryItem {
  id: string;
  name: string;
  workType: WorkType;
  unit: QuoteUnit;
  defaultPricePiastres: number;
  estimatedCostPiastres?: number;
  lastCostUpdate: string; // ISO date
  isOutdated?: boolean; // Warning if older than setting (default 90 days)
}

/**
 * Company Estimating Settings
 */
export interface CompanyEstimatingSettings {
  maxDiscountPercent: number; // Default 5%
  minMarginPercent: number; // Default 15%
  followUpDays: number; // Default 5 days
  defaultValidityDays: number; // Default 14 days
  defaultVatPercent: number; // Default 14%
  optionalAmountThresholdPiastres?: number; // Optional approval ceiling
  outdatedCostDays: number; // Default 90 days
}

export interface ApprovalAuditLog {
  id: string;
  quoteId: string;
  action: 'create' | 'submit_review' | 'approve_internal' | 'reject' | 'send' | 'accept' | 'supersede';
  performedByRole: UserRole;
  performedByName: string;
  timestamp: string; // ISO string
  comment?: string;
}

/**
 * Full Internal Quote representation
 */
export interface Quote {
  id: string;
  number: string; // e.g. "QT-2025-0842"
  version: number; // e.g. 1 -> displayed as "QT-2025-0842 · v1"
  status: QuoteStatus;
  clientPartyId: string;
  clientName: string;
  projectName: string;
  siteLocation: string;
  issueDate: string; // YYYY-MM-DD
  validUntil: string; // YYYY-MM-DD
  executionDays: number;
  paymentTerms: string;
  currency: string; // Default: 'ج.م'

  // Items and Sections
  sections: QuoteSection[];
  items: QuoteItem[];

  // Document-level totals
  discountPercent: number; // Single document-level percentage discount
  isVatIncluded: boolean; // 14% toggle
  vatPercent: number;

  subtotalPiastres: number; // Sum of non-optional items
  discountAmountPiastres: number; // subtotal * discountPercent / 100
  taxableBasePiastres: number; // subtotal - discountAmount
  vatAmountPiastres: number; // taxableBase * vatPercent / 100 (if enabled)
  grandTotalPiastres: number; // taxableBase + vatAmount
  optionalTotalPiastres: number; // Total value of optional items

  // Internal financials (available only with view_cost)
  estimatedTotalCostPiastres?: number;
  expectedProfitPiastres?: number;
  marginPercent?: number;
  hasUnknownCostItems: boolean;

  // Approval by exception triggers
  needsOwnerApproval: boolean;
  ownerApprovalReasons?: string[];

  // Notes & tracking
  clientNotes?: string;
  internalNotes?: string;
  rejectionReason?: string;
  acceptanceProof?: string;

  // Frozen snapshot captured upon "sent" status
  frozenSnapshot?: ClientQuoteDTO;

  // Version linking
  parentQuoteId?: string; // If this is v2, links to v1
  supersededByQuoteId?: string; // If this v1 is superseded by v2

  auditLogs: ApprovalAuditLog[];
  createdByRole: UserRole;
  createdAt: string;
  updatedAt: string;
}

/**
 * Client-facing Quote DTO
 * STRICTLY STRIPPED of:
 * - estimatedUnitCostPiastres
 * - estimatedTotalCostPiastres
 * - marginPercent
 * - expectedProfitPiastres
 * - internalNotes
 * - ownerApprovalReasons
 * - needsOwnerApproval
 */
export interface ClientQuoteItemDTO {
  id: string;
  sectionId?: string;
  name: string;
  description?: string;
  workType: WorkType;
  unit: QuoteUnit;
  quantity: number;
  unitPricePiastres: number;
  lineTotalPiastres: number;
  isOptional: boolean;
  attachmentUrl?: string;
  order: number;
}

export interface ClientQuoteDTO {
  id: string;
  code: string; // "QT-2025-0842 · v1"
  status: QuoteStatus;
  clientName: string;
  projectName: string;
  siteLocation: string;
  issueDate: string;
  validUntil: string;
  executionDays: number;
  paymentTerms: string;
  currency: string;

  sections: QuoteSection[];
  items: ClientQuoteItemDTO[];

  subtotalPiastres: number;
  discountPercent: number;
  discountAmountPiastres: number;
  isVatIncluded: boolean;
  vatPercent: number;
  vatAmountPiastres: number;
  grandTotalPiastres: number;
  optionalTotalPiastres: number;

  clientNotes?: string;
  snapshotTimestamp: string;
}

/**
 * Filter and query params
 */
export interface QuoteQueryParams {
  status?: QuoteStatus | 'all' | 'needs_follow_up' | 'expiring_soon';
  clientId?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
}

export interface QuoteMetrics {
  openDraftsCount: number;
  sentAwaitingReplyCount: number;
  sentAwaitingReplyValuePiastres: number;
  acceptanceRatePercent: number;
  expiringIn7DaysCount: number;
  needsFollowUpCount: number;
}
