import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Lightbulb,
  Sparkles,
  Upload,
} from 'lucide-react'
import { dashboardAPI, getErrorMessage, resumeAPI } from '../services/api'
import { EmptyState, LoadingSpinner } from '../components/UI'
import { useToast } from '../context/ToastContext'

export default function ImprovementsPage() {
  const toast = useToast()
  const [resumes, setResumes] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    resumeAPI
      .history()
      .then((res) => {
        const list = res.data.resumes || []
        setResumes(list)
        if (list.length > 0) setSelectedId(list[0].id)
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Could not load resumes.')))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedId) return
    setLoading(true)
    dashboardAPI
      .improvements(selectedId)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [selectedId])

  const copySummary = () => {
    if (!data?.improvements?.suggested_summary) return
    navigator.clipboard.writeText(data.improvements.suggested_summary)
    toast.success('Suggested summary copied to clipboard!')
  }

  if (loading) return <LoadingSpinner label="Generating resume improvement insights..." />

  if (resumes.length === 0) {
    return (
      <EmptyState
        icon={Lightbulb}
        title="No Resumes to Improve Yet"
        description="Upload and analyze a resume to unlock personalized suggestions and before-and-after bullet point rewrites."
        action={<Link to="/upload" className="btn-primary"><Upload className="w-4 h-4" /> Upload Resume</Link>}
      />
    )
  }

  const imp = data?.improvements

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            AI Resume Improvement
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Actionable recommendations, summary draft, verb audit, and before-and-after bullet examples
          </p>
        </div>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="input-field w-auto min-w-[220px]"
        >
          {resumes.map((r) => (
            <option key={r.id} value={r.id}>{r.original_filename}</option>
          ))}
        </select>
      </div>

      {!imp ? (
        <EmptyState
          icon={Sparkles}
          title="Analysis Not Run Yet"
          description="Open this resume on the Analysis page and run an evaluation against your target job role first."
          action={<Link to={`/analysis/${selectedId}`} className="btn-primary">Analyze Resume</Link>}
        />
      ) : (
        <>
          {/* Suggested Summary */}
          <div className="card p-6 bg-gradient-to-br from-indigo-50/80 via-white to-cyan-50/60 dark:from-indigo-500/10 dark:via-slate-900 dark:to-cyan-500/10 border-indigo-200/80 dark:border-indigo-500/25 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
                Suggested Professional Summary ({data.target_role_title})
              </h2>
              <button onClick={copySummary} className="btn-secondary py-1.5 px-3 text-xs">
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed italic">
              &ldquo;{imp.suggested_summary}&rdquo;
            </p>
          </div>

          {/* Personalized Suggestions */}
          <div className="grid md:grid-cols-2 gap-4">
            {imp.suggestions?.map((sug, idx) => (
              <div key={idx} className="card p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
                    {sug.category}
                  </span>
                  <span className={sug.priority === 'High' ? 'badge-rose' : sug.priority === 'Medium' ? 'badge-amber' : 'badge-cyan'}>
                    {sug.priority} Priority
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{sug.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{sug.description}</p>
              </div>
            ))}
          </div>

          {/* Before & After */}
          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Before &amp; After Bullet Point Examples
            </h2>
            <div className="space-y-4">
              {imp.before_after_examples?.map((ex, i) => (
                <div key={i} className="grid md:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="badge-rose text-[10px]">Before</span>
                      <span className="text-xs font-semibold text-slate-500">{ex.area}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-through decoration-rose-400/70">
                      {ex.before}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="badge-emerald text-[10px]"><CheckCircle2 className="w-3 h-3" /> After</span>
                      <ArrowRight className="w-3 h-3 text-slate-400 hidden md:inline" />
                    </div>
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-medium leading-relaxed">
                      {ex.after}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Verbs Check */}
          <div className="card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Action Verb &amp; Quantification Audit
              </h2>
              <span className="badge-indigo">
                Measurable metrics found: {imp.metrics_count}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2">
                  Strong Verbs Found ({imp.strong_verbs_found?.length || 0})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {imp.strong_verbs_found?.length > 0 ? (
                    imp.strong_verbs_found.map((v) => <span key={v} className="badge-emerald capitalize">{v}</span>)
                  ) : (
                    <span className="text-xs text-slate-500">None detected yet.</span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-cyan-400 mb-2">
                  Power Verbs to Use
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {imp.recommended_action_verbs?.slice(0, 12).map((v) => (
                    <span key={v} className="badge-indigo">{v}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
