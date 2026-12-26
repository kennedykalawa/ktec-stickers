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
      label: 'Half A4',
      widthMm: 148,
      heightMm: 210,
      unitPriceKes: 150,
      px300Dpi: { width: 1748, height: 2480 },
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
};

export function computePrice(catalog, { sizeTier, finish, quantity }) {
  const tier = catalog.sizeTiers.find((t) => t.id === sizeTier) || catalog.sizeTiers[0];
  const finishObj = catalog.finishes.find((f) => f.id === finish) || catalog.finishes[0];
  const qty = Math.max(1, Number(quantity) || 1);
  const unitPrice = tier.unitPriceKes + finishObj.extraPerUnitKes;
  return {
    tier,
    finish: finishObj,
    quantity: qty,
    unitPrice,
    totalPrice: unitPrice * qty,
  };
}
