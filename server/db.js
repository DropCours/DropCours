// Base SQLite intégrée à Node : aucun serveur de base de données à installer.
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(process.env.DB_FILE || "plateforme.db");

// Les dates sont en millisecondes, comme dans le front-end.
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('super-admin', 'admin', 'teacher', 'student')),
    active INTEGER NOT NULL DEFAULT 1,
    perms TEXT,                          -- droits d'un admin (JSON), NULL = droits par défaut
    created_at INTEGER NOT NULL,
    last_login INTEGER
  );
  CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY,
    owner_id INTEGER NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    level TEXT NOT NULL,
    hours INTEGER NOT NULL,
    modules INTEGER NOT NULL,
    description TEXT NOT NULL,
    objectives TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft'
      CHECK (status IN ('draft', 'submitted', 'reviewed', 'changes_requested', 'rejected', 'approved')),
    reason TEXT NOT NULL DEFAULT '',
    curriculum TEXT NOT NULL DEFAULT '[]', -- modules et leçons (JSON)
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS history (
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    ts INTEGER NOT NULL, by TEXT NOT NULL, role TEXT NOT NULL, action TEXT NOT NULL, note TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS enrollments (
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    enrolled_at INTEGER NOT NULL,
    last_active INTEGER NOT NULL,
    last_lesson_id TEXT NOT NULL DEFAULT '',
    reminder_at INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (student_id, course_id)
  );
  CREATE TABLE IF NOT EXISTS completions (
    student_id INTEGER NOT NULL, course_id INTEGER NOT NULL, lesson_id TEXT NOT NULL,
    PRIMARY KEY (student_id, course_id, lesson_id),
    FOREIGN KEY (student_id, course_id) REFERENCES enrollments(student_id, course_id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY,
    student_id INTEGER NOT NULL, course_id INTEGER NOT NULL, lesson_id TEXT NOT NULL,
    answers TEXT NOT NULL, score INTEGER NOT NULL, ts INTEGER NOT NULL,
    FOREIGN KEY (student_id, course_id) REFERENCES enrollments(student_id, course_id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY,
    ts INTEGER NOT NULL,
    to_role TEXT,
    to_user INTEGER REFERENCES users(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL
  );
  CREATE TABLE IF NOT EXISTS notification_reads (
    notification_id INTEGER NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (notification_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS audit (
    id INTEGER PRIMARY KEY,
    ts INTEGER NOT NULL, by TEXT NOT NULL, email TEXT NOT NULL, role TEXT NOT NULL,
    category TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, detail TEXT NOT NULL
  );
`);

// Raccourcis : get = une ligne, all = plusieurs lignes, run = écriture.
export const get = (sql, ...params) => db.prepare(sql).get(...params);
export const all = (sql, ...params) => db.prepare(sql).all(...params);
export const run = (sql, ...params) => db.prepare(sql).run(...params);

// Exécute plusieurs écritures ensemble : toutes réussissent, ou aucune.
export function transaction(work) {
  db.exec("BEGIN");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
