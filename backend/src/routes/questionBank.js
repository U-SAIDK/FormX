const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { listBank, addToBank, deleteFromBank, useFromBank } = require('../controllers/questionBankController');

router.use(auth);

router.get('/', listBank);
router.post('/', addToBank);
router.delete('/:id', deleteFromBank);
router.post('/:id/use', useFromBank);

module.exports = router;
