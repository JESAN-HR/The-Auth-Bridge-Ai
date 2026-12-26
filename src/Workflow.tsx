import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Copy, Download, Bot } from 'lucide-react'
import {
  Case,
  person,
  doctor,
  planOf,
  policyOf,
  docsOf,
  service,
  priority,
  due,
  expired,
  scenarios,
  version,
  Role,
  attention,
} from './model'
import { inspect } from './engine'
import { Action, can, editable, permissions } from './actions'
import { Badge, Card, CasePicker, download, Events, Heading, path, stamp, useStore } from './ui'

export const tools = {
  eligibility: ['Eligibility Verification', 'PA-003', 'Verify'],
  documents: ['Clinical Documentation Validation', 'PA-002', 'Analyze'],
  copilot: ['Explainable Denial Risk', 'PA-002', 'Assess'],
  payer: ['Payer Communication Simulator', 'PA-010', 'Run scenario'],
  appeals: ['Denial Recovery', 'PA-005', 'Generate appeal'],
  escalations: ['Deadline Escalation', 'PA-004', 'Escalate'],
  detail: ['Case workspace', 'PA-001', 'Run Copilot'],
} as const
type Mode = keyof typeof tools
function Control({
  cmd,
  r,
  value,
  label,
  confirm = false,
}: {
  cmd: Action
  r: Case
  value?: unknown
  label?: string
  confirm?: boolean
}) {
  const { s, run, setRole } = useStore()
  const role = (Object.keys(permissions) as Role[]).find((x) => can(x, cmd))!
  return can(s.role, cmd) ? (
    <button
      className={
        ['Return', 'Change service', 'Set urgency', 'Request escalation'].includes(cmd)
          ? ''
          : 'primary'
      }
      onClick={() => {
        if (!confirm || window.confirm('Confirm ' + cmd.toLowerCase() + ' for ' + r.id + '?'))
          run(cmd, r.id, value)
      }}
    >
      {cmd === 'Run Copilot' && <Bot size={18} />}
      {label || cmd}
    </button>
  ) : (
    <button onClick={() => setRole(role)}>Switch to {role}</button>
  )
}
function Overview({ r }: { r: Case }) {
  const { s } = useStore(),
    p = person(r),
    provider = doctor(r),
    plan = planOf(s, r)
  const [when, set] = useState(r.serviceDate)
  return (
    <Card name={r.id + ' · ' + p.fictionalName} extra={<Badge value={r.status} />}>
      <div className="facts">
        {[
          ['Member / plan', p.memberId + ' · ' + plan.id],
          ['Payer', plan.payer],
          ['Provider', provider.name + ' · ' + provider.specialty],
          ['CPT/HCPCS', r.procedureCode + ' · ' + service(r.procedureCode).name],
          ['ICD-10-CM', r.diagnosisCode],
          ['Service date', r.serviceDate],
          ['Human urgency', r.urgency],
          ['Reference', r.reference || r.priorRef || 'Unassigned'],
          ['Authorization validity', r.validUntil ? r.validFrom + ' – ' + r.validUntil : 'None'],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            {v}
          </div>
        ))}
      </div>
      {expired(r) && (
        <div className="notice warn">
          Approval expired or outside validity. <Control cmd="Renew" r={r} />
        </div>
      )}
      {editable(r) && (
        <details>
          <summary>Service date & urgency</summary>
          <p>
            Changes clear approval. Only a Clinical Reviewer can designate urgency under
            DEMO-URG-06.
          </p>
          <div className="row">
            {s.role === 'Coordinator' && (
              <>
                <input
                  aria-label="Correct service date"
                  type="date"
                  value={when}
                  onChange={(e) => set(e.target.value)}
                />
                <Control cmd="Change service" r={r} value={when} />
              </>
            )}
            <Control
              cmd="Set urgency"
              r={r}
              value={r.urgency === 'Urgent' ? 'Standard' : 'Urgent'}
              label={'Set ' + (r.urgency === 'Urgent' ? 'standard' : 'urgent')}
            />
          </div>
        </details>
      )}
    </Card>
  )
}
function Eligibility({ r }: { r: Case }) {
  const { s } = useStore(),
    a = inspect(s, r),
    p = planOf(s, r)
  return (
    <Card name="Eligibility" extra={<Badge value={a.coverage} />}>
      <p>{a.reason}</p>
      <b>Authorization required · {a.authorization}</b>
      <p>
        {p.coverageStart} – {p.coverageEnd} · DEMO-ELG-05 v1.0
      </p>
      <div className={'notice ' + (a.coverage !== 'ACTIVE' ? 'bad' : 'blue')}>
        {a.coverage !== 'ACTIVE'
          ? 'Submission blocked. Verify coverage with the plan.'
          : a.authorization === 'NO'
            ? 'No submission required. Record the exemption by verifying.'
            : a.authorization === 'UNKNOWN'
              ? 'Policy unknown. Hold for manual review.'
              : r.verified
                ? 'Coverage verified in this simulation.'
                : 'Verify eligibility before review.'}
      </div>
      <p>
        Eligibility checks enrollment. Authorization is a separate plan review. Neither guarantees
        payment.
      </p>
    </Card>
  )
}
function Evidence({ r }: { r: Case }) {
  const { s, run } = useStore(),
    a = inspect(s, r),
    p = policyOf(r)
  return (
    <Card
      name="Documentation checklist"
      extra={<b>{a.completeness === null ? 'N/A' : a.completeness + '% complete'}</b>}
    >
      {a.completeness !== null && <progress value={a.completeness} max={100} />}
      <p>
        {a.checks.length > 0 &&
          a.checks.filter((x) => x.status === 'Met').length +
            ' of ' +
            a.checks.length +
            ' mandatory items met · '}
        {p
          ? p.id + ' v' + p.version + ' · Synthetic · Effective ' + p.effectiveDate
          : 'Unknown policy. No evidence determination.'}
      </p>
      {a.authorization === 'NO' && <p>Exempt under this plan. No checklist applicable.</p>}
      {a.checks.map((c) => (
        <div className="event" key={c.name}>
          <div className="spread">
            <b>{c.name}</b>
            <Badge value={c.status} />
          </div>
          {c.sources.map((e, i) => (
            <p key={i}>
              <small>{e.id}</small> “{e.text}”
            </p>
          ))}
          {s.role === 'Coordinator' && editable(r) && (
            <button
              className="text"
              onClick={() => run('Edit evidence', r.id, { key: c.name, add: c.status !== 'Met' })}
            >
              {c.status === 'Met'
                ? 'Remove evidence'
                : c.status === 'Missing'
                  ? 'Add synthetic evidence'
                  : 'Reconcile with synthetic correction'}
            </button>
          )}
        </div>
      ))}
      <details>
        <summary>View source documents ({docsOf(s, r).length})</summary>
        {docsOf(s, r).map((d) => (
          <div className="event" key={d.id}>
            <b>
              {d.id} · {d.type}
            </b>
            <small>{d.source}</small>
            <p className="pre">{d.text || 'Removed during correction.'}</p>
          </div>
        ))}
      </details>
    </Card>
  )
}
function Risk({ r }: { r: Case }) {
  const { s } = useStore(),
    a = inspect(s, r)
  return (
    <Card name="Administrative risk" extra={<Badge value={a.category} />}>
      <strong className="big">
        {a.score}
        <small> / 100</small>
      </strong>
      {a.factors.map((f) => (
        <div className="event" key={f.name}>
          <div className="spread">
            <span>{f.name}</span>
            <b>+{f.points}</b>
          </div>
          {f.points > 0 && <small>{f.fix}</small>}
        </div>
      ))}
      <p>
        Low 0–24 · Medium 25–59 · High 60–100. Advisory score capped at 100. It does not estimate a
        denial probability or use demographics.
      </p>
    </Card>
  )
}
function Review({ r }: { r: Case }) {
  const { s, say } = useStore(),
    a = inspect(s, r)
  const [reason, set] = useState('Recheck the order copy')
  const draft = (r.signed ? 'HUMAN APPROVED' : 'DRAFT') + '\n' + r.packet
  return (
    <Card
      name={r.appeal ? 'Appeal draft' : 'Authorization packet'}
      extra={r.signed ? <Badge value="Human approved" /> : undefined}
    >
      {!r.packet && <p>{a.nextAction}</p>}
      {r.packet && (
        <>
          <pre>{draft}</pre>
          <div className="row">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(draft)
                  say('Draft copied.')
                } catch {
                  say('Clipboard unavailable. Select the text to copy.')
                }
              }}
            >
              <Copy size={16} />
              Copy
            </button>
            <button onClick={() => download(r.id + '.txt', draft)}>
              <Download size={16} />
              Download text
            </button>
            <button
              onClick={() =>
                download(
                  r.id + '.json',
                  JSON.stringify(
                    { caseId: r.id, draft, ruleIds: a.ruleIds, reference: r.reference },
                    null,
                    2,
                  ),
                )
              }
            >
              Download JSON
            </button>
          </div>
        </>
      )}
      <div className="row actions">
        {!r.packet &&
          editable(r) &&
          a.authorization === 'YES' &&
          (r.ran && !a.blockers.length ? (
            <Control r={r} cmd="Generate packet" />
          ) : (
            <Control r={r} cmd="Run Copilot" />
          ))}
        {r.packet && editable(r) && !r.signed && (
          <Control cmd="Approve" r={r} label={r.appeal ? 'Approve appeal' : 'Approve'} />
        )}
        {r.packet && editable(r) && s.role === 'Clinical Reviewer' && (
          <>
            <select
              aria-label="Reason for return"
              value={reason}
              onChange={(e) => set(e.target.value)}
            >
              <option>Recheck the order copy</option>
              <option>Confirm supporting records</option>
            </select>
            <Control r={r} cmd="Return" value={reason} />
          </>
        )}
        {r.status === 'HUMAN_APPROVED' && (
          <Control
            cmd="Simulate submission"
            r={r}
            label={r.failed ? 'Retry submission' : 'Simulate submission'}
          />
        )}
        {r.reference && (
          <Link className="btn" to={'/app/payer?case=' + r.id}>
            Monitor payer
          </Link>
        )}
      </div>
      {s.approvals
        .filter((e) => e.caseId === r.id)
        .map((e, i) => (
          <div className="event" key={i}>
            {e.role} · {e.decision}
            <small>
              {stamp(e.time)} · {e.reason}
            </small>
          </div>
        ))}
    </Card>
  )
}
function Timeline({ r }: { r: Case }) {
  const { s } = useStore()
  const events = s.communications.filter((c) => c.caseId === r.id).reverse()
  return (
    <Card name="Payer timeline">
      <p>Simulation only. Nothing is sent to an insurer.</p>
      {events.map((e, i) => (
        <div className="event" key={i}>
          <b>{e.body}</b>
          <small>{stamp(e.time)}</small>
        </div>
      ))}
      {!events.length && <p>No payer events yet.</p>}
      {r.status === 'INFORMATION_REQUESTED' && (
        <Control r={r} cmd="Respond" label="Prepare corrected response" />
      )}
      {r.status === 'DENIED' && <Link to={'/app/appeals?case=' + r.id}>Start denial recovery</Link>}
    </Card>
  )
}
function Deadline({ r }: { r: Case }) {
  const { s } = useStore()
  return (
    <Card name="Deadline" extra={<Badge value={priority(s, r)} />}>
      <strong>{stamp(due(s, r))}</strong>
      <p>
        {r.status === 'DENIED' || r.status === 'APPEAL_DRAFT'
          ? 'Appeal window'
          : r.submitted
            ? 'Payer response window'
            : 'Internal preparation target'}{' '}
        · {s.threshold}h escalation threshold
      </p>
      {r.escalated ? (
        <div className="notice good">Supervisor escalation · {stamp(r.escalated)}</div>
      ) : (
        <div className="row">
          {s.role === 'Coordinator' && <Control cmd="Request escalation" r={r} confirm />}
          <Control cmd="Escalate" r={r} confirm />
        </div>
      )}
    </Card>
  )
}
export function Workflow({ mode }: { mode: Mode }) {
  const { s } = useStore(),
    params = useParams(),
    [search, set] = useSearchParams(),
    [scenario, choose] = useState<string>(scenarios[0])
  const [name, initial, cmd] = tools[mode],
    id = params.id || search.get('case') || initial,
    r = s.requests.find((x) => x.id === id)
  if (!r)
    return (
      <Card name="Case not found">
        <Link to="/app">Return to queue</Link>
      </Card>
    )
  const a = inspect(s, r),
    detail = mode === 'detail',
    editableCase = editable(r),
    caseLink = path(r)
  const latest = s.audit.find((e) => e.caseId === r.id)
  const current = latest?.action === cmd ? latest : undefined
  return (
    <div className="stack" key={id}>
      <Link to="/app">Command Center</Link>
      <Heading
        name={detail ? r.id + ' · ' + service(r.procedureCode).name : name}
        sub="Deterministic copilot · Synthetic plan rules v1.0"
      >
        {!detail && <CasePicker r={r} change={(id) => set({ case: id })} />}
        {mode === 'payer' && (
          <select aria-label="Scenario" value={scenario} onChange={(e) => choose(e.target.value)}>
            {scenarios.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        )}
        {mode !== 'escalations' &&
          (mode !== 'appeals' || r.status === 'DENIED') &&
          (!detail || (editableCase && !r.signed)) && <Control cmd={cmd} r={r} value={scenario} />}
      </Heading>
      {!detail && <Link to={caseLink}>Open {r.id} workspace</Link>}
      {current && (
        <div role="status" className="notice blue">
          {current.action} · {current.outputSummary} · {stamp(current.time)}
        </div>
      )}
      {mode === 'appeals' && (
        <Card name="Denial reason">
          <p>{r.denial || 'No documented denial. Select a denied request such as PA-005.'}</p>
          {r.denial && (
            <>
              <p>
                DEMO-APL-08 v1.0 · Reference the existing records and address the missing
                attachment. Clinical Reviewer sign-off required.
              </p>
              <b>Due {stamp(due(s, r))}</b>
            </>
          )}
        </Card>
      )}
      {mode === 'payer' && <Timeline r={r} />}
      {mode === 'escalations' && (
        <>
          <Deadline r={r} />
          <Card name="Cases needing attention">
            {s.requests
              .filter((x) => attention(s, x))
              .map((x) => (
                <div className="line" key={x.id}>
                  <button className="text" onClick={() => set({ case: x.id })}>
                    {x.id}
                  </button>
                  {stamp(due(s, x))}
                  <Badge value={priority(s, x)} />
                </div>
              ))}
          </Card>
        </>
      )}
      {(detail || mode === 'copilot') && (
        <Card
          name="Copilot review"
          extra={
            <span
              className={
                'badge ' +
                (a.category === 'High' ? 'bad' : a.category === 'Medium' ? 'warn' : 'good')
              }
            >
              {a.category} risk
            </span>
          }
        >
          <div className="steps">
            {[
              a.coverage,
              policyOf(r)?.id || 'Unknown policy',
              a.completeness === null ? 'N/A' : a.completeness + '% complete',
              a.score + ' / 100',
              r.packet ? 'Generated' : 'Not drafted',
              r.signed ? 'Signed off' : 'Required',
              r.reference || 'Not sent',
            ].map((v, i) => (
              <div key={i}>
                <small>
                  {
                    [
                      'Eligibility',
                      'Policy',
                      'Evidence',
                      'Risk',
                      'Draft',
                      'Human review',
                      'Simulation',
                    ][i]
                  }
                </small>
                <b>{v}</b>
              </div>
            ))}
          </div>
          <div className={'notice ' + (a.blockers.length ? 'warn' : 'good')}>
            {a.blockers.length
              ? 'Blocked · ' + a.blockers.join(' · ')
              : r.status === 'DENIED'
                ? r.denial
                : r.status === 'INFORMATION_REQUESTED'
                  ? 'Prepare an updated response.'
                  : a.nextAction}
          </div>
          <div className="row actions">
            {r.status === 'READY_FOR_REVIEW' && !r.packet && (
              <Control r={r} cmd="Generate packet" />
            )}
            {r.packet && (
              <a className="btn" href="#packet">
                View {r.appeal ? 'appeal' : 'packet'}
              </a>
            )}
            {mode === 'copilot' && <Link to={caseLink}>Continue in workspace</Link>}
          </div>
          <small>{a.ruleIds.map((k) => k + ' v' + version).join(' · ')}</small>
        </Card>
      )}
      {mode === 'appeals' && r.appeal && <Review r={r} />}
      {detail && r.packet && (
        <div id="packet">
          <Review r={r} />
        </div>
      )}
      {detail && r.reference && <Timeline r={r} />}
      <div className="two">
        <div className="stack">
          {mode === 'eligibility' && <Eligibility r={r} />}
          {mode === 'copilot' && <Risk r={r} />}
          {['documents', 'appeals', 'detail'].includes(mode) && <Evidence r={r} />}
          <Overview r={r} />
          {detail && !r.reference && <Timeline r={r} />}
        </div>
        <div className="stack">
          {['detail', 'documents'].includes(mode) && <Eligibility r={r} />}
          {mode === 'copilot' && <Evidence r={r} />}
          {detail && <Risk r={r} />}
          {mode !== 'escalations' && <Deadline r={r} />}
          <Events id={id} />
        </div>
      </div>
    </div>
  )
}
