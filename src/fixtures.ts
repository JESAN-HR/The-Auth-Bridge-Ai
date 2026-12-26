import {
  Case,
  State,
  day,
  hour,
  iso,
  date,
  patients,
  providers,
  services,
  rules,
  samples,
  stateSchema,
  engine,
  service,
  Status,
} from './model'
import { inspect, packet } from './engine'

export function seed(now = Date.now()): State {
  const s: State = {
    organization: 'Hudson Imaging NYC',
    threshold: 24,
    role: 'Coordinator',
    expires: now + day,
    requests: [],
    documents: [],
    approvals: [],
    communications: [],
    audit: [],
    evaluations: [],
    plans: [
      'Harbor Health Demo',
      'Evergreen Coverage Demo',
      'MetroCare Demo',
      'Summit Benefit Demo',
    ].map((payer, i) => ({
      payer,
      id: 'PL' + (i + 1),
      coverageStart: date(now - 365 * day),
      coverageEnd: date(now + (i === 2 ? 14 : 365) * day),
      rules,
      deadlines: { standard: 7, urgent: 72, appeal: 30 },
    })),
  }
  const states: Status[] = [
    'DRAFT',
    'NEEDS_INFORMATION',
    'NEEDS_INFORMATION',
    'PENDING',
    'DENIED',
    'DRAFT',
    'DRAFT',
    'DRAFT',
    'DRAFT',
    'SUBMITTED',
    'PENDING',
    'APPROVED',
    'READY_FOR_REVIEW',
    'NEEDS_INFORMATION',
    'APPROVED',
    'INFORMATION_REQUESTED',
    'PENDING',
    'APPROVED',
    'DRAFT',
    'READY_FOR_REVIEW',
    'DRAFT',
    'APPROVED',
    'NEEDS_INFORMATION',
    'READY_FOR_REVIEW',
  ]
  states.forEach((status, i) => {
    const n = i + 1,
      id = 'PA-' + String(n).padStart(3, '0'),
      patient = patients[n === 8 ? 0 : i % 18],
      svc = services[[0, 0, 1, 2, 0, 3, 4, 0, 1, 2, 0, 1, 2, 0, 2, 1, 0, 1, 3, 2, 1, 0, 0, 2][i]]
    const created = iso(now - hour * ({ 4: 67, 10: 128, 11: 175, 16: 156, 17: 146 }[n] ?? n + 1))
    const r: Case = {
      id,
      patientId: patient.id,
      planId: patient.planId,
      providerId: providers[n === 8 ? 0 : i % 6].id,
      procedureCode: svc.code,
      diagnosisCode: svc.dx,
      serviceDate: date(now + day * (n === 3 ? 30 : n === 8 ? 1 : n % 12)),
      urgency: [4, 13, 21].includes(n) ? 'Urgent' : 'Standard',
      status,
      evidenceIds: [],
      risk: 0,
      created,
      updated: created,
      unknown: n === 14,
    }
    s.requests.push(r)
    const note = svc.needs.map((k) =>
      [2, 23].includes(n) && k === 'Prior treatment history'
        ? 'No prior treatment documented.'
        : k + ': ' + samples[k],
    )
    if (n === 1 || n === 8)
      note.splice(
        0,
        note.length,
        'A signed lumbar MRI order is on file.',
        'Patient reports persistent lower back pain. Patient completed six weeks of supervised exercise. The ordering clinician reviewed the chart.',
      )
    if (n === 23) note.pop()
    if (n === 21) note.push('Exam: not documented.')
    if (!note.length) note.push('Unmapped procedure. Manual verification requested.')
    const parts = n <= 6 ? [note.slice(0, 1), note.slice(1)] : [note]
    parts.forEach((lines, j) => {
      const docId = 'DOC-' + String(s.documents.length + 1).padStart(3, '0')
      s.documents.push({
        id: docId,
        caseId: id,
        type: parts.length === 2 && !j ? 'Order' : 'Visit note',
        source: 'Synthetic chart · ' + id,
        text: lines.join('\n'),
      })
      r.evidenceIds.push(docId)
    })
    r.risk = inspect(s, r).score
    if (
      [
        'PENDING',
        'DENIED',
        'SUBMITTED',
        'APPROVED',
        'READY_FOR_REVIEW',
        'INFORMATION_REQUESTED',
      ].includes(status)
    ) {
      r.verified = r.ran = true
      r.packet = packet(s, r)
      if (status !== 'READY_FOR_REVIEW') {
        r.signed = r.packet
        r.reference = 'SIM-SEED-' + id
        r.submitted = created
        s.approvals.push({
          caseId: id,
          role: 'Clinical Reviewer',
          decision: 'Approved',
          reason: 'Synthetic intake reviewed',
          time: created,
        })
        s.communications.push({
          caseId: id,
          time: created,
          simulated: true,
          type: 'Acknowledgment',
          body: 'Simulated acknowledgment · ' + r.reference,
        })
        if (status === 'DENIED') {
          r.denial =
            'Missing information — treatment history attachment was absent from the payer copy.'
          r.deniedAt = iso(now - hour)
        }
        if (status === 'APPROVED') {
          r.validFrom = date(now - 10 * day)
          r.validUntil = date(now + (n === 12 ? -1 : 30) * day)
        }
        if (status !== 'SUBMITTED')
          s.communications.push({
            caseId: id,
            time: r.deniedAt || iso(Date.parse(created) + hour),
            simulated: true,
            type:
              status === 'DENIED'
                ? 'Denial'
                : status === 'APPROVED'
                  ? 'Approval'
                  : status === 'PENDING'
                    ? 'Pending'
                    : 'Additional information',
            body:
              'Simulated · ' +
              (r.denial ||
                (status === 'INFORMATION_REQUESTED' ? 'Send a complete order copy.' : status)),
          })
      }
    }
    s.audit.push({
      caseId: id,
      actor: 'Demo fixture',
      action: 'Case loaded',
      ruleIds: inspect(s, r).ruleIds,
      inputSummary: service(r.procedureCode).name,
      outputSummary: status,
      engineVersion: engine,
      outcome: 'Success',
      time: created,
    })
  })
  s.audit.sort((a, b) => b.time.localeCompare(a.time))
  return stateSchema.parse(s)
}
