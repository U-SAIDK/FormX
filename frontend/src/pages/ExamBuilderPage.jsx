import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import {
  SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, arrayMove,
} from '@dnd-kit/sortable'
import {
  getExam, updateExam, publishExam, unpublishExam,
  addSection, updateSection, deleteSection, reorderSections,
  listBank,
} from '../api/exams'
import SectionCard from '../components/SectionCard'

const STEPS = [
  { id: 0, label: 'Details',  icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
  { id: 1, label: 'Builder',  icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10' },
  { id: 2, label: 'Settings', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z' },
  { id: 3, label: 'Review',   icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
]

function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer group">
      <div
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors ${checked ? 'bg-brand-600' : 'bg-gray-300 dark:bg-gray-600'}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </div>
      <span className="text-sm text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">{label}</span>
    </label>
  )
}

function SettingSection({ title, children }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
      <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">{title}</h3>
      <div className="space-y-4">{children}</div>
    </div>
  )
}

function DetailsStep({ exam, onSave, saving }) {
  const [title, setTitle] = useState(exam.title || '')
  const [description, setDescription] = useState(exam.description || '')
  const [instructions, setInstructions] = useState(exam.instructions || '')

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 block">
          Exam title <span className="text-red-500">*</span>
        </label>
        <input
          className="w-full text-lg font-semibold border-2 border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:border-brand-500 transition-colors"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. JavaScript Fundamentals Quiz"
        />
      </div>

      <div>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 block">Description</label>
        <textarea
          className="w-full border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:outline-none focus:border-brand-500 transition-colors resize-none text-sm"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description shown to students..."
          rows={3}
        />
      </div>

      <div>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 block">Instructions</label>
        <textarea
          className="w-full border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:outline-none focus:border-brand-500 transition-colors resize-none text-sm"
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Instructions shown before the exam starts (rules, guidelines)..."
          rows={5}
        />
      </div>

      <div className="flex justify-end pt-2">
        <button
          onClick={() => onSave({ title, description, instructions })}
          disabled={saving || !title.trim()}
          className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          {saving ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Saving...
            </>
          ) : (
            <>
              Save & Continue
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </>
          )}
        </button>
      </div>
    </div>
  )
}

function SettingsStep({ exam, onSave, saving }) {
  const [form, setForm] = useState({
    timeLimitMins: exam.timeLimitMins || '',
    passingScore: exam.passingScore || '',
    maxAttempts: exam.maxAttempts || '',
    shuffleQuestions: exam.shuffleQuestions || false,
    shuffleOptions: exam.shuffleOptions || false,
    showResults: exam.showResults !== false,
    showCorrectAnswers: exam.showCorrectAnswers || false,
    allowReview: exam.allowReview !== false,
    fullscreenMode: exam.fullscreenMode || false,
    preventTabSwitch: exam.preventTabSwitch || false,
    restrictCopyPaste: exam.restrictCopyPaste || false,
    requireStudentInfo: exam.requireStudentInfo || false,
    availableFrom: exam.availableFrom ? exam.availableFrom.slice(0, 16) : '',
    availableTo: exam.availableTo ? exam.availableTo.slice(0, 16) : '',
  })

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }))
  const setNum = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const setDate = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSave = () => {
    onSave({
      timeLimitMins: form.timeLimitMins ? parseInt(form.timeLimitMins) : null,
      passingScore: form.passingScore ? parseFloat(form.passingScore) : null,
      maxAttempts: form.maxAttempts ? parseInt(form.maxAttempts) : null,
      shuffleQuestions: form.shuffleQuestions,
      shuffleOptions: form.shuffleOptions,
      showResults: form.showResults,
      showCorrectAnswers: form.showCorrectAnswers,
      allowReview: form.allowReview,
      fullscreenMode: form.fullscreenMode,
      preventTabSwitch: form.preventTabSwitch,
      restrictCopyPaste: form.restrictCopyPaste,
      requireStudentInfo: form.requireStudentInfo,
      availableFrom: form.availableFrom || null,
      availableTo: form.availableTo || null,
    })
  }

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <SettingSection title="Timing & Attempts">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Global time limit (minutes)</label>
            <input
              type="number" min="1"
              className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={form.timeLimitMins}
              onChange={setNum('timeLimitMins')}
              placeholder="No limit"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Max attempts</label>
            <input
              type="number" min="1"
              className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={form.maxAttempts}
              onChange={setNum('maxAttempts')}
              placeholder="Unlimited"
            />
          </div>
        </div>
      </SettingSection>

      <SettingSection title="Scoring & Grading">
        <div>
          <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Passing score (%)</label>
          <input
            type="number" min="0" max="100"
            className="w-36 text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            value={form.passingScore}
            onChange={setNum('passingScore')}
            placeholder="None"
          />
          <p className="text-xs text-gray-400 mt-1">Leave blank to disable pass/fail logic.</p>
        </div>
      </SettingSection>

      <SettingSection title="Availability Window">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Available from</label>
            <input
              type="datetime-local"
              className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={form.availableFrom}
              onChange={setDate('availableFrom')}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Available until</label>
            <input
              type="datetime-local"
              className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={form.availableTo}
              onChange={setDate('availableTo')}
            />
          </div>
        </div>
      </SettingSection>

      <SettingSection title="Behaviour">
        <Toggle checked={form.shuffleQuestions} onChange={set('shuffleQuestions')} label="Shuffle question order per student" />
        <Toggle checked={form.shuffleOptions} onChange={set('shuffleOptions')} label="Shuffle answer options" />
        <Toggle checked={form.showResults} onChange={set('showResults')} label="Show results after submission" />
        <Toggle checked={form.showCorrectAnswers} onChange={set('showCorrectAnswers')} label="Show correct answers after submission" />
        <Toggle checked={form.allowReview} onChange={set('allowReview')} label="Allow students to review answers" />
        <Toggle checked={form.requireStudentInfo} onChange={set('requireStudentInfo')} label="Require name & email before starting" />
      </SettingSection>

      <SettingSection title="Security & Proctoring">
        <Toggle checked={form.fullscreenMode} onChange={set('fullscreenMode')} label="Enforce fullscreen mode" />
        <Toggle checked={form.preventTabSwitch} onChange={set('preventTabSwitch')} label="Detect tab switching" />
        <Toggle checked={form.restrictCopyPaste} onChange={set('restrictCopyPaste')} label="Disable copy & paste" />
      </SettingSection>

      <div className="flex justify-end pt-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </div>
  )
}

