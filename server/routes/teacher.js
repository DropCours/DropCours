import { Router } from "express";
import { all, get, run } from "../db.js";
import { HttpError, lessonsOf, readCourse, readLesson } from "../utils.js";

const router = Router();

// Un enseignant n'accède qu'à ses propres cours.
function findCourse(req, id) {
  const course = get("SELECT * FROM courses WHERE id = ? AND teacher_id = ?", id, req.user.id);
  if (!course) throw new HttpError(404, "Cours introuvable.");
  return course;
}

// Un cours en attente ou publié est verrouillé : ce qui est en ligne a toujours été validé.
function findEditableCourse(req, id) {
  const course = findCourse(req, id);
  if (!["draft", "rejected"].includes(course.status)) {
    throw new HttpError(409, "Ce cours est en attente ou publié : il ne peut pas être modifié.");
  }
  return course;
}

function findEditableLesson(req) {
  const lesson = get("SELECT * FROM lessons WHERE id = ?", req.params.id);
  if (!lesson) throw new HttpError(404, "Leçon introuvable.");
  findEditableCourse(req, lesson.course_id);
  return lesson;
}

router.get("/courses", (req, res) => {
  res.json(all(`
    SELECT c.*,
      (SELECT COUNT(*) FROM lessons WHERE course_id = c.id) AS lessons,
      (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) AS students
    FROM courses c WHERE teacher_id = ? ORDER BY c.title`, req.user.id));
});

router.post("/courses", (req, res) => {
  const { lastInsertRowid } = run(
    "INSERT INTO courses (title, description, category, level, teacher_id) VALUES (?, ?, ?, ?, ?)",
    ...readCourse(req.body), req.user.id);
  res.status(201).json({ id: lastInsertRowid });
});

router.get("/courses/:id", (req, res) => {
  const course = findCourse(req, req.params.id);
  const students = all(`
    SELECT u.name, u.email, e.enrolled_at,
      (SELECT COUNT(*) FROM completions d JOIN lessons l ON l.id = d.lesson_id
       WHERE d.student_id = u.id AND l.course_id = e.course_id) AS done
    FROM enrollments e JOIN users u ON u.id = e.student_id
    WHERE e.course_id = ? ORDER BY u.name`, course.id);
  res.json({ ...course, lessons: lessonsOf(course.id), students });
});

router.put("/courses/:id", (req, res) => {
  const course = findEditableCourse(req, req.params.id);
  run("UPDATE courses SET title = ?, description = ?, category = ?, level = ? WHERE id = ?", ...readCourse(req.body), course.id);
  res.sendStatus(204);
});

router.delete("/courses/:id", (req, res) => {
  const course = findEditableCourse(req, req.params.id);
  if (get("SELECT 1 FROM enrollments WHERE course_id = ?", course.id)) {
    throw new HttpError(409, "Des étudiants sont inscrits : ce cours ne peut pas être supprimé.");
  }
  run("DELETE FROM courses WHERE id = ?", course.id);
  res.sendStatus(204);
});

router.post("/courses/:id/submit", (req, res) => {
  const course = findEditableCourse(req, req.params.id);
  if (!get("SELECT 1 FROM lessons WHERE course_id = ?", course.id)) {
    throw new HttpError(409, "Ajoutez au moins une leçon avant de soumettre le cours.");
  }
  run("UPDATE courses SET status = 'pending', rejection_reason = NULL WHERE id = ?", course.id);
  res.sendStatus(204);
});

router.post("/courses/:id/lessons", (req, res) => {
  const course = findEditableCourse(req, req.params.id);
  const { lastInsertRowid } = run(
    "INSERT INTO lessons (module, title, duration, content, course_id) VALUES (?, ?, ?, ?, ?)",
    ...readLesson(req.body), course.id);
  res.status(201).json({ id: lastInsertRowid });
});

router.put("/lessons/:id", (req, res) => {
  const lesson = findEditableLesson(req);
  run("UPDATE lessons SET module = ?, title = ?, duration = ?, content = ? WHERE id = ?", ...readLesson(req.body), lesson.id);
  res.sendStatus(204);
});

router.delete("/lessons/:id", (req, res) => {
  run("DELETE FROM lessons WHERE id = ?", findEditableLesson(req).id);
  res.sendStatus(204);
});

export default router;
