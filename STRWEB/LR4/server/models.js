import mongoose from "mongoose";
const { Schema } = mongoose;
const text = (max = 160) => ({
  type: String,
  required: true,
  trim: true,
  minlength: 1,
  maxlength: max,
});
const money = {
  type: Number,
  required: true,
  min: 0,
  max: 1000000,
  validate: { validator: Number.isFinite, message: "Цена должна быть числом" },
};
const quantity = {
  type: Number,
  required: true,
  min: 1,
  max: 100000,
  validate: {
    validator: Number.isInteger,
    message: "Количество должно быть целым",
  },
};
const ref = (name) => ({
  type: Schema.Types.ObjectId,
  ref: name,
  required: true,
});
const date = { type: Date, required: true };
// Архивирование сохраняет данные; запросы приложения выбирают только archived=false.
function model(name, fields) {
  return mongoose.model(
    name,
    new Schema(
      { ...fields, archived: { type: Boolean, default: false } },
      { timestamps: true },
    ),
  );
}
export const Product = model("Product", {
  name: text(),
  sku: { ...text(64), unique: true },
  description: text(3000),
  category: text(100),
  price: money,
  stock: { ...quantity, min: 0 },
  animal: {
    type: String,
    required: true,
    enum: ["Собаки", "Кошки", "Птицы", "Грызуны"],
  },
  image: {
    type: String,
    default: "/images/placeholder.jpeg",
    maxlength: 500,
    validate: {
      validator: (v) => /^\/images\/[\w.\-/]+$/.test(v),
      message: "Укажите путь /images/имя-файла",
    },
  },
});
export const Supplier = model("Supplier", {
  name: { ...text(), unique: true },
  address: text(255),
  phone: {
    ...text(30),
    match: [
      /^\+375 \(\d{2}\) \d{3}-\d{2}-\d{2}$/,
      "Формат телефона: +375 (29) 111-11-11",
    ],
  },
});
export const SupplierProduct = model("SupplierProduct", {
  supplier: ref("Supplier"),
  product: ref("Product"),
  purchasePrice: money,
});
SupplierProduct.schema.index({ supplier: 1, product: 1 }, { unique: true });
export const Purchase = model("Purchase", {
  supplier: ref("Supplier"),
  product: ref("Product"),
  date,
  quantity,
  purchasePrice: money,
  sourceOrder: { type: Schema.Types.ObjectId, ref: "SupplierOrder" },
});
export const PriceChange = model("PriceChange", {
  supplier: ref("Supplier"),
  product: ref("Product"),
  previousPrice: money,
  newPrice: money,
  effectiveAt: date,
});
PriceChange.schema.index(
  { supplier: 1, product: 1, effectiveAt: 1 },
  { unique: true, partialFilterExpression: { archived: false } },
);
const itemSchema = new Schema(
  { product: ref("Product"), quantity, unitPrice: money },
  { _id: false },
);
export const SupplierOrder = model("SupplierOrder", {
  supplier: ref("Supplier"),
  user: ref("User"),
  items: {
    type: [itemSchema],
    validate: (v) => v.length > 0 && v.length <= 5000,
  },
  total: money,
  status: {
    type: String,
    enum: ["Отправлен", "Получен"],
    default: "Отправлен",
  },
});
export const Order = model("Order", {
  checkoutKey: { type: String, required: true, unique: true, maxlength: 100 },
  user: ref("User"),
  items: {
    type: [itemSchema],
    validate: (v) => v.length > 0 && v.length <= 5000,
  },
  subtotal: money,
  delivery: money,
  total: money,
  address: { ...text(400), minlength: 5 },
  status: {
    type: String,
    enum: ["На сборке", "Собран", "Отменён"],
    default: "На сборке",
  },
});
export const User = model("User", {
  username: { ...text(80), minlength: 3, unique: true },
  passwordHash: { type: String, select: false },
  email: { type: String, maxlength: 254 },
  googleId: { type: String, unique: true, sparse: true },
});
export const models = {
  products: Product,
  suppliers: Supplier,
  "supplier-products": SupplierProduct,
  purchases: Purchase,
  "price-changes": PriceChange,
};