function ReviewStep({ exam, sections, onPublish, onUnpublish, publishing }) {
  const examUrl = `${window.location.origin}/exam/${exam.id}`
  const [copied, setCopied] = useState(false)
  const totalQuestions = sections.reduce((s, sec) => s + (sec.questions?.length || 0), 0)
  const totalPoints = sections.reduce((s, sec) => s + sec.questions.reduce((qs, q) => qs + (q.points || 0), 0), 0)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(examUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Summary card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-1">{exam.title}</h3>
        {exam.description && <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{exam.description}</p>}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          {[
            { label: 'Sections', value: sections.length },
            { label: 'Questions', value: totalQuestions },
            { label: 'Total points', value: totalPoints },
            { label: 'Time limit', value: exam.timeLimitMins ? `${exam.timeLimitMins}m` : 'None' },
          ].map((stat) => (
            <div key={stat.label} className="bg-gray-50 dark:bg-gray-900/40 rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-brand-600 dark:text-brand-400">{stat.value}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          {sections.map((sec, i) => (
            <div key={sec.id} className="flex items-center justify-between text-sm py-1.5 border-b border-gray-100 dark:border-gray-700 last:border-0">
              <span className="text-gray-700 dark:text-gray-300">
                <span className="text-gray-400 dark:text-gray-500 text-xs mr-2">Section {i + 1}</span>
                {sec.title}
              </span>
              <span className="text-gray-400 text-xs">{sec.questions?.length || 0} questions</span>
            </div>
          ))}
        </div>
      </div>

      {/* Status + Actions */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className={`w-3 h-3 rounded-full ${exam.status === 'published' ? 'bg-green-500' : 'bg-gray-400'}`} />
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Status: <span className={`font-semibold ${exam.status === 'published' ? 'text-green-600 dark:text-green-400' : 'text-gray-500'}`}>
              {exam.status}
            </span>
          </p>
        </div>

        {exam.status === 'published' ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-xl">
              <input
                readOnly
                value={examUrl}
                className="flex-1 text-sm bg-transparent text-gray-700 dark:text-gray-300 focus:outline-none"
              />
              <button
                onClick={handleCopy}
                className="px-3 py-1.5 text-xs bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex-shrink-0"
              >
                {copied ? 'Copied!' : 'Copy link'}
              </button>
            </div>
            <button
              onClick={onUnpublish}
              disabled={publishing}
              className="w-full py-2.5 text-sm border border-orange-300 text-orange-600 dark:text-orange-400 rounded-xl hover:bg-orange-50 dark:hover:bg-orange-900/20 font-medium transition-colors"
            >
              Unpublish exam
            </button>
          </div>
        ) : (
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Publishing makes this exam accessible via public link. Make sure all questions are set up correctly.
            </p>
            <button
              onClick={onPublish}
              disabled={publishing || totalQuestions === 0}
              className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {publishing ? (
                'Publishing...'
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Publish Exam
                </>
              )}
            </button>
            {totalQuestions === 0 && (
              <p className="text-xs text-red-500 dark:text-red-400 text-center mt-2">
                Add at least one question before publishing.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function ExamBuilderPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [exam, setExam] = useState(null)
  const [sections, setSections] = useState([])
  const [bankItems, setBankItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentStep, setCurrentStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [addingSection, setAddingSection] = useState(false)
  const [savedAt, setSavedAt] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  useEffect(() => {
    Promise.all([getExam(id), listBank()]).then(([examData, bank]) => {
      setExam(examData)
      setSections(examData.sections || [])
      setBankItems(bank)
      setLoading(false)
    })
  }, [id])

  const handleSaveDetails = async (data) => {
    setSaving(true)
    try {
      await updateExam(id, data)
      setExam((e) => ({ ...e, ...data }))
      markSaved()
      setCurrentStep(1)
    } finally {
      setSaving(false)
    }
  }

  const handleSaveSettings = async (data) => {
    setSaving(true)
    try {
      await updateExam(id, data)
      setExam((e) => ({ ...e, ...data }))
      markSaved()
      setCurrentStep(3)
    } finally {
      setSaving(false)
    }
  }

  const markSaved = () => {
    setSavedAt(new Date())
    setTimeout(() => setSavedAt(null), 3000)
  }

  const handleAddSection = async () => {
    setAddingSection(true)
    try {
      const sec = await addSection(id, { title: `Section ${sections.length + 1}` })
      setSections((prev) => [...prev, { ...sec, questions: [] }])
    } finally {
      setAddingSection(false)
    }
  }

  const handleUpdateSection = async (sectionId, data) => {
    await updateSection(id, sectionId, data)
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, ...data } : s))
    )
  }

  const handleDeleteSection = async (sectionId) => {
    if (!window.confirm('Delete this section and all its questions?')) return
    await deleteSection(id, sectionId)
    setSections((prev) => prev.filter((s) => s.id !== sectionId))
  }

  const handleSectionDragEnd = async (event) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIdx = sections.findIndex((s) => s.id === active.id)
    const newIdx = sections.findIndex((s) => s.id === over.id)
    const reordered = arrayMove(sections, oldIdx, newIdx).map((s, i) => ({ ...s, order: i }))
    setSections(reordered)
    await reorderSections(id, reordered.map((s) => ({ id: s.id, order: s.order })))
  }

  const handlePublish = async () => {
    setPublishing(true)
    try {
      await publishExam(id)
      setExam((e) => ({ ...e, status: 'published' }))
    } finally {
      setPublishing(false)
    }
  }

  const handleUnpublish = async () => {
    setPublishing(true)
    try {
      await unpublishExam(id)
      setExam((e) => ({ ...e, status: 'draft' }))
    } finally {
      setPublishing(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        <svg className="w-5 h-5 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        Loading exam...
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900">
      {/* Builder top bar */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-4">
          <button
            onClick={() => navigate('/')}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors flex-shrink-0"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{exam?.title}</p>
            <div className="flex items-center gap-2">
              <span className={`text-xs ${exam?.status === 'published' ? 'text-green-500' : 'text-gray-400'}`}>
                {exam?.status === 'published' ? 'Published' : 'Draft'}
              </span>
              {savedAt && (
                <span className="text-xs text-green-500 animate-pulse">· Saved</span>
              )}
            </div>
          </div>

          {/* Stepper */}
          <nav className="hidden sm:flex items-center gap-1">
            {STEPS.map((step, i) => (
              <button
                key={step.id}
                onClick={() => setCurrentStep(step.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  currentStep === step.id
                    ? 'bg-brand-600 text-white'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={step.icon} />
                </svg>
                {step.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 flex-shrink-0">
            {exam?.status === 'published' && (
              <button
                onClick={() => window.open(`/exam/${id}`, '_blank')}
                className="text-xs px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Preview
              </button>
            )}
          </div>
        </div>

        {/* Mobile stepper */}
        <div className="sm:hidden flex border-t border-gray-100 dark:border-gray-700">
          {STEPS.map((step) => (
            <button
              key={step.id}
              onClick={() => setCurrentStep(step.id)}
              className={`flex-1 py-2 text-xs font-medium transition-colors ${
                currentStep === step.id
                  ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              {step.label}
            </button>
          ))}
        </div>
      </div>

      {/* Step content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 py-6">

          {/* Step 0: Details */}
          {currentStep === 0 && (
            <DetailsStep exam={exam} onSave={handleSaveDetails} saving={saving} />
          )}

          {/* Step 1: Builder */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Sections & Questions</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    Drag sections and questions to reorder. Expand sections to add questions.
                  </p>
                </div>
                <button
                  onClick={handleAddSection}
                  disabled={addingSection}
                  className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  {addingSection ? 'Adding...' : 'Add Section'}
                </button>
              </div>

              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleSectionDragEnd}>
                <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-4">
                    {sections.map((section, i) => (
                      <SectionCard
                        key={section.id}
                        section={section}
                        examId={id}
                        sectionIndex={i}
                        totalSections={sections.length}
                        onUpdate={handleUpdateSection}
                        onDelete={handleDeleteSection}
                        bankItems={bankItems}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>

              {sections.length === 0 && (
                <div className="text-center py-16 text-gray-400 dark:text-gray-500">
                  <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <p className="text-sm">No sections yet. Click "Add Section" to get started.</p>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Settings */}
          {currentStep === 2 && (
            <SettingsStep exam={exam} onSave={handleSaveSettings} saving={saving} />
          )}

          {/* Step 3: Review & Publish */}
          {currentStep === 3 && (
            <ReviewStep
              exam={exam}
              sections={sections}
              onPublish={handlePublish}
              onUnpublish={handleUnpublish}
              publishing={publishing}
            />
          )}
        </div>
      </div>
    </div>
  )
}
