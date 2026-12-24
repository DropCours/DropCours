// Comptes de démonstration : créés avec la base, jamais en production.
// L'e-mail du super-admin suit la variable SUPER_ADMIN_EMAIL, si elle est définie.
import { get } from "./db.js";

export const ACCOUNTS = [
  { email: "etudiant@dropcours.demo", password: "etudiant123", name: "Étudiant Démo", role: "student" },
  { email: "marc-antoine.dubois@dropcours.demo", password: "formateur123", name: "Marc-Antoine Dubois", role: "teacher" },
  { email: "thomas.girard@dropcours.demo", password: "admin123", name: "Thomas Girard", role: "admin" },
  { email: (process.env.SUPER_ADMIN_EMAIL || "claire.lefevre@dropcours.demo").trim().toLowerCase(), password: "superadmin123", name: "Claire Lefèvre", role: "super-admin" },
];

// Affichés sur la page de connexion pour remplir le formulaire en un clic.
export const demoAccounts = () => (process.env.NODE_ENV === "production" ? []
  : ACCOUNTS.filter((a) => !(a.role === "super-admin" && process.env.SUPER_ADMIN_PASSWORD)).filter((a) => get("SELECT 1 FROM users WHERE email = ? AND active = 1", a.email)));
