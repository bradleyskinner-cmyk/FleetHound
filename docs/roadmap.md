# FleetHound: employer demo and SaaS roadmap

## Prototype audit | December 3, 2026

Reviewed GitHub main at `ee84df2` and fetched the live Pages URLs without signing in, submitting data, or connecting to Supabase. Main contains three standalone mockups and a one-line README. Published individual files respond, but `index.html.` (note the final dot) is not a normal root index; the Pages root returned a different document. The dashboard sample layout and navigation are usable. The repo does not contain a connected Supabase client, migrations, or tests. Prior Supabase work may exist outside GitHub. No production schema, auth, or row-level security claims have been verified.

| Area | Status when audited |
| --- | --- |
| Company and employee accounts | Placeholder login, registration, roles, and invites; no working auth in this repo. |
| Management and operator views | Management navigation and sample data exist; no real operator workflow. |
| Equipment IDs and QR | Sample IDs exist. QR generation and scanning are placeholders. |
| Daily inspections and custom checklists | Placeholder copy; no working submission or template editor. |
| Failed inspection notifications | Sample failed statuses only; no delivery or acknowledgement. |
| Maintenance tracking | Sample card only; no work order, assignment, or clearance workflow. |
| Inspection history | Static examples, no persistence or search. |
| Locations | Not connected. |
| Customer separation | Not verifiable: no migrations/policies in GitHub, and production was not accessed. |
| Subscriptions | Not implemented. |

## 1. First local demo slice

Restore a valid root entry on the development branch, preserve all legacy files, and wire Start Inspection to a fictional operator workflow. Open an equipment deep link, submit an inspection, and see a visible failed-inspection flag and searchable record on the manager screen. Keep results in the current browser. This is a demo only; no auth, real QR images, external alert, or cross-device sync is implied.

## 2. Employer demo: repeatable end-to-end workflow

- Add printable QR labels for deep links, then verify with an actual phone camera. Use an approved test host only if cross-device testing requires it.
- Start with one scissor lift using the approved paper form, one operator, one manager, and fictional data. Make checklist templates structured and versioned so edits do not rewrite old records.
- Use an isolated local or staging Supabase database. Add company membership roles, unique equipment IDs scoped to the company, and separate locations. Enforce access in the database, not just the UI.
- Persist one inspection from a phone and show it on a different browser as management. Require clear notes for failures, record who submitted, surface a manager alert, and open a maintenance item. Do not silently clear a flag after a later pass.
- Acceptance: show a clean pass and a fail-to-repair demonstration, search the result, verify a second company cannot access the first company's data, and rehearse without production or personal data.

## 3. Pilot readiness

Invite employees, handle role changes and password resets, enable multiple locations and custom templates, complete maintenance assignment and documented return-to-service, and make records searchable by asset, date, result, and location. Build out notification delivery with retries and deduplication, audit history, backup/restore checks, and phone accessibility. Test with two companies, separate roles, and real devices using approved data only.

## 4. Subscription readiness

Add company-level tiers and billing state, verify signed payment webhooks and idempotent subscription handling in a sandbox, build owner billing controls, and decide trial/seat/equipment limits after pilot feedback. No live billing, spend, or deployment without approval.

## Next input needed

The latest Supabase schema/migrations and row-level security policies, ideally exported as **schema only** or from a non-production checkout. Do not include customer rows, credentials, service keys, or real employee records. If this prototype lives in another repo or newer local folder, provide that source before replacing existing work. The paper form can also be supplied as a blank or redacted copy.

### QR and checklist milestone

Printable demo QR labels open a sample checklist for the matching asset. The scissor-lift checklist remains generic pending a clear blank or redacted copy of the employer form and authorization for any contents to be added to the public repository. Keep actual company identifiers, names, filled inspections and private paper forms out of GitHub. Codes must be regenerated when the test URL changes. An actual iPhone camera test is pending an approved reachable demo address; nothing has been deployed.

### Checklist outcomes

Record Pass, Fail, or N/A for every item. Each failed item requires an individual comment; general equipment comments are optional. Show the failed item and its comment in manager history. N/A alone does not create a maintenance flag. An all-N/A inspection is recorded separately from a pass, and a later inspection does not silently clear prior failures.

### Local maintenance demo

A failed inspection opens a linked issue. A later Pass or N/A leaves it open. With fictional data, switch to Maintenance to log a repair, then switch to Manager to record a separate demo return to service. Both actions require a name and a note and record the time. Inspect the original failure or search by a repair or release note to find both records. An asset stays flagged if it has any unresolved issues. Existing browser-only inspection history is retained. This is a simulated workflow, not real authorization to operate equipment. Before any pilot, validate roles and cross-device sync in isolated Supabase and use the employer’s approved procedure for actual return to service.
