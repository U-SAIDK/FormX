import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import Button from './ui/Button'

const QUESTION_TYPES = [
  { value: 'short_answer', label: 'Short answer' },
  { value: 'paragraph', label: 'Paragraph' },
  { value: 'multiple_choice', label: 'Multiple choice' },
  { value: 'checkboxes', label: 'Checkboxes' },
]

export default function QuestionEditor({ question, onUpdate, onDelete }) {
  const [isEditing, setIsEditing] = useState(!question.title || question.title === 'Question')
  const [title, setTitle] = useState(question.title)
  const [type, setType] = useState(question.type)
  const [required, setRequired] = useState(question.required)
  const [options, setOptions] = useState(
    question.options?.map((o) => o.text) || ['Option 1']
  )
  const [saving, setSaving] = useState(false)

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: question.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const hasOptions = type === 'multiple_choice' || type === 'checkboxes'

  const handleSave = async () => {
    setSaving(true)
    try {
      await onUpdate(question.id, {
        title,
        type,
        required,
        options: hasOptions ? options.filter((o) => o.trim() !== '') : [],
      })
      setIsEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const addOption = () => setOptions((prev) => [...prev, `Option ${prev.length + 1}`])
  const removeOption = (i) => setOptions((prev) => prev.filter((_, idx) => idx !== i))
  const updateOption = (i, val) =>
    setOptions((prev) => prev.map((o, idx) => (idx === i ? val : o)))

  const OptionIcon = type === 'checkboxes'
    ? () => <span className="w-4 h-4 rounded border-2 border-gray-400 inline-block flex-shrink-0" />
    : () => <span className="w-4 h-4 rounded-full border-2 border-gray-400 inline-block flex-shrink-0" />

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden"
    >
      {/* Drag handle + header */}
      <div className="flex items-center gap-2 px-4 pt-4 pb-3">
        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-gray-300 dark:text-gray-600 hover:text-gray-400 touch-none"
          aria-label="Drag to reorder"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M9 5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm0 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm0 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm6-12a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm0 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm0 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
          </svg>
        </button>

        <div className="flex-1">
          {isEditing ? (
            <input
              className="w-full text-base font-medium bg-transparent border-b-2 border-brand-500 focus:outline-none text-gray-900 dark:text-white pb-0.5"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Question"
              autoFocus
            />
          ) : (
            <p
              className="text-base font-medium text-gray-900 dark:text-white cursor-pointer hover:text-brand-600 dark:hover:text-brand-400"
              onClick={() => setIsEditing(true)}
            >
              {title || <span className="text-gray-400 italic">Untitled question</span>}
              {required && <span className="text-red-500 ml-1">*</span>}
            </p>
          )}
        </div>

        {isEditing && (
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {QUESTION_TYPES.map((qt) => (
              <option key={qt.value} value={qt.value}>{qt.label}</option>
            ))}
          </select>
        )}

        {!isEditing && (
          <span className="text-xs text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-md">
            {QUESTION_TYPES.find((q) => q.value === type)?.label}
          </span>
        )}
      </div>

      {/* Question body */}
      <div className="px-4 pb-4">
        {!isEditing && (
          <div className="mt-2">
            {type === 'short_answer' && (
              <div className="h-8 border-b border-gray-300 dark:border-gray-600 text-sm text-gray-400">Short answer text</div>
            )}
            {type === 'paragraph' && (
              <div className="h-16 border-b border-gray-300 dark:border-gray-600 text-sm text-gray-400 pt-1">Long answer text</div>
            )}
            {hasOptions && (
              <ul className="space-y-2 mt-1">
                {options.map((opt, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <OptionIcon />
                    {opt}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {isEditing && hasOptions && (
          <div className="mt-3 space-y-2">
            {options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <OptionIcon />
                <input
                  className="flex-1 text-sm border-b border-gray-300 dark:border-gray-600 bg-transparent focus:outline-none focus:border-brand-500 text-gray-900 dark:text-white pb-0.5"
                  value={opt}
                  onChange={(e) => updateOption(i, e.target.value)}
                  placeholder={`Option ${i + 1}`}
                />
                {options.length > 1 && (
                  <button
                    onClick={() => removeOption(i)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={addOption}
              className="text-sm text-brand-600 dark:text-brand-400 hover:underline mt-1 flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add option
            </button>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-700">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <div
            onClick={() => {
              const newRequired = !required
              setRequired(newRequired)
            }}
            className={`relative w-10 h-5 rounded-full transition-colors ${
              required ? 'bg-brand-600' : 'bg-gray-300 dark:bg-gray-600'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                required ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </div>
          <span className="text-xs text-gray-600 dark:text-gray-400">Required</span>
        </label>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onDelete(question.id)}
            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
            aria-label="Delete question"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>

          {isEditing ? (
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Done'}
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => setIsEditing(true)}>
              Edit
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
