export const DEFAULT_SIZE_TIERS = {
  small: {
    id: 'small',
    label: 'Smallest',
    widthMm: 50,
    heightMm: 50,
    unitPriceKes: 20,
    px300Dpi: { width: 591, height: 591 },
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    widthMm: 75,
    heightMm: 75,
    unitPriceKes: 40,
    px300Dpi: { width: 886, height: 886 },
  },
  half_a4: {
    id: 'half_a4',
    label: 'Half A4 (Horizontal)',
    widthMm: 210,
    heightMm: 148,
    unitPriceKes: 150,
    px300Dpi: { width: 2480, height: 1748 },
  },
  a4: {
    id: 'a4',
    label: 'Full A4',
    widthMm: 210,
    heightMm: 297,
    unitPriceKes: 280,
    px300Dpi: { width: 2480, height: 3508 },
  },
};

export const DEFAULT_FINISH_OPTIONS = {
  glossy: { id: 'glossy', label: 'Glossy Vinyl', extraPerUnitKes: 0 },
  matte: { id: 'matte', label: 'Matte Vinyl', extraPerUnitKes: 0 },
  transparent: { id: 'transparent', label: 'Transparent Clear', extraPerUnitKes: 5 },
};

export const DEFAULT_ORDER_SETTINGS = {
  normalMoq: 3,
  bulkMoq: 50,
  bulkDiscount50: 10,
  bulkDiscount100: 15,
  bulkDiscount250: 25,
};

export const SIZE_TIERS = DEFAULT_SIZE_TIERS;
export const FINISH_OPTIONS = DEFAULT_FINISH_OPTIONS;

/**
 * Converts physical millimeter dimensions to pixel dimensions at 300 DPI print quality.
 */
export function mmTo300DpiPx(mm) {
  return Math.round((Number(mm) * 300) / 25.4);
}

/**
 * Validates size tier, material finish, and quantity server-side so clients
 * cannot tamper with calculated KES prices.
 */
export function calculateStickerPrice(
  {
    sizeTier,
    quantity = 3,
    finish = 'glossy',
    orderType = 'normal',
    customWidthMm,
    customHeightMm,
    skipMoq = false,
    discountOverridePercent = null,
  },
  catalog = {
    sizeTiers: Object.values(DEFAULT_SIZE_TIERS),
    finishes: Object.values(DEFAULT_FINISH_OPTIONS),
    settings: DEFAULT_ORDER_SETTINGS,
  },
) {
  const tier = catalog.sizeTiers.find((t) => t.id === sizeTier);
  if (!tier) {
    const err = new Error(`Invalid sizeTier: ${sizeTier}`);
    err.status = 400;
    throw err;
  }

  const finishOption = catalog.finishes.find((f) => f.id === finish);
  if (!finishOption) {
    const err = new Error(`Invalid finish: ${finish}`);
    err.status = 400;
    throw err;
  }

  const settings = { ...DEFAULT_ORDER_SETTINGS, ...(catalog.settings || {}) };
  const cleanType = orderType === 'bulk' ? 'bulk' : 'normal';
  const minQty = skipMoq ? 1 : cleanType === 'bulk' ? Number(settings.bulkMoq) : Number(settings.normalMoq);

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < minQty || qty > 10000) {
    const err = new Error(
      `Minimum order quantity for ${cleanType} orders is ${minQty} sticker(s)`,
    );
    err.status = 400;
    throw err;
  }

  let widthMm = Number(tier.widthMm);
  let heightMm = Number(tier.heightMm);
  let baseUnitPrice = Number(tier.unitPriceKes);

  if (customWidthMm && customHeightMm) {
    widthMm = Math.max(20, Math.min(210, Math.round(Number(customWidthMm))));
    heightMm = Math.max(20, Math.min(297, Math.round(Number(customHeightMm))));
    const baseArea = Math.max(1, Number(tier.widthMm) * Number(tier.heightMm));
    const customArea = widthMm * heightMm;
    baseUnitPrice = Math.max(20, Math.round((Number(tier.unitPriceKes) * customArea) / baseArea));
  }

  const unitPrice = baseUnitPrice + Number(finishOption.extraPerUnitKes);
  const subtotal = unitPrice * qty;

  let discountPercent = 0;
  if (discountOverridePercent !== null) {
    discountPercent = Number(discountOverridePercent);
  } else if (cleanType === 'bulk' || qty >= Number(settings.bulkMoq)) {
    if (qty >= 250) discountPercent = Number(settings.bulkDiscount250);
    else if (qty >= 100) discountPercent = Number(settings.bulkDiscount100);
    else if (qty >= Number(settings.bulkMoq)) discountPercent = Number(settings.bulkDiscount50);
  }

  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const totalPrice = Math.max(0, subtotal - discountAmount);

  return {
    tier: { ...tier, widthMm, heightMm },
    finish: finishOption,
    orderType: cleanType,
    quantity: qty,
    unitPrice,
    subtotal,
    discountPercent,
    discountAmount,
    totalPrice,
  };
}
