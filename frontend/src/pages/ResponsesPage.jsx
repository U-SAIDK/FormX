import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getExamResponses } from '../api/exams'

function StatCard({ label, value, sub, color = 'brand' }) {
  const colors = {
    brand: 'text-brand-600 dark:text-brand-400',
    green: 'text-green-600 dark:text-green-400',
    red:   'text-red-600 dark:text-red-400',
    gray:  'text-gray-600 dark:text-gray-400',
  }
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 text-center">
      <p className={`text-3xl font-bold ${colors[color]}`}>{value}</p>
      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mt-1">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

function MiniBar({ label, count, total, correct }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
        <span className="truncate max-w-xs">{label}</span>
        <span className="ml-2 flex-shrink-0">{count} ({pct}%)</span>
      </div>
      <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${correct ? 'bg-green-500' : 'bg-brand-500'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function DifficultyBadge({ level }) {
  const styles = { easy: 'bg-green-100 text-green-700', medium: 'bg-yellow-100 text-yellow-700', hard: 'bg-red-100 text-red-700' }
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${styles[level] || styles.medium}`}>{level}</span>
}

export default function ResponsesPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [expandedResponse, setExpandedResponse] = useState(null)

  useEffect(() => {
    getExamResponses(id).then(setData).finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        <svg className="w-5 h-5 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        Loading responses...
      </div>
    )
  }

  if (!data) return <div className="text-center text-gray-400 py-16">Exam not found</div>

  const { exam, responses, analytics } = data
  const total = analytics.total

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/')}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">{exam.title}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{total} submission{total !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => navigate(`/exams/${id}/build`)}
          className="text-sm px-3 py-1.5 rounded-lg bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-400 hover:bg-brand-100 transition-colors"
        >
          Edit exam
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'questions', label: 'Questions' },
          { key: 'submissions', label: 'Submissions' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {total === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
          <div className="w-14 h-14 mx-auto mb-4 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
            <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="text-gray-500 dark:text-gray-400">No submissions yet.</p>
          <p className="text-sm text-gray-400 mt-1">Share the exam link for students to take it.</p>
        </div>
      ) : (
        <>
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <StatCard label="Total submissions" value={total} color="brand" />
                <StatCard label="Average score" value={`${analytics.avgScore}%`} color="brand" />
                <StatCard label="Pass rate" value={`${analytics.passRate}%`} color={analytics.passRate >= 50 ? 'green' : 'red'}
                  sub={exam.passingScore ? `Pass: ${exam.passingScore}%` : 'No passing score'} />
                <StatCard
                  label="Avg time"
                  color="gray"
                  value={
                    responses.filter((r) => r.timeSpentSecs).length > 0
                      ? (() => {
                          const avg = responses.reduce((s, r) => s + (r.timeSpentSecs || 0), 0) / responses.length
                          return `${Math.round(avg / 60)}m`
                        })()
                      : '—'
                  }
                />
              </div>

              {/* Score distribution (simple) */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Score Distribution</h3>
                {(() => {
                  const buckets = [
                    { label: '0–20%', count: 0 }, { label: '21–40%', count: 0 },
                    { label: '41–60%', count: 0 }, { label: '61–80%', count: 0 },
                    { label: '81–100%', count: 0 },
                  ]
                  responses.forEach((r) => {
                    const p = r.percentageScore || 0
                    const i = Math.min(Math.floor(p / 20), 4)
                    buckets[i].count++
                  })
                  return (
                    <div className="space-y-2">
                      {buckets.map((b) => (
                        <MiniBar key={b.label} label={b.label} count={b.count} total={total} />
                      ))}
                    </div>
                  )
                })()}
              </div>

              {/* Recent submissions */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Recent Submissions</h3>
                <div className="space-y-2">
                  {responses.slice(0, 5).map((r, i) => (
                    <div key={r.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                      <div>
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                          {r.studentName || `Anonymous #${total - i}`}
                        </p>
                        {r.studentEmail && <p className="text-xs text-gray-400">{r.studentEmail}</p>}
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-bold ${
                          r.passed === true ? 'text-green-600 dark:text-green-400' :
                          r.passed === false ? 'text-red-500 dark:text-red-400' :
                          'text-gray-600 dark:text-gray-400'
                        }`}>
                          {r.percentageScore !== null ? `${Math.round(r.percentageScore)}%` : '—'}
                        </p>
                        <p className="text-xs text-gray-400">
                          {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : '—'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Questions Tab */}
          {activeTab === 'questions' && (
            <div className="space-y-4">
              {Object.entries(analytics.questionStats).map(([qid, stat]) => (
                <div key={qid} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{stat.questionTitle}</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 capitalize">
                        {stat.type.replace(/_/g, ' ')} · {stat.totalAnswers} answer{stat.totalAnswers !== 1 ? 's' : ''}
                        {stat.correctCount > 0 && ` · ${Math.round((stat.correctCount / stat.totalAnswers) * 100)}% correct`}
                      </p>
                    </div>
                  </div>

                  {/* For choice questions: show value distribution */}
                  {['multiple_choice', 'multiple_select', 'true_false'].includes(stat.type) && stat.values.length > 0 && (
                    (() => {
                      const counts = {}
                      stat.values.forEach((v) => {
                        try { const parsed = JSON.parse(v); if (Array.isArray(parsed)) { parsed.forEach((item) => { counts[item] = (counts[item] || 0) + 1 }) } else { counts[v] = (counts[v] || 0) + 1 } } catch { counts[v] = (counts[v] || 0) + 1 }
                      })
                      return (
                        <div className="space-y-2">
                          {Object.entries(counts).map(([label, count]) => (
                            <MiniBar key={label} label={label} count={count} total={stat.totalAnswers} />
                          ))}
                        </div>
                      )
                    })()
                  )}

                  {/* For text questions: show sample answers */}
                  {['short_answer', 'long_essay', 'coding'].includes(stat.type) && (
                    <div className="space-y-1.5">
                      {stat.values.slice(0, 5).map((v, i) => (
                        <div key={i} className="text-sm text-gray-700 dark:text-gray-300 p-2.5 bg-gray-50 dark:bg-gray-700 rounded-lg">
                          {v.length > 200 ? v.slice(0, 200) + '...' : v}
                        </div>
                      ))}
                      {stat.values.length > 5 && (
                        <p className="text-xs text-gray-400">+{stat.values.length - 5} more (see Submissions tab)</p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Submissions Tab */}
          {activeTab === 'submissions' && (
            <div className="space-y-3">
              {responses.map((r, i) => (
                <div key={r.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <div
                    className="flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors"
                    onClick={() => setExpandedResponse(expandedResponse === r.id ? null : r.id)}
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-gray-400 w-6">{i + 1}</span>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {r.studentName || 'Anonymous'}
                        </p>
                        {r.studentEmail && <p className="text-xs text-gray-400">{r.studentEmail}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right hidden sm:block">
                        <p className={`text-sm font-bold ${
                          r.passed === true ? 'text-green-600' : r.passed === false ? 'text-red-500' : 'text-gray-600'
                        }`}>
                          {r.percentageScore !== null ? `${Math.round(r.percentageScore)}%` : '—'}
                        </p>
                        <p className="text-xs text-gray-400">
                          {r.totalScore}/{r.maxScore} pts
                        </p>
                      </div>
                      {r.passed !== null && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          r.passed ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {r.passed ? 'Passed' : 'Failed'}
                        </span>
                      )}
                      <svg className={`w-4 h-4 text-gray-400 transition-transform ${expandedResponse === r.id ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>

                  {expandedResponse === r.id && (
                    <div className="border-t border-gray-100 dark:border-gray-700 px-5 py-4 space-y-3">
                      {r.answers.map((ans) => (
                        <div key={ans.questionId} className="text-sm">
                          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-0.5">{ans.questionTitle}</p>
                          <div className="flex items-start gap-2">
                            <p className="flex-1 text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2 text-sm">
                              {(() => {
                                try { const p = JSON.parse(ans.value); return Array.isArray(p) ? p.join(', ') : ans.value } catch { return ans.value || '—' }
                              })()}
                            </p>
                            {ans.isCorrect !== null && ans.isCorrect !== undefined && (
                              <span className={`flex-shrink-0 mt-1 text-xs px-2 py-0.5 rounded-full ${ans.isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {ans.isCorrect ? `+${ans.pointsAwarded}` : `${ans.pointsAwarded ?? 0}`}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}

                      {r.sectionScores && r.sectionScores.length > 0 && (
                        <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
                          <p className="text-xs font-medium text-gray-500 mb-2">Section scores</p>
                          {r.sectionScores.map((ss) => (
                            <div key={ss.sectionId} className="flex justify-between text-xs text-gray-600 dark:text-gray-400 py-1">
                              <span>{ss.section?.title || 'Section'}</span>
                              <span className="font-medium">{ss.score} / {ss.maxScore}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
