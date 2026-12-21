// Espace du super-admin et de l'admin.
// L'admin crée les comptes. Le super-admin change les rôles, et modifie ou supprime tout.
import { api, badge, button, byModule, courseFields, date, esc, header, lessonFields, openForm, stats, table, toast } from "./common.js";

const LABELS = { teacher: "enseignant", student: "étudiant" };
const ROLES = [["student", "Étudiant"], ["teacher", "Enseignant"], ["admin", "Admin"]];

export default function (user) {
  const isSuper = user.role === "super_admin";

  const courseRow = (course) => [
    `<a class="text-link" href="#cours/${course.id}">${esc(course.title)}</a>`,
    esc(course.teacher), course.lessons, course.students, badge(course.status),
  ];
  const COURSE_COLUMNS = ["Cours", "Enseignant", "Leçons", "Inscrits", "Statut"];

  const activeBadge = (u) => `<span class="badge badge-${u.active ? "published" : "rejected"}">${u.active ? "Actif" : "Suspendu"}</span>`;
  const activeButton = (u) => button(u.active ? "Suspendre" : "Réactiver", "setActive", { id: u.id, name: u.name, active: u.active ? "" : "1" });

  async function allUsersView() {
    const users = await api("GET", "/super-admin/users");
    return header("Utilisateurs", "Pour nommer un admin, changez le rôle d'un compte existant.") +
      table(["Nom", "Rôle", "Statut", ""], users.map((u) => [
        `<strong>${esc(u.name)}</strong><br><span class="muted">${esc(u.email)}</span>`,
        Object.fromEntries(ROLES)[u.role], activeBadge(u),
        button("Changer le rôle", "changeRole", { id: u.id, name: u.name, role: u.role }) + " " + activeButton(u) + " " +
          button("Supprimer", "deleteUser", { id: u.id, name: u.name }),
      ]), "Aucun utilisateur pour l'instant.");
  }

  async function usersView(role, title) {
    const users = await api("GET", `/admin/users/${role}`);
    return header(title, "", button(`Ajouter un ${LABELS[role]}`, "addUser", { role }, "primary")) +
      table(["Nom", "E-mail", "Créé le", "Statut", ""], users.map((u) => [
        esc(u.name), esc(u.email), date(u.created_at),
        activeBadge(u), activeButton(u),
      ]), "Aucun compte pour l'instant.");
  }

  const views = {
    async accueil() {
      const [data, courses] = await Promise.all([api("GET", "/admin/stats"), api("GET", "/admin/courses")]);
      return header(`Bonjour ${user.name}`) +
        stats([
          ...(isSuper ? [["Admins", data.admins]] : []),
          ["Enseignants", data.teachers], ["Étudiants", data.students],
          ["Cours publiés", data.published], ["Inscriptions", data.enrollments],
        ]) +
        `<h2>Cours à valider</h2>` +
        table(COURSE_COLUMNS, courses.filter((c) => c.status === "pending").map(courseRow), "Aucun cours en attente de validation.");
    },
    ...(isSuper ? { utilisateurs: allUsersView } : {
      enseignants: () => usersView("teacher", "Enseignants"),
      etudiants: () => usersView("student", "Étudiants"),
    }),
    async cours(id) {
      if (!id) {
        return header("Cours", isSuper ? "" : "Les brouillons n'apparaissent qu'une fois soumis par l'enseignant.") +
          table(COURSE_COLUMNS, (await api("GET", "/admin/courses")).map(courseRow), "Aucun cours soumis pour l'instant.");
      }
      const course = await api("GET", `/admin/courses/${id}`);
      const actions = {
        pending: button("Demander une correction", "reject", { id }) + button("Publier", "publish", { id }, "primary"),
        published: button("Retirer pour correction", "reject", { id }),
      }[course.status] || "";
      return `<a class="text-link" href="#cours">← Tous les cours</a>` +
        header(course.title, `${badge(course.status)} ${esc(course.teacher)} · ${esc(course.category)} · ${esc(course.level)}`,
          (isSuper ? button("Supprimer", "deleteCourse", { id, students: course.students }) + button("Modifier", "editCourse", { id }) : "") + actions) +
        (course.rejection_reason ? `<p class="notice"><strong>Correction demandée :</strong> ${esc(course.rejection_reason)}</p>` : "") +
        `<p>${esc(course.description)}</p>` +
        (isSuper ? button("Ajouter une leçon", "addLesson", { id }) : "") +
        byModule(course.lessons).map(([module, lessons]) => `
          <h2>${esc(module)}</h2>
          ${lessons.map((l) => `<details class="lesson"><summary>${esc(l.title)} <span class="muted">${l.duration} min</span></summary><div class="content">${l.html}</div>
            ${isSuper ? `<div class="actions">${button("Supprimer", "deleteLesson", { id: l.id })}${button("Modifier", "editLesson", { id: l.id, course: id })}</div>` : ""}</details>`).join("")}`).join("");
    },
  };

  const actions = {
    addUser({ role }, render) {
      openForm({
        title: `Ajouter un ${LABELS[role]}`,
        fields: [
          { name: "name", label: "Nom complet", maxlength: 80 },
          { name: "email", label: "Adresse e-mail", type: "email", maxlength: 120 },
          { name: "password", label: "Mot de passe provisoire", minlength: 8, autocomplete: "off", help: "8 caractères minimum. La personne pourra le changer dans son espace." },
        ],
        submit: "Créer le compte",
        async onSubmit(data) {
          await api("POST", "/admin/users", { ...data, role });
          toast("Compte créé.");
          await render();
        },
      });
    },
    async setActive({ id, name, active }, render) {
      const save = async () => {
        await api("PATCH", `/admin/users/${id}`, { active: Boolean(active) });
        toast(active ? "Compte réactivé." : "Compte suspendu.");
        await render();
      };
      if (active) return save();
      openForm({
        title: `Suspendre ${name} ?`,
        intro: "Cette personne sera déconnectée et ne pourra plus se connecter. Ses données sont conservées.",
        submit: "Suspendre",
        onSubmit: save,
      });
    },
    async publish({ id }, render) {
      await api("POST", `/admin/courses/${id}/publish`);
      toast("Cours publié.");
      await render();
    },
    reject({ id }, render) {
      openForm({
        title: "Demander une correction",
        intro: "Le cours repasse chez l'enseignant. Il n'est pas visible des étudiants pendant ce temps.",
        fields: [{ name: "reason", label: "Que faut-il corriger ?", type: "textarea", rows: 4, maxlength: 500 }],
        submit: "Envoyer",
        async onSubmit(data) {
          await api("POST", `/admin/courses/${id}/reject`, data);
          toast("Correction demandée.");
          await render();
        },
      });
    },
  };

  // Réservé au super-admin (le serveur le vérifie aussi).
  const superActions = {
    changeRole({ id, name, role }, render) {
      openForm({
        title: `Changer le rôle de ${name}`,
        intro: "Cette personne devra se reconnecter pour accéder à son nouvel espace.",
        fields: [{ name: "role", label: "Rôle", value: role, options: ROLES }],
        async onSubmit(data) {
          await api("PATCH", `/super-admin/users/${id}/role`, data);
          toast("Rôle modifié.");
          await render();
        },
      });
    },
    deleteUser({ id, name }, render) {
      openForm({
        title: `Supprimer ${name} ?`,
        intro: "Le compte, ses inscriptions et sa progression seront supprimés définitivement. Pour seulement bloquer l'accès, suspendez-le.",
        submit: "Supprimer",
        async onSubmit() {
          await api("DELETE", `/super-admin/users/${id}`);
          toast("Compte supprimé.");
          await render();
        },
      });
    },
    async editCourse({ id }, render) {
      const [course, users] = await Promise.all([api("GET", `/admin/courses/${id}`), api("GET", "/super-admin/users")]);
      const teachers = users.filter((u) => u.role === "teacher");
      openForm({
        title: "Modifier le cours",
        fields: [
          ...courseFields(course),
          { name: "teacher", label: "Enseignant", value: teachers.find((u) => u.id === course.teacher_id)?.email, options: teachers.map((u) => [u.email, `${u.name} (${u.email})`]) },
        ],
        async onSubmit(data) {
          await api("PUT", `/super-admin/courses/${id}`, data);
          toast("Cours modifié.");
          await render();
        },
      });
    },
    deleteCourse({ id, students }) {
      openForm({
        title: "Supprimer ce cours ?",
        intro: `Les leçons seront supprimées définitivement, ainsi que la progression des inscrits (${students}).`,
        submit: "Supprimer",
        async onSubmit() {
          await api("DELETE", `/super-admin/courses/${id}`);
          location.hash = "cours";
          toast("Cours supprimé.");
        },
      });
    },
    addLesson({ id }, render) {
      openForm({
        title: "Ajouter une leçon",
        fields: lessonFields(),
        async onSubmit(data) {
          await api("POST", `/super-admin/courses/${id}/lessons`, data);
          await render();
        },
      });
    },
    async editLesson({ id, course }, render) {
      const { lessons } = await api("GET", `/admin/courses/${course}`);
      openForm({
        title: "Modifier la leçon",
        fields: lessonFields(lessons.find((lesson) => lesson.id === Number(id))),
        async onSubmit(data) {
          await api("PUT", `/super-admin/lessons/${id}`, data);
          await render();
        },
      });
    },
    deleteLesson({ id }, render) {
      openForm({
        title: "Supprimer cette leçon ?",
        intro: "Elle sera supprimée définitivement.",
        submit: "Supprimer",
        async onSubmit() {
          await api("DELETE", `/super-admin/lessons/${id}`);
          await render();
        },
      });
    },
  };

  return {
    menu: [
      ["accueil", "Vue d'ensemble"],
      ...(isSuper ? [["utilisateurs", "Utilisateurs"]] : [["enseignants", "Enseignants"], ["etudiants", "Étudiants"]]),
      ["cours", "Cours"],
    ],
    views,
    actions: isSuper ? { ...actions, ...superActions } : actions,
  };
}
