import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookOpen, Clock, FolderCode, Map, Sparkles } from 'lucide-react'
import { dashboardAPI, getErrorMessage, jobsAPI, resumeAPI } from '../services/api'
import { LoadingSpinner } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const LEVEL_STYLES = {
  Beginner: 'from-emerald-500 to-cyan-500',
  Intermediate: 'from-indigo-500 to-violet-500',
  Advanced: 'from-violet-600 to-rose-500',
}

export default function RoadmapPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [searchParams] = useSearchParams()

  const [roles, setRoles] = useState([])
  const [resumes, setResumes] = useState([])
  const [selectedRole, setSelectedRole] = useState(
    searchParams.get('role') || user?.target_role || 'full-stack-developer'
  )
  const [selectedResume, setSelectedResume] = useState(searchParams.get('resume') || '')
  const [roadmap, setRoadmap] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([jobsAPI.roles(), resumeAPI.history()])
      .then(([rolesRes, histRes]) => {
        setRoles(rolesRes.data.roles || [])
        const list = histRes.data.resumes || []
        setResumes(list)
        if (!selectedResume && list.length > 0) {
          setSelectedResume(list[0].id)
        }
      })
      .catch(() => {})
  }, [])

  const generateRoadmap = async (roleSlug, resumeId) => {
    setLoading(true)
    try {
      const res = await dashboardAPI.roadmap({
        target_role: roleSlug,
        resume_id: resumeId || undefined,
      })
      setRoadmap(res.data.roadmap)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to generate learning roadmap.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    generateRoadmap(selectedRole, selectedResume)
  }, [selectedRole, selectedResume])

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Personalized Learning Roadmap
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Structured Beginner → Intermediate → Advanced plan generated from your missing skills
        </p>
      </div>

      {/* Selector */}
      <div className="card p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Target Role
          </label>
          <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="input-field">
            {roles.map((r) => (
              <option key={r.slug} value={r.slug}>{r.title}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Tailor to Resume (Optional)
          </label>
          <select value={selectedResume} onChange={(e) => setSelectedResume(e.target.value)} className="input-field">
            <option value="">Full Role Curriculum</option>
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>{r.original_filename}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => generateRoadmap(selectedRole, selectedResume)}
          disabled={loading}
          className="btn-primary py-2.5"
        >
          <Sparkles className="w-4 h-4" /> Refresh Roadmap
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Building your personalized roadmap..." />
      ) : roadmap ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <Map className="w-4 h-4 text-indigo-500" />
              Targeting <strong className="text-slate-800 dark:text-slate-200">{roadmap.target_role}</strong> ({roadmap.total_skills} prioritized skills)
            </span>
            <span>{roadmap.note}</span>
          </div>

          {roadmap.stages?.map((stage) => (
            <div key={stage.level} className="space-y-3">
              <div className="flex items-center gap-3">
                <span className={`px-3.5 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${LEVEL_STYLES[stage.level]}`}>
                  {stage.level}
                </span>
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {stage.subtitle}
                </span>
              </div>

              {stage.items?.length > 0 ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {stage.items.map((item) => (
                    <div key={item.skill} className="card-hover p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {item.skill}
                        </h3>
                        <span className="badge-indigo text-[11px]">
                          <Clock className="w-3 h-3" /> {item.duration}
                        </span>
                      </div>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        {item.topics?.map((t, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0" />
                            <span>{t}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-1.5 text-xs">
                        <p className="flex items-start gap-1.5 text-slate-700 dark:text-slate-200">
                          <FolderCode className="w-3.5 h-3.5 text-cyan-500 shrink-0 mt-0.5" />
                          <span><strong>Practice Project:</strong> {item.mini_project}</span>
                        </p>
                        <p className="flex items-start gap-1.5 text-slate-500 dark:text-slate-400">
                          <BookOpen className="w-3.5 h-3.5 text-violet-500 shrink-0 mt-0.5" />
                          <span><strong>Study Material:</strong> {item.recommended_resource}</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="card p-4 text-xs text-slate-500 dark:text-slate-400">
                  No {stage.level.toLowerCase()} skill gaps identified in this stage.
                </div>
              )}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
