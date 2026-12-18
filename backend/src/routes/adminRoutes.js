const express = require('express');
const router = express.Router();
const admin = require('../controllers/adminController');
const { verifierToken, autoriser } = require('../middleware/auth');

router.use(verifierToken, autoriser('super_admin', 'admin'));

router.get('/stats', admin.stats);

router.post('/utilisateurs', admin.utilisateurs.creer);
router.get('/utilisateurs', admin.utilisateurs.lister);
router.get('/utilisateurs/:id', admin.utilisateurs.voir);
router.put('/utilisateurs/:id', admin.utilisateurs.modifier);
router.patch('/utilisateurs/:id/actif', admin.utilisateurs.basculerActif);
router.patch('/utilisateurs/:id/mot-de-passe', admin.utilisateurs.reinitialiserMotDePasse);
router.delete('/utilisateurs/:id', admin.utilisateurs.supprimer);

router.post('/categories', admin.creerCategorie);
router.get('/categories', admin.listerCategories);
router.put('/categories/:id', admin.modifierCategorie);
router.delete('/categories/:id', admin.supprimerCategorie);

router.get('/cours', admin.listerCours);
router.patch('/cours/:id/valider', admin.validerCours);
router.patch('/cours/:id/refuser', admin.refuserCours);
router.patch('/cours/:id/depublier', admin.depublierCours);
router.delete('/cours/:id', admin.supprimerCours);

module.exports = router;
