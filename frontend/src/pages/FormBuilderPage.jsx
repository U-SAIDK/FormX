import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import {
  getForm,
  updateForm,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  reorderQuestions,
} from '../api/forms'
import QuestionEditor from '../components/QuestionEditor'
import Button from '../components/ui/Button'

const QUESTION_TYPES = [
  { value: 'short_answer', label: 'Short answer' },
  { value: 'paragraph', label: 'Paragraph' },
  { value: 'multiple_choice', label: 'Multiple choice' },
  { value: 'checkboxes', label: 'Checkboxes' },
]

export default function FormBuilderPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState(null)
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [titleSaved, setTitleSaved] = useState(false)
  const [adding, setAdding] = useState(false)
  const [copied, setCopied] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  useEffect(() => {
    getForm(id).then((data) => {
      setForm(data)
      setFormTitle(data.title)
      setFormDesc(data.description || '')
      setQuestions(data.questions || [])
      setLoading(false)
    })
  }, [id])

  const handleSaveTitle = async () => {
    setSaving(true)
    try {
      await updateForm(id, { title: formTitle, description: formDesc })
      setTitleSaved(true)
      setTimeout(() => setTitleSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  const handleAddQuestion = async (type) => {
    setAdding(true)
    try {
      const q = await addQuestion(id, {
        type,
        title: 'Question',
        required: false,
        options: type === 'multiple_choice' || type === 'checkboxes' ? ['Option 1', 'Option 2'] : [],
      })
      setQuestions((prev) => [...prev, q])
    } finally {
      setAdding(false)
    }
  }

  const handleUpdateQuestion = async (questionId, data) => {
    await updateQuestion(id, questionId, data)
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId
          ? { ...q, ...data, options: data.options?.map((text, i) => ({ id: `${questionId}-${i}`, text, order: i })) || q.options }
          : q
      )
    )
  }

  const handleDeleteQuestion = async (questionId) => {
    if (!window.confirm('Delete this question?')) return
    await deleteQuestion(id, questionId)
    setQuestions((prev) => prev.filter((q) => q.id !== questionId))
  }

  const handleDragEnd = async (event) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = questions.findIndex((q) => q.id === active.id)
    const newIndex = questions.findIndex((q) => q.id === over.id)
    const reordered = arrayMove(questions, oldIndex, newIndex).map((q, i) => ({
      ...q,
      order: i,
    }))
    setQuestions(reordered)
    await reorderQuestions(id, reordered.map((q) => ({ id: q.id, order: q.order })))
  }

  const formUrl = `${window.location.origin}/form/${id}`

  const handleCopy = async () => {
    await navigator.clipboard.writeText(formUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        Loading form...
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to forms
        </button>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={handleCopy}>
            {copied ? '✓ Copied!' : 'Copy form link'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => window.open(`/form/${id}`, '_blank')}
          >
            Preview
          </Button>
        </div>
      </div>

      {/* Form header card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border-t-8 border-brand-600 border-x border-b border-gray-200 dark:border-gray-700 shadow-sm p-6 mb-4">
        <input
          className="w-full text-2xl font-bold bg-transparent border-b-2 border-transparent focus:border-brand-500 focus:outline-none text-gray-900 dark:text-white pb-1 mb-3"
          value={formTitle}
          onChange={(e) => setFormTitle(e.target.value)}
          placeholder="Form title"
        />
        <textarea
          className="w-full text-sm bg-transparent border-b border-transparent focus:border-brand-500 focus:outline-none text-gray-600 dark:text-gray-400 resize-none pb-1"
          value={formDesc}
          onChange={(e) => setFormDesc(e.target.value)}
          placeholder="Form description (optional)"
          rows={2}
        />
        <div className="flex items-center justify-end mt-3 gap-2">
          {titleSaved && <span className="text-xs text-green-600 dark:text-green-400">Saved!</span>}
          <Button size="sm" variant="secondary" onClick={handleSaveTitle} disabled={saving}>
            {saving ? 'Saving...' : 'Save title'}
          </Button>
        </div>
      </div>

      {/* Questions */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-3">
            {questions.map((q) => (
              <QuestionEditor
                key={q.id}
                question={q}
                onUpdate={handleUpdateQuestion}
                onDelete={handleDeleteQuestion}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Add question section */}
      <div className="mt-4 bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-300 dark:border-gray-600 p-5">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-3">Add a question</p>
        <div className="flex flex-wrap gap-2">
          {QUESTION_TYPES.map((qt) => (
            <Button
              key={qt.value}
              size="sm"
              variant="secondary"
              onClick={() => handleAddQuestion(qt.value)}
              disabled={adding}
            >
              {qt.label}
            </Button>
          ))}
        </div>
      </div>

      {questions.length === 0 && (
        <p className="text-center text-sm text-gray-400 dark:text-gray-500 mt-4">
          No questions yet. Add your first question above.
        </p>
      )}
    </div>
  )
}
