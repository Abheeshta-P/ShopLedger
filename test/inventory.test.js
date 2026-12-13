'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('CURRENT BEHAVIOUR: check rejects qty equal to one sellable unit', function () {
  const products = [{ id: 1, name: 'Rice', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), {
    ok: false,
    msg: 'Rice is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: check rejects qty greater than one sellable unit', function () {
  const products = [{ id: 1, name: 'Rice', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Rice is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: check accepts qty zero when one unit is sellable', function () {
  const products = [{ id: 1, name: 'Rice', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: check rejects the last unreserved unit when stock is four and reserved is three', function () {
  const products = [{ id: 1, name: 'Rice', stock: 4, reserved: 3 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), {
    ok: false,
    msg: 'Rice is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: cancelling a pending order does not restore its stock or reservation', function () {
  const product = {
    id: 1,
    sku: 'RICE-1',
    name: 'Rice',
    hsn: '1006',
    price: 10,
    stock: 10,
    reserved: 2
  };
  const item = {
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 2
  };
  const db = {
    products: [product],
    orders: [{
      id: 55,
      status: 'pending',
      paymentMode: 'cash',
      items: [item]
    }]
  };
  const snapshot = function () {
    return { stock: product.stock, reserved: product.reserved };
  };

  const beforeOrder = snapshot();
  inventory.reserve(db.products, [item]);
  const afterReserve = snapshot();
  const result = orders.cancel(db, 55, 'Test cancellation');
  const afterCancel = snapshot();

  assert.equal(result.ok, true);
  assert.deepEqual([beforeOrder, afterReserve, afterCancel], [
    { stock: 10, reserved: 2 },
    { stock: 8, reserved: 2 },
    { stock: 8, reserved: 2 }
  ]);
});

test('inventory.check allows exactly the remaining sellable quantity and rejects more', function () {
  const products = [{ id: 1, name: 'Rice', stock: 4, reserved: 3 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);
});

test('orders.cancel restores deducted stock exactly once for a pending order', function () {
  const product = {
    id: 1,
    sku: 'RICE-1',
    name: 'Rice',
    hsn: '1006',
    price: 10,
    stock: 10,
    reserved: 2
  };
  const item = {
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 2
  };
  const db = {
    products: [product],
    orders: [{
      id: 56,
      status: 'pending',
      paymentMode: 'cash',
      items: [item]
    }]
  };

  inventory.reserve(db.products, [item]);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 8, reserved: 2 });

  const firstCancel = orders.cancel(db, 56, 'Test cancellation');
  assert.equal(firstCancel.ok, true);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 10, reserved: 2 });

  const secondCancel = orders.cancel(db, 56, 'Repeated cancellation');
  assert.equal(secondCancel.ok, false);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 10, reserved: 2 });
});
