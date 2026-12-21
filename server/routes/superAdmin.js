// Ce que seul le super-admin peut faire. Le reste est partagé avec l'admin (voir admin.js).
import { Router } from "express";
import { all, get, run, transaction } from "../db.js";
import { HttpError, readCourse, readLesson } from "../utils.js";

const router = Router();
const ROLES = ["admin", "teacher", "student"];

// Le super-admin n'apparaît jamais ici : son compte ne peut être ni modifié ni supprimé.
function findUser(id) {
  const user = get("SELECT id, role FROM users WHERE id = ? AND role != 'super_admin'", id);
  if (!user) throw new HttpError(404, "Utilisateur introuvable.");
  return user;
}

// Un cours a toujours un enseignant : on ne retire pas celui qui a encore des cours.
function checkHasNoCourse(user) {
  if (get("SELECT 1 FROM courses WHERE teacher_id = ?", user.id)) {
    throw new HttpError(409, "Cet enseignant a encore des cours. Supprimez-les ou confiez-les à un autre enseignant.");
  }
}

router.get("/users", (req, res) => {
  res.json(all("SELECT id, name, email, role, active, created_at FROM users WHERE role != 'super_admin' ORDER BY name"));
});

router.patch("/users/:id/role", (req, res) => {
  const user = findUser(req.params.id);
  const { role } = req.body;
  if (!ROLES.includes(role)) throw new HttpError(400, "Rôle invalide.");
  if (role !== user.role) {
    checkHasNoCourse(user);
    run("UPDATE users SET role = ? WHERE id = ?", role, user.id);
    run("DELETE FROM sessions WHERE user_id = ?", user.id); // il se reconnecte dans son nouvel espace
  }
  res.sendStatus(204);
});

router.delete("/users/:id", (req, res) => {
  const user = findUser(req.params.id);
  checkHasNoCourse(user);
  transaction(() => {
    run("DELETE FROM sessions WHERE user_id = ?", user.id);
    run("DELETE FROM completions WHERE student_id = ?", user.id);
    run("DELETE FROM enrollments WHERE student_id = ?", user.id);
    run("DELETE FROM users WHERE id = ?", user.id);
  });
  res.sendStatus(204);
});

function findCourse(id) {
  const course = get("SELECT * FROM courses WHERE id = ?", id);
  if (!course) throw new HttpError(404, "Cours introuvable.");
  return course;
}

function findLesson(id) {
  const lesson = get("SELECT * FROM lessons WHERE id = ?", id);
  if (!lesson) throw new HttpError(404, "Leçon introuvable.");
  return lesson;
}

// Contrairement à l'enseignant, le super-admin modifie un cours quel que soit son statut.
router.put("/courses/:id", (req, res) => {
  const course = findCourse(req.params.id);
  const teacher = get("SELECT id FROM users WHERE email = ? AND role = 'teacher'", String(req.body.teacher ?? ""));
  if (!teacher) throw new HttpError(400, "Enseignant introuvable.");
  run("UPDATE courses SET title = ?, description = ?, category = ?, level = ?, teacher_id = ? WHERE id = ?",
    ...readCourse(req.body), teacher.id, course.id);
  res.sendStatus(204);
});

// Supprime aussi les leçons, les inscriptions et la progression.
router.delete("/courses/:id", (req, res) => {
  const course = findCourse(req.params.id);
  transaction(() => {
    run("DELETE FROM enrollments WHERE course_id = ?", course.id);
    run("DELETE FROM courses WHERE id = ?", course.id);
  });
  res.sendStatus(204);
});

router.post("/courses/:id/lessons", (req, res) => {
  const course = findCourse(req.params.id);
  const { lastInsertRowid } = run(
    "INSERT INTO lessons (module, title, duration, content, course_id) VALUES (?, ?, ?, ?, ?)",
    ...readLesson(req.body), course.id);
  res.status(201).json({ id: lastInsertRowid });
});

router.put("/lessons/:id", (req, res) => {
  const lesson = findLesson(req.params.id);
  run("UPDATE lessons SET module = ?, title = ?, duration = ?, content = ? WHERE id = ?", ...readLesson(req.body), lesson.id);
  res.sendStatus(204);
});

router.delete("/lessons/:id", (req, res) => {
  const lesson = findLesson(req.params.id);
  const { status } = findCourse(lesson.course_id);
  const { n } = get("SELECT COUNT(*) AS n FROM lessons WHERE course_id = ?", lesson.course_id);
  if (n === 1 && ["pending", "published"].includes(status)) {
    throw new HttpError(409, "Un cours en attente ou publié doit garder au moins une leçon.");
  }
  run("DELETE FROM lessons WHERE id = ?", lesson.id);
  res.sendStatus(204);
});

export default router;
