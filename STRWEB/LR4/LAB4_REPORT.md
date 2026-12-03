# Лабораторная работа № 4. React и Node.js

## 1. Общая информация

**Вариант 1 — «Зоомагазин».** Цель: перенести предметную область предыдущего сайта на React, Express и MongoDB; освоить компоненты, состояние, события, REST, аутентификацию и асинхронность.

Приложение «ЗооМаркет» содержит публичный каталог и инструменты работы с поставщиками. Реализованы отдельные модели заказа поставщику, фактической закупки и заказа покупателя. Используются обычный JavaScript, React 19, React Router 7, Vite 7, Express 5, Mongoose 8, MongoDB 8, Fetch API, XMLHttpRequest, setTimeout и Promise. CSS написан вручную.

### 1.1. Что изучено в LR3 и что перенесено

Изучены `LR3/apps/catalog/models.py`, `LR3/apps/suppliers/models.py`, `LR3/apps/orders/models.py`, шаблоны `store/base.html`, `store/products`, `store/suppliers`, `store/info/about.html`, `store/info/contacts.html`, CSS `static/css/base.css`, список JavaScript-файлов LR3 и данные SQLite в режиме только чтения. Найден связанный чат «Добавить JS для лабораторной № 3»; просмотренный контекст объясняет стили и события существующего Django-сайта.

Из SQLite прочитаны исходные 10 товаров SKU-001…SKU-010 и 5 поставщиков (БелЗооПоставка, ПитомецТрейд, ЗооМир, Лапки и Хвосты, КормПоставка). Их названия, категории и розничные цены сохранены в `server/demo-data.json`. Поля `base_price` → `price`, `ProductStock.quantity_on_hand` → `Product.stock`, связь `ProductSupplier` → `SupplierProduct`, строки `PurchaseItem` → отдельные `Purchase`. Пользовательские пароли и `.env` LR3 не переносились. React реализует самостоятельные регистрацию и сессии.

Перенесены как минимум четыре страницы: главная, каталог, детали товара, список поставщиков, о компании; адаптированы корзина и закупки. Бирюзовые цвета, светлые пастельные фоны, карточки с тенями и название сохранены. Из LR3 скопированы логотип, баннер и изображение-заглушка. У первых 10 товаров в SQLite поле image пустое, поэтому в новом каталоге используется `/images/placeholder.jpeg`. Замену добавляют в `client/public/images`, затем задают путь `/images/имя.jpeg` в форме товара. Предыдущий проект не запускается и не изменяется.

## 2. Запуск с нуля

1. Установить Node.js 22.12+ и npm, Docker Engine с Compose. Проверено на Node.js 26.13.1.
2. Перейти в каталог LR4. Не запускать команды из LR3.
3. Выполнить `npm ci`. Зависимости устанавливаются для двух npm workspaces.
4. Если `.env` ещё не существует, скопировать `.env.example` в `.env`. Заменить SESSION_SECRET случайной строкой от 32 символов. Локальный файл при разработке уже создан; его секрет не приведён в отчёте и не попадает в Git.
5. Запустить MongoDB и дождаться здоровья replica set:

```sh
docker compose -p zoomarket-lr4 up -d --wait
npm run seed
npm run server
```

6. В другом терминале из LR4 выполнить `npm run client`.
7. Открыть `http://localhost:5173`. Express работает на `http://localhost:3001`, API начинается с `/api`.
8. Войти как `roman` с паролем `Kioma220&`.

Vite перенаправляет `/api` на Express; cookie остаётся на домене сайта. CLIENT_URL должен совпадать с адресом браузера, поэтому для штатного запуска используйте **localhost**, а не 127.0.0.1. Порт MongoDB **27018**, он не совпадает с обычным 27017. Replica set `rs0` нужен для многодокументных транзакций: запись закупки/заказа и изменение склада выполняются вместе. `directConnection=true` позволяет локальному приложению работать с единственным опубликованным узлом. Healthcheck инициализирует replica set при первом старте; Docker volume сохраняет базу между запусками.

Остановка с сохранением данных: `docker compose -p zoomarket-lr4 stop`. Команды удаления тома или очистки коллекций не нужны. Seed проверяет наличие документов перед добавлением, использует фиксированные id примеров и не перезаписывает пользовательские документы. Повторный запуск не должен повторно изменять склад.

### 2.1. Переменные окружения

| Переменная | Назначение |
|---|---|
| PORT | Порт API, по умолчанию 3001 |
| MONGODB_URI | Подключение к своей БД replica set |
| SESSION_SECRET | Секрет подписи cookie, минимум 32 символа |
| CLIENT_URL | Разрешённый Origin и адрес возврата после Google |
| GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET | OAuth-приложение пользователя |
| GOOGLE_CALLBACK_URL | `http://localhost:5173/api/auth/google/callback` |
| HF_TOKEN | Серверный токен с разрешением Inference Providers |
| HF_MODEL | Идентификатор доступной chat-модели с провайдером |
| HF_API_URL | `https://router.huggingface.co/v1/chat/completions` |

После изменения `.env` перезапустить Express. На клиент переменные не передаются.

## 3. Структура проекта

```text
LR4/
  .env.example             образец без ключей
  .gitignore              секреты, node_modules и сборка
  package.json            workspaces и общие команды
  package-lock.json       зафиксированное дерево зависимостей
  docker-compose.yml      отдельная MongoDB с replica set
  README.md               краткий запуск
  PROJECT_STATUS.md       цель, решения и состояние
  LAB4_REPORT.md          этот отчёт
  server/
    package.json
    config.js             загрузка .env
    index.js              Express, сессии, подключение MongoDB
    models.js             восемь схем Mongoose
    auth.js               регистрация, вход, выход, Google
    routes.js             REST и специальные маршруты
    business.js           цены, остатки, расчёты и транзакции
    seed.js               безопасное повторное заполнение
    demo-data.json        данные из LR3
  client/
    package.json
    index.html
    vite.config.js        proxy /api
    public/images/        скопированные ресурсы LR3
    src/
      main.jsx            точка входа, навигация, маршруты
      api.js              Fetch API, цена BYN, datetime-local
      context.jsx         сессия, корзина, профиль, таймер
      components.jsx      карточки, даты, подбор, склад, поставщики
      Editor.jsx          формы пяти основных сущностей
      pages.jsx           основные страницы
      orders.jsx          XHR и Promise, корзина, история заказов
      styles.css          весь CSS
  tests/
    business.test.js       проверки расчётов и валидации
    api-check.js           сценарии на отдельной тестовой БД
```

## 4. Модели MongoDB

Все модели находятся в `server/models.js`. ObjectId с `ref` связывают документы. Общие `timestamps:true` автоматически создают `createdAt` и `updatedAt` как Date в UTC. `archived:Boolean=false` реализует мягкое удаление. Уникальные значения сохраняются и в архиве, повторное использование артикула запрещается.

| Модель | Поля и типы | Ограничения и связи |
|---|---|---|
| Product | name, sku, description, category, image: String; price, stock: Number; animal: String | обязательные строки, sku unique, price 0…1000000, stock целое 0…100000; animal enum из 4 видов; image только /images/... |
| Supplier | name, address, phone: String | name unique; required, trim, maxlength; телефон +375 (XX) XXX-XX-XX |
| SupplierProduct | supplier, product: ObjectId; purchasePrice: Number | ref Supplier/Product; составной unique; цена неотрицательная |
| Purchase | supplier, product: ObjectId; date: Date; quantity, purchasePrice: Number; sourceOrder: ObjectId? | целое количество 1…100000; фактическая цена-снимок; ref SupplierOrder для полученных заказов |
| PriceChange | supplier, product: ObjectId; previousPrice, newPrice: Number; effectiveAt: Date | уникальная дата для активной пары; required; новая цена неотрицательная |
| SupplierOrder | supplier, user: ObjectId; items: массив; total: Number; status: String | 1…5000 строк product/quantity/unitPrice; статусы Отправлен/Получен |
| Order | user: ObjectId; items: массив; subtotal, delivery, total: Number; address, checkoutKey, status: String | уникальный checkoutKey; адрес 5…400; статусы На сборке/Собран/Отменён |
| User | username, passwordHash, email, googleId: String | username unique 3…80; googleId sparse unique; passwordHash select:false |

