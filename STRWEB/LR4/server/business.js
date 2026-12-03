import mongoose from "mongoose";
import { Product, Supplier, SupplierProduct, PriceChange } from "./models.js";
export function fail(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  throw error;
}
export function round(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
export function deliveryFor(subtotal) {
  return subtotal >= 100 ? 0 : 10;
}
export function validDate(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) fail("Некорректная дата");
  return date;
}
export async function active(Model, id, session = null) {
  if (!mongoose.isValidObjectId(id)) fail("Некорректный идентификатор");
  const value = await Model.findOne({ _id: id, archived: false }).session(
    session,
  );
  if (!value) fail("Запись не найдена", 404);
  return value;
}
export async function linkFor(supplier, product, session = null) {
  await active(Supplier, supplier, session);
  await active(Product, product, session);
  const link = await SupplierProduct.findOne({
    supplier,
    product,
    archived: false,
  }).session(session);
  if (!link) fail("Товар не поставляется выбранным поставщиком");
  return link;
}
// Базовая цена + последнее вступившее в силу изменение, без фоновых задач.
export async function priceAt(
  supplier,
  product,
  date,
  session = null,
  exclude = null,
) {
  const link = await linkFor(supplier, product, session);
  const query = {
    supplier,
    product,
    archived: false,
    effectiveAt: { $lte: date },
  };
  if (exclude) query._id = { $ne: exclude };
  const change = await PriceChange.findOne(query)
    .sort({ effectiveAt: -1 })
    .session(session);
  return change ? change.newPrice : link.purchasePrice;
}
export async function changeStock(product, delta, session) {
  const result = await Product.updateOne(
    {
      _id: product,
      archived: false,
      stock: { $gte: Math.max(0, -delta), $lte: 100000 - Math.max(0, delta) },
    },
    { $inc: { stock: delta } },
    { session, runValidators: true },
  );
  if (!result.matchedCount)
    fail("Операция нарушает допустимый остаток (0–100000)", 409);
}
export function normalizeItems(items) {
  if (!Array.isArray(items) || !items.length || items.length > 5000)
    fail("Добавьте от 1 до 5000 позиций");
  const grouped = new Map();
  for (const item of items) {
    if (
      !mongoose.isValidObjectId(item.product) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 100000
    )
      fail("Некорректный товар или количество");
    const id = String(item.product);
    const amount = (grouped.get(id) || 0) + item.quantity;
    if (amount > 100000) fail("Суммарное количество товара не больше 100000");
    grouped.set(id, amount);
  }
  return [...grouped].map(([product, quantity]) => ({ product, quantity }));
}
export async function cartQuote(items, session = null) {
  const lines = [];
  let subtotal = 0;
  for (const item of normalizeItems(items)) {
    const product = await active(Product, item.product, session);
    if (product.stock < item.quantity)
      fail(`Недостаточно: ${product.name}. Доступно ${product.stock}`, 409);
    lines.push({ ...item, unitPrice: product.price });
    subtotal = round(subtotal + product.price * item.quantity);
  }
  if (subtotal > 1000000) fail("Сумма заказа превышает 1000000 BYN");
  const delivery = deliveryFor(subtotal);
  return {
    items: lines,
    subtotal,
    delivery,
    total: round(subtotal + delivery),
  };
}
export async function transaction(work) {
  return mongoose.connection.transaction(work);
}

// Перестраиваем только справочное поле previousPrice; закупки остаются снимками.
export async function refreshPriceHistory(supplier, product, session) {
  const link = await linkFor(supplier, product, session);
  const changes = await PriceChange.find({ supplier, product, archived: false })
    .sort({ effectiveAt: 1 })
    .session(session);
  let previous = link.purchasePrice;
  for (const change of changes) {
    change.previousPrice = previous;
    await change.save({ session });
    previous = change.newPrice;
  }
}
