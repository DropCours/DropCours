const db = require('../config/db');

const Enrollment = {
  async create(etudiant_id, cours_id) {
    const [result] = await db.query('INSERT INTO enrollments (etudiant_id, cours_id) VALUES (?, ?)', [etudiant_id, cours_id]);
    return result.insertId;
  },

  async exists(etudiant_id, cours_id) {
    const [rows] = await db.query('SELECT id FROM enrollments WHERE etudiant_id = ? AND cours_id = ?', [etudiant_id, cours_id]);
    return rows.length > 0;
  },

  async remove(etudiant_id, cours_id) {
    await db.query('DELETE FROM enrollments WHERE etudiant_id = ? AND cours_id = ?', [etudiant_id, cours_id]);
  },

  async listByStudent(etudiant_id) {
    const [rows] = await db.query(
      `SELECT c.id, c.titre, c.description, c.niveau, u.nom AS professeur_nom, u.prenom AS professeur_prenom,
        e.created_at AS date_inscription,
        (SELECT COUNT(*) FROM lessons l WHERE l.cours_id = c.id) AS total_lecons,
        (SELECT COUNT(*) FROM progress p JOIN lessons l ON l.id = p.lecon_id WHERE p.etudiant_id = e.etudiant_id AND l.cours_id = c.id) AS lecons_terminees
       FROM enrollments e
       JOIN courses c ON c.id = e.cours_id
       JOIN users u ON u.id = c.professeur_id
       WHERE e.etudiant_id = ?
       ORDER BY e.created_at DESC`,
      [etudiant_id]
    );
    return rows;
  },

  async listByCourse(cours_id) {
    const [rows] = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.email, e.created_at AS date_inscription,
        (SELECT COUNT(*) FROM progress p JOIN lessons l ON l.id = p.lecon_id WHERE p.etudiant_id = u.id AND l.cours_id = e.cours_id) AS lecons_terminees
       FROM enrollments e
       JOIN users u ON u.id = e.etudiant_id
       WHERE e.cours_id = ?
       ORDER BY e.created_at DESC`,
      [cours_id]
    );
    return rows;
  },

  async countTotal() {
    const [rows] = await db.query('SELECT COUNT(*) AS total FROM enrollments');
    return rows[0].total;
  },

  async countByTeacher(professeur_id) {
    const [rows] = await db.query(
      'SELECT COUNT(*) AS total FROM enrollments e JOIN courses c ON c.id = e.cours_id WHERE c.professeur_id = ?',
      [professeur_id]
    );
    return rows[0].total;
  }
};

module.exports = Enrollment;