В каждой строке items сохраняются ObjectId товара, целое количество и цена на момент заказа. Изменение текущей цены товара не изменяет заказ. Цена ограничена миллионом BYN; длина строк ограничена; Number.isFinite исключает бесконечность; Number.isInteger — дробные количества. Связанные сущности проверяются функциями `active` и `linkFor` на сервере. Mongoose дополнительно проверяет данные при save/create; обновления используют runValidators.

### 4.1. Три разных документа и склад

**SupplierOrder** — намерение заказать товар у поставщика. Статус «Отправлен» означает только сохранение в учебной базе; внешняя система поставщика не вызывается. Склад не меняется. При подтверждении получения создаются **Purchase** и увеличиваются остатки. Транзакция меняет статус заказа на «Получен», повторный приём возвращает 409.

**Purchase** — факт получения товара. Создание увеличивает склад; изменение отменяет старое количество и применяет новое; архивирование уменьшает склад. Если это даст отрицательный остаток, вся транзакция отменяется. Закупки из уже полученного заказа защищены от независимого редактирования и архивирования.

**Order** — заказ покупателя. После трёх этапов проверки создаётся со статусом «На сборке», его количество списывается со склада. Вторая отправка с тем же checkoutKey возвращает прежний заказ без нового списания. В интерфейсе повторная кнопка блокируется. Для нового оформления генерируется новый ключ.

### 4.2. Цены и их история

SupplierProduct.purchasePrice — базовая закупочная цена. `priceAt` выбирает последнее активное PriceChange с effectiveAt ≤ моменту операции. Будущее изменение не действует раньше срока. Новая фактическая Purchase получает эту цену в purchasePrice. Правка только количества сохраняет старую цену закупки. Изменение даты или пары требует расчёта цены на новый момент. Предыдущие цены в цепочке PriceChange пересчитываются `refreshPriceHistory` после изменения справочника; исторические закупки не пересчитываются. При наличии истории базовую цену связи менять нельзя — нужно зарегистрировать изменение цены.

## 5. Сервер Express и REST

`config.js` читает `.env` относительно проекта, поэтому команды работают из root и workspace. `index.js` включает JSON-parser с лимитом 2 MB, проверку Origin, express-session с MongoStore и passport.initialize. После mongoose.connect запускается listener. Парсер ограничивает тело крупных заказов; цены и итоговые суммы клиент не определяет.

В `routes.js` пять основных сущностей имеют одинаковые GET/POST/PUT/DELETE маршруты. Поля каждой сущности явно перечислены в fields; запрос не может произвольно задать archived, purchasePrice закупки или поля аутентификации. Разрешённые поля сортировки находятся в sorts; order допускает asc/desc. Поиск сравнивает строку с данными записи, включая раскрытые через populate названия товара и поставщика. Для небольшого учебного набора фильтрация списка выполняется в JavaScript на сервере.

Ошибки передаются в общий Express error middleware: 400 — валидация, 401 — нет сессии, 403 — чужой заказ/Origin, 404 — запись/маршрут отсутствует, 409 — конфликт/остаток/уникальность, 503 — не настроен HF, 502 — ошибка внешнего API. Внутренние ошибки и секреты не возвращаются браузеру.

| Метод | URL (префикс /api) | Действие | Доступ |
|---|---|---|---|
| GET | /products, /suppliers, /supplier-products, /purchases, /price-changes | Список, search/sort/order | Публично |
| GET | те же /:id | Отдельная запись | Публично |
| POST | те же коллекции | Создание | Вход |
| PUT | те же /:id | Изменение | Вход |
| DELETE | те же /:id | Архивирование, проверка связей | Вход |
| POST | /auth/register, /auth/login | Регистрация/вход | Публично |
| GET | /auth/me | Публичное представление текущего пользователя или null | Публично |
| POST | /auth/logout | Уничтожение текущей сессии | Текущая сессия |
| GET | /auth/google, /auth/google/callback | OAuth redirect/callback | Публично |
| GET | /supplier-orders | Список заказов поставщикам | Публично |
| POST | /supplier-orders | Отправка через XHR | Вход |
| POST | /supplier-orders/:id/receive | Приём и оприходование | Вход |
| POST | /orders/check-availability | Проверка корзины | Вход |
| POST | /orders/calculate-delivery | Расчёт актуальной стоимости | Вход |
| POST | /orders | Создание и списание | Вход |
| GET | /orders | Заказы пользователя | Только свои |
| GET | /orders/:id | Один заказ | Только владелец |
| POST | /ai/consult | Вопрос Hugging Face | Вход |

## 6. Аутентификация и авторизация

Регистрация проверяет логин 3…80 и пароль 8…72, хеширует bcrypt (cost 12) и создаёт User. Вход выбирает passwordHash только внутри сервера, сравнивает bcrypt.compare и вызывает signIn. signIn регенерирует сессию для защиты от фиксации, сохраняет userId в MongoStore; браузер получает только HttpOnly cookie. SameSite=lax подходит для возврата после OAuth. В production cookie Secure требует HTTPS. На reload Provider вызывает /auth/me. Выход уничтожает сессию и cookie. JSON пользователя содержит только _id и username. Hash и ключи не сериализуются в ответы.

`requireAuth` выполняется до защищённого контроллера, поэтому прямые запросы без cookie отклоняются. React скрывает формы и кнопки изменения, а публичные GET остаются доступны. На лабораторном сайте все вошедшие пользователи имеют одинаковые права управления, как требует задание; отдельных ролей администратора нет. Для личных заказов сервер фильтрует по userId и отдельно проверяет владельца при GET /orders/:id.

## 7. Выполнение отдельных требований

В следующих подразделах для каждого требования указаны результат, место, принцип, демонстрация и небольшой фрагмент фактического кода. Полные исходники остаются основным материалом для защиты.


### 7.1. Декларативный функциональный компонент

**Требование задания:** Объявить компонент через function.

**Что реализовано:** Создан PetProductMatcher.

**Где и как:** Функция получает каталог через props и возвращает JSX; React вызывает её при изменении состояния.

**Как посмотреть:** Каталог → «Подобрать товары для питомца».

**Фрагмент кода:**

`client/src/components.jsx:100`

```jsx
export function PetProductMatcher({ products = [] }) {
  const { pet, setPet } = useContext(ShopContext);
  const [category, setCategory] = useState("");
  const [show, setShow] = useState(false);
  function onPetProfile(event) {
    setPet(event.target.value);
    setShow(false);
```


### 7.2. Стрелочный функциональный компонент

**Требование задания:** Объявить компонент стрелочной функцией.

**Что реализовано:** Создан SupplierDashboard.

**Где и как:** Компонент отображает контакты, число товаров и цены; onSelect передаёт id поставщика родителю.

**Как посмотреть:** Поставщики → «Посмотреть товары».

**Фрагмент кода:**

`client/src/components.jsx:160`

```jsx
export const SupplierDashboard = ({
  suppliers = [],
  links = [],
  onSelect = () => {},
}) => (
  <div className="supplier-grid">
    {suppliers.map((supplier) => (
```


### 7.3. Классовый компонент

**Требование задания:** Показать React.Component.

**Что реализовано:** Создан полноценный InventoryManager.

**Где и как:** Класс наследует React.Component; метод render возвращает форму остатков каждого товара.

**Как посмотреть:** Закупки и склад → блок «Складские запасы».

**Фрагмент кода:**

`client/src/components.jsx:198`

```jsx
export class InventoryManager extends React.Component {
  state = { products: [], error: "", message: "", busy: false };
  componentDidMount() {
    this.loadProducts();
  }
  loadProducts = async () => {
    try {
```


### 7.4. Props и значения по умолчанию

**Требование задания:** Передавать данные и функции, задавать defaults.

**Что реализовано:** ProductCard, SupplierDashboard, PetProductMatcher принимают параметры.

**Где и как:** Параметр product содержит данные карточки; onAdd получает товар. Параметр onAdd по умолчанию — пустая функция; products=[] делает подбор безопасным без переданного списка.

