import { test } from "node:test";
import assert from "node:assert/strict";
import {
  round,
  deliveryFor,
  normalizeItems,
  validDate,
} from "../server/business.js";
import { Product, Supplier } from "../server/models.js";
test("Стоимость доставки по обе стороны порога 100 BYN", () => {
  assert.equal(deliveryFor(99.99), 10);
  assert.equal(deliveryFor(100), 0);
  assert.equal(round(0.1 + 0.2), 0.3);
});
test("Повторяющиеся товары суммируются до проверки наличия", () => {
  const product = "000000000000000000000001";
  assert.deepEqual(
    normalizeItems([
      { product, quantity: 2 },
      { product, quantity: 3 },
    ]),
    [{ product, quantity: 5 }],
  );
  assert.throws(() => normalizeItems([{ product, quantity: 1.5 }]));
  assert.throws(() =>
    normalizeItems([
      { product, quantity: 99999 },
      { product, quantity: 2 },
    ]),
  );
  assert.throws(() => normalizeItems([]));
});
test("Неверные дата и ObjectId отклоняются", () => {
  assert.throws(() => validDate("ошибка"));
  assert.throws(() => normalizeItems([{ product: "bad", quantity: 1 }]));
  assert.equal(
    validDate("2026-01-01T00:00:00Z").toISOString(),
    "2026-01-01T00:00:00.000Z",
  );
});
test("Модели отклоняют отрицательную цену, дробный остаток и неверный телефон", () => {
  const product = new Product({
    name: "Товар",
    sku: "TEST",
    description: "Описание",
    category: "Корм",
    animal: "Кошки",
    price: -1,
    stock: 1.5,
  });
  const errors = product.validateSync().errors;
  assert.ok(errors.price);
  assert.ok(errors.stock);
  const supplier = new Supplier({
    name: "Поставщик",
    address: "Минск",
    phone: "123",
  });
  assert.ok(supplier.validateSync().errors.phone);
});
