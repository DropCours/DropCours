import path from "node:path";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { get, transaction } from "./db.js";
import "./seed.js";
import { closeSession, createUser, findByLogin, loadUser, openSession, syncSuperAdminEmail } from "./auth.js";
import { actions } from "./actions.js";
import { check, RuleError, signupOpen, SPACES } from "./rules.js";
import { buildState } from "./state.js";

const root = path.join(import.meta.dirname, "..");
const app = express();
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

/* ---------- Le site : seuls ces fichiers sont accessibles, jamais le serveur ni la base ---------- */
app.get("/", (req, res) => res.sendFile("index.html", { root }));
app.get("/connexion", (req, res) => res.redirect("/login.html"));
app.get(/^\/[\w-]+\.(html|css|js)$/, (req, res, next) => res.sendFile(req.path.slice(1), { root }, (error) => error && next()));
for (const folder of ["assets", "admin", "student", "super-admin", "teacher"]) app.use(`/${folder}`, express.static(path.join(root, folder)));

/* ---------- L'API ---------- */
app.use("/api", express.json({ limit: "1mb" }), (req, res, next) => {
  req.body ??= {};
  res.set("Cache-Control", "no-store");
  next();
}, loadUser);

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, message: { ok: false, error: "Trop de tentatives. Réessayez dans 15 minutes." } });

app.get("/api/state", (req, res) => res.json(buildState(req.user)));

app.post("/api/login", limiter, (req, res) => {
  const user = findByLogin(req.body.email, req.body.password);
  openSession(res, user);
  res.json({ ok: true, state: buildState(user) });
});

// L'inscription publique crée toujours un étudiant, quel que soit le rôle envoyé.
app.post("/api/register", limiter, (req, res) => {
  check(signupOpen(), "Les inscriptions sont fermées pour le moment.", 403);
  const user = createUser(req.body, "student");
  openSession(res, user);
  res.status(201).json({ ok: true, state: buildState(user) });
});

app.post("/api/logout", (req, res) => {
  closeSession(req, res);
  res.json({ ok: true });
});

app.post("/api/actions/:name", (req, res) => {
  check(req.user, "Votre session a expiré. Reconnectez-vous.", 401);
  check(Object.hasOwn(actions, req.params.name), "Action inconnue.", 404);
  const { space, args = [] } = req.body;
  check(SPACES[req.user.role].includes(space) && Array.isArray(args), "Accès refusé.", 403);
  const actor = { user: req.user, space, token: req.sessionToken };
  const result = transaction(() => actions[req.params.name](actor, ...args));
  res.json({ ok: true, ...result, state: buildState(get("SELECT * FROM users WHERE id = ?", req.user.id)) });
});

app.use("/api", (req, res) => res.status(404).json({ ok: false, error: "Adresse inconnue." }));
app.use((req, res) => res.status(404).send("Page introuvable."));
app.use((error, req, res, next) => {
  const known = error instanceof RuleError || (error.status >= 400 && error.status < 500);
  if (!known) console.error(error);
  res.status(known ? error.status : 500).json({ ok: false, error: known ? error.message : "Erreur du serveur." });
});

try {
  syncSuperAdminEmail(process.env.SUPER_ADMIN_EMAIL);
} catch (error) {
  console.error(`SUPER_ADMIN_EMAIL : ${error.message}`);
  process.exit(1);
}

const port = process.env.PORT ?? 3000;
export const server = app.listen(port, () => console.log(`DropCours : http://localhost:${server.address().port}`));
