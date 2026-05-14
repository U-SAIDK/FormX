const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { listExams, createExam, getExam, updateExam, publishExam, unpublishExam, deleteExam } = require('../controllers/examController');
const { addSection, updateSection, deleteSection, reorderSections } = require('../controllers/sectionController');
const { addQuestion, updateQuestion, deleteQuestion, reorderQuestions } = require('../controllers/questionController');
const { getResponses } = require('../controllers/examResponseController');

router.use(auth);

// Exam CRUD
router.get('/', listExams);
router.post('/', createExam);
router.get('/:id', getExam);
router.put('/:id', updateExam);
router.put('/:id/publish', publishExam);
router.put('/:id/unpublish', unpublishExam);
router.delete('/:id', deleteExam);

// Responses (analytics)
router.get('/:id/responses', getResponses);

// Sections
router.post('/:id/sections', addSection);
router.put('/:id/sections/reorder', reorderSections);
router.put('/:id/sections/:sid', updateSection);
router.delete('/:id/sections/:sid', deleteSection);

// Questions inside sections
router.post('/:id/sections/:sid/questions', addQuestion);
router.put('/:id/sections/:sid/questions/reorder', reorderQuestions);
router.put('/:id/sections/:sid/questions/:qid', updateQuestion);
router.delete('/:id/sections/:sid/questions/:qid', deleteQuestion);

module.exports = router;
