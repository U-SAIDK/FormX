const prisma = require('../utils/prisma');

// Auto-grade a single answer
function gradeAnswer(question, value) {
  const { type, options, points, negativeMarks } = question;
  if (!value || value === '') return { isCorrect: null, pointsAwarded: 0 };

  if (type === 'multiple_choice' || type === 'true_false') {
    const correctOption = options.find((o) => o.isCorrect);
    if (!correctOption) return { isCorrect: null, pointsAwarded: 0 };
    const correct = correctOption.id === value || correctOption.text === value;
    return {
      isCorrect: correct,
      pointsAwarded: correct ? points : -negativeMarks,
    };
  }

  if (type === 'multiple_select') {
    let selected;
    try { selected = JSON.parse(value); } catch { selected = []; }
    const correctIds = options.filter((o) => o.isCorrect).map((o) => o.id);
    const isFullyCorrect =
      correctIds.length === selected.length &&
      correctIds.every((id) => selected.includes(id));
    return {
      isCorrect: isFullyCorrect,
      pointsAwarded: isFullyCorrect ? points : -negativeMarks,
    };
  }

  if (type === 'matching') {
    let pairs;
    try { pairs = JSON.parse(value); } catch { pairs = {}; }
    const allCorrect = options.every((opt) => pairs[opt.id] === opt.matchTarget);
    return {
      isCorrect: allCorrect,
      pointsAwarded: allCorrect ? points : -negativeMarks,
    };
  }

  // Short answer, essay, coding, file upload — not auto-graded
  return { isCorrect: null, pointsAwarded: null };
}

// POST /api/public/exams/:id/start  (no auth)
const startExam = async (req, res) => {
  const { studentName, studentEmail } = req.body;
  try {
    const exam = await prisma.exam.findFirst({
      where: { id: req.params.id, status: 'published' },
    });
    if (!exam) return res.status(404).json({ error: 'Exam not found or not published' });

    const response = await prisma.examResponse.create({
      data: {
        examId: req.params.id,
        studentName: studentName || null,
        studentEmail: studentEmail || null,
        status: 'in_progress',
      },
    });
    res.status(201).json({ responseId: response.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// POST /api/public/exams/:id/submit  (no auth)
const submitExam = async (req, res) => {
  const { responseId, answers, timeSpentSecs } = req.body;
  if (!responseId) return res.status(400).json({ error: 'responseId required' });

  try {
    const exam = await prisma.exam.findFirst({
      where: { id: req.params.id },
      include: {
        sections: {
          orderBy: { order: 'asc' },
          include: {
            questions: {
              orderBy: { order: 'asc' },
              include: { options: true },
            },
          },
        },
      },
    });
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    const response = await prisma.examResponse.findFirst({ where: { id: responseId } });
    if (!response) return res.status(404).json({ error: 'Response not found' });

    // Build answers and calculate scores
    const allQuestions = exam.sections.flatMap((s) => s.questions);
    const answerData = [];
    let totalScore = 0;
    let maxScore = 0;

    for (const question of allQuestions) {
      const value = answers?.[question.id];
      const serializedValue = Array.isArray(value) ? JSON.stringify(value) : (value || null);
      const { isCorrect, pointsAwarded } = gradeAnswer(question, serializedValue);

      maxScore += question.points;
      if (pointsAwarded !== null) totalScore += Math.max(0, pointsAwarded);

      answerData.push({
        responseId,
        questionId: question.id,
        value: serializedValue,
        isCorrect,
        pointsAwarded,
      });
    }

    // Section-level scores
    const sectionScores = exam.sections.map((section) => {
      const sectionQuestions = section.questions;
      let sScore = 0;
      let sMax = 0;
      for (const q of sectionQuestions) {
        sMax += q.points;
        const ad = answerData.find((a) => a.questionId === q.id);
        if (ad?.pointsAwarded !== null && ad?.pointsAwarded !== undefined) {
          sScore += Math.max(0, ad.pointsAwarded);
        }
      }
      return { responseId, sectionId: section.id, score: sScore, maxScore: sMax };
    });

    const percentageScore = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
    const passed = exam.passingScore !== null ? percentageScore >= exam.passingScore : null;

    // Persist everything
    await prisma.answer.createMany({ data: answerData });
    await prisma.sectionScore.createMany({ data: sectionScores });
    await prisma.examResponse.update({
      where: { id: responseId },
      data: {
        submittedAt: new Date(),
        timeSpentSecs: timeSpentSecs || null,
        totalScore,
        maxScore,
        percentageScore,
        passed,
        status: 'submitted',
      },
    });

    const result = {
      success: true,
      score: totalScore,
      maxScore,
      percentage: Math.round(percentageScore * 10) / 10,
      passed,
    };

    if (exam.showResults) {
      result.sectionScores = sectionScores.map((ss) => {
        const sec = exam.sections.find((s) => s.id === ss.sectionId);
        return { sectionTitle: sec?.title, score: ss.score, maxScore: ss.maxScore };
      });
    }

    if (exam.showCorrectAnswers) {
      result.correctAnswers = allQuestions.reduce((acc, q) => {
        const correct = q.options.filter((o) => o.isCorrect).map((o) => o.text);
        acc[q.id] = correct;
        return acc;
      }, {});
    }

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// GET /api/exams/:id/responses  (auth required)
const getResponses = async (req, res) => {
  try {
    const exam = await prisma.exam.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    const responses = await prisma.examResponse.findMany({
      where: { examId: req.params.id, status: { in: ['submitted', 'graded'] } },
      include: {
        answers: { include: { question: true } },
        sectionScores: { include: { section: true } },
      },
      orderBy: { submittedAt: 'desc' },
    });

    // Build analytics
    const total = responses.length;
    const avgScore = total > 0
      ? responses.reduce((s, r) => s + (r.percentageScore || 0), 0) / total
      : 0;
    const passCount = responses.filter((r) => r.passed === true).length;

    // Question-level stats
    const allAnswers = responses.flatMap((r) => r.answers);
    const questionStats = {};
    for (const ans of allAnswers) {
      if (!questionStats[ans.questionId]) {
        questionStats[ans.questionId] = {
          questionTitle: ans.question.title,
          type: ans.question.type,
          totalAnswers: 0,
          correctCount: 0,
          values: [],
        };
      }
      questionStats[ans.questionId].totalAnswers++;
      if (ans.isCorrect) questionStats[ans.questionId].correctCount++;
      if (ans.value) questionStats[ans.questionId].values.push(ans.value);
    }

    res.json({
      exam: { id: exam.id, title: exam.title, passingScore: exam.passingScore },
      responses: responses.map((r) => ({
        id: r.id,
        studentName: r.studentName,
        studentEmail: r.studentEmail,
        submittedAt: r.submittedAt,
        totalScore: r.totalScore,
        maxScore: r.maxScore,
        percentageScore: r.percentageScore,
        passed: r.passed,
        timeSpentSecs: r.timeSpentSecs,
        sectionScores: r.sectionScores,
        answers: r.answers.map((a) => ({
          questionId: a.questionId,
          questionTitle: a.question.title,
          value: a.value,
          isCorrect: a.isCorrect,
          pointsAwarded: a.pointsAwarded,
        })),
      })),
      analytics: {
        total,
        avgScore: Math.round(avgScore * 10) / 10,
        passRate: total > 0 ? Math.round((passCount / total) * 100) : 0,
        questionStats,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { startExam, submitExam, getResponses };
