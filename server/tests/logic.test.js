// Run with: npm test   (no database needed - covers the pure business rules)
const test = require('node:test');
const assert = require('node:assert/strict');
const { unitPrice, shippingFor, computeTotals } = require('../utils/pricing');
const { canAdminTransition, nextAdminStatuses, NEEDS_VERIFIED_PAYMENT } = require('../utils/orderStatus');
const { cleanAddress, normalizeMobile, isSafeUrl } = require('../utils/validators');
const { adminOrder, userOrder } = require('../utils/serializers');
const { ORDER_STATUS: S } = require('../config/constants');
const { publicIdFromUrl, privateAssetFromUrl } = require('../utils/cloudinary');
const { verifyImages } = require('../middleware/uploadMiddleware');

test('offer price is used only when it is lower than the price', () => {
  assert.equal(unitPrice({ price: 1000, offerPrice: 800 }), 800);
  assert.equal(unitPrice({ price: 1000, offerPrice: null }), 1000);
  assert.equal(unitPrice({ price: 1000, offerPrice: 1200 }), 1000);
});

test('shipping: Rs 70, free ABOVE Rs 1999, none for empty cart', () => {
  assert.equal(shippingFor(0), 0);
  assert.equal(shippingFor(500), 70);
  assert.equal(shippingFor(1999), 70);
  assert.equal(shippingFor(2000), 0);
});

test('totals are computed from unit price x quantity', () => {
  const t = computeTotals([{ unitPrice: 600, quantity: 2 }, { unitPrice: 300, quantity: 1 }]);
  assert.deepEqual(t, { subtotal: 1500, shippingCharge: 70, totalAmount: 1570 });
  assert.equal(computeTotals([{ unitPrice: 1000, quantity: 3 }]).totalAmount, 3000);
});

test('admin cannot skip payment verification or jump statuses', () => {
  assert.equal(canAdminTransition(S.PAYMENT_PENDING, S.PAYMENT_VERIFIED), false);
  assert.equal(canAdminTransition(S.PAYMENT_PENDING, S.PROCESSING), false);
  assert.equal(canAdminTransition(S.PAYMENT_VERIFIED, S.PROCESSING), true);
  assert.equal(canAdminTransition(S.PACKED, S.CANCELLED), false); // cannot cancel once packed
  assert.equal(canAdminTransition(S.PROCESSING, S.DELIVERED), false);
  assert.equal(canAdminTransition(S.DELIVERED, S.PROCESSING), false);
  assert.deepEqual(nextAdminStatuses(S.REFUNDED), []);
  assert.ok(NEEDS_VERIFIED_PAYMENT.includes(S.DISPATCHED));
});

test('mobile numbers are normalised', () => {
  assert.equal(normalizeMobile('+91 98765-43210'), '9876543210');
  assert.equal(normalizeMobile('9876543210'), '9876543210');
});

const goodAddress = {
  fullName: 'Asha', mobile: '9876543210', email: 'A@B.com', doorNo: '3', street: 'Main St', area: 'Anna Nagar',
  city: 'Madurai', district: 'Madurai', state: 'Tamil Nadu', pincode: '625016',
};

test('address validation', () => {
  const a = cleanAddress(goodAddress);
  assert.equal(a.email, 'a@b.com');
  assert.throws(() => cleanAddress({ ...goodAddress, pincode: '12345' }), /pincode/i);
  assert.throws(() => cleanAddress({ ...goodAddress, mobile: '12345' }), /mobile/i);
  assert.throws(() => cleanAddress({ ...goodAddress, email: 'nope' }), /email/i);
  assert.throws(() => cleanAddress({ ...goodAddress, city: '' }), /City/);
});

test('redirect URLs: only http(s) or site-relative', () => {
  assert.equal(isSafeUrl('https://example.com/x'), true);
  assert.equal(isSafeUrl('/shop?category=sarees'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('//evil.com'), false);
});

test('Cloudinary image URLs map back to their asset ID for cleanup', () => {
  assert.equal(
    publicIdFromUrl('https://res.cloudinary.com/demo/image/upload/v123/boutique/products/item.jpg'),
    'boutique/products/item'
  );
  assert.equal(publicIdFromUrl('/uploads/products/item.jpg'), null);
});

test('authenticated Cloudinary URLs stay private and provide download metadata', () => {
  assert.deepEqual(
    privateAssetFromUrl('https://res.cloudinary.com/demo/image/authenticated/v123/boutique/returns/item.webp'),
    { publicId: 'boutique/returns/item', format: 'webp', type: 'authenticated' }
  );
  assert.equal(privateAssetFromUrl('https://res.cloudinary.com/demo/image/upload/v123/item.jpg'), null);
});

test('image verification accepts valid Cloudinary upload buffers and rejects invalid data', async () => {
  const verify = (file) => new Promise((resolve) => verifyImages({ file }, {}, resolve));
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(await verify({ buffer: jpeg }), undefined);
  assert.equal((await verify({ buffer: Buffer.from('not an image') })).statusCode, 400);
});

test('serializers hide private file names; users do not see the audit trail', () => {
  const raw = {
    paymentScreenshot: 'secret.jpg', idempotencyKey: 'k', paymentHistory: [{ action: 'APPROVED', byName: 'Admin' }],
    statusHistory: [{ status: 'PLACED', note: '', changedBy: 'adminId', at: 1 }], orderStatus: S.PAYMENT_PENDING, stockRestored: false,
  };
  const a = adminOrder(raw);
  assert.equal(a.paymentScreenshot, undefined);
  assert.equal(a.hasPaymentScreenshot, true);
  assert.equal(a.idempotencyKey, undefined);
  assert.ok(a.paymentHistory);
  const u = userOrder(raw);
  assert.equal(u.paymentHistory, undefined);
  assert.equal(u.statusHistory[0].changedBy, undefined);
});
