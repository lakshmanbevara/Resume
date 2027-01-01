import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Map,
  Target,
  Upload,
} from 'lucide-react'
import { getErrorMessage, jobsAPI, resumeAPI } from '../services/api'
import { EmptyState, LoadingSpinner, ScoreRing } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function SkillGapPage() {
  const { user } = useAuth()
  const toast = useToast()

  const [resumes, setResumes] = useState([])
  const [roles, setRoles] = useState([])
  const [selectedResume, setSelectedResume] = useState('')
  const [selectedRole, setSelectedRole] = useState(user?.target_role || 'full-stack-developer')
  const [matchResult, setMatchResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [matching, setMatching] = useState(false)

  useEffect(() => {
    Promise.all([resumeAPI.history(), jobsAPI.roles()])
      .then(([histRes, rolesRes]) => {
        const list = histRes.data.resumes || []
        setResumes(list)
        setRoles(rolesRes.data.roles || [])
        if (list.length > 0) setSelectedResume(list[0].id)
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load skill gap data.')))
      .finally(() => setLoading(false))
  }, [])

  const runMatch = async (resumeId, roleSlug) => {
    if (!resumeId || !roleSlug) return
    setMatching(true)
    try {
      const res = await jobsAPI.match(resumeId, roleSlug)
      setMatchResult(res.data.match)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to calculate skill gap.'))
    } finally {
      setMatching(false)
    }
  }

  useEffect(() => {
    if (selectedResume && selectedRole) {
      runMatch(selectedResume, selectedRole)
    }
  }, [selectedResume, selectedRole])

  if (loading) return <LoadingSpinner label="Loading skill gap analyzer..." />

  if (resumes.length === 0) {
    return (
      <EmptyState
        icon={Target}
        title="Upload a Resume First"
        description="Skill gap analysis compares your extracted resume skills against target tech roles using hybrid NLP similarity."
        action={<Link to="/upload" className="btn-primary"><Upload className="w-4 h-4" /> Upload Resume</Link>}
      />
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Job Role Matching &amp; Skill Gap Analysis
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Select a resume and target role to classify skills as Acquired, Partially Matched, or Missing
        </p>
      </div>

      {/* Controls */}
      <div className="card p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Resume</label>
          <select value={selectedResume} onChange={(e) => setSelectedResume(e.target.value)} className="input-field">
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>{r.original_filename}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Target Job Role</label>
          <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="input-field">
            {roles.map((r) => (
              <option key={r.slug} value={r.slug}>{r.title}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => runMatch(selectedResume, selectedRole)}
          disabled={matching}
          className="btn-primary py-2.5"
        >
          <Target className="w-4 h-4" />
          {matching ? 'Comparing...' : 'Recalculate Match'}
        </button>
      </div>

      {matching ? (
        <LoadingSpinner label="Computing semantic similarity and skill gaps..." />
      ) : matchResult ? (
        <>
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 card p-6 flex flex-col items-center justify-center text-center gap-4">
              <ScoreRing score={matchResult.compatibility_percentage} size={156} label="Compatible" />
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {matchResult.role_title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-cyan-500" /> {matchResult.matching_engine}
                </p>
              </div>
              <div className="w-full grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <p className="text-slate-500">Skill Coverage</p>
                  <p className="font-bold text-slate-900 dark:text-white mt-0.5">{matchResult.required_skill_coverage}%</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <p className="text-slate-500">Semantic Sim.</p>
                  <p className="font-bold text-slate-900 dark:text-white mt-0.5">{matchResult.semantic_similarity_score}%</p>
                </div>
              </div>
              <Link
                to={`/roadmap?role=${selectedRole}&resume=${selectedResume}`}
                className="btn-primary w-full py-2.5 text-xs"
              >
                <Map className="w-4 h-4" /> Generate Learning Roadmap
              </Link>
            </div>

            <div className="lg:col-span-8 grid sm:grid-cols-3 gap-4">
              {/* Acquired */}
              <div className="card p-5 space-y-3 border-emerald-200/80 dark:border-emerald-500/25">
                <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Already Acquired ({matchResult.acquired_skills?.length || 0})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {matchResult.acquired_skills?.length > 0 ? (
                    matchResult.acquired_skills.map((s) => (
                      <span key={s} className="badge-emerald">{s}</span>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No exact required skills matched yet.</p>
                  )}
                </div>
              </div>

              {/* Partial */}
              <div className="card p-5 space-y-3 border-amber-200/80 dark:border-amber-500/25">
                <h3 className="text-sm font-bold text-amber-700 dark:text-amber-400 flex items-center gap-2">
                  <ArrowRight className="w-4 h-4" />
                  Partially Matched ({matchResult.partially_matched_skills?.length || 0})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {matchResult.partially_matched_skills?.length > 0 ? (
                    matchResult.partially_matched_skills.map((s) => (
                      <span key={s} className="badge-amber">{s}</span>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No adjacent partial matches detected.</p>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  You already know closely related tools in the same technical family.
                </p>
              </div>

              {/* Missing */}
              <div className="card p-5 space-y-3 border-rose-200/80 dark:border-rose-500/25">
                <h3 className="text-sm font-bold text-rose-700 dark:text-rose-400 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Missing Skills ({matchResult.missing_skills?.length || 0})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {matchResult.missing_skills?.length > 0 ? (
                    matchResult.missing_skills.map((s) => (
                      <span key={s} className="badge-rose">{s}</span>
                    ))
                  ) : (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">Zero core skill gaps!</p>
                  )}
                </div>
              </div>

              {/* Suggestions box spanning 3 columns */}
              <div className="sm:col-span-3 card p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Recommended Technologies &amp; Action Plan
                </h3>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {matchResult.recommended_to_learn?.map((s) => (
                    <span key={s} className="badge-cyan">Learn: {s}</span>
                  ))}
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {matchResult.suggestions?.map((sug, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0" />
                      <span>{sug}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
