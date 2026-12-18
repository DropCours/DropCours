const express = require('express');
const router = express.Router();
const superAdmin = require('../controllers/superAdminController');
const { verifierToken, autoriser } = require('../middleware/auth');

router.use(verifierToken, autoriser('super_admin'));

router.get('/stats', superAdmin.stats);

router.post('/utilisateurs', superAdmin.utilisateurs.creer);
router.get('/utilisateurs', superAdmin.utilisateurs.lister);
router.get('/utilisateurs/:id', superAdmin.utilisateurs.voir);
router.put('/utilisateurs/:id', superAdmin.utilisateurs.modifier);
router.patch('/utilisateurs/:id/actif', superAdmin.utilisateurs.basculerActif);
router.patch('/utilisateurs/:id/mot-de-passe', superAdmin.utilisateurs.reinitialiserMotDePasse);
router.delete('/utilisateurs/:id', superAdmin.utilisateurs.supprimer);

router.get('/cours', superAdmin.listerCours);
router.delete('/cours/:id', superAdmin.supprimerCours);

module.exports = router;
