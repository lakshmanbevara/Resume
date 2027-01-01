import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Info, KeyRound, Mail, Moon, Sun } from 'lucide-react'
import { authAPI, getErrorMessage } from '../services/api'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import { BrandLogo } from '../components/UI'

export default function ForgotPasswordPage() {
  const { theme, toggleTheme } = useTheme()
  const toast = useToast()

  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setResult(null)
    if (!email.trim()) {
      setError('Please enter your registered email address.')
      return
    }
    setSubmitting(true)
    try {
      const res = await authAPI.forgotPassword(email.trim())
      setResult(res.data)
      toast.success('Reset request processed.')
    } catch (err) {
      const msg = getErrorMessage(err, 'Could not process reset request.')
      setError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 relative overflow-hidden">
      <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />

      <div className="relative flex items-center justify-between px-6 py-5">
        <Link to="/"><BrandLogo /></Link>
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
        </button>
      </div>

      <div className="relative flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md card p-8 shadow-xl animate-slide-up space-y-5">
          <div className="text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-cyan-400 flex items-center justify-center">
              <KeyRound className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Forgot Password?
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
              Enter your registered email to generate a 15-minute reset link
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 text-sm">
              {error}
            </div>
          )}

          {result ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-emerald-900 dark:text-emerald-200 text-sm leading-relaxed">
                {result.message}
              </div>

              {result.dev_reset_token ? (
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 space-y-3">
                  <p className="text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2 leading-relaxed">
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{result.dev_note}</span>
                  </p>
                  <Link
                    to={`/reset-password?token=${encodeURIComponent(result.dev_reset_token)}`}
                    className="btn-primary w-full py-2.5 text-sm"
                  >
                    Continue to Reset Password <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                  No reset token was generated. Double-check the email address or create a new account.
                </p>
              )}

              <button
                type="button"
                onClick={() => setResult(null)}
                className="btn-secondary w-full py-2 text-xs"
              >
                Try another email
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? 'Generating reset link...' : 'Generate Reset Link'}
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          )}

          <div className="text-center pt-1">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-cyan-400 hover:underline"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
