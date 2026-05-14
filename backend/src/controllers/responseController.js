const prisma = require('../utils/prisma');

// GET /api/responses/form/:formId - get all responses for a form
const getResponses = async (req, res) => {
  try {
    // Verify form belongs to user
    const form = await prisma.form.findFirst({
      where: { id: req.params.formId, userId: req.userId },
      include: {
        questions: {
          include: { options: { orderBy: { order: 'asc' } } },
          orderBy: { order: 'asc' },
        },
      },
    });
    if (!form) return res.status(404).json({ error: 'Form not found' });

    const responses = await prisma.response.findMany({
      where: { formId: req.params.formId },
      include: {
        answers: {
          include: { question: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Build analytics for MCQ/checkboxes
    const analytics = {};
    for (const q of form.questions) {
      if (q.type === 'multiple_choice' || q.type === 'checkboxes') {
        analytics[q.id] = { questionTitle: q.title, type: q.type, counts: {} };
        for (const opt of q.options) {
          analytics[q.id].counts[opt.text] = 0;
        }
      }
    }

    for (const response of responses) {
      for (const answer of response.answers) {
        if (analytics[answer.questionId]) {
          const values = answer.value.startsWith('[')
            ? JSON.parse(answer.value)
            : [answer.value];
          for (const val of values) {
            if (analytics[answer.questionId].counts[val] !== undefined) {
              analytics[answer.questionId].counts[val]++;
            } else {
              analytics[answer.questionId].counts[val] = 1;
            }
          }
        }
      }
    }

    res.json({ form, responses, analytics, total: responses.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getResponses };
