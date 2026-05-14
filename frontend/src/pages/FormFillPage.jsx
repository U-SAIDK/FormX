import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { getPublicForm, submitResponse } from '../api/public'

function QuestionField({ question, value, onChange, error }) {
  const { type, title, required, options } = question

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
      <label className="block text-base font-medium text-gray-900 dark:text-white mb-1">
        {title}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

      {error && (
        <p className="text-xs text-red-500 mb-2">{error}</p>
      )}

      {type === 'short_answer' && (
        <input
          className={`w-full px-3 py-2 text-sm rounded-lg border transition-colors bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500 ${
            error ? 'border-red-400' : 'border-gray-300 dark:border-gray-600'
          }`}
          placeholder="Your answer"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {type === 'paragraph' && (
        <textarea
          className={`w-full px-3 py-2 text-sm rounded-lg border transition-colors bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none ${
            error ? 'border-red-400' : 'border-gray-300 dark:border-gray-600'
          }`}
          placeholder="Your answer"
          rows={4}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {type === 'multiple_choice' && (
        <div className="space-y-2 mt-1">
          {options.map((opt) => (
            <label key={opt.id} className="flex items-center gap-3 cursor-pointer group">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                value === opt.text
                  ? 'border-brand-600 bg-brand-600'
                  : 'border-gray-400 dark:border-gray-500 group-hover:border-brand-400'
              }`}>
                {value === opt.text && <div className="w-2 h-2 bg-white rounded-full" />}
              </div>
              <input
                type="radio"
                className="sr-only"
                name={question.id}
                value={opt.text}
                checked={value === opt.text}
                onChange={() => onChange(opt.text)}
              />
              <span className="text-sm text-gray-800 dark:text-gray-200">{opt.text}</span>
            </label>
          ))}
        </div>
      )}

      {type === 'checkboxes' && (
        <div className="space-y-2 mt-1">
          {options.map((opt) => {
            const checked = Array.isArray(value) && value.includes(opt.text)
            return (
              <label key={opt.id} className="flex items-center gap-3 cursor-pointer group">
                <div
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                    checked
                      ? 'border-brand-600 bg-brand-600'
                      : 'border-gray-400 dark:border-gray-500 group-hover:border-brand-400'
                  }`}
                  onClick={() => {
                    const current = Array.isArray(value) ? value : []
                    onChange(
                      checked
                        ? current.filter((v) => v !== opt.text)
                        : [...current, opt.text]
                    )
                  }}
                >
                  {checked && (
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span className="text-sm text-gray-800 dark:text-gray-200">{opt.text}</span>
              </label>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function FormFillPage() {
  const { id } = useParams()
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [answers, setAnswers] = useState({})
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    getPublicForm(id)
      .then((data) => {
        setForm(data)
        setLoading(false)
      })
      .catch(() => {
        setNotFound(true)
        setLoading(false)
      })
  }, [id])

  const handleChange = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }))
    setErrors((prev) => ({ ...prev, [questionId]: '' }))
  }

  const validate = () => {
    const newErrors = {}
    for (const q of form.questions) {
      if (q.required) {
        const val = answers[q.id]
        const isEmpty =
          !val ||
          (Array.isArray(val) && val.length === 0) ||
          (typeof val === 'string' && val.trim() === '')
        if (isEmpty) newErrors[q.id] = 'This field is required'
      }
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    setSubmitError('')
    try {
      await submitResponse(id, answers)
      setSubmitted(true)
    } catch (err) {
      setSubmitError(err.response?.data?.error || 'Submission failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-gray-400">Loading form...</div>
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Form not found</h2>
          <p className="text-gray-500 dark:text-gray-400">This form may have been deleted or the link is invalid.</p>
        </div>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Response submitted!</h2>
          <p className="text-gray-500 dark:text-gray-400">Thank you for filling out <strong>{form.title}</strong>. Your response has been recorded.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Form header */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border-t-8 border-brand-600 border-x border-b border-gray-200 dark:border-gray-700 shadow-sm p-6 mb-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{form.title}</h1>
          {form.description && (
            <p className="text-gray-600 dark:text-gray-400 mt-2 text-sm">{form.description}</p>
          )}
          <p className="text-xs text-gray-400 mt-3">
            <span className="text-red-500">*</span> Required fields
          </p>
        </div>

        {/* Questions */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {form.questions.map((q) => (
            <QuestionField
              key={q.id}
              question={q}
              value={answers[q.id]}
              onChange={(val) => handleChange(q.id, val)}
              error={errors[q.id]}
            />
          ))}

          {submitError && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
              {submitError}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => {
                setAnswers({})
                setErrors({})
              }}
              className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
            >
              Clear form
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              {submitting ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </form>

        <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-8">
          Powered by FormBuilder
        </p>
      </div>
    </div>
  )
}
