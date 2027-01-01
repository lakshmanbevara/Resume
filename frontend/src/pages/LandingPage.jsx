import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Cpu,
  FileDown,
  FileText,
  Lightbulb,
  Map,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Upload,
} from 'lucide-react'
import { BrandLogo } from '../components/UI'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  {
    icon: FileText,
    title: 'Smart PDF & DOCX Parsing',
    desc: 'Extracts candidate details, education, experience, projects, certifications, and skills using PyMuPDF and python-docx.',
    color: 'from-indigo-500 to-violet-500',
  },
  {
    icon: Cpu,
    title: 'Hybrid NLP Matching',
    desc: 'Uses TF-IDF vectorization, cosine similarity, and alias semantics — with an optional Sentence Transformers upgrade.',
    color: 'from-violet-500 to-cyan-500',
  },
  {
    icon: BarChart3,
    title: 'Transparent Score Breakdown',
    desc: 'Evaluates skills, education, experience, projects, and formatting out of 100 with clear rules and honest disclaimers.',
    color: 'from-cyan-500 to-indigo-500',
  },
  {
    icon: Target,
    title: 'Skill Gap Analysis',
    desc: 'Compares your profile against 8 tech roles and classifies skills as Acquired, Partially Matched, or Missing.',
    color: 'from-indigo-500 to-cyan-500',
  },
  {
    icon: Briefcase,
    title: 'Job Recommendations',
    desc: 'Ranks clearly labelled sample opportunities from MongoDB with role, location, and experience filters.',
    color: 'from-violet-500 to-indigo-500',
  },
  {
    icon: Lightbulb,
    title: 'AI Improvement & Roadmaps',
    desc: 'Generates actionable before/after bullet rewrites, summary drafts, and Beginner-to-Advanced learning paths.',
    color: 'from-cyan-500 to-emerald-500',
  },
]

const STEPS = [
  { num: '01', title: 'Upload Your Resume', desc: 'Drag and drop a text-based PDF or DOCX file (up to 5 MB). Content is validated securely.', icon: Upload },
  { num: '02', title: 'NLP Extraction & Analysis', desc: 'SmartCV parses sections, detects technical & soft skills, and calculates transparent indicative scores.', icon: Sparkles },
  { num: '03', title: 'Match Jobs & Find Gaps', desc: 'Compare your resume against target roles and discover ranked sample job listings.', icon: Target },
  { num: '04', title: 'Improve & Export Report', desc: 'Follow tailored bullet improvements, study your roadmap, and download a PDF analysis report.', icon: FileDown },
]

