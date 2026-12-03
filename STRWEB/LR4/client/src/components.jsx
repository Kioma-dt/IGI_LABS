import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShopContext } from "./context";
import { api, money } from "./api";
export function DateValue({ value }) {
  if (!value) return null;
  const date = new Date(value);
  return (
    <span className="date">
      <time dateTime={date.toISOString()}>{date.toLocaleString("ru-BY")}</time>
      <small>
        UTC: {date.toISOString().replace("T", " ").replace("Z", "")}
      </small>
    </span>
  );
}
export function RecordDates({ record }) {
  return (
    <div className="record-dates">
      <span>
        Создано: <DateValue value={record.createdAt} />
      </span>
      <span>
        Изменено: <DateValue value={record.updatedAt} />
      </span>
    </div>
  );
}
export function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="clock">
      Часовой пояс: {Intl.DateTimeFormat().resolvedOptions().timeZone}
      <DateValue value={now} />
    </div>
  );
}
export function Message({ error = "", message = "" }) {
  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="success" role="status">
          {message}
        </p>
      )}
    </>
  );
}
export function ProductCard({ product, onAdd = () => {} }) {
  const [hover, setHover] = useState(false);
  const { user } = useContext(ShopContext);
  function onRecommendation(value) {
    setHover(value);
  }
  return (
    <article
      className={"product-card" + (hover ? " highlighted" : "")}
      onMouseEnter={() => onRecommendation(true)}
      onMouseLeave={() => onRecommendation(false)}
    >
      <Link to={"/products/" + product._id} className="product-image">
        <img src={product.image} alt={product.name} />
      </Link>
      <div className="product-content">
        <small>
          {product.category} · {product.sku}
        </small>
        <h2>
          <Link to={"/products/" + product._id}>{product.name}</Link>
        </h2>
        <p>
          {product.animal} · В наличии: {product.stock}
        </p>
        <div className="toolbar">
          <strong>{money(product.price)}</strong>
          {user && (
            <button
              disabled={product.stock === 0}
              onClick={() => onAdd(product)}
            >
              В корзину
            </button>
          )}
        </div>
        {hover && <small>Откройте карточку, чтобы узнать больше</small>}
      </div>
    </article>
  );
}
// Декларативная функция: профиль питомца берём из Context.
export function PetProductMatcher({ products = [] }) {
  const { pet, setPet } = useContext(ShopContext);
  const [category, setCategory] = useState("");
  const [show, setShow] = useState(false);
  function onPetProfile(event) {
    setPet(event.target.value);
    setShow(false);
  }
  function onProductMatch() {
    setShow(true);
  }
  const matches = products.filter(
    (product) =>
      product.animal === pet && (!category || product.category === category),
  );
  return (
    <details className="panel matcher">
      <summary>Подобрать товары для питомца</summary>
      <div className="toolbar">
        <label>
          Питомец
          <select value={pet} onChange={onPetProfile}>
            {["Собаки", "Кошки", "Птицы", "Грызуны"].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Категория
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setShow(false);
            }}
          >
            <option value="">Все категории</option>
            {[...new Set(products.map((product) => product.category))].map(
              (value) => (
                <option key={value}>{value}</option>
              ),
            )}
          </select>
        </label>
        <button onClick={onProductMatch}>Подобрать</button>
      </div>
      {show && (
        <ul>
          {matches.map((product) => (
            <li key={product._id}>
              <Link to={"/products/" + product._id}>{product.name}</Link>
            </li>
          ))}
          {matches.length === 0 && <li>Подходящих товаров нет</li>}
        </ul>
      )}
    </details>
  );
}
// Стрелочная функция, данные и обработчик выбора передаются через props.
export const SupplierDashboard = ({
  suppliers = [],
  links = [],
  onSelect = () => {},
}) => (
  <div className="supplier-grid">
    {suppliers.map((supplier) => (
      <article className="panel" key={supplier._id}>
        <h2>{supplier.name}</h2>
        <p>
          {supplier.address}
          <br />
          <a href={"tel:" + supplier.phone.replace(/\D/g, "")}>
            {supplier.phone}
          </a>
        </p>
        <p>
          Товаров:{" "}
          {links.filter((link) => link.supplier?._id === supplier._id).length}
        </p>
        <ul>
          {links
            .filter((link) => link.supplier?._id === supplier._id)
            .slice(0, 3)
            .map((link) => (
              <li key={link._id}>
                {link.product?.name}: {money(link.currentPrice)}
              </li>
            ))}
        </ul>
        <button onClick={() => onSelect(supplier._id)}>
          Посмотреть товары
        </button>
        <RecordDates record={supplier} />
      </article>
    ))}
  </div>
);
export class InventoryManager extends React.Component {
  state = { products: [], error: "", message: "", busy: false };
  componentDidMount() {
    this.loadProducts();
  }
  loadProducts = async () => {
    try {
      this.setState({ products: await api("/products"), error: "" });
    } catch (error) {
      this.setState({ error: error.message });
    }
  };
  onInventoryUpdate = async (event, id) => {
    event.preventDefault();
    this.setState({ busy: true, error: "", message: "" });
    try {
      const stock = Number(new FormData(event.currentTarget).get("stock"));
      await api("/products/" + id, "PUT", { stock });
      await this.loadProducts();
      this.setState({ message: "Остаток сохранён" });
    } catch (error) {
      this.setState({ error: error.message });
    } finally {
      this.setState({ busy: false });
    }
  };
  render() {
    return (
      <section className="panel">
        <h2>Складские запасы</h2>
        <Message error={this.state.error} message={this.state.message} />
        <button onClick={this.loadProducts}>Обновить склад</button>
        <div className="inventory-grid">
          {this.state.products.map((product) => (
            <form
              key={product._id + ":" + product.stock}
              onSubmit={(event) => this.onInventoryUpdate(event, product._id)}
            >
              <label>
                {product.name}
                <input
                  aria-label={"Остаток: " + product.name}
                  name="stock"
                  type="number"
                  min="0"
                  max="100000"
                  step="1"
                  required
                  defaultValue={product.stock}
                  disabled={!this.props.canEdit}
                />
              </label>
              {this.props.canEdit && (
                <button disabled={this.state.busy}>Сохранить</button>
              )}
            </form>
          ))}
        </div>
      </section>
    );
  }
}
