/**
 * money.ts
 * Integer piastre math & formatting helpers.
 * 1 EGP = 100 piastres. Prevents floating-point drift in accounting computations.
 */

/**
 * Converts EGP float or int to integer piastres.
 * e.g. 120.50 -> 12050
 */
export function toPiastres(egp: number): number {
  if (isNaN(egp)) return 0;
  return Math.round(egp * 100);
}

/**
 * Converts integer piastres to EGP decimal number.
 * e.g. 12050 -> 120.50
 */
export function toEGP(piastres: number): number {
  if (!piastres || isNaN(piastres)) return 0;
  return piastres / 100;
}

/**
 * Sums multiple piastre amounts.
 */
export function addPiastres(...amounts: number[]): number {
  return amounts.reduce((acc, curr) => acc + (isNaN(curr) ? 0 : Math.round(curr)), 0);
}

/**
 * Multiplies unit price in piastres by quantity (supports decimals, e.g. 12.75 m²).
 * Rounds to nearest integer piastre.
 */
export function multiplyPiastres(unitPricePiastres: number, quantity: number): number {
  if (!unitPricePiastres || !quantity || isNaN(unitPricePiastres) || isNaN(quantity)) {
    return 0;
  }
  return Math.round(unitPricePiastres * quantity);
}

/**
 * Calculates a percentage of a piastre amount.
 * e.g. applyPercentPiastres(100000, 14) -> 14000
 */
export function applyPercentPiastres(basePiastres: number, percent: number): number {
  if (!basePiastres || !percent || isNaN(basePiastres) || isNaN(percent)) {
    return 0;
  }
  return Math.round((basePiastres * percent) / 100);
}

/**
 * Calculates profit margin percentage from revenue and cost:
 * Margin % = ((Revenue - Cost) / Revenue) * 100
 * Rounded to 1 decimal place.
 */
export function calculateMarginPercent(revenuePiastres: number, costPiastres: number): number {
  if (!revenuePiastres || revenuePiastres <= 0 || isNaN(revenuePiastres)) {
    return 0;
  }
  const cost = isNaN(costPiastres) ? 0 : costPiastres;
  const profit = revenuePiastres - cost;
  const rawMargin = (profit / revenuePiastres) * 100;
  return Math.round(rawMargin * 10) / 10;
}

/**
 * Formats integer piastres as an EGP string with thousands separators and 2 decimal places.
 * Always renders Western digits (0-9) as agreed in /docs/agent-context.md.
 * e.g. 52000000 -> "520,000.00" or "520,000.00 ج.م"
 */
export function formatPiastres(
  piastres: number | undefined | null,
  options?: {
    includeCurrency?: boolean;
    currency?: string;
  }
): string {
  const amount = typeof piastres === 'number' && !isNaN(piastres) ? piastres : 0;
  const egp = toEGP(amount);

  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: true,
  }).format(egp);

  if (options?.includeCurrency) {
    const currency = options.currency || 'ج.م';
    // Keep amount and currency unified
    return `${formatted} ${currency}`;
  }

  return formatted;
}
