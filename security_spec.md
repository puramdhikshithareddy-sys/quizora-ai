# QUIZORA AI Security Specification (Payload-First TDD)

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId`, with `email_verified == true` for all writes. Listing `/users` is strictly denied to prevent PII enumeration.
2. A `QuizAttempt` at `/users/{userId}/quizAttempts/{attemptId}` must belong to `userId == request.auth.uid`, enforce bounded field sizes (`title <= 200`, `notesSnippet <= 500`, `weakTopics.size() <= 15`), validate `score <= totalQuestions`, enforce `createdAt == request.time`, and remain immutable after creation (`update: false`).
3. A `SavedNote` at `/users/{userId}/notes/{noteId}` must belong to `userId == request.auth.uid`, enforce `content` between 20 and 50,000 characters, enforce server timestamps, and keep `id`, `userId`, and `createdAt` immutable on update.
4. All document IDs (`userId`, `attemptId`, `noteId`) on single-document operations must match `^[a-zA-Z0-9_-]+$` and `size() <= 128`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read/write to `/users/uid1/quizAttempts/attempt1` -> `PERMISSION_DENIED`.
2. Authenticated user `uid2` attempting `get` or `list` on `/users/uid1/quizAttempts` -> `PERMISSION_DENIED`.
3. User with `email_verified: false` attempting to create `/users/uid1` -> `PERMISSION_DENIED`.
4. Shadow field injection (`isAdmin: true`) in `UserProfile` create -> `PERMISSION_DENIED`.
5. Spoofed `userId: "victimUid"` inside `QuizAttempt` payload under `/users/attackerUid/quizAttempts/a1` -> `PERMISSION_DENIED`.
6. Score inflation (`score: 25, totalQuestions: 5`) in `QuizAttempt` -> `PERMISSION_DENIED`.
7. Client-forged `createdAt` timestamp (not `request.time`) in `QuizAttempt` -> `PERMISSION_DENIED`.
8. Oversized ID poisoning (256-char document ID with slashes/spaces) -> `PERMISSION_DENIED`.
9. Unbounded `weakTopics` array (20 items > max 15) -> `PERMISSION_DENIED`.
10. Invalid `weakTopics` first-element type (`[123]`) -> `PERMISSION_DENIED`.
11. Mutating an immutable `QuizAttempt` after creation -> `PERMISSION_DENIED`.
12. Mutating `createdAt` or `userId` during `SavedNote` update -> `PERMISSION_DENIED`.
