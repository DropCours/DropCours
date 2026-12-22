// Rôles, droits et vérifications partagés par tout le serveur.
import { get, run } from "./db.js";

export class RuleError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
export function check(condition, message, status) {
  if (!condition) throw new RuleError(message, status);
}

export const TITLES = { student: "Apprenant", teacher: "Formateur", admin: "Administrateur", "super-admin": "Super administrateur" };

// Les espaces que chaque rôle peut ouvrir.
export const SPACES = {
  student: ["student"],
  teacher: ["teacher"],
  admin: ["admin"],
  "super-admin": ["super-admin", "admin", "teacher"],
};

export const PERMISSIONS = {
  "courses.review": "Vérifier les cours",
  "students.view": "Suivre les étudiants",
  "quizzes.view": "Consulter les résultats de quiz",
  "users.view": "Consulter l’annuaire",
  "logs.view": "Consulter le journal d’activité",
  "export.csv": "Exporter en CSV",
};
export const DEFAULT_PERMS = ["courses.review", "students.view", "quizzes.view", "users.view", "export.csv"];
export const permsOf = (user) => (user.perms ? JSON.parse(user.perms) : DEFAULT_PERMS);

export function can(user, perm) {
  if (user.role === "super-admin") return true;
  if (user.role === "teacher") return ["students.view", "quizzes.view", "export.csv"].includes(perm);
  return user.role === "admin" && permsOf(user).includes(perm);
}

export const EDITABLE = ["draft", "changes_requested", "rejected"];
const CATEGORIES = ["Développement web", "Data & IA", "DevOps & Cloud", "Design & UX", "Marketing", "Gestion de projet", "Finance", "Langues"];
const LEVELS = ["Débutant", "Intermédiaire", "Avancé"];

const str = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const int = (value, max) => Math.max(0, Math.min(max, Math.round(Number(value)) || 0));

export function cleanName(value) {
  const name = str(value, 500).replace(/\s+/g, " ");
  check(name.length >= 2 && name.length <= 80, "Le nom doit contenir entre 2 et 80 caractères.");
  return name;
}

export function cleanCourse(data) {
  const course = {
    title: str(data?.title, 90), category: str(data?.category, 60), level: str(data?.level, 60),
    hours: int(data?.hours, 500), modules: int(data?.modules, 100),
    description: str(data?.description, 5000), objectives: str(data?.objectives, 5000),
  };
  check(course.title.length >= 3, "Donnez un titre d’au moins 3 caractères.");
  return course;
}

// Un cours doit être complet pour être soumis, et le rester une fois en ligne.
export function checkComplete(course, curriculum) {
  check(course.title.length >= 5, "Le titre doit contenir au moins 5 caractères.");
  check(CATEGORIES.includes(course.category), "Choisissez une catégorie.");
  check(LEVELS.includes(course.level), "Choisissez un niveau.");
  check(course.hours >= 1, "La durée doit être comprise entre 1 et 500 heures.");
  check(course.modules >= 1, "Le nombre de modules doit être compris entre 1 et 100.");
  check(course.description.length >= 30, "La description doit contenir au moins 30 caractères.");
  check(curriculum.length && curriculum.every((module) => module.lessons.length),
    "Chaque cours doit avoir au moins un module, et chaque module au moins une leçon. Enregistrez le brouillon, puis complétez-le dans « Contenu des cours ».");
}

export function cleanLesson(data) {
  const type = ["video", "pdf", "text", "quiz"].includes(data?.type) ? data.type : "text";
  const lesson = {
    title: str(data?.title, 120), type, minutes: int(data?.minutes, 600),
    url: str(data?.url, 500), fileName: str(data?.fileName, 160), size: int(data?.size, 1e12),
    content: typeof data?.content === "string" ? data.content.slice(0, 20000) : "",
  };
  check(lesson.title.length >= 3, "Donnez un titre d’au moins 3 caractères à la leçon.");
  check(!lesson.url || /^https?:\/\/\S+$/i.test(lesson.url), "Le lien doit commencer par http:// ou https://.");
  if (type === "video" || type === "pdf") {
    check(lesson.url || lesson.fileName, `Indiquez un lien pour ${type === "video" ? "la vidéo" : "le PDF"}.`);
  }
  if (type === "text") check(lesson.content.trim().length >= 10, "Rédigez le contenu de la leçon (10 caractères minimum).");
  if (type === "quiz") lesson.quiz = cleanQuiz(data?.quiz);
  return lesson;
}

function cleanQuiz(quiz) {
  const source = Array.isArray(quiz?.questions) ? quiz.questions.slice(0, 100) : [];
  check(source.length, "Ajoutez au moins une question au quiz.");
  const questions = source.map((question, i) => {
    // Les réponses vides sont retirées : on recalcule la position de la bonne réponse.
    const options = [];
    let correct = -1;
    (Array.isArray(question?.options) ? question.options.slice(0, 5) : []).forEach((option, j) => {
      const text = str(option, 160);
      if (!text) return;
      if (j === Number(question.correct)) correct = options.length;
      options.push(text);
    });
    const text = str(question?.text, 300);
    check(text.length >= 3, `Question ${i + 1} : saisissez l’énoncé.`);
    check(options.length >= 2, `Question ${i + 1} : proposez au moins deux réponses.`);
    check(correct >= 0, `Question ${i + 1} : indiquez la bonne réponse parmi les réponses renseignées.`);
    return { id: `q${i + 1}`, text, options, correct, explain: str(question.explain, 300) };
  });
  return { passMark: Math.max(1, int(quiz.passMark, 100) || 70), questions };
}

// Écrit une ligne dans le journal d'activité.
export function audit(user, category, action, target = "", detail = "") {
  run("INSERT INTO audit (ts, by, email, role, category, action, target, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    Date.now(), user.name, user.email, user.role, category, action, target, detail);
}

// Réglage du super-admin : les visiteurs peuvent-ils créer un compte ? Oui par défaut.
export const signupOpen = () => get("SELECT value FROM settings WHERE name = 'signup_open'")?.value !== "0";
