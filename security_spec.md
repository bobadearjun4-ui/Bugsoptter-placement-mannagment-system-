# Security Specification — Bug Spotter Placement Management System

## 1. Data Invariants
1. Every document ID path parameter (`userId`, `studentId`, `improvementId`, `activityId`, `applicationId`, `interviewId`, `updateId`, `placementId`) must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
2. Unauthenticated or unverified users (`request.auth == null` or `request.auth.token.email_verified != true`) are denied all read/write access across every business collection.
3. Self-registered users in `/users/{uid}` can only create their own record with `role == 'Student'` unless they are the bootstrapped admin (`bobadearjun4@gmail.com`). Users cannot escalate their own `role` field on update.
4. PII Isolation: `students`, `users`, `improvements`, `activities`, `applications`, `interviews`, and `placements` contain PII or private career records. Only Staff (`Admin` / `Placement Executive`) can list/read all records; `Student` users can only read/list documents where `resource.data.ownerEmail == request.auth.token.email` (or `studentOwnerEmail == request.auth.token.email`).
5. `createdAt` and `createdBy` are immutable on updates; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
6. Only `Admin` can delete documents in `students`, `users`, `placements`, `marketUpdates`, `improvements`, `activities`, `applications`, `interviews`.
7. Every create checks exact required + allowed keys via `hasAll(...) && hasOnly(...)`, and every update wraps validation helpers (`isValid[Entity]`) and restricts mutable fields via `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read of `/students/BS1001` -> `PERMISSION_DENIED`.
2. Unverified email user (`email_verified: false`) attempting write to `/students/BS1001` -> `PERMISSION_DENIED`.
3. Student user creating `/users/{uid}` with `role: 'Admin'` -> `PERMISSION_DENIED`.
4. Student user updating their own `/users/{uid}` to set `role: 'Placement Executive'` -> `PERMISSION_DENIED`.
5. Student user reading another student's `/students/BS1002` where `ownerEmail != token.email` -> `PERMISSION_DENIED`.
6. Student user issuing unfiltered list query on `/students` -> `PERMISSION_DENIED`.
7. Shadow Update: sending valid student fields + extra `isVerified: true` field -> `PERMISSION_DENIED`.
8. Resource Poisoning: document ID exceeding 128 chars or containing invalid characters (`../`) -> `PERMISSION_DENIED`.
9. Value Poisoning: setting `resumeScore: 999` or `name` > 120 chars on update -> `PERMISSION_DENIED`.
10. Temporal Forgery: creating a student with client-forged `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
11. Immortal Field Tampering: changing `createdBy` or `createdAt` during an update -> `PERMISSION_DENIED`.
12. Privilege Escalation Delete: `Placement Executive` or `Student` attempting `delete` on `/students/BS1001` -> `PERMISSION_DENIED`.
