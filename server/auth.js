import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { get, run } from "./db.js";
import { audit, check, cleanName } from "./rules.js";

const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" };

// En base, on ne garde que l'empreinte du jeton de session.
const hash = (token) => createHash("sha256").update(token).digest("hex");
const readToken = (req) => /(?:^|; )session=([\w-]+)/.exec(req.headers.cookie || "")?.[1] || "";

export function openSession(res, user) {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  run("DELETE FROM sessions WHERE expires_at < ?", now);
  run("INSERT INTO sessions VALUES (?, ?, ?)", hash(token), user.id, now + SESSION_MS);
  run("UPDATE users SET last_login = ? WHERE id = ?", now, user.id);
  audit(user, "auth", "Connexion");
  res.cookie("session", token, { ...cookieOptions, maxAge: SESSION_MS });
}

export function closeSession(req, res) {
  run("DELETE FROM sessions WHERE token = ?", hash(readToken(req)));
  if (req.user) audit(req.user, "auth", "Déconnexion");
  res.clearCookie("session", cookieOptions);
}

// Middleware : place l'utilisateur connecté dans req.user.
export function loadUser(req, res, next) {
  req.sessionToken = hash(readToken(req));
  req.user = get(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > ? AND u.active = 1`, req.sessionToken, Date.now());
  next();
}

export function hashPassword(password) {
  check(typeof password === "string" && password.length >= 8, "Le mot de passe doit contenir au moins 8 caractères.");
  check(Buffer.byteLength(password) <= 72, "Le mot de passe est trop long (72 caractères maximum).");
  return bcrypt.hashSync(password, 10);
}
export const passwordMatches = (password, user) => bcrypt.compareSync(String(password ?? ""), user.password);

function cleanEmail(value, userId = 0) {
  const email = String(value ?? "").trim().toLowerCase();
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120, "Saisissez une adresse e-mail valide.");
  check(!get("SELECT 1 FROM users WHERE email = ? AND id != ?", email, userId), "Cette adresse e-mail est déjà utilisée.", 409);
  return email;
}

export function createUser({ name, email, password }, role) {
  const { lastInsertRowid } = run("INSERT INTO users (name, email, password, role, created_at) VALUES (?, ?, ?, ?, ?)",
    cleanName(name), cleanEmail(email), hashPassword(password), role, Date.now());
  return get("SELECT * FROM users WHERE id = ?", lastInsertRowid);
}

export function findByLogin(email, password) {
  const user = get("SELECT * FROM users WHERE email = ?", String(email ?? "").trim().toLowerCase());
  if (user && passwordMatches(password, user)) {
    check(user.active, "Ce compte est suspendu.", 403);
    return user;
  }
  audit({ name: "Visiteur", email: String(email ?? "").slice(0, 80), role: "" }, "auth", "Échec de connexion", "", "Identifiants incorrects");
  check(false, "Adresse e-mail ou mot de passe incorrect.", 401);
}

// Au démarrage : l'e-mail du super-admin suit la variable SUPER_ADMIN_EMAIL.
export function syncSuperAdminEmail(value) {
  const admin = get("SELECT id, email FROM users WHERE role = 'super-admin'");
  if (!value || !admin) return;
  const email = cleanEmail(value, admin.id);
  if (email === admin.email) return;
  run("UPDATE users SET email = ? WHERE id = ?", email, admin.id);
  console.log(`E-mail du super-admin mis à jour : ${email}`);
}
