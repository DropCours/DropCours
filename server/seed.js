// Prépare la base : crée le super-admin s'il n'existe pas encore, et les données de démonstration hors production.
// Appelé à chaque démarrage du serveur. `npm run seed` fait la même chose sans démarrer le site.
import fs from "node:fs";
import { get, run, transaction } from "./db.js";
import { createUser } from "./auth.js";
import { ACCOUNTS } from "./demo.js";

const HOUR = 60 * 60 * 1000, DAY = 24 * HOUR, now = Date.now();
const production = process.env.NODE_ENV === "production";
const { SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } = process.env;

// On cherche un super-admin, et non un compte quelconque : un étudiant a pu s'inscrire avant.
if (!get("SELECT 1 FROM users WHERE role = 'super-admin'")) {
  if (production && !(SUPER_ADMIN_EMAIL && SUPER_ADMIN_PASSWORD)) {
    console.error("Définissez SUPER_ADMIN_EMAIL et SUPER_ADMIN_PASSWORD.");
    process.exit(1);
  }
  try {
    transaction(() => {
      const claire = ACCOUNTS.find((a) => a.role === "super-admin");
      createUser({
        name: production ? "Super Admin" : claire.name,
        email: claire.email,
        password: SUPER_ADMIN_PASSWORD || claire.password,
      }, "super-admin");
      if (!production && !get("SELECT 1 FROM courses")) addDemoData();
    });
    console.log("Base initialisée.");
  } catch (error) {
    console.error(`Base non initialisée : ${error.message}`);
    process.exit(1);
  }
}

function addDemoData() {
  const add = (name, email, role, password) => createUser({ name, email, password }, role).id;
  const people = {};
  for (const { name, email, role, password } of ACCOUNTS) if (role !== "super-admin") people[role] = add(name, email, role, password);
  people.sophie = add("Sophie Martin", "sophie.martin@dropcours.demo", "teacher", "formateur123");
  people.karim = add("Karim Benali", "karim.benali@dropcours.demo", "teacher", "formateur123");
  const others = [["Aïcha Sow", "aicha.sow"], ["Koffi Adjovi", "koffi.adjovi"], ["Awa Diallo", "awa.diallo"]]
    .map(([name, login]) => add(name, `${login}@dropcours.demo`, "student", "etudiant123"));

  // Trois cours complets, repris du premier site DropCours, avec un quiz final.
  const quizzes = {
    "HTML et CSS": [["Quel langage structure le contenu d’une page web ?", ["CSS", "HTML", "Python"], 1, "HTML structure le contenu, CSS définit son apparence."],
      ["Quelle propriété CSS change la couleur du texte ?", ["color", "font-size", "border"], 0, "color s’applique au texte de l’élément."]],
    JavaScript: [["Quel mot-clé déclare une variable qu’on ne réaffecte pas ?", ["const", "repeat", "change"], 0, "const interdit la réaffectation."],
      ["Que vaut addition(3, 4) si la fonction renvoie a + b ?", ["34", "7", "undefined"], 1, "3 + 4 = 7."]],
    Python: [["Quelle fonction affiche un message en Python ?", ["echo()", "print()", "showText()"], 1, "print() écrit dans la sortie standard."],
      ["Quel mot-clé introduit une condition ?", ["if", "when", "case"], 0, "if exécute un bloc quand l’expression est vraie."]],
  };
  const published = JSON.parse(fs.readFileSync(new URL("./courses.json", import.meta.url), "utf8")).map((source, i) => {
    const modules = [...Map.groupBy(source.lessons, (l) => l.module)].map(([title, lessons], m) => ({
      id: `m${m + 1}`, title, lessons: lessons.map((l, n) => text(`m${m + 1}-l${n + 1}`, l.title, l.content, l.duration)),
    }));
    modules.at(-1).lessons.push({
      ...text("quiz", "Quiz de fin de cours", "", 5), type: "quiz",
      quiz: { passMark: 70, questions: quizzes[source.title].map(([question, options, correct, explain], n) => ({ id: `q${n + 1}`, text: question, options, correct, explain })) },
    });
    return addCourse({ ...source, category: source.title === "Python" ? "Data & IA" : "Développement web", owner: i === 2 ? people.sophie : people.teacher, modules, status: "approved", age: 40 - i * 5 });
  });

  // Des cours à chaque étape de la validation.
  const sample = (title) => [{ id: "m1", title: "Introduction", lessons: [text("m1-l1", "Présentation du cours", `Bienvenue dans le cours « ${title} ». Cette leçon présente le programme et les prérequis.`, 8)] }];
  [
    ["Tests automatisés avec Vitest", people.teacher, "Développement web", "Intermédiaire", "draft", 1],
    ["TypeScript pour équipes front-end", people.teacher, "Développement web", "Intermédiaire", "changes_requested", 3, "Ajoutez les objectifs pédagogiques et précisez les prérequis du module 1."],
    ["Docker et Kubernetes", people.karim, "DevOps & Cloud", "Avancé", "submitted", 1],
    ["Introduction à l’IA générative", people.sophie, "Data & IA", "Débutant", "reviewed", 2],
  ].forEach(([title, owner, category, level, status, age, reason]) => addCourse({
    title, owner, category, level, status, age, reason, modules: sample(title),
    description: `Ce cours accompagne les apprenants pas à pas sur le thème « ${title} ».`,
  }));

  enroll(people.student, published[0], 6, 2);
  others.forEach((student, i) => { enroll(student, published[0], 20 + i, i + 1); enroll(student, published[1], 10 + i, i); });
}

