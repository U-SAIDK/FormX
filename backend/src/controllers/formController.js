const prisma = require('../utils/prisma');

// GET /api/forms - list user's forms
const listForms = async (req, res) => {
  try {
    const forms = await prisma.form.findMany({
      where: { userId: req.userId },
      include: {
        _count: { select: { responses: true, questions: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(forms);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// POST /api/forms - create form
const createForm = async (req, res) => {
  const { title, description } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  try {
    const form = await prisma.form.create({
      data: { title, description: description || '', userId: req.userId },
    });
    res.status(201).json(form);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// GET /api/forms/:id - get single form with questions
const getForm = async (req, res) => {
  try {
    const form = await prisma.form.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: {
        questions: {
          include: { options: { orderBy: { order: 'asc' } } },
          orderBy: { order: 'asc' },
        },
      },
    });
    if (!form) return res.status(404).json({ error: 'Form not found' });
    res.json(form);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// PUT /api/forms/:id - update form metadata
const updateForm = async (req, res) => {
  const { title, description } = req.body;
  try {
    const form = await prisma.form.updateMany({
      where: { id: req.params.id, userId: req.userId },
      data: { title, description },
    });
    if (form.count === 0) return res.status(404).json({ error: 'Form not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// DELETE /api/forms/:id - delete form
const deleteForm = async (req, res) => {
  try {
    const deleted = await prisma.form.deleteMany({
      where: { id: req.params.id, userId: req.userId },
    });
    if (deleted.count === 0) return res.status(404).json({ error: 'Form not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// POST /api/forms/:id/questions - add question
const addQuestion = async (req, res) => {
  const { type, title, required, options, order } = req.body;
  if (!type || !title) return res.status(400).json({ error: 'Type and title required' });

  try {
    // Verify form belongs to user
    const form = await prisma.form.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!form) return res.status(404).json({ error: 'Form not found' });

    // Get max order if not provided
    let questionOrder = order;
    if (questionOrder === undefined) {
      const last = await prisma.question.findFirst({
        where: { formId: req.params.id },
        orderBy: { order: 'desc' },
      });
      questionOrder = last ? last.order + 1 : 0;
    }

    const question = await prisma.question.create({
      data: {
        formId: req.params.id,
        type,
        title,
        required: required || false,
        order: questionOrder,
        options: {
          create: (options || []).map((opt, i) => ({ text: opt, order: i })),
        },
      },
      include: { options: { orderBy: { order: 'asc' } } },
    });
    res.status(201).json(question);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// PUT /api/forms/:id/questions/:qid - update question
const updateQuestion = async (req, res) => {
  const { title, required, options, order } = req.body;
  try {
    // Verify ownership
    const form = await prisma.form.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!form) return res.status(404).json({ error: 'Form not found' });

    // Update question fields
    await prisma.question.update({
      where: { id: req.params.qid },
      data: {
        ...(title !== undefined && { title }),
        ...(required !== undefined && { required }),
        ...(order !== undefined && { order }),
      },
    });

    // Replace options if provided
    if (options !== undefined) {
      await prisma.option.deleteMany({ where: { questionId: req.params.qid } });
      if (options.length > 0) {
        await prisma.option.createMany({
          data: options.map((opt, i) => ({
            questionId: req.params.qid,
            text: opt,
            order: i,
          })),
        });
      }
    }

    const updated = await prisma.question.findUnique({
      where: { id: req.params.qid },
      include: { options: { orderBy: { order: 'asc' } } },
    });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// DELETE /api/forms/:id/questions/:qid - delete question
const deleteQuestion = async (req, res) => {
  try {
    const form = await prisma.form.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!form) return res.status(404).json({ error: 'Form not found' });

    await prisma.question.delete({ where: { id: req.params.qid } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// PUT /api/forms/:id/questions/reorder - reorder questions
const reorderQuestions = async (req, res) => {
  const { questions } = req.body; // Array of { id, order }
  try {
    const form = await prisma.form.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!form) return res.status(404).json({ error: 'Form not found' });

    await Promise.all(
      questions.map(({ id, order }) =>
        prisma.question.update({ where: { id }, data: { order } })
      )
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = {
  listForms, createForm, getForm, updateForm, deleteForm,
  addQuestion, updateQuestion, deleteQuestion, reorderQuestions,
};