**Как посмотреть:** Каталог → карточка → «В корзину»; исходник ProductCard.

**Фрагмент кода:**

`client/src/components.jsx:58`

```jsx
export function ProductCard({ product, onAdd = () => {} }) {
  const [hover, setHover] = useState(false);
  const { user } = useContext(ShopContext);
  function onRecommendation(value) {
    setHover(value);
  }
  return (
```


### 7.5. Вложенность компонентов

**Требование задания:** Использовать компонент внутри другого.

**Что реализовано:** Catalog включает подбор и карточки.

**Где и как:** Родитель хранит массив и передаёт каждому ProductCard один product и addToCart. Повторяемый интерфейс вынесен без отдельного хранилища.

**Как посмотреть:** Каталог, где над карточками находится подбор.

**Фрагмент кода:**

`client/src/pages.jsx:138`

```jsx
      <PetProductMatcher products={allProducts} />
      <div className="toolbar panel">
        <label className="search">
          Поиск
          <input
            type="search"
            value={search}
```


### 7.6. useState

**Требование задания:** Управлять состоянием функционального компонента.

**Что реализовано:** Поиск, сортировка, формы, ошибки хранятся в state.

**Где и как:** Изменение поискового поля вызывает setSearch; React перерисовывает компонент, эффект загружает отфильтрованный список.

**Как посмотреть:** Каталог → ввести SKU-001 в поиск.

**Фрагмент кода:**

`client/src/pages.jsx:82`

```jsx
export function Catalog() {
  const { user, addToCart } = useContext(ShopContext);
  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const [order, setOrder] = useState("asc");
```


### 7.7. this.state

**Требование задания:** Использовать состояние класса.

**Что реализовано:** InventoryManager хранит products/error/message/busy.

**Где и как:** Начальное состояние задано полем класса; render читает this.state и рисует список.

**Как посмотреть:** Закупки и склад → текущие остатки.

**Фрагмент кода:**

`client/src/components.jsx:199`

```jsx
  state = { products: [], error: "", message: "", busy: false };
  componentDidMount() {
    this.loadProducts();
  }
  loadProducts = async () => {
    try {
      this.setState({ products: await api("/products"), error: "" });
```


### 7.8. this.setState

**Требование задания:** Изменять состояние класса.

**Что реализовано:** Загрузка и сохранение остатков обновляют состояние.

**Где и как:** setState меняет products после API, а не изменяет DOM вручную; ошибки выводятся компонентом Message.

**Как посмотреть:** Изменить остаток → Сохранить → увидеть сообщение.

**Фрагмент кода:**

`client/src/components.jsx:203`

```jsx
  loadProducts = async () => {
    try {
      this.setState({ products: await api("/products"), error: "" });
    } catch (error) {
      this.setState({ error: error.message });
    }
  };
```


### 7.9. componentDidMount

**Требование задания:** Использовать жизненный цикл класса.

**Что реализовано:** После монтирования загружаются товары.

**Где и как:** Метод вызывается React после первого появления класса на странице и запускает loadProducts.

**Как посмотреть:** Открыть Закупки и склад; в Network увидеть GET products.

**Фрагмент кода:**

`client/src/components.jsx:200`

```jsx
  componentDidMount() {
    this.loadProducts();
  }
  loadProducts = async () => {
    try {
      this.setState({ products: await api("/products"), error: "" });
    } catch (error) {
```


### 7.10. useEffect

**Требование задания:** Выполнить загрузку и очистку эффекта.

**Что реализовано:** Контекст получает текущую сессию и очищает таймер.

**Где и как:** Эффект с [] выполняется при монтировании. Возвращаемая функция — очистка при размонтировании; данные пользователя приходят из API.

**Как посмотреть:** Войти → обновить страницу → логин сохраняется.

**Фрагмент кода:**

`client/src/context.jsx:12`

```jsx
  useEffect(() => {
    api("/auth/me")
      .then(setUser)
      .catch((error) => setAuthError(error.message))
      .finally(() => setReady(true));
    return () => clearTimeout(timer.current);
  }, []);
```


### 7.11. useContext

**Требование задания:** Использовать общий профиль питомца.

**Что реализовано:** PetProductMatcher получает pet и setPet из ShopContext.

**Где и как:** Provider хранит профиль; подбор фильтрует продукты по animal и category. useContext читает контекст без цепочки промежуточных props.

**Как посмотреть:** Каталог → раскрыть подбор → Кошки → Подобрать.

**Фрагмент кода:**

`client/src/components.jsx:101`

```jsx
  const { pet, setPet } = useContext(ShopContext);
  const [category, setCategory] = useState("");
  const [show, setShow] = useState(false);
  function onPetProfile(event) {
    setPet(event.target.value);
    setShow(false);
  }
```


### 7.12. Параметры обработчика событий

**Требование задания:** Передать id/товар в обработчик.

**Что реализовано:** Карточка вызывает onAdd(product), склад передаёт product._id.

**Где и как:** Стрелочная функция в JSX выполняется только по событию и передаёт событие формы и id нужного товара методу класса.

**Как посмотреть:** Склад → изменить одну запись; остальные остаются прежними.

**Фрагмент кода:**

`client/src/components.jsx:234`

```jsx
              onSubmit={(event) => this.onInventoryUpdate(event, product._id)}
            >
              <label>
                {product.name}
                <input
                  aria-label={"Остаток: " + product.name}
                  name="stock"
```


### 7.13. onClick

**Требование задания:** Реализовать событие нажатия.

**Что реализовано:** Кнопка добавляет выбранный товар в корзину.

**Где и как:** React передаёт управление onAdd при нажатии; товар выбирается через замыкание.

**Как посмотреть:** Каталог → В корзину.

**Фрагмент кода:**

`client/src/components.jsx:88`

```jsx
              onClick={() => onAdd(product)}
            >
              В корзину
            </button>
          )}
        </div>
        {hover && <small>Откройте карточку, чтобы узнать больше</small>}
```


### 7.14. onChange

**Требование задания:** Реализовать изменение поля.

**Что реализовано:** Подбор меняет профиль.

**Где и как:** Обработчик получает event.target.value, вызывает setPet и сбрасывает предыдущую выдачу.

**Как посмотреть:** Подбор → выбрать иной вид питомца.

**Фрагмент кода:**

`client/src/components.jsx:121`

```jsx
          <select value={pet} onChange={onPetProfile}>
            {["Собаки", "Кошки", "Птицы", "Грызуны"].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
```


### 7.15. onSubmit

**Требование задания:** Реализовать отправку формы.

**Что реализовано:** Форма склада вызывает onInventoryUpdate.

**Где и как:** Метод вызывает preventDefault, читает FormData, отправляет PUT и перезагружает список.

**Как посмотреть:** Склад → ввести остаток → нажать Сохранить или Enter.

**Фрагмент кода:**

`client/src/components.jsx:234`

```jsx
              onSubmit={(event) => this.onInventoryUpdate(event, product._id)}
            >
              <label>
                {product.name}
                <input
                  aria-label={"Остаток: " + product.name}
                  name="stock"
```


### 7.16. onMouseEnter

**Требование задания:** Реализовать вход курсора.

**Что реализовано:** Карточка выделяется и показывает подсказку.

**Где и как:** onRecommendation(true) изменяет hover в state; CSS использует класс highlighted.

**Как посмотреть:** Навести курсор на карточку.

**Фрагмент кода:**

`client/src/components.jsx:67`

```jsx
      onMouseEnter={() => onRecommendation(true)}
      onMouseLeave={() => onRecommendation(false)}
    >
      <Link to={"/products/" + product._id} className="product-image">
        <img src={product.image} alt={product.name} />
      </Link>
      <div className="product-content">
```


### 7.17. onMouseLeave

**Требование задания:** Реализовать уход курсора.

**Что реализовано:** Подсказка исчезает и выделение снимается.

**Где и как:** onRecommendation(false) возвращает карточку к исходному виду.

**Как посмотреть:** Увести курсор за карточку.

**Фрагмент кода:**

