import { api, button, byModule, esc, header, plural, progress, stats, toast } from "./common.js";

export default function (user) {
  function card(course) {
    let action = button("S'inscrire", "enroll", { id: course.id }, "primary");
    if (course.enrolled) {
      const label = course.done === course.lessons ? "Revoir" : course.done ? "Continuer" : "Commencer";
      action = `<a class="button button-primary button-small" href="#cours/${course.id}">${label}</a>`;
    }
    if (course.status !== "published") action = `<span class="muted">En cours de mise à jour</span>`;
    return `
      <article class="course">
        <p class="muted">${esc(course.category)} · ${esc(course.level)}</p>
        <h3>${esc(course.title)}</h3>
        <p>${esc(course.description)}</p>
        <p class="muted">${plural(course.lessons, "leçon")} · par ${esc(course.teacher)}</p>
        ${course.enrolled ? progress(course.done, course.lessons) : ""}
        ${action}
      </article>`;
  }
  const grid = (courses, empty) => (courses.length ? `<div class="courses">${courses.map(card).join("")}</div>` : `<p class="empty">${empty}</p>`);

  const views = {
    async accueil() {
      const courses = (await api("GET", "/student/courses")).filter((c) => c.enrolled);
      return header(`Bonjour ${user.name}`) +
        stats([
          ["Cours suivis", courses.length],
          ["Cours terminés", courses.filter((c) => c.lessons && c.done === c.lessons).length],
          ["Leçons terminées", courses.reduce((sum, c) => sum + c.done, 0)],
        ]) +
        `<h2>Mes cours</h2>` +
        grid(courses, `Vous ne suivez aucun cours. <a class="text-link" href="#catalogue">Parcourir le catalogue</a>`);
    },
    async catalogue() {
      return header("Catalogue") + grid(
        (await api("GET", "/student/courses")).filter((c) => c.status === "published"),
        "Aucun cours publié pour l'instant.");
    },
    // Ouvre le cours sur la première leçon non terminée.
    async cours(id) {
      return lessonPage(await api("GET", `/student/courses/${id}`));
    },
    // Ouvre le cours sur une leçon précise.
    async lecon(id) {
      return lessonPage(await api("GET", `/student/lessons/${id}/course`), id);
    },
  };

  function lessonPage(course, lessonId) {
    const modules = byModule(course.lessons);
    const lessons = modules.flatMap(([, items]) => items);
    const lesson = lessons.find((l) => l.id === lessonId) || lessons.find((l) => !l.done) || lessons[0];
    const next = lessons[lessons.indexOf(lesson) + 1];
    const done = lessons.filter((l) => l.done).length;

    return `<a class="text-link" href="#accueil">← Mes cours</a>` +
      header(course.title) + progress(done, lessons.length) +
      (done === lessons.length ? `<p class="notice"><strong>Bravo, vous avez terminé ce cours.</strong></p>` : "") + `
      <div class="reader">
        <nav aria-label="Leçons du cours">
          ${modules.map(([module, items]) => `<h3>${esc(module)}</h3>${items.map((l) => `
            <a href="#lecon/${l.id}" ${l === lesson ? 'aria-current="page"' : ""}><span>${l.done ? "✓" : "○"}</span>${esc(l.title)}</a>`).join("")}`).join("")}
        </nav>
        <article>
          <h2>${esc(lesson.title)}</h2>
          <p class="muted">${lesson.duration} min</p>
          <div class="content">${lesson.html}</div>
          <div class="actions">
            ${lesson.done
              ? `<span class="muted">✓ Leçon terminée</span>${next ? `<a class="button button-ghost button-small" href="#lecon/${next.id}">Leçon suivante</a>` : ""}`
              : button("Marquer comme terminée", "finish", { id: lesson.id }, "primary")}
          </div>
        </article>
      </div>`;
  }

  const actions = {
    async enroll({ id }) {
      await api("POST", `/student/courses/${id}/enroll`);
      toast("Vous êtes inscrit.");
      location.hash = `cours/${id}`;
    },
    async finish({ id }, render) {
      await api("PUT", `/student/lessons/${id}/done`);
      toast("Leçon terminée.");
      // On reste sur la leçon lue : la suivante est proposée juste en dessous.
      if (location.hash === `#lecon/${id}`) await render();
      else location.hash = `lecon/${id}`;
    },
  };

  return { menu: [["accueil", "Mes cours"], ["catalogue", "Catalogue"]], views, actions };
}
