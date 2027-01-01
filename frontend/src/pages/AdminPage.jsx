import { useEffect, useState } from 'react'
import {
  Briefcase,
  Edit2,
  FileText,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { adminAPI, getErrorMessage, jobsAPI } from '../services/api'
import { LoadingSpinner, SampleDataBanner } from '../components/UI'
import { useToast } from '../context/ToastContext'

const EMPTY_JOB = {
  title: '',
  company: '',
  location: '',
  work_mode: 'Hybrid',
  experience_level: 'Entry Level',
  role_slug: 'full-stack-developer',
  description: '',
  required_skills: '',
  salary_range: 'INR 5 - 8 LPA (Sample)',
}

export default function AdminPage() {
  const toast = useToast()
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [jobs, setJobs] = useState([])
  const [roles, setRoles] = useState([])
  const [tab, setTab] = useState('jobs')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_JOB)
  const [saving, setSaving] = useState(false)

  const loadAll = async () => {
    setLoading(true)
    try {
      const [sRes, uRes, jRes, rRes] = await Promise.all([
        adminAPI.stats(),
        adminAPI.users(),
        jobsAPI.list(),
        jobsAPI.roles(),
      ])
      setStats(sRes.data)
      setUsers(uRes.data.users || [])
      setJobs(jRes.data.jobs || [])
      setRoles(rRes.data.roles || [])
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load admin data.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_JOB)
    setModalOpen(true)
  }

  const openEdit = (job) => {
    setEditingId(job.id)
    setForm({
      title: job.title || '',
      company: job.company || '',
      location: job.location || '',
      work_mode: job.work_mode || 'Hybrid',
      experience_level: job.experience_level || 'Entry Level',
      role_slug: job.role_slug || 'full-stack-developer',
      description: job.description || '',
      required_skills: (job.required_skills || []).join(', '),
      salary_range: job.salary_range || '',
    })
    setModalOpen(true)
  }

  const handleSaveJob = async (e) => {
    e.preventDefault()
    const skills = form.required_skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (skills.length === 0) {
      toast.error('Please enter at least one required skill (comma-separated).')
      return
    }
    setSaving(true)
    const payload = { ...form, required_skills: skills }
    try {
      if (editingId) {
        await adminAPI.updateJob(editingId, payload)
        toast.success('Sample job updated!')
      } else {
        await adminAPI.createJob(payload)
        toast.success('Sample job created!')
      }
      setModalOpen(false)
      loadAll()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save job listing.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteJob = async (id) => {
    try {
      await adminAPI.deleteJob(id)
      toast.success('Sample job deleted.')
      loadAll()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete job listing.'))
    }
  }

  if (loading) return <LoadingSpinner label="Loading admin dashboard..." />

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-violet-500" /> Admin Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Platform statistics, registered users, and sample job listing management
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary py-2">
          <Plus className="w-4 h-4" /> Add Sample Job
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Users', value: stats?.total_users ?? 0, icon: Users },
          { label: 'Resumes Uploaded', value: stats?.total_resumes ?? 0, icon: FileText },
          { label: 'Analyses Run', value: stats?.total_analyses ?? 0, icon: Sparkles },
          { label: 'Sample Jobs', value: stats?.total_jobs ?? 0, icon: Briefcase },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="card p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{value}</p>
            </div>
            <Icon className="w-6 h-6 text-indigo-500" />
          </div>
        ))}
      </div>

      <SampleDataBanner />

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setTab('jobs')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            tab === 'jobs'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Manage Sample Jobs ({jobs.length})
        </button>
        <button
          onClick={() => setTab('users')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            tab === 'users'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Registered Users ({users.length})
        </button>
      </div>

      {tab === 'jobs' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Job Title</th>
                  <th className="px-5 py-3">Company</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">{job.title}</td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{job.company}</td>
                    <td className="px-5 py-3.5 text-slate-500">{job.location}</td>
                    <td className="px-5 py-3.5"><span className="badge-indigo text-[11px]">{job.role_slug}</span></td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button onClick={() => openEdit(job)} className="p-2 rounded-lg text-indigo-600 dark:text-cyan-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDeleteJob(job.id)} className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Resumes</th>
                  <th className="px-5 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">{u.name}</td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{u.email}</td>
                    <td className="px-5 py-3.5"><span className={u.role === 'admin' ? 'badge-amber' : 'badge-indigo'}>{u.role}</span></td>
                    <td className="px-5 py-3.5">{u.resumes_count ?? 0}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveJob} className="card max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? 'Edit Sample Job' : 'Create Sample Job Listing'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <input required placeholder="Job Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" />
              <input required placeholder="Company (Sample)" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="input-field" />
              <input required placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input-field" />
              <input placeholder="Work Mode (Hybrid/Remote)" value={form.work_mode} onChange={(e) => setForm({ ...form, work_mode: e.target.value })} className="input-field" />
              <select value={form.experience_level} onChange={(e) => setForm({ ...form, experience_level: e.target.value })} className="input-field">
                <option>Fresher / Intern</option>
                <option>Entry Level</option>
                <option>1-3 Years</option>
                <option>2-4 Years</option>
              </select>
              <select value={form.role_slug} onChange={(e) => setForm({ ...form, role_slug: e.target.value })} className="input-field">
                {roles.map((r) => (
                  <option key={r.slug} value={r.slug}>{r.title}</option>
                ))}
              </select>
            </div>

            <input placeholder="Salary Range (Sample)" value={form.salary_range} onChange={(e) => setForm({ ...form, salary_range: e.target.value })} className="input-field" />
            <input required placeholder="Required Skills (comma-separated, e.g. Python, FastAPI, MongoDB)" value={form.required_skills} onChange={(e) => setForm({ ...form, required_skills: e.target.value })} className="input-field" />
            <textarea required rows={3} placeholder="Job description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Sample Job'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
