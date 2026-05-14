import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { addToBank } from '../api/exams'

const QUESTION_TYPES = [
  { group: 'Choice', items: [
    { value: 'multiple_choice',  label: 'Multiple Choice',  icon: '⊙' },
    { value: 'multiple_select',  label: 'Multiple Select',  icon: '☑' },
    { value: 'true_false',       label: 'True / False',     icon: '⇄' },
  ]},
  { group: 'Written', items: [
    { value: 'short_answer',     label: 'Short Answer',     icon: '─' },
    { value: 'long_essay',       label: 'Long Essay',       icon: '≡' },
  ]},
  { group: 'Advanced', items: [
    { value: 'coding',           label: 'Coding',           icon: '</>' },
    { value: 'file_upload',      label: 'File Upload',      icon: '↑' },
    { value: 'matching',         label: 'Matching',         icon: '⇔' },
  ]},
]

const ALL_TYPES = QUESTION_TYPES.flatMap((g) => g.items)

const DIFFICULTY_STYLES = {
  easy:   'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  hard:   'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

function TypeSelector({ value, onChange }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
    >
      {QUESTION_TYPES.map((group) => (
        <optgroup key={group.group} label={group.group}>
          {group.items.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

function OptionsEditor({ type, options, onChange }) {
  const hasCorrect = ['multiple_choice', 'multiple_select', 'true_false'].includes(type)
  const isMatching = type === 'matching'

  const addOption = () => {
    const newOpt = isMatching
      ? { text: `Item ${options.length + 1}`, matchTarget: `Match ${options.length + 1}`, isCorrect: false }
      : { text: `Option ${options.length + 1}`, isCorrect: false }
    onChange([...options, newOpt])
  }

  const removeOption = (i) => onChange(options.filter((_, idx) => idx !== i))

  const update = (i, field, val) =>
    onChange(options.map((o, idx) => idx === i ? { ...o, [field]: val } : o))

  const setCorrect = (i, multi) => {
    if (multi) {
      // toggle for multiple_select
      onChange(options.map((o, idx) => idx === i ? { ...o, isCorrect: !o.isCorrect } : o))
    } else {
      // radio for multiple_choice / true_false
      onChange(options.map((o, idx) => ({ ...o, isCorrect: idx === i })))
    }
  }

  const isMulti = type === 'multiple_select'
  const isTrueFalse = type === 'true_false'

  return (
    <div className="space-y-2">
      {options.map((opt, i) => (
        <div key={i} className="flex items-center gap-2">
          {hasCorrect && (
            <button
              type="button"
              onClick={() => setCorrect(i, isMulti)}
              className={`flex-shrink-0 w-5 h-5 border-2 transition-colors ${
                isMulti
                  ? `rounded ${opt.isCorrect ? 'bg-brand-600 border-brand-600' : 'border-gray-400 dark:border-gray-500'}`
                  : `rounded-full ${opt.isCorrect ? 'bg-brand-600 border-brand-600' : 'border-gray-400 dark:border-gray-500'}`
              }`}
              title={opt.isCorrect ? 'Correct answer' : 'Mark as correct'}
            >
              {opt.isCorrect && (
                <svg className="w-full h-full p-0.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          )}

          <input
            className="flex-1 text-sm border-b border-gray-300 dark:border-gray-600 bg-transparent focus:outline-none focus:border-brand-500 text-gray-900 dark:text-white pb-0.5"
            value={opt.text}
            onChange={(e) => update(i, 'text', e.target.value)}
            placeholder={isMatching ? `Item ${i + 1}` : `Option ${i + 1}`}
            readOnly={isTrueFalse}
          />

          {isMatching && (
            <>
              <span className="text-gray-400 text-sm">→</span>
              <input
                className="flex-1 text-sm border-b border-gray-300 dark:border-gray-600 bg-transparent focus:outline-none focus:border-brand-500 text-gray-900 dark:text-white pb-0.5"
                value={opt.matchTarget || ''}
                onChange={(e) => update(i, 'matchTarget', e.target.value)}
                placeholder={`Match ${i + 1}`}
              />
            </>
          )}

          {!isTrueFalse && options.length > 1 && (
            <button onClick={() => removeOption(i)} className="text-gray-400 hover:text-red-500 transition-colors flex-shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      ))}

      {!isTrueFalse && (
        <button
          onClick={addOption}
          className="mt-1 text-sm text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add {isMatching ? 'pair' : 'option'}
        </button>
      )}

      {hasCorrect && (
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          {isMulti ? 'Click checkboxes to mark correct answers' : 'Click circle to mark the correct answer'}
        </p>
      )}
    </div>
  )
}

export default function QuestionCard({ question, examId, sectionId, onUpdate, onDelete, onSaveToBank }) {
  const [isExpanded, setIsExpanded] = useState(
    !question.title || question.title === 'New Question'
  )
  const [title, setTitle] = useState(question.title || '')
  const [type, setType] = useState(question.type || 'multiple_choice')
  const [required, setRequired] = useState(question.required !== false)
  const [points, setPoints] = useState(question.points ?? 1)
  const [negativeMarks, setNegativeMarks] = useState(question.negativeMarks ?? 0)
  const [difficulty, setDifficulty] = useState(question.difficulty || 'medium')
  const [explanation, setExplanation] = useState(question.explanation || '')
  const [codeLanguage, setCodeLanguage] = useState(question.codeLanguage || 'javascript')
  const [codeTemplate, setCodeTemplate] = useState(question.codeTemplate || '')
  const [options, setOptions] = useState(
    question.options?.length > 0
      ? question.options.map((o) => ({ text: o.text, isCorrect: o.isCorrect, matchTarget: o.matchTarget }))
      : []
  )
  const [saving, setSaving] = useState(false)
  const [bankSaved, setBankSaved] = useState(false)

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: question.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }

  const typeLabel = ALL_TYPES.find((t) => t.value === type)?.label || type

  const hasOptions = ['multiple_choice', 'multiple_select', 'true_false', 'matching'].includes(type)
  const hasCoding = type === 'coding'

  const handleTypeChange = (newType) => {
    setType(newType)
    // Auto-create defaults when switching types
    if (newType === 'true_false') {
      setOptions([
        { text: 'True', isCorrect: false },
        { text: 'False', isCorrect: false },
      ])
    } else if (newType === 'multiple_choice' || newType === 'multiple_select') {
      if (options.length === 0) {
        setOptions([{ text: 'Option A', isCorrect: false }, { text: 'Option B', isCorrect: false }])
      }
    } else if (newType === 'matching') {
      setOptions([
        { text: 'Item 1', matchTarget: 'Match 1', isCorrect: false },
        { text: 'Item 2', matchTarget: 'Match 2', isCorrect: false },
      ])
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await onUpdate(question.id, {
        title,
        type,
        required,
        points: parseFloat(points) || 1,
        negativeMarks: parseFloat(negativeMarks) || 0,
        difficulty,
        explanation: explanation || null,
        codeLanguage: hasCoding ? codeLanguage : null,
        codeTemplate: hasCoding ? codeTemplate : null,
        options: hasOptions ? options : [],
      })
      setIsExpanded(false)
    } finally {
      setSaving(false)
    }
  }

  const handleSaveToBank = async () => {
    try {
      await addToBank({
        type,
        title,
        points: parseFloat(points) || 1,
        difficulty,
        explanation: explanation || null,
        options: hasOptions ? options : [],
      })
      setBankSaved(true)
      setTimeout(() => setBankSaved(false), 2500)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div ref={setNodeRef} style={style} className={`bg-white dark:bg-gray-800 rounded-xl border transition-all ${
      isDragging ? 'border-brand-400 shadow-lg' : 'border-gray-200 dark:border-gray-700 shadow-sm'
    } overflow-hidden`}>
      {/* Header row */}
      <div className="flex items-center gap-2 px-4 py-3">
        {/* Drag handle */}
        <button
          {...attributes} {...listeners}
          className="cursor-grab active:cursor-grabbing text-gray-300 dark:text-gray-600 hover:text-gray-400 touch-none flex-shrink-0"
          aria-label="Drag to reorder"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M9 5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm0 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm0 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm6-12a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm0 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm0 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
          </svg>
        </button>

        <div
          className="flex-1 min-w-0 cursor-pointer"
          onClick={() => setIsExpanded((v) => !v)}
        >
          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
            {title || <span className="text-gray-400 italic">Untitled question</span>}
            {required && <span className="text-red-500 ml-1">*</span>}
          </p>
        </div>

        {/* Meta badges */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className="hidden sm:inline-flex text-xs bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded-md">
            {typeLabel}
          </span>
          <span className={`hidden sm:inline-flex text-xs px-2 py-0.5 rounded-md font-medium ${DIFFICULTY_STYLES[difficulty]}`}>
            {difficulty}
          </span>
          <span className="text-xs font-semibold text-brand-600 dark:text-brand-400 px-2 py-0.5 bg-brand-50 dark:bg-brand-900/20 rounded-md">
            {points}pt{points !== 1 ? 's' : ''}
          </span>

          <button
            onClick={() => setIsExpanded((v) => !v)}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <svg className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Expanded editor */}
      {isExpanded && (
        <div className="border-t border-gray-100 dark:border-gray-700 px-4 py-4 space-y-4">
          {/* Row 1: Title + Type */}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Question text</label>
              <input
                autoFocus
                className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter your question..."
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Type</label>
              <TypeSelector value={type} onChange={handleTypeChange} />
            </div>
          </div>

          {/* Row 2: Points, Difficulty, Negative marks */}
          <div className="flex flex-wrap gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Points</label>
              <input
                type="number"
                min="0"
                step="0.5"
                className="w-20 text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                value={points}
                onChange={(e) => setPoints(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Negative marks</label>
              <input
                type="number"
                min="0"
                step="0.25"
                className="w-24 text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                value={negativeMarks}
                onChange={(e) => setNegativeMarks(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Difficulty</label>
              <div className="flex rounded-lg overflow-hidden border border-gray-300 dark:border-gray-600">
                {['easy', 'medium', 'hard'].map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                      difficulty === d
                        ? d === 'easy' ? 'bg-green-500 text-white' : d === 'medium' ? 'bg-yellow-500 text-white' : 'bg-red-500 text-white'
                        : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <div
                  onClick={() => setRequired((v) => !v)}
                  className={`relative w-9 h-5 rounded-full transition-colors ${required ? 'bg-brand-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${required ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
                <span className="text-xs text-gray-600 dark:text-gray-400">Required</span>
              </label>
            </div>
          </div>

          {/* Options editor */}
          {hasOptions && (
            <div>
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 block">
                Answer options
                {['multiple_choice', 'true_false'].includes(type) && ' (select one correct answer)'}
                {type === 'multiple_select' && ' (select all correct answers)'}
                {type === 'matching' && ' (define matching pairs)'}
              </label>
              <OptionsEditor type={type} options={options} onChange={setOptions} />
            </div>
          )}

          {/* Coding-specific */}
          {hasCoding && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Language</label>
                <select
                  value={codeLanguage}
                  onChange={(e) => setCodeLanguage(e.target.value)}
                  className="text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {['javascript', 'python', 'java', 'c', 'cpp', 'typescript', 'go', 'rust', 'sql'].map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Starter code (optional)</label>
                <textarea
                  value={codeTemplate}
                  onChange={(e) => setCodeTemplate(e.target.value)}
                  placeholder={`// Write your ${codeLanguage} code here\n`}
                  rows={4}
                  className="w-full text-sm font-mono border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
                />
              </div>
            </div>
          )}

          {/* Short/Essay answer preview */}
          {(type === 'short_answer' || type === 'long_essay') && (
            <div>
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Answer area preview</label>
              <div className={`border border-dashed border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-400 ${type === 'long_essay' ? 'h-16' : 'h-9'}`}>
                {type === 'short_answer' ? 'Short answer text...' : 'Long essay response...'}
              </div>
            </div>
          )}

          {/* File upload preview */}
          {type === 'file_upload' && (
            <div className="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg px-4 py-6 text-center text-sm text-gray-400">
              <svg className="w-8 h-8 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              Click to upload file
            </div>
          )}

          {/* Explanation */}
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">
              Explanation / solution hint <span className="font-normal">(shown after submission)</span>
            </label>
            <textarea
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Optional: explain the correct answer..."
              rows={2}
              className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
            />
          </div>
        </div>
      )}

      {/* Footer actions */}
      {isExpanded && (
        <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 dark:bg-gray-800/60 border-t border-gray-100 dark:border-gray-700">
          <button
            onClick={handleSaveToBank}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-brand-400 hover:text-brand-600 transition-colors"
            title="Save to question bank for reuse"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
            {bankSaved ? 'Saved to bank!' : 'Save to bank'}
          </button>

          <div className="flex-1" />

          <button
            onClick={() => onDelete(question.id)}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete
          </button>

          <button
            onClick={() => setIsExpanded(false)}
            className="text-xs px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={saving || !title.trim()}
            className="text-xs px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Done'}
          </button>
        </div>
      )}
    </div>
  )
}
