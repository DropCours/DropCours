const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Category = require('../models/Category');
const Enrollment = require('../models/Enrollment');
const { idValide, texteValide } = require('../utils/validation');

const niveaux = ['debutant', 'intermediaire', 'avance'];

const chargerCours = async (req, res) => {
  if (!idValide(req.params.id)) {
    res.status(400).json({ message: 'Identifiant invalide' });
    return null;
  }
  const cours = await Course.findById(req.params.id);
  if (!cours || cours.professeur_id !== req.user.id) {
    res.status(404).json({ message: 'Cours introuvable' });
    return null;
  }
  return cours;
};

const chargerLecon = async (req, res) => {
  const cours = await chargerCours(req, res);
  if (!cours) return {};
  if (!idValide(req.params.leconId)) {
    res.status(400).json({ message: 'Identifiant de leçon invalide' });
    return {};
  }
  const lecon = await Lesson.findById(req.params.leconId);
  if (!lecon || lecon.cours_id !== cours.id) {
    res.status(404).json({ message: 'Leçon introuvable' });
    return {};
  }
  return { cours, lecon };
};

const verifierCategorie = async (categorie_id) => {
  if (!categorie_id) return true;
  return idValide(categorie_id) && !!(await Category.findById(categorie_id));
};

exports.stats = async (req, res) => {
  try {
    const [cours, lecons, inscrits] = await Promise.all([
      Course.countByTeacher(req.user.id),
      Lesson.countByTeacher(req.user.id),
      Enrollment.countByTeacher(req.user.id)
    ]);
    res.json({ cours, lecons, inscrits });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.creerCours = async (req, res) => {
  try {
    const { titre, description, niveau, categorie_id } = req.body;
    if (!texteValide(titre, 3, 200)) {
      return res.status(400).json({ message: 'Titre invalide' });
    }
    if (niveau && !niveaux.includes(niveau)) {
      return res.status(400).json({ message: 'Niveau invalide' });
    }
    if (!(await verifierCategorie(categorie_id))) {
      return res.status(400).json({ message: 'Catégorie invalide' });
    }
    const id = await Course.create({
      titre: titre.trim(),
      description: description || null,
      niveau: niveau || 'debutant',
      categorie_id: categorie_id || null,
      professeur_id: req.user.id
    });
    res.status(201).json({ message: 'Cours créé', cours: await Course.findById(id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.mesCours = async (req, res) => {
  try {
    res.json({ cours: await Course.listByTeacher(req.user.id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.voirCours = async (req, res) => {
  try {
    const cours = await chargerCours(req, res);
    if (!cours) return;
    res.json({ cours, lecons: await Lesson.listByCourse(cours.id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.modifierCours = async (req, res) => {
  try {
    const cours = await chargerCours(req, res);
    if (!cours) return;
    const { titre, description, niveau, categorie_id } = req.body;
    if (!texteValide(titre, 3, 200)) {
      return res.status(400).json({ message: 'Titre invalide' });
    }
    if (niveau && !niveaux.includes(niveau)) {
      return res.status(400).json({ message: 'Niveau invalide' });
    }
    if (!(await verifierCategorie(categorie_id))) {
      return res.status(400).json({ message: 'Catégorie invalide' });
    }
    await Course.update(cours.id, {
      titre: titre.trim(),
      description: description || null,
      niveau: niveau || cours.niveau,
      categorie_id: categorie_id || null
    });
    res.json({ message: 'Cours mis à jour', cours: await Course.findById(cours.id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.supprimerCours = async (req, res) => {
  try {
    const cours = await chargerCours(req, res);
    if (!cours) return;
    await Course.remove(cours.id);
    res.json({ message: 'Cours supprimé' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.soumettreCours = async (req, res) => {
  try {
    const cours = await chargerCours(req, res);
    if (!cours) return;
    if (!['brouillon', 'refuse'].includes(cours.statut)) {
      return res.status(400).json({ message: 'Ce cours ne peut pas être soumis' });
    }
    if (cours.total_lecons < 1) {
      return res.status(400).json({ message: 'Ajoutez au moins une leçon avant de soumettre' });
    }
    await Course.setStatus(cours.id, 'en_attente');
    res.json({ message: 'Cours soumis pour validation' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.listerEtudiants = async (req, res) => {
  try {
    const cours = await chargerCours(req, res);
    if (!cours) return;
    res.json({ etudiants: await Enrollment.listByCourse(cours.id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.creerLecon = async (req, res) => {
  try {
    const cours = await chargerCours(req, res);
    if (!cours) return;
    const { titre, contenu, video_url } = req.body;
    if (!texteValide(titre, 2, 200)) {
      return res.status(400).json({ message: 'Titre de leçon invalide' });
    }
    const id = await Lesson.create({ cours_id: cours.id, titre: titre.trim(), contenu: contenu || null, video_url: video_url || null });
    res.status(201).json({ message: 'Leçon créée', lecon: await Lesson.findById(id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.modifierLecon = async (req, res) => {
  try {
    const { cours, lecon } = await chargerLecon(req, res);
    if (!lecon) return;
    const { titre, contenu, video_url, position } = req.body;
    if (!texteValide(titre, 2, 200)) {
      return res.status(400).json({ message: 'Titre de leçon invalide' });
    }
    await Lesson.update(lecon.id, {
      titre: titre.trim(),
      contenu: contenu !== undefined ? contenu : lecon.contenu,
      video_url: video_url !== undefined ? video_url : lecon.video_url,
      position: idValide(position) ? Number(position) : lecon.position
    });
    res.json({ message: 'Leçon mise à jour', lecon: await Lesson.findById(lecon.id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.supprimerLecon = async (req, res) => {
  try {
    const { lecon } = await chargerLecon(req, res);
    if (!lecon) return;
    await Lesson.remove(lecon.id);
    res.json({ message: 'Leçon supprimée' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};
