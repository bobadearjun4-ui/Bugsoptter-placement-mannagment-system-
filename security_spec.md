# Security Implementation Plan & Specification — Bug Spotter Placement Management System

## 1. Security Architecture & Three-Tier RBAC Model

Bug Spotter enforces a strict **Three-Tier Role-Based Access Control (RBAC)** architecture across Firebase Authentication, Firestore Security Rules, Express Backend APIs, and the React client, while preserving `localStorage` (`bug_spotter_db_v2`) fallback and all existing student records (`BS1001`–`BS1008`).

### Identity & Trusted Role Verification
1. **No Anonymous Operational Access**: `signInAnonymously()` is removed completely. Operational Firestore access requires `request.auth != null`, `request.auth.token.firebase.sign_in_provider != 'anonymous'`, and `request.auth.token.email_verified == true`.
2. **Trusted Server/Database Role Resolution (Zero Client Role Trust)**:
   - Firestore Security Rules NEVER trust client-supplied claims, UI state, or request payloads for authorization.
   - Roles are verified strictly from `/users/{uid}` in Firestore (plus the bootstrapped Admin email `bobadearjun4@gmail.com` when `email_verified == true`, with automatic legacy `'Super Admin'` normalization to `'Admin'`).
   - New authenticated Google users cannot self-assign privileged roles. Initial `/users/{uid}` creation requires either the bootstrapped Admin email OR an exact match against an Admin-provisioned `/roleAssignments/{assignmentId}` record (`role`, `executiveName`, `linkedStudentId`).
   - Express backend endpoints verify Firebase ID tokens cryptographically against Google's x509 certificate authority and resolve role claims via HMAC-signed Bearer tokens or verified Firestore lookups.
3. **Auth State & Persistence Switching**:
   - `onAuthStateChanged` reactively transitions persistence between `'firestore'` (for verified Firebase-authenticated users with an active `/users/{uid}` role) and `'local'` (`localStorage` fallback when signed out or using offline demo login), eliminating `HTTP 400` startup errors and preserving refresh persistence.

### Three-Tier Role Matrix
1. **Admin** (`bobadearjun4@gmail.com` verified or `/users/{uid}.role == 'Admin'`):
   - Full administrative access across all collections (`students`, `improvements`, `activities`, `applications`, `interviews`, `placements`, `marketUpdates`, `jobOpenings`, `resumeAnalyses`, `mockInterviews`, `publicPortfolios`, `settings`, `notifications`).
   - Authority to create, modify, or revoke `'Admin'`, `'Placement Executive'`, and `'Student'` role assignments in `/roleAssignments` and `/users` (while protecting the bootstrapped Admin email from demotion), and manage `/settings` documents.
   - Can read and append `/auditLogs` (update/delete blocked to preserve tamper-evident trail).
2. **Placement Executive** (`/users/{uid}.role == 'Placement Executive'` with `executiveName`):
   - **Assigned-Student Isolation**: Can `get`, `list`, `create`, and `update` `/students` and child records (`improvements`, `activities`, `applications`, `interviews`, `placements`, `resumeAnalyses`, `mockInterviews`, `publicPortfolios`) **only** when the student's `assignedExecutive == executiveName`.
   - Cannot reassign a student to another executive, cannot access unassigned students, cannot delete student records, cannot modify `/settings`, cannot manage `/users` or `/roleAssignments`, and cannot read `/auditLogs`.
   - Permitted shared placement modules: read/create/update `/marketUpdates` and `/jobOpenings`, read `/settings`, read/create executive & student-facing `/notifications`.
3. **Student** (`/users/{uid}.role == 'Student'` with `linkedStudentId`):
   - **Strict Self-Only & Cross-Student Isolation**: Can `get`/`list` **only** their own `/students/{linkedStudentId}` record and child records matching `studentId == linkedStudentId`.
   - Cross-student reads, lists, writes, and AI API requests (`POST /api/ai/*` for another `studentId`) are rejected (`PERMISSION_DENIED` / `403 Forbidden`).
   - Permitted self-service writes: create/update own `/activities`, create `'Applied'` `/applications`, create own `/resumeAnalyses` & `/mockInterviews`, update own consent-gated `/publicPortfolios`, and update strictly allowlisted self-portfolio/practice fields on their own student doc (`education`, `skills`, `projects`, `certifications`, `githubUrl`, `achievements`, `atsScore`, `resumeScore`, `mockInterviewScore`, `resumeNotes`, `portfolioPublic`, `portfolioSlug`).
   - Read-only on `/marketUpdates`, `/jobOpenings`, `/settings`, and own `/improvements`, `/interviews`, `/placements`, and own/global `'ALL'` `/notifications`. Denied access to `/auditLogs`, `/roleAssignments`, and other users' `/users` docs.

