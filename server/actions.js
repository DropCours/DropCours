// Toutes les actions possibles, avec leurs règles métier.
// Le navigateur envoie seulement le nom de l'action et ses paramètres : qui agit est lu dans la session.
import { randomBytes } from "node:crypto";
import { get, run } from "./db.js";
import { hashPassword, passwordMatches } from "./auth.js";
import {
  audit, can, check, checkComplete, cleanCourse, cleanLesson, cleanName, DEFAULT_PERMS, EDITABLE, PERMISSIONS, permsOf, SPACES,
} from "./rules.js";

const DAY = 24 * 60 * 60 * 1000;
const newId = (prefix) => `${prefix}-${randomBytes(6).toString("hex")}`;

/* ---------- Outils ---------- */

function findCourse(id) {
  const course = get("SELECT * FROM courses WHERE id = ?", Number(id) || 0);
  check(course, "Ce cours est introuvable.", 404);
  return { ...course, curriculum: JSON.parse(course.curriculum) };
}

// Le formateur modifie ses propres cours tant qu'ils ne sont ni en validation ni publiés.
// Le super-admin peut tout modifier.
function findEditableCourse({ user, space }, id) {
  const course = findCourse(id);
  if (space === "super-admin") return course;
  check(space === "teacher" && course.owner_id === user.id, "Seul le formateur du cours peut le modifier.", 403);
  check(EDITABLE.includes(course.status), "Ce cours est en cours de validation ou publié : il ne peut plus être modifié.", 409);
  return course;
}

function addHistory({ user, space }, courseId, action, note = "") {
  run("INSERT INTO history VALUES (?, ?, ?, ?, ?, ?)", courseId, Date.now(), user.name, space, action, note);
}

function notify({ role = null, userId = null }, text, courseId = null) {
  run("INSERT INTO notifications (ts, to_role, to_user, text, course_id) VALUES (?, ?, ?, ?, ?)", Date.now(), role, userId, text, courseId);
}

function saveCurriculum(course) {
  if (!EDITABLE.includes(course.status)) checkComplete(course, course.curriculum);
  run("UPDATE courses SET curriculum = ?, updated_at = ? WHERE id = ?", JSON.stringify(course.curriculum), Date.now(), course.id);
}

function setStatus(course, status, reason = "") {
  run("UPDATE courses SET status = ?, reason = ?, updated_at = ? WHERE id = ?", status, reason, Date.now(), course.id);
}

function submitCourse(actor, course) {
  checkComplete(course, course.curriculum);
  const again = course.status !== "draft";
  setStatus(course, "submitted");
  addHistory(actor, course.id, again ? "resubmit" : "submit");
  notify({ role: "admin" }, `${again ? "Cours resoumis" : "Nouveau cours soumis"} : ${course.title} (${actor.user.name}).`, course.id);
  audit(actor.user, "course", again ? "Cours soumis à nouveau" : "Cours soumis", course.title);
}

function findModule(course, id) {
  const module = course.curriculum.find((m) => m.id === id);
  check(module, "Ce module est introuvable.", 404);
  return module;
}

function cleanReason(value) {
  const reason = String(value ?? "").trim().slice(0, 1000);
  check(reason.length >= 10, "Expliquez votre décision (10 caractères minimum).");
  return reason;
}

function moduleTitle(value) {
  const title = String(value ?? "").trim().slice(0, 120);
  check(title.length >= 3, "Donnez un titre d’au moins 3 caractères au module.");
  return title;
}

const clamp = (index, max) => Math.max(0, Math.min(max, Math.round(Number(index)) || 0));

function onlySuperAdmin({ space }) {
  check(space === "super-admin", "Action réservée au Super Admin.", 403);
}

// Le compte super-admin n'est jamais modifiable depuis le site.
function findUser(id) {
  const user = get("SELECT * FROM users WHERE id = ? AND role != 'super-admin'", Number(id) || 0);
  check(user, "Cet utilisateur est introuvable.", 404);
  return user;
}

// Un cours a toujours un formateur.
function checkHasNoCourse(user) {
  check(!get("SELECT 1 FROM courses WHERE owner_id = ?", user.id), "Ce formateur a encore des cours. Supprimez-les d’abord.", 409);
}

