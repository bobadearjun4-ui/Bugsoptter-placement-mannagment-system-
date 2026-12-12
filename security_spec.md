# Security Specification — Bug Spotter AI Placement & Career Intelligence System

## 1. Data Invariants
1. Every document ID path variable across all Firestore collections must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, 1–128 chars).
2. Plaintext passwords are NEVER stored in Firestore (`/students` only stores `loginId`/`hasCredentials`; salted `scrypt` password hashes live exclusively on the trusted backend).
3. Unauthenticated users (`request.auth == null`) are denied access to all operational collections. Public visitors can only `get` a single `/publicPortfolios/{slug}` document when `resource.data.isPublic == true` (zero PII fields such as phone, private notes, or credentials).
4. Every write validates complete required + allowed field sets (`hasAll` + `hasOnly`), bounded string sizes, numeric ranges, bounded array sizes (`size() <= MAX`), `createdBy == request.auth.uid`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
5. Updates enforce immutable `id`, `createdBy`, and `createdAt`, and allowlist mutable keys via `affectedKeys().hasOnly(...)`.
6. Audit log records (`/auditLogs/{logId}`) are append-only (`allow update, delete: if false;`) to preserve tamper-evident audit trails.
7. Privileged server routes (`/api/ai/*`, `/api/auth/student-credentials`, `/api/auth/admin-passcode`, `/api/audit-logs`) verify HMAC-SHA256 signed Bearer tokens issued by the server and enforce strict role checks server-side.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read of `/students/BS1001` -> `PERMISSION_DENIED`.
2. Unauthenticated list query on `/publicPortfolios` -> `PERMISSION_DENIED`.
3. Reading `/publicPortfolios/bs1001` when `isPublic == false` -> `PERMISSION_DENIED`.
4. Writing `loginPassword` inside `/students/BS1001` -> `PERMISSION_DENIED` (shadow/disallowed key).
5. Creating a `/jobOpenings` record with > 25 `requiredSkills` items -> `PERMISSION_DENIED`.
6. Modifying or deleting an `/auditLogs` entry -> `PERMISSION_DENIED`.
7. Creating a `/students` document with forged `createdAt` or mismatched `createdBy` -> `PERMISSION_DENIED`.
8. Document ID poisoning (`../admin` or >128 chars) -> `PERMISSION_DENIED`.
9. Setting `atsScore: 999` or `packageLpa: -5` -> `PERMISSION_DENIED`.
10. Staff or student calling protected AI routes without Bearer token -> `401 Unauthorized`.
11. Student calling `POST /api/ai/career-mentor` for a different `studentId` -> `403 Forbidden`.
12. Uploading a non-PDF payload (missing `%PDF-` magic bytes or >5MB) to `/api/ai/resume-analyze` -> `400 Bad Request`.
