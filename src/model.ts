import { z } from 'zod'

export const hour = 3600000,
  day = 24 * hour,
  engine = 'Bridge Rules 1.0',
  version = '1.0'
export const iso = (ms = Date.now()) => new Date(ms).toISOString()
export const date = (ms = Date.now()) => iso(ms).slice(0, 10)
export const validDate = (s: string) => z.iso.date().safeParse(s).success
export const roles = ['Coordinator', 'Clinical Reviewer', 'Supervisor', 'Auditor', 'Admin'] as const
export const statuses = [
  'DRAFT',
  'NEEDS_INFORMATION',
  'READY_FOR_REVIEW',
  'HUMAN_APPROVED',
  'SUBMITTED',
  'PENDING',
  'INFORMATION_REQUESTED',
  'APPROVED',
  'DENIED',
  'APPEAL_DRAFT',
  'NO_AUTH_REQUIRED',
] as const
export const scenarios = [
  'Additional information',
  'Pending',
  'Approval',
  'Denial',
  'Connection failure',
] as const
export type Role = (typeof roles)[number]
export type Status = (typeof statuses)[number]
export const rules = [
  'DEMO-LMR-01',
  'DEMO-KMR-02',
  'DEMO-CTC-03',
  'DEMO-PT-04',
  'DEMO-ELG-05',
  'DEMO-URG-06',
  'DEMO-SUB-07',
  'DEMO-APL-08',
]
export const services = [
  {
    code: '72148',
    name: 'Lumbar MRI',
    dx: 'M54.50',
    needs: ['Order', 'Symptoms', 'Prior treatment history', 'Clinician review'],
  },
  {
    code: '73721',
    name: 'Knee MRI',
    dx: 'M25.561',
    needs: ['Order', 'History', 'Exam', 'Applicable imaging'],
  },
  {
    code: '71250',
    name: 'Chest CT',
    dx: 'R05.3',
    needs: ['Order', 'Indication', 'Note', 'Relevant history'],
  },
  {
    code: '97161',
    name: 'PT evaluation',
    dx: 'R26.2',
    needs: ['Applicable order', 'Functional assessment', 'Plan'],
  },
  { code: '70551', name: 'Brain MRI', dx: 'R51.9', needs: [] },
]
export const service = (code: string) => services.find((s) => s.code === code)!
export const samples: Record<string, string> = {
  Order: 'Signed imaging order on file.',
  Symptoms: 'Patient reports persistent lower back discomfort.',
  'Prior treatment history': 'Six weeks of supervised exercise recorded.',
  'Clinician review': 'Ordering clinician reviewed the chart.',
  History: 'Intermittent right knee discomfort reported.',
  Exam: 'Range of motion examination recorded.',
  'Applicable imaging': 'Prior knee radiograph attached.',
  Indication: 'Persistent cough reported.',
  Note: 'Signed visit note attached.',
  'Relevant history': 'Previous respiratory evaluation documented.',
  'Applicable order': 'Signed therapy referral attached.',
  'Functional assessment': 'Walking tolerance documented.',
  Plan: 'Therapy plan attached.',
}
export const patients =
  'Maya Chen|Eli Brooks|Rosa Vega|Noah Park|Nina Shah|Jules Adams|Tara King|Emil Cruz|Amira Cole|Luis Kim|Ada Stone|Miles Roy|Lila Patel|Leo West|Alma Grey|Theo Lin|Ari Miles|Kai Young'
    .split('|')
    .map((fictionalName, i) => ({
      id: 'P' + (i + 1),
      fictionalName,
      memberId: 'SYN-' + (4001 + i),
      planId: 'PL' + ((i % 4) + 1),
    }))
export const providers = ['A. Rivera', 'S. Tan', 'P. Ellis', 'I. Moss', 'J. Reed', 'K. Ali'].map(
  (n, i) => ({
    id: 'DR' + (i + 1),
    name: 'Dr. ' + n,
    specialty: ['Primary care', 'Orthopedics', 'Pulmonology'][i % 3],
  }),
)
export const policies = Array.from({ length: 4 }, (_, i) =>
  services
    .slice(0, 4)
    .map((s, k) => ({
      id: rules[k],
      planId: 'PL' + (i + 1),
      procedureCode: s.code,
      requirements: s.needs,
      version,
      effectiveDate: '2025-01-01',
      required: !(i === 1 && k === 3),
    })),
).flat()
const string = z.string().min(1).max(12000),
  timestamp = z.iso.datetime()
