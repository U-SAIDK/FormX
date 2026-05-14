const prisma = require('../utils/prisma');

// GET /api/public/exams/:id  — returns exam for taking (no correct-answer flags)
const getPublicExam = async (req, res) => {
  try {
    const exam = await prisma.exam.findFirst({
      where: { id: req.params.id, status: 'published' },
      include: {
        sections: {
          orderBy: { order: 'asc' },
          include: {
            questions: {
              orderBy: { order: 'asc' },
              include: {
                // isCorrect deliberately excluded from public view
                options: {
                  orderBy: { order: 'asc' },
                  select: { id: true, text: true, order: true, matchTarget: true },
                },
              },
            },
          },
        },
      },
    });

    if (!exam) return res.status(404).json({ error: 'Exam not found or not published' });

    const { userId: _u, ...safeExam } = exam;
    res.json(safeExam);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getPublicExam };