function findEnrollment({ user }, courseId, lessonId) {
  const enrolled = user.role === "student"
    && get("SELECT 1 FROM enrollments WHERE student_id = ? AND course_id = ?", user.id, Number(courseId) || 0);
  check(enrolled, "Vous n’êtes pas inscrit à ce cours.", 403);
  const course = findCourse(courseId);
  check(course.status === "approved", "Ce cours n’est pas disponible.", 409);
  const lesson = course.curriculum.flatMap((module) => module.lessons).find((l) => l.id === lessonId);
  check(lesson, "Cette leçon est introuvable.", 404);
  return { course, lesson };
}

function touchProgress(user, course, lesson, completed) {
  if (completed) run("INSERT OR IGNORE INTO completions VALUES (?, ?, ?)", user.id, course.id, lesson.id);
  run("UPDATE enrollments SET last_active = ?, last_lesson_id = ? WHERE student_id = ? AND course_id = ?", Date.now(), lesson.id, user.id, course.id);
}

/* ---------- Actions ---------- */

export const actions = {
  /* Cours : brouillon → soumis → vérifié par un admin → publié par le super-admin */
  save(actor, data, id, andSubmit) {
    const fields = cleanCourse(data);
    const values = [fields.title, fields.category, fields.level, fields.hours, fields.modules, fields.description, fields.objectives];
    if (!id) {
      check(actor.space === "teacher", "La création de cours se fait depuis l’espace Formateur.", 403);
      const now = Date.now();
      id = run(
        `INSERT INTO courses (title, category, level, hours, modules, description, objectives, owner_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, ...values, actor.user.id, now, now).lastInsertRowid;
      addHistory(actor, id, "create");
      audit(actor.user, "course", "Brouillon créé", fields.title);
    } else {
      const course = findEditableCourse(actor, id);
      if (!EDITABLE.includes(course.status)) checkComplete(fields, course.curriculum);
      run(
        `UPDATE courses SET title = ?, category = ?, level = ?, hours = ?, modules = ?, description = ?, objectives = ?, updated_at = ?
         WHERE id = ?`, ...values, Date.now(), course.id);
      if (course.status !== "draft") addHistory(actor, course.id, "edit");
      if (actor.space === "super-admin") audit(actor.user, "course", "Cours modifié", fields.title);
    }
    if (andSubmit) actions.submit(actor, id);
    return { id: String(id) };
  },
  submit(actor, id) {
    const course = findCourse(id);
    check(actor.space === "teacher" && course.owner_id === actor.user.id, "Seul le formateur du cours peut le soumettre.", 403);
    check(EDITABLE.includes(course.status), "Ce cours a déjà été soumis.", 409);
    submitCourse(actor, course);
  },
  remove(actor, id) {
    const course = findCourse(id);
    if (actor.space !== "super-admin") {
      check(course.owner_id === actor.user.id && course.status === "draft", "Seuls vos brouillons peuvent être supprimés.", 403);
    } else if (course.owner_id !== actor.user.id) {
      notify({ userId: course.owner_id }, `« ${course.title} » a été supprimé par le Super Admin.`);
    }
    run("DELETE FROM courses WHERE id = ?", course.id);
    audit(actor.user, "course", "Cours supprimé", course.title);
  },
  forward(actor, id) {
    const course = findCourse(id);
    check(actor.space === "admin", "Action réservée à l’administration.", 403);
    check(can(actor.user, "courses.review"), "Votre compte n’a pas le droit de vérifier les cours. Contactez un Super Admin.", 403);
    check(course.status === "submitted", "Ce cours n’est plus en attente de vérification.", 409);
    setStatus(course, "reviewed");
    addHistory(actor, course.id, "forward");
    notify({ role: "super-admin" }, `Prêt à approuver : ${course.title}, vérifié par ${actor.user.name}.`, course.id);
    notify({ userId: course.owner_id }, `« ${course.title} » a passé la vérification et attend l’approbation finale.`, course.id);
    audit(actor.user, "course", "Cours transmis au Super Admin", course.title);
  },
  requestChanges(actor, id, value) {
    const course = findCourse(id);
    const allowed = { admin: ["submitted"], "super-admin": ["submitted", "reviewed"] }[actor.space] || [];
    if (actor.space === "admin") check(can(actor.user, "courses.review"), "Votre compte n’a pas le droit de vérifier les cours.", 403);
    check(allowed.includes(course.status), "Vous ne pouvez pas demander de modifications sur ce cours.", 409);
    const reason = cleanReason(value);
    setStatus(course, "changes_requested", reason);
    addHistory(actor, course.id, "changes", reason);
    notify({ userId: course.owner_id }, `Modifications demandées sur « ${course.title} » : ${reason}`, course.id);
    audit(actor.user, "course", "Modifications demandées", course.title, reason);
  },
  approve(actor, id) {
    onlySuperAdmin(actor);
    const course = findCourse(id);
    check(["submitted", "reviewed"].includes(course.status), "Ce cours n’est plus en attente d’approbation.", 409);
    setStatus(course, "approved");
    addHistory(actor, course.id, "approve");
    notify({ userId: course.owner_id }, `Bonne nouvelle : « ${course.title} » est publié.`, course.id);
    notify({ role: "admin" }, `« ${course.title} » a été approuvé et publié.`, course.id);
    audit(actor.user, "course", "Cours publié", course.title);
  },
  reject(actor, id, value) {
    onlySuperAdmin(actor);
    const course = findCourse(id);
    check(["submitted", "reviewed"].includes(course.status), "Ce cours n’est plus en attente d’approbation.", 409);
    const reason = cleanReason(value);
    setStatus(course, "rejected", reason);
    addHistory(actor, course.id, "reject", reason);
    notify({ userId: course.owner_id }, `« ${course.title} » a été refusé : ${reason}`, course.id);
    audit(actor.user, "course", "Cours refusé", course.title, reason);
  },

  /* Contenu : modules et leçons */
  addModule(actor, courseId, title) {
    const course = findEditableCourse(actor, courseId);
    check(EDITABLE.includes(course.status), "Un cours publié ne peut pas recevoir de module vide.", 409);
    check(course.curriculum.length < 50, "Un cours ne peut pas dépasser 50 modules.");
    const module = { id: newId("m"), title: moduleTitle(title), lessons: [] };
    course.curriculum.push(module);
    saveCurriculum(course);
    return { id: module.id };
  },
  renameModule(actor, courseId, moduleId, title) {
    const course = findEditableCourse(actor, courseId);
    findModule(course, moduleId).title = moduleTitle(title);
    saveCurriculum(course);
  },
  removeModule(actor, courseId, moduleId) {
    const course = findEditableCourse(actor, courseId);
    const module = findModule(course, moduleId);
    course.curriculum = course.curriculum.filter((m) => m !== module);
    saveCurriculum(course);
    audit(actor.user, "course", "Module supprimé", course.title, module.title);
  },
  moveModule(actor, courseId, moduleId, toIndex) {
    const course = findEditableCourse(actor, courseId);
    const module = findModule(course, moduleId);
    course.curriculum = course.curriculum.filter((m) => m !== module);
    course.curriculum.splice(clamp(toIndex, course.curriculum.length), 0, module);
    saveCurriculum(course);
  },
  saveLesson(actor, courseId, moduleId, lessonId, data) {
    const course = findEditableCourse(actor, courseId);
    const { lessons } = findModule(course, moduleId);
    const lesson = cleanLesson(data);
    if (lessonId) {
      const index = lessons.findIndex((l) => l.id === lessonId);
      check(index >= 0, "Cette leçon est introuvable.", 404);
      lessons[index] = { ...lesson, id: lessonId };
    } else {
      check(lessons.length < 100, "Un module ne peut pas dépasser 100 leçons.");
      lessons.push({ ...lesson, id: newId("l") });
    }
    saveCurriculum(course);
    audit(actor.user, "course", lessonId ? "Leçon modifiée" : "Leçon ajoutée", course.title, lesson.title);
  },
  removeLesson(actor, courseId, moduleId, lessonId) {
    const course = findEditableCourse(actor, courseId);
    const module = findModule(course, moduleId);
    const lesson = module.lessons.find((l) => l.id === lessonId);
    check(lesson, "Cette leçon est introuvable.", 404);
    module.lessons = module.lessons.filter((l) => l !== lesson);
    saveCurriculum(course);
    audit(actor.user, "course", "Leçon supprimée", course.title, lesson.title);
  },
  moveLesson(actor, courseId, lessonId, toModuleId, toIndex) {
    const course = findEditableCourse(actor, courseId);
    const from = course.curriculum.find((m) => m.lessons.some((l) => l.id === lessonId));
    check(from, "Cette leçon est introuvable.", 404);
    const to = findModule(course, toModuleId);
    const index = from.lessons.findIndex((l) => l.id === lessonId);
    const [lesson] = from.lessons.splice(index, 1);
    // La position demandée est exprimée avant le retrait de la leçon.
    const target = from === to && index < toIndex ? toIndex - 1 : toIndex;
    to.lessons.splice(clamp(target, to.lessons.length), 0, lesson);
    saveCurriculum(course);
  },

  /* Étudiant */
  enroll(actor, courseId) {
    check(actor.user.role === "student", "Seul un étudiant peut s’inscrire à un cours.", 403);
    const course = findCourse(courseId);
    check(course.status === "approved", "Ce cours n’est pas disponible.", 409);
    const now = Date.now();
    const { changes } = run("INSERT OR IGNORE INTO enrollments (student_id, course_id, enrolled_at, last_active) VALUES (?, ?, ?, ?)", actor.user.id, course.id, now, now);
    if (!changes) return;
    notify({ userId: course.owner_id }, `${actor.user.name} s’est inscrit(e) à « ${course.title} ».`, course.id);
    audit(actor.user, "student", "Inscription", actor.user.name, course.title);
  },
  finishLesson(actor, courseId, lessonId) {
    const { course, lesson } = findEnrollment(actor, courseId, lessonId);
    check(lesson.type !== "quiz", "Répondez au quiz pour valider cette leçon.");
    touchProgress(actor.user, course, lesson, true);
  },
  // Le quiz est corrigé ici : les bonnes réponses ne sont envoyées qu'après la tentative.
  submitQuiz(actor, courseId, lessonId, answers) {
    const { course, lesson } = findEnrollment(actor, courseId, lessonId);
    check(lesson.type === "quiz", "Cette leçon n’est pas un quiz.");
    const { questions, passMark } = lesson.quiz;
    check(Array.isArray(answers) && answers.length === questions.length
      && answers.every((a, i) => Number.isInteger(a) && a >= 0 && a < questions[i].options.length), "Répondez à toutes les questions avant de valider.");
    const right = questions.filter((q, i) => answers[i] === q.correct).length;
    const score = Math.round((right / questions.length) * 100);
    run("INSERT INTO attempts (student_id, course_id, lesson_id, answers, score, ts) VALUES (?, ?, ?, ?, ?, ?)",
      actor.user.id, course.id, lesson.id, JSON.stringify(answers), score, Date.now());
    touchProgress(actor.user, course, lesson, score >= passMark);
    return { score, right, total: questions.length, passed: score >= passMark, answers, corrections: questions.map(({ correct, explain }) => ({ correct, explain })) };
  },
  remind(actor, learnerId, courseId) {
    check(can(actor.user, "students.view"), "Vous n’avez pas accès au suivi des étudiants.", 403);
    const course = findCourse(courseId);
    check(actor.user.role !== "teacher" || course.owner_id === actor.user.id, "Cet étudiant n’est pas inscrit à l’un de vos cours.", 403);
    const row = get("SELECT e.*, u.name FROM enrollments e JOIN users u ON u.id = e.student_id WHERE student_id = ? AND course_id = ?", Number(learnerId) || 0, course.id);
    check(row, "Inscription introuvable.", 404);
    check(Date.now() - row.reminder_at >= DAY, "Un rappel a déjà été envoyé dans les dernières 24 heures.", 409);
    run("UPDATE enrollments SET reminder_at = ? WHERE student_id = ? AND course_id = ?", Date.now(), row.student_id, course.id);
    audit(actor.user, "student", "Rappel envoyé", row.name, course.title);
    return { message: `Rappel envoyé à ${row.name}.` };
  },

  /* Mon compte */
  updateName({ user }, value) {
    const name = cleanName(value);
    run("UPDATE users SET name = ? WHERE id = ?", name, user.id);
    audit(user, "profile", "Profil modifié", name);
    return { name };
  },
  changePassword({ user, token }, current, next) {
    check(passwordMatches(current, user), "Le mot de passe actuel est incorrect.");
    run("UPDATE users SET password = ? WHERE id = ?", hashPassword(next), user.id);
    run("DELETE FROM sessions WHERE user_id = ? AND token != ?", user.id, token); // déconnecte les autres appareils
    audit(user, "auth", "Mot de passe modifié");
  },
  readNotifications({ user }, ids) {
    check(Array.isArray(ids), "Liste de notifications invalide.");
    for (const id of ids.slice(0, 200)) {
      const row = get("SELECT id FROM notifications WHERE id = ? AND (to_user = ? OR to_role IN (SELECT value FROM json_each(?)))",
        Number(id) || 0, user.id, JSON.stringify(SPACES[user.role]));
      if (row) run("INSERT OR IGNORE INTO notification_reads VALUES (?, ?)", row.id, user.id);
    }
  },
  logExport({ user }, name, count) {
    check(can(user, "export.csv"), "Votre compte n’a pas le droit d’exporter des données.", 403);
    audit(user, "data", "Export CSV", String(name).slice(0, 120), `${Number(count) || 0} ligne(s)`);
  },

  /* Super-admin : il ne crée aucun compte, il gère ceux qui existent */
  setRole(actor, userId, role) {
    onlySuperAdmin(actor);
    const user = findUser(userId);
    check(["student", "teacher", "admin"].includes(role), "Rôle invalide.");
    if (role === user.role) return;
    checkHasNoCourse(user);
    run("UPDATE users SET role = ?, perms = NULL WHERE id = ?", role, user.id);
    run("DELETE FROM sessions WHERE user_id = ?", user.id); // il se reconnecte dans son nouvel espace
    audit(actor.user, "access", "Rôle modifié", user.name, `${user.role} → ${role}`);
  },
  setActive(actor, userId, active) {
    onlySuperAdmin(actor);
    const user = findUser(userId);
    run("UPDATE users SET active = ? WHERE id = ?", active ? 1 : 0, user.id);
    if (!active) run("DELETE FROM sessions WHERE user_id = ?", user.id);
    audit(actor.user, "access", active ? "Compte réactivé" : "Compte suspendu", user.name);
  },
  deleteUser(actor, userId) {
    onlySuperAdmin(actor);
    const user = findUser(userId);
    checkHasNoCourse(user);
    run("DELETE FROM users WHERE id = ?", user.id); // inscriptions, progression et sessions suivent
    audit(actor.user, "access", "Compte supprimé", user.name, user.email);
  },
  setSignupOpen(actor, open) {
    onlySuperAdmin(actor);
    run("INSERT OR REPLACE INTO settings VALUES ('signup_open', ?)", open ? "1" : "0");
    audit(actor.user, "access", open ? "Inscriptions ouvertes" : "Inscriptions fermées");
  },
  setPermissions(actor, email, perms) {
    onlySuperAdmin(actor);
    const user = get("SELECT * FROM users WHERE email = ? AND role = 'admin'", String(email));
    check(user, "Cet administrateur est introuvable.", 404);
    check(Array.isArray(perms), "Liste de droits invalide.");
    const next = Object.keys(PERMISSIONS).filter((p) => perms.includes(p));
    const previous = permsOf(user);
    const labels = (list) => list.map((p) => PERMISSIONS[p]).join(", ");
    const added = labels(next.filter((p) => !previous.includes(p)));
    const removed = labels(previous.filter((p) => !next.includes(p)));
    if (!added && !removed) return { unchanged: true };
    run("UPDATE users SET perms = ? WHERE id = ?", JSON.stringify(next), user.id);
    const detail = [added && `Accordé : ${added}`, removed && `Retiré : ${removed}`].filter(Boolean).join(" · ");
    notify({ userId: user.id }, `Vos droits d’administration ont été modifiés. ${detail}.`);
    audit(actor.user, "access", "Droits modifiés", user.name, detail);
  },
  resetPermissions: (actor, email) => actions.setPermissions(actor, email, DEFAULT_PERMS),
};
