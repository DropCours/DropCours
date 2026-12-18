const db = require('../config/db');

const Lesson = {
  async create({ cours_id, titre, contenu, video_url }) {
    const [positions] = await db.query('SELECT COALESCE(MAX(position), 0) + 1 AS suivante FROM lessons WHERE cours_id = ?', [cours_id]);
    const [result] = await db.query(
      'INSERT INTO lessons (cours_id, titre, contenu, video_url, position) VALUES (?, ?, ?, ?, ?)',
      [cours_id, titre, contenu, video_url, positions[0].suivante]
    );
    return result.insertId;
  },

  async findById(id) {
    const [rows] = await db.query('SELECT * FROM lessons WHERE id = ?', [id]);
    return rows[0];
  },

  async listByCourse(cours_id, avecContenu = true) {
    const colonnes = avecContenu ? '*' : 'id, cours_id, titre, position';
    const [rows] = await db.query(`SELECT ${colonnes} FROM lessons WHERE cours_id = ? ORDER BY position ASC`, [cours_id]);
    return rows;
  },

  async update(id, { titre, contenu, video_url, position }) {
    await db.query(
      'UPDATE lessons SET titre = ?, contenu = ?, video_url = ?, position = ? WHERE id = ?',
      [titre, contenu, video_url, position, id]
    );
  },

  async remove(id) {
    await db.query('DELETE FROM lessons WHERE id = ?', [id]);
  },

  async countByTeacher(professeur_id) {
    const [rows] = await db.query(
      'SELECT COUNT(*) AS total FROM lessons l JOIN courses c ON c.id = l.cours_id WHERE c.professeur_id = ?',
      [professeur_id]
    );
    return rows[0].total;
  }
};

module.exports = Lesson;
