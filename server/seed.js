// Remplit une base vide. En production, crée uniquement le super-admin.
import fs from "node:fs";
import { get, run } from "./db.js";
import { createUser } from "./auth.js";

const production = process.env.NODE_ENV === "production";
const DEMO_PASSWORD = "dropcours-demo";
const { SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } = process.env;

if (get("SELECT 1 FROM users")) {
  console.log("La base contient déjà des comptes : rien à faire.");
} else if (production && !(SUPER_ADMIN_EMAIL && SUPER_ADMIN_PASSWORD)) {
  console.error("Définissez SUPER_ADMIN_EMAIL et SUPER_ADMIN_PASSWORD.");
  process.exitCode = 1;
} else {
  createUser({
    name: "Super Admin",
    email: SUPER_ADMIN_EMAIL || "superadmin@dropcours.test",
    password: SUPER_ADMIN_PASSWORD || DEMO_PASSWORD,
  }, "super_admin");
  if (!production) addDemoData();
  console.log("Base initialisée.");
}

function addDemoData() {
  createUser({ name: "Admin Démo", email: "admin@dropcours.test", password: DEMO_PASSWORD }, "admin");
  const teacher = createUser({ name: "Enseignant Démo", email: "teacher@dropcours.test", password: DEMO_PASSWORD }, "teacher");
  const student = createUser({ name: "Étudiant Démo", email: "student@dropcours.test", password: DEMO_PASSWORD }, "student");

  // Les cours repris de main.js. Python reste à valider, pour essayer la publication.
  const courses = JSON.parse(fs.readFileSync(new URL("./courses.json", import.meta.url), "utf8"));
  for (const course of courses) {
    const courseId = run(
      "INSERT INTO courses (teacher_id, title, description, category, level, status) VALUES (?, ?, ?, ?, ?, ?)",
      teacher, course.title, course.description, course.category, course.level,
      course.title === "Python" ? "pending" : "published").lastInsertRowid;
    for (const lesson of course.lessons) {
      run("INSERT INTO lessons (course_id, module, title, duration, content) VALUES (?, ?, ?, ?, ?)",
        courseId, lesson.module, lesson.title, lesson.duration, lesson.content);
    }
  }
  const first = get("SELECT id FROM courses WHERE title = 'HTML et CSS'").id;
  run("INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)", student, first);
  run("INSERT INTO completions SELECT ?, MIN(id) FROM lessons WHERE course_id = ?", student, first);
}
