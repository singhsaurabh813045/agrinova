import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ArrowRight, Github, Leaf, Menu, Sprout, X } from 'lucide-react'
import Logo from './Logo'
import { Button } from './UI'

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/recommend', label: 'Recommend' },
  { to: '/yield', label: 'Yield' },
  { to: '/fertilizer', label: 'Fertilizer' },
  { to: '/irrigation', label: 'Irrigation' },
  { to: '/models', label: 'Models' },
]

function navClass(isActive) {
  return `rounded-full px-3.5 py-2 text-sm font-semibold transition ${
    isActive ? 'bg-pine-100 text-pine-900' : 'text-pine-900/60 hover:bg-pine-50 hover:text-pine-900'
  }`
}

function NavItem({ item, mobile = false }) {
  const location = useLocation()
  const isHashLink = item.to.includes('#')
  const active = isHashLink
    ? location.pathname === '/' && location.hash === '#methodology'
    : location.pathname === item.to

  if (isHashLink) {
    return (
      <Link
        to={item.to}
        className={
          mobile
            ? `rounded-xl px-3 py-2.5 text-sm font-semibold ${active ? 'bg-pine-100 text-pine-900' : 'text-pine-900/70'}`
            : navClass(active)
        }
      >
        {item.label}
      </Link>
    )
  }

  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={
        mobile
          ? ({ isActive }) =>
              `rounded-xl px-3 py-2.5 text-sm font-semibold ${
                isActive ? 'bg-pine-100 text-pine-900' : 'text-pine-900/70'
              }`
          : ({ isActive }) => navClass(isActive)
      }
    >
      {item.label}
    </NavLink>
  )
}

function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const element = document.getElementById(hash.replace('#', ''))
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' })
  }, [pathname, hash])

  return null
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname, location.hash])

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollManager />
      <header className="sticky top-0 z-50 border-b border-pine-900/[0.07] bg-canvas/80 backdrop-blur-xl">
        <div className="container-page flex h-[72px] items-center justify-between gap-4">
          <Link to="/" aria-label="AgriNova home" className="rounded-xl">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main">
            {NAV.map((item) => (
              <NavItem key={item.to} item={item} />
            ))}
          </nav>

          <div className="hidden items-center gap-2 sm:flex">
            <Button to="/recommend" size="md" className="group">
              Get a recommendation
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-pine-900/10 bg-white text-pine-900 xl:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="border-t border-pine-900/10 bg-canvas px-5 py-4 xl:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {NAV.map((item) => (
                <NavItem key={item.to} item={item} mobile />
              ))}
              <Button to="/recommend" className="mt-2 w-full">
                Get a recommendation
                <ArrowRight className="h-4 w-4" />
              </Button>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-pine-950 text-pine-100">
        <div className="container-page py-14">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <Logo light />
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-pine-100/60">
                Four trained models, one field workflow — crop ranking, yield scenarios, fertilizer
                classes and irrigation need, with the metrics and limitations shown alongside.
              </p>
              <div className="mt-5 flex items-center gap-2 text-xs text-pine-200/60">
                <Sprout className="h-4 w-4 text-lime-300" />
                Python-first ML · React frontend · CPU-only
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pine-300/70">
                Models
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link className="text-pine-100/70 transition hover:text-white" to="/recommend">Crop recommendation</Link></li>
                <li><Link className="text-pine-100/70 transition hover:text-white" to="/yield">Yield prediction</Link></li>
                <li><Link className="text-pine-100/70 transition hover:text-white" to="/fertilizer">Fertilizer recommendation</Link></li>
                <li><Link className="text-pine-100/70 transition hover:text-white" to="/irrigation">Irrigation prediction</Link></li>
                <li><Link className="text-pine-100/70 transition hover:text-white" to="/models">Model performance</Link></li>
                <li><Link className="text-pine-100/70 transition hover:text-white" to="/crops">Crop library</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pine-300/70">
                Project
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <a
                    className="inline-flex items-center gap-2 text-pine-100/70 transition hover:text-white"
                    href="https://github.com/singhsaurabh813045"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Github className="h-4 w-4" /> GitHub
                  </a>
                </li>
                <li><Link className="text-pine-100/70 transition hover:text-white" to="/#disclaimer">Responsible use</Link></li>
                <li><span className="text-pine-100/40">React · Vite · Tailwind · FastAPI</span></li>
                <li><span className="text-pine-100/40">scikit-learn · XGBoost · SHAP</span></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-pine-200/50 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} AgriNova · Designed and built by Saurabh Singh.</p>
            <p className="inline-flex items-center gap-1.5">
              <Leaf className="h-3.5 w-3.5 text-lime-300" />
              Model estimates and field guides — confirm with your local KVK or agriculture officer.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
