import React, { useContext, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, NavLink, Route, Routes } from "react-router-dom";
import { ShopProvider, ShopContext } from "./context";
import { Clock, Message } from "./components";
import {
  Home,
  About,
  Catalog,
  ProductDetails,
  Records,
  Login,
  PetConsultant,
} from "./pages";
import { Cart, SupplierOrders } from "./orders";
import "./styles.css";
function App() {
  const { user, ready, cart, logout } = useContext(ShopContext);
  const [error, setError] = useState("");
  return (
    <>
      <header className="site-header">
        <div className="header-top">
          <Link className="brand" to="/">
            <img src="/images/logo.jpeg" alt="" />
            <span>
              ЗооМаркет<small>всё для счастливых питомцев</small>
            </span>
          </Link>
          <div className="account">
            {user ? (
              <>
                <Link to="/login">{user.username}</Link>
                <button
                  className="secondary"
                  onClick={() =>
                    logout().catch((error) => setError(error.message))
                  }
                >
                  Выйти
                </button>
              </>
            ) : (
              <Link className="button secondary" to="/login">
                Войти
              </Link>
            )}
            <Link className="button" to="/cart">
              Корзина · {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </Link>
          </div>
        </div>
        <nav aria-label="Основная навигация">
          {[
            ["/", "Главная"],
            ["/catalog", "Каталог"],
            ["/suppliers", "Поставщики"],
            ["/supplier-products", "Товары поставщиков"],
            ["/purchases", "Закупки и склад"],
            ["/price-changes", "История цен"],
            ["/supplier-orders", "Заказы поставщикам"],
            ["/consultant", "AI-консультант"],
            ["/about", "О компании"],
          ].map(([path, label]) => (
            <NavLink key={path} to={path} end={path === "/"}>
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main>
        <Message error={error} />
        {!ready ? (
          <p>Проверка сессии…</p>
        ) : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/products/:id" element={<ProductDetails />} />
            {[
              "suppliers",
              "supplier-products",
              "purchases",
              "price-changes",
            ].map((kind) => (
              <Route
                key={kind}
                path={"/" + kind}
                element={<Records key={kind} kind={kind} />}
              />
            ))}
            <Route path="/login" element={<Login />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/supplier-orders" element={<SupplierOrders />} />
            <Route path="/consultant" element={<PetConsultant />} />
            <Route path="/about" element={<About />} />
            <Route
              path="*"
              element={
                <section className="panel">
                  <h1>Страница не найдена</h1>
                  <Link to="/">На главную</Link>
                </section>
              }
            />
          </Routes>
        )}
      </main>
      <footer>
        <div>
          <strong>ЗооМаркет</strong>
          <p>
            Корма, игрушки и забота о питомцах.
            <br />
            Учебный проект · Лабораторная № 4
          </p>
        </div>
        <Clock />
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <ShopProvider>
      <App />
    </ShopProvider>
  </BrowserRouter>,
);
