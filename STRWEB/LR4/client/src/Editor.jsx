import React, { useEffect, useState } from "react";
import { api, dateInput } from "./api";
import { Message } from "./components";
// Небольшая общая форма для пяти сущностей: схема содержит только поля интерфейса.
export const schemas = {
  products: [
    ["name", "Название"],
    ["sku", "Артикул"],
    ["description", "Описание", "textarea"],
    ["category", "Категория"],
    ["animal", "Питомец", "animal"],
    ["price", "Розничная цена, BYN", "number"],
    ["stock", "Остаток", "integer"],
    ["image", "Изображение /images/..."],
  ],
  suppliers: [
    ["name", "Название"],
    ["address", "Адрес"],
    ["phone", "Телефон +375 (29) 111-11-11", "tel"],
  ],
  "supplier-products": [
    ["supplier", "Поставщик", "supplier"],
    ["product", "Товар", "product"],
    ["purchasePrice", "Базовая закупочная цена, BYN", "number"],
  ],
  purchases: [
    ["supplier", "Поставщик", "supplier"],
    ["product", "Товар поставщика", "supplied-product"],
    ["date", "Дата покупки (местное время)", "datetime-local"],
    ["quantity", "Количество", "integer"],
  ],
  "price-changes": [
    ["supplier", "Поставщик", "supplier"],
    ["product", "Товар поставщика", "supplied-product"],
    ["newPrice", "Новая цена, BYN", "number"],
    ["effectiveAt", "Вступает в силу (местное время)", "datetime-local"],
  ],
};
export function Editor({ kind, record, onSaved, onCancel }) {
  const [values, setValues] = useState({});
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [links, setLinks] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  useEffect(() => {
    const initial = {};
    for (const [name, , type] of schemas[kind]) {
      let value = record?.[name];
      if (value && typeof value === "object") value = value._id;
      if (type === "datetime-local") value = dateInput(value);
      initial[name] =
        value ?? (type === "number" || type === "integer" ? 0 : "");
    }
    if (!initial.animal && kind === "products") initial.animal = "Собаки";
    if (!initial.image && kind === "products")
      initial.image = "/images/placeholder.jpeg";
    if (!record && initial.quantity === 0) initial.quantity = 1;
    setValues(initial);
    if (kind !== "products" && kind !== "suppliers")
      Promise.all([
        api("/suppliers"),
        api("/products"),
        api("/supplier-products"),
      ])
        .then(([s, p, l]) => {
          setSuppliers(s);
          setProducts(p);
          setLinks(l);
        })
        .catch((error) => setError(error.message));
  }, [kind, record]);
  function onFieldChange(name, value) {
    setValues((current) => ({
      ...current,
      [name]: value,
      ...(name === "supplier" ? { product: "" } : {}),
    }));
  }
  function onFieldFocus(label) {
    setHint("Введите: " + label.toLowerCase());
  }
  function onFieldBlur() {
    setHint("");
  }
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = { ...values };
      for (const [name, , type] of schemas[kind]) {
        if (type === "integer" || type === "number")
          data[name] = Number(data[name]);
        if (type === "datetime-local")
          data[name] =
            record?.[name] && values[name] === dateInput(record[name])
              ? record[name]
              : new Date(data[name]).toISOString();
      }
      await api(
        "/" + kind + (record ? "/" + record._id : ""),
        record ? "PUT" : "POST",
        data,
      );
      onSaved();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="panel editor" onSubmit={save}>
      <h2>{record ? "Изменить запись" : "Новая запись"}</h2>
      <Message error={error} />
      <div className="form-grid">
        {schemas[kind].map(([name, label, type = "text"]) => {
          let options = null;
          if (type === "animal")
            options = ["Собаки", "Кошки", "Птицы", "Грызуны"].map((value) => ({
              _id: value,
              name: value,
            }));
          if (type === "supplier") options = suppliers;
          if (type === "product") options = products;
          if (type === "supplied-product")
            options = links
              .filter((link) => link.supplier?._id === values.supplier)
              .map((link) => link.product);
          const common = {
            id: kind + "-" + name,
            name,
            value: values[name] ?? "",
            required: true,
            onChange: (event) => onFieldChange(name, event.target.value),
            onFocus: () => onFieldFocus(label),
            onBlur: onFieldBlur,
          };
          return (
            <label key={name} htmlFor={common.id}>
              {label}
              {options ? (
                <select {...common}>
                  <option value="">Выберите</option>
                  {options.map((option) => (
                    <option key={option._id} value={option._id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              ) : type === "textarea" ? (
                <textarea {...common} maxLength="3000" />
              ) : (
                <input
                  {...common}
                  type={type === "integer" ? "number" : type}
                  min={
                    type === "integer"
                      ? name === "stock"
                        ? 0
                        : 1
                      : type === "number"
                        ? 0
                        : undefined
                  }
                  max={
                    type === "integer"
                      ? 100000
                      : type === "number"
                        ? 1000000
                        : undefined
                  }
                  step={
                    type === "integer"
                      ? "1"
                      : type === "number"
                        ? "0.01"
                        : undefined
                  }
                  maxLength={name === "phone" ? 30 : 160}
                  pattern={
                    type === "tel"
                      ? "\\+375 \\([0-9]{2}\\) [0-9]{3}-[0-9]{2}-[0-9]{2}"
                      : undefined
                  }
                />
              )}
            </label>
          );
        })}
      </div>
      <p className="hint" aria-live="polite">
        {hint}
      </p>
      <div className="toolbar">
        <button disabled={busy}>{busy ? "Сохранение…" : "Сохранить"}</button>
        <button type="button" className="secondary" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </form>
  );
}
