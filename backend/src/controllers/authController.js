const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { emailValide, texteValide, motDePasseValide } = require('../utils/validation');

const redirections = {
  super_admin: '/dashbord_super_admin.html',
  admin: '/dashbord_admin.html',
  teacher: '/dashbord_teacher.html',
  student: '/dashbord_student.html'
};

const signer = (user) => jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '1d' });

exports.inscription = async (req, res) => {
  try {
    const { nom, prenom, email, mot_de_passe } = req.body;
    if (!texteValide(nom, 2, 100) || !texteValide(prenom, 2, 100)) {
      return res.status(400).json({ message: 'Nom et prénom invalides' });
    }
    if (!emailValide(email)) {
      return res.status(400).json({ message: 'Email invalide' });
    }
    if (!motDePasseValide(mot_de_passe)) {
      return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 8 caractères' });
    }
    if (await User.findByEmail(email)) {
      return res.status(409).json({ message: 'Cet email est déjà utilisé' });
    }
    const hash = await bcrypt.hash(mot_de_passe, 10);
    const id = await User.create({ nom: nom.trim(), prenom: prenom.trim(), email: email.trim(), mot_de_passe: hash, role: 'student' });
    const user = await User.findById(id);
    res.status(201).json({ message: 'Inscription réussie', token: signer(user), user, redirection: redirections[user.role] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.connexion = async (req, res) => {
  try {
    const { email, mot_de_passe } = req.body;
    if (!emailValide(email) || !mot_de_passe) {
      return res.status(400).json({ message: 'Email et mot de passe requis' });
    }
    const user = await User.findByEmail(email.trim());
    if (!user || !(await bcrypt.compare(mot_de_passe, user.mot_de_passe))) {
      return res.status(401).json({ message: 'Identifiants incorrects' });
    }
    if (!user.actif) {
      return res.status(403).json({ message: 'Compte désactivé' });
    }
    const { mot_de_passe: _, ...profil } = user;
    res.json({ message: 'Connexion réussie', token: signer(user), user: profil, redirection: redirections[user.role] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.profil = (req, res) => {
  res.json({ user: req.user, redirection: redirections[req.user.role] });
};

exports.modifierProfil = async (req, res) => {
  try {
    const { nom, prenom, email } = req.body;
    if (!texteValide(nom, 2, 100) || !texteValide(prenom, 2, 100) || !emailValide(email)) {
      return res.status(400).json({ message: 'Données invalides' });
    }
    const existant = await User.findByEmail(email.trim());
    if (existant && existant.id !== req.user.id) {
      return res.status(409).json({ message: 'Cet email est déjà utilisé' });
    }
    await User.update(req.user.id, { nom: nom.trim(), prenom: prenom.trim(), email: email.trim() });
    res.json({ message: 'Profil mis à jour', user: await User.findById(req.user.id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.changerMotDePasse = async (req, res) => {
  try {
    const { ancien_mot_de_passe, nouveau_mot_de_passe } = req.body;
    if (!motDePasseValide(nouveau_mot_de_passe)) {
      return res.status(400).json({ message: 'Le nouveau mot de passe doit contenir au moins 8 caractères' });
    }
    const user = await User.findByEmail(req.user.email);
    if (!(await bcrypt.compare(ancien_mot_de_passe || '', user.mot_de_passe))) {
      return res.status(401).json({ message: 'Ancien mot de passe incorrect' });
    }
    await User.updatePassword(req.user.id, await bcrypt.hash(nouveau_mot_de_passe, 10));
    res.json({ message: 'Mot de passe modifié' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};
