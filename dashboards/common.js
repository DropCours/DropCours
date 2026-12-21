// Petites fonctions partagées par toutes les pages.

export async function api(method, url, body) {
  const res = await fetch(`/api${url}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body && JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && location.pathname !== "/connexion") location.href = "/connexion";
  if (!res.ok) throw new Error(data?.error || "Une erreur est survenue. Réessayez.");
  return data;
}

// À utiliser sur toute donnée affichée dans du HTML.
export const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;

export const date = (value) => new Date(`${value.replace(" ", "T")}Z`).toLocaleDateString("fr-FR");

let toastTimer;
export function toast(message) {
  document.querySelector("#toast-message").textContent = message;
  const box = document.querySelector(".toast");
  box.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("is-visible"), 3500);
}

const STATUS = { draft: "Brouillon", pending: "En attente", published: "Publié", rejected: "À corriger" };
export const badge = (status) => `<span class="badge badge-${status}">${STATUS[status]}</span>`;

export const header = (title, intro = "", actions = "") => `
  <header class="view-header">
    <div><h1>${esc(title)}</h1>${intro ? `<p>${intro}</p>` : ""}</div>
    <div class="actions">${actions}</div>
  </header>`;

export const button = (label, action, data = {}, style = "ghost") => `
  <button class="button button-${style} button-small" data-action="${action}"
    ${Object.entries(data).map(([key, value]) => `data-${key}="${esc(value)}"`).join(" ")}>${label}</button>`;

export function table(columns, rows, empty) {
  if (!rows.length) return `<p class="empty">${empty}</p>`;
  return `
    <div class="table-wrap"><table>
      <thead><tr>${columns.map((column) => `<th>${column}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((cells) => `<tr>${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
}

export const stats = (items) => `
  <dl class="stats">${items.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;

export const percent = (done, total) => (total ? Math.round((done / total) * 100) : 0);

export function progress(done, total) {
  const value = percent(done, total);
  return `<div class="progress"><progress max="100" value="${value}" aria-label="Progression"></progress><span>${value} %</span></div>`;
}

// Regroupe les leçons par module : [["Les bases", [leçon, leçon]], ...]
export const byModule = (lessons) => [...Map.groupBy(lessons, (lesson) => lesson.module)];

// Ouvre un formulaire. fields : [{ name, label, type, value, options, help, ... }]
export function openForm({ title, intro, fields = [], submit = "Enregistrer", onSubmit }) {
  const dialog = document.querySelector("#dialog");
  dialog.innerHTML = `
    <form>
      <h2>${esc(title)}</h2>
      ${intro ? `<p class="muted">${esc(intro)}</p>` : ""}
      ${fields.map(fieldHtml).join("")}
      <p class="form-error" role="alert"></p>
      <div class="actions">
        <button class="button button-ghost button-small" type="button" data-close>Annuler</button>
        <button class="button button-primary button-small" type="submit">${esc(submit)}</button>
      </div>
    </form>`;
  const form = dialog.querySelector("form");
  dialog.querySelector("[data-close]").onclick = () => dialog.close();
  form.onsubmit = async (event) => {
    event.preventDefault();
    const send = form.querySelector("[type=submit]");
    send.disabled = true;
    try {
      await onSubmit(Object.fromEntries(new FormData(form)));
      dialog.close();
    } catch (error) {
      form.querySelector(".form-error").textContent = error.message;
      send.disabled = false;
    }
  };
  dialog.showModal();
}

function fieldHtml({ name, label, type = "text", value = "", options, help, ...attributes }) {
  const attrs = `name="${name}" required ${Object.entries(attributes).map(([key, val]) => `${key}="${esc(val)}"`).join(" ")}`;
  let input = `<input type="${type}" value="${esc(value)}" ${attrs} />`;
  if (type === "textarea") input = `<textarea ${attrs}>\n${esc(value)}</textarea>`;
  if (options) input = `<select ${attrs}>${options.map((option) => {
    const [key, text] = [option].flat().length === 2 ? option : [option, option]; // "Avancé" ou ["teacher", "Enseignant"]
    return `<option value="${esc(key)}" ${key === value ? "selected" : ""}>${esc(text)}</option>`;
  }).join("")}</select>`;
  return `<label>${esc(label)}${input}${help ? `<small>${esc(help)}</small>` : ""}</label>`;
}

// Champs des formulaires de cours et de leçon (enseignant et super-admin).
export const courseFields = (course = {}) => [
  { name: "title", label: "Titre", value: course.title, maxlength: 120 },
  { name: "description", label: "Description", type: "textarea", rows: 3, value: course.description, maxlength: 500 },
  { name: "category", label: "Catégorie", value: course.category, maxlength: 60 },
  { name: "level", label: "Niveau", value: course.level, options: ["Débutant", "Intermédiaire", "Avancé"] },
];

export const lessonFields = (lesson = {}) => [
  { name: "module", label: "Module", value: lesson.module, maxlength: 120, help: "Les leçons du même module sont regroupées." },
  { name: "title", label: "Titre de la leçon", value: lesson.title, maxlength: 120 },
  { name: "duration", label: "Durée en minutes", type: "number", min: 1, max: 600, value: lesson.duration || 10 },
  { name: "content", label: "Contenu", type: "textarea", rows: 12, value: lesson.content, maxlength: 50000, help: "Mise en forme Markdown : ## titre, **gras**, - liste, ``` pour un bloc de code." },
];
