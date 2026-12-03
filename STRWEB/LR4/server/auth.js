import { Router } from "express";
import bcrypt from "bcryptjs";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { User } from "./models.js";
import { fail } from "./business.js";
import { clientUrl } from "./config.js";

export const auth = Router();

const publicUser = (user) => ({
  _id: user._id,
  username: user.displayName || user.username,
});

export function requireAuth(req, res, next) {
  if (!req.session.userId)
    return res.status(401).json({ message: "Войдите в аккаунт" });
  next();
}

async function signIn(req, id) {
  await new Promise((resolve, reject) =>
    req.session.regenerate((error) => (error ? reject(error) : resolve())),
  );

  req.session.userId = String(id);

  await new Promise((resolve, reject) =>
    req.session.save((error) => (error ? reject(error) : resolve())),
  );
}

function credentials(body) {
  if (
    typeof body.username !== "string" ||
    !/^.{3,80}$/.test(body.username.trim())
  )
    fail("Логин: от 3 до 80 символов");
  if (
    typeof body.password !== "string" ||
    body.password.length < 8 ||
    body.password.length > 72
  )
    fail("Пароль: от 8 до 72 символов");
  return { username: body.username.trim(), password: body.password };
}

auth.post("/register", async (req, res) => {
  const { username, password } = credentials(req.body);
  const user = await User.create({
    username,
    passwordHash: await bcrypt.hash(password, 12),
  });
  await signIn(req, user._id);
  res.status(201).json(publicUser(user));
});

auth.post("/login", async (req, res) => {
  const { username, password } = credentials(req.body);
  const user = await User.findOne({ username, archived: false }).select(
    "+passwordHash",
  );

  if (
    !user?.passwordHash ||
    !(await bcrypt.compare(password, user.passwordHash))
  )
    fail("Неверный логин или пароль", 401);
  
  await signIn(req, user._id);
  res.json(publicUser(user));
});

auth.get("/me", async (req, res) => {
  const user = req.session.userId
    ? await User.findById(req.session.userId)
    : null;
  res.json(user && !user.archived ? publicUser(user) : null);
});

auth.post("/logout", (req, res, next) =>
  req.session.destroy((error) => {
    if (error) return next(error);

    res.clearCookie("zoomarket.sid");
    res.json({ message: "Вы вышли из аккаунта" });
  }),
);

const googleReady = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);

if (googleReady) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL,
        state: true,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          let user = await User.findOne({ googleId: profile.id });

          if (!user)
            user = await User.create({
              username: `google_${profile.id}`,
              googleId: profile.id,
              email: profile.emails?.[0]?.value,
            });
          
          // Логин остаётся уникальным, а для интерфейса сохраняем имя профиля.
          const fullName = [profile.name?.familyName, profile.name?.givenName]
            .filter(value => typeof value === "string" && value.trim())
            .map(value => value.trim())
            .join(" ");
          const email = profile.emails?.[0]?.value || "";
          user.displayName = (fullName || email || user.username).slice(0, 254);
          if (email) user.email = email;
          await user.save();
          done(null, user);
        }
        catch (error) {
          done(error);
        }
      },
    ),
  );
}

auth.get("/google", (req, res, next) => {
  if (!googleReady)
    return res.redirect(`${clientUrl}/login?error=google-config`);

  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  })(req, res, next);
});

auth.get("/google/callback", (req, res, next) => {
  if (!googleReady)
    return res.redirect(`${clientUrl}/login?error=google-config`);

  passport.authenticate("google", { session: false }, async (error, user) => {
    if (error || !user)
      return res.redirect(`${clientUrl}/login?error=google-login`);

    try {
      await signIn(req, user._id);
      res.redirect(`${clientUrl}/catalog`);
    }
    catch (err) {
      next(err);
    }
  })(req, res, next);
});
