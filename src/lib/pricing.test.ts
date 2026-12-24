/// <reference types="node" />
import test from "node:test";
import assert from "node:assert/strict";
import { bundleSaving, deliveryFee, priceCart } from "./pricing.js";

const s = { saveTwo: 99, saveThree: 207, localDistricts: ["সিলেট"], localDelivery: 80, otherDelivery: 130 };
const book = (qty: number) => [{ price: 499, qty, bundle: true }];

test("১, ২, ৩ বইয়ের দাম", () => {
  assert.equal(priceCart(book(1), s).total, 499);
  assert.equal(priceCart(book(2), s).total, 899);
  assert.equal(priceCart(book(3), s).total, 1290);
});
test("ক্রেতার জন্য সবচেয়ে বেশি সাশ্রয়টাই ধরা হয়", () => {
  assert.equal(bundleSaving(4, s), 207);
  assert.equal(bundleSaving(5, s), 306);
  assert.equal(bundleSaving(4, { saveTwo: 150, saveThree: 200 }), 300);
});
test("মার্কার অফারে গোনা হয় না", () => {
  assert.equal(priceCart([{ price: 499, qty: 1, bundle: true }, { price: 340, qty: 3, bundle: false }], s).saving, 0);
});
test("ডেলিভারি চার্জ", () => {
  assert.equal(deliveryFee("সিলেট", s), 80);
  assert.equal(deliveryFee("ঢাকা", s), 130);
});
