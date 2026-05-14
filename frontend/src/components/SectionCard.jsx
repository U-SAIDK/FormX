import { useState } from 'react'
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import {
  SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, arrayMove, useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import QuestionCard from './QuestionCard'
import {
  addQuestion, updateQuestion, deleteQuestion, reorderQuestions, useFromBank,
} from '../api/exams'

const QUICK_ADD_TYPES = [
  { value: 'multiple_choice', label: 'MCQ' },
  { value: 'multiple_select', label: 'Multi-select' },
  { value: 'true_false',      label: 'True/False' },
  { value: 'short_answer',    label: 'Short Answer' },
  { value: 'long_essay',      label: 'Essay' },
  { value: 'coding',          label: 'Coding' },
]

function SectionDragHandle({ attributes, listeners }) {
  return (
    <button
      {...attributes}
      {...listeners}
      className="cursor-grab active:cursor-grabbing text-gray-300 dark:text-gray-600 hover:text-gray-500 touch-none p-1"
      aria-label="Drag section"
    >
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M8 6h8M8 12h8M8 18h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    </button>
  )
}

export default function SectionCard({
  section,
  examId,
  sectionIndex,
  totalSections,
  onUpdate,
  onDelete,
  bankItems,
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [questions, setQuestions] = useState(section.questions || [])
  const [editingTitle, setEditingTitle] = useState(false)
  const [title, setTitle] = useState(section.title)
  const [description, setDescription] = useState(section.description || '')
  const [timeLimitMins, setTimeLimitMins] = useState(section.timeLimitMins || '')
  const [showSettings, setShowSettings] = useState(false)
  const [showBankModal, setShowBankModal] = useState(false)
  const [adding, setAdding] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const handleTitleSave = async () => {
    if (!title.trim()) return
    await onUpdate(section.id, { title, description: description || null, timeLimitMins: timeLimitMins || null })
    setEditingTitle(false)
  }

  const handleSaveSettings = async () => {
    setSavingSettings(true)
    try {
      await onUpdate(section.id, { title, description: description || null, timeLimitMins: timeLimitMins ? parseInt(timeLimitMins) : null })
      setShowSettings(false)
    } finally {
      setSavingSettings(false)
    }
  }

  const handleAddQuestion = async (type) => {
    setAdding(true)
    try {
      const defaults = {
        title: 'New Question',
        type,
        required: true,
        points: 1,
      }
      const q = await addQuestion(examId, section.id, defaults)
      setQuestions((prev) => [...prev, q])
    } finally {
      setAdding(false)
    }
  }

  const handleUpdateQuestion = async (questionId, data) => {
    await updateQuestion(examId, section.id, questionId, data)
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId
          ? {
              ...q,
              ...data,
              options: data.options?.map((o, i) => ({
                id: `${questionId}-opt-${i}`,
                text: o.text || o,
                isCorrect: o.isCorrect || false,
                matchTarget: o.matchTarget || null,
                order: i,
              })) ?? q.options,
            }
          : q
      )
    )
  }

  const handleDeleteQuestion = async (questionId) => {
    if (!window.confirm('Delete this question?')) return
    await deleteQuestion(examId, section.id, questionId)
    setQuestions((prev) => prev.filter((q) => q.id !== questionId))
  }

  const handleDragEnd = async (event) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIdx = questions.findIndex((q) => q.id === active.id)
    const newIdx = questions.findIndex((q) => q.id === over.id)
    const reordered = arrayMove(questions, oldIdx, newIdx).map((q, i) => ({ ...q, order: i }))
    setQuestions(reordered)
    await reorderQuestions(examId, section.id, reordered.map((q) => ({ id: q.id, order: q.order })))
  }

  const handleUseFromBank = async (bankId) => {
    try {
      const q = await useFromBank(bankId, examId, section.id)
      setQuestions((prev) => [...prev, q])
      setShowBankModal(false)
    } catch (err) {
      console.error(err)
    }
  }

  const totalPoints = questions.reduce((s, q) => s + (q.points || 0), 0)

  return (
    <div ref={setNodeRef} style={style} className={`rounded-2xl border-2 transition-all ${
      isDragging ? 'border-brand-400 shadow-xl' : 'border-gray-200 dark:border-gray-700 shadow-sm'
    } bg-white dark:bg-gray-800 overflow-hidden`}>
      {/* Section header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 dark:bg-gray-900/40 border-b border-gray-200 dark:border-gray-700">
        <SectionDragHandle attributes={attributes} listeners={listeners} />

        <div className="flex-1 min-w-0">
          {editingTitle ? (
            <input
              autoFocus
              className="w-full text-sm font-semibold bg-transparent border-b-2 border-brand-500 focus:outline-none text-gray-900 dark:text-white pb-0.5"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleTitleSave}
              onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
            />
          ) : (
            <div
              className="flex items-center gap-2 cursor-pointer group/title"
              onClick={() => setEditingTitle(true)}
            >
              <span className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                Section {sectionIndex + 1}
              </span>
              <span className="text-sm font-semibold text-gray-800 dark:text-white group-hover/title:text-brand-600 dark:group-hover/title:text-brand-400 transition-colors">
                {title}
              </span>
              <svg className="w-3.5 h-3.5 text-gray-400 opacity-0 group-hover/title:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </div>
          )}
        </div>

        {/* Section meta */}
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
          <span>{questions.length} Q</span>
          {totalPoints > 0 && <span className="text-brand-600 dark:text-brand-400 font-semibold">{totalPoints}pts</span>}
          {timeLimitMins && (
            <span className="flex items-center gap-0.5">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {timeLimitMins}m
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={() => setShowSettings((v) => !v)}
            className={`p-1.5 rounded-lg transition-colors ${showSettings ? 'bg-brand-100 dark:bg-brand-900/30 text-brand-600' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            title="Section settings"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>

          {totalSections > 1 && (
            <button
              onClick={() => onDelete(section.id)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              title="Delete section"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}

          <button
            onClick={() => setCollapsed((v) => !v)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            title={collapsed ? 'Expand section' : 'Collapse section'}
          >
            <svg className={`w-4 h-4 transition-transform ${collapsed ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Section settings panel */}
      {showSettings && (
        <div className="px-4 py-3 bg-brand-50 dark:bg-brand-900/10 border-b border-brand-100 dark:border-brand-900/30">
          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Description</label>
              <input
                className="text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 w-64"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description..."
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Time limit (minutes)</label>
              <input
                type="number"
                min="1"
                className="w-24 text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                value={timeLimitMins}
                onChange={(e) => setTimeLimitMins(e.target.value)}
                placeholder="None"
              />
            </div>
            <button
              onClick={handleSaveSettings}
              disabled={savingSettings}
              className="px-4 py-1.5 text-sm bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {savingSettings ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      )}

      {/* Question bank modal */}
      {showBankModal && (
        <div className="px-4 py-3 bg-blue-50 dark:bg-blue-900/10 border-b border-blue-100 dark:border-blue-900/30">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-blue-800 dark:text-blue-300">Question Bank</p>
            <button onClick={() => setShowBankModal(false)} className="text-blue-400 hover:text-blue-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          {bankItems.length === 0 ? (
            <p className="text-sm text-blue-500 dark:text-blue-400">
              No saved questions yet. Use "Save to bank" on any question.
            </p>
          ) : (
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {bankItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded-lg border border-blue-100 dark:border-blue-900/30">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{item.title}</p>
                    <p className="text-xs text-gray-400">{item.type} · {item.points}pt · {item.difficulty}</p>
                  </div>
                  <button
                    onClick={() => handleUseFromBank(item.id)}
                    className="ml-2 px-3 py-1 text-xs bg-brand-600 hover:bg-brand-700 text-white rounded-lg transition-colors flex-shrink-0"
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Questions list */}
      {!collapsed && (
        <div className="p-4 space-y-3">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
              {questions.map((q) => (
                <QuestionCard
                  key={q.id}
                  question={q}
                  examId={examId}
                  sectionId={section.id}
                  onUpdate={handleUpdateQuestion}
                  onDelete={handleDeleteQuestion}
                />
              ))}
            </SortableContext>
          </DndContext>

          {questions.length === 0 && (
            <div className="text-center py-6 text-sm text-gray-400 dark:text-gray-500">
              No questions yet. Add your first question below.
            </div>
          )}

          {/* Add question row */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Add:</span>
            {QUICK_ADD_TYPES.map((qt) => (
              <button
                key={qt.value}
                onClick={() => handleAddQuestion(qt.value)}
                disabled={adding}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/10 transition-colors disabled:opacity-40"
              >
                {qt.label}
              </button>
            ))}
            <button
              onClick={() => setShowBankModal((v) => !v)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-dashed border-blue-300 dark:border-blue-700 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors flex items-center gap-1"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
              From bank
            </button>
          </div>
        </div>
      )}

      {collapsed && (
        <div
          className="px-4 py-2 text-xs text-gray-400 dark:text-gray-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
          onClick={() => setCollapsed(false)}
        >
          {questions.length} question{questions.length !== 1 ? 's' : ''} · click to expand
        </div>
      )}
    </div>
  )
}
