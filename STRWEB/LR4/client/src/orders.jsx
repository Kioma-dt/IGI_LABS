import React, { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, money } from "./api";
import { ShopContext } from "./context";
import { Message, RecordDates } from "./components";
// Каждый этап возвращает Promise Fetch API; then передаёт результат дальше.
export function checkAvailability(items) {
  return api("/orders/check-availability", "POST", { items });
}
export function calculateDelivery(quote) {
  return api("/orders/calculate-delivery", "POST", { items: quote.items });
}
export function createOrder(quote, address, checkoutKey) {
  return api("/orders", "POST", { items: quote.items, address, checkoutKey });
}
export function Cart() {
  const { user, cart, saveCart } = useContext(ShopContext);
  const [address, setAddress] = useState("");
  const [quote, setQuote] = useState(null);
  const checkoutKey = useRef(crypto.randomUUID());
  const [step, setStep] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [orders, setOrders] = useState([]);
  useEffect(() => {
    if (user)
      api("/orders")
        .then(setOrders)
        .catch((error) => setError(error.message));
    else setOrders([]);
  }, [user, result]);
  function setQuantity(id, value) {
    saveCart(
      cart.map((item) =>
        item.product === id ? { ...item, quantity: value } : item,
      ),
    );
  }
  function checkout(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    setQuote(null);
    setStep("1. Проверка наличия");
    checkAvailability(
      cart.map((item) => ({ product: item.product, quantity: item.quantity })),
    )
      .then((quote) => {
        setStep("2. Расчёт доставки");
        return calculateDelivery(quote);
      })
      .then((quote) => {
        setQuote(quote);
        setStep("3. Отправка на сборку");
        return createOrder(quote, address, checkoutKey.current);
      })
      .then((order) => {
        setResult(order);
        checkoutKey.current = crypto.randomUUID();
        saveCart([]);
        setStep("Заказ передан на сборку");
      })
      .catch((error) => {
        setError(error.message);
        setStep("Оформление остановлено");
      })
      .finally(() => setBusy(false));
  }
  if (!user)
    return (
      <section className="panel">
        <h1>Корзина</h1>
        <Link to="/login">Войдите для работы с корзиной</Link>
      </section>
    );
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return (
    <>
      <h1>Корзина</h1>
      <Message error={error} />
      <form className="panel" onSubmit={checkout}>
        <fieldset disabled={busy}>
          <legend>Ваши товары</legend>
          {cart.length === 0 && (
            <p>
              Корзина пуста. <Link to="/catalog">Выбрать товары</Link>
            </p>
          )}
          {cart.map((item) => (
            <div className="cart-row" key={item.product}>
              <span>
                {item.name}
                <small>{money(item.price)} за шт.</small>
              </span>
              <label>
                Количество
                <input
                  type="number"
                  min="1"
                  max="100000"
                  step="1"
                  required
                  value={item.quantity}
                  onChange={(event) =>
                    setQuantity(item.product, Number(event.target.value))
                  }
                />
              </label>
              <strong>{money(item.price * item.quantity)}</strong>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  saveCart(cart.filter((line) => line.product !== item.product))
                }
              >
                Убрать
              </button>
            </div>
          ))}
          <p>
            Товары: <strong>{money(total)}</strong>
          </p>
          <p>
            Доставка: 10 BYN при сумме до 100 BYN; от 100 BYN бесплатно. Сервер
            проверит актуальные цены и остатки.
          </p>
          <label>
            Адрес доставки
            <input
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              minLength="5"
              maxLength="400"
              required
              placeholder="Город, улица, дом, квартира"
            />
          </label>
          <button disabled={!cart.length}>Оформить заказ</button>
        </fieldset>
      </form>
      {step && (
        <p className="stage" role="status">
          {step}
        </p>
      )}
      {quote && (
        <p>
          Расчёт сервера: товары {money(quote.subtotal)}, доставка{" "}
          {money(quote.delivery)}, итого {money(quote.total)}
        </p>
      )}
      {result && (
        <section className="panel success">
          <h2>Заказ № {result._id}</h2>
          <p>
            {result.status} · Итого: {money(result.total)} · Доставка:{" "}
            {money(result.delivery)}
          </p>
        </section>
      )}
      <h2>Мои заказы</h2>
      {orders.map((order) => (
        <article className="panel" key={order._id}>
          <h3>№ {order._id}</h3>
          <span className="badge">{order.status}</span>
          <p>
            {order.address} · {money(order.total)}
          </p>
          <ul>
            {order.items.map((item, index) => (
              <li key={index}>
                {item.product?.name} — {item.quantity} × {money(item.unitPrice)}
              </li>
            ))}
          </ul>
          <RecordDates record={order} />
        </article>
      ))}
    </>
  );
}
export function SupplierOrders() {
  const { user } = useContext(ShopContext);
  const [suppliers, setSuppliers] = useState([]);
  const [links, setLinks] = useState([]);
  const [orders, setOrders] = useState([]);
  const [supplier, setSupplier] = useState("");
  const [items, setItems] = useState([{ product: "", quantity: 1 }]);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);
  const xhrRef = useRef(null);
  useEffect(() => {
    Promise.all([
      api("/suppliers"),
      api("/supplier-products"),
      api("/supplier-orders"),
    ])
      .then(([s, l, o]) => {
        setSuppliers(s);
        setLinks(l);
        setOrders(o);
      })
      .catch((error) => setError(error.message));
  }, [version]);
  useEffect(
    () => () => {
      if (xhrRef.current) {
        xhrRef.current.onload = null;
        xhrRef.current.onerror = null;
        xhrRef.current.onabort = null;
        xhrRef.current.abort();
      }
    },
    [],
  );
  const supplied = links.filter((link) => link.supplier?._id === supplier);
  const total = items.reduce(
    (sum, item) =>
      sum +
      (supplied.find((link) => link.product?._id === item.product)
        ?.currentPrice || 0) *
        item.quantity,
    0,
  );
  function updateItem(index, key, value) {
    setItems(
      items.map((item, i) => (i === index ? { ...item, [key]: value } : item)),
    );
  }
  function send(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    setProgress(0);
    setStage("Передача данных");
    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;
    xhr.open("POST", "/api/supplier-orders");
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.withCredentials = true;
    xhr.timeout = 60000;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setProgress(percent);
        if (percent === 100)
          setStage("Данные переданы. Сервер проверяет и сохраняет заказ…");
      }
    };
    xhr.upload.onload = () => {
      setProgress(100);
      setStage("Данные переданы. Ожидание ответа сервера…");
    };
    xhr.onload = () => {
      setBusy(false);
      let result;
      try {
        result = JSON.parse(xhr.responseText);
      } catch {
        setError("Некорректный ответ сервера");
        setStage("Ошибка");
        return;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        setMessage(
          "Заказ № " + result._id + " сохранён со статусом «Отправлен»",
        );
        setStage("Заказ сохранён");
        setVersion((value) => value + 1);
      } else {
        setError(result.message || "Ошибка сервера");
        setStage("Заказ не сохранён");
      }
    };
    xhr.onerror = () => {
      setBusy(false);
      setError("Сетевая ошибка отправки заказа");
      setStage("Ошибка сети");
    };
    xhr.ontimeout = () => {
      setBusy(false);
      setError(
        "Время ожидания истекло. Проверьте список заказов перед повторной отправкой.",
      );
      setStage("Тайм-аут");
    };
    xhr.onabort = () => {
      setBusy(false);
      setStage("Передача отменена");
    };
    xhr.send(JSON.stringify({ supplier, items }));
  }
  async function receive(id) {
    setError("");
    setBusy(true);
    try {
      await api("/supplier-orders/" + id + "/receive", "POST", {});
      setMessage("Получение зарегистрировано, закупки и остатки обновлены");
      setVersion((value) => value + 1);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1>Заказы поставщикам</h1>
      <p>
        Отправленный заказ сохраняется в магазине. Склад увеличивается только
        после подтверждения получения.
      </p>
      <Message error={error} message={message} />
      {user ? (
        <form className="panel" onSubmit={send}>
          <fieldset disabled={busy}>
            <legend>Новый заказ</legend>
            <label>
              Поставщик
              <select
                value={supplier}
                required
                onChange={(event) => {
                  setSupplier(event.target.value);
                  setItems([{ product: "", quantity: 1 }]);
                }}
              >
                <option value="">Выберите поставщика</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            {items.map((item, index) => (
              <div className="order-line" key={index}>
                <label>
                  Товар
                  <select
                    value={item.product}
                    required
                    onChange={(event) =>
                      updateItem(index, "product", event.target.value)
                    }
                  >
                    <option value="">Выберите товар</option>
                    {supplied.map((link) => (
                      <option key={link._id} value={link.product._id}>
                        {link.product.name} · {money(link.currentPrice)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Количество
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    required
                    value={item.quantity}
                    onChange={(event) =>
                      updateItem(index, "quantity", Number(event.target.value))
                    }
                  />
                </label>
                <button
                  className="secondary"
                  type="button"
                  disabled={items.length === 1}
                  onClick={() =>
                    setItems(items.filter((line, i) => i !== index))
                  }
                >
                  Убрать строку
                </button>
              </div>
            ))}
            <div className="toolbar">
              <button
                className="secondary"
                type="button"
                disabled={items.length >= 5000}
                onClick={() =>
                  setItems([...items, { product: "", quantity: 1 }])
                }
              >
                Добавить позицию
              </button>
              <button
                type="button"
                className="secondary"
                disabled={
                  !supplied.length || items.length + supplied.length > 5000
                }
                onClick={() =>
                  setItems([
                    ...items,
                    ...supplied.map((link) => ({
                      product: link.product._id,
                      quantity: 1,
                    })),
                  ])
                }
              >
                Добавить все товары поставщика
              </button>
            </div>
            <p>
              Итого по действующим ценам: <strong>{money(total)}</strong>
            </p>
            <button>Отправить заказ поставщику</button>
          </fieldset>
        </form>
      ) : (
        <Link to="/login">Войдите для отправки заказа</Link>
      )}
      <section className="panel">
        <label>
          Передача заказа: {progress}%<progress max="100" value={progress} />
        </label>
        <p role="status">{stage || "Ожидание отправки"}</p>
      </section>
      <h2>Отправленные заказы</h2>
      {orders.map((order) => (
        <article className="panel" key={order._id}>
          <h3>
            {order.supplier?.name} · № {order._id}
          </h3>
          <p>
            <span className="badge">{order.status}</span> · {money(order.total)}
          </p>
          <ul>
            {order.items.map((item, index) => (
              <li key={index}>
                {item.product?.name}: {item.quantity} × {money(item.unitPrice)}
              </li>
            ))}
          </ul>
          {user && order.status === "Отправлен" && (
            <button disabled={busy} onClick={() => receive(order._id)}>
              Подтвердить получение
            </button>
          )}
          <RecordDates record={order} />
        </article>
      ))}
    </>
  );
}
