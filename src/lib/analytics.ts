export interface AnalyticsItem {
  item_id: string;
  item_name: string;
  item_variant?: string;
  price: number;
  quantity: number;
}

export interface PurchaseCustomerData {
  email?: string;
  phone?: string;
  name?: string;
  postalCode?: string;
  city?: string;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function getGtag(): ((...args: unknown[]) => void) | null {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') {
    return null;
  }
  return window.gtag;
}

function normalizeUkPhone(rawPhone?: string): string | undefined {
  if (!rawPhone) return undefined;
  const cleaned = rawPhone.replace(/[^\d+]/g, '');
  if (!cleaned) return undefined;
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.startsWith('00')) return `+${cleaned.slice(2)}`;
  if (cleaned.startsWith('0')) return `+44${cleaned.slice(1)}`;
  if (cleaned.startsWith('44')) return `+${cleaned}`;
  return `+44${cleaned}`;
}

export function trackAddToCart(item: {
  productId: string;
  name: string;
  variantName?: string;
  price: number;
  quantity: number;
}) {
  const gtag = getGtag();
  if (!gtag) return;

  const value = Number((item.price * item.quantity).toFixed(2));
  const analyticsItem: AnalyticsItem = {
    item_id: item.productId,
    item_name: item.name,
    ...(item.variantName ? { item_variant: item.variantName } : {}),
    price: Number(item.price.toFixed(2)),
    quantity: item.quantity,
  };

  gtag('event', 'add_to_cart', {
    currency: 'GBP',
    value,
    items: [analyticsItem],
  });
}

export function trackBeginCheckout(
  items: {
    productId: string;
    name: string;
    variantName?: string;
    price: number;
    quantity: number;
  }[],
  subtotal: number
) {
  const gtag = getGtag();
  if (!gtag || items.length === 0) return;

  const analyticsItems: AnalyticsItem[] = items.map((item) => ({
    item_id: item.productId,
    item_name: item.name,
    ...(item.variantName ? { item_variant: item.variantName } : {}),
    price: Number(item.price.toFixed(2)),
    quantity: item.quantity,
  }));

  gtag('event', 'begin_checkout', {
    currency: 'GBP',
    value: Number(subtotal.toFixed(2)),
    items: analyticsItems,
  });
}

export function trackOrderPurchase(params: {
  orderNumber: string;
  totalAmount: number;
  deliveryFee: number;
  paymentMethod: string;
  items: {
    productId: string;
    name: string;
    variantName?: string;
    price: number;
    quantity: number;
  }[];
  customer?: PurchaseCustomerData;
}) {
  const gtag = getGtag();
  if (!gtag) return;

  const { orderNumber, totalAmount, deliveryFee, paymentMethod, items, customer } = params;

  // Enhanced Conversions user data (hashed automatically by gtag.js)
  if (customer) {
    const email = customer.email?.trim().toLowerCase();
    const phone = normalizeUkPhone(customer.phone);
    const nameParts = (customer.name || '').trim().split(/\s+/).filter(Boolean);
    const firstName = nameParts[0];
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : undefined;
    const postalCode = customer.postalCode?.trim().toUpperCase();

    const userData: Record<string, unknown> = {};
    if (email) userData.email = email;
    if (phone) userData.phone_number = phone;

    const address: Record<string, string> = { country: 'GB' };
    if (firstName) address.first_name = firstName;
    if (lastName) address.last_name = lastName;
    if (postalCode) address.postal_code = postalCode;
    if (customer.city) address.city = customer.city;
    if (Object.keys(address).length > 1) {
      userData.address = address;
    }

    if (Object.keys(userData).length > 0) {
      gtag('set', 'user_data', userData);
    }
  }

  const analyticsItems: AnalyticsItem[] = items.map((item) => ({
    item_id: item.productId,
    item_name: item.name,
    ...(item.variantName ? { item_variant: item.variantName } : {}),
    price: Number(item.price.toFixed(2)),
    quantity: item.quantity,
  }));

  const eventPayload = {
    transaction_id: orderNumber,
    value: Number(totalAmount.toFixed(2)),
    currency: 'GBP',
    shipping: Number(deliveryFee.toFixed(2)),
    payment_type: paymentMethod,
    items: analyticsItems,
  };

  // 1. Google Ads custom conversion event configured by the account
  gtag('event', 'Satin_alma', eventPayload);

  // 2. Standard GA4 e-commerce purchase event for revenue reporting
  gtag('event', 'purchase', eventPayload);

  // 3. Optional direct Google Ads send_to conversion if AW ID & Label are configured
  const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  const purchaseLabel = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL;
  if (adsId && purchaseLabel) {
    gtag('event', 'conversion', {
      send_to: `${adsId}/${purchaseLabel}`,
      value: Number(totalAmount.toFixed(2)),
      currency: 'GBP',
      transaction_id: orderNumber,
    });
  }
}
