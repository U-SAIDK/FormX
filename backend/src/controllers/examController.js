const prisma = require('../utils/prisma');

// GET /api/exams
const listExams = async (req, res) => {
  try {
    const exams = await prisma.exam.findMany({
      where: { userId: req.userId },
      include: {
        _count: { select: { responses: true, sections: true } },
        sections: { include: { _count: { select: { questions: true } } } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const enriched = exams.map((e) => ({
      ...e,
      questionCount: e.sections.reduce((sum, s) => sum + s._count.questions, 0),
    }));

    res.json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// POST /api/exams
const createExam = async (req, res) => {
  const { title, description } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  try {
    const exam = await prisma.exam.create({
      data: {
        title,
        description: description || '',
        userId: req.userId,
        sections: {
          create: [{ title: 'Section 1', order: 0 }],
        },
      },
      include: {
        sections: {
          include: { questions: { include: { options: true } } },
          orderBy: { order: 'asc' },
        },
      },
    });
    res.status(201).json(exam);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// GET /api/exams/:id
const getExam = async (req, res) => {
  try {
    const exam = await prisma.exam.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: {
        sections: {
          orderBy: { order: 'asc' },
          include: {
            questions: {
              orderBy: { order: 'asc' },
              include: { options: { orderBy: { order: 'asc' } } },
            },
          },
        },
      },
    });
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    res.json(exam);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// PUT /api/exams/:id
const updateExam = async (req, res) => {
  const {
    title, description, instructions,
    timeLimitMins, passingScore, maxAttempts,
    shuffleQuestions, shuffleOptions, showResults, showCorrectAnswers, allowReview,
    availableFrom, availableTo,
    fullscreenMode, preventTabSwitch, restrictCopyPaste, requireStudentInfo,
  } = req.body;

  try {
    const result = await prisma.exam.updateMany({
      where: { id: req.params.id, userId: req.userId },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(instructions !== undefined && { instructions }),
        ...(timeLimitMins !== undefined && { timeLimitMins }),
        ...(passingScore !== undefined && { passingScore }),
        ...(maxAttempts !== undefined && { maxAttempts }),
        ...(shuffleQuestions !== undefined && { shuffleQuestions }),
        ...(shuffleOptions !== undefined && { shuffleOptions }),
        ...(showResults !== undefined && { showResults }),
        ...(showCorrectAnswers !== undefined && { showCorrectAnswers }),
        ...(allowReview !== undefined && { allowReview }),
        ...(availableFrom !== undefined && { availableFrom: availableFrom ? new Date(availableFrom) : null }),
        ...(availableTo !== undefined && { availableTo: availableTo ? new Date(availableTo) : null }),
        ...(fullscreenMode !== undefined && { fullscreenMode }),
        ...(preventTabSwitch !== undefined && { preventTabSwitch }),
        ...(restrictCopyPaste !== undefined && { restrictCopyPaste }),
        ...(requireStudentInfo !== undefined && { requireStudentInfo }),
      },
    });
    if (result.count === 0) return res.status(404).json({ error: 'Exam not found' });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// PUT /api/exams/:id/publish
const publishExam = async (req, res) => {
  try {
    const result = await prisma.exam.updateMany({
      where: { id: req.params.id, userId: req.userId },
      data: { status: 'published' },
    });
    if (result.count === 0) return res.status(404).json({ error: 'Exam not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// PUT /api/exams/:id/unpublish
const unpublishExam = async (req, res) => {
  try {
    const result = await prisma.exam.updateMany({
      where: { id: req.params.id, userId: req.userId },
      data: { status: 'draft' },
    });
    if (result.count === 0) return res.status(404).json({ error: 'Exam not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// DELETE /api/exams/:id
const deleteExam = async (req, res) => {
  try {
    const deleted = await prisma.exam.deleteMany({
      where: { id: req.params.id, userId: req.userId },
    });
    if (deleted.count === 0) return res.status(404).json({ error: 'Exam not found' });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { listExams, createExam, getExam, updateExam, publishExam, unpublishExam, deleteExam };
