import { useState, useEffect } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import { X } from 'lucide-react'
import { Context, Shell, Header, Footer, Store } from './ui'
import { Admin, Audit } from './Admin'
import { Dashboard, Analytics } from './Dashboard'
import { Workflow, tools } from './Workflow'
import { Landing, Features, Tour, Pitch, Info } from './Public'
import { restore, storageKey, switchRole, act } from './actions'
import { State } from './model'
import { seed } from './fixtures'

export const routes = [
  '/',
  '/app',
  '/app/requests/:id',
  ...Object.keys(tools)
    .filter((x) => x !== 'detail')
    .map((x) => '/app/' + x),
  '/app/analytics',
  '/features',
  '/demo-user',
  '/demo-admin',
  '/admin',
  '/data',
  '/security',
  '/architecture',
  '/presentation',
  '/pitchdeck',
  '/audit',
  '/launch',
]
function init() {
  try {
    return restore(localStorage.getItem(storageKey))
  } catch {
    return seed()
  }
}
export default function App() {
  const [s, set] = useState(init),
    [msg, say] = useState(''),
    [persist, save] = useState(true)
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => say(''), 5500)
    return () => clearTimeout(t)
  }, [msg])
  useEffect(() => {
    if (persist)
      try {
        localStorage.setItem(storageKey, JSON.stringify(s))
      } catch {
        say('Storage unavailable. This session is in memory only.')
      }
    const t = setTimeout(
      () => {
        set(seed())
        say('24-hour session expired. Samples restored.')
      },
      Math.max(0, s.expires - Date.now()),
    )
    return () => clearTimeout(t)
  }, [s, persist])
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === storageKey) {
        save(false)
        set(restore(e.newValue))
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  function replace(next: State) {
    save(true)
    set(next)
  }
  const store: Store = {
    s,
    say,
    replace,
    setRole: (role) => {
      replace(switchRole(s, role))
      say('Demo role · ' + role)
    },
    run: (cmd, id, v) => {
      const out = act(s, cmd, id, v)
      if (cmd === 'Delete' && out.ok) {
        save(false)
        set(out.state)
        try {
          localStorage.removeItem(storageKey)
        } catch {
          say('Unable to clear browser storage.')
          return out
        }
      } else replace(out.state)
      say(out.message)
      return out
    },
  }
  const work =
    pathname === '/admin' ||
    pathname === '/audit' ||
    pathname === '/app' ||
    pathname.startsWith('/app/')
  const content = (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/app" element={<Dashboard />} />
      <Route path="/app/requests/:id" element={<Workflow mode="detail" />} />
      {(Object.keys(tools) as (keyof typeof tools)[])
        .filter((k) => k !== 'detail')
        .map((k) => (
          <Route key={k} path={'/app/' + k} element={<Workflow mode={k} key={k} />} />
        ))}
      <Route path="/app/analytics" element={<Analytics />} />
      <Route path="/features" element={<Features />} />
      <Route path="/admin" element={<Admin key={s.expires} />} />
      <Route path="/audit" element={<Audit />} />
      <Route path="/demo-user" element={<Tour />} />
      <Route path="/demo-admin" element={<Tour admin />} />
      <Route path="/pitchdeck" element={<Pitch />} />
      {['data', 'security', 'architecture', 'presentation', 'launch'].map((k) => (
        <Route key={k} path={'/' + k} element={<Info page={k} />} />
      ))}
      <Route
        path="*"
        element={
          <article className="wrap">
            <h1>Page not found</h1>
            <Link to="/">Home</Link>
          </article>
        }
      />
    </Routes>
  )
  return (
    <Context.Provider value={store}>
      {work ? (
        <Shell>{content}</Shell>
      ) : (
        <>
          <Header />
          {content}
          <Footer />
        </>
      )}
      {msg && (
        <div role="status" className="toast">
          {msg}
          <button className="plain" aria-label="Dismiss" onClick={() => say('')}>
            <X size={17} />
          </button>
        </div>
      )}
    </Context.Provider>
  )
}
