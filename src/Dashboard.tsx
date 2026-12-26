import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Layers3, Clock3, FileWarning, CircleCheckBig, Plus, Search, X, Play } from 'lucide-react'
import {
  attention,
  date,
  due,
  patients,
  person,
  planOf,
  priority,
  providers,
  service,
  services,
  statuses,
  expired,
} from './model'
import { Badge, Card, Heading, path, Side, stamp, title, useStore } from './ui'
import { inspect } from './engine'

export function Metrics() {
  const { s } = useStore(),
    rs = s.requests
  const stats = [
    ['Total requests', rs, Layers3, 'blue'],
    [
      'Pending review',
      rs.filter((r) => ['SUBMITTED', 'PENDING', 'READY_FOR_REVIEW'].includes(r.status)),
      Clock3,
      'purple',
    ],
    [
      'Needs information',
      rs.filter((r) => ['INFORMATION_REQUESTED', 'NEEDS_INFORMATION'].includes(r.status)),
      FileWarning,
      'warn',
    ],
    ['Approved', rs.filter((r) => r.status === 'APPROVED' && !expired(r)), CircleCheckBig, 'good'],
  ] as const
  return (
    <div className="metrics">
      {stats.map(([label, items, Icon, c]) => (
        <div className="metric" key={label}>
          <span className={'icon ' + c}>
            <Icon size={22} />
          </span>
          <div>
            <span>{label}</span>
            <strong>{items.length}</strong>
          </div>
        </div>
      ))}
    </div>
  )
}
function Create({ close }: { close: () => void }) {
  const { run } = useStore(),
    nav = useNavigate()
  const [svc, setSvc] = useState(services[0])
  return (
    <div className="modal">
      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault()
          const data = Object.fromEntries(new FormData(e.currentTarget))
          const result = run('Create request', 'System', {
            ...data,
            consent: data.consent === 'on',
          })
          if (result.ok) nav('/app/requests/' + result.id)
        }}
      >
        <div className="spread">
          <h2>New request</h2>
          <button type="button" aria-label="Close form" className="plain" onClick={close}>
            <X />
          </button>
        </div>
        <label>
          Fictional patient
          <select name="patientId">
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fictionalName} · {p.planId}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ordering provider
          <select name="providerId">
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.specialty}
              </option>
            ))}
          </select>
        </label>
        <label>
          Procedure
          <select
            name="procedureCode"
            value={svc.code}
            onChange={(e) => setSvc(service(e.target.value))}
          >
            {services.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name} · {p.code}
              </option>
            ))}
          </select>
        </label>
        <label>
          Supplied ICD-10-CM
          <input name="diagnosisCode" required maxLength={8} key={svc.code} defaultValue={svc.dx} />
        </label>
        <label>
          Service date
          <input name="serviceDate" type="date" min={date()} required />
        </label>
        <label className="row">
          <input type="checkbox" name="consent" required />
          Only synthetic data, no real PHI.
        </label>
        <button className="primary">Create request</button>
      </form>
    </div>
  )
}
export function Queue({ preview = false }: { preview?: boolean }) {
  const { s } = useStore(),
    [query, set] = useState(''),
    [filter, choose] = useState('')
  const rs = s.requests.filter(
    (r) =>
      [
        r.id,
        person(r).fictionalName,
        planOf(s, r).payer,
        r.procedureCode,
        service(r.procedureCode).name,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (!filter ||
        r.status === filter ||
        (filter === 'Urgent' && r.urgency === 'Urgent') ||
        (filter === 'Attention' && attention(s, r))),
  )
  return (
    <Card
      name="Request queue"
      extra={
        !preview && (
          <div className="row">
            <div className="search">
              <Search size={17} />
              <input
                aria-label="Search requests"
                placeholder="Search cases or patients"
                value={query}
                onChange={(e) => set(e.target.value)}
              />
            </div>
            <select
              aria-label="Queue filter"
              value={filter}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">All statuses</option>
              <option>Urgent</option>
              <option>Attention</option>
              {statuses.map((st) => (
                <option key={st} value={st}>
                  {title(st)}
                </option>
              ))}
            </select>
          </div>
        )
      }
    >
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                'Request ID',
                'Patient',
                'Procedure',
                'Payer',
                'Status',
                'Priority',
                ...(!preview ? ['Risk'] : []),
              ].map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rs.slice(0, preview ? 4 : rs.length).map((r) => (
              <tr key={r.id}>
                <td>
                  <Link to={path(r)}>{r.id}</Link>
                </td>
                <td>{person(r).fictionalName}</td>
                <td>{service(r.procedureCode).name}</td>
                <td>{planOf(s, r).payer}</td>
                <td>
                  <Badge value={r.status} />
                </td>
                <td>
                  <Badge value={priority(s, r)} />
                  {r.escalated && <small>Escalated</small>}
                </td>
                {!preview && <td>{r.risk}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rs.length && <p>No matches. Try a case ID or clear the filter.</p>}
    </Card>
  )
}
export function Preview() {
  return (
    <div className="preview">
      <Side preview />
      <div className="previewBody">
        <div className="spread">
          <h2>Authorization Command Center</h2>
          <Link to="/app?new=1" className="btn primary">
            <Plus size={17} />
            New request
          </Link>
        </div>
        <Metrics />
        <Queue preview />
      </div>
    </div>
  )
}
export function Dashboard() {
  const location = useLocation(),
    { s, setRole } = useStore(),
    [create, show] = useState(new URLSearchParams(location.search).has('new'))
  return (
    <>
      <Heading
        name="Authorization Command Center"
        sub="Track imaging requests, close documentation gaps and monitor decisions."
      >
        <Link className="btn" to="/demo-user">
          <Play size={15} />
          Quick tour
        </Link>
        <button
          className="primary"
          onClick={() => {
            if (s.role !== 'Coordinator') setRole('Coordinator')
            show(true)
          }}
        >
          <Plus size={17} />
          {s.role === 'Coordinator' ? 'New request' : 'Start as Coordinator'}
        </button>
      </Heading>
      {create &&
        (s.role === 'Coordinator' ? (
          <Create close={() => show(false)} />
        ) : (
          <button onClick={() => setRole('Coordinator')}>Switch to Coordinator to create</button>
        ))}
      <Metrics />
      <div className="two">
        <Card name="Priority cases" extra={<Link to="/app/escalations">All deadlines</Link>}>
          {s.requests
            .filter(
              (r) => attention(s, r) || (r.urgency === 'Urgent' && priority(s, r) !== 'Closed'),
            )
            .sort((a, b) => due(s, a) - due(s, b))
            .slice(0, 4)
            .map((r) => (
              <div key={r.id} className="line">
                <Link to={path(r)}>{r.id}</Link>
                <span>
                  {service(r.procedureCode).name} · {r.urgency}
                </span>
                <Badge value={priority(s, r)} />
              </div>
            ))}
        </Card>
        <Card name="Recent activity" extra={<Link to="/audit">View audit</Link>}>
          {s.audit.slice(0, 4).map((e, i) => (
            <div className="line" key={i}>
              <strong>{e.caseId}</strong>
              <span>{e.action}</span>
              <small>{stamp(e.time)}</small>
            </div>
          ))}
        </Card>
      </div>
      <Queue />
    </>
  )
}
export function Analytics() {
  const { s } = useStore()
  const a = s.requests.map((r) => inspect(s, r)).filter((a) => a.completeness !== null)
  return (
    <>
      <Heading name="Workflow analytics" sub="Current browser session · Synthetic records" />
      <Metrics />
      <div className="two">
        <Card name="Case outcomes">
          {statuses.map((st) => {
            const count = s.requests.filter((r) => r.status === st).length
            return (
              <div className="bar" key={st}>
                <div className="spread">
                  <span>{title(st)}</span>
                  <b>{count}</b>
                </div>
                <progress max={s.requests.length} value={count} />
              </div>
            )
          })}
        </Card>
        <div className="stack">
          <Card name="Documentation completeness">
            <strong className="big">
              {Math.round(a.reduce((n, c) => n + c.completeness!, 0) / a.length)}%
            </strong>
            <p>
              Mean across {a.length} cases with applicable checklists. Unknown and exempt policies
              excluded.
            </p>
          </Card>
          <Card name="Processing steps">
            {[
              'Eligibility',
              'Evidence',
              'Risk',
              'Generate packet',
              'Approve',
              'Simulate submission',
              'Escalate',
            ].map((step) => (
              <div className="line" key={step}>
                {step}
                <b>{s.audit.filter((e) => e.action === step && e.outcome !== 'Blocked').length}</b>
              </div>
            ))}
            <p>Logged actions, including repeated checks.</p>
          </Card>
        </div>
      </div>
    </>
  )
}
