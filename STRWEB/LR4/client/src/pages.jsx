import React, { useContext, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ShopContext } from "./context";
import { api, money } from "./api";
import {
  DateValue,
  RecordDates,
  Message,
  ProductCard,
  PetProductMatcher,
  SupplierDashboard,
  InventoryManager,
} from "./components";

import { Editor } from "./Editor";

export function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <span className="eyebrow">ЗАБОТА В КАЖДОЙ ДЕТАЛИ</span>
          <h1>
            Для тех,
            <br />
            кто делает дом
            <br />
            счастливее.
          </h1>
          <p>
            Корма, игрушки и всё необходимое для ваших питомцев.
            <br />
            Добро пожаловать в ЗооМаркет!
          </p>
          <Link className="button" to="/catalog">
            Открыть каталог
          </Link>
        </div>
        <img src="/images/banner.jpeg" alt="Товары для ваших питомцев" />
      </section>
      <div className="feature-grid">
        {[
          ["Товары для питомцев", "Кошки, собаки, птицы и грызуны", "/catalog"],
          [
            "Надёжные поставщики",
            "Контакты, предложения и актуальные цены",
            "/suppliers",
          ],
          [
            "Забота и советы",
            "Консультация по уходу за питомцами",
            "/consultant",
          ],
        ].map(([title, text, path]) => (
          <article className="panel" key={path}>
            <h2>{title}</h2>
            <p>{text}</p>
            <Link to={path}>Посмотреть</Link>
          </article>
        ))}
      </div>
    </>
  );
}

export function About() {
  return (
    <section className="panel">
      <h1>О компании</h1>
      <img className="about-logo" src="/images/logo.jpeg" alt="ЗооМаркет" />
      <h2>ЗооМаркет · ZooShop</h2>
      <p>
        Магазин кормов, игрушек и аксессуаров для собак, кошек, птиц и грызунов
        в Беларуси.
      </p>
      <p>Юридический адрес: г. Минск.</p>
      <p>
        Мы помогаем подобрать товары с учётом потребностей питомца. На сайте
        можно изучить каталог и предложения поставщиков.
      </p>
      <Link to="/catalog">Перейти к товарам</Link>
    </section>
  );
}

