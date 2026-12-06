# KENNIX Super Admin portal

The control centre for KENNIX Real Estate. The super admin manages every account across the portals and follows each team's numbers. It runs on the live KENNIX backend (`kennix-rs/kennix-backend`, `/api/v1/admin/`), not on preview data.

## What it does

| Page | What you can do |
|---|---|
| **Overview** | Active accounts and sign-ins, the journey funnel (lead → contacted → interested → sent to Sales → land requests → land identified), people per department, 12 weeks of leads, handoffs and calls, and a headline card for each portal |
| **Telesales** | Lead buckets, call outcomes and connect rate, follow-up compliance, lead sources with conversion to Sales, lost reasons, and each telecaller's workload (round-robin, leads, calls, overdue follow-ups, last sign-in) |
| **Land Sourcing** | Requirements by status, average days to land, how long open requirements have waited, the Agent Pool by land type and source, outreach outcomes, land options and each executive's load |
| **Sales** | Journeys received per week, intake queues, upcoming meetings, land status, journeys sent back to Telesales with Sales' reason, the latest handoffs and the Sales team. The Sales pipeline itself (meetings done, site visits, quotations, payments) arrives when the Sales CRM moves onto the backend. |
| **Accounts** | Search and filter everyone; **create an account** (one role per department, title, team, manager; a generated temporary password or one you set); **change roles** and reporting lines, add or remove a department role, **edit details**, **reset the password**, **deactivate / reactivate**; each account's change history |
| **Activity** | The latest journey activity across portals plus every account change |

## Rules the backend enforces

- Only **Management · Admin** (capability `manage_accounts`) can sign in here or call `/api/v1/admin/`.
- Emails are unique; one active role per department; a manager must be in the same department (no loops).
- Executives and senior executives in Telesales and Land Sourcing join that department's **round-robin**; promoting, removing the role or deactivating takes them out.
- Removing a manager's role moves the people who reported to them up to the next manager.
- The super admin can't deactivate themselves or remove their own super admin role, and the last super admin can't be removed.
- Deactivating or resetting a password ends the person's open sessions.
- Every change is stored as an account event (who, what, when).

## Run

```bash
npm install
npm run dev -- --port 5178
```

It talks to `http://localhost:8000/api/v1` by default (run the backend with `seed_demo`). Locally, `seed_demo` creates the preview super admin `vivaan.mehra@kennix.in` / `Preview@123`, offered on the sign-in page in `npm run dev` only.

| Variable | Use |
|---|---|
| `VITE_API_URL` | The API, e.g. `https://3-106-109-132.sslip.io/api/v1` for AWS staging |
| `VITE_PREVIEW_LOGINS` | The preview super admin button shows in local dev only; `true` shows it in a build, `false` hides it in dev |

The site's origin must be in the backend's `CORS_ALLOWED_ORIGINS`.

## Checks

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Tests use a fake API (`src/tests/fakeApi.ts`), so they run without a backend.

## Charts

Colours come from a validated, colour-blind-safe palette in a fixed order (`src/lib/palette.ts`); each department keeps its colour everywhere. Every chart has one scale (calls get their own chart rather than a second axis), hover tooltips, and labels in text colours.
