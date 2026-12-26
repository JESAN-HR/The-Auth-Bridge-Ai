import { z } from 'zod'
import {
  Case,
  State,
  docsOf,
  validDate,
  person,
  doctor,
  planOf,
  policyOf,
  rules,
  version,
  due,
  iso,
  service,
  expired,
  samples,
} from './model'

export function bounded<T>(operation: () => T): T {
  for (let i = 0; i < 2; i++)
    try {
      return operation()
    } catch {
      /* Retry once, then fail closed. */
    }
  throw Error('Validation failed twice. Hold for human review.')
}
const excerpt = z.object({ id: z.string().min(1), text: z.string().min(1).max(4000) })
const result = z.object({
  caseId: z.string(),
  coverage: z.enum(['ACTIVE', 'INACTIVE', 'UNKNOWN']),
  authorization: z.enum(['YES', 'NO', 'UNKNOWN']),
  reason: z.string().min(1),
  ruleIds: z.array(z.string()),
  checks: z.array(
    z.object({
      name: z.string(),
      status: z.enum(['Met', 'Missing', 'Conflict']),
      sources: z.array(excerpt),
    }),
  ),
  completeness: z.number().min(0).max(100).nullable(),
  score: z.number().min(0).max(100),
  category: z.enum(['Low', 'Medium', 'High']),
  factors: z.array(
    z.object({ name: z.string(), points: z.number().int().nonnegative(), fix: z.string() }),
  ),
  blockers: z.array(z.string()),
  nextAction: z.string().min(1),
})
export function calculateRisk(
  missing: boolean,
  coverage: boolean,
  unknown: boolean,
  conflict: boolean,
  duplicate: boolean,
) {
  const factors = [
    { name: 'Administrative baseline', points: 5, fix: 'Review before submission.' },
    { name: 'Missing evidence', points: missing ? 35 : 0, fix: 'Collect the missing records.' },
    {
      name: 'Inactive or unknown coverage',
      points: coverage ? 30 : 0,
      fix: 'Verify the member and coverage dates.',
    },
    { name: 'Unknown policy', points: unknown ? 15 : 0, fix: 'Confirm criteria with the plan.' },
    {
      name: 'Conflict or invalid service',
      points: conflict ? 10 : 0,
      fix: 'Reconcile conflicting records and dates.',
    },
    {
      name: 'Duplicate or mismatch',
      points: duplicate ? 10 : 0,
      fix: 'Check the original request and member ID.',
    },
  ]
  const score = Math.min(
    100,
    factors.reduce((n, f) => n + f.points, 0),
  )
  return { factors, score, category: score < 25 ? 'Low' : score < 60 ? 'Medium' : 'High' }
}
export const duplicateOf = (s: State, r: Case) =>
  s.requests.find(
    (x) =>
      x.id !== r.id &&
      x.patientId === r.patientId &&
      x.procedureCode === r.procedureCode &&
      x.serviceDate === r.serviceDate &&
      x.id < r.id,
  )
