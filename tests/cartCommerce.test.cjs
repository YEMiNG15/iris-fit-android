const assert = require('node:assert/strict');
const { test } = require('node:test');

const { parseCommerceSnapshot, prepareSimulatedCheckout } = require('../src/cart/cartCommerce.ts');
const { serializeCart, summarizeCart } = require('../src/cart/cartLogic.ts');
const { createCommercePersistence } = require('../src/cart/cartPersistence.ts');
const { createCheckoutQuote } = require('../src/orders/orderLogic.ts');

const cart = {
  items: [
    { productId: 'gray', quantity: 2 },
    { productId: 'retired', quantity: 3 },
  ],
  profileName: '小雨',
  orders: [],
};
const products = { gray: { id: 'gray', name: '雾感灰', priceCents: 9900 } };
const initialSummary = summarizeCart(cart.items, products);
const reviewedQuote = createCheckoutQuote(initialSummary);
const createdAt = 1796200000000;

function prepareOrder() {
  const result = prepareSimulatedCheckout(cart, initialSummary, reviewedQuote, createdAt);
  assert.equal(result.status, 'prepared');
  return result;
}

test('checkout snapshots the reviewed product and price and leaves retired products in the cart', () => {
  const result = prepareOrder();
  assert.deepEqual(result.snapshot.items, [{ productId: 'retired', quantity: 3 }]);
  assert.equal(result.order.createdAt, createdAt);
  assert.equal(result.order.profileName, '小雨');
  assert.deepEqual(result.order.lines, [{
    productId: 'gray',
    productName: '雾感灰',
    quantity: 2,
    unitPriceCents: 9900,
    subtotalCents: 19800,
  }]);
  assert.equal(result.order.totalCents, 19800);
  assert.deepEqual(result.snapshot.orders, [result.order]);
  assert.equal(cart.orders.length, 0);
  assert.equal(cart.items.length, 2);
});

test('checkout requires a new review after a price change and refuses an all-retired cart', () => {
  const changedSummary = summarizeCart(cart.items, {
    gray: { ...products.gray, priceCents: 10900 },
  });
  assert.deepEqual(prepareSimulatedCheckout(cart, changedSummary, reviewedQuote, createdAt), {
    status: 'changed',
    quote: createCheckoutQuote(changedSummary),
    excludedCount: 1,
  });
  assert.deepEqual(prepareSimulatedCheckout(cart, summarizeCart(cart.items, {}), reviewedQuote, createdAt), {
    status: 'empty',
  });
});

test('legacy v1 cart opens without losing items and survives a completed checkout and restart', async () => {
  const slots = [null, null];
  const storage = {
    readSlot: async slot => slots[slot],
    readLegacyCart: async () => serializeCart(cart.items),
    writeSlot: async (slot, snapshot) => { slots[slot] = snapshot; },
  };
  const persistence = createCommercePersistence(storage);
  const legacy = await persistence.load();
  assert.deepEqual(legacy, { items: cart.items, orders: [], profileName: '' });
  const prepared = prepareSimulatedCheckout(legacy, initialSummary, reviewedQuote, createdAt);
  assert.equal(prepared.status, 'prepared');
  await persistence.commit(prepared.snapshot);
  const loaded = await createCommercePersistence(storage).load();
  assert.deepEqual(loaded, prepared.snapshot);
  assert.equal(loaded.orders[0].profileName, '');
});

test('an interrupted checkout write leaves the previous durable cart intact and can be retried', async () => {
  const slots = [null, null];
  let fail = false;
  const storage = {
    readSlot: async slot => slots[slot],
    readLegacyCart: async () => null,
    writeSlot: async (slot, snapshot) => {
      if (fail) {
        slots[slot] = snapshot.slice(0, 50);
        throw new Error('write interrupted');
      }
      slots[slot] = snapshot;
    },
  };
  const persistence = createCommercePersistence(storage);
  await persistence.load();
  await persistence.commit(cart);
  const prepared = prepareOrder();
  fail = true;
  await assert.rejects(persistence.commit(prepared.snapshot), /interrupted/);
  assert.deepEqual(await createCommercePersistence(storage).load(), cart);
  fail = false;
  await persistence.commit(prepared.snapshot);
  assert.deepEqual(await createCommercePersistence(storage).load(), prepared.snapshot);
});

test('checkout waits for in-flight and coalesced cart edits before saving its combined snapshot', async () => {
  let completeFirstWrite;
  const firstWrite = new Promise(resolve => { completeFirstWrite = resolve; });
  const writes = [];
  const persistence = createCommercePersistence({
    readSlot: async () => null,
    readLegacyCart: async () => null,
    writeSlot: async (slot, contents) => {
      const snapshot = parseCommerceSnapshot(contents);
      assert.ok(snapshot);
      writes.push({ slot, revision: snapshot.revision, quantity: snapshot.items[0]?.quantity });
      if (writes.length === 1) await firstWrite;
    },
  });
  const withQuantity = quantity => ({ ...cart, items: [{ productId: 'gray', quantity }] });
  await persistence.load();
  persistence.enqueueCartUpdate(withQuantity(1));
  persistence.enqueueCartUpdate(withQuantity(2));
  persistence.enqueueCartUpdate(withQuantity(3));
  const checkout = persistence.commit({ ...cart, items: [] });
  assert.equal(writes.length, 1);
  completeFirstWrite();
  await checkout;
  assert.deepEqual(writes, [
    { slot: 1, revision: 1, quantity: 1 },
    { slot: 0, revision: 2, quantity: 3 },
    { slot: 1, revision: 3, quantity: undefined },
  ]);
});

test('persisted commerce rejects invalid order prices and timestamps instead of rewriting history', () => {
  const { snapshot, order } = prepareOrder();
  const serialize = orders => JSON.stringify({ ...snapshot, version: 1, revision: 1, orders });
  assert.ok(parseCommerceSnapshot(serialize([order])));
  assert.equal(parseCommerceSnapshot(serialize([{ ...order, totalCents: 1 }])), null);
  assert.equal(parseCommerceSnapshot(serialize([{ ...order, createdAt: 9e15 }])), null);
});
