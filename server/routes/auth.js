import { Router } from "express";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { get, run } from "../db.js";
import { closeSession, createUser, hashPassword, openSession, requireRole } from "../auth.js";
import { HttpError } from "../utils.js";

const router = Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  message: { error: "Trop de tentatives. Réessayez dans 15 minutes." },
});

// L'inscription publique crée toujours un étudiant, quel que soit le rôle envoyé.
router.post("/register", limiter, (req, res) => {
  openSession(res, createUser(req.body, "student"));
  res.status(201).json({ role: "student" });
});

router.post("/login", limiter, (req, res) => {
  const { email, password } = req.body;
  const user = get("SELECT * FROM users WHERE email = ?", String(email ?? "").trim().toLowerCase());
  if (!user || !bcrypt.compareSync(String(password ?? ""), user.password)) {
    throw new HttpError(401, "E-mail ou mot de passe incorrect.");
  }
  if (!user.active) throw new HttpError(403, "Ce compte est suspendu.");
  openSession(res, user.id);
  res.json({ role: user.role });
});

router.post("/logout", (req, res) => {
  closeSession(req, res);
  res.sendStatus(204);
});

router.get("/me", requireRole(), (req, res) => res.json(req.user));

router.put("/me/password", requireRole(), limiter, (req, res) => {
  const { password } = get("SELECT password FROM users WHERE id = ?", req.user.id);
  if (!bcrypt.compareSync(String(req.body.current ?? ""), password)) {
    throw new HttpError(400, "Le mot de passe actuel est incorrect.");
  }
  run("UPDATE users SET password = ? WHERE id = ?", hashPassword(req.body.password), req.user.id);
  // Les autres appareils sont déconnectés.
  run("DELETE FROM sessions WHERE user_id = ?", req.user.id);
  openSession(res, req.user.id);
  res.sendStatus(204);
});

export default router;