// Constrained sentence patterns support the synthetic narrative forms without accepting commands.
const narrative: Record<string, RegExp> = {
  Order:
    /^(?:a |the )?signed (?:imaging |lumbar MRI |knee MRI |chest CT )?order (?:is )?(?:attached|on file)\.$/i,
  Symptoms:
    /^patient reports (?:persistent |intermittent )?(?:low|lower) back (?:discomfort|pain)\.$/i,
  'Prior treatment history':
    /^(?:patient completed )?(?:four|six|eight|\d{1,2}) weeks of (?:supervised exercise|physical therapy)(?: recorded)?\.$/i,
  'Clinician review': /^(?:the )?ordering clinician reviewed (?:this|the) (?:note|chart)\.$/i,
}
export function matches(text: string, name: string) {
  const line = text.trim()
  if (
    line.toLowerCase() === name.toLowerCase() + ': not documented.' ||
    (name === 'Prior treatment history' && /^no prior treatment documented\.?$/i.test(line))
  )
    return 'negative'
  const body = line.startsWith(name + ': ') ? line.slice(name.length + 2) : line
  return body === samples[name] || narrative[name]?.test(body) ? 'positive' : null
}
export function inspect(s: State, r: Case) {
  return bounded(() => {
    const p = planOf(s, r),
      patient = person(r),
      policy = policyOf(r),
      docs = docsOf(s, r)
    if (
      !s.requests.some((x) => x.id === r.id) ||
      !patient ||
      !p ||
      !doctor(r) ||
      !service(r.procedureCode) ||
      docs.length !== r.evidenceIds.length ||
      new Set(docs.map((d) => d.id)).size !== docs.length
    )
      throw Error()
    const invalid = !validDate(r.serviceDate),
      mismatch = patient.planId !== p.id || !patient.memberId
    const coverage =
      invalid || r.unknown || mismatch
        ? 'UNKNOWN'
        : r.serviceDate >= p.coverageStart && r.serviceDate <= p.coverageEnd
          ? 'ACTIVE'
          : 'INACTIVE'
    const authorization = !policy ? 'UNKNOWN' : policy.required ? 'YES' : 'NO'
    const reason = invalid
      ? 'Invalid service date.'
      : coverage === 'UNKNOWN'
        ? 'Member coverage requires verification.'
        : (coverage === 'ACTIVE' ? 'Service falls within ' : 'Service falls outside ') +
          p.coverageStart +
          ' – ' +
          p.coverageEnd +
          '.'
    const lines = docs.flatMap((d) =>
      d.text.split(/\n|(?<=\.)\s+/).map((t) => ({ id: d.id, text: t.trim() })),
    )
    const checks = (policy?.required ? policy.requirements : []).map((name) => {
      // Only recognize the synthetic note vocabulary. Instructions and other prose are inert.
      const positive = lines.filter((l) => matches(l.text, name) === 'positive')
      const negative = lines.filter((l) => matches(l.text, name) === 'negative')
      return {
        name,
        status: positive.length ? (negative.length ? 'Conflict' : 'Met') : 'Missing',
        sources: [...positive, ...negative],
      }
    })
    const missing = checks.some((c) => c.status === 'Missing'),
      conflict = checks.some((c) => c.status === 'Conflict')
    const duplicate = duplicateOf(s, r),
      risk = calculateRisk(
        missing,
        coverage !== 'ACTIVE',
        !policy,
        invalid || conflict,
        !!duplicate || mismatch,
      )
    const blockers = [
      ...(coverage !== 'ACTIVE' ? [reason] : []),
      ...(!policy ? ['Unknown policy. Verify requirements manually.'] : []),
      ...(duplicate ? ['Duplicate of ' + duplicate.id] : []),
      ...(mismatch ? ['Member and plan mismatch.'] : []),
      ...checks.filter((c) => c.status !== 'Met').map((c) => c.status + ' · ' + c.name),
      ...(expired(r) ? ['Approval expired or outside validity. Request a new review.'] : []),
    ]
    const nextAction =
      blockers[0] ||
      (r.status === 'NO_AUTH_REQUIRED'
        ? 'Exemption recorded. No submission needed.'
        : r.status === 'DENIED'
          ? 'Review the denial and prepare an appeal.'
          : r.status === 'APPROVED'
            ? 'Confirm service falls within the approval window.'
            : r.status === 'INFORMATION_REQUESTED'
              ? 'Prepare an updated response.'
              : authorization === 'NO'
                ? 'Record the no-authorization pathway.'
                : !r.verified
                  ? 'Verify eligibility.'
                  : !r.ran
                    ? 'Run Copilot to validate the supporting records.'
                    : !r.packet
                      ? 'Generate a packet for review.'
                      : !r.signed
                        ? 'Clinical Reviewer approval required.'
                        : !r.reference
                          ? 'Simulate submission.'
                          : 'Monitor the simulated response.')
    const output = result.parse({
      caseId: r.id,
      coverage,
      authorization,
      reason,
      checks,
      completeness: checks.length
        ? Math.round((100 * checks.filter((c) => c.status === 'Met').length) / checks.length)
        : null,
      ...risk,
      blockers,
      nextAction,
      ruleIds: [
        rules[4],
        rules[5],
        ...(policy ? [policy.id] : []),
        rules[6],
        ...(r.denial ? [rules[7]] : []),
      ],
    })
    if (
      !output.checks.every((c) =>
        c.sources.every((e) => docs.some((d) => d.id === e.id && d.text.includes(e.text))),
      )
    )
      throw Error()
    return output
  })
}
export function packet(s: State, r: Case, appeal = false) {
  return bounded(() => {
    const a = inspect(s, r),
      pat = person(r),
      p = planOf(s, r)
    if (
      !policyOf(r) ||
      a.authorization !== 'YES' ||
      !r.verified ||
      a.coverage !== 'ACTIVE' ||
      (appeal && !r.denial)
    )
      throw Error()
    const body = [
      appeal ? 'REQUEST FOR RECONSIDERATION' : 'PRIOR AUTHORIZATION REQUEST',
      r.id + ' · Synthetic records only',
      ...(r.responding && r.priorRef ? ['Response to information request · ' + r.priorRef] : []),
      ...(appeal
        ? [
            'Original reference ' + (r.priorRef || r.reference),
            'Denial reason — ' + r.denial,
            'Please reconsider in light of the cited records below.',
            'Correction — ' +
              (a.blockers.length
                ? 'Resolve the listed gaps before review.'
                : 'Include the complete cited records with this appeal.'),
            'Appeal due ' + iso(due(s, r)),
          ]
        : []),
      pat.fictionalName + ' · Member ' + pat.memberId,
      p.payer + ' · ' + p.id,
      doctor(r).name + ' · ' + r.providerId,
      service(r.procedureCode).name +
        ' · CPT/HCPCS ' +
        r.procedureCode +
        ' · ICD-10-CM ' +
        r.diagnosisCode,
      'Service ' + r.serviceDate + ' · ' + r.urgency + ' (human designated)',
      'Rules ' + a.ruleIds.map((id) => id + ' v' + version).join(', '),
      ...a.checks.map(
        (c) =>
          c.name +
          ' — ' +
          c.status +
          ' ' +
          c.sources.map((e) => '[' + e.id + '] “' + e.text + '”').join(' '),
      ),
      'Gaps — ' + (a.blockers.join(', ') || 'None identified by synthetic rules.'),
      'Requires Clinical Reviewer approval before simulation. No transmission.',
    ].join('\n')
    return z.string().min(100).max(12000).parse(body)
  })
}