`client/src/components.jsx:68`

```jsx
      onMouseLeave={() => onRecommendation(false)}
    >
      <Link to={"/products/" + product._id} className="product-image">
        <img src={product.image} alt={product.name} />
      </Link>
      <div className="product-content">
        <small>
```


### 7.18. onFocus

**Требование задания:** Реализовать фокус поля.

**Что реализовано:** Форма показывает пояснение активного поля.

**Где и как:** В label передаётся понятное имя поля, обработчик записывает подсказку; CSS добавляет контрастный outline.

**Как посмотреть:** Добавить товар → Tab или щелчок по полю.

**Фрагмент кода:**

`client/src/Editor.jsx:81`

```jsx
  function onFieldFocus(label) {
    setHint("Введите: " + label.toLowerCase());
  }
  function onFieldBlur() {
    setHint("");
  }
  async function save(event) {
```


### 7.19. onBlur

**Требование задания:** Реализовать потерю фокуса.

**Что реализовано:** Подсказка очищается.

**Где и как:** onBlur вызывает setHint пустой строкой; состояние не изменяет введённое значение.

**Как посмотреть:** Перевести фокус с поля на кнопку.

**Фрагмент кода:**

`client/src/Editor.jsx:84`

```jsx
  function onFieldBlur() {
    setHint("");
  }
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
```


### 7.20. Flexbox

**Требование задания:** Использовать гибкую раскладку.

**Что реализовано:** Навигация, шапка, toolbar и actions построены на Flexbox.

**Где и как:** display:flex раскладывает связанные элементы в ряд с gap и разрешает перенос.

**Как посмотреть:** Изменить ширину окна; ссылки и кнопки переносятся.

**Фрагмент кода:**

`client/src/styles.css:182`

```css
.account,
nav,
.toolbar,
.page-heading,
.card-actions,
.actions {
  display: flex;
```


### 7.21. CSS Grid

**Требование задания:** Использовать Grid для каталога.

**Что реализовано:** Каталог — сетка из трёх колонок.

**Где и как:** repeat(3,minmax(0,1fr)) делит ширину поровну; media queries меняют количество колонок.

**Как посмотреть:** Каталог на широком экране и телефоне.

**Фрагмент кода:**

`client/src/styles.css:284`

```css
.catalog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.4rem;
}
.product-card {
  height: 100%;
```


### 7.22. CSS transitions

**Требование задания:** Добавить плавные переходы.

**Что реализовано:** Кнопки и карточки плавно меняют оформление.

**Где и как:** Переход применяется к изменившимся CSS-свойствам без таймера JavaScript.

**Как посмотреть:** Навести курсор на карточку и кнопку.

**Фрагмент кода:**

`client/src/styles.css:51`

```css
  transition:
    background 0.18s,
    transform 0.18s;
}
button:hover,
.button:hover {
  background: var(--deep);
```


### 7.23. CSS animations

**Требование задания:** Использовать @keyframes.

**Что реализовано:** Уведомление появляется с анимацией notice-in.

**Где и как:** Кадры задают начальные opacity/bottom и конечное положение. Таймер скрытия независимо управляет наличием компонента.

**Как посмотреть:** Добавить товар в корзину.

**Фрагмент кода:**

`client/src/styles.css:517`

```css
@keyframes notice-in {
  from {
    opacity: 0;
    bottom: 0.5rem;
  }
  to {
    opacity: 1;
```


### 7.24. Псевдокласс :hover

**Требование задания:** Оформить наведение.

**Что реализовано:** Кнопки и ссылки меняют цвет.

**Где и как:** Псевдокласс активен, пока указатель над элементом.

**Как посмотреть:** Навести мышь на кнопку.

**Фрагмент кода:**

`client/src/styles.css:55`

```css
button:hover,
.button:hover {
  background: var(--deep);
  color: #fff;
}
button:active,
.button:active {
```


### 7.25. Псевдокласс :focus

**Требование задания:** Оформить клавиатурный фокус.

**Что реализовано:** Поля, ссылки и кнопки получают outline.

**Где и как:** Обводка не сдвигает раскладку и делает активный элемент видимым.

**Как посмотреть:** Перемещаться Tab по форме.

**Фрагмент кода:**

`client/src/styles.css:100`

```css
input:focus,
select:focus,
textarea:focus,
a:focus,
button:focus {
  outline: 3px solid #e4ad55;
  outline-offset: 3px;
```


### 7.26. Псевдокласс :active

**Требование задания:** Оформить момент нажатия.

**Что реализовано:** Кнопка немного сдвигается.

**Где и как:** transform translateY применяется пока кнопка нажата.

**Как посмотреть:** Нажать и удерживать кнопку мышью.

**Фрагмент кода:**

`client/src/styles.css:60`

```css
button:active,
.button:active {
  transform: translateY(2px);
}
button:disabled,
fieldset:disabled button {
  opacity: 0.55;
```


### 7.27. Адаптивность

**Требование задания:** Поддержать мобильную ширину.

**Что реализовано:** На 900 и 600px меняются сетки и шапка.

**Где и как:** Каталог становится одноколоночным; формы и hero также; широкая таблица имеет собственную прокрутку.

**Как посмотреть:** DevTools → ширина 390px.

**Фрагмент кода:**

`client/src/styles.css:546`

```css
@media (max-width: 600px) {
  main {
    padding: 1.2rem 0.8rem;
  }
  .header-top,
  nav,
  footer {
```


### 7.28. CSS-переменные

**Требование задания:** Вынести повторяющиеся значения.

**Что реализовано:** Основные цвета, радиус и тень заданы в :root.

**Где и как:** Стили читают var(--sea), var(--surface), var(--radius); цвета соответствуют LR3.

**Как посмотреть:** Открыть CSS и изменить --sea в DevTools.

**Фрагмент кода:**

`client/src/styles.css:1`

```css
:root {
  --sea: #0d7377;
  --deep: #065a5e;
  --foam: #e8f6f5;
  --sand: #f7f3e9;
  --coral: #e07a5f;
  --ink: #1a2b2c;
```


### 7.29. Семантические CSS-классы

**Требование задания:** Использовать понятные названия.

**Что реализовано:** product-card, catalog-grid, supplier-grid, cart-row.

**Где и как:** Имя обозначает назначение элемента; CSS не требует готового фреймворка.

**Как посмотреть:** Inspect на карточке товара.

**Фрагмент кода:**

`client/src/styles.css:289`

```css
.product-card {
  height: 100%;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  overflow: hidden;
```


### 7.30. Даты и часовой пояс

**Требование задания:** Показать местные даты, UTC и timezone.

**Что реализовано:** Clock, DateValue, RecordDates переиспользуются во всём сайте.

**Где и как:** Date.toLocaleString форматирует местное время; toISOString выдаёт UTC. Clock читает Intl timezone. datetime-local переводится в ISO перед отправкой.

**Как посмотреть:** Подвал и даты в карточке товара/закупке.

**Фрагмент кода:**

`client/src/components.jsx:5`

```jsx
export function DateValue({ value }) {
  if (!value) return null;
  const date = new Date(value);
  return (
    <span className="date">
      <time dateTime={date.toISOString()}>{date.toLocaleString("ru-BY")}</time>
      <small>
```


### 7.31. Клиентская валидация

**Требование задания:** Проверять формы до отправки.

**Что реализовано:** required, min/max/step, длины и pattern.

**Где и как:** HTML-ограничения проверяет браузер; числовые значения превращаются в Number, даты — ISO. Сервер повторяет проверки независимо.

**Как посмотреть:** Попытаться сохранить товар без названия или с ценой -1.

**Фрагмент кода:**

`client/src/Editor.jsx:159`

```jsx
                  min={
                    type === "integer"
                      ? name === "stock"
                        ? 0
                        : 1
                      : type === "number"
                        ? 0
```


### 7.32. Серверная валидация

**Требование задания:** Не доверять клиенту.

**Что реализовано:** Mongoose и business проверяют типы, диапазоны, связи и наличие.

**Где и как:** Повторные строки одного товара суммируются; нецелое/отрицательное количество и неверный ObjectId отклоняются до списания.

