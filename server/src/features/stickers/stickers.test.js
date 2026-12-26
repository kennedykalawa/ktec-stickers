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

