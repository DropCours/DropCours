// Routes communes au super-admin et à l'admin.
import { Router } from "express";
import { all, get, run } from "../db.js";
import { createUser, requireRole } from "../auth.js";
import { HttpError, lessonsOf, text } from "../utils.js";

const router = Router();

// Qui peut gérer qui. Personne ne gère le super-admin : il ne peut donc pas être suspendu.
const MANAGES = {
  super_admin: ["admin", "teacher", "student"],
  admin: ["teacher", "student"],
};

function checkCanManage(req, role) {
  if (!MANAGES[req.user.role].includes(role)) throw new HttpError(403, "Vous ne pouvez pas gérer ce type de compte.");
}

router.get("/stats", (req, res) => {
  const count = (sql) => get(`SELECT COUNT(*) AS n FROM ${sql}`).n;
  res.json({
    admins: req.user.role === "super_admin" ? count("users WHERE role = 'admin'") : undefined,
    teachers: count("users WHERE role = 'teacher'"),
    students: count("users WHERE role = 'student'"),
    published: count("courses WHERE status = 'published'"),
    pending: count("courses WHERE status = 'pending'"),
    enrollments: count("enrollments"),
  });
});

router.get("/users/:role", (req, res) => {
  checkCanManage(req, req.params.role);
  res.json(all("SELECT id, name, email, role, active, created_at FROM users WHERE role = ? ORDER BY name", req.params.role));
});

// Le super-admin ne crée pas de compte : il change les rôles (voir superAdmin.js).
router.post("/users", requireRole("admin"), (req, res) => {
  checkCanManage(req, req.body.role);
  res.status(201).json({ id: createUser(req.body, req.body.role) });
});

// Suspend ou réactive un compte.
router.patch("/users/:id", (req, res) => {
  const user = get("SELECT id, role FROM users WHERE id = ?", req.params.id);
  if (!user) throw new HttpError(404, "Utilisateur introuvable.");
  checkCanManage(req, user.role);
  if (typeof req.body.active !== "boolean") throw new HttpError(400, "Le statut du compte est invalide.");
  run("UPDATE users SET active = ? WHERE id = ?", Number(req.body.active), user.id);
  if (!req.body.active) run("DELETE FROM sessions WHERE user_id = ?", user.id);
  res.sendStatus(204);
});

// L'admin ne voit pas les brouillons. Le super-admin voit tout, car il peut tout modifier.
const SELECT_COURSES = `
  SELECT c.*, u.name AS teacher,
    (SELECT COUNT(*) FROM lessons WHERE course_id = c.id) AS lessons,
    (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) AS students
  FROM courses c JOIN users u ON u.id = c.teacher_id
  WHERE (c.status != 'draft' OR @role = 'super_admin')`;

function findCourse(req) {
  const course = get(`${SELECT_COURSES} AND c.id = @id`, { role: req.user.role, id: req.params.id });
  if (!course) throw new HttpError(404, "Cours introuvable.");
  return course;
}

router.get("/courses", (req, res) => res.json(all(
  `${SELECT_COURSES} ORDER BY c.status = 'pending' DESC, c.title`, { role: req.user.role })));

router.get("/courses/:id", (req, res) => {
  const course = findCourse(req);
  res.json({ ...course, lessons: lessonsOf(course.id) });
});

router.post("/courses/:id/publish", (req, res) => {
  const course = findCourse(req);
  if (course.status !== "pending") throw new HttpError(409, "Seul un cours en attente peut être publié.");
  run("UPDATE courses SET status = 'published', rejection_reason = NULL WHERE id = ?", course.id);
  res.sendStatus(204);
});

// Refuse un cours en attente, ou retire un cours publié pour le faire corriger.
router.post("/courses/:id/reject", (req, res) => {
  const course = findCourse(req);
  if (!["pending", "published"].includes(course.status)) {
    throw new HttpError(409, "Seul un cours en attente ou publié peut être renvoyé en correction.");
  }
  const reason = text(req.body.reason, "Motif", 500);
  run("UPDATE courses SET status = 'rejected', rejection_reason = ? WHERE id = ?", reason, course.id);
  res.sendStatus(204);
});

export default router;
