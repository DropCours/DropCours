const Course = require('../models/Course');
const Category = require('../models/Category');
const { idValide } = require('../utils/validation');

exports.catalogue = async (req, res) => {
  try {
    const { recherche, categorie_id, niveau } = req.query;
    const cours = await Course.listPublished({
      recherche: recherche || '',
      categorie_id: idValide(categorie_id) ? Number(categorie_id) : null,
      niveau: ['debutant', 'intermediaire', 'avance'].includes(niveau) ? niveau : null
    });
    res.json({ cours });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.categories = async (req, res) => {
  try {
    res.json({ categories: await Category.list() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};
