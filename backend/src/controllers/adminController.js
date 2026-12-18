const User = require('../models/User');
const Course = require('../models/Course');
const Category = require('../models/Category');
const Enrollment = require('../models/Enrollment');
const gererUtilisateurs = require('./utilisateursController');
const { idValide, texteValide } = require('../utils/validation');

exports.utilisateurs = gererUtilisateurs(['teacher', 'student']);

exports.stats = async (req, res) => {
  try {
    const [utilisateurs, cours, inscriptions, categories] = await Promise.all([
      User.countByRole(),
      Course.countByStatus(),
      Enrollment.countTotal(),
      Category.count()
    ]);
    res.json({
      utilisateurs: utilisateurs.filter((ligne) => ['teacher', 'student'].includes(ligne.role)),
      cours,
      inscriptions,
      categories
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.creerCategorie = async (req, res) => {
  try {
    const { nom } = req.body;
    if (!texteValide(nom, 2, 100)) {
      return res.status(400).json({ message: 'Nom de catégorie invalide' });
    }
    if (await Category.findByName(nom.trim())) {
      return res.status(409).json({ message: 'Cette catégorie existe déjà' });
    }
    const id = await Category.create(nom.trim());
    res.status(201).json({ message: 'Catégorie créée', categorie: await Category.findById(id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.listerCategories = async (req, res) => {
  try {
    res.json({ categories: await Category.list() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.modifierCategorie = async (req, res) => {
  try {
    const { nom } = req.body;
    if (!idValide(req.params.id) || !texteValide(nom, 2, 100)) {
      return res.status(400).json({ message: 'Données invalides' });
    }
    const categorie = await Category.findById(req.params.id);
    if (!categorie) {
      return res.status(404).json({ message: 'Catégorie introuvable' });
    }
    const existante = await Category.findByName(nom.trim());
    if (existante && existante.id !== categorie.id) {
      return res.status(409).json({ message: 'Cette catégorie existe déjà' });
    }
    await Category.update(categorie.id, nom.trim());
    res.json({ message: 'Catégorie mise à jour', categorie: await Category.findById(categorie.id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.supprimerCategorie = async (req, res) => {
  try {
    if (!idValide(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }
    const categorie = await Category.findById(req.params.id);
    if (!categorie) {
      return res.status(404).json({ message: 'Catégorie introuvable' });
    }
    await Category.remove(categorie.id);
    res.json({ message: 'Catégorie supprimée' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.listerCours = async (req, res) => {
  try {
    const { statut } = req.query;
    const statuts = ['brouillon', 'en_attente', 'publie', 'refuse'];
    const cours = statut && statuts.includes(statut) ? await Course.listByStatus(statut) : await Course.listAll();
    res.json({ cours });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.validerCours = async (req, res) => {
  try {
    if (!idValide(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }
    const cours = await Course.findById(req.params.id);
    if (!cours) {
      return res.status(404).json({ message: 'Cours introuvable' });
    }
    if (cours.statut !== 'en_attente') {
      return res.status(400).json({ message: 'Ce cours n\'est pas en attente de validation' });
    }
    await Course.setStatus(cours.id, 'publie');
    res.json({ message: 'Cours publié' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.refuserCours = async (req, res) => {
  try {
    const { motif } = req.body;
    if (!idValide(req.params.id) || !texteValide(motif, 3, 1000)) {
      return res.status(400).json({ message: 'Un motif de refus est requis' });
    }
    const cours = await Course.findById(req.params.id);
    if (!cours) {
      return res.status(404).json({ message: 'Cours introuvable' });
    }
    if (cours.statut !== 'en_attente') {
      return res.status(400).json({ message: 'Ce cours n\'est pas en attente de validation' });
    }
    await Course.setStatus(cours.id, 'refuse', motif.trim());
    res.json({ message: 'Cours refusé' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.depublierCours = async (req, res) => {
  try {
    if (!idValide(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }
    const cours = await Course.findById(req.params.id);
    if (!cours || cours.statut !== 'publie') {
      return res.status(404).json({ message: 'Cours publié introuvable' });
    }
    await Course.setStatus(cours.id, 'brouillon');
    res.json({ message: 'Cours dépublié' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.supprimerCours = async (req, res) => {
  try {
    if (!idValide(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }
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
