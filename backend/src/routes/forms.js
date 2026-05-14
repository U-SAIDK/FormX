const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  listForms, createForm, getForm, updateForm, deleteForm,
  addQuestion, updateQuestion, deleteQuestion, reorderQuestions,
} = require('../controllers/formController');

router.use(auth); // All form routes require authentication

router.get('/', listForms);
router.post('/', createForm);
router.get('/:id', getForm);
router.put('/:id', updateForm);
router.delete('/:id', deleteForm);

router.post('/:id/questions', addQuestion);
router.put('/:id/questions/reorder', reorderQuestions);
router.put('/:id/questions/:qid', updateQuestion);
router.delete('/:id/questions/:qid', deleteQuestion);

module.exports = router;
