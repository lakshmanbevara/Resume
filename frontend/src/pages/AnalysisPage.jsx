import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Award,
  Briefcase,
  CheckCircle2,
  Code2,
  Download,
  FileText,
  FolderGit2,
  GraduationCap,
  Info,
  Mail,
  Phone,
  Sparkles,
  Target,
  Upload,
  AlertCircle,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getErrorMessage, jobsAPI, resumeAPI } from '../services/api'
import { EmptyState, LoadingSpinner, ScoreRing } from '../components/UI'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'

export default function AnalysisPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { theme } = useTheme()
  const toast = useToast()

  const [resume, setResume] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [roles, setRoles] = useState([])
  const [selectedRole, setSelectedRole] = useState('full-stack-developer')
  const [loading, setLoading] = useState(true)
  const [reanalyzing, setReanalyzing] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [showRawText, setShowRawText] = useState(false)

  useEffect(() => {
    jobsAPI.roles().then((res) => setRoles(res.data.roles || [])).catch(() => {})
  }, [])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        let targetId = id
        if (!targetId) {
          const hist = await resumeAPI.history()
          const list = hist.data.resumes || []
          if (list.length === 0) {
            setResume(null)
            setAnalysis(null)
            setLoading(false)
            return
          }
          targetId = list[0].id
          navigate(`/analysis/${targetId}`, { replace: true })
          return
        }
        const res = await resumeAPI.getById(targetId)
        setResume(res.data.resume)
        setAnalysis(res.data.analysis)
        if (res.data.analysis?.target_role) {
          setSelectedRole(res.data.analysis.target_role)
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Could not load resume analysis.'))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, navigate])

  const handleRunAnalysis = async () => {
    if (!resume?.id) return
    setReanalyzing(true)
    try {
      const res = await resumeAPI.analyze(resume.id, selectedRole)
      setAnalysis(res.data.analysis)
      toast.success(`Analyzed for ${res.data.analysis.target_role_title}!`)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to analyze resume.'))
    } finally {
      setReanalyzing(false)
    }
  }

  const handleDownloadPdf = async () => {
    if (!resume?.id) return
    setDownloading(true)
    try {
      const safeName = (resume.parsed_data?.candidate_name || 'Resume').replace(/\s+/g, '_')
      await resumeAPI.downloadReport(resume.id, `SmartCV_Report_${safeName}.pdf`)
      toast.success('PDF report downloaded!')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to download PDF report.'))
    } finally {
      setDownloading(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading resume analysis report..." />

  if (!resume) {
    return (
      <EmptyState
        icon={FileText}
        title="No Resume Found"
        description="Upload a PDF or DOCX resume to generate a detailed AI/NLP analysis report."
        action={<Link to="/upload" className="btn-primary"><Upload className="w-4 h-4" /> Upload Resume</Link>}
      />
    )
  }

  const parsed = resume.parsed_data || {}
  const scores = analysis?.scores
  const roleMatch = analysis?.role_match

  const breakdownChart = scores
    ? [
        { name: 'Skills', score: scores.skills, max: scores.skills_max, pct: Math.round((scores.skills / scores.skills_max) * 100) },
        { name: 'Education', score: scores.education, max: scores.education_max, pct: Math.round((scores.education / scores.education_max) * 100) },
        { name: 'Experience', score: scores.experience, max: scores.experience_max, pct: Math.round((scores.experience / scores.experience_max) * 100) },
        { name: 'Projects', score: scores.projects, max: scores.projects_max, pct: Math.round((scores.projects / scores.projects_max) * 100) },
        { name: 'Formatting', score: scores.formatting, max: scores.formatting_max, pct: Math.round((scores.formatting / scores.formatting_max) * 100) },
      ]
    : []

  const axisColor = theme === 'dark' ? '#94a3b8' : '#475569'
  const gridColor = theme === 'dark' ? '#1e293b' : '#e2e8f0'

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            AI Resume Analysis
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {resume.original_filename} · {parsed.word_count} words · {parsed.page_count} page(s)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="input-field w-auto min-w-[200px] py-2"
          >
            {roles.map((r) => (
              <option key={r.slug} value={r.slug}>{r.title}</option>
            ))}
          </select>
          <button onClick={handleRunAnalysis} disabled={reanalyzing} className="btn-secondary py-2">
            <Sparkles className="w-4 h-4" />
            {reanalyzing ? 'Analyzing...' : analysis ? 'Re-Analyze' : 'Analyze Now'}
          </button>
          <button onClick={handleDownloadPdf} disabled={downloading} className="btn-primary py-2">
            <Download className="w-4 h-4" />
            {downloading ? 'Generating...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {!analysis && (
        <div className="card p-6 bg-indigo-50/70 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-indigo-900 dark:text-indigo-200">
            This resume has been parsed, but hasn&apos;t been scored against a job role yet. Pick a target role and click <strong>Analyze Now</strong>.
          </p>
          <button onClick={handleRunAnalysis} disabled={reanalyzing} className="btn-primary shrink-0">
            Run Analysis
          </button>
        </div>
      )}

      {/* Disclaimer */}
      {scores?.disclaimer && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/80 dark:border-indigo-500/25 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600 dark:text-cyan-400" />
          <p>
            <strong>Transparency Notice:</strong> {scores.disclaimer} Matching engine used: <strong>{roleMatch?.matching_engine}</strong>.
          </p>
        </div>
      )}

      {/* Score Overview & Breakdown */}
      {scores && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 card p-6 flex flex-col items-center justify-center text-center space-y-4">
            <ScoreRing score={scores.overall} size={156} label="out of 100" />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Indicative Resume Score
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Target Role: <span className="font-semibold text-indigo-600 dark:text-cyan-400">{roleMatch?.role_title}</span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Job Compatibility: <span className="font-bold text-emerald-600 dark:text-emerald-400">{roleMatch?.compatibility_percentage}%</span>
              </p>
            </div>
            <Link to="/skill-gap" className="btn-secondary w-full py-2 text-xs">
              <Target className="w-3.5 h-3.5" /> Inspect Skill Gaps
            </Link>
          </div>

          <div className="lg:col-span-8 card p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Transparent Score Breakdown (%)
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breakdownChart} margin={{ top: 8, right: 16, left: -16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#0f172a' : '#fff',
                      borderColor: theme === 'dark' ? '#334155' : '#cbd5e1',
                      borderRadius: '12px',
                    }}
                    formatter={(_, __, item) => [`${item.payload.score} / ${item.payload.max} (${item.payload.pct}%)`, 'Score']}
                  />
                  <Bar dataKey="pct" fill="#6366f1" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-4">
              {breakdownChart.map((b) => (
                <div key={b.name} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-center">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{b.name}</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {b.score}/{b.max}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Candidate Profile & Skills */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Candidate Details
          </h2>
          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500">Full Name</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{parsed.candidate_name}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500 flex items-center gap-1"><Mail className="w-3 h-3" /> Email</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5 truncate">{parsed.email || 'Not detected'}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500 flex items-center gap-1"><Phone className="w-3 h-3" /> Phone</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{parsed.phone || 'Not detected'}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500">Estimated Experience</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{parsed.estimated_experience_years || 0} years</p>
            </div>
          </div>

          {parsed.summary && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs font-semibold text-slate-500 mb-1">Detected Summary</p>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{parsed.summary}</p>
            </div>
          )}

          {scores?.formatting_feedback?.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Formatting &amp; Completeness Feedback
              </p>
              {scores.formatting_feedback.map((f, i) => (
                <div key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {f.type === 'good' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${f.type === 'warning' ? 'text-amber-500' : 'text-cyan-500'}`} />
                  )}
                  <span>{f.item}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <Code2 className="w-4 h-4 text-indigo-500" />
              Technical Skills ({parsed.technical_skills?.length || 0})
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(parsed.technical_skills || []).length > 0 ? (
                parsed.technical_skills.map((s) => <span key={s} className="badge-indigo">{s}</span>)
              ) : (
                <p className="text-xs text-slate-500">No technical skills detected.</p>
              )}
            </div>
          </div>

          {parsed.programming_languages?.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Programming Languages</p>
              <div className="flex flex-wrap gap-1.5">
                {parsed.programming_languages.map((s) => <span key={s} className="badge-cyan">{s}</span>)}
              </div>
            </div>
          )}

          {parsed.frameworks?.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Frameworks &amp; Libraries</p>
              <div className="flex flex-wrap gap-1.5">
                {parsed.frameworks.map((s) => <span key={s} className="badge-indigo">{s}</span>)}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Soft Skills ({parsed.soft_skills?.length || 0})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(parsed.soft_skills || []).length > 0 ? (
                parsed.soft_skills.map((s) => <span key={s} className="badge-emerald">{s}</span>)
              ) : (
                <p className="text-xs text-slate-500">Add soft skills such as Teamwork, Communication, or Problem Solving.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sections Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {[
          { title: 'Education', icon: GraduationCap, items: parsed.education, empty: 'No education entries detected.' },
          { title: 'Work Experience & Internships', icon: Briefcase, items: parsed.experience, empty: 'No experience entries detected.' },
          { title: 'Projects', icon: FolderGit2, items: parsed.projects, empty: 'No project entries detected.' },
          { title: 'Certifications', icon: Award, items: parsed.certifications, empty: 'No certifications detected.' },
        ].map(({ title, icon: Icon, items, empty }) => (
          <div key={title} className="card p-6 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Icon className="w-4 h-4 text-violet-500" /> {title}
            </h3>
            {items?.length > 0 ? (
              <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                {items.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-2" />
                    <span className="leading-relaxed">{line}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">{empty}</p>
            )}
          </div>
        ))}
      </div>

      {/* Raw Extracted Text Toggle */}
      <div className="card p-5">
        <button
          onClick={() => setShowRawText((p) => !p)}
          className="w-full flex items-center justify-between text-sm font-bold text-slate-900 dark:text-white"
        >
          <span>View Raw Extracted Resume Text</span>
          <span className="text-xs text-indigo-600 dark:text-cyan-400">{showRawText ? 'Hide' : 'Show'}</span>
        </button>
        {showRawText && (
          <pre className="mt-4 p-4 rounded-xl bg-slate-100 dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-300 overflow-x-auto max-h-96 whitespace-pre-wrap leading-relaxed font-mono">
            {resume.extracted_text}
          </pre>
        )}
      </div>
    </div>
  )
}
