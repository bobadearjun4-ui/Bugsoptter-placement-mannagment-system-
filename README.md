# Bug Spotter – AI-Powered Smart Placement & Career Intelligence System

Enterprise placement management, career readiness, and Gemini AI career intelligence platform built for **Bug Spotter Software Training Institute**.

---

## Project Overview

Bug Spotter unifies training institute placement operations and student career preparation into one role-based platform with the **3 original user roles**, **12 core placement modules**, **AI Career Intelligence & Governance modules**, and an **11-stage placement workflow**.

### Roles
1. **Admin** — Full operational, analytics, readiness scoring governance, audit logs, Admin passcode management, and deletion controls.
2. **Placement Executive** — Manages assigned students across the 11 placement stages, assigns student Login IDs & passwords, coordinates mock interviews, job calls, and announcements.
3. **Student** — Self-service access to Placement Readiness Score, AI Resume Analyzer, AI Job Matching Engine, AI Mock Interview System, Skill Gap Analysis, AI Career Mentor, Shareable Digital Portfolio, and Notification Center.

### Modules
- **Core Placement Workflow (Modules 01–12)**:
  1. Student Placement Pool
  2. Resume Review
  3. LinkedIn Review
  4. Naukri Review
  5. Improvement Tracker
  6. Readiness & Ranking
  7. Job Search Activity
  8. Job Application Tracker
  9. Interview Tracker
  10. Job & Market Updates
  11. Placement Tracker
  12. Analytics & Reports (Excel `.xlsx`, PDF, CSV)
- **AI Career Intelligence, Portfolio & Governance (Modules 13–19)**:
  13. AI Resume Analyzer (PDF upload + text extraction + JD comparison)
  14. AI Job Matching Engine (0–100 score + human review workflow)
  15. AI Mock Interview System (7 technical/HR tracks + 4-criteria rubric + history)
  16. Skill Gap Analysis (target role gap chart + 30/60-day roadmaps)
  17. AI Career Mentor (profile-isolated personalized Q&A)
  18. Digital Portfolio (consent-gated public link `/?portfolio=<slug>`)
  19. Rules, Readiness & Logs (Readiness formula weights, Admin passcode, Security audit logs)

### 11 Placement Workflow Stages
`Course Completed` → `Placement Pool` → `Resume Review` → `LinkedIn Review` → `Naukri Review` → `Improvement Suggestions` → `Job Applications` → `Interview Calls` → `Offer Received` → `Placed` → `Joined`

---

## Installation

```bash
npm install
```

Start the development server (Express API + Vite middleware on port `3000`):

```bash
npm run dev
```

---

## Environment Variables

Copy `.env.example` to `.env` for local runs or configure secrets in your hosting environment (never commit secrets):

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | For AI features | Server-side Google Gemini API key used by `@google/genai` (`gemini-4-hydrogen`). |
| `APP_URL` | Recommended | Public base URL where the application is hosted. |
| `ADMIN_PASSCODE` | Optional | Enables passcode-gated Admin sign-in when set (can also be managed via Rules, Readiness & Logs). |
| `SESSION_SECRET` | Optional | Explicit HMAC signing secret for Bearer session tokens (auto-generated securely per environment if unset). |

---

## Firebase Setup

1. Client Firebase configuration lives in `/firebase-applet-config.json` (project ID, app ID, Firestore database ID).
2. Security rules live in `/firestore.rules` and cover all 15 Firestore collections (`students`, `improvements`, `activities`, `applications`, `interviews`, `marketUpdates`, `placements`, `jobOpenings`, `resumeAnalyses`, `mockInterviews`, `settings`, `publicPortfolios`, `notifications`, `auditLogs`, `users`).
3. When Firebase is unavailable or running offline, the client seamlessly falls back to local browser storage for non-sensitive UI/demo records while keeping password credentials exclusively in the backend store.

---

## Gemini AI API Setup

All Gemini AI requests are executed **strictly server-side** inside `/server.ts` using `@google/genai` with `gemini-4-hydrogen`:

- `POST /api/ai/resume-analyze` — Supports PDF upload (`%PDF-` magic-byte check, 5 MB limit) and raw text + optional JD comparison. Always displays an advisory disclaimer (ATS scores do not guarantee selection).
- `POST /api/ai/job-match` — Computes 0–100 match scores, matching/missing skills, eligibility status, reasons, and prep steps with human-review override.
- `POST /api/ai/mock-interview/question` & `/api/ai/mock-interview/evaluate` — Generates track questions (`Python`, `SQL`, `Java`, `Data Engineering`, `Data Analyst`, `HR Interview`, `Communication Practice`) and evaluates written answers across Technical Correctness, Concept Understanding, Completeness, and Clarity (text-only evaluation).
- `POST /api/ai/skill-gap` — Compares current skills against target role requirements with 30-day and 60-day roadmaps.
- `POST /api/ai/career-mentor` — Answers student questions strictly scoped to the authenticated student's own profile (`403` on cross-student access).

---

## Security Architecture

- **No Plaintext Passwords**: Student passwords are salted and hashed with Node `crypto.scryptSync` + verified with `crypto.timingSafeEqual` on the server (`.bugspotter_server_store.json`). `firestore.rules` explicitly forbids `loginPassword` fields on `students` documents, and `firestoreService.ts` strips legacy fields with `deleteField()`.
- **In-Memory Bearer Sessions**: Signed HMAC-SHA256 session tokens (`Bearer`) are stored exclusively in JS memory (`src/services/apiClient.ts`) — never persisted in `localStorage` or `sessionStorage`.
- **Role-Based Access Control & Isolation**:
  - Students cannot view or query another student's private AI mentor session or profile (`403` enforced server-side).
  - Deletion of student records and Admin readiness formula / passcode controls are restricted to Admin.
- **Upload & Abuse Protection**: Strict `%PDF-` magic-byte & 5 MB size validation on PDF uploads, input validation, per-user AI rate limiting, and structured audit logging (`GET /api/audit-logs`, `POST /api/audit-logs`).
- **Consent-Gated Public Portfolios**: Public portfolio URLs (`/?portfolio=<slug>`) render only when `isPublic === true` and never expose phone numbers, home addresses, login IDs, or passwords.

---

## Deployment

Build the production frontend bundle and start the Express server:

```bash
npm run build
npm start
```

(`npm start` runs `node server.ts` on port `3000` serving the compiled `dist/` bundle alongside `/api/*` endpoints.)

---

## Verification & Testing Checklist

- **Typecheck & Lint**:
  - `npm run lint` (`tsc --noEmit`)
  - `npx eslint firestore.rules`
- **Production Build**:
  - `npm run build`
- **Role & Security Checks**:
  1. Unauthenticated requests to `/api/ai/*` return `401`.
  2. Student login (`BS1001` / `bs1001`) succeeds and blocks access to another student's ID (`BS1002`) with `403`.
  3. Admin can adjust the 8-category Placement Readiness Formula (must sum to `100%`) and view Security Audit Logs.
  4. Export Excel (`.xlsx`), PDF, and CSV reports from Analytics & Reports.
