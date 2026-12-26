import { createContext, useContext, useState, ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  ShieldCheck,
  Files,
  Bot,
  MessagesSquare,
  Scale,
  AlarmClock,
  ChartColumn,
  Settings2,
  ScrollText,
  Menu,
  X,
  ChevronDown,
  Hospital,
  PanelLeft,
  BookOpen,
  ClipboardList,
  UserRound,
} from 'lucide-react'
import { State, roles, Role, Case, person } from './model'
import { Action, Outcome } from './actions'

export type Store = {
  s: State
  run: (cmd: Action, id?: string, v?: unknown) => Outcome
  setRole: (role: Role) => void
  replace: (s: State) => void
  say: (msg: string) => void
}
export const Context = createContext<Store>(null!)
export const useStore = () => useContext(Context)
export const title = (st: string) =>
  st
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (x) => x.toUpperCase())
export const stamp = (v: string | number) =>
  new Date(v).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
export const path = (r: Case) => '/app/requests/' + r.id
export const money = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export function download(file: string, body: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([body], {
      type: file.endsWith('json')
        ? 'application/json'
        : file.endsWith('csv')
          ? 'text/csv'
          : 'text/plain',
    }),
  )
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 500)
}
export function Badge({ value }: { value: string }) {
  const key = value.toLowerCase().replaceAll(' ', '_')
  const c = [
    'denied',
    'inactive',
    'high',
    'expired',
    'fail',
    'failed',
    'blocked',
    'overdue',
  ].includes(key)
    ? 'bad'
    : [
          'needs_information',
          'information_requested',
          'urgent',
          'unknown',
          'due_soon',
          'medium',
          'review',
          'appeal_draft',
        ].includes(key)
      ? 'warn'
      : [
            'active',
            'approved',
            'human_approved',
            'low',
            'success',
            'pass',
            'met',
            'ready_for_review',
          ].includes(key)
        ? 'good'
        : 'blue'
  return (
    <span className={'badge ' + c}>
      {value.includes('_') || value === value.toUpperCase() ? title(value) : value}
    </span>
  )
}
export function Logo() {
  return (
    <Link to="/" className="brand">
      <img src="/mark.svg" alt="" />
      AuthBridge<span>AI</span>
    </Link>
  )
}
export const resources = [
  ['/demo-user', 'Coordinator tour'],
  ['/demo-admin', 'Admin tour'],
  ['/data', 'Data guide'],
  ['/architecture', 'Architecture'],
  ['/security', 'Security'],
  ['/audit', 'Audit & evaluation'],
  ['/presentation', 'Presentation'],
  ['/pitchdeck', 'Business model'],
  ['/launch', 'Launch plan'],
]
export function Header() {
  const [open, set] = useState(false),
    [more, toggle] = useState(false)
  return (
    <header>
      <div className="wrap nav">
        <Logo />
        <nav
          className={open ? 'open' : ''}
          onClick={(e) => {
            if ((e.target as Element).closest('a')) {
              set(false)
              toggle(false)
            }
          }}
        >
          <Link to="/features">Features</Link>
          <a href="/#workflow">How it works</a>
          <a href="/#pricing">Pricing</a>
          <Link to="/security">Security</Link>
          <div className="more">
            <button className="plain" aria-expanded={more} onClick={() => toggle(!more)}>
              Resources <ChevronDown size={15} />
            </button>
            {more && (
              <div className="dropdown">
                {resources.map(([url, name]) => (
                  <Link key={url} to={url}>
                    {name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>
        <Link className="btn primary" to="/app">
          Launch Demo
        </Link>
        <button aria-label="Navigation" className="plain mobile" onClick={() => set(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  )
}
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <Logo />
        <div className="row">
          {resources.map(([url, name]) => (
            <Link key={url} to={url}>
              {name}
            </Link>
          ))}
        </div>
        <p>
          Synthetic data only. No real PHI. Eligibility and authorization are separate checks.
          Neither guarantees payment.
        </p>
      </div>
    </footer>
  )
}
export const menu = [
  ['/app', 'Command Center', LayoutDashboard],
  ['/app/eligibility', 'Eligibility', ShieldCheck],
  ['/app/documents', 'Documents', Files],
  ['/app/copilot', 'AI Copilot', Bot],
  ['/app/payer', 'Payer Simulator', MessagesSquare],
  ['/app/appeals', 'Appeals', Scale],
  ['/app/escalations', 'Escalations', AlarmClock],
  ['/app/analytics', 'Analytics', ChartColumn],
  ['/admin', 'Admin', Settings2],
  ['/audit', 'Audit Log', ScrollText],
] as const
export function Side({ preview = false, close }: { preview?: boolean; close?: () => void }) {
  return (
    <aside onClick={close}>
      <Logo />
      <div className="sectionLabel">Workspace</div>
      {menu.map(([url, name, Icon], i) => (
        <NavLink className={preview && !i ? 'active' : undefined} end={i === 0} key={url} to={url}>
          <Icon size={18} />
          {name}
        </NavLink>
      ))}
      <div className="sectionLabel">Resources</div>
      <Link to="/demo-user">
        <BookOpen size={18} />
        Quick tour
      </Link>
      <Link to="/features">
        <ClipboardList size={18} />
        Feature guide
      </Link>
    </aside>
  )
}
export function RolePicker() {
  const { s, setRole } = useStore()
  return (
    <div className="role">
      <UserRound size={17} />
      <select
        aria-label="Demo role"
        value={s.role}
        onChange={(e) => setRole(e.target.value as Role)}
      >
        {roles.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </select>
    </div>
  )
}
export function Shell({ children }: { children: ReactNode }) {
  const [open, set] = useState(false)
  return (
    <div className={'shell ' + (open ? 'expanded' : '')}>
      <Side close={() => set(false)} />
      {open && (
        <button className="shade" aria-label="Close navigation" onClick={() => set(false)} />
      )}
      <main>
        <div className="top">
          <button
            className="plain mobile"
            aria-label="Workspace navigation"
            onClick={() => set(!open)}
          >
            <PanelLeft />
          </button>
          <span className="org">
            <Hospital size={18} />
            {useStore().s.organization}
          </span>
          <span className="demo">Synthetic demo</span>
          <RolePicker />
        </div>
        <div className="workspace">
          {children}
          <p className="disclaimer">
            Deterministic demo · Fictional records only · No PHI, real transmissions, clinical
            decisions or payment guarantees.
          </p>
        </div>
      </main>
    </div>
  )
}
export function Heading({
  name,
  sub,
  children,
}: {
  name: string
  sub?: string
  children?: ReactNode
}) {
  return (
    <div className="heading">
      <div>
        <h1>{name}</h1>
        {sub && <p>{sub}</p>}
      </div>
      <div className="row">{children}</div>
    </div>
  )
}
export function Card({
  name,
  children,
  extra,
}: {
  name?: string
  children: ReactNode
  extra?: ReactNode
}) {
  return (
    <section className="card">
      {name && (
        <div className="spread">
          <h2>{name}</h2>
          {extra}
        </div>
      )}
      {children}
    </section>
  )
}
export function CasePicker({ r, change }: { r: Case; change: (id: string) => void }) {
  const { s } = useStore()
  return (
    <select aria-label="Select case" value={r.id} onChange={(e) => change(e.target.value)}>
      {s.requests.map((x) => (
        <option key={x.id} value={x.id}>
          {x.id} · {person(x).fictionalName}
        </option>
      ))}
    </select>
  )
}
export function Events({ id }: { id?: string }) {
  const { s } = useStore()
  return (
    <Card
      name="Recent activity"
      extra={<Link to={'/audit' + (id ? '?case=' + id : '')}>Audit log</Link>}
    >
      {s.audit
        .filter((e) => !id || e.caseId === id)
        .slice(0, 5)
        .map((e, i) => (
          <div className="event" key={i}>
            <b>
              {e.caseId} · {e.action}
            </b>
            <p>{e.outputSummary}</p>
            <small>
              {e.actor} · {stamp(e.time)}
            </small>
          </div>
        ))}
    </Card>
  )
}
