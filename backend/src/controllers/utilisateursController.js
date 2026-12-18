const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { emailValide, idValide, texteValide, motDePasseValide } = require('../utils/validation');

module.exports = (rolesGeres) => {
  const chargerCible = async (req, res) => {
    if (!idValide(req.params.id)) {
      res.status(400).json({ message: 'Identifiant invalide' });
      return null;
    }
    const cible = await User.findById(req.params.id);
    if (!cible || !rolesGeres.includes(cible.role)) {
      res.status(404).json({ message: 'Utilisateur introuvable' });
      return null;
    }
    return cible;
  };

  return {
    creer: async (req, res) => {
      try {
        const { nom, prenom, email, mot_de_passe, role } = req.body;
        if (!rolesGeres.includes(role)) {
          return res.status(403).json({ message: `Rôle autorisé : ${rolesGeres.join(', ')}` });
        }
        if (!texteValide(nom, 2, 100) || !texteValide(prenom, 2, 100)) {
          return res.status(400).json({ message: 'Nom et prénom invalides' });
        }
        if (!emailValide(email)) {
          return res.status(400).json({ message: 'Email invalide' });
        }
        if (!motDePasseValide(mot_de_passe)) {
          return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 8 caractères' });
        }
        if (await User.findByEmail(email.trim())) {
          return res.status(409).json({ message: 'Cet email est déjà utilisé' });
        }
        const hash = await bcrypt.hash(mot_de_passe, 10);
        const id = await User.create({ nom: nom.trim(), prenom: prenom.trim(), email: email.trim(), mot_de_passe: hash, role, cree_par: req.user.id });
        res.status(201).json({ message: 'Utilisateur créé', user: await User.findById(id) });
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur' });
      }
    },

    lister: async (req, res) => {
      try {
        const { role, recherche } = req.query;
        const roles = role && rolesGeres.includes(role) ? [role] : rolesGeres;
        res.json({ users: await User.list(roles, recherche || '') });
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur' });
      }
    },

    voir: async (req, res) => {
      try {
        const cible = await chargerCible(req, res);
        if (cible) res.json({ user: cible });
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur' });
      }
    },

    modifier: async (req, res) => {
      try {
        const cible = await chargerCible(req, res);
        if (!cible) return;
        const { nom, prenom, email } = req.body;
        if (!texteValide(nom, 2, 100) || !texteValide(prenom, 2, 100) || !emailValide(email)) {
          return res.status(400).json({ message: 'Données invalides' });
        }
        const existant = await User.findByEmail(email.trim());
        if (existant && existant.id !== cible.id) {
          return res.status(409).json({ message: 'Cet email est déjà utilisé' });
        }
        await User.update(cible.id, { nom: nom.trim(), prenom: prenom.trim(), email: email.trim() });
        res.json({ message: 'Utilisateur mis à jour', user: await User.findById(cible.id) });
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur' });
      }
    },

    basculerActif: async (req, res) => {
      try {
        const cible = await chargerCible(req, res);
        if (!cible) return;
        const actif = cible.actif ? 0 : 1;
        await User.setActif(cible.id, actif);
        res.json({ message: actif ? 'Compte activé' : 'Compte désactivé', actif });
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur' });
      }
    },

    reinitialiserMotDePasse: async (req, res) => {
      try {
        const cible = await chargerCible(req, res);
        if (!cible) return;
        const { nouveau_mot_de_passe } = req.body;
        if (!motDePasseValide(nouveau_mot_de_passe)) {
          return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 8 caractères' });
        }
        await User.updatePassword(cible.id, await bcrypt.hash(nouveau_mot_de_passe, 10));
        res.json({ message: 'Mot de passe réinitialisé' });
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur' });
      }
    },

    supprimer: async (req, res) => {
      try {
        const cible = await chargerCible(req, res);
        if (!cible) return;
        await User.remove(cible.id);
        res.json({ message: 'Utilisateur supprimé' });
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur' });
      }
    }
  };
};