function text(id, title, content, minutes) {
  return { id, title, type: "text", content, minutes, url: "", fileName: "", size: 0 };
}

function addCourse({ title, owner, category, level, description, modules, status, age, reason = "" }) {
  const created = now - age * DAY;
  const { lastInsertRowid: id } = run(
    `INSERT INTO courses (owner_id, title, category, level, hours, modules, description, objectives, status, reason, curriculum, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?)`,
    owner, title, category, level, 6, modules.length, description, status, reason, JSON.stringify(modules), created, created + 5 * HOUR);
  const names = { teacher: get("SELECT name FROM users WHERE id = ?", owner).name, admin: "Thomas Girard", "super-admin": "Claire Lefèvre" };
  const steps = [["teacher", "create"], ["teacher", "submit"], ["admin", "forward"], ["super-admin", "approve"]];
  const count = { draft: 1, submitted: 2, changes_requested: 2, reviewed: 3, approved: 4 }[status];
  const history = steps.slice(0, count).concat(reason ? [["admin", "changes", reason]] : []);
  history.forEach(([role, action, note = ""], i) => run("INSERT INTO history VALUES (?, ?, ?, ?, ?, ?)", id, created + i * HOUR, names[role], role, action, note));
  const notify = (role, message) => run("INSERT INTO notifications (ts, to_role, text, course_id) VALUES (?, ?, ?, ?)", created + 2 * HOUR, role, message, id);
  if (status === "submitted") notify("admin", `Nouveau cours soumis : ${title} (${names.teacher}).`);
  if (status === "reviewed") notify("super-admin", `Prêt à approuver : ${title}, vérifié par ${names.admin}.`);
  return { id, modules };
}

function enroll(student, course, daysAgo, lessonsDone) {
  const lessons = course.modules.flatMap((m) => m.lessons).slice(0, lessonsDone);
  run("INSERT INTO enrollments (student_id, course_id, enrolled_at, last_active, last_lesson_id) VALUES (?, ?, ?, ?, ?)",
    student, course.id, now - daysAgo * DAY, now - (daysAgo % 5 + 1) * DAY, lessons.at(-1)?.id || "");
  for (const lesson of lessons) run("INSERT INTO completions VALUES (?, ?, ?)", student, course.id, lesson.id);
}
