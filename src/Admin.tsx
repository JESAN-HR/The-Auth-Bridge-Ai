import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { State, attention, policies, rules, service } from './model'
import { Badge, Card, download, Heading, useStore } from './ui'
import { evaluate } from './evaluation'
import { runEvaluation } from './evaluation'
import qa from './qa.json'

function Export({ rows }: { rows: State['audit'] }) {
  function csv() {
    const cell = (v: unknown) =>
      '"' +
      String(v)
        .replace(/^[=+\-@\t\r]/, "'$&")
        .replaceAll('"', '""') +
      '"'
    download(
      'audit.csv',
      [Object.keys(rows[0]), ...rows.map((e) => Object.values(e))]
        .map((row) => row.map(cell).join(','))
        .join('\r\n'),
    )
  }
  return (
    <div className="row">
      <button disabled={!rows.length} onClick={csv}>
        Export CSV
      </button>
      <button onClick={() => download('audit.json', JSON.stringify(rows, null, 2))}>
        Export JSON
      </button>
    </div>
  )
}
export function Reset({ sample = false }: { sample?: boolean }) {
  const { s, run, setRole } = useStore()
  return (
    <div className="row">
      {s.role !== 'Admin' ? (
        <button onClick={() => setRole('Admin')}>Switch to Admin</button>
      ) : (
        <>
          <button
            onClick={() => {
              if (confirm('Replace all local changes with the original synthetic cases?'))
                run('Reset')
            }}
          >
            Reset sample data
          </button>
          {!sample && (
            <button
              className="danger"
              onClick={() => {
                if (confirm('Delete all saved changes and preferences from this browser?'))
                  run('Delete')
              }}
            >
              Delete local data
            </button>
          )}
        </>
      )}
    </div>
  )
}
export const cms =
  'https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-prior-authorization-final-rule-cms-0057-f'
