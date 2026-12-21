import { marked } from "marked";
import sanitizeHtml from "sanitize-html";
import { all } from "./db.js";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Vérifie un champ texte obligatoire et le renvoie nettoyé.
export function text(value, label, max = 200) {
  const clean = typeof value === "string" ? value.trim() : "";
  if (!clean) throw new HttpError(400, `Le champ « ${label} » est obligatoire.`);
  if (clean.length > max) throw new HttpError(400, `Le champ « ${label} » est limité à ${max} caractères.`);
  return clean;
}

// Le Markdown des enseignants devient du HTML, sans aucun script possible.
export const toHtml = (markdown) => sanitizeHtml(marked.parse(markdown));

export const lessonsOf = (courseId) =>
  all("SELECT * FROM lessons WHERE course_id = ? ORDER BY id", courseId)
    .map((lesson) => ({ ...lesson, html: toHtml(lesson.content) }));

// Vérifient les formulaires de cours et de leçon, dans l'ordre des colonnes SQL.
const LEVELS = ["Débutant", "Intermédiaire", "Avancé"];

export function readCourse(body) {
  if (!LEVELS.includes(body.level)) throw new HttpError(400, "Niveau invalide.");
  return [text(body.title, "Titre", 120), text(body.description, "Description", 500), text(body.category, "Catégorie", 60), body.level];
}

export function readLesson(body) {
  const duration = Number(body.duration);
  if (!Number.isInteger(duration) || duration < 1 || duration > 600) {
    throw new HttpError(400, "La durée doit être comprise entre 1 et 600 minutes.");
  }
  return [text(body.module, "Module", 120), text(body.title, "Titre", 120), duration, text(body.content, "Contenu", 50000)];
}
