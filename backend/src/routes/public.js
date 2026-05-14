const express = require('express');
const router = express.Router();
const { getPublicExam } = require('../controllers/publicController');
const { startExam, submitExam } = require('../controllers/examResponseController');

// No auth needed — public exam taking
router.get('/exams/:id', getPublicExam);
router.post('/exams/:id/start', startExam);
router.post('/exams/:id/submit', submitExam);

module.exports = router;
