import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  FileText,
  Mail,
  Phone,
  Sparkles,
  UploadCloud,
  User,
  X,
} from 'lucide-react'
import { getErrorMessage, jobsAPI, resumeAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const MAX_MB = 5
const ALLOWED_EXT = ['.pdf', '.docx']

export default function UploadPage() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const [roles, setRoles] = useState([])
  const [targetRole, setTargetRole] = useState(user?.target_role || 'full-stack-developer')
  const [dragActive, setDragActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploadedResume, setUploadedResume] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)

  useEffect(() => {
    jobsAPI
      .roles()
      .then((res) => setRoles(res.data.roles || []))
      .catch(() => {})
  }, [])

  const validateFile = (file) => {
    if (!file) return 'Please select a file.'
    const lower = file.name.toLowerCase()
    const validExt = ALLOWED_EXT.some((ext) => lower.endsWith(ext))
    if (!validExt) {
      return 'Invalid file type. Only PDF (.pdf) and Word (.docx) files are accepted.'
    }
    if (file.size === 0) {
      return 'Selected file is empty.'
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      return `File size exceeds ${MAX_MB} MB limit.`
    }
    return ''
  }

  const handleFilePick = (file) => {
    setError('')
    setUploadedResume(null)
    const msg = validateFile(file)
    if (msg) {
      setError(msg)
      setSelectedFile(null)
      toast.error(msg)
      return
    }
    setSelectedFile(file)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    const file = e.dataTransfer?.files?.[0]
    if (file) handleFilePick(file)
  }

  const handleUpload = async () => {
    if (!selectedFile) return
    setUploading(true)
    setProgress(10)
    setError('')
    try {
      const res = await resumeAPI.upload(selectedFile, (evt) => {
        if (evt.total) {
          setProgress(Math.min(95, Math.round((evt.loaded * 100) / evt.total)))
        }
      })
      setProgress(100)
      setUploadedResume(res.data.resume)
      toast.success('Resume uploaded and text extracted successfully!')
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to upload or parse this resume.')
      setError(msg)
      toast.error(msg)
      setProgress(0)
    } finally {
      setUploading(false)
    }
  }

  const handleAnalyze = async () => {
    if (!uploadedResume?.id) return
    setAnalyzing(true)
    try {
      await resumeAPI.analyze(uploadedResume.id, targetRole)
      toast.success('AI analysis complete! Opening your report...')
      navigate(`/analysis/${uploadedResume.id}`)
    } catch (err) {
      const msg = getErrorMessage(err, 'Analysis failed. Please try again.')
      setError(msg)
      toast.error(msg)
    } finally {
      setAnalyzing(false)
    }
  }

  const parsed = uploadedResume?.parsed_data

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Upload &amp; Parse Resume
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Upload a PDF or DOCX resume (max {MAX_MB} MB). Uploaded files are validated strictly and never executed.
        </p>
      </div>

      {/* Dropzone Card */}
      <div className="card p-6 sm:p-8 space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-200 ${
            dragActive
              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
              : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500/60 hover:bg-slate-50 dark:hover:bg-slate-800/40'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            onChange={(e) => handleFilePick(e.target.files?.[0])}
          />
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-indigo-600/15 via-violet-600/15 to-cyan-500/15 text-indigo-600 dark:text-cyan-400 flex items-center justify-center mb-4">
            <UploadCloud className="w-8 h-8" />
          </div>
          <p className="text-base font-bold text-slate-900 dark:text-white">
            Drag &amp; drop your resume here, or click to browse
          </p>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Supports text-based <strong>.PDF</strong> and <strong>.DOCX</strong> files up to {MAX_MB} MB
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {selectedFile && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {(selectedFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  setSelectedFile(null)
                  setUploadedResume(null)
                  setProgress(0)
                }}
                className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                aria-label="Remove file"
              >
                <X className="w-4 h-4" />
              </button>
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="btn-primary py-2"
              >
                {uploading ? 'Extracting Text...' : 'Upload & Extract'}
              </button>
            </div>
          </div>
        )}

        {(uploading || progress > 0) && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>{progress === 100 ? 'Extraction complete' : 'Uploading & parsing document...'}</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Extracted Resume Preview + Target Role Selection */}
      {uploadedResume && parsed && (
        <div className="card p-6 sm:p-8 space-y-6 animate-slide-up border-emerald-300/70 dark:border-emerald-500/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Extracted Information Preview
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {parsed.word_count} words across {parsed.page_count} page(s) · {uploadedResume.file_type}
                </p>
              </div>
            </div>
            <span className="badge-emerald self-start">Ready for AI Analysis</span>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500 flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> Name</p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1">{parsed.candidate_name}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> Email</p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1 truncate">{parsed.email || 'Not detected'}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Phone</p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1">{parsed.phone || 'Not detected'}</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Detected Technical Skills ({parsed.technical_skills?.length || 0})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(parsed.technical_skills || []).length > 0 ? (
                parsed.technical_skills.map((s) => (
                  <span key={s} className="badge-indigo">{s}</span>
                ))
              ) : (
                <span className="text-xs text-slate-500">No standard technical keywords matched yet.</span>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex-1 max-w-sm">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Select Target Job Role for Analysis
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="input-field"
              >
                {roles.map((r) => (
                  <option key={r.slug} value={r.slug}>{r.title}</option>
                ))}
              </select>
            </div>
            <button onClick={handleAnalyze} disabled={analyzing} className="btn-primary px-7 py-3">
              <Sparkles className="w-4 h-4" />
              {analyzing ? 'Running NLP Analysis...' : 'Run AI Resume Analysis'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
