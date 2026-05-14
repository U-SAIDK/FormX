const prisma = require('../utils/prisma');

async function verifyExamOwner(examId, userId) {
  const exam = await prisma.exam.findFirst({ where: { id: examId, userId } });
  return !!exam;
}

// POST /api/exams/:id/sections/:sid/questions
const addQuestion = async (req, res) => {
  const { type, title, description, required, points, negativeMarks, difficulty, options, codeLanguage, codeTemplate } = req.body;
  if (!type || !title) return res.status(400).json({ error: 'Type and title required' });

  try {
    if (!(await verifyExamOwner(req.params.id, req.userId)))
      return res.status(404).json({ error: 'Exam not found' });

    const last = await prisma.question.findFirst({
      where: { sectionId: req.params.sid },
      orderBy: { order: 'desc' },
    });
    const order = last ? last.order + 1 : 0;

    // Build default options for certain types
    let builtOptions = options || [];
    if (type === 'true_false' && builtOptions.length === 0) {
      builtOptions = [
        { text: 'True', isCorrect: false, order: 0 },
        { text: 'False', isCorrect: false, order: 1 },
      ];
    } else if ((type === 'multiple_choice' || type === 'multiple_select') && builtOptions.length === 0) {
      builtOptions = [
        { text: 'Option A', isCorrect: false, order: 0 },
        { text: 'Option B', isCorrect: false, order: 1 },
      ];
    } else if (type === 'matching' && builtOptions.length === 0) {
      builtOptions = [
        { text: 'Item 1', matchTarget: 'Match 1', isCorrect: false, order: 0 },
        { text: 'Item 2', matchTarget: 'Match 2', isCorrect: false, order: 1 },
      ];
    }

    const question = await prisma.question.create({
      data: {
        sectionId: req.params.sid,
        type,
        title,
        description: description || null,
        required: required !== undefined ? required : true,
        points: points || 1,
        negativeMarks: negativeMarks || 0,
        difficulty: difficulty || 'medium',
        codeLanguage: codeLanguage || null,
        codeTemplate: codeTemplate || null,
        order,
        options: {
          create: builtOptions.map((opt, i) => ({
            text: opt.text || opt,
            isCorrect: opt.isCorrect || false,
            order: opt.order !== undefined ? opt.order : i,
            matchTarget: opt.matchTarget || null,
          })),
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

// PUT /api/exams/:id/sections/:sid/questions/:qid
const updateQuestion = async (req, res) => {
  const {
    title, description, type, required, points, negativeMarks, difficulty,
    explanation, options, codeLanguage, codeTemplate, conditionalLogic,
  } = req.body;

  try {
    if (!(await verifyExamOwner(req.params.id, req.userId)))
      return res.status(404).json({ error: 'Exam not found' });

    await prisma.question.update({
      where: { id: req.params.qid },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(type !== undefined && { type }),
        ...(required !== undefined && { required }),
        ...(points !== undefined && { points }),
        ...(negativeMarks !== undefined && { negativeMarks }),
        ...(difficulty !== undefined && { difficulty }),
        ...(explanation !== undefined && { explanation }),
        ...(codeLanguage !== undefined && { codeLanguage }),
        ...(codeTemplate !== undefined && { codeTemplate }),
        ...(conditionalLogic !== undefined && { conditionalLogic: JSON.stringify(conditionalLogic) }),
      },
    });

    // Replace options if provided
    if (options !== undefined) {
      await prisma.option.deleteMany({ where: { questionId: req.params.qid } });
      if (options.length > 0) {
        await prisma.option.createMany({
          data: options.map((opt, i) => ({
            questionId: req.params.qid,
            text: opt.text || opt,
            isCorrect: opt.isCorrect || false,
            order: opt.order !== undefined ? opt.order : i,
            matchTarget: opt.matchTarget || null,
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

// DELETE /api/exams/:id/sections/:sid/questions/:qid
const deleteQuestion = async (req, res) => {
  try {
    if (!(await verifyExamOwner(req.params.id, req.userId)))
      return res.status(404).json({ error: 'Exam not found' });

    await prisma.question.delete({ where: { id: req.params.qid } });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// PUT /api/exams/:id/sections/:sid/questions/reorder
const reorderQuestions = async (req, res) => {
  const { questions } = req.body;
  try {
    if (!(await verifyExamOwner(req.params.id, req.userId)))
      return res.status(404).json({ error: 'Exam not found' });

    await Promise.all(
      questions.map(({ id, order }) =>
        prisma.question.update({ where: { id }, data: { order } })
      )
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { addQuestion, updateQuestion, deleteQuestion, reorderQuestions };
