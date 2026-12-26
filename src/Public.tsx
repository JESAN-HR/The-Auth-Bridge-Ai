import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FileCheck2,
  ShieldCheck,
  ScanLine,
  Play,
  ClipboardCheck,
  UserRoundCheck,
  Activity,
  Layers3,
} from 'lucide-react'
import { Card, money, useStore } from './ui'
import { Preview } from './Dashboard'
import { Reset, cms } from './Admin'
import { revenue } from './model'
import qa from './qa.json'

export function Landing() {
  return (
    <>
      <div className="wash">
        <div className="wrap">
          <section className="hero">
            <div className="copy">
              <span className="eyebrow">
                <Activity size={17} />
                AI prior authorization copilot
              </span>
              <h1>
                Get prior <span>authorizations moving,</span> <em>not paperwork piling up.</em>
              </h1>
              <p>
                Turn clinical notes and plan rules into evidence-linked checklists and drafts, with
                your team in control.
              </p>
              <div className="row heroButtons">
                <Link to="/app" className="btn primary">
                  <Play size={17} fill="currentColor" />
                  Launch Demo
                </Link>
                <Link className="btn" to="/features">
                  <Layers3 size={18} />
                  Explore Features
                </Link>
              </div>
              <div className="trust">
                <ShieldCheck size={17} />
                Synthetic data only <i /> No login required
              </div>
            </div>
            <div className="art" aria-label="Illustration of a verified medical packet">
              <div className="ring" />
              <div className="ring outer" />
              <div className="dots" />
              <img src="/packet.png" alt="A medical checklist with a teal shield" />
              <div className="tag verified">
                <span>
                  <ShieldCheck />
                </span>
                <div>
                  <b>Eligibility verified</b>
                  <small>Active coverage</small>
                </div>
              </div>
              <div className="tag complete">
                <span>
                  <FileCheck2 />
                </span>
                <div>
                  <b>Evidence complete</b>
                  <small>4 of 4 requirements met</small>
                </div>
              </div>
            </div>
          </section>
          <Preview />
        </div>
      </div>
      <section id="workflow" className="wrap chunk">
        <div className="center">
          <span className="kicker">How it works</span>
          <h2>From imaging order to reviewed request</h2>
          <p>One workflow for outpatient imaging teams, with the source behind every check.</p>
        </div>
        <div className="three">
          {[
            [
              ScanLine,
              'Check eligibility',
              'Compare the service date with enrollment and identify whether the plan requires authorization.',
            ],
            [
              ClipboardCheck,
              'Find evidence gaps',
              'Trace each requirement to a document. Flag missing history or contradictory notes before drafting.',
            ],
            [
              UserRoundCheck,
              'Keep a human in control',
              'Review the packet, simulate submission and track deadlines, decisions and appeals.',
            ],
          ].map(([Icon, name, copy]) => (
            <div key={String(name)}>
              <Icon />
              <h3>{String(name)}</h3>
              <p>{String(copy)}</p>
            </div>
          ))}
        </div>
        <div className="center">
          <Link className="btn" to="/demo-user">
            Take the coordinator tour
          </Link>
        </div>
      </section>
      <div className="tint">
        <section id="pricing" className="wrap chunk">
          <span className="kicker">Pricing · Hypothetical projection</span>
          <h2>Built for clinics and imaging networks</h2>
          <div className="three">
            <div>
              <h3>Clinic</h3>
              <strong>$24,000 / year</strong>
              <p>For independent outpatient imaging teams.</p>
            </div>
            <div>
              <h3>Enterprise</h3>
              <strong>$120,000 / year</strong>
              <p>
                For distributed networks. Additional billable overages cost $2 each on either plan.
              </p>
            </div>
            <div>
              <h3>Projected time savings</h3>
              <strong>183.3 hours / month</strong>
              <p>
                500 cases at 22 minutes saved each could free $6,417 in monthly staff time before
                fees.
              </p>
              <Link to="/pitchdeck">Calculate projected ROI</Link>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
export const features = [
  [
    'Authorization Command Center',
    '/app',
    'search PA-002 and open case',
    'matching details, status and documentation gaps.',
  ],
  [
    'Eligibility Verification',
    '/app/eligibility',
    'select PA-003 and verify',
    'inactive coverage, reason and blocked submission.',
  ],
  [
    'Clinical Documentation Validation',
    '/app/documents',
    'select PA-002 and analyze',
    'missing treatment history, completeness and cited rule IDs.',
  ],
  [
    'Explainable Denial Risk',
    '/app/copilot',
    'select PA-002 and assess',
    'calculated score, category, factor breakdown and correction.',
  ],
  [
    'Authorization Packet and Approval',
    '/app/requests/PA-001',
    'run copilot, generate packet, switch to Clinical Reviewer, approve and simulate submission',
    'draft, approval event, acknowledgment and synthetic reference.',
  ],
  [
    'Payer Communication Simulator',
    '/app/payer',
    'run additional-information scenario',
    'labeled simulated response and timeline.',
  ],
  [
    'Denial Recovery',
    '/app/appeals',
    'select PA-005 and generate appeal',
    'denial reason and downloadable evidence-based draft.',
  ],
  [
    'Deadline Escalation',
    '/app/escalations',
    'select PA-004 and escalate',
    'deadline, supervisor event and updated activity.',
  ],
  [
    'Admin and Audit',
    '/admin',
    'change escalation threshold and save',
    'persisted setting, changed priority and timestamped /audit event.',
  ],
]
export function Features() {
  const { s, setRole } = useStore()
  return (
    <article className="wrap">
      <span className="kicker">Interactive demo</span>
      <h1>Feature guide</h1>
      <p>
        Use Coordinator for F1–F7, Supervisor for F8 and Admin for F9. Switch roles in the
        workspace. Reset to replay from the original fixtures.
      </p>
      <div className="row">
        <Reset sample />
        {s.role !== 'Coordinator' && (
          <button onClick={() => setRole('Coordinator')}>Use Coordinator</button>
        )}
        <Link to="/audit">Verification details</Link>
      </div>
      {features.map(([name, url, action, see], i) => (
        <Card
          key={name}
          name={'F' + (i + 1) + '. ' + name}
          extra={
            <small>
              {(qa.features as string[]).includes('F' + (i + 1))
                ? 'Verified locally'
                : 'Not verified'}{' '}
              · Public not verified
            </small>
          }
        >
          <p>
            Where:{' '}
            <Link
              to={url}
              onClick={() => setRole(i < 7 ? 'Coordinator' : i === 7 ? 'Supervisor' : 'Admin')}
            >
              {url}
            </Link>{' '}
            | Do: {action} | See: {see}
          </p>
          {i === 8 && <Link to="/audit">Open audit log</Link>}
        </Card>
      ))}
    </article>
  )
}
export function Tour({ admin = false }: { admin?: boolean }) {
  const { setRole } = useStore()
  const steps = admin
    ? [
        [
          '/admin',
          'Set clinic preferences',
          'Switch to Admin. Set the threshold to 48 hours and save.',
        ],
        [
          '/admin',
          'Review synthetic policies',
          'Select Evergreen Coverage Demo and find the PT exemption.',
        ],
        [
          '/audit',
          'Inspect and export',
          'Filter Save settings, export the event, then run the evaluation.',
        ],
      ]
    : [
        ['/app', 'Find an order', 'Search PA-001 in the command center and open the lumbar MRI.'],
        [
          '/app/eligibility?case=PA-001',
          'Verify the member',
          'Check enrollment for the service date and confirm the authorization requirement.',
        ],
        [
          '/app/documents',
          'Find the missing record',
          'Analyze PA-002 and add synthetic treatment history to see completeness change.',
        ],
        [
          '/app/requests/PA-001',
          'Prepare and approve',
          'Run Copilot on PA-001. Generate the packet, read the citations, switch to Clinical Reviewer, approve and simulate submission.',
        ],
        [
          '/app/payer?case=PA-001',
          'Monitor the response',
          'Return to Coordinator. Run a simulated scenario and review the timeline.',
        ],
        [
          '/app/appeals',
          'Recover a denial',
          'Generate a referenced appeal for PA-005. Reviewer approval is required before simulation.',
        ],
      ]
  return (
    <article className="wrap">
      <span className="kicker">Guided demo · Fictional data only</span>
      <h1>{admin ? 'Administrator' : 'Coordinator'} tour</h1>
      <p>Use the prepared examples. Never enter patient information.</p>
      <Link
        className="btn primary"
        to={steps[0][0]}
        onClick={() => setRole(admin ? 'Admin' : 'Coordinator')}
      >
        Start {admin ? 'admin' : 'coordinator'} demo
      </Link>
      {steps.map(([url, name, desc], i) => (
        <Card key={name} name={i + 1 + '. ' + name}>
          <p>{desc}</p>
          <Link to={url}>Open {name.toLowerCase()}</Link>
        </Card>
      ))}
      <Link to={admin ? '/demo-user' : '/demo-admin'}>
        Explore the {admin ? 'coordinator' : 'admin'} tour
      </Link>
    </article>
  )
}
const expansion = [
  [
    'New York to national networks',
    'Begin with independent NYC outpatient MRI and CT clinics. Expand into US specialty networks, hospitals and RCM teams with state and plan policy reviews and EHR integration.',
  ],
  [
    'Canada',
    'Plan for English and French, CAD, PIPEDA and provincial review, and Canadian hosting options.',
  ],
  [
    'United Kingdom',
    'Plan for English, GBP, private insurer workflows, UK GDPR and Data Protection Act review, and UK hosting.',
  ],
  [
    'Germany',
    'Plan for German, EUR, statutory and private pathways, GDPR and health-data review, and EU hosting.',
  ],
  [
    'Regional readiness',
    'Each market requires local legal review, localized policies and regional infrastructure before any rollout.',
  ],
]
const pages: Record<string, [string, string[][]]> = {
  data: [
    'Data guide',
    [
      [
        'Fictional sources',
        'The bundled fixture generator creates 18 patients, 6 providers, 4 plans, 24 requests and 30 documents. Dates are relative to the start of a session. No external chart, payer response or real patient is included.',
      ],
      [
        'Patient, provider and plan',
        'Patient stores id, fictionalName, memberId and planId. Provider stores id, name and specialty. Plan stores id, payer, coverageStart, coverageEnd, rules and deadlines. Patient and request both reference the plan.',
      ],
      [
        'Request and document',
        'Request links patientId, providerId and planId to procedureCode, diagnosisCode, serviceDate, urgency, status, evidenceIds, risk, timestamps, reference and validity dates. A document has id, caseId, type, text and source. Both caseId and evidenceIds must match.',
      ],
      [
        'Policy lineage',
        'Policy has id, planId, procedureCode, requirements, version and effectiveDate. The engine matches a plan and service to effective rules, quotes exact lines and derives completeness and risk. Edits require a new review.',
      ],
      [
        'Workflow history',
        'Communications carry caseId, type, body, time and a simulated flag. Approvals carry caseId, role, decision, reason and time. Audit records caseId, actor, action, ruleIds, input and output summaries, engineVersion, outcome and time.',
      ],
      [
        'Location and deletion',
        'Public synthetic fixtures ship with the static build. Mutable state lives in browser localStorage for up to 24 hours, checked on load and while active. Closed browsers may retain expired bytes until next use. Admin can reset samples or delete saved records. Downloaded copies remain on your device. Hosting region is unverified.',
      ],
    ],
  ],
  security: [
    'Security & responsible use',
    [
      [
        'Demo boundary',
        'Use fictional data only. No file upload, credentials, API keys, payer connections or model calls. Roles simulate duties. Anyone can switch roles or modify local data, including audit history. Browser storage is unencrypted by this app.',
      ],
      [
        'Review before action',
        'Coordinator drafts. Clinical Reviewer approves, returns or sets urgency. Supervisor escalates. Auditor reads. Admin configures and clears data. A changed record cancels approval. Every submission, response and appeal is simulated.',
      ],
      [
        'Evidence and uncertainty',
        'A deterministic parser recognizes a small synthetic vocabulary and ignores instructions inside notes. Conflicting evidence, invalid dates and unknown coverage hold the case. Test identity independence in Audit. Risk excludes demographics and is advisory.',
      ],
      [
        'Limits',
        'No diagnosis, treatment advice, medical necessity decision, coverage determination or payment promise. The demo makes no compliance or certification claim and must not process real PHI.',
      ],
      [
        'Production safeguards still required',
        'Server-enforced RBAC, SSO and MFA, tenant isolation, encryption in transit and at rest, scoped service credentials, BAAs where required, HIPAA-aligned controls, independent assessment, tamper-evident logs, incident response, backups and regional hosting. Secrets would stay server-side.',
      ],
    ],
  ],
  architecture: [
    'Architecture',
    [
      [
        'Current trust boundary',
        'React, TypeScript and React Router run entirely in one browser. Only synthetic records enter the deterministic engine. Local storage holds the workspace. Downloaded exports leave the application boundary under user control.',
      ],
      [
        'Retrieval and reasoning',
        'A compares member, plan and dates. B resolves versioned criteria, matches exact synthetic phrases and flags negation. C sums administrative factors. D drafts only from the selected case. Runtime schemas and reference checks retry once before holding invalid output for a person.',
      ],
      [
        'Human approval gate',
        'The Clinical Reviewer signs a specific draft. Changes clear sign-off. E checks the snapshot, blocks repeats and appends simulated communications. F references the denial and source records, computes the due date and returns the appeal for sign-off.',
      ],
      [
        'Future integration only',
        'Investigate FHIR R4 and Da Vinci CRD for discovery, DTR for documentation, PAS for submission, X12 270/271 for eligibility and applicable 278 transactions. No EHR or payer is connected.',
      ],
      [
        'Future scale',
        'Stateless APIs, tenant-isolated databases, encrypted object storage, asynchronous queues, idempotent adapters, versioned knowledge, rate limits, monitoring and tested backups would be needed for production.',
      ],
    ],
  ],
  presentation: [
    'AuthBridge AI overview',
    [
      [
        'Vision',
        'Give imaging coordinators one place to see what a plan requests, what the chart supports and who needs to review it.',
      ],
      [
        'Problem · hypothetical projection',
        'In an NYC clinic preparing 500 cases a month, fragmented portals and repeated data entry could mean 30 minutes per request and 25% documentation rework. Missing attachments delay follow-up.',
      ],
      [
        'Solution and workflow',
        'Start with the order. Verify enrollment and requirements, gather records, validate the checklist, draft and obtain human review. Simulate submission, then monitor approvals, requests for information, denials and appeals.',
      ],
      [
        'Evidence-first AI',
        'Deterministic checks cite each requirement and excerpt. The administrative score explains what changes it. Unknown policies trigger manual review. The copilot never makes clinical decisions.',
      ],
      [
        'Security',
        'Synthetic-only local state expires in 24 hours. Approval gates and a visible audit log demonstrate oversight. Real use requires secure server infrastructure, privacy agreements and independent review.',
      ],
      [
        'Business · hypothetical projection',
        'Sell to clinic owners, RCM directors and health systems. Target 8 minutes per case, 10% rework and 95% completeness. Saving 22 minutes per case would free 183.3 hours a month, worth $6,417 at $35/hour before fees. Validate with a pilot.',
      ],
      ...expansion,
    ],
  ],
  launch: [
    'Launch kit',
    [
      [
        'Launch post',
        'A missing treatment-history attachment can send an MRI request back to the start. Try AuthBridge AI with a fictional imaging case. See which evidence is missing, open the source, and review a draft before a simulated submission. We’re inviting NYC imaging coordinators to test the workflow and tell us what we missed. Please share no patient data.',
      ],
      [
        'Outreach draft · unsent',
        'Subject — Can we walk through an imaging authorization together?\n\nHello,\nHow does your team find missing documentation before a request reaches the payer? We’re testing an evidence-linked checklist for NYC imaging clinics. Could we spend 20 minutes on a fictional lumbar MRI case and compare it with your current process? No patient data or system access is needed.\n\nThe AuthBridge AI team',
      ],
      [
        'Pilot proposal',
        'Run a proposed four-week sandbox exercise with a coordinator, clinical reviewer and operations lead. Time a baseline set of synthetic cases, repeat with the copilot and compare preparation minutes, documentation rework, completeness and review steps. Review errors weekly. Stop on any privacy concern. Decide together whether further validation is warranted.',
      ],
      [
        'First 100 · hypothetical projection',
        '1–10 founder-led discovery and pilots. 11–30 specialty networks. 31–60 RCM partners. 61–100 referrals, webinars and repeatable sales. These are targets, with no customers or partnerships claimed.',
      ],
      [
        'Channel plan',
        'Start with founder outreach and LinkedIn workflow demonstrations. Present synthetic walkthroughs at RCM conferences and specialty associations. Seek feedback in interoperability communities. Pursue EHR marketplaces only after approval.',
      ],
    ],
  ],
}
export function Info({ page }: { page: string }) {
  const [name, sections] = pages[page]
  return (
    <article className="wrap">
      <span className="kicker">AuthBridge AI</span>
      <h1>{name}</h1>
      {page === 'architecture' && (
        <div className="diagram">
          {[
            'Case + plan',
            'A · Eligibility',
            'B · Evidence',
            'C · Risk',
            'D · Draft',
            'Human approval',
            'E · Simulator',
            'F · Appeal ↺ review',
          ].map((x) => (
            <b key={x}>{x}</b>
          ))}
        </div>
      )}
      {sections.map(([heading, body]) => (
        <Card name={heading} key={heading}>
          <p className="pre">{body}</p>
        </Card>
      ))}
      {page === 'launch' && (
        <Card name="Onboarding checklist">
          {[
            'Confirm synthetic-only scope and roles',
            'Reset samples and inspect plan settings',
            'Run the coordinator tour',
            'Review a packet and simulate a decision',
            'Export audit results and delete local changes',
          ].map((x) => (
            <label className="row" key={x}>
              <input type="checkbox" />
              {x}
            </label>
          ))}
        </Card>
      )}
      {page === 'architecture' && (
        <div className="row">
          <a href={cms}>CMS-0057-F fact sheet</a>
          <a href="https://www.hl7.org/fhir/us/davinci-pas/">HL7 Da Vinci PAS</a>
        </div>
      )}
      <div className="row">
        <Link className="btn primary" to="/app">
          Launch Demo
        </Link>
        <Link to="/pitchdeck">Business projections</Link>
      </div>
    </article>
  )
}
export function Pitch() {
  const [values, set] = useState([1500, 400, 8000000, 500, 30, 8, 35])
  const [c, e, o, v, b, a, w] = values,
    model = revenue(c, e, o),
    hours = (v * (b - a)) / 60
  const years = [
    [20, 2, 50000],
    [100, 15, 400000],
    [350, 70, 1500000],
    [800, 200, 4000000],
    [1500, 400, 8000000],
  ]
  return (
    <article className="wrap">
      <span className="kicker">Hypothetical projection · All figures</span>
      <h1>From local clinics to specialty networks</h1>
      <p>Aggressive assumptions for planning only. No traction or realized savings claimed.</p>
      <Card name="Annualized run-rate · Projection">
        {years.map(([n, m, t], i) => {
          const sales = revenue(n, m, t).sales
          return (
            <div className="bar" key={i}>
              <div className="spread">
                <b>
                  Y{i + 1} · {money(sales)}
                </b>
                <small>
                  {n} clinics · {m} enterprises · {t.toLocaleString()} billable overages
                </small>
              </div>
              <progress value={sales} max={100000000} />
              <small>
                {money(n * 24000)} + {money(m * 120000)} + {money(t * 2)}
              </small>
            </div>
          )
        })}
      </Card>
      <div className="two">
        {['Revenue model', 'Clinic ROI'].map((name, i) => (
          <Card key={name} name={name + ' · Projection'}>
            {[
              'Clinics · $24k/year',
              'Enterprise · $120k/year',
              'Billable overages · $2 each',
              'Monthly cases',
              'Minutes before',
              'Minutes after',
              'Staff cost per hour ($)',
            ].map(
              (label, j) =>
                Number(j >= 3) === i && (
                  <label key={label}>
                    {label}
                    <input
                      type="number"
                      min="0"
                      max="1000000000"
                      value={values[j]}
                      onChange={(ev) =>
                        set(
                          values.map((n, k) =>
                            k === j ? Math.min(1e9, Math.max(0, Math.floor(+ev.target.value))) : n,
                          ),
                        )
                      }
                    />
                  </label>
                ),
            )}
            {i === 0 ? (
              <>
                <h3>{money(model.sales)} annualized</h3>
                <small>
                  Costs · {money(c * 6000)} clinics + {money(e * 36000)} enterprise +{' '}
                  {money(o * 0.55)} overages
                </small>
                <p>
                  {money(model.cost)} cost · {money(model.profit)} gross profit ·{' '}
                  {model.margin.toFixed(1)}% margin before operating expenses.
                </p>
                <small>
                  $6k per clinic + $36k per enterprise + $0.55 per billable overage. Included usage
                  excluded.
                </small>
              </>
            ) : (
              <>
                <h3>{hours.toFixed(1)} hours / month</h3>
                <p>
                  {money(hours * w)} staff time per month before fees.{' '}
                  {money(hours * w * 12 - 24000)} net annually after clinic subscription, excluding
                  overages. {((hours * w * 12 - 24000) / 240).toFixed(1)}% projected ROI.
                </p>
              </>
            )}
          </Card>
        ))}
      </div>
      <Card name="What a buyer can evaluate">
        <p>
          Clinic owners, RCM directors and health systems can trace missing records to plan
          criteria, compare corrected drafts and inspect reviewer actions in one queue. Pilot
          targets are 25% to 10% rework and 95% completeness.
        </p>
        <Link to="/presentation">See the expansion strategy</Link>
      </Card>
    </article>
  )
}
