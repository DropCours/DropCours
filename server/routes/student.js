import { Router } from "express";
import { all, get, run } from "../db.js";
import { HttpError, lessonsOf } from "../utils.js";

const router = Router();

const SELECT_COURSES = `
  SELECT c.id, c.title, c.description, c.category, c.level, c.status, u.name AS teacher,
    (SELECT COUNT(*) FROM lessons WHERE course_id = c.id) AS lessons,
    (SELECT COUNT(*) FROM completions d JOIN lessons l ON l.id = d.lesson_id
     WHERE d.student_id = @student AND l.course_id = c.id) AS done,
    EXISTS (SELECT 1 FROM enrollments WHERE student_id = @student AND course_id = c.id) AS enrolled
  FROM courses c JOIN users u ON u.id = c.teacher_id`;

// Il faut être inscrit, et que le cours soit en ligne, pour lire ses leçons.
function checkAccess(req, courseId) {
  const course = get("SELECT * FROM courses WHERE id = ?", courseId);
  const enrolled = course && get("SELECT 1 FROM enrollments WHERE student_id = ? AND course_id = ?", req.user.id, course.id);
  if (!enrolled) throw new HttpError(403, "Vous n'êtes pas inscrit à ce cours.");
  if (course.status !== "published") throw new HttpError(409, "Ce cours est en cours de mise à jour.");
  return course;
}

// Tous les cours publiés, plus ceux de l'étudiant momentanément retirés.
router.get("/courses", (req, res) => {
  res.json(all(`${SELECT_COURSES} WHERE c.status = 'published' OR enrolled ORDER BY c.title`, { student: req.user.id }));
});

function readCourse(req, courseId) {
  const { id, title } = checkAccess(req, courseId);
  const done = all("SELECT lesson_id FROM completions WHERE student_id = ?", req.user.id).map((row) => row.lesson_id);
  return { id, title, lessons: lessonsOf(id).map((lesson) => ({ ...lesson, done: done.includes(lesson.id) })) };
}

function findLesson(id) {
  const lesson = get("SELECT * FROM lessons WHERE id = ?", id);
  if (!lesson) throw new HttpError(404, "Leçon introuvable.");
  return lesson;
}

router.get("/courses/:id", (req, res) => res.json(readCourse(req, req.params.id)));

// Le cours auquel appartient une leçon, pour ouvrir directement cette leçon.
router.get("/lessons/:id/course", (req, res) => res.json(readCourse(req, findLesson(req.params.id).course_id)));

router.post("/courses/:id/enroll", (req, res) => {
  const course = get("SELECT id FROM courses WHERE id = ? AND status = 'published'", req.params.id);
  if (!course) throw new HttpError(404, "Cours introuvable.");
  run("INSERT OR IGNORE INTO enrollments (student_id, course_id) VALUES (?, ?)", req.user.id, course.id);
  res.sendStatus(204);
});

router.put("/lessons/:id/done", (req, res) => {
  const lesson = findLesson(req.params.id);
  checkAccess(req, lesson.course_id);
  run("INSERT OR IGNORE INTO completions VALUES (?, ?)", req.user.id, lesson.id);
  res.sendStatus(204);
});

export default router;
