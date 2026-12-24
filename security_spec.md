# Security Specification: JEE Main 2027 Tracker

## 1. Data Invariants
1. **Owner-Only Isolation**: Every document under `/users/{userId}`, `/users/{userId}/chapters/{chapterId}`, and `/users/{userId}/tests/{testId}` is strictly readable and writable only by the authenticated user whose `request.auth.uid == userId`.
2. **Parent Existence (Master Gate)**: Chapter progress and mock test records cannot exist without an existing parent `/users/{userId}` document belonging to the same `uid`.
3. **Immutable Identity & Timestamps**: `uid`, `chapterId`, `testId`, `number`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must strictly equal `request.time`.
4. **Canonical IDs & Bounded Fields**: Document IDs must match strict regexes (`math|phys|chem` 1–19 for chapters; `test-1` through `test-21` for tests). Strings enforce explicit `maxLength` bounds (`examDate` = 10, `examLabel` <= 80, `note` <= 280, `score` <= 16, `dateTaken` <= 10).
5. **No PII Storage**: User documents do not store `email`, `phone`, or `address`.
6. **Verified Email for Writes**: All write operations mandate `request.auth.token.email_verified == true`.
7. **Zero Shadow Fields**: `hasAll` + `hasOnly` on `create` and `affectedKeys().hasOnly(...)` on `update` block all unmapped ghost fields.
8. **Secure List Queries**: `list` is disallowed on `/users` and explicitly checks `resource.data.uid == request.auth.uid` on both subcollections.

## 2. The "Dirty Dozen" Malicious Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-User Read/Write**: User B writes to `/users/userA/chapters/chem-1` with `{ uid: "userB", ... }`.
2. **Owner Spoofing on Create**: User A writes to `/users/userA/chapters/chem-1` with `{ uid: "userB", ... }`.
3. **Orphaned Subcollection Write**: User A creates `/users/userA/chapters/chem-1` before `/users/userA` exists.
4. **Shadow Field Injection on Create**: User A adds `{ isAdmin: true }` to `/users/userA` or `/users/userA/chapters/chem-1`.
5. **Shadow Field Injection on Update**: User A updates `/users/userA/chapters/chem-1` with `{ notes: true, role: "owner" }`.
6. **Invalid Chapter ID Poisoning**: User A writes to `/users/userA/chapters/chem-999` or a 1KB string ID.
7. **Oversized Note (DoW / Payload Poisoning)**: User A sets `note` to a 500-character string (> 280).
8. **Client-Forged Timestamp**: User A sets `updatedAt` to a past timestamp instead of `request.time`.
9. **Immutable Field Mutation**: User A changes `createdAt` or `uid` on `/users/userA`, or `chapterId` on a chapter doc.
10. **Invalid Enum / Value Poisoning**: User A sets `confidence: "mastered"` instead of one of `['none', 'low', 'medium', 'high']`.
11. **Unverified Email Write**: Authenticated user with `email_verified: false` tries to create `/users/{uid}`.
12. **Out-of-Range Test Number**: User A creates `/users/userA/tests/test-22` or sets `number: 99` on `test-1`.
