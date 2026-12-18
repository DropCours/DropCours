const db = require('../config/db');

const Category = {
  async create(nom) {
    const [result] = await db.query('INSERT INTO categories (nom) VALUES (?)', [nom]);
    return result.insertId;
  },

  async findById(id) {
    const [rows] = await db.query('SELECT * FROM categories WHERE id = ?', [id]);
    return rows[0];
  },

  async findByName(nom) {
    const [rows] = await db.query('SELECT * FROM categories WHERE nom = ?', [nom]);
    return rows[0];
  },

  async list() {
    const [rows] = await db.query(
      'SELECT c.*, (SELECT COUNT(*) FROM courses co WHERE co.categorie_id = c.id) AS total_cours FROM categories c ORDER BY c.nom'
    );
    return rows;
  },

  async update(id, nom) {
    await db.query('UPDATE categories SET nom = ? WHERE id = ?', [nom, id]);
  },

  async remove(id) {
    await db.query('DELETE FROM categories WHERE id = ?', [id]);
  },

  async count() {
    const [rows] = await db.query('SELECT COUNT(*) AS total FROM categories');
    return rows[0].total;
  }
};

module.exports = Category;
