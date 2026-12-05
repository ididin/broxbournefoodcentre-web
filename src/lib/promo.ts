export type PromotionStatus = 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'INACTIVE';

export interface PromoDateFields {
    isPromoted?: boolean;
    promoStartDate?: string | Date | null;
    promoEndDate?: string | Date | null;
}

function toDate(val?: string | Date | null): Date | null {
    if (!val) return null;
    const d = val instanceof Date ? val : new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Returns true if the product's promotion is enabled AND currently within its date range
 * (inclusive of start and end timestamps). Products with no dates set remain active
 * whenever isPromoted is true.
 */
export function isPromotionCurrentlyActive(
    product: PromoDateFields,
    now: Date = new Date()
): boolean {
    if (!product.isPromoted) return false;

    const start = toDate(product.promoStartDate);
    const end = toDate(product.promoEndDate);

    if (start && now < start) return false;
    if (end && now > end) return false;

    return true;
}

/**
 * Returns the promotion lifecycle status for Admin display & filtering.
 */
export function getPromotionStatus(
    product: PromoDateFields,
    now: Date = new Date()
): PromotionStatus {
    if (!product.isPromoted) return 'INACTIVE';

    const start = toDate(product.promoStartDate);
    const end = toDate(product.promoEndDate);

    if (start && now < start) return 'SCHEDULED';
    if (end && now > end) return 'EXPIRED';

    return 'ACTIVE';
}

/**
 * Prisma `where` clause fragment for querying products with a currently active promotion.
 */
export function getActivePromoWhere(now: Date = new Date()) {
    return {
        isPromoted: true,
        AND: [
            { OR: [{ promoStartDate: null }, { promoStartDate: { lte: now } }] },
            { OR: [{ promoEndDate: null }, { promoEndDate: { gte: now } }] },
        ],
    };
}

/**
 * Converts a Date or ISO string to YYYY-MM-DD for HTML <input type="date">.
 */
export function toDateInputValue(val?: string | Date | null): string {
    const d = toDate(val);
    if (!d) return '';
    return d.toISOString().slice(0, 10);
}

/**
 * Formats promo start/end dates into a compact human-readable label (e.g. "07 Dec – 11 Dec 2026").
 */
export function formatPromoDateRange(
    startVal?: string | Date | null,
    endVal?: string | Date | null
): string | null {
    const start = toDate(startVal);
    const end = toDate(endVal);
    if (!start && !end) return null;

    const fmt = (d: Date, withYear = false) =>
        d.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            ...(withYear ? { year: 'numeric' } : {}),
            timeZone: 'UTC',
        });

    if (start && end) {
        const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
        return `${fmt(start, !sameYear)} – ${fmt(end, true)}`;
    }
    if (start) return `From ${fmt(start, true)}`;
    return `Until ${fmt(end!, true)}`;
}