const plan = z.object({
  id: string,
  payer: string,
  coverageStart: z.iso.date(),
  coverageEnd: z.iso.date(),
  rules: z.array(string),
  deadlines: z.object({
    standard: z.number().int().min(1).max(60),
    urgent: z.number().int().min(1).max(168),
    appeal: z.number().int().min(1).max(180),
  }),
})
const documentSchema = z.object({
  id: string,
  caseId: string,
  type: string,
  text: z.string().max(4000),
  source: string,
})
export type Doc = z.infer<typeof documentSchema>
const request = z.object({
  id: string,
  patientId: string,
  providerId: string,
  planId: string,
  procedureCode: string,
  diagnosisCode: string,
  serviceDate: z.iso.date(),
  urgency: z.enum(['Standard', 'Urgent']),
  status: z.enum(statuses),
  evidenceIds: z.array(string),
  risk: z.number().min(0).max(100),
  created: timestamp,
  updated: timestamp,
  submitted: timestamp.optional(),
  deniedAt: timestamp.optional(),
  reference: string.optional(),
  validFrom: z.iso.date().optional(),
  validUntil: z.iso.date().optional(),
  unknown: z.boolean().optional(),
  escalated: timestamp.optional(),
  denial: string.optional(),
  verified: z.boolean().optional(),
  ran: z.boolean().optional(),
  packet: string.optional(),
  signed: string.optional(),
  failed: z.boolean().optional(),
  appeal: z.boolean().optional(),
  responding: z.boolean().optional(),
  priorRef: string.optional(),
})
export type Case = z.infer<typeof request>
export const communication = z.object({
  caseId: string,
  type: z.enum([...scenarios, 'Acknowledgment']),
  body: string,
  time: timestamp,
  simulated: z.literal(true),
})
export const settings = z.object({
  organization: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[\p{L}\p{N} .&'-]+$/u),
  threshold: z.number().int().min(1).max(168),
  plans: z.array(plan).length(4),
})
export const eventSchema = z.object({
  caseId: string,
  actor: string,
  action: string,
  ruleIds: z.array(string),
  inputSummary: string,
  outputSummary: string,
  engineVersion: string,
  outcome: z.enum(['Success', 'Blocked', 'Failed', 'Review']),
  time: timestamp,
})
export const resultSchema = z.object({
  name: string,
  expected: z.string(),
  actual: z.string(),
  status: z.enum(['Pass', 'Fail', 'Not run']),
  time: z.string(),
})
export const stateSchema = settings.extend({
  expires: z.number(),
  role: z.enum(roles),
  requests: z.array(request).min(1),
  documents: z.array(documentSchema),
  communications: z.array(communication),
  approvals: z.array(
    z.object({
      caseId: string,
      role: z.literal('Clinical Reviewer'),
      decision: z.enum(['Approved', 'Returned']),
      reason: string,
      time: timestamp,
    }),
  ),
  audit: z.array(eventSchema),
  evaluations: z.array(resultSchema),
})
export type State = z.infer<typeof stateSchema>
export const person = (r: Case) => patients.find((x) => x.id === r.patientId)!
export const doctor = (r: Case) => providers.find((x) => x.id === r.providerId)!
export const planOf = (s: State, r: Case) => s.plans.find((x) => x.id === r.planId)!
export const docsOf = (s: State, r: Case) =>
  s.documents.filter((d) => d.caseId === r.id && r.evidenceIds.includes(d.id))
export const policyOf = (r: Case) =>
  policies.find(
    (p) =>
      p.planId === r.planId &&
      p.procedureCode === r.procedureCode &&
      p.effectiveDate <= r.serviceDate,
  )
export function due(s: State, r: Case) {
  const d = planOf(s, r).deadlines
  return r.deniedAt && (!r.appeal || !r.submitted || r.submitted <= r.deniedAt)
    ? Date.parse(r.deniedAt) + d.appeal * day
    : Date.parse(r.submitted || r.created) +
        (r.urgency === 'Urgent' ? d.urgent * hour : d.standard * day)
}
export const expired = (r: Case) =>
  !!r.validUntil &&
  (r.validUntil < date() || r.serviceDate > r.validUntil || r.serviceDate < r.validFrom!)
export function priority(s: State, r: Case) {
  if (r.status === 'NO_AUTH_REQUIRED' || (r.status === 'APPROVED' && !expired(r))) return 'Closed'
  const h = (due(s, r) - Date.now()) / hour
  return expired(r) ? 'Expired' : h < 0 ? 'Overdue' : h <= s.threshold ? 'Due soon' : r.urgency
}
export const attention = (s: State, r: Case) =>
  ['Expired', 'Overdue', 'Due soon'].includes(priority(s, r))
export function revenue(clinics: number, enterprises: number, overages: number) {
  const sales = clinics * 24000 + enterprises * 120000 + overages * 2,
    cost = clinics * 6000 + enterprises * 36000 + overages * 0.55
  return { sales, cost, profit: sales - cost, margin: sales ? ((sales - cost) / sales) * 100 : 0 }
}
