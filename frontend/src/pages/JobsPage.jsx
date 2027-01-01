import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  Search,
  Upload,
  X,
} from 'lucide-react'
import { getErrorMessage, jobsAPI, resumeAPI } from '../services/api'
import { LoadingSpinner, SampleDataBanner } from '../components/UI'
import { useToast } from '../context/ToastContext'

const EXP_LEVELS = ['all', 'Fresher / Intern', 'Entry Level', '1-3 Years', '2-4 Years']

export default function JobsPage() {
  const toast = useToast()
  const [resumes, setResumes] = useState([])
  const [roles, setRoles] = useState([])
  const [selectedResume, setSelectedResume] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [locationFilter, setLocationFilter] = useState('')
  const [expFilter, setExpFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [datasetNotice, setDatasetNotice] = useState('')
  const [activeJob, setActiveJob] = useState(null)

  useEffect(() => {
    Promise.all([resumeAPI.history(), jobsAPI.roles()])
      .then(([histRes, rolesRes]) => {
        const list = histRes.data.resumes || []
        setResumes(list)
        setRoles(rolesRes.data.roles || [])
        if (list.length > 0) {
          setSelectedResume(list[0].id)
        } else {
          // Load unranked sample jobs if user hasn't uploaded a resume yet
          return jobsAPI.list().then((jr) => {
            setJobs(jr.data.jobs || [])
            setDatasetNotice(jr.data.dataset_notice || '')
          })
        }
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load job listings.')))
      .finally(() => setLoading(false))
  }, [])

  const fetchRecommendations = async () => {
    setLoading(true)
    try {
      if (selectedResume) {
        const res = await jobsAPI.recommend({
          resume_id: selectedResume,
          target_role: roleFilter,
          location: locationFilter.trim() || undefined,
          experience_level: expFilter,
          search: search.trim() || undefined,
        })
        setJobs(res.data.recommendations || [])
        setDatasetNotice(res.data.dataset_notice || '')
      } else {
        const res = await jobsAPI.list({
          role_slug: roleFilter !== 'all' ? roleFilter : undefined,
          location: locationFilter.trim() || undefined,
          experience_level: expFilter !== 'all' ? expFilter : undefined,
          search: search.trim() || undefined,
        })
        setJobs(res.data.jobs || [])
        setDatasetNotice(res.data.dataset_notice || '')
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not fetch recommendations.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (selectedResume) {
      fetchRecommendations()
    }
  }, [selectedResume, roleFilter, expFilter])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Job Recommendations
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Ranked by skill overlap, TF-IDF cosine similarity, and experience alignment
          </p>
        </div>
        {resumes.length === 0 && (
          <Link to="/upload" className="btn-primary py-2">
            <Upload className="w-4 h-4" /> Upload Resume for Match %
          </Link>
        )}
      </div>

      <SampleDataBanner text={datasetNotice} />

      {/* Filters */}
      <div className="card p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {resumes.length > 0 && (
          <select
            value={selectedResume}
            onChange={(e) => setSelectedResume(e.target.value)}
            className="input-field"
          >
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>{r.original_filename}</option>
            ))}
          </select>
        )}

        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input-field">
          <option value="all">All Job Roles</option>
          {roles.map((r) => (
            <option key={r.slug} value={r.slug}>{r.title}</option>
          ))}
        </select>

        <select value={expFilter} onChange={(e) => setExpFilter(e.target.value)} className="input-field">
          {EXP_LEVELS.map((l) => (
            <option key={l} value={l}>{l === 'all' ? 'All Experience Levels' : l}</option>
          ))}
        </select>

        <div className="relative">
          <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            placeholder="Location (e.g. Remote)"
            className="input-field pl-9"
          />
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchRecommendations()}
              placeholder="Search..."
              className="input-field pl-9"
            />
          </div>
          <button onClick={fetchRecommendations} className="btn-primary px-4 py-2 shrink-0">
            Filter
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Ranking sample opportunities..." />
      ) : jobs.length === 0 ? (
        <div className="card p-10 text-center text-slate-500 dark:text-slate-400">
          No sample jobs match the selected filters. Try clearing location or search keywords.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {jobs.map((job) => (
            <div key={job.id} className="card-hover p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block px-2 py-0.5 mb-1.5 rounded bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                      Sample Listing
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {job.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1">
                      <Building2 className="w-3.5 h-3.5" /> {job.company}
                    </p>
                  </div>
                  {typeof job.match_percentage === 'number' && (
                    <div className="text-right shrink-0">
                      <div className={`text-xl font-extrabold ${
                        job.match_percentage >= 70
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : job.match_percentage >= 45
                            ? 'text-indigo-600 dark:text-cyan-400'
                            : 'text-amber-600 dark:text-amber-400'
                      }`}>
                        {Math.round(job.match_percentage)}%
                      </div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Match</p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {job.location} ({job.work_mode})</span>
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {job.experience_level}</span>
                  <span className="flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" /> {job.salary_range}</span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                  {job.description}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {(job.required_skills || []).map((skill) => {
                    const isMatched = job.matched_skills?.includes(skill)
                    const isPartial = job.partially_matched_skills?.includes(skill)
                    const cls = isMatched
                      ? 'badge-emerald'
                      : isPartial
                        ? 'badge-amber'
                        : 'badge-indigo'
                    return (
                      <span key={skill} className={cls}>
                        {isMatched && <CheckCircle2 className="w-3 h-3" />}
                        {skill}
                      </span>
                    )
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Demo dataset · No live link
                </span>
                <button
                  onClick={() => setActiveJob(job)}
                  className="btn-secondary py-1.5 px-3.5 text-xs"
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {activeJob && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card max-w-lg w-full p-6 space-y-4 shadow-2xl animate-slide-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="badge-amber text-[10px] mb-1">Sample Dataset Listing</span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">{activeJob.title}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">{activeJob.company}</p>
              </div>
              <button
                onClick={() => setActiveJob(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeJob.description}
            </p>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-slate-500">Location</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{activeJob.location} · {activeJob.work_mode}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-slate-500">Experience</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{activeJob.experience_level}</p>
              </div>
            </div>
            {activeJob.matched_skills && (
              <div className="space-y-2 text-xs">
                <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Matched Skills: {activeJob.matched_skills.join(', ') || 'None'}
                </p>
                <p className="font-semibold text-rose-600 dark:text-rose-400">
                  Missing Skills: {activeJob.missing_skills?.join(', ') || 'None'}
                </p>
              </div>
            )}
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-200">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{activeJob.apply_note}</span>
            </div>
            <button onClick={() => setActiveJob(null)} className="btn-primary w-full py-2.5">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
