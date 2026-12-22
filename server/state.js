// Prépare les données envoyées au navigateur. Chacun ne reçoit que ce qu'il a le droit de voir.
import { all, get } from "./db.js";
import { can, permsOf, signupOpen, SPACES, TITLES } from "./rules.js";
import { demoAccounts } from "./demo.js";

const lessonsOf = (course) => course.curriculum.flatMap((module) => module.lessons);

function loadCourses() {
  const history = Map.groupBy(all("SELECT * FROM history ORDER BY ts"), (row) => row.course_id);
  return all("SELECT c.*, u.name AS owner_name, u.email AS owner_email FROM courses c JOIN users u ON u.id = c.owner_id")
    .map((c) => ({
      id: String(c.id), title: c.title, category: c.category, level: c.level, hours: c.hours, modules: c.modules,
      description: c.description, objectives: c.objectives, status: c.status, reason: c.reason,
      ownerName: c.owner_name, ownerEmail: c.owner_email, createdAt: c.created_at, updatedAt: c.updated_at,
      curriculum: JSON.parse(c.curriculum), history: history.get(c.id) || [],
    }));
}

function loadProgress(courses) {
  const byId = new Map(courses.map((course) => [course.id, course]));
  const done = Map.groupBy(all("SELECT * FROM completions"), (row) => `${row.student_id}-${row.course_id}`);
  return all("SELECT * FROM enrollments").filter((e) => byId.has(String(e.course_id))).map((e) => {
    const lessons = lessonsOf(byId.get(String(e.course_id))).map((lesson) => lesson.id);
    const doneLessons = (done.get(`${e.student_id}-${e.course_id}`) || []).map((row) => row.lesson_id).filter((id) => lessons.includes(id));
    return {
      learnerId: String(e.student_id), courseId: String(e.course_id), doneLessons, lessonsDone: doneLessons.length,
      progress: lessons.length ? Math.round((doneLessons.length / lessons.length) * 100) : 0,
      enrolledAt: e.enrolled_at, lastActive: e.last_active, lastLessonId: e.last_lesson_id, reminderAt: e.reminder_at,
    };
  });
}

const loadAttempts = () => all("SELECT * FROM attempts ORDER BY ts").map((a) => ({
  id: String(a.id), learnerId: String(a.student_id), courseId: String(a.course_id), lessonId: a.lesson_id,
  answers: JSON.parse(a.answers), score: a.score, ts: a.ts,
}));

// Vitrine : ni contenu, ni adresse du formateur, ni historique.
const publicCourse = (course) => ({
  ...course, ownerEmail: "", history: [], curriculum: [], reason: "", modules: course.modules || course.curriculum.length,
});

// Pour l'étudiant : le contenu, sans les réponses des quiz.
function studentCourse(course) {
  return {
    ...course, ownerEmail: "", history: course.history.map(({ ts, action }) => ({ ts, action })),
    curriculum: course.curriculum.map((module) => ({
      ...module,
      lessons: module.lessons.map((lesson) => (lesson.quiz
        ? { ...lesson, quiz: { ...lesson.quiz, questions: lesson.quiz.questions.map(({ id, text, options }) => ({ id, text, options })) } }
        : lesson)),
    })),
  };
}

export function buildState(user) {
  const courses = loadCourses();
  const state = {
    session: null, signupOpen: signupOpen(), demoAccounts: [], catalog: [], learners: [], progress: [], attempts: [],
    notifications: [], directory: [], access: {}, auditLog: [],
    users: 0, students: 0, teachers: 0, enrollments: 0,
  };
  if (!user) {
    state.catalog = courses.filter((c) => c.status === "approved").map(publicCourse);
    state.demoAccounts = demoAccounts();
    return state;
  }

  const id = String(user.id);
  const learner = (u) => ({ id: String(u.id), name: u.name, email: u.email, joinedAt: u.created_at });
  const progress = loadProgress(courses);
  state.session = { email: user.email, name: user.name, role: user.role, title: TITLES[user.role], loginAt: user.last_login, createdAt: user.created_at };

  if (user.role === "student") {
    state.learners = [learner(user)];
    state.progress = progress.filter((p) => p.learnerId === id);
    state.attempts = loadAttempts().filter((a) => a.learnerId === id);
    const mine = new Set(state.progress.map((p) => p.courseId));
    state.catalog = courses.filter((c) => c.status === "approved").map((c) => (mine.has(c.id) ? studentCourse(c) : publicCourse(c)));
    return state;
  }

  // Formateur : ses cours. Admin : tout sauf les brouillons. Super-admin : tout.
  state.catalog = courses.filter((c) => user.role === "super-admin" || c.ownerEmail === user.email || (user.role === "admin" && c.status !== "draft"));
  const visible = new Set(state.catalog.map((c) => c.id));
  const scoped = progress.filter((p) => visible.has(p.courseId));
  if (can(user, "students.view")) {
    state.progress = scoped;
    const ids = new Set(scoped.map((p) => p.learnerId));
    state.learners = all("SELECT * FROM users").filter((u) => ids.has(String(u.id))).map(learner);
  }
  if (can(user, "quizzes.view")) state.attempts = loadAttempts().filter((a) => visible.has(a.courseId));

  const users = all("SELECT * FROM users ORDER BY created_at DESC");
  const count = (role) => users.filter((u) => u.role === role).length;
  state.users = users.length;
  state.teachers = count("teacher");
  state.students = user.role === "teacher" ? new Set(scoped.map((p) => p.learnerId)).size : count("student");
  state.enrollments = scoped.length;

  const roles = SPACES[user.role];
  const read = new Set(all("SELECT notification_id FROM notification_reads WHERE user_id = ?", user.id).map((r) => r.notification_id));
  state.notifications = all("SELECT * FROM notifications ORDER BY ts DESC LIMIT 500")
    .filter((n) => n.to_user === user.id || roles.includes(n.to_role)).slice(0, 100)
    .map((n) => ({
      id: String(n.id), ts: n.ts, text: n.text, toRole: n.to_role, toEmail: n.to_user ? user.email : null,
      courseId: n.course_id && String(n.course_id), readBy: read.has(n.id) ? [user.email] : [],
    }));

  if (can(user, "users.view") && user.role !== "teacher") {
    state.directory = users.map((u) => ({
      id: String(u.id), name: u.name, email: u.email, role: u.role, title: TITLES[u.role],
      active: Boolean(u.active), lastLogin: u.last_login, createdAt: u.created_at,
    }));
  }
  if (user.role === "admin") state.access[user.email] = { perms: permsOf(user) };
  if (user.role === "super-admin") users.filter((u) => u.role === "admin").forEach((u) => { state.access[u.email] = { perms: permsOf(u) }; });
  if (can(user, "logs.view")) state.auditLog = all("SELECT * FROM audit ORDER BY ts DESC, id DESC LIMIT 1000").map((row) => ({ ...row, id: String(row.id) }));
  return state;
}
