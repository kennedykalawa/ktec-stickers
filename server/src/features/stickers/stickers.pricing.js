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