export function Catalog() {
  const { user, addToCart } = useContext(ShopContext);
  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const [order, setOrder] = useState("asc");
  const [error, setError] = useState("");
  const [editor, setEditor] = useState(null);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api(
      `/products?search=${encodeURIComponent(search)}&sort=${sort}&order=${order}`,
    )
      .then((data) => {
        if (alive) {
          setProducts(data);
          setError("");
        }
      })
      .catch((error) => {
        if (alive) setError(error.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [search, sort, order, version]);

  useEffect(() => {
    api("/products")
      .then(setAllProducts)
      .catch((error) => setError(error.message));
  }, [version]);

  useEffect(() => {
    if (editor) document.querySelector(".editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [editor]);

  async function archive(product) {
    if (!window.confirm("Переместить «" + product.name + "» в архив?")) return;
    try {
      await api("/products/" + product._id, "DELETE");
      setVersion((value) => value + 1);
    }
    catch (error) {
      setError(error.message);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ДЛЯ ВАШЕГО ПИТОМЦА</span>
          <h1>Каталог товаров</h1>
        </div>
        {user && <button onClick={() => setEditor({})}>Добавить товар</button>}
      </div>

      <PetProductMatcher products={allProducts} />

      <div className="toolbar panel">
        <label className="search">
          Поиск
          <input
            type="search"
            value={search}
            placeholder="Название, артикул, категория…"
            onChange={(event) => setSearch(event.target.value)}
            maxLength="100"
          />
        </label>

        <label>
          Сортировка
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="name">Название</option>
            <option value="price">Цена</option>
            <option value="stock">Наличие</option>
            <option value="sku">Артикул</option>
          </select>
        </label>

        <label>
          Порядок
          <select
            value={order}
            onChange={(event) => setOrder(event.target.value)}
          >
            <option value="asc">По возрастанию</option>
            <option value="desc">По убыванию</option>
          </select>
        </label>
      </div>

      <Message error={error} />

      {editor && user && (
        <Editor
          kind="products"
          record={editor._id ? editor : null}
          onSaved={() => {
            setEditor(null);
            setVersion((value) => value + 1);
          }}
          onCancel={() => setEditor(null)}
        />
      )}

      {loading ? (
        <p role="status">Загрузка каталога…</p>
      ) : (
        <p className="muted">Найдено товаров: {products.length}</p>
      )}

      <div className="catalog-grid">
        {products.map((product) => (
          <div className="product-item" key={product._id}>

            <ProductCard product={product} onAdd={addToCart} />

            {user && (
              <div className="card-actions">
                <button
                  className="secondary"
                  onClick={() => setEditor(product)}
                >
                  Изменить
                </button>
                <button className="secondary" onClick={() => archive(product)}>
                  В архив
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}


export function ProductDetails() {
  const { id } = useParams();
  const { user, addToCart } = useContext(ShopContext);
  const [product, setProduct] = useState(null);
  const [links, setLinks] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setProduct(null);
    Promise.all([api("/products/" + id), api("/supplier-products")])
      .then(([p, l]) => {
        setProduct(p);
        setLinks(l.filter((link) => link.product?._id === id));
      })
      .catch((error) => setError(error.message));
  }, [id]);

  return (
    <>
      <Link to="/catalog">Вернуться в каталог</Link>

      <Message error={error} />

      {product && (
        <article className="panel product-detail">
          <img src={product.image} alt={product.name} />
          <div>
            <span className="eyebrow">{product.sku}</span>
            <h1>{product.name}</h1>
            <p>{product.description}</p>
            <p>
              {product.category} · {product.animal}
            </p>
            <h2>{money(product.price)}</h2>
            <p>В наличии: {product.stock}</p>
            {user && (
              <button
                disabled={!product.stock}
                onClick={() => addToCart(product)}
              >
                В корзину
              </button>
            )}
            <h2>Поставщики</h2>
            <ul>
              {links.map((link) => (
                <li key={link._id}>
                  {link.supplier?.name} — {money(link.currentPrice)}
                </li>
              ))}
            </ul>

            <RecordDates record={product} />

          </div>
        </article>
      )}
    </>
  );
}

const titles = {
  suppliers: "Поставщики",
  "supplier-products": "Товары поставщиков",
  purchases: "Закупки",
  "price-changes": "Изменения цен",
};

const sortFields = {
  suppliers: [
    ["name", "Название"],
    ["address", "Адрес"],
  ],
  "supplier-products": [["purchasePrice", "Базовая цена"]],
  purchases: [
    ["date", "Дата"],
    ["quantity", "Количество"],
    ["purchasePrice", "Цена"],
  ],
  "price-changes": [
    ["effectiveAt", "Дата вступления"],
    ["newPrice", "Новая цена"],
  ],
};


export function Records({ kind }) {
  const { user } = useContext(ShopContext);
  const [rows, setRows] = useState([]);
  const [links, setLinks] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("");
  const [order, setOrder] = useState("asc");
  const [editor, setEditor] = useState(null);
  const [version, setVersion] = useState(0);
  const [selected, setSelected] = useState("");

  useEffect(() => {
    setSearch("");
    setSort("");
    setEditor(null);
    setSelected("");
  }, [kind]);

  useEffect(() => {
    let alive = true;
    const field = sortFields[kind].some(([name]) => name === sort)
      ? sort
      : sortFields[kind][0][0];
    api(
      `/${kind}?search=${encodeURIComponent(search)}&sort=${field}&order=${order}`,
    )
      .then((data) => {
        if (alive) {
          setRows(data);
          setError("");
        }
      })
      .catch((error) => {
        if (alive) setError(error.message);
      });
    if (kind === "suppliers")
      api("/supplier-products")
        .then((data) => {
          if (alive) setLinks(data);
        })
        .catch((error) => {
          if (alive) setError(error.message);
        });
    return () => {
      alive = false;
    };
  }, [kind, search, sort, order, version]);

  async function archive(row) {
    if (!window.confirm("Переместить запись в архив?")) return;
    try {
      await api("/" + kind + "/" + row._id, "DELETE");
      setMessage("Запись перемещена в архив");
      setVersion((value) => value + 1);
    } catch (error) {
      setError(error.message);
    }
  }

  return (
    <>
      <div className="page-heading">
        <h1>{titles[kind]}</h1>
        {user && <button onClick={() => setEditor({})}>Добавить запись</button>}
      </div>
      {kind === "suppliers" && (
        <div className="toolbar">
          <Link to="/supplier-products">Товары и цены поставщиков</Link>
          <Link to="/supplier-orders">Заказать поставщику</Link>
          <Link to="/price-changes">История цен</Link>
        </div>
      )}

      <div className="toolbar panel">
        <label className="search">
          Поиск
          <input
            value={search}
            maxLength="100"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Название, товар, поставщик…"
          />
        </label>
        <label>
          Сортировка
          <select
            value={sort || sortFields[kind][0][0]}
            onChange={(event) => setSort(event.target.value)}
          >
            {sortFields[kind].map(([name, label]) => (
              <option key={name} value={name}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Порядок
          <select
            value={order}
            onChange={(event) => setOrder(event.target.value)}
          >
            <option value="asc">По возрастанию</option>
            <option value="desc">По убыванию</option>
          </select>
        </label>
      </div>

      <Message error={error} message={message} />

      {editor && user && (
        <Editor
          key={kind + ":" + (editor._id || "new")}
          kind={kind}
          record={editor._id ? editor : null}
          onSaved={() => {
            setEditor(null);
            setMessage("Запись сохранена");
            setVersion((value) => value + 1);
          }}
          onCancel={() => setEditor(null)}
        />
      )}
      {kind === "suppliers" && (
        <>
          <SupplierDashboard
            suppliers={rows}
            links={links}
            onSelect={setSelected}
          />
          {selected && (
            <section className="panel">
              <h2>Товары выбранного поставщика</h2>
              <ul>
                {links
                  .filter((link) => link.supplier?._id === selected)
                  .map((link) => (
                    <li key={link._id}>
                      {link.product?.name} — {money(link.currentPrice)}
                    </li>
                  ))}
              </ul>
              <button onClick={() => setSelected("")}>Закрыть</button>
            </section>
          )}
        </>
      )}

      <div className="table-scroll">
        <table>
          <caption>
            {titles[kind]} — {rows.length} записей
          </caption>
          <thead>
            <tr>
              <th>Запись</th>
              <th>Данные</th>
              <th>Создание / изменение</th>
              {user && <th>Действия</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row._id}>
                <td>
                  {kind === "suppliers" ? (
                    row.name
                  ) : (
                    <>
                      {row.product?.name}
                      <br />
                      <small>{row.supplier?.name}</small>
                    </>
                  )}
                </td>
                <td>
                  {kind === "suppliers" ? (
                    <>
                      {row.address}
                      <br />
                      {row.phone}
                    </>
                  ) : kind === "supplier-products" ? (
                    <>
                      Базовая: {money(row.purchasePrice)}
                      <br />
                      Действующая: {money(row.currentPrice)}
                    </>
                  ) : kind === "purchases" ? (
                    <>
                      {row.quantity} шт. × {money(row.purchasePrice)}
                      <DateValue value={row.date} />
                      {row.sourceOrder && <small>Из заказа поставщику</small>}
                    </>
                  ) : (
                    <>
                      Предыдущая: {money(row.previousPrice)}
                      <br />
                      Новая: {money(row.newPrice)}
                      <DateValue value={row.effectiveAt} />
                      <span className="badge">
                        {new Date(row.effectiveAt) > new Date()
                          ? "Будущее изменение"
                          : "Вступило в силу"}
                      </span>
                    </>
                  )}
                </td>
                <td>
                  <RecordDates record={row} />
                </td>
                {user && (
                  <td>
                    <div className="actions">
                      <button
                        className="secondary"
                        onClick={() => setEditor(row)}
                        disabled={Boolean(row.sourceOrder)}
                      >
                        Изменить
                      </button>
                      <button
                        className="secondary"
                        onClick={() => archive(row)}
                        disabled={Boolean(row.sourceOrder)}
                      >
                        В архив
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {kind === "purchases" && (
        <InventoryManager key={version} canEdit={Boolean(user)} />
      )}
    </>
  );
}


export function Login() {
  const { user, setUser, logout } = useContext(ShopContext);
  const [params] = useSearchParams();
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");

    try {
      setUser(
        await api("/auth/" + (register ? "register" : "login"), "POST", data),
      );
    }
    catch (error) {
      setError(error.message);
    }
    finally {
      setBusy(false);
    }
  }

  if (user)
    return (
      <section className="panel narrow">
        <h1>Здравствуйте, {user.username}</h1>
        <button
          onClick={() => logout().catch((error) => setError(error.message))}
        >
          Выйти
        </button>

        <Message error={error} />

      </section>
    );
  
  return (
    <section className="panel narrow">
      <h1>{register ? "Регистрация" : "Вход в ЗооМаркет"}</h1>
      <Message
        error={
          error ||
          (params.get("error") === "google-config"
            ? "Google OAuth не настроен: заполните GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET."
            : params.has("error")
              ? "Вход через Google не завершён. Повторите попытку."
              : "")
        }
      />

      <form onSubmit={submit}>
        <label>
          Логин
          <input
            name="username"
            autoComplete="username"
            required
            minLength="3"
            maxLength="80"
          />
        </label>
        <label>
          Пароль
          <input
            name="password"
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            required
            minLength="8"
            maxLength="72"
          />
        </label>
        <button disabled={busy}>
          {busy ? "Подождите…" : register ? "Зарегистрироваться" : "Войти"}
        </button>
      </form>

      <p>
        <a className="button secondary" href="/api/auth/google">
          Войти через Google
        </a>
      </p>

      <button
        className="text-button"
        onClick={() => {
          setRegister((value) => !value);
          setError("");
        }}
      >
        {register ? "Уже есть аккаунт" : "Создать аккаунт"}
      </button>
    </section>
  );
}


export function PetConsultant() {
  const { user } = useContext(ShopContext);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function consult(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setAnswer("");
    try {
      const result = await api("/ai/consult", "POST", { question });
      setAnswer(result.answer);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel narrow">
      <h1>AI-консультант</h1>
      <p>Задайте вопрос о подборе товаров или уходе за питомцем.</p>
      {!user ? (
        <Link to="/login">Войдите для консультации</Link>
      ) : (
        <form onSubmit={consult}>
          <label>
            Ваш вопрос
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              minLength="5"
              maxLength="2000"
              required
              placeholder="Как выбрать корм для взрослой кошки?"
            />
          </label>
          <button disabled={busy}>
            {busy ? "Получаем ответ…" : "Спросить консультанта"}
          </button>
        </form>
      )}

      <Message error={error} />
      
      {busy && <p role="status">Hugging Face обрабатывает запрос…</p>}
      {answer && (
        <article className="ai-answer">
          <h2>Ответ</h2>
          <p>{answer}</p>
        </article>
      )}
    </section>
  );
}
