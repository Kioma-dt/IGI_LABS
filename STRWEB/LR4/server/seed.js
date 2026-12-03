import "./config.js";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { readFile } from "node:fs/promises";
import { mongoUri } from "./config.js";
import {
  Product,
  Supplier,
  SupplierProduct,
  Purchase,
  PriceChange,
  SupplierOrder,
  Order,
  User,
} from "./models.js";
const demo = JSON.parse(
  await readFile(new URL("./demo-data.json", import.meta.url)),
);

await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });

async function addMissing(Model, query, data) {
  const existing = await Model.findOne(query);
  if (existing) return existing;
  return Model.create({ ...query, ...data });
}
// Переименовываем прежний демонстрационный аккаунт, сохраняя его заказы.
const oldDemo = await User.findOne({ username: "student" });
if (oldDemo) {
  if (await User.exists({ username: "roman" })) {
    throw new Error("Аккаунт roman уже существует: автоматическая замена отменена");
  }
  oldDemo.username = "roman";
  oldDemo.passwordHash = await bcrypt.hash("Kioma220&", 12);
  await oldDemo.save();
}
const user = await addMissing(
  User,
  { username: "roman" },
  {
    passwordHash: await bcrypt.hash("Kioma220&", 12),
  },
);
const suppliers = [];
for (const data of demo.suppliers) {
  suppliers.push(await addMissing(Supplier, { name: data.name }, data));
}
const products = [];
for (const data of demo.products) {
  products.push(await addMissing(Product, { sku: data.sku }, data));
}
for (let i = 0; i < products.length; i++) {
  for (const supplier of [suppliers[0], suppliers[1 + (i % 4)]]) {
    await addMissing(
      SupplierProduct,
      { supplier: supplier._id, product: products[i]._id },
      {
        purchasePrice: Math.round(products[i].price * 65) / 100,
      },
    );
  }
}

await mongoose.connection.transaction(async (session) => {
  for (let i = 0; i < 2; i++) {
    const product = products[i];
    const supplier = suppliers[0];
    const id = new mongoose.Types.ObjectId(`00000000000000000000010${i}`);
    if (!(await Purchase.exists({ _id: id }).session(session))) {
      await Purchase.create(
        [
          {
            _id: id,
            product: product._id,
            supplier: supplier._id,
            date: new Date("2026-09-11T09:00:00Z"),
            quantity: 5,
            purchasePrice: Math.round(product.price * 65) / 100,
          },
        ],
        { session },
      );
      await Product.updateOne(
        { _id: product._id },
        { $inc: { stock: 5 } },
        { session },
      );
    }
    const changeId = new mongoose.Types.ObjectId(`00000000000000000000020${i}`);
    if (!(await PriceChange.exists({ _id: changeId }).session(session)))
      await PriceChange.create(
        [
          {
            _id: changeId,
            product: product._id,
            supplier: supplier._id,
            previousPrice: Math.round(product.price * 65) / 100,
            newPrice: Math.round(product.price * 70) / 100,
            effectiveAt: new Date(
              i === 0 ? "2026-10-01T00:00:00Z" : "2099-01-01T00:00:00Z",
            ),
          },
        ],
        { session },
      );
    const supplierId = new mongoose.Types.ObjectId(
      `00000000000000000000030${i}`,
    );
    if (!(await SupplierOrder.exists({ _id: supplierId }).session(session)))
      await SupplierOrder.create(
        [
          {
            _id: supplierId,
            supplier: supplier._id,
            user: user._id,
            items: [
              {
                product: product._id,
                quantity: 3,
                unitPrice: Math.round(product.price * 65) / 100,
              },
            ],
            total: (Math.round(product.price * 65) * 3) / 100,
          },
        ],
        { session },
      );
    const orderId = new mongoose.Types.ObjectId(`00000000000000000000040${i}`);
    if (!(await Order.exists({ _id: orderId }).session(session))) {
      const delivery = product.price >= 100 ? 0 : 10;
      await Order.create(
        [
          {
            _id: orderId,
            checkoutKey: "seed-order-" + i,
            user: user._id,
            items: [
              { product: product._id, quantity: 1, unitPrice: product.price },
            ],
            subtotal: product.price,
            delivery,
            total: Math.round((product.price + delivery) * 100) / 100,
            address: "Минск, ул. Демонстрационная, 1",
          },
        ],
        { session },
      );
      await Product.updateOne(
        { _id: product._id, stock: { $gte: 1 } },
        { $inc: { stock: -1 } },
        { session },
      );
    }
  }
});
console.log(
  "Seed завершён: 10 товаров, 5 поставщиков, 20 связей, примеры закупок, цен и заказов. Вход: roman / Kioma220&",
);
await mongoose.disconnect();
