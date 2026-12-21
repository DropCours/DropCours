import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { get, run } from "./db.js";
import { HttpError, text } from "./utils.js";

const SESSION_DAYS = 7;
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};

// En base, on ne garde que l'empreinte du jeton de session.
const hash = (token) => createHash("sha256").update(token).digest("hex");
const readToken = (req) => /(?:^|; )session=([\w-]+)/.exec(req.headers.cookie || "")?.[1];

export function openSession(res, userId) {
  const token = randomBytes(32).toString("base64url");
  const maxAge = SESSION_DAYS * 24 * 60 * 60 * 1000;
  run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
  run("INSERT INTO sessions VALUES (?, ?, ?)", hash(token), userId, Date.now() + maxAge);
  res.cookie("session", token, { ...cookieOptions, maxAge });
}

export function closeSession(req, res) {
  run("DELETE FROM sessions WHERE token = ?", hash(readToken(req) || ""));
  res.clearCookie("session", cookieOptions);
}

// Middleware : place l'utilisateur connecté dans req.user.
export function loadUser(req, res, next) {
  const token = readToken(req);
  req.user = token && get(
    `SELECT u.id, u.name, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > ? AND u.active = 1`,
    hash(token), Date.now(),
  );
  next();
}

// Middleware : réserve une route à certains rôles (ou à tout utilisateur connecté).
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) throw new HttpError(401, "Veuillez vous connecter.");
  if (roles.length && !roles.includes(req.user.role)) throw new HttpError(403, "Accès refusé.");
  next();
};

export function hashPassword(password) {
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, "Le mot de passe doit contenir entre 8 et 72 caractères.");
  }
  return bcrypt.hashSync(password, 10);
}

// Vérifie une adresse e-mail et qu'aucun autre compte ne l'utilise.
function checkEmail(email, userId = 0) {
  const clean = text(email, "E-mail", 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new HttpError(400, "Adresse e-mail invalide.");
  if (get("SELECT id FROM users WHERE email = ? AND id != ?", clean, userId)) {
    throw new HttpError(409, "Cette adresse e-mail est déjà utilisée.");
  }
  return clean;
}

export function createUser({ name, email, password }, role) {
  const cleanName = text(name, "Nom", 80);
  const cleanEmail = checkEmail(email);
  return run("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
    cleanName, cleanEmail, hashPassword(password), role).lastInsertRowid;
}

// Au démarrage : l'e-mail du super-admin suit la variable SUPER_ADMIN_EMAIL.
export function syncSuperAdminEmail(email) {
  const admin = get("SELECT id, email FROM users WHERE role = 'super_admin'");
  if (!email || !admin) return;
  const clean = checkEmail(email, admin.id);
  if (clean === admin.email) return;
  run("UPDATE users SET email = ? WHERE id = ?", clean, admin.id);
  console.log(`E-mail du super-admin mis à jour : ${clean}`);
}
