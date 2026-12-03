import React, { createContext, useEffect, useRef, useState } from "react";
import { api } from "./api";
export const ShopContext = createContext();
export function ShopProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState("");
  const [cart, setCart] = useState([]);
  const [notice, setNotice] = useState("");
  const [pet, setPet] = useState("Собаки");
  const timer = useRef(null);
  useEffect(() => {
    api("/auth/me")
      .then(setUser)
      .catch((error) => setAuthError(error.message))
      .finally(() => setReady(true));
    return () => clearTimeout(timer.current);
  }, []);
  // Корзины разделены по аккаунтам, чтобы не переносить чужие товары при выходе.
  useEffect(() => {
    setCart([]);
    if (user) {
      try {
        const saved = JSON.parse(
          localStorage.getItem("cart:" + user._id) || "[]",
        );
        if (Array.isArray(saved)) setCart(saved);
      } catch {
        localStorage.removeItem("cart:" + user._id);
      }
    }
  }, [user?._id]);
  function saveCart(next) {
    setCart(next);
    if (user) localStorage.setItem("cart:" + user._id, JSON.stringify(next));
  }
  function addToCart(product) {
    if (!user) return;
    const existing = cart.find((item) => item.product === product._id);
    const next = existing
      ? cart.map((item) =>
          item.product === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        )
      : [
          ...cart,
          {
            product: product._id,
            name: product.name,
            price: product.price,
            quantity: 1,
          },
        ];
    saveCart(next);
    setNotice("Товар добавлен в корзину");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 3000);
  }
  async function logout() {
    await api("/auth/logout", "POST", {});
    setUser(null);
    setNotice("");
    clearTimeout(timer.current);
  }
  return (
    <ShopContext.Provider
      value={{
        user,
        setUser,
        ready,
        cart,
        saveCart,
        addToCart,
        logout,
        pet,
        setPet,
      }}
    >
      {authError && (
        <p role="alert" className="error">
          API недоступен: {authError}
        </p>
      )}
      {children}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </ShopContext.Provider>
  );
}
