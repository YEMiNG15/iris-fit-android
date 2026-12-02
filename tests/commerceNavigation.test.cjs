const assert = require('node:assert/strict');
const { test } = require('node:test');

const {
  activeScreen,
  getReturnPath,
  goBack,
  openCart,
  parseReturnPath,
  pushScreen,
  selectCheckoutAddress,
  selectTab,
  startNavigation,
  updateFromScreen,
} = require('../src/navigation.ts');

test('checkout and its receipt return to the exact cart that opened them', () => {
  const detail = pushScreen(startNavigation(), { screen: 'detail', productId: 'gray' });
  const cart = openCart(detail);
  const checkout = pushScreen(cart, {
    screen: 'checkout', quote: { lines: [], totalCents: 0, totalQuantity: 0 }, excludedCount: 0, addressId: null,
  });

  assert.deepEqual(goBack(checkout).stack, cart.stack);
  const receipt = updateFromScreen(checkout, checkout.stack.at(-1).key, (current) => pushScreen(
    goBack(current), { screen: 'order', orderId: '123', isNewOrder: true },
  ));
  assert.deepEqual(goBack(receipt).stack, cart.stack);
  assert.deepEqual(goBack(goBack(receipt)).stack, detail.stack);
  assert.equal(activeScreen(receipt), 'order');
});

test('choosing a delivery address preserves the reviewed checkout and the cart return path', () => {
  const cart = selectTab(startNavigation(), 'cart');
  const quote = { lines: [], totalCents: 0, totalQuantity: 0 };
  const checkout = pushScreen(cart, { screen: 'checkout', quote, excludedCount: 1, addressId: null });
  const picker = pushScreen(checkout, { screen: 'addresses', mode: 'checkout' });
  const selected = selectCheckoutAddress(picker, 'address-1');

  assert.equal(activeScreen(selected), 'checkout');
  assert.equal(selected.stack.at(-1).addressId, 'address-1');
  assert.equal(selected.stack.at(-1).quote, quote);
  assert.equal(selected.stack.at(-1).key, checkout.stack.at(-1).key);
  assert.equal(activeScreen(goBack(selected)), 'cart');
  assert.equal(goBack(picker).stack.at(-1).addressId, null);

  const addressBook = pushScreen(selectTab(startNavigation(), 'account'), { screen: 'addresses', mode: 'manage' });
  assert.equal(selectCheckoutAddress(addressBook, 'address-1'), addressBook);
});

test('order list and detail return to the account without changing photo recovery paths', () => {
  const account = selectTab(startNavigation(), 'account');
  const orders = pushScreen(account, { screen: 'orders' });
  const order = pushScreen(orders, { screen: 'order', orderId: '123', isNewOrder: false });

  assert.equal(activeScreen(goBack(order)), 'orders');
  assert.equal(activeScreen(goBack(goBack(order))), 'account');
  assert.equal(activeScreen(goBack(account)), 'shop');
  assert.deepEqual(getReturnPath(order), { tab: 'shop', screens: [] });
  assert.equal(parseReturnPath({ tab: 'account', screens: [] }, 'gray', 'cart', () => true), undefined);
});