**Как посмотреть:** Отправить в API количество 1.5 или цену -1; получить 400.

**Фрагмент кода:**

`server/business.js:72`

```javascript
export function normalizeItems(items) {
  if (!Array.isArray(items) || !items.length || items.length > 5000)
    fail("Добавьте от 1 до 5000 позиций");
  const grouped = new Map();
  for (const item of items) {
    if (
      !mongoose.isValidObjectId(item.product) ||
```


### 7.33. Защита API

**Требование задания:** Отклонять изменения без сессии.

**Что реализовано:** Маршруты изменения используют requireAuth.

**Где и как:** Проверка происходит до контроллера и транзакции; скрытие кнопок React — только удобство интерфейса.

**Как посмотреть:** Выйти; прямой POST /api/products возвращает 401.

**Фрагмент кода:**

`server/auth.js:10`

```javascript
export function requireAuth(req, res, next) {
  if (!req.session.userId)
    return res.status(401).json({ message: "Войдите в аккаунт" });
  next();
}
async function signIn(req, id) {
  await new Promise((resolve, reject) =>
```


### 7.34. CRUD и архивирование

**Требование задания:** Создание, чтение, изменение, удаление основных сущностей.

**Что реализовано:** Пять сущностей обслуживаются routes и Editor.

**Где и как:** DELETE помечает archived=true; используемые записи защищены; закупка меняет склад в одной транзакции.

**Как посмотреть:** Создать свободный товар → изменить → В архив.

**Фрагмент кода:**

`server/routes.js:244`

```javascript
  api.delete(`/${kind}/:id`, requireAuth, async (req, res) => {
    await transaction(async (session) => {
      const row = await active(Model, req.params.id, session);
      if (row.sourceOrder) fail("Закупка связана с полученным заказом", 409);
      await cannotArchive(kind, row, session);
      if (kind === "purchases")
        await changeStock(row.product, -row.quantity, session);
```


### 7.35. Поиск и сортировка

**Требование задания:** Искать и сортировать на сервере.

**Что реализовано:** Параметры search/sort/order ограничены списками.

**Где и как:** Недопустимый sort или order отклоняется. Поиск включает текст раскрытых ссылок.

**Как посмотреть:** Каталог → корм → Цена → По убыванию.

**Фрагмент кода:**

`server/routes.js:62`

```javascript
function listQuery(req, allowed) {
  const sort = req.query.sort || allowed[0];
  const order = req.query.order || "asc";
  if (!allowed.includes(sort) || !["asc", "desc"].includes(order))
    fail("Недопустимая сортировка");
  if (
    req.query.search !== undefined &&
```


### 7.36. Не менее десяти товаров и повторный seed

**Требование задания:** Добавить исходные данные без очистки БД.

**Что реализовано:** Перенесены 10 товаров и пять поставщиков.

**Где и как:** Данные читаются из JSON; addMissing сначала ищет документ, затем создаёт только отсутствующий; фиксированные id примеров предотвращают дубли.

**Как посмотреть:** Запустить seed дважды и сравнить количество документов/остатки.

**Фрагмент кода:**

`server/seed.js:16`

```javascript
const demo = JSON.parse(
  await readFile(new URL("./demo-data.json", import.meta.url)),
);
await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
// Не перезаписываем существующие документы. Seed никогда не очищает коллекции.
async function addMissing(Model, query, data) {
  const existing = await Model.findOne(query);
```


### 7.37. Связь многие ко многим

**Требование задания:** Один товар должен поставляться несколькими поставщиками.

**Что реализовано:** SupplierProduct с составным индексом.

**Где и как:** Одна пара уникальна; один product может повторяться в парах с разными supplier.

**Как посмотреть:** Товары поставщиков → найти SKU-001 у двух поставщиков.

**Фрагмент кода:**

`server/models.js:81`

```javascript
SupplierProduct.schema.index({ supplier: 1, product: 1 }, { unique: true });
export const Purchase = model("Purchase", {
  supplier: ref("Supplier"),
  product: ref("Product"),
  date,
  quantity,
  purchasePrice: money,
```


### 7.38. Закупки и изменение склада

**Требование задания:** Хранить факт закупки, количество, дату и цену.

**Что реализовано:** Purchase создаётся в транзакции.

**Где и как:** Изменение stock и создание Purchase либо фиксируются вместе, либо откатываются. Архив закупки обращает движение.

**Как посмотреть:** Создать закупку на 2 шт.; сравнить склад до/после.

**Фрагмент кода:**

`server/routes.js:86`

```javascript
  if (kind === "purchases") {
    data.date = validDate(data.date);
    if (data.date > new Date()) fail("Закупка не может быть в будущем");
    if (
      !Number.isInteger(data.quantity) ||
      data.quantity < 1 ||
      data.quantity > 100000
```


### 7.39. Будущие изменения цены

**Требование задания:** Применять цену начиная с даты.

**Что реализовано:** priceAt выбирает последнее вступившее изменение.

**Где и как:** Условие $lte исключает будущие записи. При отсутствии подходящей записи используется baseline SupplierProduct.

**Как посмотреть:** Создать цену на 2099 год; сегодняшняя закупка остаётся по текущей цене.

**Фрагмент кода:**

`server/business.js:39`

```javascript
export async function priceAt(
  supplier,
  product,
  date,
  session = null,
  exclude = null,
) {
```


### 7.40. Историческая цена

**Требование задания:** Не пересчитывать совершённые закупки.

**Что реализовано:** Purchase.purchasePrice сохраняется как снимок.

**Где и как:** При правке одного количества сохранённая цена остаётся; цены справочника влияют только на новые расчёты.

**Как посмотреть:** Сохранить закупку → изменить цену → открыть старую закупку.

**Фрагмент кода:**

`server/routes.js:232`

```javascript
          data.purchasePrice = row.purchasePrice;
      }
      Object.assign(row, data);
      await row.save({ session });
      if (kind === "price-changes") {
        await refreshPriceHistory(oldPair.supplier, oldPair.product, session);
        await refreshPriceHistory(data.supplier, data.product, session);
```

## 8. Пять дополнительных заданий

### 8.1. Google OAuth 2.0

**Требование:** вход через Google с такими же правами, как у локального пользователя.

**Реализация:** `server/auth.js`: GoogleStrategy, auth.get('/google'), auth.get('/google/callback'), signIn. Кнопка — `Login` в `client/src/pages.jsx`. Passport перенаправляет браузер на Google, callback получает проверенный profile, ищет User по googleId, при отсутствии создаёт его и устанавливает обычную сессию магазина. Автоматического объединения с локальным аккаунтом по email нет. `state:true` связывает OAuth-ответ с исходной сессией и защищает поток от подмены. Токены Google не возвращаются React и не сохраняются как пароль.

**Настройка:**

1. Открыть Google Cloud Console, выбрать/создать проект.
2. В Google Auth Platform (либо APIs & Services → OAuth consent screen) настроить экран согласия, название приложения, контакт и аудиторию. В режиме Testing добавить собственный Google-аккаунт как test user.
3. В Credentials создать OAuth Client ID типа **Web application**.
4. Указать JavaScript origin `http://localhost:5173`, redirect URI **точно** `http://localhost:5173/api/auth/google/callback`.
5. В LR4/.env заполнить GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET и GOOGLE_CALLBACK_URL, оставить CLIENT_URL=http://localhost:5173.
6. Перезапустить Express. Войти через кнопку, выбрать Google-аккаунт, подтвердить разрешения. После callback открывается каталог, /auth/me возвращает нового пользователя. Проверить корзину и выход.

**Фактическая проверка:** успешный внешний вход требует собственных OAuth-ключей и аккаунта; они не предоставлены. Отдельно проверяется честное сообщение при ненастроенном Google. Успешная авторизация не имитируется.

