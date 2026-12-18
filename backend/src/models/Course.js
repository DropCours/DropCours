const db = require('../config/db');

const base = `
  SELECT c.*, cat.nom AS categorie_nom, u.nom AS professeur_nom, u.prenom AS professeur_prenom,
    (SELECT COUNT(*) FROM lessons l WHERE l.cours_id = c.id) AS total_lecons,
    (SELECT COUNT(*) FROM enrollments e WHERE e.cours_id = c.id) AS total_inscrits
  FROM courses c
  LEFT JOIN categories cat ON cat.id = c.categorie_id
  JOIN users u ON u.id = c.professeur_id
`;

const Course = {
  async create({ titre, description, niveau, categorie_id, professeur_id }) {
    const [result] = await db.query(
      'INSERT INTO courses (titre, description, niveau, categorie_id, professeur_id) VALUES (?, ?, ?, ?, ?)',
      [titre, description, niveau, categorie_id, professeur_id]
    );
    return result.insertId;
  },

  async findById(id) {
    const [rows] = await db.query(`${base} WHERE c.id = ?`, [id]);
    return rows[0];
  },

  async update(id, { titre, description, niveau, categorie_id }) {
    await db.query(
      'UPDATE courses SET titre = ?, description = ?, niveau = ?, categorie_id = ? WHERE id = ?',
      [titre, description, niveau, categorie_id, id]
    );
  },

  async remove(id) {
    await db.query('DELETE FROM courses WHERE id = ?', [id]);
  },

  async listByTeacher(professeur_id) {
    const [rows] = await db.query(`${base} WHERE c.professeur_id = ? ORDER BY c.id DESC`, [professeur_id]);
    return rows;
  },

  async listByStatus(statut) {
    const [rows] = await db.query(`${base} WHERE c.statut = ? ORDER BY c.updated_at DESC`, [statut]);
    return rows;
  },

  async listAll() {
    const [rows] = await db.query(`${base} ORDER BY c.id DESC`);
    return rows;
  },

  async listPublished({ recherche = '', categorie_id = null, niveau = null }) {
    const motif = `%${recherche}%`;
    let sql = `${base} WHERE c.statut = 'publie' AND (c.titre LIKE ? OR c.description LIKE ?)`;
    const params = [motif, motif];
    if (categorie_id) {
      sql += ' AND c.categorie_id = ?';
      params.push(categorie_id);
    }
    if (niveau) {
      sql += ' AND c.niveau = ?';
      params.push(niveau);
    }
    sql += ' ORDER BY c.id DESC';
    const [rows] = await db.query(sql, params);
    return rows;
  },

  async setStatus(id, statut, motif_refus = null) {
    await db.query('UPDATE courses SET statut = ?, motif_refus = ? WHERE id = ?', [statut, motif_refus, id]);
  },

  async countByStatus() {
    const [rows] = await db.query('SELECT statut, COUNT(*) AS total FROM courses GROUP BY statut');
    return rows;
  },

  async countByTeacher(professeur_id) {
    const [rows] = await db.query(
      'SELECT statut, COUNT(*) AS total FROM courses WHERE professeur_id = ? GROUP BY statut',
      [professeur_id]
    );
    return rows;
  }
};

module.exports = Course;
