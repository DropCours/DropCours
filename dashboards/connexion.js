import { api } from "./common.js";

const byId = (id) => document.getElementById(id);
const form = byId("form");

// La même page sert à se connecter (/connexion) et à s'inscrire (/connexion#inscription).
const isSignup = () => location.hash === "#inscription";

function showMode() {
  const signup = isSignup();
  byId("title").textContent = signup ? "Créer un compte étudiant" : "Connexion";
  byId("submit").textContent = signup ? "Créer mon compte" : "Se connecter";
  byId("question").textContent = signup ? "Déjà inscrit ?" : "Pas encore de compte ?";
  byId("switch").textContent = signup ? "Se connecter" : "Créer un compte étudiant";
  byId("switch").href = signup ? "#connexion" : "#inscription";
  byId("name-field").hidden = !signup;
  form.elements.name.disabled = !signup;
  form.password.autocomplete = signup ? "new-password" : "current-password";
  form.password.minLength = signup ? 8 : 0;
  byId("error").textContent = "";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  byId("submit").disabled = true;
  try {
    await api("POST", isSignup() ? "/register" : "/login", Object.fromEntries(new FormData(form)));
    location.href = "/connexion"; // le serveur redirige vers le bon tableau de bord
  } catch (error) {
    byId("error").textContent = error.message;
    byId("submit").disabled = false;
  }
});

window.addEventListener("hashchange", showMode);
showMode();
