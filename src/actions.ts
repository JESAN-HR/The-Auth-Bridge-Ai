import { z } from 'zod'
import {
  Case,
  State,
  Role,
  roles,
  iso,
  validDate,
  date,
  day,
  person,
  doctor,
  service,
  services,
  settings,
  communication,
  scenarios,
  eventSchema,
  engine,
  rules,
  samples,
  expired,
  stateSchema,
} from './model'
import { inspect, packet, duplicateOf, bounded, matches } from './engine'
import { seed } from './fixtures'

export const permissions = {
  Coordinator: [
    'Verify',
    'Analyze',
    'Assess',
    'Run Copilot',
    'Generate packet',
    'Edit evidence',
    'Change service',
    'Generate appeal',
    'Simulate submission',
    'Run scenario',
    'Create request',
    'Record exemption',
    'Respond',
    'Renew',
    'Request escalation',
  ],
  'Clinical Reviewer': ['Approve', 'Return', 'Set urgency', 'Simulate submission'],
  Admin: ['Save settings', 'Reset', 'Delete'],
  Supervisor: ['Escalate'],
  Auditor: [],
} as const
export type Action = (typeof permissions)[Role][number]
export const can = (role: Role, cmd: Action) =>
  (permissions[role] as readonly string[]).includes(cmd)
export type Outcome = { state: State; message: string; ok: boolean; id?: string }
export function log(
  s: State,
  caseId: string,
  action: string,
  inputSummary: string,
  outputSummary: string,
  ruleIds: string[] = [],
  outcome: State['audit'][number]['outcome'] = 'Success',
) {
  s.audit.unshift(
    eventSchema.parse({
      caseId,
      actor: s.role,
      action,
      inputSummary,
      outputSummary,
      engineVersion: engine,
      ruleIds,
      outcome,
      time: iso(),
    }),
  )
}
export function switchRole(s: State, role: Role) {
  const next = structuredClone(s)
  next.role = z.enum(roles).parse(role)
  log(next, 'System', 'Demo role selected', s.role, role)
  return next
}
function check(value: unknown, error: string): asserts value {
  if (!value) throw Error(error)
}
export const editable = (r: Case) =>
  ['DRAFT', 'NEEDS_INFORMATION', 'READY_FOR_REVIEW', 'HUMAN_APPROVED', 'APPEAL_DRAFT'].includes(
    r.status,
  )
