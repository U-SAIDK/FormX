import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { getPublicExam, startPublicExam, submitPublicExam } from '../api/exams'

// Format seconds to MM:SS
function formatTime(secs) {
  const m = Math.floor(secs / 60).toString().padStart(2, '0')
  const s = (secs % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

function QuestionView({ question, answer, onChange }) {
  const { type, title, options, required, points } = question

  const handleSelect = (optId) => {
    if (type === 'multiple_choice' || type === 'true_false') {
      onChange(optId)
    } else if (type === 'multiple_select') {
      const current = Array.isArray(answer) ? answer : []
      if (current.includes(optId)) {
        onChange(current.filter((id) => id !== optId))
      } else {
        onChange([...current, optId])
      }
    }
  }

  const handleMatch = (optId, val) => {
    const current = typeof answer === 'object' && answer !== null ? answer : {}
    onChange({ ...current, [optId]: val })
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
      <div className="flex items-start gap-2 mb-4">
        <p className="flex-1 text-sm font-medium text-gray-900 dark:text-white leading-relaxed">
          {title}
          {required && <span className="text-red-500 ml-1">*</span>}
        </p>
        <span className="flex-shrink-0 text-xs text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-md">
          {points}pt{points !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Multiple choice / True-False */}
      {(type === 'multiple_choice' || type === 'true_false') && (
        <div className="space-y-2">
          {options.map((opt) => (
            <button
              key={opt.id}
              onClick={() => handleSelect(opt.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 text-left transition-all text-sm ${
                answer === opt.id
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300'
                  : 'border-gray-200 dark:border-gray-600 hover:border-brand-300 dark:hover:border-brand-600 text-gray-700 dark:text-gray-300'
              }`}
            >
              <span className={`w-4 h-4 rounded-full border-2 flex-shrink-0 transition-colors ${
                answer === opt.id ? 'border-brand-600 bg-brand-600' : 'border-gray-400'
              }`}>
                {answer === opt.id && (
                  <span className="block w-2 h-2 bg-white rounded-full m-auto mt-0.5" />
                )}
              </span>
              {opt.text}
            </button>
          ))}
        </div>
      )}

      {/* Multiple select */}
      {type === 'multiple_select' && (
        <div className="space-y-2">
          {options.map((opt) => {
            const selected = Array.isArray(answer) && answer.includes(opt.id)
            return (
              <button
                key={opt.id}
                onClick={() => handleSelect(opt.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 text-left transition-all text-sm ${
                  selected
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300'
                    : 'border-gray-200 dark:border-gray-600 hover:border-brand-300 dark:hover:border-brand-600 text-gray-700 dark:text-gray-300'
                }`}
              >
                <span className={`w-4 h-4 rounded flex-shrink-0 border-2 transition-colors flex items-center justify-center ${
                  selected ? 'border-brand-600 bg-brand-600' : 'border-gray-400'
                }`}>
                  {selected && (
                    <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </span>
                {opt.text}
              </button>
            )
          })}
          <p className="text-xs text-gray-400 mt-1">Select all that apply.</p>
        </div>
      )}

      {/* Short answer */}
      {type === 'short_answer' && (
        <input
          className="w-full text-sm border-b-2 border-gray-300 dark:border-gray-600 focus:border-brand-500 bg-transparent text-gray-900 dark:text-white py-1.5 focus:outline-none transition-colors"
          value={answer || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Your answer..."
        />
      )}

      {/* Long essay */}
      {type === 'long_essay' && (
        <textarea
          className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:border-brand-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none transition-colors resize-y"
          value={answer || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Write your answer here..."
          rows={5}
        />
      )}

      {/* Coding */}
      {type === 'coding' && (
        <div>
          {question.codeLanguage && (
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-mono text-gray-500 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">
                {question.codeLanguage}
              </span>
            </div>
          )}
          <textarea
            className="w-full text-sm font-mono border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-3 focus:border-brand-500 bg-gray-900 text-green-400 focus:outline-none transition-colors resize-y"
            value={answer || question.codeTemplate || ''}
            onChange={(e) => onChange(e.target.value)}
            rows={8}
            spellCheck={false}
          />
        </div>
      )}

      {/* File upload */}
      {type === 'file_upload' && (
        <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-8 text-center">
          <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <p className="text-sm text-gray-500 dark:text-gray-400">Click to upload or drag and drop</p>
          <input type="file" className="hidden" />
        </div>
      )}

      {/* Matching */}
      {type === 'matching' && (
        <div className="space-y-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">Match each item on the left with the correct option.</p>
          {options.map((opt) => (
            <div key={opt.id} className="flex items-center gap-3">
              <div className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-600">
                {opt.text}
              </div>
              <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
              <input
                className="flex-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="Your answer..."
                value={(answer?.[opt.id]) || ''}
                onChange={(e) => handleMatch(opt.id, e.target.value)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function ExamTakePage() {
  const { id } = useParams()
  const [exam, setExam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [phase, setPhase] = useState('info') // info | studentInfo | taking | result
  const [studentInfo, setStudentInfo] = useState({ name: '', email: '' })
  const [responseId, setResponseId] = useState(null)
  const [answers, setAnswers] = useState({})
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [timeLeft, setTimeLeft] = useState(null)
  const startTimeRef = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => {
    getPublicExam(id)
      .then((data) => { setExam(data); setLoading(false) })
      .catch(() => { setError('Exam not found or not available.'); setLoading(false) })
  }, [id])

  const startTimer = useCallback((mins) => {
    setTimeLeft(mins * 60)
    startTimeRef.current = Date.now()
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current)
          handleSubmit(true)
          return 0
        }
        return t - 1
      })
    }, 1000)
  }, [])

  useEffect(() => () => clearInterval(timerRef.current), [])

  const handleStart = async () => {
    try {
      const data = await startPublicExam(id, {
        studentName: studentInfo.name || null,
        studentEmail: studentInfo.email || null,
      })
      setResponseId(data.responseId)
      setPhase('taking')
      startTimeRef.current = Date.now()
      if (exam.timeLimitMins) startTimer(exam.timeLimitMins)
    } catch (err) {
      setError('Failed to start exam. Please try again.')
    }
  }

  const handleSubmit = async (autoSubmit = false) => {
    if (!autoSubmit) {
      const missingRequired = []
      for (const section of exam.sections) {
        for (const q of section.questions) {
          if (q.required) {
            const ans = answers[q.id]
            const empty = !ans || (Array.isArray(ans) && ans.length === 0) || (typeof ans === 'string' && !ans.trim())
            if (empty) missingRequired.push(q.id)
          }
        }
      }
      if (missingRequired.length > 0) {
        setErrors(Object.fromEntries(missingRequired.map((id) => [id, true])))
        return
      }
    }

    clearInterval(timerRef.current)
    setSubmitting(true)
    try {
      const timeSpentSecs = startTimeRef.current ? Math.floor((Date.now() - startTimeRef.current) / 1000) : null
      const res = await submitPublicExam(id, { responseId, answers, timeSpentSecs })
      setResult(res)
      setPhase('result')
    } catch (err) {
      setError('Failed to submit. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="flex items-center gap-3 text-gray-400">
          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Loading exam...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Oops!</h2>
          <p className="text-gray-500 dark:text-gray-400">{error}</p>
        </div>
      </div>
    )
  }

  // Info / intro screen
  if (phase === 'info') {
    const allQuestions = exam.sections?.flatMap((s) => s.questions) || []
    const totalPoints = allQuestions.reduce((s, q) => s + (q.points || 0), 0)

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-xl">
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-lg overflow-hidden">
            <div className="h-2 bg-brand-600" />
            <div className="p-8">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{exam.title}</h1>
              {exam.description && (
                <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm leading-relaxed">{exam.description}</p>
              )}

              <div className="grid grid-cols-3 gap-3 mb-6">
                {[
                  { label: 'Questions', value: allQuestions.length },
                  { label: 'Total points', value: totalPoints },
                  { label: 'Time limit', value: exam.timeLimitMins ? `${exam.timeLimitMins}m` : 'None' },
                ].map((s) => (
                  <div key={s.label} className="bg-gray-50 dark:bg-gray-900/40 rounded-xl p-3 text-center">
                    <p className="text-lg font-bold text-brand-600 dark:text-brand-400">{s.value}</p>
                    <p className="text-xs text-gray-500">{s.label}</p>
                  </div>
                ))}
              </div>

              {exam.instructions && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 mb-6">
                  <p className="text-xs font-semibold text-blue-800 dark:text-blue-300 mb-1 uppercase tracking-wider">Instructions</p>
                  <p className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed whitespace-pre-wrap">{exam.instructions}</p>
                </div>
              )}

              {exam.requireStudentInfo ? (
                <div className="space-y-3 mb-6">
                  <div>
                    <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Your name</label>
                    <input
                      className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                      value={studentInfo.name}
                      onChange={(e) => setStudentInfo((s) => ({ ...s, name: e.target.value }))}
                      placeholder="Full name"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Email</label>
                    <input
                      type="email"
                      className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                      value={studentInfo.email}
                      onChange={(e) => setStudentInfo((s) => ({ ...s, email: e.target.value }))}
                      placeholder="email@example.com"
                    />
                  </div>
                </div>
              ) : null}

              <button
                onClick={handleStart}
                disabled={exam.requireStudentInfo && !studentInfo.name.trim()}
                className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50 text-sm"
              >
                Start Exam
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Exam taking
  if (phase === 'taking') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Sticky header with timer */}
        <div className="sticky top-0 z-30 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{exam.title}</p>
              <p className="text-xs text-gray-500">{exam.sections?.flatMap((s) => s.questions).length} questions</p>
            </div>
            {timeLeft !== null && (
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono font-bold text-sm ${
                timeLeft < 300 ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
              }`}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {formatTime(timeLeft)}
              </div>
            )}
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-4 py-6 space-y-8">
          {exam.sections?.map((section, sIdx) => (
            <div key={section.id}>
              <div className="mb-4">
                <h2 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-0.5">
                  Section {sIdx + 1}
                </h2>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{section.title}</h3>
                {section.description && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{section.description}</p>
                )}
              </div>

              <div className="space-y-4">
                {section.questions?.map((question, qIdx) => (
                  <div key={question.id}>
                    {errors[question.id] && (
                      <p className="text-xs text-red-500 mb-1 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        This question is required
                      </p>
                    )}
                    <div className={errors[question.id] ? 'ring-2 ring-red-400 rounded-xl' : ''}>
                      <QuestionView
                        question={question}
                        answer={answers[question.id]}
                        onChange={(val) => {
                          setAnswers((a) => ({ ...a, [question.id]: val }))
                          setErrors((e) => { const { [question.id]: _, ...rest } = e; return rest })
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="pt-4 pb-8">
            <button
              onClick={() => handleSubmit(false)}
              disabled={submitting}
              className="w-full py-4 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-2xl transition-colors disabled:opacity-50 text-base flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Submitting...
                </>
              ) : 'Submit Exam'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Results screen
  if (phase === 'result' && result) {
    const passed = result.passed
    const hasPassFail = result.passed !== null && result.passed !== undefined

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg">
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-lg overflow-hidden">
            <div className={`h-2 ${hasPassFail ? (passed ? 'bg-green-500' : 'bg-red-500') : 'bg-brand-600'}`} />
            <div className="p-8 text-center">
              {hasPassFail ? (
                <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${passed ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
                  {passed ? (
                    <svg className="w-9 h-9 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  ) : (
                    <svg className="w-9 h-9 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                </div>
              ) : (
                <div className="w-16 h-16 mx-auto mb-4 bg-brand-100 dark:bg-brand-900/30 rounded-full flex items-center justify-center">
                  <svg className="w-9 h-9 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              )}

              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                {hasPassFail ? (passed ? 'Passed!' : 'Not passed') : 'Submitted!'}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                {hasPassFail
                  ? passed ? 'Congratulations, you passed this exam.' : 'You did not reach the passing score.'
                  : 'Your answers have been submitted.'}
              </p>

              {result.score !== undefined && (
                <div className="bg-gray-50 dark:bg-gray-900/40 rounded-2xl p-6 mb-5">
                  <p className="text-5xl font-bold text-brand-600 dark:text-brand-400 mb-1">
                    {result.percentage}%
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {result.score} / {result.maxScore} points
                  </p>
                </div>
              )}

              {result.sectionScores && result.sectionScores.length > 0 && (
                <div className="text-left space-y-2 mb-5">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Section breakdown</p>
                  {result.sectionScores.map((ss, i) => (
                    <div key={i} className="flex items-center justify-between text-sm py-1.5 border-b border-gray-100 dark:border-gray-700">
                      <span className="text-gray-700 dark:text-gray-300">{ss.sectionTitle}</span>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {ss.score} / {ss.maxScore}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs text-gray-400 dark:text-gray-500">
                Thank you for completing this exam.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}
