import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Download,
  ExternalLink,
  FileText,
  History,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getErrorMessage, resumeAPI } from '../services/api'
import { EmptyState, LoadingSpinner } from '../components/UI'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'

export default function HistoryPage() {
  const { theme } = useTheme()
  const toast = useToast()
  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const loadHistory = () => {
    setLoading(true)
    resumeAPI
      .history()
      .then((res) => setResumes(res.data.resumes || []))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load analysis history.')))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadHistory()
  }, [])

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await resumeAPI.delete(deleteTarget.id)
      toast.success('Resume and analysis records deleted.')
      setDeleteTarget(null)
      loadHistory()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete resume.'))
    }
  }

  const handleDownload = async (r) => {
    try {
      await resumeAPI.downloadReport(r.id, `SmartCV_${(r.parsed_data?.candidate_name || 'Report').replace(/\s+/g, '_')}.pdf`)
      toast.success('PDF report downloaded!')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not generate PDF report.'))
    }
  }

  if (loading) return <LoadingSpinner label="Loading your analysis history..." />

  if (resumes.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="No Previous Analyses"
        description="Every resume you upload and analyze is saved securely in MongoDB so you can track score improvements over time."
        action={<Link to="/upload" className="btn-primary"><Upload className="w-4 h-4" /> Upload Resume</Link>}
      />
    )
  }

  const chartData = [...resumes]
    .filter((r) => typeof r.latest_score === 'number')
    .reverse()
    .map((r, i) => ({
      name: r.original_filename.length > 14 ? `${r.original_filename.slice(0, 12)}..` : r.original_filename,
      score: Math.round(r.latest_score),
      compatibility: Math.round(r.latest_compatibility || 0),
      idx: i + 1,
    }))

  const axisColor = theme === 'dark' ? '#94a3b8' : '#475569'
  const gridColor = theme === 'dark' ? '#1e293b' : '#e2e8f0'

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Analysis History
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Compare past resume scores, reopen reports, download PDFs, or remove old entries
          </p>
        </div>
        <Link to="/upload" className="btn-primary py-2">
          <Upload className="w-4 h-4" /> Upload New Version
        </Link>
      </div>

      {/* Comparison chart */}
      {chartData.length >= 2 && (
        <div className="card p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Resume Score &amp; Compatibility Comparison
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0f172a' : '#fff',
                    borderColor: theme === 'dark' ? '#334155' : '#cbd5e1',
                    borderRadius: '12px',
                  }}
                />
                <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2.5} name="Resume Score" dot={{ r: 4 }} />
                <Line type="monotone" dataKey="compatibility" stroke="#06b6d4" strokeWidth={2.5} name="Role Match %" dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Resume</th>
                <th className="px-5 py-3.5">Target Role</th>
                <th className="px-5 py-3.5">Score</th>
                <th className="px-5 py-3.5">Match</th>
                <th className="px-5 py-3.5">Uploaded</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
              {resumes.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-white truncate max-w-[200px]">
                          {r.original_filename}
                        </p>
                        <p className="text-xs text-slate-500">{r.file_type} · {(r.file_size / 1024).toFixed(1)} KB</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                    {r.latest_role_title || 'Not analyzed'}
                  </td>
                  <td className="px-5 py-4">
                    {typeof r.latest_score === 'number' ? (
                      <span className="badge-indigo font-bold">{Math.round(r.latest_score)}/100</span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    {typeof r.latest_compatibility === 'number' ? (
                      <span className="badge-emerald font-bold">{Math.round(r.latest_compatibility)}%</span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/analysis/${r.id}`}
                        className="p-2 rounded-lg text-indigo-600 dark:text-cyan-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                        title="Open report"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDownload(r)}
                        className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Download PDF report"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(r)}
                        className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                        title="Delete resume"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Resume Record?</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This will permanently delete <strong>{deleteTarget.original_filename}</strong> and all of its analysis reports.
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="btn-secondary">Cancel</button>
              <button onClick={confirmDelete} className="btn-danger font-semibold">Delete Permanently</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
