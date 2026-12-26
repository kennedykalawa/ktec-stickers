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
    label: 'Half A4',
    widthMm: 148,
    heightMm: 210,
    unitPriceKes: 150,
    px300Dpi: { width: 1748, height: 2480 },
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
  { sizeTier, quantity = 1, finish = 'glossy' },
  catalog = {
    sizeTiers: Object.values(DEFAULT_SIZE_TIERS),
    finishes: Object.values(DEFAULT_FINISH_OPTIONS),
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

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 1000) {
    const err = new Error('Quantity must be an integer between 1 and 1000');
    err.status = 400;
    throw err;
  }

  const unitPrice = Number(tier.unitPriceKes) + Number(finishOption.extraPerUnitKes);
  const totalPrice = unitPrice * qty;

  return {
    tier,
    finish: finishOption,
    quantity: qty,
    unitPrice,
    totalPrice,
  };
}
