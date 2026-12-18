const express = require('express');
const router = express.Router();
const teacher = require('../controllers/teacherController');
const { verifierToken, autoriser } = require('../middleware/auth');

router.use(verifierToken, autoriser('teacher'));

router.get('/stats', teacher.stats);

router.post('/cours', teacher.creerCours);
router.get('/cours', teacher.mesCours);
router.get('/cours/:id', teacher.voirCours);
router.put('/cours/:id', teacher.modifierCours);
router.delete('/cours/:id', teacher.supprimerCours);
router.patch('/cours/:id/soumettre', teacher.soumettreCours);
router.get('/cours/:id/etudiants', teacher.listerEtudiants);

router.post('/cours/:id/lecons', teacher.creerLecon);
router.put('/cours/:id/lecons/:leconId', teacher.modifierLecon);
router.delete('/cours/:id/lecons/:leconId', teacher.supprimerLecon);

module.exports = router;