## 2. Data Invariants
1. Every document ID path variable across all Firestore collections must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, 1–128 chars).
2. Plaintext passwords (`loginPassword`) are NEVER stored in Firestore (`/students` only stores `loginId`/`hasCredentials`; salted `scrypt` password hashes live exclusively on the trusted backend).
3. Unauthenticated or anonymous users are denied access to all operational collections. Public visitors can only `get` a single `/publicPortfolios/{slug}` document when `resource.data.isPublic == true` (zero PII fields such as phone, email, or credentials).
4. Every write validates complete required + allowed field sets (`hasAll` + `hasOnly`), bounded string sizes, numeric ranges, bounded array sizes (`size() <= MAX`), `createdBy == request.auth.uid`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
5. Updates enforce immutable `id`, `createdBy`, `createdAt`, and relational keys (`studentId`, `uid`), and strictly allowlist mutable keys via `affectedKeys().hasOnly(...)`.
6. Audit log records (`/auditLogs/{logId}`) are append-only (`allow update, delete: if false;`) and enforce role-accurate `actorRole` attribution.

## 3. Adversarial Test Payloads (RBAC & Isolation Suite)
1. Unauthenticated read of `/students/BS1001` -> `PERMISSION_DENIED`.
2. Anonymous auth user read/list of `/students` or `/applications` -> `PERMISSION_DENIED`.
3. Unverified-email user (`email_verified: false`) attempting read/write on operational collections -> `PERMISSION_DENIED`.
4. Unprivileged user attempting self-registration on `/users/{uid}` with `role: 'Admin'` -> `PERMISSION_DENIED`.
5. Legacy/unprovisioned role value (`'Super Admin'`) rejected on `/users` and `/roleAssignments` writes -> `PERMISSION_DENIED`.
6. Placement Executive (`Priya Nair`) attempting `get` or `list` on unassigned student `BS1002` (assigned to `Vikram Deshmukh`) or `BS1002`'s interviews/placements -> `PERMISSION_DENIED`.
7. Placement Executive attempting to delete a student or update `/settings/readiness_weights` or read `/auditLogs` -> `PERMISSION_DENIED`.
8. Student `BS1001` attempting `get` or unfiltered `list` on `/students/BS1002`, `/applications`, `/interviews`, `/placements`, `/resumeAnalyses`, or `/mockInterviews` -> `PERMISSION_DENIED`.
9. Student `BS1001` attempting to modify `stage`, `assignedExecutive`, `technicalScore`, `resumeStatus`, or `ownerEmail` on `/students/BS1001` -> `PERMISSION_DENIED`.
10. Student `BS1001` attempting to create/update `/placements` or mark `/interviews` as `'Cleared'` or update `/applications` status to `'Offer'` -> `PERMISSION_DENIED`.
11. Writing `loginPassword` inside `/students/BS1001` or a shadow field `isVerified: true` on any collection -> `PERMISSION_DENIED`.
12. Modifying or deleting an `/auditLogs` entry -> `PERMISSION_DENIED`.
13. Unauthenticated `list` query on `/publicPortfolios` or reading `/publicPortfolios/kabir-verma-bs1003` when `isPublic == false` -> `PERMISSION_DENIED`.
14. Student `BS1001` calling Express `POST /api/ai/career-mentor`, `job-match`, `skill-gap`, `resume-analyze`, or `mock-interview/evaluate` for `studentId: 'BS1002'` -> `403 Forbidden`.
15. Placement Executive or Student calling `GET /api/audit-logs` or Student calling `POST /api/auth/student-credentials` -> `403 Forbidden`.
16. Spoofing `googleEmail: 'bobadearjun4@gmail.com'` to `POST /api/auth/staff-login` without a cryptographically verified Firebase ID token -> rejected when passcode is enabled (`401 Unauthorized`).
