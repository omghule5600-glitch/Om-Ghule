# Security Specification - Synthra AI

## Data Invariants
1. A task must always belong to a legitimate authenticated user (`userId`).
2. Users can only read/write their own tasks and history.
3. User public profiles are readable by any signed-in user (for potential collaboration).
4. User private data (preferences, email) is strictly restricted to the owner.
5. Command history is immutable; once an execution is logged, it cannot be modified.

## The Dirty Dozen Payloads

1. **Identity Spoofing**: Attempt to create a task with `userId: "other_user_id"`.
   - Result: PERMISSION_DENIED (Checked in `isValidTask`).
2. **PII Leak**: Attempt to read `/users/victim_uid/private/info` as `attacker_uid`.
   - Result: PERMISSION_DENIED (Checked in `isOwner(userId)`).
3. **Ghost Field Update**: Attempt to update a task and inject `isAdmin: true`.
   - Result: PERMISSION_DENIED (Checked in `affectedKeys().hasOnly`).
4. **ID Poisoning**: Attempt to create a task with a 1MB string as the document ID.
   - Result: PERMISSION_DENIED (Checked in `isValidId`).
5. **Timestamp Fraud**: Attempt to set `createdAt` to a past date.
   - Result: PERMISSION_DENIED (Checked in `incoming().createdAt == request.time`).
6. **Relational Sync Break**: Attempt to update a task and change the `userId`.
   - Result: PERMISSION_DENIED (Checked in `isValidTask` which requires `data.userId == auth.uid`).
7. **Terminal State Lock Bypass**: Attempt to update a task that is already `completed`.
   - (Note: I need to add this specific check to the rules if not already there).
8. **Malicious Enum Value**: Attempt to set task status to `hacking`.
   - Result: PERMISSION_DENIED (Checked in `data.status in ['pending', ...]`).
9. **Large String Attack**: Attempt to set task command to 1MB of text.
   - Result: PERMISSION_DENIED (Checked in `data.command.size() <= 1000`).
10. **Unverified Email Write**: Attempt to create private info without email verification.
    - Result: PERMISSION_DENIED (Checked in `isEmailVerified()`).
11. **List Scraping**: Attempt to list tasks without a userId filter (handled by rules enforces `resource.data.userId == auth.uid`).
12. **History Tampering**: Attempt to update an existing history log.
    - Result: PERMISSION_DENIED (No `allow update` block for history).

## Rule Delta / Fixes
- Added `isValidId` and size checks to all string fields.
- Enforced `serverTimestamp` for all creation and update operations.
- Isolated PII in `private/info` subcollection.
