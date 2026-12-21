import { api, badge, button, byModule, courseFields, date, esc, header, lessonFields, openForm, plural, progress, stats, table, toast } from "./common.js";

export default function (user) {
  const views = {
    cours: (id) => (id ? courseView(id) : listView()),
  };

  async function listView() {
    const courses = await api("GET", "/teacher/courses");
    const total = (key) => courses.reduce((sum, course) => sum + course[key], 0);
    return header(`Bonjour ${user.name}`, "", button("Créer un cours", "addCourse", {}, "primary")) +
      stats([
        ["Mes cours", courses.length],
        ["Publiés", courses.filter((c) => c.status === "published").length],
        ["Leçons", total("lessons")], ["Inscriptions", total("students")],
      ]) +
      `<h2>Mes cours</h2>` +
      table(["Cours", "Leçons", "Inscrits", "Statut"], courses.map((c) => [
        `<a class="text-link" href="#cours/${c.id}">${esc(c.title)}</a>`, c.lessons, c.students, badge(c.status),
      ]), "Vous n'avez pas encore de cours. Créez le premier.");
  }

  async function courseView(id) {
    const course = await api("GET", `/teacher/courses/${id}`);
    const editable = ["draft", "rejected"].includes(course.status);
    const notice = {
      pending: "Un admin doit valider ce cours. Il est verrouillé en attendant.",
      published: "Ce cours est en ligne, donc verrouillé. Pour le modifier, demandez à un admin de le retirer pour correction.",
      rejected: `<strong>Correction demandée :</strong> ${esc(course.rejection_reason)}`,
    }[course.status];

    return `<a class="text-link" href="#cours">← Mes cours</a>` +
      header(course.title, `${badge(course.status)} ${esc(course.category)} · ${esc(course.level)}`, editable
        ? button("Supprimer", "deleteCourse", { id }) + button("Modifier", "editCourse", { id }) + button("Soumettre à validation", "submitCourse", { id }, "primary")
        : "") +
      (notice ? `<p class="notice">${notice}</p>` : "") +
      `<p>${esc(course.description)}</p>
      <div class="section-title"><h2>${plural(course.lessons.length, "leçon")}</h2>${editable ? button("Ajouter une leçon", "addLesson", { id }) : ""}</div>` +
      (course.lessons.length ? "" : `<p class="empty">Ajoutez au moins une leçon pour pouvoir soumettre ce cours.</p>`) +
      byModule(course.lessons).map(([module, lessons]) => `
        <h3>${esc(module)}</h3>
        ${lessons.map((l) => `
          <details class="lesson">
            <summary>${esc(l.title)} <span class="muted">${l.duration} min</span></summary>
            <div class="content">${l.html}</div>
            ${editable ? `<div class="actions">${button("Supprimer", "deleteLesson", { id: l.id })}${button("Modifier", "editLesson", { id: l.id, course: id })}</div>` : ""}
          </details>`).join("")}`).join("") +
      `<h2>${plural(course.students.length, "étudiant")}</h2>` +
      table(["Nom", "E-mail", "Inscrit le", "Progression"], course.students.map((s) => [
        esc(s.name), esc(s.email), date(s.enrolled_at), progress(s.done, course.lessons.length),
      ]), "Personne n'est encore inscrit à ce cours.");
  }

  const actions = {
    addCourse() {
      openForm({
        title: "Créer un cours",
        intro: "Il reste un brouillon privé jusqu'à ce que vous le soumettiez.",
        fields: courseFields(),
        submit: "Créer le brouillon",
        async onSubmit(data) {
          const { id } = await api("POST", "/teacher/courses", data);
          location.hash = `cours/${id}`;
        },
      });
    },
    async editCourse({ id }, render) {
      openForm({
        title: "Modifier le cours",
        fields: courseFields(await api("GET", `/teacher/courses/${id}`)),
        async onSubmit(data) {
          await api("PUT", `/teacher/courses/${id}`, data);
          await render();
        },
      });
    },
    deleteCourse({ id }) {
      openForm({
        title: "Supprimer ce cours ?",
        intro: "Le cours et ses leçons seront supprimés définitivement.",
        submit: "Supprimer",
        async onSubmit() {
          await api("DELETE", `/teacher/courses/${id}`);
          location.hash = "cours";
          toast("Cours supprimé.");
        },
      });
    },
    async submitCourse({ id }, render) {
      await api("POST", `/teacher/courses/${id}/submit`);
      toast("Cours envoyé en validation.");
      await render();
    },
    addLesson({ id }, render) {
      openForm({
        title: "Ajouter une leçon",
        fields: lessonFields(),
        async onSubmit(data) {
          await api("POST", `/teacher/courses/${id}/lessons`, data);
          await render();
        },
      });
    },
    async editLesson({ id, course }, render) {
      const { lessons } = await api("GET", `/teacher/courses/${course}`);
      openForm({
        title: "Modifier la leçon",
        fields: lessonFields(lessons.find((lesson) => lesson.id === Number(id))),
        async onSubmit(data) {
          await api("PUT", `/teacher/lessons/${id}`, data);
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
          await api("DELETE", `/teacher/lessons/${id}`);
          await render();
        },
      });
    },
  };

  return { menu: [["cours", "Mes cours"]], views, actions };
}
