export const DEFAULT_PRICING = {
  currency: 'KES',
  sizeTiers: [
    {
      id: 'small',
      label: 'Smallest',
      widthMm: 50,
      heightMm: 50,
      unitPriceKes: 20,
      px300Dpi: { width: 591, height: 591 },
    },
    {
      id: 'medium',
      label: 'Medium',
      widthMm: 75,
      heightMm: 75,
      unitPriceKes: 40,
      px300Dpi: { width: 886, height: 886 },
    },
    {
      id: 'half_a4',
      label: 'Half A4 (Horizontal)',
      widthMm: 210,
      heightMm: 148,
      unitPriceKes: 150,
      px300Dpi: { width: 2480, height: 1748 },
    },
    {
      id: 'a4',
      label: 'Full A4',
      widthMm: 210,
      heightMm: 297,
      unitPriceKes: 280,
      px300Dpi: { width: 2480, height: 3508 },
    },
  ],
  finishes: [
    { id: 'glossy', label: 'Glossy Vinyl', extraPerUnitKes: 0 },
    { id: 'matte', label: 'Matte Vinyl', extraPerUnitKes: 0 },
    { id: 'transparent', label: 'Transparent Clear', extraPerUnitKes: 5 },
  ],
  settings: {
    normalMoq: 3,
    bulkMoq: 50,
    bulkDiscount50: 10,
    bulkDiscount100: 15,
    bulkDiscount250: 25,
  },
};

function mmTo300DpiPx(mm) {
  return Math.round((Number(mm) * 300) / 25.4);
}

export function computePrice(
  catalog,
  {
    sizeTier,
    finish,
    quantity,
    orderType = 'normal',
    customWidthMm,
    customHeightMm,
    skipMoq = false,
  },
) {
  const tier = catalog.sizeTiers.find((t) => t.id === sizeTier) || catalog.sizeTiers[0];
  const finishObj = catalog.finishes.find((f) => f.id === finish) || catalog.finishes[0];
  const settings = { ...DEFAULT_PRICING.settings, ...(catalog.settings || {}) };
  const minQty = skipMoq ? 1 : orderType === 'bulk' ? Number(settings.bulkMoq) : Number(settings.normalMoq);
  const qty = Math.max(minQty, Number(quantity) || minQty);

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

  const unitPrice = baseUnitPrice + Number(finishObj.extraPerUnitKes);
  const subtotal = unitPrice * qty;

  let discountPercent = 0;
  if (orderType === 'bulk' || qty >= Number(settings.bulkMoq)) {
    if (qty >= 250) discountPercent = Number(settings.bulkDiscount250);
    else if (qty >= 100) discountPercent = Number(settings.bulkDiscount100);
    else if (qty >= Number(settings.bulkMoq)) discountPercent = Number(settings.bulkDiscount50);
  }

  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const totalPrice = Math.max(0, subtotal - discountAmount);

  return {
    tier: {
      ...tier,
      widthMm,
      heightMm,
      px300Dpi: {
        width: mmTo300DpiPx(widthMm),
        height: mmTo300DpiPx(heightMm),
      },
    },
    finish: finishObj,
    minQty,
    quantity: qty,
    unitPrice,
    subtotal,
    discountPercent,
    discountAmount,
    totalPrice,
  };
}
