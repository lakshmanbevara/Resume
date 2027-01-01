import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  Cpu,
  FileText,
  Lightbulb,
  Target,
  Upload,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { dashboardAPI, getErrorMessage } from '../services/api'
import { EmptyState, LoadingSpinner } from '../components/UI'
import { useTheme } from '../context/ThemeContext'

const CHART_COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#3b82f6']

export default function DashboardPage() {
  const { theme } = useTheme()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    dashboardAPI
      .stats()
      .then((res) => setStats(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load dashboard statistics.')))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Loading your dashboard from database..." />

  if (error) {
    return (
      <div className="card p-6 border-rose-300 dark:border-rose-500/30 text-rose-700 dark:text-rose-300">
        <p className="font-semibold">Could not load dashboard</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    )
  }

  if (!stats || stats.total_resumes === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Your real-time resume analytics overview
          </p>
        </div>
        <EmptyState
          icon={Upload}
          title="No Resumes Analyzed Yet"
          description="Upload your first PDF or DOCX resume to unlock real skill extraction, indicative ATS scoring, job role compatibility charts, and personalized improvement tips."
          action={
            <Link to="/upload" className="btn-primary">
              <Upload className="w-4 h-4" />
              Upload Your First Resume
            </Link>
          }
        />
      </div>
    )
  }

  const axisColor = theme === 'dark' ? '#94a3b8' : '#475569'
  const gridColor = theme === 'dark' ? '#1e293b' : '#e2e8f0'
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
    borderColor: theme === 'dark' ? '#334155' : '#cbd5e1',
    borderRadius: '12px',
    fontSize: '12px',
  }

  const KPI_CARDS = [
    { label: 'Resumes Analyzed', value: stats.total_resumes, sub: 'Stored in MongoDB', icon: FileText, color: 'from-indigo-500 to-violet-500' },
    { label: 'Latest Resume Score', value: `${Math.round(stats.latest_score)}/100`, sub: 'Indicative estimate', icon: Award, color: 'from-violet-500 to-cyan-500' },
    { label: 'Detected Skills', value: stats.detected_skills_count, sub: 'Technical + soft skills', icon: Cpu, color: 'from-cyan-500 to-emerald-500' },
    { label: 'Best Job Match', value: `${Math.round(stats.best_job_match)}%`, sub: `${stats.recommended_jobs_count} sample matches`, icon: Briefcase, color: 'from-emerald-500 to-indigo-500' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Dashboard Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Latest resume: <span className="font-semibold text-slate-700 dark:text-slate-200">{stats.latest_filename}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/analysis/${stats.latest_resume_id}`} className="btn-secondary">
            View Full Report <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/jobs" className="btn-primary">
            <Briefcase className="w-4 h-4" /> Browse Jobs
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {KPI_CARDS.map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="card-hover p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {label}
              </p>
              <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1.5">
                {value}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{sub}</p>
            </div>
            <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${color} text-white flex items-center justify-center shrink-0 shadow-md`}>
              <Icon className="w-6 h-6" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Skill Distribution by Category
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Extracted from your latest uploaded resume
              </p>
            </div>
          </div>
          {stats.skill_distribution?.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.skill_distribution} margin={{ top: 8, right: 10, left: -18, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="category" tick={{ fill: axisColor, fontSize: 11 }} angle={-18} textAnchor="end" interval={0} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {stats.skill_distribution.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-12 text-center">No categorized skills detected yet.</p>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Role Compatibility (%)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hybrid TF-IDF &amp; skill overlap across 8 roles
              </p>
            </div>
            <Link to="/skill-gap" className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">
              Explore Gaps
            </Link>
          </div>
          {stats.job_compatibility_chart?.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.job_compatibility_chart} layout="vertical" margin={{ top: 4, right: 18, left: 20, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis type="category" dataKey="role" width={110} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, 'Compatibility']} />
                  <Bar dataKey="compatibility" fill="#6366f1" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-12 text-center">Run an analysis to populate compatibility scores.</p>
          )}
        </div>
      </div>

      {/* Missing skills & Top Suggestions */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-amber-500" />
              Key Missing Skills (Latest Target Role)
            </h2>
            <Link to="/roadmap" className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">
              View Roadmap
            </Link>
          </div>
          {stats.missing_skills?.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {stats.missing_skills.map((skill) => (
                <span key={skill} className="badge-rose">
                  <AlertTriangle className="w-3 h-3" /> {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-emerald-600 dark:text-emerald-400">
              No critical core skill gaps found for your latest analyzed role — nice work!
            </p>
          )}
          <div className="pt-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              Recent Analysis History
            </h3>
            <div className="space-y-2">
              {stats.recent_analyses?.slice(0, 4).map((item) => (
                <Link
                  key={item.id}
                  to={`/analysis/${item.resume_id}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {item.filename}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.target_role_title} · {item.compatibility}% match
                    </p>
                  </div>
                  <span className="badge-indigo shrink-0 font-bold">{Math.round(item.score)}/100</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-cyan-500" />
              Resume Improvement Suggestions
            </h2>
            <Link to="/improvements" className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">
              See All
            </Link>
          </div>
          {stats.top_suggestions?.length > 0 ? (
            <div className="space-y-3">
              {stats.top_suggestions.map((sug, i) => (
                <div key={i} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {sug.title}
                    </span>
                    <span className={sug.priority === 'High' ? 'badge-rose' : sug.priority === 'Medium' ? 'badge-amber' : 'badge-cyan'}>
                      {sug.priority}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {sug.description}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6">
              Analyze a resume to receive tailored suggestions.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
