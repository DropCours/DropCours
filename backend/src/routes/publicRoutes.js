const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

router.get('/catalogue', publicController.catalogue);
router.get('/categories', publicController.categories);

module.exports = router;
