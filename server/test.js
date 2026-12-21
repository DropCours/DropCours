// Vérifie les règles métier sur une base en mémoire : npm test
import assert from "node:assert/strict";
import { after, test } from "node:test";

process.env.DB_FILE = ":memory:";
process.env.PORT = "0";
await import("./seed.js");
const { server } = await import("./index.js");
const { get, run } = await import("./db.js");
const { syncSuperAdminEmail } = await import("./auth.js");
if (!server.listening) await new Promise((resolve) => server.once("listening", resolve));
after(() => server.close());

const base = `http://localhost:${server.address().port}`;
async function call(cookie, method, url, body) {
  const res = await fetch(base + url, {
    method,
    redirect: "manual",
    headers: { cookie: cookie || "", "content-type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const raw = await res.text();
  const json = res.headers.get("content-type")?.includes("json");
  return { status: res.status, headers: res.headers, data: json ? JSON.parse(raw) : raw };
}
async function login(name, password = "dropcours-demo") {
  const res = await call("", "POST", "/api/login", { email: `${name}@dropcours.test`, password });
  assert.equal(res.status, 200);
  return res.headers.get("set-cookie").split(";")[0];
}
const [boss, admin, teacher, student] = await Promise.all(["superadmin", "admin", "teacher", "student"].map((n) => login(n)));
const status = async (...args) => (await call(...args)).status;
const lesson = { module: "Bases", title: "Leçon", duration: 5, content: "## Titre\n<script>alert(1)</script><img src=x onerror=alert(1)>" };
const course = { title: "Git", description: "Versionner son code.", category: "Outils", level: "Débutant" };

test("chaque rôle reste dans son espace", async () => {
  assert.equal(await status("", "GET", "/api/admin/stats"), 401);
  assert.equal(await status(student, "GET", "/api/admin/stats"), 403);
  assert.equal(await status(teacher, "GET", "/api/student/courses"), 403);
  assert.equal(await status(admin, "GET", "/api/teacher/courses"), 403);
  assert.equal((await call(student, "GET", "/super-admin")).headers.get("location"), "/student");
  assert.equal((await call("", "GET", "/admin")).headers.get("location"), "/connexion");
});

test("le code serveur et la base ne sont pas accessibles", async () => {
  for (const url of ["/server/db.js", "/dropcours.db", "/package.json", "/dashboards/../server/db.js"]) {
    assert.equal(await status("", "GET", url), 404);
  }
});

test("l'inscription publique crée toujours un étudiant", async () => {
  const res = await call("", "POST", "/api/register", { name: "Eve", email: "eve@dropcours.test", password: "motdepasse", role: "super_admin" });
  assert.equal(res.status, 201);
  assert.equal(get("SELECT role FROM users WHERE email = 'eve@dropcours.test'").role, "student");
  assert.equal(await status("", "POST", "/api/register", { name: "Eve", email: "EVE@dropcours.test", password: "motdepasse" }), 409);
});

test("le super-admin ne crée pas de compte, il change les rôles", async () => {
  const account = { name: "Nouveau", email: "nouveau@dropcours.test", password: "motdepasse", role: "student" };
  for (const role of ["admin", "teacher", "student"]) {
    assert.equal(await status(boss, "POST", "/api/admin/users", { ...account, role }), 403);
  }
  assert.equal(await status(admin, "POST", "/api/admin/users", { ...account, role: "admin" }), 403);
  const { id } = (await call(admin, "POST", "/api/admin/users", account)).data;
  const url = `/api/super-admin/users/${id}`;
  const session = await login("nouveau", "motdepasse");

  assert.equal(await status(admin, "PATCH", `${url}/role`, { role: "admin" }), 403);
  assert.equal(await status(boss, "PATCH", `${url}/role`, { role: "super_admin" }), 400);
  assert.equal(await status(boss, "PATCH", `${url}/role`, { role: "admin" }), 204);
  assert.equal(await status(session, "GET", "/api/me"), 401, "doit se reconnecter");
  assert.equal(await status(await login("nouveau", "motdepasse"), "GET", "/api/admin/stats"), 200);
  assert.equal(await status(admin, "PATCH", `/api/admin/users/${id}`, { active: false }), 403, "un admin ne gère pas un admin");
  assert.equal(await status(admin, "DELETE", url), 403);
  assert.equal(await status(boss, "DELETE", url), 204);
});

test("personne ne peut modifier le super-admin", async () => {
  assert.equal(await status(boss, "PATCH", "/api/super-admin/users/1/role", { role: "student" }), 404);
  assert.equal(await status(boss, "DELETE", "/api/super-admin/users/1"), 404);
  assert.equal(await status(boss, "PATCH", "/api/admin/users/1", { active: false }), 403);
});

test("un enseignant qui a des cours ne change pas de rôle et n'est pas supprimé", async () => {
  const { id } = get("SELECT id FROM users WHERE email = 'teacher@dropcours.test'");
  assert.equal(await status(boss, "PATCH", `/api/super-admin/users/${id}/role`, { role: "student" }), 409);
  assert.equal(await status(boss, "DELETE", `/api/super-admin/users/${id}`), 409);
});

test("seul le super-admin modifie ou supprime n'importe quel cours", async () => {
  const { id } = (await call(teacher, "POST", "/api/teacher/courses", course)).data;
  const url = `/api/super-admin/courses/${id}`;
  const lessonId = (await call(boss, "POST", `${url}/lessons`, lesson)).data.id;
  assert.equal(await status(boss, "GET", `/api/admin/courses/${id}`), 200, "il voit aussi les brouillons");
  await call(teacher, "POST", `/api/teacher/courses/${id}/submit`);
  await call(admin, "POST", `/api/admin/courses/${id}/publish`);
  await call(student, "POST", `/api/student/courses/${id}/enroll`);
  await call(student, "PUT", `/api/student/lessons/${lessonId}/done`);

  const change = { ...course, title: "Git avancé", teacher: "teacher@dropcours.test" };
  assert.equal(await status(admin, "PUT", url, change), 403);
  assert.equal(await status(boss, "PUT", url, { ...change, teacher: "student@dropcours.test" }), 400);
  assert.equal(await status(boss, "PUT", url, change), 204, "même publié");
  assert.equal(get("SELECT title FROM courses WHERE id = ?", id).title, "Git avancé");
  assert.equal(await status(boss, "PUT", `/api/super-admin/lessons/${lessonId}`, { ...lesson, title: "Revue" }), 204);
  assert.equal(await status(boss, "DELETE", `/api/super-admin/lessons/${lessonId}`), 409, "dernière leçon d'un cours publié");
  assert.equal(await status(admin, "DELETE", url), 403);
  assert.equal(await status(boss, "DELETE", url), 204);
  assert.equal(get("SELECT COUNT(*) AS n FROM enrollments WHERE course_id = ?", id).n, 0);
  assert.equal(get("SELECT COUNT(*) AS n FROM completions WHERE lesson_id = ?", lessonId).n, 0);
});

test("supprimer un étudiant efface ses inscriptions et sa progression", async () => {
  const { id } = (await call(admin, "POST", "/api/admin/users", { name: "Léa", email: "lea@dropcours.test", password: "motdepasse", role: "student" })).data;
  const lea = await login("lea", "motdepasse");
  const target = get("SELECT l.id, l.course_id FROM lessons l JOIN courses c ON c.id = l.course_id WHERE c.status = 'published' LIMIT 1");
  await call(lea, "POST", `/api/student/courses/${target.course_id}/enroll`);
  assert.equal(await status(lea, "PUT", `/api/student/lessons/${target.id}/done`), 204);
  assert.equal(await status(boss, "DELETE", `/api/super-admin/users/${id}`), 204);
  assert.equal(await status(lea, "GET", "/api/me"), 401);
  assert.equal(get("SELECT COUNT(*) AS n FROM completions WHERE student_id = ?", id).n, 0);
});

test("suspendre un compte le déconnecte et bloque sa connexion", async () => {
  const eve = await login("eve", "motdepasse");
  const { id } = get("SELECT id FROM users WHERE email = 'eve@dropcours.test'");
  assert.equal(await status(admin, "PATCH", `/api/admin/users/${id}`, { active: false }), 204);
  assert.equal(await status(eve, "GET", "/api/me"), 401);
  assert.equal(await status("", "POST", "/api/login", { email: "eve@dropcours.test", password: "motdepasse" }), 403);
});

test("un cours suit le cycle brouillon, validation, publication, inscription, progression", async () => {
  const { id } = (await call(teacher, "POST", "/api/teacher/courses", course)).data;
  const url = `/api/teacher/courses/${id}`;
  assert.equal(await status(teacher, "POST", `${url}/submit`), 409, "pas de cours vide");
  const lessonId = (await call(teacher, "POST", `${url}/lessons`, lesson)).data.id;
  assert.equal(await status(admin, "GET", `/api/admin/courses/${id}`), 404, "brouillon privé");
  assert.equal(await status(student, "POST", `/api/student/courses/${id}/enroll`), 404, "pas encore publié");

  assert.equal(await status(teacher, "POST", `${url}/submit`), 204);
  assert.equal(await status(teacher, "PUT", url, course), 409, "verrouillé en attente");
  assert.equal(await status(admin, "POST", `/api/admin/courses/${id}/reject`, {}), 400, "motif obligatoire");
  assert.equal(await status(admin, "POST", `/api/admin/courses/${id}/reject`, { reason: "À compléter" }), 204);
  assert.equal(await status(admin, "POST", `/api/admin/courses/${id}/publish`), 409, "à resoumettre d'abord");
  assert.equal(await status(teacher, "PUT", url, course), 204, "modifiable après refus");
  assert.equal(await status(teacher, "POST", `${url}/submit`), 204);
  assert.equal(await status(admin, "POST", `/api/admin/courses/${id}/publish`), 204);
  assert.equal(await status(teacher, "DELETE", `/api/teacher/lessons/${lessonId}`), 409, "verrouillé une fois publié");

  assert.equal(await status(student, "GET", `/api/student/courses/${id}`), 403, "inscription requise");
  assert.equal(await status(student, "PUT", `/api/student/lessons/${lessonId}/done`), 403);
  assert.equal(await status(student, "POST", `/api/student/courses/${id}/enroll`), 204);
  assert.equal(await status(student, "PUT", `/api/student/lessons/${lessonId}/done`), 204);
  assert.equal(await status(student, "PUT", `/api/student/lessons/${lessonId}/done`), 204, "sans doublon");
  const read = (await call(student, "GET", `/api/student/courses/${id}`)).data;
  assert.equal(read.lessons[0].done, true);
  assert.doesNotMatch(read.lessons[0].html, /script|onerror/);
  assert.equal((await call(teacher, "GET", url)).data.students[0].done, 1);

  assert.equal(await status(admin, "POST", `/api/admin/courses/${id}/reject`, { reason: "Erreur" }), 204);
  assert.equal(await status(student, "GET", `/api/student/courses/${id}`), 409, "retiré le temps de la correction");
  assert.equal(await status(teacher, "DELETE", url), 409, "des étudiants sont inscrits");
});

test("un enseignant ne voit pas les cours d'un autre", async () => {
  await call(admin, "POST", "/api/admin/users", { name: "Autre", email: "autre@dropcours.test", password: "motdepasse", role: "teacher" });
  const other = await login("autre", "motdepasse");
  const lessonId = get("SELECT id FROM lessons LIMIT 1").id;
  run("UPDATE courses SET status = 'draft' WHERE id = 1");
  assert.equal(await status(other, "GET", "/api/teacher/courses/1"), 404);
  assert.equal(await status(other, "PUT", `/api/teacher/lessons/${lessonId}`, lesson), 404);
});

test("changer son mot de passe demande l'ancien", async () => {
  assert.equal(await status(student, "PUT", "/api/me/password", { current: "faux", password: "nouveau-mdp" }), 400);
  assert.equal(await status(student, "PUT", "/api/me/password", { current: "dropcours-demo", password: "nouveau-mdp" }), 204);
  assert.equal(await status(student, "GET", "/api/me"), 401, "ancienne session fermée");
  await login("student", "nouveau-mdp");
});

test("l'e-mail du super-admin suit la variable d'environnement", async () => {
  syncSuperAdminEmail("Patron@dropcours.test");
  await login("patron");
  assert.equal(await status("", "POST", "/api/login", { email: "superadmin@dropcours.test", password: "dropcours-demo" }), 401);
  assert.throws(() => syncSuperAdminEmail("admin@dropcours.test"), /déjà utilisée/);
  assert.throws(() => syncSuperAdminEmail("invalide"), /invalide/);
});