const BENEFITS = [
  'Transparent, explainable scoring — never a black box',
  'Zero fake analysis results — every chart reflects your MongoDB data',
  'Built with FastAPI, Swagger docs, JWT security, and bcrypt hashing',
  'Includes downloadable PDF reports generated via ReportLab',
  'Dedicated Admin Dashboard for managing sample job listings',
  'Responsive dark & light SaaS interface across mobile, tablet, and desktop',
]

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme()
  const { isAuthenticated } = useAuth()

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-x-hidden">
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-950/80 backdrop-blur-lg border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/">
            <BrandLogo />
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">How It Works</a>
            <a href="#benefits" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">Benefits</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary py-2 px-4">
                Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary py-2 px-4 hidden sm:inline-flex">
                  Log In
                </Link>
                <Link to="/register" className="btn-primary py-2 px-4">
                  Get Started <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-gradient-to-r from-indigo-500/20 via-violet-500/20 to-cyan-500/20 blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 animate-slide-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Powered Resume Intelligence &amp; Career Matching
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
              Turn Your Resume Into{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 dark:from-indigo-400 dark:via-violet-400 dark:to-cyan-300 bg-clip-text text-transparent">
                Placement-Ready
              </span>{' '}
              Confidence
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              SmartCV extracts your skills with NLP, calculates a transparent indicative resume score,
              matches you against target tech roles using TF-IDF &amp; cosine similarity, pinpoints skill gaps,
              and generates personalized improvement tips, roadmaps, and PDF reports.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to={isAuthenticated ? '/upload' : '/register'} className="btn-primary px-7 py-3 text-base">
                Get Started Free <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                Sign In to Dashboard
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> PDF &amp; DOCX Support</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> 8 Tech Job Roles</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Instant PDF Reports</span>
            </div>
          </div>

          {/* Interactive-style Preview Card */}
          <div className="lg:col-span-5">
            <div className="card p-6 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl shadow-2xl border-indigo-200/70 dark:border-indigo-500/20 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
                    Live Workflow Preview
                  </p>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    Transparent NLP Report
                  </h3>
                </div>
                <span className="badge-emerald">Illustrative</span>
              </div>
              <div className="space-y-3">
                {[
                  { label: 'Skills & Role Alignment', val: '24 / 30', pct: '80%', bar: 'from-indigo-500 to-violet-500' },
                  { label: 'Projects & Measurable Impact', val: '17 / 20', pct: '85%', bar: 'from-violet-500 to-cyan-500' },
                  { label: 'Experience / Internships', val: '14 / 20', pct: '70%', bar: 'from-cyan-500 to-emerald-500' },
                  { label: 'Education & Completeness', val: '27 / 30', pct: '90%', bar: 'from-emerald-500 to-cyan-500' },
                ].map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
                      <span className="text-slate-900 dark:text-white font-semibold">{item.val}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div className={`h-full rounded-full bg-gradient-to-r ${item.bar}`} style={{ width: item.pct }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                <span className="badge-indigo">Python</span>
                <span className="badge-indigo">React</span>
                <span className="badge-cyan">FastAPI</span>
                <span className="badge-emerald">MongoDB</span>
                <span className="badge-amber">Gap: Docker</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-white/60 dark:bg-slate-900/40 border-y border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-cyan-400">
              Platform Capabilities
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold mt-2">
              Everything You Need to Analyze &amp; Level Up
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mt-3">
              Engineered as a complete full-stack AI/NLP SaaS platform suitable for college evaluation and real-world portfolios.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, desc, color }) => (
              <div key={title} className="card-hover p-6 space-y-4">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center text-white shadow-md`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-cyan-400">
              Simple 4-Step Flow
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold mt-2">How SmartCV Works</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map(({ num, title, desc, icon: Icon }) => (
              <div key={num} className="card p-6 relative overflow-hidden">
                <span className="absolute top-4 right-5 text-4xl font-black text-indigo-500/10 dark:text-indigo-400/10 select-none">
                  {num}
                </span>
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">{title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section id="benefits" className="py-20 bg-white/60 dark:bg-slate-900/40 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-5">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-cyan-400">
              Built for Transparency &amp; Security
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              Honest Metrics, Secure Architecture, Academic Rigor
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Every score clearly states it is an indicative NLP-assisted estimate rather than an official
              proprietary ATS result, and sample job listings are transparently labelled inside MongoDB.
            </p>
            <ul className="space-y-3 pt-2">
              {BENEFITS.map((b) => (
                <li key={b} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-8 bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-600 text-white border-0 shadow-2xl space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-2xl font-extrabold">Ready to Test Your Resume?</h3>
            <p className="text-indigo-100 leading-relaxed text-sm sm:text-base">
              Create your free account, upload a PDF or DOCX resume, and receive an instant skill breakdown,
              compatibility chart, learning roadmap, and downloadable PDF evaluation report.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-indigo-700 font-bold text-sm hover:bg-indigo-50 transition-colors"
              >
                Create Account <ArrowRight className="w-4 h-4" />
              </Link>
              <div className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 text-white text-sm font-medium">
                <Map className="w-4 h-4" /> Learning Roadmaps Included
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo size="sm" />
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 text-center">
            SmartCV — B.Tech 3rd-Year CST Academic Project. React · Vite · Tailwind · FastAPI · MongoDB · NLP.
          </p>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Link to="/login" className="hover:text-indigo-600 dark:hover:text-cyan-400">Login</Link>
            <Link to="/register" className="hover:text-indigo-600 dark:hover:text-cyan-400">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
