const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Progress = require('../models/Progress');
const Category = require('../models/Category');
const { idValide } = require('../utils/validation');

const chargerCoursPublie = async (req, res) => {
  if (!idValide(req.params.id)) {
    res.status(400).json({ message: 'Identifiant invalide' });
    return null;
  }
  const cours = await Course.findById(req.params.id);
  if (!cours || cours.statut !== 'publie') {
    res.status(404).json({ message: 'Cours introuvable' });
    return null;
  }
  return cours;
};

exports.stats = async (req, res) => {
  try {
    const [inscriptions, leconsTerminees] = await Promise.all([
      Enrollment.listByStudent(req.user.id),
      Progress.countByStudent(req.user.id)
    ]);
    const coursTermines = inscriptions.filter((c) => c.total_lecons > 0 && c.lecons_terminees >= c.total_lecons).length;
    res.json({
      cours_inscrits: inscriptions.length,
      cours_termines: coursTermines,
      lecons_terminees: leconsTerminees
    });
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

exports.catalogue = async (req, res) => {
  try {
    const { recherche, categorie_id, niveau } = req.query;
    const cours = await Course.listPublished({
      recherche: recherche || '',
      categorie_id: idValide(categorie_id) ? Number(categorie_id) : null,
      niveau: niveau || null
    });
    res.json({ cours });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.detailCours = async (req, res) => {
  try {
    const cours = await chargerCoursPublie(req, res);
    if (!cours) return;
    const inscrit = await Enrollment.exists(req.user.id, cours.id);
    const lecons = await Lesson.listByCourse(cours.id, inscrit);
    const terminees = inscrit ? await Progress.listByStudentCourse(req.user.id, cours.id) : [];
    res.json({ cours, inscrit, lecons, lecons_terminees: terminees });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.sInscrire = async (req, res) => {
  try {
    const cours = await chargerCoursPublie(req, res);
    if (!cours) return;
    if (await Enrollment.exists(req.user.id, cours.id)) {
      return res.status(409).json({ message: 'Vous êtes déjà inscrit à ce cours' });
    }
    await Enrollment.create(req.user.id, cours.id);
    res.status(201).json({ message: 'Inscription au cours réussie' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.seDesinscrire = async (req, res) => {
  try {
    if (!idValide(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }
    if (!(await Enrollment.exists(req.user.id, req.params.id))) {
      return res.status(404).json({ message: 'Inscription introuvable' });
    }
    await Enrollment.remove(req.user.id, req.params.id);
    res.json({ message: 'Désinscription réussie' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.mesCours = async (req, res) => {
  try {
    const cours = await Enrollment.listByStudent(req.user.id);
    res.json({
      cours: cours.map((c) => ({
        ...c,
        progression: c.total_lecons ? Math.round((c.lecons_terminees / c.total_lecons) * 100) : 0
      }))
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.voirLecon = async (req, res) => {
  try {
    const cours = await chargerCoursPublie(req, res);
    if (!cours) return;
    if (!(await Enrollment.exists(req.user.id, cours.id))) {
      return res.status(403).json({ message: 'Inscrivez-vous au cours pour accéder aux leçons' });
    }
    if (!idValide(req.params.leconId)) {
      return res.status(400).json({ message: 'Identifiant de leçon invalide' });
    }
    const lecon = await Lesson.findById(req.params.leconId);
    if (!lecon || lecon.cours_id !== cours.id) {
      return res.status(404).json({ message: 'Leçon introuvable' });
    }
    const terminees = await Progress.listByStudentCourse(req.user.id, cours.id);
    res.json({ lecon, terminee: terminees.includes(lecon.id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.terminerLecon = async (req, res) => {
  try {
    const cours = await chargerCoursPublie(req, res);
    if (!cours) return;
    if (!(await Enrollment.exists(req.user.id, cours.id))) {
      return res.status(403).json({ message: 'Inscrivez-vous au cours pour suivre vos progrès' });
    }
    if (!idValide(req.params.leconId)) {
      return res.status(400).json({ message: 'Identifiant de leçon invalide' });
    }
    const lecon = await Lesson.findById(req.params.leconId);
    if (!lecon || lecon.cours_id !== cours.id) {
      return res.status(404).json({ message: 'Leçon introuvable' });
    }
    await Progress.mark(req.user.id, lecon.id);
    const terminees = await Progress.listByStudentCourse(req.user.id, cours.id);
    res.json({ message: 'Leçon terminée', progression: Math.round((terminees.length / cours.total_lecons) * 100) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.annulerLecon = async (req, res) => {
  try {
    const cours = await chargerCoursPublie(req, res);
    if (!cours) return;
    if (!idValide(req.params.leconId)) {
      return res.status(400).json({ message: 'Identifiant de leçon invalide' });
    }
    await Progress.unmark(req.user.id, req.params.leconId);
    const terminees = await Progress.listByStudentCourse(req.user.id, cours.id);
    res.json({ message: 'Leçon marquée comme non terminée', progression: cours.total_lecons ? Math.round((terminees.length / cours.total_lecons) * 100) : 0 });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};
