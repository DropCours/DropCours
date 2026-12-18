const express = require('express');
const router = express.Router();
const student = require('../controllers/studentController');
const { verifierToken, autoriser } = require('../middleware/auth');

router.use(verifierToken, autoriser('student'));

router.get('/stats', student.stats);
router.get('/categories', student.categories);

router.get('/catalogue', student.catalogue);
router.get('/catalogue/:id', student.detailCours);
router.post('/catalogue/:id/inscription', student.sInscrire);

router.get('/mes-cours', student.mesCours);
router.delete('/mes-cours/:id', student.seDesinscrire);
router.get('/mes-cours/:id/lecons/:leconId', student.voirLecon);
router.post('/mes-cours/:id/lecons/:leconId/terminer', student.terminerLecon);
router.delete('/mes-cours/:id/lecons/:leconId/terminer', student.annulerLecon);

module.exports = router;
