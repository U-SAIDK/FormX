const prisma = require('../utils/prisma');

// GET /api/question-bank
const listBank = async (req, res) => {
  try {
    const { tags, search } = req.query;
    const items = await prisma.questionBank.findMany({
      where: {
        userId: req.userId,
        ...(search && { title: { contains: search } }),
        ...(tags && { tags: { contains: tags } }),
      },
      orderBy: { createdAt: 'desc' },
    });
    // Parse options JSON for each item
    const parsed = items.map((item) => ({
      ...item,
      options: JSON.parse(item.optionsJson || '[]'),
    }));
    res.json(parsed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// POST /api/question-bank
const addToBank = async (req, res) => {
  const { type, title, description, points, difficulty, explanation, tags, options } = req.body;
  if (!type || !title) return res.status(400).json({ error: 'Type and title required' });

  try {
    const item = await prisma.questionBank.create({
      data: {
        userId: req.userId,
        type,
        title,
        description: description || null,
        points: points || 1,
        difficulty: difficulty || 'medium',
        explanation: explanation || null,
        tags: tags || '',
        optionsJson: JSON.stringify(options || []),
      },
    });
    res.status(201).json({ ...item, options: JSON.parse(item.optionsJson) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// DELETE /api/question-bank/:id
const deleteFromBank = async (req, res) => {
  try {
    const deleted = await prisma.questionBank.deleteMany({
      where: { id: req.params.id, userId: req.userId },
    });
    if (deleted.count === 0) return res.status(404).json({ error: 'Item not found' });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// POST /api/question-bank/:id/use  — creates a question in a section from a bank item
const useFromBank = async (req, res) => {
  const { examId, sectionId } = req.body;
  if (!examId || !sectionId) return res.status(400).json({ error: 'examId and sectionId required' });

  try {
    // Verify ownership
    const exam = await prisma.exam.findFirst({ where: { id: examId, userId: req.userId } });
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    const bankItem = await prisma.questionBank.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!bankItem) return res.status(404).json({ error: 'Bank item not found' });

    const last = await prisma.question.findFirst({
      where: { sectionId },
      orderBy: { order: 'desc' },
    });
    const order = last ? last.order + 1 : 0;
    const options = JSON.parse(bankItem.optionsJson || '[]');

    const question = await prisma.question.create({
      data: {
        sectionId,
        type: bankItem.type,
        title: bankItem.title,
        description: bankItem.description,
        required: true,
        points: bankItem.points,
        difficulty: bankItem.difficulty,
        explanation: bankItem.explanation,
        order,
        options: {
          create: options.map((opt, i) => ({
            text: opt.text,
            isCorrect: opt.isCorrect || false,
            order: i,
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

module.exports = { listBank, addToBank, deleteFromBank, useFromBank };
