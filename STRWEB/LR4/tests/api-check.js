// Запускайте против отдельной тестовой базы: документы сохраняются для анализа.
import assert from "node:assert/strict";
const base = process.env.TEST_API_URL || "http://127.0.0.1:3002/api";
let cookie = "";
let passed = 0;
async function request(
  path,
  method = "GET",
  body,
  status = 200,
  session = cookie,
) {
  const response = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(session ? { Cookie: session } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  assert.equal(
    response.status,
    status,
    `${method} ${path}: ${JSON.stringify(data)}`,
  );
  const setCookie = response.headers.get("set-cookie");
  if (setCookie && session === cookie) cookie = setCookie.split(";")[0];
  return data;
}
function check(label) {
  passed++;
  console.log("OK " + passed + " · " + label);
}
const stamp = Date.now();
const products = await request("/products");
assert.ok(products.length >= 10);
check("Не менее 10 публичных товаров");
for (const kind of [
  "products",
  "suppliers",
  "supplier-products",
  "purchases",
  "price-changes",
]) {
  await request("/" + kind, "POST", {}, 401, "");
  await request("/" + kind + "/" + products[0]._id, "PUT", {}, 401, "");
  await request("/" + kind + "/" + products[0]._id, "DELETE", null, 401, "");
}
check("POST / PUT / DELETE основных сущностей защищены");
await request("/orders", "GET", null, 401, "");
await request("/ai/consult", "POST", { question: "Вопрос о кошке" }, 401, "");
await request("/supplier-orders", "POST", {}, 401, "");
check("Личные заказы, AI и отправка поставщику защищены");
await request(
  "/auth/register",
  "POST",
  { username: "api_" + stamp, password: "TestPassword123!" },
  201,
);
assert.ok(cookie);
const me = await request("/auth/me");
assert.equal(me.username, "api_" + stamp);
check("Регистрация и сохранение сессии");
const data = {
  name: "API корм " + stamp,
  sku: "API-" + stamp,
  description: "Интеграционный тест",
  category: "Корм для кошек",
  animal: "Кошки",
  price: 25,
  stock: 10,
};
let product = await request("/products", "POST", data, 201);
await request("/products/" + product._id, "PUT", { price: -1 }, 400);
product = await request("/products/" + product._id, "PUT", { price: 30 });
assert.equal(product.price, 30);
assert.ok(
  (await request("/products?search=" + encodeURIComponent(data.sku))).some(
    (p) => p._id === product._id,
  ),
);
const sorted = await request("/products?sort=price&order=desc");
assert.ok(sorted.every((p, i) => i === 0 || sorted[i - 1].price >= p.price));
await request("/products?sort=passwordHash", "GET", null, 400);
check("Создание, изменение, поиск, сортировка и серверная валидация товаров");
const supplier = await request(
  "/suppliers",
  "POST",
  {
    name: "API поставщик " + stamp,
    address: "Минск",
    phone: "+375 (29) 111-22-33",
  },
  201,
);
const second = (await request("/suppliers")).find(
  (item) => item._id !== supplier._id,
);
await request(
  "/supplier-products",
  "POST",
  { supplier: supplier._id, product: product._id, purchasePrice: 10 },
  201,
);
await request(
  "/supplier-products",
  "POST",
  { supplier: second._id, product: product._id, purchasePrice: 11 },
  201,
);
check("Один товар поставляется двумя поставщиками");
const pair = { supplier: supplier._id, product: product._id };
await request(
  "/price-changes",
  "POST",
  { ...pair, newPrice: 99, effectiveAt: "2099-01-01T00:00:00Z" },
  201,
);
let purchase = await request(
  "/purchases",
  "POST",
  { ...pair, quantity: 3, date: new Date().toISOString(), purchasePrice: 0 },
  201,
);
assert.equal(purchase.purchasePrice, 10);
assert.equal((await request("/products/" + product._id)).stock, 13);
check(
  "Будущая цена не применяется; цена определяется сервером; склад увеличен",
);
await request(
  "/price-changes",
  "POST",
  { ...pair, newPrice: 12, effectiveAt: "2020-01-01T00:00:00Z" },
  201,
);
assert.equal((await request("/purchases/" + purchase._id)).purchasePrice, 10);
purchase = await request("/purchases/" + purchase._id, "PUT", { quantity: 5 });
assert.equal(purchase.purchasePrice, 10);
assert.equal((await request("/products/" + product._id)).stock, 15);
await request("/purchases/" + purchase._id, "DELETE");
assert.equal((await request("/products/" + product._id)).stock, 10);
check(
  "Историческая цена сохраняется; изменение и архив закупки корректируют склад",
);
const purchase2 = await request(
  "/purchases",
  "POST",
  { ...pair, quantity: 2, date: new Date().toISOString() },
  201,
);
assert.equal(purchase2.purchasePrice, 12);
check("Вступившая цена применяется к новой закупке");
await request("/products/" + product._id, "DELETE", null, 409);
check("Связанный товар нельзя архивировать");
const supplierOrder = await request(
  "/supplier-orders",
  "POST",
  {
    supplier: supplier._id,
    items: [{ product: product._id, quantity: 2 }],
    total: 0,
  },
  201,
);
assert.equal(supplierOrder.total, 24);
assert.equal((await request("/products/" + product._id)).stock, 12);
await request("/supplier-orders/" + supplierOrder._id + "/receive", "POST", {});
await request(
  "/supplier-orders/" + supplierOrder._id + "/receive",
  "POST",
  {},
  409,
);
assert.equal((await request("/products/" + product._id)).stock, 14);
check(
  "Заказ поставщику меняет склад после получения; повторное получение запрещено",
);
const items = [{ product: product._id, quantity: 2 }];
const available = await request("/orders/check-availability", "POST", {
  items,
});
assert.equal(available.subtotal, 60);
const delivery = await request("/orders/calculate-delivery", "POST", {
  items,
  subtotal: 5000,
});
assert.equal(delivery.delivery, 10);
assert.equal(delivery.total, 70);
const key = crypto.randomUUID();
const order = await request(
  "/orders",
  "POST",
  { items, address: "Минск, Тестовая, 1", checkoutKey: key, total: 0 },
  201,
);
assert.equal(order.total, 70);
assert.equal(order.status, "На сборке");
assert.equal((await request("/products/" + product._id)).stock, 12);
const retry = await request(
  "/orders",
  "POST",
  { items, address: "Минск, Тестовая, 1", checkoutKey: key },
  201,
);
assert.equal(retry._id, order._id);
assert.equal((await request("/products/" + product._id)).stock, 12);
check("Три этапа оформления, пересчёт цен и защита от повторного списания");
await request(
  "/orders/check-availability",
  "POST",
  { items: [{ product: product._id, quantity: 100000 }] },
  409,
);
const before = (await request("/orders")).length;
await request(
  "/orders",
  "POST",
  {
    items: [
      { product: product._id, quantity: 1 },
      { product: products[0]._id, quantity: 100000 },
    ],
    address: "Минск, Тестовая, 1",
    checkoutKey: crypto.randomUUID(),
  },
  409,
);
assert.equal((await request("/orders")).length, before);
assert.equal((await request("/products/" + product._id)).stock, 12);
check("Недостаток товара останавливает заказ без частичного списания");
await request(
  "/orders",
  "POST",
  { items, address: "", checkoutKey: crypto.randomUUID() },
  400,
);
assert.equal((await request("/products/" + product._id)).stock, 12);
check("Ошибка адреса откатывает транзакцию");
await request(
  "/ai/consult",
  "POST",
  { question: "Как выбрать корм кошке?" },
  503,
);
check("Без HF_TOKEN возвращается ошибка конфигурации");
await request("/auth/logout", "POST", {});
await request("/auth/me").then((value) => assert.equal(value, null));
await request(
  "/auth/login",
  "POST",
  { username: "api_" + stamp, password: "wrongPassword!" },
  401,
);
await request("/auth/login", "POST", {
  username: "api_" + stamp,
  password: "TestPassword123!",
});
assert.equal((await request("/auth/me")).username, "api_" + stamp);
check("Выход, ошибочный пароль и повторный вход");

await request("/auth/logout", "POST", {});
await request(
  "/auth/register",
  "POST",
  { username: "other_" + stamp, password: "TestPassword123!" },
  201,
);
await request("/orders/" + order._id, "GET", null, 403);
assert.ok(!(await request("/orders")).some((item) => item._id === order._id));
check("Пользователь не видит чужие заказы");
// Повторный вход вместо уничтоженной при logout сессии.
await request("/auth/login", "POST", {
  username: "api_" + stamp,
  password: "TestPassword123!",
});
const orphan = await request(
  "/products",
  "POST",
  { ...data, sku: "ARCH-" + stamp },
  201,
);
await request("/products/" + orphan._id, "DELETE");
await request("/products/" + orphan._id, "GET", null, 404);
check("Архив скрыт из активных записей");

const raceProduct = await request(
  "/products",
  "POST",
  { ...data, sku: "RACE-" + stamp, stock: 5 },
  201,
);
const raceItems = [{ product: raceProduct._id, quantity: 4 }];
const races = await Promise.all(
  [0, 1].map(async () => {
    const response = await fetch(base + "/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        items: raceItems,
        address: "Минск, Тестовая, 1",
        checkoutKey: crypto.randomUUID(),
      }),
    });
    return response.status;
  }),
);
assert.deepEqual(races.sort(), [201, 409]);
assert.equal((await request("/products/" + raceProduct._id)).stock, 1);
check("Два конкурентных заказа не могут списать один запас дважды");
const temporarySupplier = await request(
  "/suppliers",
  "POST",
  {
    name: "Свободный " + stamp,
    address: "Брест",
    phone: "+375 (29) 111-22-33",
  },
  201,
);
await request("/suppliers/" + temporarySupplier._id, "PUT", {
  address: "Минск",
});
await request("/suppliers/" + temporarySupplier._id, "DELETE");
await request("/suppliers/" + temporarySupplier._id, "GET", null, 404);
check("Поставщик: создание, правка и архивирование");
console.log(
  `Проверок пройдено: ${passed}. Тестовые документы сохранены в отдельной БД.`,
);