Официальное описание стратегии: [Passport Google OAuth 2.0](https://www.passportjs.org/packages/passport-google-oauth20/). Конфигурация следует clientID/clientSecret/callbackURL и callback verify из этой документации.

### 8.2. Hugging Face Inference Providers

**Требование:** настоящий AI-консультант через Express с секретом на сервере.

**Реализация:** `PetConsultant` (`client/src/pages.jsx`) отправляет вопрос через api('/ai/consult','POST',{question}). `server/routes.js` проверяет сессию и длину вопроса 5…2000; Fetch сервера делает POST к HF_API_URL с Bearer HF_TOKEN, HF_MODEL, массивом messages и max_tokens=400. Полученный choices[0].message.content возвращается как answer. React показывает загрузку, ответ или понятную ошибку. Тайм-аут 45 секунд, при ошибке сети/провайдера используется 502; без токена — 503.

```text
Поле вопроса React → POST /api/ai/consult → Express
  → HTTPS Hugging Face Router → choices[0].message.content
  → JSON {answer} → React PetConsultant
```

**Настройка:** зарегистрироваться на Hugging Face; Settings → Access Tokens → создать fine-grained token с разрешением вызовов Inference Providers. В https://huggingface.co/playground выбрать доступную chat-модель и провайдера, проверить условия доступа и лимиты собственного аккаунта. Записать токен в HF_TOKEN, полное имя модели в HF_MODEL. В образце используется модель из официального примера на момент разработки: reflection/Beam-1.0-501B-A23B:baseten. Доступность модели и стоимость определяются провайдером и аккаунтом; при необходимости заменить HF_MODEL на выбранную в Playground. Не включать платный вызов без собственного согласия. HF_API_URL=https://router.huggingface.co/v1/chat/completions. Перезапустить API.

**Проверка на сайте:** войти → AI-консультант → «Как выбрать корм для взрослой кошки?» → «Спросить консультанта» → дождаться реального текста. При неверном токене/модели появится HTTP-ошибка провайдера, а не заготовленный ответ.

**Фактическая проверка:** проверяются защита маршрута и ошибка 503 без HF_TOKEN. Успешный внешний ответ без пользовательского токена не проверен.

Перед реализацией прочитана [официальная документация Hugging Face Chat Completion](https://huggingface.co/docs/inference-providers/tasks/chat-completion). Она описывает поддерживаемый Router и chat completion messages. OpenAI SDK не устанавливался: используется стандартный серверный Fetch.

### 8.3. XMLHttpRequest

**Требование:** реальная отправка заказа поставщику с прогрессом загружаемых байтов.

**Где:** `SupplierOrders.send` в `client/src/orders.jsx`; POST /api/supplier-orders в `server/routes.js`, модель SupplierOrder. Форма позволяет выбрать поставщика, добавить отдельные позиции или все его товары, указать количество и увидеть сумму. Повторные строки сохраняются как реальные позиции заказа, их суммарное количество валидируется.

**Принцип:** XMLHttpRequest — браузерный объект для HTTP-запросов. Здесь он выбран из-за события загрузки upload.onprogress, которого обычный Fetch не предоставляет в таком же простом виде. Обычные CRUD-запросы используют Fetch.

Фактический код отправки:

```jsx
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
```

`new XMLHttpRequest()` создаёт запрос. `open('POST', '/api/supplier-orders')` задаёт метод и адрес, ещё не отправляя данные. `setRequestHeader` сообщает JSON-формат. `withCredentials=true` разрешает cookie сессии. `send(JSON.stringify({supplier,items}))` сериализует и отправляет реальные позиции.

`xhr.upload.onprogress` вызывается браузером при передаче тела. event.loaded — отправленные байты, event.total — общий объём; lengthComputable сообщает, известен ли общий размер. Только при lengthComputable рассчитывается `Math.round(loaded/total*100)` и вызывается setProgress. `<progress value={progress} max=100>` перерисовывается React. Счётчик не увеличивается setInterval и не получает искусственных задержек.

100% означает лишь, что тело отправлено. Поэтому upload.onload показывает **ожидание ответа сервера**. `xhr.onload` вызывается по получении HTTP-ответа; он проверяет xhr.status, разбирает JSON, только для 2xx сообщает сохранённый id. xhr.onerror обрабатывает сетевой сбой, ontimeout — превышение 60 секунд, onabort — отмену. После тайм-аута предлагается проверить список перед повтором, потому что сервер мог успеть сохранить документ.

Сервер проверяет сессию, пару supplier/product, количество, заново берёт закупочные цены, считает total, создаёт SupplierOrder со статусом «Отправлен» в MongoDB и возвращает 201. Склад не растёт, пока не нажата кнопка подтверждения получения.

**Демонстрация:** /supplier-orders → БелЗооПоставка → «Добавить все товары поставщика» → заполнить/убрать начальную пустую строку → при необходимости несколько раз добавить весь ассортимент → Отправить. В DevTools → Network отфильтровать supplier-orders; тип запроса должен быть xhr. Для видимого прогресса включить ограничение upload скорости в Network throttling и сформировать несколько десятков/сотен реальных позиций. Максимум 5000 строк, размер JSON ограничен 2 MB. Повторные товарные строки допустимы, суммарное количество одного товара не более 100000. Небольшой заказ может мгновенно перейти к 100%; это нормальная работа без фальшивого прогресса. Серверное сохранение и последующий приём подтверждаются отдельно.

**Фактический результат тестирования:** серверный сценарий входит в API-проверки; визуальная проверка отправки и итогового прогресса описана в разделе результатов. Медленную передачу большого заказа следует демонстрировать с throttling, а не таймером.

### 8.4. setTimeout: уведомление корзины

**Требование:** автоматически скрывать уведомление через 3000 мс, перезапускать при повторном добавлении и очищать таймер при удалении компонента.

**Где:** `ShopProvider.addToCart` в `client/src/context.jsx`, CSS `.toast` и `@keyframes notice-in`.

```jsx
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
```

setNotice показывает уведомление через state. timer — useRef с идентификатором таймера, он сохраняется между перерисовками без лишнего render. clearTimeout отменяет старый запланированный callback. setTimeout получает функцию `() => setNotice('')` и задержку 3000 миллисекунд, то есть 3 секунды. По истечении времени callback меняет state, React убирает toast. Это минимальная задержка планирования: при занятом event loop вызов может произойти позже. Повторное добавление начинает новые три секунды. Эффект Provider возвращает `clearTimeout(timer.current)`, поэтому после размонтирования callback не обновляет удалённый компонент; выход также очищает уведомление.

**Демонстрация:** войти → каталог → В корзину → увидеть toast и дождаться исчезновения. Нажать ещё раз до исчезновения, убедиться, что отсчёт начинается заново. Перейти в корзину, проверить количества. При ошибке заказа корзина остаётся; очищается только после успеха.

**Фактический результат:** визуальное появление/исчезновение проверяется через браузер; длительность в исходнике ровно 3000, повторный запуск и очистка представлены явно. Сторонней библиотеки уведомлений нет.

### 8.5. Promise: оформление покупательского заказа

**Требование:** три последовательных запроса, видимая цепочка then/catch/finally.

**Где:** `checkAvailability`, `calculateDelivery`, `createOrder`, `Cart.checkout` в `client/src/orders.jsx`; маршруты orders в `server/routes.js`, `cartQuote` в `business.js`.

Promise представляет будущий результат. Состояния: pending (ожидание), fulfilled (успех), rejected (ошибка). Fetch возвращает Promise ответа; api проверяет response.ok и выбрасывает Error при неуспехе. Вызов async-функции api также возвращает Promise, поэтому дополнительный new Promise вокруг Fetch не нужен.

Полная фактическая цепочка:

```jsx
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
```

Первый then получает quote проверки наличия и **возвращает** calculateDelivery(quote). Возврат Promise заставляет следующую then ждать ответа доставки. Следующий then сохраняет рассчитанные суммы и возвращает createOrder. Последняя then обрабатывает созданный документ, очищает корзину и обновляет ключ оформления. Любое исключение пропускает оставшиеся then и попадает в catch; finally снимает busy при успехе и при ошибке. Если не вернуть Promise из then, цепочка продолжится без ожидания и потеряет результат этапа. async/await — другой синтаксис последовательной работы с Promise; здесь then выбран специально для демонстрации.

| Этап | Клиентская функция | POST-маршрут | Запрос | Ответ и действия | Ошибки |
|---|---|---|---|---|---|
| Наличие | checkAvailability | /api/orders/check-availability | items: product, quantity | актуальные items с unitPrice, subtotal, delivery, total; проверка active/stock | 400 неверные данные, 404 нет товара, 409 недостаток |
| Доставка | calculateDelivery | /api/orders/calculate-delivery | items из quote | сервер снова получает цены и остатки; до 100 доставка 10, от 100 — 0 | аналогично; сетевой сбой прерывает цепочку |
| На сборку | createOrder | /api/orders | items, address, checkoutKey | повторная проверка, транзакция создания Order и списания; 201, id, status, суммы | 400 адрес, 409 остаток/конфликт, ошибка БД — откат |

Сервер не принимает subtotal/delivery/total за достоверные. Проверка на первом этапе не резервирует запас: перед сохранением он проверяется ещё раз. При гонке транзакция с условным изменением stock не допускает отрицательного значения и частичного оформления. Уникальный checkoutKey предотвращает повторный документ для того же оформления; повтор завершённого запроса возвращает прежний результат.

```text
Корзина → Проверка наличия → Расчёт доставки → Создание заказа → «На сборке»
             ошибка ↓           ошибка ↓          ошибка ↓
                        catch → сообщение; корзина сохранена
                                      finally → кнопка доступна
```

**Успех:** добавить SKU-009 (12.90 BYN), /cart → количество 1 → адрес «Минск, ул. Тестовая, 1» → Оформить. Ожидаемые товары 12.90, доставка 10, итого 22.90 BYN; остаток уменьшается на 1, заказ появляется в «Мои заказы» со статусом «На сборке».

**Ошибка:** добавить тот же товар и указать 100000 шт. (больше запаса) → Оформить. Должна появиться ошибка недостатка; в Network только check-availability, без calculate-delivery и создания Order; корзина остаётся. Для ошибки второго/третьего этапа можно заблокировать соответствующий URL в DevTools Request blocking; цепочка завершится catch без очистки корзины. Изменять данные сервера на фиктивный успех не нужно.

**Фактический результат:** API-проверки проверяют все три маршрута, повторную отправку с тем же ключом и откат при нехватке/ошибке адреса. Браузерный сценарий подтверждает выполнение реальной цепочки UI.

## 9. Таблица обработчиков событий

| Событие | Обработчик | Компонент | Файл | Параметры | Назначение | Проверка |
|---|---|---|---|---|---|---|
| onClick | onProductMatch | PetProductMatcher | client/src/components.jsx | нет | Применить подбор | Выбрать питомца, нажать Подобрать |
| onChange | onPetProfile | PetProductMatcher | client/src/components.jsx | event | Сменить вид питомца | Сменить select |
| onSubmit | onInventoryUpdate | InventoryManager (класс) | client/src/components.jsx | event, id | PUT остатка | Ввести число, сохранить |
| onMouseEnter | onRecommendation(true) | ProductCard | client/src/components.jsx | Boolean | Подсказка/выделение | Навести курсор |
| onMouseLeave | onRecommendation(false) | ProductCard | client/src/components.jsx | Boolean | Снять выделение | Увести курсор |
| onFocus | onFieldFocus | Editor | client/src/Editor.jsx | label | Пояснение поля | Фокус на поле |
| onBlur | onFieldBlur | Editor | client/src/Editor.jsx | нет | Убрать пояснение | Перевести фокус |
| onClick | onSelect | SupplierDashboard | client/src/components.jsx | supplier._id | Открыть товары поставщика | Посмотреть товары |

Итого не менее семи разных типов событий; есть функциональные и классовый обработчики, а также передача дополнительных параметров.

## 10. Последовательность защиты

1. Открыть / без входа: главная в стиле LR3. Перейти в /about, показать четвёртую перенесённую страницу.
2. /catalog: 10 товаров; поиск «корм» или SKU-009; сортировка «Цена / По убыванию». Обратить внимание на отсутствие кнопок изменения до входа.
3. Открыть товар: изображение-заглушка, артикул, описание, цена BYN, категория, наличие, два поставщика, createdAt и updatedAt в двух поясах.
4. /login: регистрация нового пользователя (логин не менее 3, пароль 8…72); выйти; войти roman/Kioma220&; перезагрузить страницу и показать сохранённую сессию.
5. /catalog: добавить новый товар с уникальным артикулом; показать required/min и подсказки Focus/Blur; изменить запись; переместить свободный товар в архив. Используемый товар не архивировать — показать отказ связи.
6. /suppliers: контакты и количество товаров в SupplierDashboard; поиск, сортировка, Посмотреть товары. /supplier-products: один товар у двух поставщиков; создание и изменение свободной связи.
7. /purchases: создать закупку сегодня на 2 шт. для пары БелЗооПоставка/SKU-009. Цена определяется сервером. Показать изменение склада, правку количества, затем архив закупки и обратное изменение остатка.
8. /price-changes: создать цену для той же пары на 2099 год. Совершить сегодняшнюю закупку — цена прежняя. Изменить дату цены на прошедшую; новая закупка по новой цене, прежняя сохраняет снимок. В отдельной карточке показать действующие и будущие изменения.
9. Показать код PetProductMatcher (function/useContext), SupplierDashboard (arrow/props), InventoryManager (class/state/setState/componentDidMount), Provider (useEffect/useState). Продемонстрировать семь событий из таблицы.
10. Показать timezone в подвале, местное время и UTC у записей. Ввод datetime-local трактуется как местный момент и переводится в ISO.
11. Выйти: публичные GET работают. В терминале/DevTools вызвать POST без cookie — 401. Войти обратно, отправить отрицательную цену напрямую — 400. Проверить сортировку с недопустимым полем — 400.
12. Изменить ширину на 390px. Показать Grid каталога, Flex навигации, CSS transitions карточки, focus Tab и active кнопки; toast показывает animation.
13. При настроенном Google выйти → Войти через Google → callback → каталог. Без ключей показать сообщение конфигурации и объяснить ограничение проверки.
14. Войти → /consultant → «Как выбрать корм для взрослой кошки?» → отправить. С ключом — реальный ответ; без него — понятное сообщение HF_TOKEN.
15. /supplier-orders: БелЗооПоставка → добавить все товары → убрать пустую строку → добавить ещё ассортимент для крупного заказа. DevTools throttling upload → Отправить → реальный прогресс → ожидание сервера → id и статус. Склад пока прежний. Подтвердить получение, проверить Purchase и склад; второй приём запрещён.
16. /catalog: В корзину → toast исчезает через 3 секунды. Повторить добавление через секунду: таймер продлён. Перейти /cart и показать изменение количества/удаление позиции.
17. Успешный Promise: SKU-009, количество 1, адрес «Минск, ул. Тестовая, 1» → Оформить → три запроса в Network → итог, номер, «На сборке», очищенная корзина.
18. Ошибка Promise: количество 100000 → Оформить → ошибка наличия, последующие запросы не выполняются, корзина сохранена.
19. /cart → Мои заказы: сохранённый заказ и даты. /purchases → Обновить склад: остаток уменьшился. В другом аккаунте чужой заказ недоступен.

## 11. Проверки и фактические ограничения

Результаты финального запуска перечислены ниже после завершения проверки. Исходники тестов: `tests/business.test.js` и `tests/api-check.js`. API-тесты используют отдельную БД zoomarket_lr4_test и сервер на 3002, не очищают данные. Команды приведены в README.md. Запуск против основной БД не рекомендуется, потому что тесты создают документы.

Успешные Google OAuth и Hugging Face требуют личных ключей. Без них можно проверить защиту и сообщения конфигурации, но нельзя утверждать успешную внешнюю интеграцию. Индикатор XHR основан на реальных байтах, на локальном небольшом JSON он может сразу показать 100%. Исходные товары не имели фотографий; применяется ресурс placeholder из LR3, а не выдуманные снимки.

### 11.1. Фактические результаты от 02.12.2026

- **Сборка React:** `npm run build` завершилась успешно; 41 модуль, собраны HTML/CSS/JS. Vite выводит предупреждение о директиве `use client` внутри React Router, сборку оно не прерывает.
- **JavaScript сервера:** `node --check` прошёл для всех server/*.js.
- **Логика и модели:** `npm test` — 4 теста, 4 успешных, ошибок нет: порог доставки, округление, агрегация повторных товаров, неправильные количества/даты/id, модельные ограничения цены/остатка/телефона.
- **API:** финальный `npm run test:api` — 20 успешных сценариев. Отдельная база zoomarket_lr4_test. Проверены публичный каталог ≥10, защита POST/PUT/DELETE пяти сущностей, защита AI/заказов, регистрация, сессия, CRUD товаров, поиск/сортировка, два поставщика товара, будущая и вступившая цена, исторический снимок, движение склада при правке/архиве, запрет архивирования связанного товара, получение заказа ровно один раз, три этапа заказа, повтор checkoutKey, недостаток товара, откат при неверном адресе, выход/неверный пароль/вход, изоляция чужих заказов, архив свободной записи, конкурентные заказы, CRUD поставщика.
- **Конкурентное списание:** два одновременных заказа по 4 шт. при запасе 5 дали статусы 201 и 409, итоговый stock=1.
- **Чистый seed:** в отдельной базе zoomarket_lr4_seed_check получены 10 товаров, 5 поставщиков, 20 связей, по 2 закупки, изменения цены, заказа поставщику и покупательского заказа; суммы SupplierOrder совпали с суммой строк.
- **Повторный seed:** сравнение всех документов основной базы до и после повторного запуска подтвердило полное совпадение, включая даты и остатки. При первом запуске созданные мной демонстрационные итоги поставщику исправлены на сумму уже округлённых строк; окончательный seed считает их корректно.
- **Google без ключей:** GET /api/auth/google возвращает 302 на /login?error=google-config. JSON-массив вместо объекта в auth/login отклоняется с 400.
- **Браузер:** публичные 10 товаров, поиск SKU-009 с одним результатом, детали с двумя поставщиками и датами, вход student, сохранение сессии после reload, кнопки управления после входа, добавление товара и исчезновение toast проверены.
- **Promise в браузере:** SKU-009, 1 шт., адрес «Минск, ул. Тестовая, 1»: создан заказ «На сборке», товары 12.90 + доставка 10 = 22.90 BYN, корзина очищена, остаток уменьшен с 30 до 29. При 100000 шт. показано «Недостаточно… Доступно 29», оформление остановлено, товар остался в корзине. После проверки тестовая позиция убрана из корзины; созданный заказ сохранён.
- **XHR в браузере:** заказ БелЗооПоставке на 11 реальных строк сохранён со статусом «Отправлен», итог 247.45 BYN; progress достиг 100%, получено подтверждение сохранения. Искусственных байтов и таймерного прогресса нет. Длительная передача с throttling не измерялась; инструкция для её демонстрации дана в разделе 8.3.
- **AI в браузере:** вопрос отправлен в Express; без HF_TOKEN показано понятное требование настройки.
- **Адаптивность:** проверена ширина 390px: одна колонка каталога, scrollWidth=375 ≤ innerWidth=390, шапка и формы переносятся; временная настройка viewport снята.
- **Секреты и исходный проект:** git check-ignore подтверждает исключение .env, node_modules и client/dist; git diff по LR3 пуст. Все файлы новой реализации находятся в LR4.

**Не проверено:** успешный OAuth Google и содержательный ответ Hugging Face без личных ключей; передача большого XHR-заказа в медленной сети, реальная внешняя доставка/оплата (они не входят в работу). Возобновление после сетевых ошибок предусмотрено сообщениями, но все возможные отказы внешней сети не воспроизводились. Эти пункты не отмечены как подтверждённый внешний успех.

## 12. Итоговый чек-лист

| Требование | Статус реализации | Файл/компонент | Способ проверки | Примечание |
|---|---|---|---|---|
| React, JavaScript, Router | Реализовано | main.jsx, pages.jsx | Навигация, build | Без Django-шаблонов |
| Express, MongoDB, Mongoose | Реализовано | server/ | seed, test:api | Нужен replica set |
| ≥4 модели + User | Реализовано, 8 моделей | models.js | Схемы MongoDB | ObjectId/ref/timestamps |
| ≥4 страницы LR3 | Реализовано | Home/Catalog/ProductDetails/Records/About | Общая навигация | Сохранены бренд и данные |
| 10 товаров, несколько поставщиков | Реализовано | demo-data.json, seed.js | Повторный seed | Не удаляет пользовательские записи |
| CRUD, поиск, сортировка | Реализовано | routes.js, Editor, Records | Создать/изменить/архив | Связанные сущности защищены |
| Локальная аутентификация | Реализовано | auth.js, context.jsx | Вход/выход/reload | bcrypt, MongoStore |
| Защита API и владельцев | Реализовано | requireAuth, /orders | Прямые запросы | Серверная проверка |
| Google OAuth | Реализовано, внешний успех не проверен | auth.js, Login | С собственными ключами | Не имитируется |
| Hugging Face API | Реализовано, внешний успех не проверен | /ai/consult, PetConsultant | С HF_TOKEN | Без токена 503 |
| XMLHttpRequest | Реализовано | SupplierOrders.send | Заказ поставщику | Реальные upload events |
| setTimeout 3000 | Реализовано | ShopProvider.addToCart | Toast | clearTimeout и cleanup |
| Promise | Реализовано | Cart.checkout | Успех и нехватка | then/catch/finally |
| Закупки и историческая цена | Реализовано | Purchase, priceAt | Изменить справочник | Снимки не пересчитываются |
| Будущие цены | Реализовано | PriceChange | Дата 2099 | Без фоновых служб |
| Остатки и целостность | Реализовано | changeStock, transaction | Ошибка/откат/повтор | Replica set в Compose |
| Корзина и личные заказы | Реализовано | Cart, context.jsx | Количество/удаление/оформление | localStorage по userId |
| function/arrow/class | Реализовано | 3 обязательных компонента | Каталог/поставщики/склад | Класс только где нужен |
| props/defaults/nesting | Реализовано | components.jsx | Читать вызовы | Простые параметры defaults |
| state/hooks/lifecycle | Реализовано | Provider, InventoryManager | Изменить данные | useState/useEffect/useContext |
| 7 типов событий | Реализовано | Таблица раздела 9 | Проверить UI | Функциональные и класс |
| Flex/Grid/transitions/animations | Реализовано | styles.css | Наведение/сетка/toast | Без CSS-фреймворков |
| hover/focus/active | Реализовано | styles.css | Мышь и Tab | Доступный outline |
| Адаптивность/переменные/классы | Реализовано | styles.css | 390px | Таблица со скроллом |
| Валидация клиента и сервера | Реализовано | Editor/models/business | HTML и прямой API | Цены на сервере |
| Местное время и UTC | Реализовано | Clock/DateValue/RecordDates | Подвал и таблицы | Intl + ISO |
| Подробный отчёт и запуск | Реализовано | LAB4_REPORT.md, README.md | Следовать сценарию | Ограничения указаны |

## 13. Вывод

Создан самостоятельный учебный зоомагазин на React, Express и MongoDB с сохранением данных и стиля LR3. Освоены функциональные и классовые компоненты, props, состояние и жизненный цикл, REST CRUD, сессии, валидация, связи документов и транзакции. Для внешних интеграций подготовлены Google OAuth и защищённый серверный вызов Hugging Face. XMLHttpRequest демонстрирует реальный upload progress заказа поставщику, setTimeout управляет трёхсекундным уведомлением корзины, а цепочка Promise последовательно проверяет наличие, рассчитывает доставку и создаёт заказ на сборку. Проверки внешних успешных ответов завершаются после настройки личных ключей.

### Отображаемое имя Google-аккаунта
В server/auth.js при каждом Google-входе поле User.displayName заполняется фамилией и именем, а при их отсутствии — почтой. publicUser возвращает это значение в username для интерфейса. Технический уникальный логин не меняется, совпадение имён разных людей допустимо. Старые Google-пользователи обновляются при следующем входе. Успешный внешний OAuth после изменения отдельно не проверялся.
