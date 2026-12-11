# RepairFlow

A browser-based repair workflow tracker for independent electronics repair workshops. It addresses a common operational problem: keeping track of devices, repair stages, estimated costs and deadlines when several jobs are in progress at once.

## Features

- Create and edit repair tickets with device model, reported fault, non-sensitive reference, priority, due date and estimated cost in NGN.
- Move tickets through a validated workflow with timestamped status history.
- Track active jobs, parts delays, pickup readiness and overdue deadlines.
- Search by device, fault or reference; filter by priority/status and sort by due date or urgency.
- Persist records in browser localStorage; load fictional demo tickets and export CSV reports.
- Responsive interface built with semantic HTML, CSS and vanilla JavaScript ES modules.

## Run locally

Install Node.js 20 or newer. From the repository directory:

```bash
npm start
```

Open http://localhost:8080. No dependencies or API keys are required. If port 8080 is busy, set the `PORT` environment variable to another port before starting the server.

```bash
npm test
```

The test suite covers input validation, money calculations, allowed status changes, status history, overdue logic, filtering, CSV escaping, storage and demo records. A GitHub Actions workflow runs the tests on pushes and pull requests.

## Deploy on GitHub Pages

1. Create a public GitHub repository named `repairflow`.
2. Upload the contents of this project (not an enclosing folder), including `src`, `tests`, and `.github`.
3. In repository Settings → Pages, select Deploy from a branch, then `main` and `/ (root)`.
4. Save and open the published URL when GitHub reports that deployment is complete.

The static frontend needs no build step. The included Node server is only for local development.

## Architecture

```text
index.html + style.css  →  src/app.js (DOM and events)
                               ↓
                        src/domain.js (rules and calculations)
                               ↓
                        src/storage.js (browser persistence)
```

`domain.js` is independent of the UI. Functions return updated records instead of mutating the original jobs, making the workflow easier to test. Monetary estimates are represented as integer kobo to avoid floating-point accumulation errors in sums. CSV cells are quoted and formula-like values neutralized before export. User-entered text is inserted into the UI using `textContent` rather than HTML interpolation.

### Workflow

```text
Received → Diagnosing → In repair → Quality testing → Ready → Collected
                ↓           ↑           │              │
           Awaiting parts ──┘           └─ rework ──────┘
```

Parts delays can occur during diagnosis or repair. Testing can send a repair back for rework. Cancellation is allowed before pickup readiness; collected and cancelled tickets are terminal. The precise rules live in `TRANSITIONS` in `src/domain.js`.

## Limitations and roadmap

This is a single-browser MVP, not a production multi-user workshop system. It does not provide authentication, a backend, inventory quantities, cloud sync, customer notifications, backups or a service worker. The CSV is a reporting export, not a restorable full backup. Data can be lost if browser storage is cleared. Do not enter sensitive customer information. Future work could add parts inventory, payment records, a database-backed API, authentication, restoreable backups and end-to-end browser tests.

## Development provenance

The initial scaffold was generated with ChatGPT as a learning aid. Review, run and extend the code yourself; document your own contributions and verify that the final project complies with any program's code-sample eligibility and AI-use requirements. The demo records are fictional.
