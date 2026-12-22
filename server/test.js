// Vérifie les règles métier sur une base en mémoire : npm test
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";

process.env.DB_FILE = ":memory:";
process.env.PORT = "0";
for (const key of ["NODE_ENV", "SUPER_ADMIN_EMAIL", "SUPER_ADMIN_PASSWORD"]) delete process.env[key];
const { server } = await import("./index.js");
const { get } = await import("./db.js");
const { syncSuperAdminEmail } = await import("./auth.js");
const { ACCOUNTS } = await import("./demo.js");
if (!server.listening) await new Promise((resolve) => server.once("listening", resolve));
after(() => server.close());

const base = `http://localhost:${server.address().port}`;
async function call(cookie, method, url, body) {
  const res = await fetch(base + url, {
    method, redirect: "manual",
    headers: { cookie: cookie || "", "content-type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const raw = await res.text();
  const json = res.headers.get("content-type")?.includes("json");
  return { status: res.status, cookie: res.headers.get("set-cookie")?.split(";")[0], data: json ? JSON.parse(raw) : raw };
}
async function login(email, password) {
  const res = await call("", "POST", "/api/login", { email, password });
  assert.equal(res.status, 200, res.data.error);
  return res.cookie;
}
// act(qui, espace)("action", ...paramètres) renvoie { status, data }
const act = (cookie, space) => (name, ...args) => call(cookie, "POST", `/api/actions/${name}`, { space, args });
const cookies = Object.fromEntries(await Promise.all(ACCOUNTS.map(async (a) => [a.role, await login(a.email, a.password)])));
const student = act(cookies.student, "student"), teacher = act(cookies.teacher, "teacher");
const admin = act(cookies.admin, "admin"), boss = act(cookies["super-admin"], "super-admin");
const stateOf = async (cookie) => (await call(cookie, "GET", "/api/state")).data;
const userId = (email) => get("SELECT id FROM users WHERE email = ?", email).id;
const refused = async (promise, status, message) => { const r = await promise; assert.equal(r.status, status, message || r.data.error); assert.equal(r.data.ok, false); };
const accepted = async (promise, message) => { const r = await promise; assert.equal(r.data.ok, true, message || r.data.error); return r.data; };

const course = { title: "Git pour débuter", category: "DevOps & Cloud", level: "Débutant", hours: 4, modules: 1, description: "Apprendre à versionner son code pas à pas avec Git." };
const lesson = { title: "Premier commit", type: "text", minutes: 5, content: "Une leçon assez longue." };
const quiz = { title: "Quiz", type: "quiz", minutes: 5, quiz: { passMark: 50, questions: [{ text: "Quelle commande ?", options: ["git commit", "", "git nope"], correct: 0, explain: "commit" }] } };
async function draft() {
  const { id } = await accepted(teacher("save", course));
  const { id: module } = await accepted(teacher("addModule", id, "Bases"));
  await accepted(teacher("saveLesson", id, module, null, lesson));
  await accepted(teacher("saveLesson", id, module, null, quiz));
  return { id, module };
}
async function publish() {
  const { id } = await draft();
  await accepted(teacher("submit", id));
  await accepted(admin("forward", id));
  await accepted(boss("approve", id));
  return id;
}
const lessonsOf = (state, id) => state.catalog.find((c) => c.id === id).curriculum.flatMap((m) => m.lessons);

test("le serveur et la base ne sont pas téléchargeables", async () => {
  for (const url of ["/server/db.js", "/plateforme.db", "/package.json", "/.env", "/admin/../server/db.js", "/%2e%2e/package.json", "/admin/%2e%2e/server/db.js"]) {
    assert.equal((await call("", "GET", url)).status, 404, url);
  }
  for (const url of ["/", "/login.html", "/shared.js", "/student/", "/super-admin/index.html", "/assets/dropcours-mark.svg"]) {
    assert.equal((await call("", "GET", url)).status, 200, url);
  }
});

test("chacun agit seulement dans ses espaces", async () => {
  await refused(act("", "admin")("approve", 1), 401);
  await refused(act(cookies.student, "super-admin")("setRole", 2, "admin"), 403);
  await refused(act(cookies.teacher, "admin")("forward", 1), 403);
  await refused(act(cookies.admin, "super-admin")("approve", 1), 403);
  await refused(admin("setRole", userId("etudiant@dropcours.demo"), "admin"), 403);
  await refused(student("constructor"), 404);
});

test("chacun ne reçoit que les données auxquelles il a droit", async () => {
  const visitor = await stateOf("");
  assert.ok(visitor.catalog.length && visitor.catalog.every((c) => c.status === "approved" && !c.curriculum.length && !c.ownerEmail));
  assert.equal(visitor.directory.length + visitor.learners.length, 0);
  const s = await stateOf(cookies.student);
  assert.deepEqual(s.learners.map((l) => l.email), ["etudiant@dropcours.demo"]);
  assert.equal(s.directory.length + s.auditLog.length + Object.keys(s.access).length, 0);
  const quizzes = s.catalog.flatMap((c) => c.curriculum.flatMap((m) => m.lessons)).filter((l) => l.quiz);
  assert.ok(quizzes.length && quizzes.every((l) => l.quiz.questions.every((q) => q.correct === undefined && q.explain === undefined)), "réponses cachées");
  const t = await stateOf(cookies.teacher);
  assert.ok(t.catalog.every((c) => c.ownerEmail === "marc-antoine.dubois@dropcours.demo"));
  const a = await stateOf(cookies.admin);
  assert.ok(a.catalog.every((c) => c.status !== "draft") && !a.auditLog.length);
  for (const state of [visitor, s, t, a, await stateOf(cookies["super-admin"])]) assert.doesNotMatch(JSON.stringify({ ...state, demoAccounts: [] }), /\$2[aby]\$/, "aucun mot de passe");
});

test("l'inscription publique crée toujours un étudiant", async () => {
  const res = await call("", "POST", "/api/register", { name: "Eve Test", email: "Eve@test.fr", password: "motdepasse", role: "super-admin" });
  assert.equal(res.data.state.session.role, "student");
  assert.equal((await call("", "POST", "/api/register", { name: "Eve Test", email: "eve@test.fr", password: "motdepasse" })).status, 409);
  assert.equal((await call("", "POST", "/api/register", { name: "Court", email: "court@test.fr", password: "abc" })).status, 400);
});

test("un cours passe par l'admin, puis par le super-admin", async () => {
  await refused(teacher("save", { ...course, title: "Cours vide" }, null, true), 400, "un cours vide n'est pas soumis");
  assert.equal(get("SELECT COUNT(*) AS n FROM courses WHERE title = 'Cours vide'").n, 0, "rien n'est enregistré à moitié");
  const { id, module } = await draft();
  await refused(admin("forward", id), 409);
  await accepted(teacher("submit", id));
  await refused(teacher("save", course, id), 409, "verrouillé en validation");
  await refused(teacher("saveLesson", id, module, null, lesson), 409);
  await refused(admin("requestChanges", id, "court"), 400, "motif obligatoire");
  await accepted(admin("requestChanges", id, "Ajoutez une introduction."));
  await refused(boss("approve", id), 409);
  await accepted(teacher("submit", id));
  await accepted(admin("forward", id));
  await refused(admin("forward", id), 409);
  await accepted(boss("approve", id));
  await refused(teacher("remove", id), 403);
  const steps = (await stateOf(cookies.teacher)).catalog.find((c) => c.id === id).history.map((h) => h.action);
  assert.deepEqual(steps, ["create", "submit", "changes", "resubmit", "forward", "approve"]);
});

test("un formateur ne touche pas aux cours d'un autre", async () => {
  const other = get("SELECT id FROM courses WHERE owner_id = ?", userId("karim.benali@dropcours.demo")).id;
  await refused(teacher("save", course, other), 403);
  await refused(teacher("remove", other), 403);
  await refused(teacher("addModule", other, "Intrus"), 403);
});

test("l'étudiant s'inscrit, lit, passe le quiz et progresse", async () => {
  const { id: hidden } = await draft();
  await refused(student("enroll", hidden), 409, "cours non publié");
  const id = await publish();
  await refused(student("finishLesson", id, "x"), 403, "inscription requise");
  await refused(teacher("enroll", id), 403);
  const { state } = await accepted(student("enroll", id));
  await accepted(student("enroll", id), "s'inscrire deux fois ne change rien");
  const [text, evaluation] = lessonsOf(state, id);
  const progress = (s) => s.progress.find((p) => p.courseId === id).progress;
  assert.equal(progress((await accepted(student("finishLesson", id, text.id))).state), 50);
  await refused(student("finishLesson", id, evaluation.id), 400, "un quiz se passe");
  await refused(student("submitQuiz", id, evaluation.id, []), 400);
  await refused(student("submitQuiz", id, evaluation.id, [9]), 400);
  const failed = await accepted(student("submitQuiz", id, evaluation.id, [1]));
  assert.deepEqual([failed.score, failed.passed, progress(failed.state)], [0, false, 50]);
  const passed = await accepted(student("submitQuiz", id, evaluation.id, [0]));
  assert.deepEqual([passed.score, passed.passed, progress(passed.state)], [100, true, 100]);
  assert.equal(progress(await stateOf(cookies.teacher)), 100, "visible par le formateur");
});

test("le super-admin change les rôles et ne crée aucun compte", async () => {
  await refused(boss("createUser", {}), 404);
  const { id } = (await call("", "POST", "/api/register", { name: "Futur Admin", email: "futur@test.fr", password: "motdepasse" })) && get("SELECT id FROM users WHERE email = 'futur@test.fr'");
  const session = await login("futur@test.fr", "motdepasse");
  await refused(boss("setRole", id, "super-admin"), 400);
  await accepted(boss("setRole", id, "admin"));
  assert.equal((await stateOf(session)).session, null, "doit se reconnecter");
  const again = await stateOf(await login("futur@test.fr", "motdepasse"));
  assert.equal(again.session.role, "admin");
  await accepted(boss("setActive", id, false));
  assert.equal((await call("", "POST", "/api/login", { email: "futur@test.fr", password: "motdepasse" })).status, 403, "compte suspendu");
  await accepted(boss("deleteUser", id));
  assert.equal(get("SELECT 1 FROM users WHERE id = ?", id), undefined);
});

test("le super-admin et un formateur qui a des cours sont protégés", async () => {
  const self = userId("claire.lefevre@dropcours.demo"), owner = userId("marc-antoine.dubois@dropcours.demo");
  for (const action of [["setRole", self, "student"], ["setActive", self, false], ["deleteUser", self]]) await refused(boss(...action), 404);
  await refused(boss("setRole", owner, "student"), 409);
  await refused(boss("deleteUser", owner), 409);
});

test("le super-admin modifie ou supprime n'importe quel cours", async () => {
  const id = await publish();
  await accepted(student("enroll", id));
  await accepted(boss("save", { ...course, title: "Git avancé" }, id), "même publié");
  await refused(boss("save", { ...course, description: "" }, id), 400, "un cours en ligne reste complet");
  const [first] = (await stateOf(cookies["super-admin"])).catalog.find((c) => c.id === id).curriculum;
  await accepted(boss("saveLesson", id, first.id, first.lessons[0].id, { ...lesson, title: "Titre corrigé" }));
  await refused(boss("removeModule", id, first.id), 400, "un cours en ligne garde du contenu");
  await refused(admin("remove", id), 403);
  await accepted(boss("remove", id));
  assert.equal(get("SELECT COUNT(*) AS n FROM enrollments WHERE course_id = ?", Number(id)).n, 0);
});

test("les droits d'un admin sont appliqués par le serveur", async () => {
  const email = "thomas.girard@dropcours.demo";
  const { id } = await draft();
  await accepted(teacher("submit", id));
  await refused(admin("setPermissions", email, ["logs.view"]), 403);
  await accepted(boss("setPermissions", email, ["logs.view"]));
  await refused(admin("forward", id), 403);
  const state = await stateOf(cookies.admin);
  assert.equal(state.directory.length + state.learners.length + state.attempts.length, 0);
  assert.ok(state.auditLog.length);
  await accepted(boss("resetPermissions", email));
  await accepted(admin("forward", id));
});

test("changer son mot de passe demande l'ancien et ferme les autres sessions", async () => {
  const [first, second] = [await login("eve@test.fr", "motdepasse"), await login("eve@test.fr", "motdepasse")];
  await refused(act(first, "student")("changePassword", "faux", "nouveau-mdp"), 400);
  await accepted(act(first, "student")("changePassword", "motdepasse", "nouveau-mdp"));
  assert.ok((await stateOf(first)).session);
  assert.equal((await stateOf(second)).session, null);
  await login("eve@test.fr", "nouveau-mdp");
});

test("on ne lit que ses propres notifications", async () => {
  const mine = (await stateOf(cookies.teacher)).notifications;
  const admins = (await stateOf(cookies.admin)).notifications;
  await accepted(teacher("readNotifications", [mine[0].id, admins[0].id]));
  assert.equal((await stateOf(cookies.teacher)).notifications[0].readBy.length, 1);
  assert.equal(get("SELECT COUNT(*) AS n FROM notification_reads WHERE user_id = ?", userId("marc-antoine.dubois@dropcours.demo")).n, 1);
});

test("l'e-mail du super-admin suit la variable d'environnement", async () => {
  syncSuperAdminEmail("Patron@test.fr");
  await login("patron@test.fr", "superadmin123");
  assert.throws(() => syncSuperAdminEmail("eve@test.fr"), /déjà utilisée/);
  assert.throws(() => syncSuperAdminEmail("invalide"), /valide/);
});

test("la base est complétée même si un étudiant s'est inscrit avant", () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "dropcours-")), "test.db");
  const node = (code) => execFileSync(process.execPath, ["--input-type=module", "-e", code], {
    cwd: import.meta.dirname, env: { ...process.env, DB_FILE: file }, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  });
  node(`const { createUser } = await import("./auth.js"); createUser({ name: "Premier", email: "premier@test.fr", password: "motdepasse" }, "student");`);
  const result = `await import("./seed.js"); const { get } = await import("./db.js"); console.log(JSON.stringify(get("SELECT (SELECT COUNT(*) FROM users WHERE role = 'super-admin') AS boss, (SELECT COUNT(*) FROM users WHERE email = 'premier@test.fr') AS first, (SELECT COUNT(*) FROM courses) AS courses")))`;
  const read = () => JSON.parse(node(result).trim().split("\n").at(-1));
  assert.deepEqual(read(), { boss: 1, first: 1, courses: 7 });
  assert.deepEqual(read(), { boss: 1, first: 1, courses: 7 }, "relancer ne crée pas de doublon");
});

test("le super-admin peut fermer les inscriptions, et lui seul", async () => {
  const newcomer = { name: "Tardif", email: "tardif@test.fr", password: "motdepasse" };
  await refused(admin("setSignupOpen", false), 403);
  await accepted(boss("setSignupOpen", false));
  assert.equal((await call("", "POST", "/api/register", newcomer)).status, 403);
  await accepted(boss("setSignupOpen", true));
  assert.equal((await call("", "POST", "/api/register", newcomer)).status, 201);
});

test("chacun modifie son propre nom", async () => {
  const { state } = await accepted(teacher("updateName", "  Marc   Dubois "));
  assert.equal(state.session.name, "Marc Dubois");
  await refused(teacher("updateName", "M"), 400);
});
