const db = require('../config/db');

const colonnes = 'id, nom, prenom, email, role, actif, cree_par, created_at';

const User = {
  async create({ nom, prenom, email, mot_de_passe, role, cree_par = null }) {
    const [result] = await db.query(
      'INSERT INTO users (nom, prenom, email, mot_de_passe, role, cree_par) VALUES (?, ?, ?, ?, ?, ?)',
      [nom, prenom, email, mot_de_passe, role, cree_par]
    );
    return result.insertId;
  },

  async findByEmail(email) {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0];
  },

  async findById(id) {
    const [rows] = await db.query(`SELECT ${colonnes} FROM users WHERE id = ?`, [id]);
    return rows[0];
  },

  async list(roles, recherche = '') {
    const motif = `%${recherche}%`;
    const [rows] = await db.query(
      `SELECT ${colonnes} FROM users WHERE role IN (?) AND (nom LIKE ? OR prenom LIKE ? OR email LIKE ?) ORDER BY id DESC`,
      [roles, motif, motif, motif]
    );
    return rows;
  },

  async update(id, { nom, prenom, email }) {
    await db.query('UPDATE users SET nom = ?, prenom = ?, email = ? WHERE id = ?', [nom, prenom, email, id]);
  },

  async updatePassword(id, mot_de_passe) {
    await db.query('UPDATE users SET mot_de_passe = ? WHERE id = ?', [mot_de_passe, id]);
  },

  async setActif(id, actif) {
    await db.query('UPDATE users SET actif = ? WHERE id = ?', [actif, id]);
  },

  async remove(id) {
    await db.query('DELETE FROM users WHERE id = ?', [id]);
  },

  async countByRole() {
    const [rows] = await db.query('SELECT role, COUNT(*) AS total FROM users GROUP BY role');
    return rows;
  }
};

module.exports = User;
