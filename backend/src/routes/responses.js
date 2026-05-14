const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getResponses } = require('../controllers/responseController');

router.use(auth);

router.get('/form/:formId', getResponses);

module.exports = router;
