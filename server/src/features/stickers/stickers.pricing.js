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
