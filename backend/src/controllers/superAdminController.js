const User = require('../models/User');
const Course = require('../models/Course');
const Category = require('../models/Category');
const Enrollment = require('../models/Enrollment');
const gererUtilisateurs = require('./utilisateursController');

exports.utilisateurs = gererUtilisateurs(['admin', 'teacher', 'student']);

exports.stats = async (req, res) => {
  try {
    const [utilisateurs, cours, inscriptions, categories] = await Promise.all([
      User.countByRole(),
      Course.countByStatus(),
      Enrollment.countTotal(),
      Category.count()
    ]);
    res.json({ utilisateurs, cours, inscriptions, categories });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.listerCours = async (req, res) => {
  try {
    res.json({ cours: await Course.listAll() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.supprimerCours = async (req, res) => {
  try {
    const cours = await Course.findById(req.params.id);
    if (!cours) {
      return res.status(404).json({ message: 'Cours introuvable' });
    }
    await Course.remove(cours.id);
    res.json({ message: 'Cours supprimé' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};
