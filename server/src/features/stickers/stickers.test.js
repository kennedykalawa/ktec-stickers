import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateStickerPrice } from './stickers.pricing.js';
import { buildWhatsappShareUrl, getPricingCatalog } from './stickers.service.js';

test('smallest sticker costs KES 20 for glossy finish', () => {
  const result = calculateStickerPrice({ sizeTier: 'small', quantity: 1, finish: 'glossy' });
  assert.equal(result.unitPrice, 20);
  assert.equal(result.totalPrice, 20);
  assert.equal(result.tier.widthMm, 50);
  assert.equal(result.tier.heightMm, 50);
});

test('transparent finish adds KES 5 per unit and multiplies by quantity', () => {
  const result = calculateStickerPrice({ sizeTier: 'half_a4', quantity: 3, finish: 'transparent' });
  assert.equal(result.unitPrice, 155);
  assert.equal(result.totalPrice, 465);
});

test('calculateStickerPrice rejects invalid sizeTier or quantity', () => {
  assert.throws(() => calculateStickerPrice({ sizeTier: 'giant', quantity: 1 }), /Invalid sizeTier/);
  assert.throws(() => calculateStickerPrice({ sizeTier: 'small', quantity: 0 }), /Quantity must be an integer/);
});

test('getPricingCatalog returns KES currency and all 4 size tiers', () => {
  const catalog = getPricingCatalog();
  assert.equal(catalog.currency, 'KES');
  assert.equal(catalog.sizeTiers.length, 4);
  assert.equal(catalog.finishes.length, 3);
});

test('buildWhatsappShareUrl includes short code, size, total, and preview URL', () => {
  const url = buildWhatsappShareUrl({
    short_code: 'STK-AB123',
    size_tier: 'small',
    width_mm: 50,
    height_mm: 50,
    finish: 'glossy',
    quantity: 5,
    total_price: 100,
    image_path: '/uploads/stickers/test.png',
  });
  assert.ok(url.startsWith('https://wa.me/'));
  const decoded = decodeURIComponent(url);
  assert.ok(decoded.includes('STK-AB123'));
  assert.ok(decoded.includes('Smallest (50x50 mm)'));
  assert.ok(decoded.includes('KES 100'));
  assert.ok(decoded.includes('/uploads/stickers/test.png'));
});
