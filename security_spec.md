# Security Specification — Atelier Xadrez 3D

## Data Invariants
1. `users/{userId}` contains PII (`email`) and may only be read or written by the authenticated owner (`request.auth.uid == userId`).
2. `games/{gameId}` belongs exclusively to `ownerId == request.auth.uid`. Once `status == 'completed'`, the game document is terminally locked against further mutations.
3. `onlineMatches/{matchId}` can only be created by an authenticated host (`hostId == request.auth.uid`, `status == 'waiting'`).
4. A second authenticated player may join a `waiting` match exactly once (`guestId == '' -> request.auth.uid`, `status == 'waiting' -> 'active'`).
5. During an `active` online match, only the player whose turn it currently is (`whitePlayerId` on `'w'`, `blackPlayerId` on `'b'`) may submit a move update, and `lastMoveBy` must equal `request.auth.uid`.
6. Once an online match reaches `status == 'completed'`, all updates are permanently denied.
7. All `createdAt` and `updatedAt` timestamps must match `request.time`. All IDs match `^[a-zA-Z0-9_\-]+$`, and all strings and arrays have bounded lengths.

## Dirty Dozen Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/u1` or `/games/g1`.
2. Unverified email user attempting to create a `/games/g1` document.
3. User B attempting `get` on User A's `/users/userA` (PII leak test).
4. User A attempting to create `/games/g1` with `ownerId: "userB"` (identity spoofing).
5. User A attempting to create `/games/g1` with an extra shadow field `isAdmin: true`.
6. User A attempting to update a `completed` `/games/g1` document back to `active` (terminal state bypass).
7. User A attempting `list` on `/games` without `where('ownerId', '==', uid)`.
8. User C (not a participant) attempting `get` on an active private `/onlineMatches/m1`.
9. Black player attempting a move update on `/onlineMatches/m1` when `existing().turn == 'w'` (turn hijacking).
10. Host attempting to overwrite `hostId` or `createdAt` during an update on `/onlineMatches/m1`.
11. Attacker attempting to inject a 200KB string into `fen` or `id` (resource poisoning).
12. Host attempting to join their own `/onlineMatches/m1` as `guestId` (`request.auth.uid == existing().hostId`).
13. `quizGames/{gameId}` belongs exclusively to `ownerId == request.auth.uid`, enforces strict key/size bounds (`score <= 50000`, `totalQuestions <= 50`, `history.size() <= 50`), and terminally locks once `status == 'completed'`.
14. `sudokuGames/{gameId}` belongs exclusively to `ownerId == request.auth.uid`, enforces strict key/size bounds (`difficulty` in 6 levels from `amateur` to `pro`, `filledCount <= 81`, `mistakes <= 100`, `hintsUsed <= 200`, `elapsedSec <= 86400`, `history.size() <= 300`), and terminally locks once `status == 'completed'`.
15. `associationGames/{gameId}` belongs exclusively to `ownerId == request.auth.uid`, enforces strict key/size bounds (`difficulty` in 6 levels, `packId` in 5 packs, `movesUsed <= 500`, `mistakes <= 200`, `hintsUsed <= 200`, `completedCount <= 8`, `totalCategories <= 8`, `score <= 20000`, `elapsedSec <= 86400`, `history.size() <= 300`), stores tableau columns as a flat map (no nested arrays), and terminally locks once `status == 'completed'`.

