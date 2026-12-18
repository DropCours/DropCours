const db = require('../config/db');

const Progress = {
  async mark(etudiant_id, lecon_id) {
    await db.query('INSERT IGNORE INTO progress (etudiant_id, lecon_id) VALUES (?, ?)', [etudiant_id, lecon_id]);
  },

  async unmark(etudiant_id, lecon_id) {
    await db.query('DELETE FROM progress WHERE etudiant_id = ? AND lecon_id = ?', [etudiant_id, lecon_id]);
  },

  async listByStudentCourse(etudiant_id, cours_id) {
    const [rows] = await db.query(
      'SELECT p.lecon_id FROM progress p JOIN lessons l ON l.id = p.lecon_id WHERE p.etudiant_id = ? AND l.cours_id = ?',
      [etudiant_id, cours_id]
    );
    return rows.map((ligne) => ligne.lecon_id);
  },

  async countByStudent(etudiant_id) {
    const [rows] = await db.query('SELECT COUNT(*) AS total FROM progress WHERE etudiant_id = ?', [etudiant_id]);
    return rows[0].total;
  }
};

module.exports = Progress;