export function Admin() {
  const { s, run, setRole } = useStore(),
    [draft, set] = useState(() => structuredClone(s)),
    [idx, pick] = useState(0)
  const plan = draft.plans[idx]
  const count = (state: State) => state.requests.filter((x) => attention(state, x)).length
  return (
    <>
      <Heading
        name="Administration"
        sub="Demo roles are local controls. Anyone can switch roles."
      />
      {s.role !== 'Admin' && (
        <div className="notice warn">
          Admin access is required to save settings.{' '}
          <button onClick={() => setRole('Admin')}>Switch to Admin</button>
        </div>
      )}
      <div className="two">
        <div className="stack">
          <Card name="Organization settings">
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                run('Save settings', 'System', draft)
              }}
            >
              <label>
                Organization
                <input
                  maxLength={64}
                  required
                  value={draft.organization}
                  onChange={(e) => set({ ...draft, organization: e.target.value })}
                />
              </label>
              <label>
                Escalation threshold (hours)
                <input
                  type="number"
                  required
                  min={1}
                  max={168}
                  value={draft.threshold || ''}
                  onChange={(e) => set({ ...draft, threshold: +e.target.value })}
                />
              </label>
              <div className="notice blue">
                Priority cases · {count(s)} saved / {count(draft)} preview. Try 48 hours to include
                PA-010.
              </div>
              <label>
                Plan deadlines
                <select value={idx} onChange={(e) => pick(+e.target.value)}>
                  {s.plans.map((p, i) => (
                    <option key={p.id} value={i}>
                      {p.payer}
                    </option>
                  ))}
                </select>
              </label>
              {(['standard', 'urgent', 'appeal'] as const).map((key, i) => (
                <label key={key}>
                  {['Standard (calendar days)', 'Expedited (hours)', 'Appeal (days)'][i]}
                  <input
                    type="number"
                    required
                    min="1"
                    max={[60, 168, 180][i]}
                    value={plan.deadlines[key] || ''}
                    onChange={(e) => {
                      const d = structuredClone(draft)
                      d.plans[idx].deadlines[key] = +e.target.value
                      set(d)
                    }}
                  />
                </label>
              ))}
              <button className="primary" disabled={s.role !== 'Admin'}>
                Save settings
              </button>
            </form>
            <p>
              Illustration only. <a href={cms}>CMS-0057-F</a> specifies 72 hours expedited and 7
              calendar days standard for applicable impacted payers’ non-drug decisions. QHP issuers
              on federally facilitated exchanges are excluded from these timeframes. Check
              applicable exceptions and plan rules separately.
            </p>
          </Card>
          <Card name="Local data">
            <p>
              Changes expire within 24 hours. Reset replaces all samples. Delete clears saved state
              and opens a fresh in-memory demo.
            </p>
            <Reset />
          </Card>
        </div>
        <div className="stack">
          <Card name="Policy library">
            <p>{plan.payer} · Synthetic policies only</p>
            {policies
              .filter((p) => p.planId === plan.id)
              .map((p) => (
                <div key={p.id} className="event">
                  <b>
                    {p.id} v{p.version}
                  </b>
                  <p>
                    {service(p.procedureCode).name} · {p.procedureCode} ·{' '}
                    {p.required ? p.requirements.join(', ') : 'No authorization required'}
                  </p>
                  <small>Effective {p.effectiveDate}</small>
                </div>
              ))}
            {rules.slice(4).map((id, i) => (
              <div className="event" key={id}>
                <b>{id} v1.0</b>
                <p>
                  {
                    [
                      'Verify active coverage for the service date.',
                      'Authorized humans designate urgency.',
                      'Verify evidence, eligibility and sign-off before simulation.',
                      'Cite the denial and existing evidence.',
                    ][i]
                  }
                </p>
                <small>Effective 2025-01-01</small>
              </div>
            ))}
          </Card>
          <Card name="Audit trail">
            <p>
              <Link to="/audit">Review activity & evaluations</Link>
            </p>
            <Export rows={s.audit} />
          </Card>
        </div>
      </div>
    </>
  )
}
export function Audit() {
  const { s, replace } = useStore(),
    [params] = useSearchParams(),
    [filters, set] = useState([params.get('case') || '', '', ''])
  const keys = ['caseId', 'action', 'outcome'] as const
  const events = s.audit.filter((e) => keys.every((k, i) => !filters[i] || e[k] === filters[i]))
  const results = s.evaluations.length ? s.evaluations : evaluate(false)
  const passed = results.filter((r) => r.status === 'Pass').length
  const [expanded, show] = useState(!!s.evaluations.length)
  return (
    <>
      <Heading
        name="Audit & evaluation"
        sub="Browser-local decisions and reproducible checks. Times shown in your local timezone."
      />
      <Card
        name="AI evaluation"
        extra={
          <button
            className="primary"
            disabled={s.role === 'Auditor'}
            onClick={() => {
              replace(runEvaluation(s))
              show(true)
            }}
          >
            Run AI Evaluation
          </button>
        }
      >
        <p>
          {s.evaluations.length
            ? passed +
              ' / ' +
              results.length +
              ' passed · ' +
              ((passed / results.length) * 100).toFixed(1) +
              '% pass rate'
            : 'Not run · ' + results.length + ' deterministic checks'}{' '}
          · Isolated fixtures, separate from simulated payer events.
        </p>
        {s.role === 'Auditor' && <p>Read-only role. Switch to Coordinator to record a run.</p>}
        <button className="text" onClick={() => show(!expanded)}>
          {expanded ? 'Hide' : 'Show'} test results
        </button>
        {expanded && (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {['Check', 'Expected', 'Actual', 'Result', 'Timestamp'].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.name}>
                    <td>{r.name}</td>
                    <td>{r.expected}</td>
                    <td>{r.actual}</td>
                    <td>
                      <Badge value={r.status} />
                    </td>
                    <td>{r.time || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card name="Deployment verification">
        <p>
          {qa.time
            ? 'Local production preview · ' +
              qa.time +
              ' · ' +
              qa.routes.length +
              ' routes checked · ' +
              qa.features.join(', ') +
              ' · ' +
              qa.errors.length +
              ' browser errors · Mobile ' +
              (qa.mobile ? 'checked' : 'not verified')
            : 'Local browser checks · Not verified'}
        </p>
        <p>
          Public deployment · Not verified. <Link to="/features">Feature checklist</Link>
        </p>
      </Card>
      <Card name="Decision history" extra={<Export rows={events} />}>
        <div className="row">
          {keys.map((key, i) => (
            <select
              key={key}
              aria-label={key}
              value={filters[i]}
              onChange={(e) => set(filters.map((v, j) => (j === i ? e.target.value : v)))}
            >
              <option value="">All {['cases', 'actions', 'outcomes'][i]}</option>
              {[...new Set(s.audit.map((e) => e[key]))].sort().map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ))}
        </div>
        {!events.length && <p>No matching events.</p>}
        {events.map((e, i) => (
          <div className="event" key={i}>
            <div className="spread">
              <b>
                {e.caseId} · {e.action} · {e.actor}
              </b>
              <Badge value={e.outcome} />
            </div>
            <p>{e.outputSummary}</p>
            <small>Input · {e.inputSummary}</small>
            <small>
              {e.time} · {e.engineVersion} · {e.ruleIds.map((x) => x + ' v1.0').join(', ')}
            </small>
          </div>
        ))}
      </Card>
    </>
  )
}
