# AuthBridge AI

A prior authorization workflow for fictional outpatient imaging clinics. This React and TypeScript demo is fully browser-local. It needs no login, environment variables, API keys, paid services or backend.

**Use synthetic data only.** Do not enter PHI, credentials or identifiers from real people. This demo has no live integrations and makes no diagnosis, treatment, medical necessity, coverage or payment decisions. Eligibility and authorization are separate, and neither guarantees payment.

## Run

Use Node.js 22.12+ or a newer supported release with npm. Run from the directory containing package.json.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For the production preview and automated checks, run the following.

```sh
npm run typecheck
npm test
npm run build
npm run preview -- --host 127.0.0.1 --strictPort
```

In a second terminal, with Google Chrome installed, run `npm run test:browser`. Playwright opens an isolated context against http://127.0.0.1:4173. It checks direct loads of every route on desktop and mobile, exercises F1–F9, downloads and checks the appeal, runs the evaluation, resets the sample, creates a request and checks browser errors. To regenerate the bundled local QA record after changes, use `npm run test:browser -- --record` and rebuild. The record is written only after a passing local run. A fresh browser's separate in-app evaluation starts at “Not run”.

## Demo in five minutes

1. Open /features. Use the sample reset with the Admin role and confirm if you need a clean slate. Feature links select the appropriate demo role. The top bar also lets you switch manually.
2. Search PA-002. The missing treatment history gives 75% completeness and 40/100 administrative risk. Add synthetic evidence and rerun. PA-003 is inactive. PA-006 is exempt, PA-007 has no matching policy and PA-008 duplicates PA-001.
3. Open /app/requests/PA-001 as Coordinator. Run Copilot, generate the packet and inspect its source citations. Switch to Clinical Reviewer, approve, then simulate submission. PA-009 demonstrates a failed first submission followed by retry.
4. Return to Coordinator. Simulate an additional-information request on PA-010 or draft an appeal on PA-005. Switch to Supervisor and confirm escalation on PA-004. PA-011 is overdue, PA-012 is expired, PA-014 has unknown coverage and PA-021 has conflicting records.
5. In Admin, change the threshold from 24 to 48 hours and save. PA-010 moves into the priority window on fresh samples. Filter the audit log by Save settings. Run AI Evaluation for independent, deterministic expected/actual results.

## Route index

| Audience | Paths |
| --- | --- |
| Introduction and tours | / , /features , /demo-user , /demo-admin |
| Work queue and case | /app , /app/requests/:id |
| Review tools | /app/eligibility , /app/documents , /app/copilot |
| Monitoring | /app/payer , /app/appeals , /app/escalations , /app/analytics |
| Administration | /admin , /audit |
| Trust and data | /data , /security , /architecture |
| Business and outreach | /presentation , /pitchdeck , /launch |

## Implementation and scope

- Vite serves a React Router SPA. Fonts and the illustration are local. ARTWORK.md records the original ImageGen prompt.
- src/model.ts defines the synthetic plans, people, policies, schemas, deadlines and projection formula. src/fixtures.ts seeds 24 requests, 30 documents, 18 patients, 4 plans and 6 providers with rolling dates. The plans and requirements are fictional.
- src/engine.ts selects documents by case and evidence ID, checks a limited vocabulary of synthetic sentences and exact negations, derives administrative factors, and composes cited drafts. Unrecognized language abstains. It is not general clinical NLP. There are no model, file-upload or payer calls.
- src/actions.ts centralizes role and transition checks, approval snapshot comparisons, correction invalidation, simulation, retries and audit events. Escalation is recorded separately from case state. Runtime schema and reference validation protect the demo from accidental invalid data. This is not an authentication or security boundary.
- src/evaluation.ts powers both the in-browser checks and Vitest domain tests. tests/routes.test.tsx renders every route. src/qa.json records a local browser run. Demo payer responses and stored audit events are synthetic. A user can modify local data.
- Browser storage uses a fixed 24-hour session. Expired state is replaced on next load or while the app is active. Use Admin to reset samples or delete saved state. Deletion opens a fresh in-memory demo. New actions start saving again. Deleting local state does not erase exported files. Hosting region has not been verified.
- A plan's synthetic decision targets are configurable. See the [CMS fact sheet](https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-prior-authorization-final-rule-cms-0057-f) for actual applicability and exceptions. FHIR R4, Da Vinci CRD/DTR/[PAS](https://www.hl7.org/fhir/us/davinci-pas/) and X12 adapters are future work. Real use requires server-side access controls, privacy review, tenant isolation, encryption, audit integrity, appropriate agreements and operational safeguards.
- All financial, time, performance and growth numbers are hypothetical projections. No customers, payer partnerships or compliance certifications are claimed.

## Participant publishing

1. In GitHub Desktop, add this local repository, select **Publish repository**, choose the intended account, name and visibility, and publish. Alternatively, extract the source ZIP and upload its contents to an empty GitHub repository, keeping package.json, vercel.json, public and src at the repository root. Include the hidden .gitignore. Never upload dependencies, build output, secrets or local configuration.
2. In Vercel, choose **Add New → Project**, import that GitHub repository and select the directory containing package.json. Use **Vite**, install with **npm ci**, build with **npm run build**, and output **dist**. Leave environment variables empty. Click **Deploy**. The included vercel.json sends deep links back to index.html.
3. Verify the actual production URL in a signed-out private window. Check /app/requests/PA-001 and /audit directly and after refresh. In a clean browser context run `TEST_ORIGIN=https://your-actual-production-host npm run test:browser` with the real URL. Use only a public deployment of this demo. The test never uploads results. Retain the test output and record the verified URL and timestamp before claiming public verification.

The bundled verification evidence applies only to the local production preview. No live GitHub, builder or Vercel URL is assumed.
