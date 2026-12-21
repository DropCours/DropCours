import path from "node:path";
import express from "express";
import { loadUser, requireRole, syncSuperAdminEmail } from "./auth.js";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import superAdminRoutes from "./routes/superAdmin.js";
import teacherRoutes from "./routes/teacher.js";
import studentRoutes from "./routes/student.js";

const root = path.join(import.meta.dirname, "..");
const app = express();
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(express.json());
app.use((req, res, next) => { req.body ??= {}; next(); });

// Le site vitrine. On liste ses fichiers un par un pour ne jamais exposer le code serveur ni la base.
app.get("/", (req, res) => res.sendFile("index.html", { root }));
for (const file of ["index.html", "styles.css", "style.css", "script.js", "main.js"]) {
  app.get(`/${file}`, (req, res) => res.sendFile(file, { root }));
}
app.use("/dashboards", express.static(path.join(root, "dashboards"), { index: false }));

app.use(loadUser);

// Les pages : chaque rôle a son adresse, et on renvoie chacun vers la sienne.
const HOME = { super_admin: "/super-admin", admin: "/admin", teacher: "/teacher", student: "/student" };

app.get("/connexion", (req, res) => {
  if (req.user) return res.redirect(HOME[req.user.role]);
  res.sendFile("dashboards/connexion.html", { root });
});
for (const [role, url] of Object.entries(HOME)) {
  app.get(url, (req, res) => {
    if (!req.user) return res.redirect("/connexion");
    if (req.user.role !== role) return res.redirect(HOME[req.user.role]);
    res.sendFile("dashboards/dashboard.html", { root });
  });
}

// L'API
app.use("/api", authRoutes);
app.use("/api/admin", requireRole("super_admin", "admin"), adminRoutes);
app.use("/api/super-admin", requireRole("super_admin"), superAdminRoutes);
app.use("/api/teacher", requireRole("teacher"), teacherRoutes);
app.use("/api/student", requireRole("student"), studentRoutes);

app.use((req, res) => res.status(404).json({ error: "Page introuvable." }));
app.use((error, req, res, next) => {
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: status < 500 ? error.message : "Erreur du serveur." });
});

try {
  syncSuperAdminEmail(process.env.SUPER_ADMIN_EMAIL);
} catch (error) {
  console.error(`SUPER_ADMIN_EMAIL : ${error.message}`);
  process.exit(1);
}

const port = process.env.PORT ?? 3000;
export const server = app.listen(port, () => console.log(`DropCours : http://localhost:${server.address().port}`));
