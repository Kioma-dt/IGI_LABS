import { Router } from "express";
import {
  models,
  Product,
  Supplier,
  SupplierProduct,
  Purchase,
  PriceChange,
  SupplierOrder,
  Order,
} from "./models.js";
import {
  active,
  fail,
  round,
  validDate,
  linkFor,
  priceAt,
  changeStock,
  cartQuote,
  normalizeItems,
  transaction,
  refreshPriceHistory,
} from "./business.js";
import { requireAuth } from "./auth.js";
export const api = Router();
const fields = {
  products: [
    "name",
    "sku",
    "description",
    "category",
    "price",
    "stock",
    "image",
    "animal",
  ],
  suppliers: ["name", "address", "phone"],
  "supplier-products": ["supplier", "product", "purchasePrice"],
  purchases: ["supplier", "product", "date", "quantity"],
  "price-changes": ["supplier", "product", "newPrice", "effectiveAt"],
};
const populate = {
  products: [],
  suppliers: [],
  "supplier-products": ["supplier", "product"],
  purchases: ["supplier", "product"],
  "price-changes": ["supplier", "product"],
};
const sorts = {
  products: ["name", "sku", "price", "stock", "createdAt"],
  suppliers: ["name", "address", "createdAt"],
  "supplier-products": ["purchasePrice", "createdAt"],
  purchases: ["date", "quantity", "purchasePrice", "createdAt"],
  "price-changes": ["effectiveAt", "newPrice", "createdAt"],
};
function pick(body, keys) {
  const data = {};
  for (const key of keys) if (body[key] !== undefined) data[key] = body[key];
  return data;
}
function listQuery(req, allowed) {
  const sort = req.query.sort || allowed[0];
  const order = req.query.order || "asc";
  if (!allowed.includes(sort) || !["asc", "desc"].includes(order))
    fail("Недопустимая сортировка");
  if (
    req.query.search !== undefined &&
    (typeof req.query.search !== "string" || req.query.search.length > 100)
  )
    fail("Поиск: до 100 символов");
  return {
    sort: { [sort]: order === "asc" ? 1 : -1 },
    search: (req.query.search || "").trim().toLocaleLowerCase("ru"),
  };
}
function matches(row, search) {
  if (!search) return true;
  return JSON.stringify(row).toLocaleLowerCase("ru").includes(search);
}
async function validateRelations(kind, data, session, id) {
  if (["supplier-products", "purchases", "price-changes"].includes(kind)) {
    await active(Supplier, data.supplier, session);
    await active(Product, data.product, session);
  }
  if (kind === "purchases") {
    data.date = validDate(data.date);
    if (data.date > new Date()) fail("Закупка не может быть в будущем");
    if (
      !Number.isInteger(data.quantity) ||
      data.quantity < 1 ||
      data.quantity > 100000
    )
      fail("Количество: целое от 1 до 100000");
    data.purchasePrice = await priceAt(
      data.supplier,
      data.product,
      data.date,
      session,
    );
  }
  if (kind === "price-changes") {
    data.effectiveAt = validDate(data.effectiveAt);
    data.previousPrice = await priceAt(
      data.supplier,
      data.product,
      new Date(data.effectiveAt.getTime() - 1),
      session,
      id,
    );
  }
}
async function cannotArchive(kind, row, session) {
  let queries = [];
  if (kind === "products")
    queries = [
      SupplierProduct.exists({ product: row._id, archived: false }).session(
        session,
      ),
      Purchase.exists({ product: row._id, archived: false }).session(session),
      PriceChange.exists({ product: row._id, archived: false }).session(
        session,
      ),
      Order.exists({ "items.product": row._id }).session(session),
      SupplierOrder.exists({ "items.product": row._id }).session(session),
    ];
  if (kind === "suppliers")
    queries = [
      SupplierProduct.exists({ supplier: row._id, archived: false }).session(
        session,
      ),
      Purchase.exists({ supplier: row._id, archived: false }).session(session),
      PriceChange.exists({ supplier: row._id, archived: false }).session(
        session,
      ),
      SupplierOrder.exists({ supplier: row._id }).session(session),
    ];
  if (kind === "supplier-products")
    queries = [
      Purchase.exists({
        supplier: row.supplier,
        product: row.product,
        archived: false,
      }).session(session),
      PriceChange.exists({
        supplier: row.supplier,
        product: row.product,
        archived: false,
      }).session(session),
      SupplierOrder.exists({
        supplier: row.supplier,
        "items.product": row.product,
      }).session(session),
    ];
  // В транзакции запросы выполняются последовательно.
  for (const query of queries)
    if (await query)
      fail(
        "Запись используется. Сначала уберите зависимые записи; история заказов сохраняется.",
        409,
      );
}
for (const [kind, Model] of Object.entries(models)) {
  api.get(`/${kind}`, async (req, res) => {
    const { sort, search } = listQuery(req, sorts[kind]);
    let rows = await Model.find({ archived: false })
      .sort(sort)
      .populate(populate[kind])
      .lean();
    if (kind === "supplier-products")
      for (const row of rows)
        row.currentPrice = await priceAt(
          row.supplier._id,
          row.product._id,
          new Date(),
        );
    res.json(rows.filter((row) => matches(row, search)));
  });
  api.get(`/${kind}/:id`, async (req, res) => {
    const row = await active(Model, req.params.id);
    await row.populate(populate[kind]);
    res.json(row);
  });
  api.post(`/${kind}`, requireAuth, async (req, res) => {
    const row = await transaction(async (session) => {
      const data = pick(req.body, fields[kind]);
      await validateRelations(kind, data, session);
      const [created] = await Model.create([data], { session });
      if (kind === "purchases")
        await changeStock(data.product, data.quantity, session);
      if (kind === "price-changes")
        await refreshPriceHistory(data.supplier, data.product, session);
      return created;
    });
    res.status(201).json(row);
  });
  api.put(`/${kind}/:id`, requireAuth, async (req, res) => {
    const result = await transaction(async (session) => {
      const row = await active(Model, req.params.id, session);
      if (row.sourceOrder)
        fail("Закупку из полученного заказа изменять нельзя", 409);
      const oldPair = { supplier: row.supplier, product: row.product };
      const data = {
        ...pick(row.toObject(), fields[kind]),
        ...pick(req.body, fields[kind]),
      };
      if (kind === "supplier-products") {
        if (
          String(data.supplier) !== String(row.supplier) ||
          String(data.product) !== String(row.product)
        )
          fail("Для другой пары создайте новую связь");
        if (
          await PriceChange.exists({
            supplier: row.supplier,
            product: row.product,
            archived: false,
          }).session(session)
        )
          fail("При наличии истории меняйте цену через «Изменения цен»", 409);
      }
      await validateRelations(kind, data, session, row._id);
      if (kind === "purchases") {
        await changeStock(row.product, -row.quantity, session);
        await changeStock(data.product, data.quantity, session);
        // Без изменения пары или даты историческую цену не пересчитываем.
        if (
          String(data.product) === String(row.product) &&
          String(data.supplier) === String(row.supplier) &&
          new Date(data.date).getTime() === row.date.getTime()
        )
          data.purchasePrice = row.purchasePrice;
      }
      Object.assign(row, data);
      await row.save({ session });
      if (kind === "price-changes") {
        await refreshPriceHistory(oldPair.supplier, oldPair.product, session);
        await refreshPriceHistory(data.supplier, data.product, session);
      }
      return row;
    });
    res.json(result);
  });
  api.delete(`/${kind}/:id`, requireAuth, async (req, res) => {
    await transaction(async (session) => {
      const row = await active(Model, req.params.id, session);
      if (row.sourceOrder) fail("Закупка связана с полученным заказом", 409);
      await cannotArchive(kind, row, session);
      if (kind === "purchases")
        await changeStock(row.product, -row.quantity, session);
      row.archived = true;
      await row.save({ session });
      if (kind === "price-changes")
        await refreshPriceHistory(row.supplier, row.product, session);
    });
    res.json({ message: "Запись перемещена в архив" });
  });
}
api.get("/supplier-orders", async (req, res) => {
  const { sort, search } = listQuery(req, ["createdAt", "total", "status"]);
  const rows = await SupplierOrder.find({ archived: false })
    .sort(sort)
    .populate("supplier items.product")
    .lean();
  res.json(rows.filter((row) => matches(row, search)));
});
api.post("/supplier-orders", requireAuth, async (req, res) => {
  const order = await transaction(async (session) => {
    const items = [];
    let total = 0;
    // Допускаются повторные строки реального заказа; количество проверяется суммарно.
    normalizeItems(req.body.items);
    for (const item of req.body.items) {
      const unitPrice = await priceAt(
        req.body.supplier,
        item.product,
        new Date(),
        session,
      );
      items.push({ product: item.product, quantity: item.quantity, unitPrice });
      total = round(total + unitPrice * item.quantity);
    }
    const [created] = await SupplierOrder.create(
      [{ supplier: req.body.supplier, user: req.session.userId, items, total }],
      { session },
    );
    return created;
  });
  res.status(201).json(order);
});
api.post("/supplier-orders/:id/receive", requireAuth, async (req, res) => {
  const result = await transaction(async (session) => {
    const order = await active(SupplierOrder, req.params.id, session);
    if (order.status === "Получен") fail("Заказ уже оприходован", 409);
    for (const item of order.items) {
      await Purchase.create(
        [
          {
            supplier: order.supplier,
            product: item.product,
            date: new Date(),
            quantity: item.quantity,
            purchasePrice: item.unitPrice,
            sourceOrder: order._id,
          },
        ],
        { session },
      );
      await changeStock(item.product, item.quantity, session);
    }
    order.status = "Получен";
    await order.save({ session });
    return order;
  });
  res.json(result);
});
api.post("/orders/check-availability", requireAuth, async (req, res) =>
  res.json(await cartQuote(req.body.items)),
);
api.post("/orders/calculate-delivery", requireAuth, async (req, res) =>
  res.json(await cartQuote(req.body.items)),
);
api.post("/orders", requireAuth, async (req, res) => {
  const result = await transaction(async (session) => {
    if (
      typeof req.body.checkoutKey !== "string" ||
      req.body.checkoutKey.length < 8 ||
      req.body.checkoutKey.length > 100
    )
      fail("Некорректный ключ оформления");
    const existing = await Order.findOne({
      checkoutKey: req.body.checkoutKey,
      user: req.session.userId,
    }).session(session);
    if (existing) return existing;
    const quote = await cartQuote(req.body.items, session);
    const [order] = await Order.create(
      [
        {
          ...quote,
          checkoutKey: req.body.checkoutKey,
          user: req.session.userId,
          address: req.body.address,
        },
      ],
      { session },
    );
    for (const item of quote.items)
      await changeStock(item.product, -item.quantity, session);
    return order;
  });
  res.status(201).json(result);
});
api.get("/orders", requireAuth, async (req, res) =>
  res.json(
    await Order.find({ user: req.session.userId, archived: false })
      .sort({ createdAt: -1 })
      .populate("items.product"),
  ),
);
api.get("/orders/:id", requireAuth, async (req, res) => {
  const order = await active(Order, req.params.id);
  if (String(order.user) !== req.session.userId) fail("Доступ запрещён", 403);
  await order.populate("items.product");
  res.json(order);
});
api.post("/ai/consult", requireAuth, async (req, res) => {
  if (
    typeof req.body.question !== "string" ||
    req.body.question.trim().length < 5 ||
    req.body.question.length > 2000
  )
    fail("Вопрос: от 5 до 2000 символов");
  if (!process.env.HF_TOKEN)
    fail("Настройте HF_TOKEN в LR4/.env и перезапустите сервер", 503);
  try {
    const response = await fetch(
      process.env.HF_API_URL ||
        "https://router.huggingface.co/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.HF_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.HF_MODEL,
          messages: [
            {
              role: "system",
              content:
                "Ты консультант зоомагазина. Отвечай кратко на русском о товарах и уходе за питомцами.",
            },
            { role: "user", content: req.body.question.trim() },
          ],
          max_tokens: 400,
        }),
        signal: AbortSignal.timeout(45000),
      },
    );
    if (!response.ok)
      fail(
        `Hugging Face вернул HTTP ${response.status}. Проверьте токен, доступ к модели и лимиты.`,
        502,
      );
    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content;
    if (!answer) fail("Hugging Face не вернул текст ответа", 502);
    res.json({ answer });
  } catch (error) {
    if (error.status) throw error;
    fail(
      "Не удалось получить ответ Hugging Face: сеть или время ожидания",
      502,
    );
  }
});
