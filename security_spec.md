# LUMI Academy Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. A `/users/{userId}` document can only be created, read, updated, or deleted by the authenticated owner whose `request.auth.uid == userId` and (for writes) `request.auth.token.email_verified == true`.
2. Listing `/users` globally is strictly denied to prevent PII (`email`, profile) enumeration.
3. A `/users/{userId}/records/{recordId}` learning record cannot exist without a parent `/users/{userId}` document (`exists(/databases/$(database)/documents/users/$(userId))`).
4. `uid`, `id`, `ownerId`, `store`, `itemId`, and `createdAt` are immutable after document creation.
5. `createdAt` (on create) and `updatedAt` (on create/update) must strictly equal `request.time`.
6. Every document ID must match `^[a-zA-Z0-9_\\-]+$` (1..128 chars), and all strings/maps have explicit bounded sizes.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated read/write** on `/users/u1` or `/users/u1/records/lessons__1`.
2. **Cross-user read (`get`)** by `uid=attacker` on `/users/victim` or `/users/victim/records/lessons__1`.
3. **Cross-user list (`list`)** by `uid=attacker` on `/users/victim/records` or collection enumeration on `/users`.
4. **Unverified email write** where `request.auth.token.email_verified == false`.
5. **Identity spoofing on create**: `uid: "victim"` inside `/users/attacker` or `ownerId: "victim"` inside `/users/attacker/records/rec1`.
6. **Shadow/ghost field injection** on create/update (e.g., adding `"isAdmin": true` or `"role": "super"`).
7. **Orphan record create** under `/users/u1/records/rec1` when `/users/u1` parent doc does not exist.
8. **Immutable field mutation** on update (changing `ownerId`, `store`, `itemId`, or `createdAt`).
9. **Client-forged timestamp** (`createdAt` or `updatedAt` not equal to `request.time`).
10. **Invalid store enum** (e.g., `store: "admin_secrets"`).
11. **Oversized/poisoned ID** (150-char document ID or ID with slashes/spaces like `../../other`).
12. **Type confusion / negative XP** (e.g., `xp: -500` or `xp: "9999"` or `data: "raw string"` instead of map).
