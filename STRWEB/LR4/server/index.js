import "./config.js";
import express from "express";
import mongoose from "mongoose";
import session from "express-session";
import MongoStore from "connect-mongo";
import passport from "passport";
import { mongoUri, clientUrl } from "./config.js";
import { auth } from "./auth.js";
import { api } from "./routes.js";
const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "2mb" }));
// Vite proxy делает запросы однодоменными; чужие Origin отклоняются.
app.use("/api", (req, res, next) => {
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    req.headers.origin &&
    req.headers.origin !== clientUrl
  )
    return res.status(403).json({ message: "Недопустимый источник запроса" });
  if (["POST", "PUT", "PATCH"].includes(req.method)) {
    if (req.body === undefined) req.body = {};
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res
        .status(400)
        .json({ message: "Тело запроса должно быть JSON-объектом" });
    }
  }
  next();
});
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32)
  throw new Error("Заполните SESSION_SECRET (минимум 32 символа) в LR4/.env");
app.use(
  session({
    name: "zoomarket.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: mongoUri }),
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 86400000,
      secure: process.env.NODE_ENV === "production",
    },
  }),
);
app.use(passport.initialize());
app.use("/api/auth", auth);
app.use("/api", api);
app.use((req, res) => res.status(404).json({ message: "Маршрут не найден" }));
app.use((error, req, res, next) => {
  let status = error.status || 500;
  let message = error.message;
  if (error.code === 11000) {
    status = 409;
    message =
      "Запись с таким уникальным значением уже существует (включая архив)";
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    status = 400;
    message = error.message;
  }
  if (status >= 500 && !error.status) {
    console.error(error);
    message = "Ошибка сервера. Проверьте подключение MongoDB и replica set.";
  }
  res.status(status).json({ message });
});
await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
app.listen(process.env.PORT || 3001, "127.0.0.1", () =>
  console.log(`API: http://localhost:${process.env.PORT || 3001}`),
);