function invalidate(r: Case) {
  r.packet = r.signed = undefined
  r.ran = r.verified = r.failed = false
  r.status = r.appeal ? 'DENIED' : 'DRAFT'
  if (r.appeal) {
    r.reference = r.priorRef
    r.appeal = false
  }
}
export function act(current: State, cmd: Action, id = 'System', value?: unknown): Outcome {
  let s = structuredClone(current),
    ids: string[] = [],
    input = id
  const now = iso()
  try {
    check(can(s.role, cmd), 'Switch to an authorized demo role.')
    check(s.expires > Date.now(), 'Session expired. Reload the demo.')
    function done(message: string, failed = false) {
      log(s, id, cmd, input, message, ids, failed ? 'Failed' : 'Success')
      return { state: s, message, ok: !failed, id }
    }
    if (cmd === 'Reset' || cmd === 'Delete') {
      s = seed()
      if (cmd === 'Reset') s.role = 'Admin'
      return done(
        cmd === 'Reset' ? 'Sample data restored.' : 'Local records deleted. Fresh demo in memory.',
      )
    }
    if (cmd === 'Save settings') {
      const data = settings.parse(value)
      data.plans.forEach((p, i) => check(p.id === s.plans[i].id, 'Unknown plan.'))
      input = s.organization + ' · ' + s.threshold + 'h'
      s.organization = data.organization
      s.threshold = data.threshold
      s.plans.forEach((p, i) => {
        if (p.deadlines.appeal !== data.plans[i].deadlines.appeal) {
          s.requests.filter((r) => r.planId === p.id && r.appeal && editable(r)).forEach(invalidate)
        }
        p.deadlines = data.plans[i].deadlines
      })
      ids = rules.slice(4)
      return done(
        'Settings saved · ' +
          s.organization +
          ' · ' +
          s.threshold +
          'h · ' +
          s.plans.map((p) => p.id + ' ' + Object.values(p.deadlines).join('/')).join(', '),
      )
    }
    if (cmd === 'Create request') {
      const fields = z
        .object({
          patientId: z.string().max(10),
          providerId: z.string().max(10),
          procedureCode: z.enum(services.map((x) => x.code) as [string, ...string[]]),
          diagnosisCode: z.string().regex(/^[A-Z][0-9][A-Z0-9](\.[A-Z0-9]{1,4})?$/),
          serviceDate: z.iso.date(),
          consent: z.literal(true),
        })
        .parse(value)
      id = 'PA-' + String(s.requests.length + 1).padStart(3, '0')
      const r: Case = {
        ...fields,
        id,
        planId: '',
        status: 'DRAFT',
        urgency: 'Standard',
        created: now,
        updated: now,
        risk: 0,
        evidenceIds: [],
      }
      check(
        person(r) && doctor(r) && r.serviceDate >= date(),
        'Select a patient, provider and valid future service date.',
      )
      r.planId = person(r).planId
      check(!duplicateOf(s, r), 'Duplicate request. Open the original case.')
      s.requests.push(r)
      const a = inspect(s, r)
      ids = a.ruleIds
      r.risk = a.score
      return done('Created ' + id + ' · Add synthetic records.')
    }
    const r = s.requests.find((x) => x.id === id)
    check(r, 'Unknown case.')
    const a = inspect(s, r)
    ids = a.ruleIds
    input = [id, r.planId, r.procedureCode, r.serviceDate, r.status, r.evidenceIds.join(', ')].join(
      ' · ',
    )
    r.updated = now
    const ready = a.authorization === 'YES' && !a.blockers.length
    const safe = ready && r.verified && r.ran
    function communicate(type: State['communications'][number]['type'], body: string) {
      s.communications.push(
        bounded(() =>
          communication.parse({
            caseId: id,
            type,
            body: 'Simulated · ' + body,
            time: now,
            simulated: true,
          }),
        ),
      )
    }
    if (cmd === 'Request escalation' || cmd === 'Escalate') {
      check(!r.escalated, 'Already escalated.')
      if (cmd === 'Escalate') r.escalated = now
      return done(
        cmd === 'Escalate'
          ? 'Supervisor escalation recorded · ' + r.status
          : 'Supervisor review requested · ' + r.status,
      )
    }
    if (cmd === 'Renew') {
      check(r.status === 'APPROVED' && expired(r), 'Only expired approvals can be renewed.')
      r.validFrom = r.validUntil = r.submitted = undefined
      r.priorRef = r.reference
      r.reference = undefined
      r.created = now
      r.appeal = false
      r.deniedAt = undefined
      invalidate(r)
      return done('Renewal opened for a fresh review.')
    }
    if (cmd === 'Respond') {
      check(r.status === 'INFORMATION_REQUESTED', 'No open information request.')
      r.responding = true
      r.priorRef = r.reference
      r.reference = undefined
      invalidate(r)
      return done('Prepare a corrected response for ' + r.priorRef + '.')
    }
    if (cmd === 'Run scenario') {
      check(
        r.reference && ['SUBMITTED', 'PENDING', 'INFORMATION_REQUESTED'].includes(r.status),
        'Select a submitted request.',
      )
      const scenario = z.enum(scenarios).parse(value)
      const message = {
        'Additional information':
          'Additional information requested — attach a complete order copy.',
        Pending: 'Awaiting payer review.',
        Approval: 'Approved for the recorded service window.',
        Denial: 'Missing information — a complete order copy was not received.',
        'Connection failure': 'Connection failed. Status unchanged. Retry when ready.',
      }[scenario]
      communicate(scenario, message + ' · ' + r.reference)
      if (scenario === 'Approval') {
        r.status = 'APPROVED'
        r.validFrom = r.serviceDate
        r.validUntil = date(Date.parse(r.serviceDate) + 30 * day)
      }
      if (scenario === 'Denial') {
        r.status = 'DENIED'
        r.denial = message
        r.deniedAt = now
        r.appeal = false
      }
      if (scenario === 'Pending') r.status = 'PENDING'
      if (scenario === 'Additional information') r.status = 'INFORMATION_REQUESTED'
      return done('Simulated · ' + message, scenario === 'Connection failure')
    }
    if (cmd === 'Verify' || cmd === 'Run Copilot' || cmd === 'Analyze' || cmd === 'Assess') {
      if (editable(r) && !r.signed) {
        if (cmd === 'Verify' || cmd === 'Run Copilot') r.verified = a.coverage === 'ACTIVE'
        if (cmd === 'Run Copilot') r.ran = true
        if (!r.appeal)
          r.status =
            a.authorization === 'NO' && r.verified && !a.blockers.length
              ? 'NO_AUTH_REQUIRED'
              : !ready
                ? 'NEEDS_INFORMATION'
                : r.ran && r.verified
                  ? 'READY_FOR_REVIEW'
                  : 'DRAFT'
      }
      const summary = [
        a.coverage,
        'Authorization ' + a.authorization,
        a.completeness === null ? 'Abstain' : a.completeness + '% complete',
        a.category + ' risk ' + a.score,
        a.nextAction,
      ]
      if (cmd === 'Run Copilot')
        ['Eligibility', 'Policy', 'Evidence', 'Risk'].forEach((step, i) =>
          log(s, id, step, input, summary[i], ids, a.blockers.length ? 'Review' : 'Success'),
        )
      return done(summary.join(' · '))
    }
    if (cmd === 'Generate appeal') {
      check(r.status === 'DENIED' && r.denial && r.reference, 'A documented denial is required.')
      check(a.coverage === 'ACTIVE' && a.authorization === 'YES', 'Verify the coverage and policy.')
      r.priorRef = r.reference
      r.reference = undefined
      r.signed = undefined
      r.verified = r.ran = r.appeal = true
      r.status = 'APPEAL_DRAFT'
      r.packet = packet(s, r, true)
      return done('Appeal drafted from the denial and cited evidence. Reviewer approval required.')
    }
    check(editable(r), 'Case is locked. Use the appropriate follow-up pathway.')
    if (cmd === 'Edit evidence' || cmd === 'Change service' || cmd === 'Set urgency') {
      if (cmd === 'Edit evidence') {
        const { key, add } = z.object({ key: z.string(), add: z.boolean() }).parse(value)
        check(service(r.procedureCode).needs.includes(key), 'Unknown requirement.')
        const docId = 'DOC-' + String(s.documents.length + 1).padStart(3, '0')
        const relevant = (l: string) => matches(l, key) !== null
        s.documents
          .filter((d) => d.caseId === r.id)
          .forEach((d) => {
            d.text = d.text
              .split(/\n|(?<=\.)\s+/)
              .filter((l) => !relevant(l))
              .join('\n')
          })
        if (add) {
          s.documents.push({
            id: docId,
            caseId: id,
            type: 'Addendum',
            source: 'Synthetic correction',
            text: key + ': ' + samples[key],
          })
          r.evidenceIds.push(docId)
        }
        input += ' · ' + key + ' · ' + (add ? 'include' : 'remove')
      } else if (cmd === 'Change service') {
        check(typeof value === 'string' && validDate(value), 'Invalid service date.')
        check(
          !s.requests.some(
            (x) =>
              x.id !== r.id &&
              x.patientId === r.patientId &&
              x.procedureCode === r.procedureCode &&
              x.serviceDate === value,
          ),
          'Duplicate request.',
        )
        r.serviceDate = value
        s.requests
          .filter(
            (x) =>
              x.patientId === r.patientId && x.procedureCode === r.procedureCode && x.id !== r.id,
          )
          .forEach((x) => {
            x.risk = inspect(s, x).score
          })
      } else r.urgency = z.enum(['Standard', 'Urgent']).parse(value)
      invalidate(r)
      r.risk = inspect(s, r).score
      return done(
        'Updated · ' +
          r.serviceDate +
          ' · ' +
          r.urgency +
          '. Prior sign-off cleared. Review again.',
      )
    }
    if (cmd === 'Record exemption') {
      check(
        a.coverage === 'ACTIVE' && a.authorization === 'NO' && !a.blockers.length,
        'Verify the exemption first.',
      )
      r.verified = true
      r.status = 'NO_AUTH_REQUIRED'
      return done('No authorization required. No submission made.')
    }
    if (cmd === 'Return') {
      check(r.packet, 'Generate the packet first.')
      const reason = z.string().trim().min(3).max(160).parse(value)
      s.approvals.push({
        caseId: id,
        role: 'Clinical Reviewer',
        decision: 'Returned',
        reason,
        time: now,
      })
      invalidate(r)
      if (r.status !== 'DENIED') r.status = 'NEEDS_INFORMATION'
      return done('Returned · ' + reason)
    }
    check(safe, a.blockers[0] || 'Run Copilot and verify eligibility before review.')
    if (cmd === 'Generate packet') {
      check(!r.appeal && r.status === 'READY_FOR_REVIEW', 'Run Copilot before drafting.')
      r.packet = packet(s, r)
      return done('Draft generated. Clinical Reviewer approval required.')
    }
    check(
      r.packet && r.packet === packet(s, r, !!r.appeal),
      'Missing or stale draft. Regenerate before approval.',
    )
    if (cmd === 'Approve') {
      check(['READY_FOR_REVIEW', 'APPEAL_DRAFT'].includes(r.status), 'Review already completed.')
      r.signed = r.packet
      r.status = 'HUMAN_APPROVED'
      s.approvals.push({
        caseId: id,
        role: 'Clinical Reviewer',
        decision: 'Approved',
        reason: 'Reviewed the cited records and draft',
        time: now,
      })
      return done('Clinical Reviewer approved the ' + (r.appeal ? 'appeal.' : 'packet.'))
    }
    check(
      cmd === 'Simulate submission' &&
        r.signed === r.packet &&
        r.status === 'HUMAN_APPROVED' &&
        !r.reference,
      'Human approval required. Duplicate submissions blocked.',
    )
    if (id === 'PA-009' && !r.failed) {
      r.failed = true
      communicate('Connection failure', 'Payer unavailable. Draft preserved.')
      return done('Simulated connection failure. Draft preserved. Retry submission.', true)
    }
    r.reference =
      'SIM-' +
      id +
      '-' +
      (s.communications.length + 1) +
      '-' +
      Date.now().toString(36).toUpperCase()
    r.status = 'SUBMITTED'
    r.submitted = now
    r.failed = false
    communicate(
      'Acknowledgment',
      'Acknowledgment · ' + r.reference + (r.priorRef ? ' · linked to ' + r.priorRef : ''),
    )
    return done('Simulated acknowledgment · ' + r.reference)
  } catch (e) {
    const message =
      e instanceof z.ZodError
        ? 'Invalid input. Check required fields and ranges.'
        : e instanceof Error
          ? e.message
          : 'Held for human review.'
    s = structuredClone(current)
    if (current.role !== 'Auditor') log(s, id, cmd, input, message, ids, 'Blocked')
    return { state: s, message, ok: false }
  }
}
export const storageKey = 'authbridge-demo-v1'
export function restore(raw: string | null) {
  try {
    const s = stateSchema.parse(JSON.parse(raw || 'null'))
    if (
      s.expires <= Date.now() ||
      s.expires > Date.now() + day ||
      new Set(s.requests.map((r) => r.id)).size !== s.requests.length
    )
      throw Error()
    s.requests.forEach((r) => {
      r.risk = inspect(s, r).score
    })
    for (const x of [...s.approvals, ...s.communications, ...s.documents])
      if (!s.requests.some((r) => r.id === x.caseId)) throw Error()
    return s
  } catch {
    return seed()
  }
}
