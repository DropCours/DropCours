const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');
const { verifierToken } = require('../middleware/auth');

router.post('/inscription', auth.inscription);
router.post('/connexion', auth.connexion);
router.get('/profil', verifierToken, auth.profil);
router.put('/profil', verifierToken, auth.modifierProfil);
router.put('/mot-de-passe', verifierToken, auth.changerMotDePasse);

module.exports = router;
