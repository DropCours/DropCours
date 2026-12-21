// Charge l'espace du rôle connecté, puis affiche la vue demandée par l'adresse (#cours/3).
import { api, esc, openForm, toast } from "./common.js";

const ROLES = {
  super_admin: ["Super-admin", "./admin.js"],
  admin: ["Admin", "./admin.js"],
  teacher: ["Enseignant", "./teacher.js"],
  student: ["Étudiant", "./student.js"],
};

const user = await api("GET", "/me");
const [roleName, file] = ROLES[user.role];
const { menu, views, actions } = (await import(file)).default(user);
const view = document.querySelector("#view");

document.querySelector("#user-name").textContent = user.name;
document.querySelector("#user-role").textContent = roleName;

async function render() {
  const [name, id] = location.hash.slice(1).split("/");
  const current = views[name] ? name : menu[0][0];
  document.querySelector("#menu").innerHTML = menu.map(([key, label]) =>
    `<a href="#${key}" ${key === current ? 'aria-current="page"' : ""}>${label}</a>`).join("");
  try {
    view.innerHTML = await views[current](id && Number(id));
  } catch (error) {
    view.innerHTML = `<p class="empty">${esc(error.message)}</p>`;
  }
}

const commonActions = {
  async logout() {
    await api("POST", "/logout");
    location.href = "/connexion";
  },
  password() {
    openForm({
      title: "Changer mon mot de passe",
      fields: [
        { name: "current", label: "Mot de passe actuel", type: "password", autocomplete: "current-password" },
        { name: "password", label: "Nouveau mot de passe", type: "password", minlength: 8, autocomplete: "new-password", help: "8 caractères minimum" },
      ],
      async onSubmit(data) {
        await api("PUT", "/me/password", data);
        toast("Mot de passe modifié.");
      },
    });
  },
};

// Un clic sur data-action="publish" appelle actions.publish(données du bouton, render).
document.addEventListener("click", async (event) => {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  target.disabled = true;
  try {
    await { ...commonActions, ...actions }[target.dataset.action](target.dataset, render);
  } catch (error) {
    toast(error.message);
  }
  target.disabled = false;
});

window.addEventListener("hashchange", async () => {
  await render();
  window.scrollTo(0, 0);
  view.focus({ preventScroll: true });
});
render();
