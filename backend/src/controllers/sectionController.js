const prisma = require('../utils/prisma');

// Verify exam ownership
async function verifyExamOwner(examId, userId) {
  const exam = await prisma.exam.findFirst({ where: { id: examId, userId } });
  return !!exam;
}

// POST /api/exams/:id/sections
const addSection = async (req, res) => {
  const { title, description, instructions, timeLimitMins } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  try {
    if (!(await verifyExamOwner(req.params.id, req.userId)))
      return res.status(404).json({ error: 'Exam not found' });

    const last = await prisma.section.findFirst({
      where: { examId: req.params.id },
      orderBy: { order: 'desc' },
    });
    const order = last ? last.order + 1 : 0;

    const section = await prisma.section.create({
      data: {
        examId: req.params.id,
        title,
        description: description || null,
        instructions: instructions || null,
        timeLimitMins: timeLimitMins || null,
        order,
      },
      include: { questions: { include: { options: true } } },
    });
    res.status(201).json(section);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// PUT /api/exams/:id/sections/:sid
const updateSection = async (req, res) => {
  const { title, description, instructions, timeLimitMins, shuffleQuestions } = req.body;

  try {
    if (!(await verifyExamOwner(req.params.id, req.userId)))
      return res.status(404).json({ error: 'Exam not found' });

    const section = await prisma.section.updateMany({
      where: { id: req.params.sid, examId: req.params.id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(instructions !== undefined && { instructions }),
        ...(timeLimitMins !== undefined && { timeLimitMins }),
        ...(shuffleQuestions !== undefined && { shuffleQuestions }),
      },
    });
    if (section.count === 0) return res.status(404).json({ error: 'Section not found' });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// DELETE /api/exams/:id/sections/:sid
const deleteSection = async (req, res) => {
  try {
    if (!(await verifyExamOwner(req.params.id, req.userId)))
      return res.status(404).json({ error: 'Exam not found' });

    // Don't allow deleting the last section
    const count = await prisma.section.count({ where: { examId: req.params.id } });
    if (count <= 1) return res.status(400).json({ error: 'Cannot delete the only section' });

    await prisma.section.deleteMany({ where: { id: req.params.sid, examId: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// PUT /api/exams/:id/sections/reorder
const reorderSections = async (req, res) => {
  const { sections } = req.body; // [{ id, order }]
  try {
    if (!(await verifyExamOwner(req.params.id, req.userId)))
      return res.status(404).json({ error: 'Exam not found' });

    await Promise.all(
      sections.map(({ id, order }) =>
        prisma.section.update({ where: { id }, data: { order } })
      )
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { addSection, updateSection, deleteSection, reorderSections };
